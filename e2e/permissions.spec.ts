import { test, expect } from "./harness";
import { signInAs, signOut, isErrorSurface, gotoSettled } from "./fixtures/auth";

// Permission enforcement is the load-bearing guarantee of the shell: the
// Atlas lenses read live registry state, so they must be unreachable without
// a staff role — from any entry point, including deep links.
const HOLONS_ROUTE = "/atlas/holons";
const ATLAS_ROUTES = ["/atlas/hub", "/atlas/map", HOLONS_ROUTE];
const STAFF_ROUTES = ["/jobs", "/customers", "/quotes", "/more", "/more/registry"];

function entriesFor(route: string) {
  return route === HOLONS_ROUTE ? [route, "/atlas/companions"] : [route];
}

test.describe("permission enforcement", () => {
  for (const route of [...ATLAS_ROUTES, ...STAFF_ROUTES]) {
    test(`signed out: ${route} does not render staff content`, async ({ page }) => {
      await signOut(page);
      for (const entry of entriesFor(route)) {
        await gotoSettled(page, entry);
        await expect
          .poll(
            async () => {
              const url = new URL(page.url()).pathname;
              const body = await page.locator("body").innerText();
              return /sign in/i.test(body) || url.startsWith("/login") || url === "/";
            },
            { timeout: 15_000, message: `expected ${entry} to be gated when signed out` },
          )
          .toBe(true);
        expect(await isErrorSurface(page)).toBe(false);
      }
    });
  }

  for (const route of ATLAS_ROUTES) {
    test(`customer role is redirected away from ${route}`, async ({ page }) => {
      await signInAs(page, ["customer"]);
      for (const entry of entriesFor(route)) {
        await gotoSettled(page, entry);
        await expect(page, `customer entered ${entry}`).toHaveURL(/\/(portal|login)/, { timeout: 15_000 });
        expect(new URL(page.url()).pathname.startsWith("/atlas")).toBe(false);
      }
    });

    test(`staff role reaches ${route}`, async ({ page }) => {
      await signInAs(page, ["tradie"]);
      for (const entry of entriesFor(route)) {
        await page.goto(entry);
        await expect(page, `staff entered ${entry}`).toHaveURL(new RegExp(route.replace("/", "\\/")), {
          timeout: 15_000,
        });
        await expect(page.getByRole("link", { name: "Hub", exact: true }).first()).toBeVisible();
        expect(await isErrorSurface(page)).toBe(false);
      }
    });
  }

  test("the portal is not reachable as a staff surface", async ({ page }) => {
    await signOut(page);
    await gotoSettled(page, "/portal");
    const body = await page.locator("body").innerText();
    expect(body.toLowerCase()).not.toContain("mission control");
    expect(await isErrorSurface(page)).toBe(false);
  });
});
