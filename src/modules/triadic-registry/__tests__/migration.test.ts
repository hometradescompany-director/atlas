import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/migrations/20261012201500_triadic_registry_history.sql", "utf8");
const rootGuardSql = readFileSync(
  "supabase/migrations/20261013061200_triadic_registry_root_guard.sql",
  "utf8",
);
describe("experimental lineage SQL boundary", () => {
  it("persists only in existing events without activation, new tables or RLS changes", () => {
    expect(sql).toMatch(/INSERT INTO public\.system_events/);
    expect(sql).not.toMatch(/CREATE TABLE|CREATE POLICY|ALTER TABLE|createServerFn/i);
    expect(sql).not.toMatch(/^SELECT public\.triadic_registry_write/m);
  });
  it("locks, checks attribution, rejects conflicting retries and validates after append", () => {
    expect(sql).toMatch(/pg_advisory_xact_lock\(742193, 1\)/);
    expect(sql).toMatch(/public\.is_staff\(_actor_user_id\)/);
    expect(sql).toMatch(/Conflicting triadic request retry/);
    expect(sql).toMatch(/RETURN public\.triadic_registry_history\(\)/);
    expect(sql).toMatch(/ORDER BY \(payload->>'sequence'\)::bigint/);
  });
  it("hardens every definer function and grants execution only to service role", () => {
    expect(sql.match(/SECURITY DEFINER/g)).toHaveLength(2);
    expect(sql.match(/SET search_path = pg_catalog/g)).toHaveLength(2);
    expect(sql.match(/FROM PUBLIC, anon, authenticated/g)).toHaveLength(2);
    expect(sql.match(/TO service_role/g)).toHaveLength(2);
    expect(sql).not.toMatch(/EXCEPTION WHEN|ON CONFLICT DO NOTHING/i);
  });
  it("rejects synthetic-root children outside the three canonical branches", () => {
    expect(rootGuardSql).toMatch(/parent->>'id' = 'atlas:0' AND segment NOT BETWEEN 1 AND 3/);
    expect(rootGuardSql).toMatch(/_parent_id = 'atlas:0' AND _segment NOT BETWEEN 1 AND 3/);
  });
  it("replays after append without swallowing validation exceptions", () => {
    const writeSql = rootGuardSql.slice(
      rootGuardSql.indexOf("CREATE OR REPLACE FUNCTION public.triadic_registry_write"),
    );
    const appendIndex = writeSql.indexOf("INSERT INTO public.system_events");
    const replayIndex = writeSql.indexOf("RETURN public.triadic_registry_history()", appendIndex);
    expect(appendIndex).toBeGreaterThanOrEqual(0);
    expect(replayIndex).toBeGreaterThan(appendIndex);
    expect(writeSql.slice(appendIndex, replayIndex)).not.toMatch(/EXCEPTION\s+WHEN/i);
  });
  it("bounds complete replay and per-event evidence references without truncating silently", () => {
    expect(rootGuardSql).toMatch(/max_history_events constant bigint := 1024/);
    expect(rootGuardSql).toMatch(
      /ORDER BY \(payload->>'sequence'\)::bigint\s+LIMIT max_history_events \+ 1/,
    );
    expect(rootGuardSql).toMatch(/IF ordinal > max_history_events THEN\s+RAISE EXCEPTION/);
    expect(rootGuardSql).toMatch(/jsonb_array_length\(p->'evidenceRefs'\) > 32/);
    expect(rootGuardSql).toMatch(/cardinality\(_evidence_refs\) > 32/);
  });
});
