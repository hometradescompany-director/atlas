// Offline, disposable approval-policy fixture. This does not replay all Supabase
// migrations or prove tenant isolation or concurrent transaction behavior.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const read = (path) =>
  readFile(new URL(`../../${path}`, import.meta.url), "utf8");
let db;
try {
  assert(
    process.env.ATLAS_RLS_PGTAP_SQL,
    "ATLAS_RLS_PGTAP_SQL must identify pgTAP's SQL source",
  );
  const { PGlite } = await import(
    process.env.ATLAS_RLS_PGLITE_MODULE ?? "@electric-sql/pglite"
  );
  db = new PGlite();
  await db.exec(`
    CREATE ROLE authenticated;
    CREATE ROLE anon;
    CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE TABLE auth.users (id uuid PRIMARY KEY, email text);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    CREATE TYPE public.app_role AS ENUM
      ('owner','admin','office','estimator','installer','apprentice','tradie','customer','supplier','ai_agent');
  `);
  const foundation = await read(
    "supabase/migrations/20260508221406_abc06924-d0d7-400f-a7ce-10b0febd3264.sql",
  );
  const roleTable = foundation.match(
    /CREATE TABLE public\.user_roles \([\s\S]*?\n\);/,
  );
  const timestampTrigger = foundation.match(
    /CREATE OR REPLACE FUNCTION public\.set_updated_at\(\)[\s\S]*?END;\n\$\$;/,
  );
  assert(
    roleTable && timestampTrigger,
    "original schema prerequisites located",
  );
  await db.exec(roleTable[0]);
  await db.exec(timestampTrigger[0]);
  const installHelpers = async (source) => {
    for (const name of ["has_role", "is_staff"]) {
      const expression = new RegExp(
        `CREATE OR REPLACE FUNCTION public\\.${name}\\([\\s\\S]*?\\$\\$;`,
      );
      const definition = source.match(expression);
      assert(definition, `${name} definition located`);
      await db.exec(definition[0]);
    }
  };
  await installHelpers(foundation);
  await db.exec(
    await read(
      "supabase/migrations/20260704085729_c38b4c22-eccc-4587-bec5-4874a01fbd61.sql",
    ),
  );
  await installHelpers(
    await read(
      "supabase/migrations/20260805124159_724ca83b-ed2b-4e3f-9298-246abf463e01.sql",
    ),
  );

  const pgtap = await readFile(process.env.ATLAS_RLS_PGTAP_SQL);
  const blobHash = createHash("sha1")
    .update(`blob ${pgtap.length}\0`)
    .update(pgtap)
    .digest("hex");
  assert.equal(
    blobHash,
    "c96bdb389c40d74b01cac8ca34cb130d045c5cfe",
    "pinned pgTAP SQL source",
  );
  await db.exec(
    pgtap
      .toString("utf8")
      .replaceAll("__OS__", "linux")
      .replaceAll("__VERSION__", "1.3"),
  );
  await db.exec(
    await read(
      "supabase/migrations/20261222120000_approval_decision_separation.sql",
    ),
  );
  if (process.argv.includes("--legacy-insert")) {
    await db.exec(`
      DROP POLICY "approvals insert pending by staff" ON public.approval_requests;
      CREATE POLICY "approvals insert by staff" ON public.approval_requests
        FOR INSERT TO authenticated
        WITH CHECK (requested_by = auth.uid() AND public.is_staff(auth.uid()));
    `);
  }
  console.log((await db.query("select version() as version")).rows[0].version);
  const results = await db.exec(
    await read("supabase/tests/database/approval_requests_rls.test.sql"),
  );
  const tap = results
    .flatMap((result) => result.rows.flatMap((row) => Object.values(row)))
    .filter(
      (value) =>
        typeof value === "string" && /^(?:ok\b|not ok\b|1\.\.|#)/.test(value),
    );
  console.log(tap.join("\n"));
  const plan = tap.find((line) => /^1\.\.[1-9]/.test(line));
  assert(plan, "TAP plan executed");
  assert.equal(
    tap.filter((line) => /^(?:ok|not ok)\b/.test(line)).length,
    Number(plan.slice(3)),
    "all planned assertions executed",
  );
  assert(
    !tap.some((line) => /^(?:not ok\b|# Looks like)/.test(line)),
    "all database assertions passed",
  );
  assert.equal(
    (
      await db.query(
        "select count(*)::int as count from public.approval_requests",
      )
    ).rows[0].count,
    0,
    "test transaction rolled back",
  );
  console.log(
    "PASS: PostgreSQL RLS fixture assertions and transaction rollback",
  );
} catch (error) {
  console.error(`FAIL: ${error.code ?? error.name}: ${error.message}`);
  process.exitCode = 1;
} finally {
  await db?.close();
}
