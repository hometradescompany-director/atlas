import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/migrations/20261012201500_triadic_registry_history.sql", "utf8");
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
});
