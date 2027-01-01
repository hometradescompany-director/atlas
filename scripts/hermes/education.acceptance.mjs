import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cards, lenses, filterCards } from "../../public/education/hermes.mjs";
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
test("Education snapshot matches the pinned Foundry export", () => {
  const release = JSON.parse(read("./foundry-overlay/releases/hermes-cloud-navigation/0.3.0/atlas/skill/references/cloud-artifacts.json"));
  assert.deepEqual(cards, release);
  assert.equal(cards.length, 30);
  assert.equal(new Set(cards.map((c) => c.id)).size, 30);
});
test("provider/domain/search filters and four lenses", () => {
  assert.equal(lenses.length, 4);
  assert.equal(filterCards({provider:"aws", domain:"networking"})[0].id, "hermes.aws.vpcs");
  assert.equal(filterCards({search:"gcloud sql instances list"})[0].id, "hermes.gcp.sql");
  assert.equal(filterCards({lens:"not-real"}).length, 0);
  for (const provider of ["cloudflare","gcp","azure","aws"])
    for (const domain of ["dns","networking","databases","serverless"])
      assert.ok(filterCards({provider, domain}).length);
});
test("all artifacts remain reference-only", () => {
  assert.ok(cards.every((c) => c.execution === "plan-only" && c.source.startsWith("https://")));
});
test("Atlas desktop/mobile and More link to real static destination", () => {
  const shell = read("../../src/components/atlas/AtlasShell.tsx");
  const more = read("../../src/routes/_app.more.index.tsx");
  assert.match(shell, /href="\/education\/index.html"/);
  assert.match(shell, /t.to === "\/education\/index.html"/);
  assert.match(more, /href="\/education\/index.html"/);
  assert.match(read("../../public/education/index.html"), /href="\.\/hermes.html"/);
  assert.match(read("../../public/education/hermes.html"), /src="\.\/hermes.mjs"/);
});
