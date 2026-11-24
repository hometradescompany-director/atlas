import { test, expect } from "./harness";
import { signOut, isErrorSurface } from "./fixtures/auth";

// The public front door must stand on its own: readable, indexable and
// navigable without a session. A signed-out visitor must never be bounced.
test.describe("public entry", () => {
  test.beforeEach(async ({ page }) => {
    await signOut(page);
  });

  test("renders the Atlas hero without a session and stays on /", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /continuity infrastructure for the web/i,
    );
    await page.waitForTimeout(1200); // any auth-driven redirect would fire by now
    expect(new URL(page.url()).pathname).toBe("/");
    expect(await isErrorSurface(page)).toBe(false);
  });

  test("exposes SEO metadata for the front door", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Atlas/i);
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description ?? "").not.toHaveLength(0);
    expect(
      await page.locator('meta[property="og:title"]').getAttribute("content"),
    ).toBeTruthy();
    await expect(page.locator("h1")).toHaveCount(1);
  });

  test("describes the continuity capabilities", async ({ page }) => {
    await page.goto("/");
    for (const capability of [
      "Continuity",
      "Federation",
      "Governance",
      "Provenance & evidence",
    ]) {
      await expect(page.getByRole("heading", { level: 3, name: capability })).toBeVisible();
    }
  });

  test("primary call to action sends a signed-out visitor to sign in", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /sign in to atlas/i }).first().click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByLabel(/email/i).first()).toBeVisible();
  });

  test("the architecture call to action reaches the architecture section", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /view architecture/i }).click();
    await expect(page).toHaveURL(/\/#architecture$/);
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /a host for boundaries, not a container for every truth/i,
      }),
    ).toBeVisible();
  });

  test("the signed-out Atlas gate links to the public projection tree", async ({ page }) => {
    await page.goto("/atlas");
    await page.getByRole("link", { name: /explore the tree lens/i }).click();
    await expect(page).toHaveURL(/\/explore\/tree/);
    expect(await isErrorSurface(page)).toBe(false);
  });
});
