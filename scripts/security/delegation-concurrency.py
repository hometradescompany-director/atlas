"""Concurrent delegation revoke / renew / grant on independent PostgreSQL connections.

Run against a database with every supabase/migrations file applied, e.g.
  python3 scripts/security/delegation-concurrency.py "host=/tmp dbname=replay user=postgres" 50
Two independent approvers of business X (owner, admin), each on their own
connection as `authenticated` with X active, act on the same delegation to an
admin of business Y at the same moment:

  revoke  both revoke one live delegation: exactly one call returns true, the
          delegation ends revoked, exactly one 'approval.delegation.revoked' event.
  renew   the delegation has lapsed but was never revoked; both grant a
          replacement: exactly one grant succeeds, the other is refused
          (unique_violation, or a serialization failure above READ COMMITTED);
          one open row, one 'expired_closed' event, one 'granted' event.
  grant   no prior row; both grant: same expectations, no 'expired_closed'.

Each scenario runs in two shapes per isolation level: 'barrier' (both start
together) and 'held' (the first holds its transaction open before committing,
so the second must wait on the row lock or unique index and re-check).
"""
import sys, json, threading, time, uuid, psycopg
from psycopg import IsolationLevel

DSN = sys.argv[1] if len(sys.argv) > 1 else "host=/tmp dbname=replay user=postgres"
ROUNDS = int(sys.argv[2]) if len(sys.argv) > 2 else 25
OWN, ADM, DLG = (str(uuid.uuid4()) for _ in range(3))
ORG_X, ORG_Y = str(uuid.uuid4()), str(uuid.uuid4())

def admin():
    return psycopg.connect(DSN, autocommit=True)

def as_user(cur, uid):
    cur.execute("SET LOCAL ROLE authenticated")
    cur.execute("SELECT set_config('request.jwt.claim.sub', %s, true), set_config('request.jwt.claims', %s, true)",
                (uid, json.dumps({"sub": uid, "role": "authenticated"})))

with admin() as c:
    for uid, role in ((OWN, "owner"), (ADM, "admin"), (DLG, "admin")):
        c.execute("INSERT INTO auth.users (id, email) VALUES (%s, %s)", (uid, f"{role}-{uid[:8]}@fixture.test"))
    for org in (ORG_X, ORG_Y):
        c.execute("INSERT INTO public.organisations (id, slug, name) VALUES (%s, %s, %s)", (org, f"dlg-{org[:8]}", f"Dlg {org[:8]}"))
    for org, uid, role in ((ORG_X, OWN, "owner"), (ORG_X, ADM, "admin"), (ORG_Y, DLG, "admin")):
        c.execute("INSERT INTO public.organisation_memberships (organisation_id, user_id, role) VALUES (%s, %s, %s)", (org, uid, role))
        c.execute("INSERT INTO public.organisation_active_context (user_id, organisation_id) VALUES (%s, %s)", (uid, org))

def reset(kind):
    """Fresh state for one round; returns the delegation id acted on (or None)."""
    with admin() as c:
        c.execute("DELETE FROM public.approval_delegations WHERE organisation_id = %s", (ORG_X,))
        c.execute("DELETE FROM public.system_events WHERE name LIKE 'approval.delegation.%%' AND payload->>'organisation_id' = %s", (ORG_X,))
        if kind == "grant":
            return None
        did = c.execute("INSERT INTO public.approval_delegations (organisation_id, delegate_user_id, delegate_home_organisation_id, granted_by, reason, expires_at) "
                        "VALUES (%s, %s, %s, %s, 'race fixture', now() + interval '1 hour') RETURNING id", (ORG_X, DLG, ORG_Y, OWN)).fetchone()[0]
        if kind == "renew":
            c.execute("UPDATE public.approval_delegations SET expires_at = now() - interval '1 second' WHERE id = %s", (did,))
        return did

def act(uid, kind, did, iso, barrier, hold, delay, out):
    try:
        with psycopg.connect(DSN) as c:
            c.isolation_level = iso
            with c.cursor() as cur:
                as_user(cur, uid)
                barrier.wait()
                time.sleep(delay)
                if kind == "revoke":
                    r = cur.execute("SELECT public.revoke_approval_delegation(%s)", (did,)).fetchone()[0]
                else:
                    cur.execute("SELECT public.grant_approval_delegation(%s, %s, 'race grant', now() + interval '1 day')", (DLG, ORG_Y))
                    r = True
                time.sleep(hold)
                c.commit()
                out[uid] = r
    except psycopg.errors.SerializationFailure:
        out[uid] = "serialization"
    except psycopg.errors.UniqueViolation:
        out[uid] = "unique"
    except Exception as e:
        out[uid] = f"error:{type(e).__name__}:{e}"

def check(kind, did, out):
    with admin() as c:
        ev = lambda n: c.execute("SELECT count(*) FROM public.system_events WHERE name = %s AND payload->>'organisation_id' = %s", (n, ORG_X)).fetchone()[0]
        open_rows = c.execute("SELECT count(*) FROM public.approval_delegations WHERE organisation_id = %s AND revoked_at IS NULL", (ORG_X,)).fetchone()[0]
        vals = list(out.values())
        assert not any(isinstance(v, str) and v.startswith("error") for v in vals), out
        wins = sum(1 for v in vals if v is True)
        if kind == "revoke":
            assert wins == 1 and all(v in (True, False, "serialization") for v in vals), out
            assert open_rows == 0 and ev("approval.delegation.revoked") == 1, (out, open_rows)
            reason = c.execute("SELECT closed_reason FROM public.approval_delegations WHERE id = %s", (did,)).fetchone()[0]
            assert reason == "revoked", reason
        else:
            assert wins == 1 and all(v in (True, "unique", "serialization") for v in vals), out
            assert open_rows == 1 and ev("approval.delegation.granted") == 1, (out, open_rows)
            assert ev("approval.delegation.expired_closed") == (1 if kind == "renew" else 0), out
            if kind == "renew":
                reason = c.execute("SELECT closed_reason FROM public.approval_delegations WHERE id = %s", (did,)).fetchone()[0]
                assert reason == "expired_renewed", reason

total = 0
for kind in ("revoke", "renew", "grant"):
    for iso in (IsolationLevel.READ_COMMITTED, IsolationLevel.REPEATABLE_READ, IsolationLevel.SERIALIZABLE):
        for shape in ("barrier", "held"):
            tally = {}
            for _ in range(ROUNDS):
                did = reset(kind)
                out, barrier = {}, threading.Barrier(2)
                hold, delay = ((0.15, 0.0), (0.0, 0.05)) if shape == "held" else ((0.0, 0.0), (0.0, 0.0))
                ts = [threading.Thread(target=act, args=(OWN, kind, did, iso, barrier, hold[0], delay[0], out)),
                      threading.Thread(target=act, args=(ADM, kind, did, iso, barrier, hold[1], delay[1], out))]
                [t.start() for t in ts]; [t.join() for t in ts]
                check(kind, did, out)
                key = tuple(sorted(str(v) for v in out.values()))
                tally[key] = tally.get(key, 0) + 1
                total += 1
            print(f"{kind:6} {iso.name:15} {shape:7} {ROUNDS} rounds ok  outcomes={tally}")
print(f"all {total} rounds: exactly one transition, one audit event, one open row where expected")
