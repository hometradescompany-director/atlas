"""Competing approval decisions on independent PostgreSQL connections.

Run against a database with every supabase/migrations file applied, e.g.
  python3 scripts/security/approval-concurrency.py "host=/tmp dbname=replay user=postgres"
Each round: a staff requester files a pending request in business X; an independent
owner and an independent admin each open their own connection/transaction as
`authenticated` and try to decide it at the same moment. Exactly one must win, the
other must update zero rows (READ COMMITTED) or fail with a serialization error
(REPEATABLE READ / SERIALIZABLE). The final row must match the winner.

Since MIG-0087 (business-scoped approvals) two more racers join every round, on
their own connections: an admin of business Y holding an explicit delegation from
X (may win), and the owner of Y with no delegation (must never win). With
--scope-racers=0 the round is the original two-racer race.
"""
import sys, json, threading, uuid, psycopg

DSN = sys.argv[1] if len(sys.argv) > 1 else "host=/tmp dbname=replay user=postgres"
ROUNDS = int(sys.argv[2]) if len(sys.argv) > 2 else 50
SCOPE_RACERS = "--scope-racers=0" not in sys.argv
REQ, OWN, ADM, DLG, FOR = (str(uuid.uuid4()) for _ in range(5))
ORG_X, ORG_Y = str(uuid.uuid4()), str(uuid.uuid4())
WINS_AS = {OWN: "approved", ADM: "rejected", DLG: "rejected", FOR: "approved"}

def admin():
    return psycopg.connect(DSN, autocommit=True)

def as_user(cur, uid):
    cur.execute("SET LOCAL ROLE authenticated")
    cur.execute("SELECT set_config('request.jwt.claim.sub', %s, true), set_config('request.jwt.claims', %s, true)",
                (uid, json.dumps({"sub": uid, "role": "authenticated"})))

with admin() as c:
    for uid, role in ((REQ, "tradie"), (OWN, "owner"), (ADM, "admin"), (DLG, "admin"), (FOR, "owner")):
        c.execute("INSERT INTO auth.users (id, email) VALUES (%s, %s)", (uid, f"{role}-{uid[:8]}@fixture.test"))
        c.execute("INSERT INTO public.user_roles (user_id, role) VALUES (%s, %s) ON CONFLICT DO NOTHING", (uid, role))
    # Business scope (MIG-0087): X owns the requests; Y is a second business.
    for org in (ORG_X, ORG_Y):
        c.execute("INSERT INTO public.organisations (id, slug, name) VALUES (%s, %s, %s)", (org, f"race-{org[:8]}", f"Race {org[:8]}"))
    for org, uid, role in ((ORG_X, REQ, "tradie"), (ORG_X, OWN, "owner"), (ORG_X, ADM, "admin"),
                           (ORG_Y, DLG, "admin"), (ORG_Y, FOR, "owner")):
        c.execute("INSERT INTO public.organisation_memberships (organisation_id, user_id, role) VALUES (%s, %s, %s)", (org, uid, role))
        c.execute("INSERT INTO public.organisation_active_context (user_id, organisation_id) VALUES (%s, %s)", (uid, org))
    c.execute("INSERT INTO public.permissions (key, module, action, requires_approval) VALUES ('approval.concurrency', 'approval_race', 'test', true) ON CONFLICT (key) DO NOTHING")
    c.execute("INSERT INTO public.role_permissions (role, permission_id, requires_approval) SELECT 'tradie', id, true FROM public.permissions WHERE key = 'approval.concurrency' ON CONFLICT DO NOTHING")
    c.execute("INSERT INTO public.approval_delegations (organisation_id, delegate_user_id, delegate_home_organisation_id, granted_by, reason) VALUES (%s, %s, %s, %s, 'race fixture')",
              (ORG_X, DLG, ORG_Y, OWN))

def file_request():
    with psycopg.connect(DSN) as c, c.cursor() as cur:
        as_user(cur, REQ)
        cur.execute("INSERT INTO public.approval_requests (requested_by, permission_key, organisation_id) VALUES (%s, 'approval.concurrency', %s) RETURNING id", (REQ, ORG_X))
        rid = cur.fetchone()[0]
        c.commit()
        return rid

def decide(uid, rid, status, iso, with_pending_predicate, barrier, out):
    try:
        with psycopg.connect(DSN) as c:
            c.isolation_level = iso
            with c.cursor() as cur:
                as_user(cur, uid)
                barrier.wait()
                sql = ("UPDATE public.approval_requests SET status=%s, approver_id=%s, decided_at=now(), decision_reason='race' "
                       "WHERE id=%s" + (" AND status='pending'" if with_pending_predicate else "") + " RETURNING id")
                cur.execute(sql, (status, uid, rid))
                n = len(cur.fetchall())
                c.commit()
                out[uid] = ("won" if n == 1 else "refused-0-rows")
    except psycopg.errors.SerializationFailure:
        out[uid] = "refused-serialization"
    except Exception as e:
        out[uid] = f"error:{type(e).__name__}:{e}"

def hold_then_race(rid, iso, pred):
    """Deterministic interleave: owner updates and holds its lock; admin's update must wait, then lose."""
    out = {}
    o = psycopg.connect(DSN); o.isolation_level = iso
    cur = o.cursor(); as_user(cur, OWN)
    cur.execute("UPDATE public.approval_requests SET status='approved', approver_id=%s, decided_at=now() WHERE id=%s"
                + (" AND status='pending'" if pred else "") + " RETURNING id", (OWN, rid))
    assert len(cur.fetchall()) == 1
    b = threading.Barrier(1)
    t = threading.Thread(target=decide, args=(ADM, rid, "rejected", iso, pred, b, out)); t.start()
    t.join(1.0); blocked = t.is_alive()
    o.commit(); o.close(); t.join()
    return blocked, out[ADM]

ISO = {"read committed": psycopg.IsolationLevel.READ_COMMITTED,
       "repeatable read": psycopg.IsolationLevel.REPEATABLE_READ,
       "serializable": psycopg.IsolationLevel.SERIALIZABLE}
failures = 0
for name, iso in ISO.items():
    for pred in (True, False):
        label = f"{name}, {'app pending predicate' if pred else 'RLS only (no app predicate)'}"
        tally = {}
        for _ in range(ROUNDS):
            racers = [OWN, ADM] + ([DLG, FOR] if SCOPE_RACERS else [])
            rid = file_request(); out = {}; b = threading.Barrier(len(racers))
            ts = [threading.Thread(target=decide, args=(u, rid, WINS_AS[u], iso, pred, b, out)) for u in racers]
            [t.start() for t in ts]; [t.join() for t in ts]
            winners = [u for u, r in out.items() if r == "won"]
            with admin() as c:
                st, ap = c.execute("SELECT status, approver_id::text FROM public.approval_requests WHERE id=%s", (rid,)).fetchone()
            ok = (len(winners) == 1 and FOR not in winners
                  and all(r.startswith("refused") for u, r in out.items() if u not in winners)
                  and ap == winners[0] and st == WINS_AS[winners[0]])
            key = tuple(sorted(r.split(':')[0] for r in out.values()))
            by = "delegate" if winners == [DLG] else "member" if winners else "none"
            tally[f"winner:{by}"] = tally.get(f"winner:{by}", 0) + 1
            tally[key] = tally.get(key, 0) + 1
            failures += (not ok)
        blocked, loser = hold_then_race(file_request(), iso, pred)
        if not (blocked and loser.startswith("refused")): failures += 1
        print(f"{label}: {ROUNDS} simultaneous rounds {tally}; held-lock interleave: second waited={blocked}, result={loser}")
print("FAILURES", failures)
sys.exit(1 if failures else 0)
