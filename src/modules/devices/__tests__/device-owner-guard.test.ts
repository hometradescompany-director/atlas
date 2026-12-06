import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  "supabase/migrations/20261207000000_property_transfer_and_device_owner_guard.sql",
  "utf8",
);
const original = readFileSync(
  "supabase/migrations/20260708071213_devices_registry_live.sql",
  "utf8",
);

describe("device owner database guard", () => {
  it("preserves authenticated reads and the existing owner heartbeat policy", () => {
    expect(original).toMatch(
      /GRANT SELECT, INSERT, UPDATE, DELETE ON public\.devices TO authenticated/i,
    );
    expect(original).toMatch(/ALTER TABLE public\.devices ENABLE ROW LEVEL SECURITY/i);
    expect(original).toMatch(/Device owner can heartbeat[\s\S]*?ON public\.devices FOR UPDATE/i);
    expect(migration).not.toMatch(/DROP POLICY/i);
  });

  it("keeps device registration and broad writes limited to admin or owner standing", () => {
    expect(original).toMatch(
      /ON public\.devices FOR ALL TO authenticated[\s\S]*?has_role\(auth\.uid\(\), 'admin'\)[\s\S]*?has_role\(auth\.uid\(\), 'owner'\)/i,
    );
    expect(migration).toMatch(/IF TG_OP = 'INSERT' THEN[\s\S]*?RAISE EXCEPTION/i);
  });

  it("protects trusted device identity and capability fields from owner updates", () => {
    for (const column of [
      "id",
      "device_id",
      "status",
      "owner_user_id",
      "linked_entity_kind",
      "linked_entity_id",
      "public_key",
      "capabilities",
      "metadata",
    ]) {
      expect(migration).toMatch(new RegExp(`NEW\\.${column} IS DISTINCT FROM OLD\\.${column}`));
    }
    expect(migration).toMatch(/OLD\.owner_user_id IS DISTINCT FROM v_user_id/i);
    expect(migration).toMatch(/BEFORE INSERT OR UPDATE ON public\.devices/i);
    expect(migration).toMatch(/NEW\.last_seen_at := statement_timestamp\(\)/i);
  });
});
