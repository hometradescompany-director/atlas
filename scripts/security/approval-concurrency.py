"""Competing approval decisions on independent PostgreSQL connections.

Run against a database with every supabase/migrations file applied, e.g.
  python3 scripts/security/approval-concurrency.py "host=/tmp dbname=replay user=postgres"
Each round: a staff requester files a pending request; an independent owner and an
independent admin each open their own connection/transaction as `authenticated`
and try to decide it at the same moment. Exactly one must win, the other must
update zero rows (READ COMMITTED) or fail with a serialization error
(REPEATABLE READ / SERIALIZABLE). The final row must match the winner.
"""
import sys, json, threading, uuid, psycopg

DSN = sys.argv[1] if len(sys.argv) > 1 else "host=/tmp dbname=replay user=postgres"
ROUNDS = int(sys.argv[2]) if len(sys.argv) > 2 else 50
REQ, OWN, ADM = (str(uuid.uuid4()) for _ in range(3))

def admin():
    return psycopg.connect(DSN, autocommit=True)

def as_user(cur, uid):
    cur.execute("SET LOCAL ROLE authenticated")
    cur.execute("SELECT set_config('request.jwt.claim.sub', %s, true), set_config('request.jwt.claims', %s, true)",
                (uid, json.dumps({"sub": uid, "role": "authenticated"})))

with admin() as c:
    for uid, role in ((REQ, "tradie"), (OWN, "owner"), (ADM, "admin")):
        c.execute("INSERT INTO auth.users (id, email) VALUES (%s, %s)", (uid, f"{role}-{uid[:8]}@fixture.test"))
        c.execute("INSERT INTO public.user_roles (user_id, role) VALUES (%s, %s)", (uid, role))

def file_request():
    with psycopg.connect(DSN) as c, c.cursor() as cur:
        as_user(cur, REQ)
        cur.execute("INSERT INTO public.approval_requests (requested_by, permission_key) VALUES (%s, 'approval.concurrency') RETURNING id", (REQ,))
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
            rid = file_request(); out = {}; b = threading.Barrier(2)
            ts = [threading.Thread(target=decide, args=(OWN, rid, "approved", iso, pred, b, out)),
                  threading.Thread(target=decide, args=(ADM, rid, "rejected", iso, pred, b, out))]
            [t.start() for t in ts]; [t.join() for t in ts]
            winners = [u for u, r in out.items() if r == "won"]
            with admin() as c:
                st, ap = c.execute("SELECT status, approver_id::text FROM public.approval_requests WHERE id=%s", (rid,)).fetchone()
            ok = (len(winners) == 1 and all(r.startswith("refused") for u, r in out.items() if u not in winners)
                  and ap == winners[0] and st == ("approved" if winners[0] == OWN else "rejected"))
            key = tuple(sorted(r.split(':')[0] for r in out.values()))
            tally[key] = tally.get(key, 0) + 1
            failures += (not ok)
        blocked, loser = hold_then_race(file_request(), iso, pred)
        if not (blocked and loser.startswith("refused")): failures += 1
        print(f"{label}: {ROUNDS} simultaneous rounds {tally}; held-lock interleave: second waited={blocked}, result={loser}")
print("FAILURES", failures)
sys.exit(1 if failures else 0)
