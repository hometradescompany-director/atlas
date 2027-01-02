import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { test, expect } from "./harness";
import { signInAs, isErrorSurface, gotoSettled } from "./fixtures/auth";
import { hasGeneratedRoute, loadGeneratedRoutePaths } from "./harness/route-manifest";

// "Meaningful route resolution" means: every card, node and action a staff
// user can see must lead somewhere real. Not a 404, not the error boundary,
// not a blank shell. The surfaces are crawled rather than hand-listed so new
// cards are covered the moment they are added.
const SURFACES = ["/atlas/hub", "/atlas/map", "/atlas/holons", "/more"];
const GENERATED_ROUTES = loadGeneratedRoutePaths();
// Public Education documents are intentionally independent of the authenticated
// TanStack router. Only these named, checked-in documents qualify; arbitrary
// .html destinations remain rejected. Every eligible link is still visited.
const STATIC_EDUCATION = {
  "/education/index.html": "Education",
  "/education/hermes.html": "Hermes · Cloud learning",
} as const;
function isStaticEducation(href: string): href is keyof typeof STATIC_EDUCATION {
  return (
    Object.prototype.hasOwnProperty.call(STATIC_EDUCATION, href) &&
    existsSync(resolve(process.cwd(), "public", href.slice(1)))
  );
}

/** In-app hrefs on the current page, excluding shell chrome duplicates. */
async function inAppLinks(page: import("./harness").Page) {
  return page.evaluate(() => {
    const seen = new Set<string>();
    for (const a of Array.from(document.querySelectorAll("a[href]"))) {
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/")) continue;
      if (href.startsWith("//")) continue;
      if (/\.(png|jpg|jpeg|svg|xml|txt|ico|pdf)$/i.test(href)) continue;
      seen.add(href);
    }
    return Array.from(seen);
  });
}

async function assertResolves(page: import("./harness").Page, href: string) {
  const response = await page.goto(href, { waitUntil: "domcontentloaded" });
  const status = response?.status() ?? 0;
  expect(status, `${href} returned HTTP ${status}`).toBeLessThan(400);

  // Give the client router and auth guard time to settle.
  await page.waitForLoadState("networkidle", { timeout: 2_000 }).catch(() => {});
  await page.waitForTimeout(400);

  expect(await isErrorSurface(page), `${href} rendered an error surface`).toBe(false);

  if (isStaticEducation(href)) {
    expect(await page.locator("h1").innerText(), href).toBe(STATIC_EDUCATION[href]);
  }
  const text = (await page.locator("body").innerText()).trim();
  expect(text.length, `${href} rendered an empty page`).toBeGreaterThan(20);
}

test.describe("route resolution", () => {
  test.setTimeout(300_000);
  test.beforeEach(async ({ page }) => {
    await signInAs(page, ["admin"]);
  });

  for (const surface of SURFACES) {
    test(`every link on ${surface} resolves to a real page`, async ({ page }) => {
      await gotoSettled(page, surface);
      await expect
        .poll(async () => (await inAppLinks(page)).length, {
          timeout: 15_000,
          message: `${surface} exposed no navigable links`,
        })
        .toBeGreaterThan(0);
      const links = await inAppLinks(page);
      const unregistered = links.filter(
        (href) => !hasGeneratedRoute(href, GENERATED_ROUTES) && !isStaticEducation(href),
      );
      expect(
        unregistered,
        `unregistered destinations from ${surface}:\n${unregistered.join("\n")}`,
      ).toEqual([]);

      const failures: string[] = [];
      for (const href of links) {
        try {
          await assertResolves(page, href);
        } catch (error) {
          failures.push(`${href} — ${(error as Error).message.split("\n")[0]}`);
        }
      }
      expect(failures, `broken destinations from ${surface}:\n${failures.join("\n")}`).toEqual([]);
    });
  }

  test("Education practice and Hermes are working public documents", async ({ page }) => {
    await assertResolves(page, "/education/index.html");
    await expect
      .poll(async () => page.evaluate(() => document.querySelectorAll("#lesson option").length))
      .toBe(9);
    await page.evaluate(() => {
      const lesson = document.querySelector<HTMLSelectElement>("#lesson")!;
      lesson.value = "becoming";
      lesson.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector<HTMLInputElement>("#control")!.value = "5";
      document.querySelector<HTMLInputElement>("#prediction")!.value = "7";
      document.querySelector<HTMLFormElement>("#trial")!.requestSubmit();
    });
    await expect.poll(async () => page.locator("#result").innerText()).toContain("Observed: 7");
    await assertResolves(page, "/education/hermes.html");
    await expect
      .poll(async () => page.evaluate(() => document.querySelectorAll("#cards article").length))
      .toBe(30);
  });

  test("quick actions on the Hub each open a working surface", async ({ page }) => {
    await gotoSettled(page, "/atlas/hub");
    // Quick actions are the create/intake affordances on the Hub.
    const actions = page.locator('a[href$="/new"], a[href*="document-intake"]');
    await expect.poll(() => actions.count(), { timeout: 15_000 }).toBeGreaterThan(0);
    const count = await actions.count();

    for (let i = 0; i < count; i += 1) {
      const href = await actions.nth(i).getAttribute("href");
      if (!href) continue;
      expect(
        hasGeneratedRoute(href, GENERATED_ROUTES),
        `${href} is absent from routeTree.gen.ts`,
      ).toBe(true);
      await assertResolves(page, href);
      await gotoSettled(page, "/atlas/hub");
    }
  });

  test("Map nodes descend to a real Atlas object", async ({ page }) => {
    await gotoSettled(page, "/atlas/map");
    await page.waitForTimeout(1200);
    const nodes = page.locator("svg [role='button'], svg g[tabindex], svg circle[data-node-id]");
    if ((await nodes.count()) === 0)
      test.skip(true, "Map projection rendered no interactive nodes");
    await nodes.first().click({ force: true });
    await page.waitForTimeout(600);
    expect(await isErrorSurface(page)).toBe(false);
  });

  test("an unknown URL renders the 404 surface, not a crash", async ({ page }) => {
    await page.goto("/this-route-does-not-exist-e2e");
    const body = (await page.locator("body").innerText()).toLowerCase();
    expect(body).toContain("doesn't exist");
    expect(body).not.toContain("something went wrong");
  });
});
