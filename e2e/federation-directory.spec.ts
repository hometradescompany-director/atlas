import { test, expect } from "./harness";
import { gotoSettled, isErrorSurface, signInAs } from "./fixtures/auth";

test.describe("federation component front doors", () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page, ["admin"]);
  });

  test("phone users can distinguish and reach each workbench's declared front door", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/more/software/federation");
    expect(await isErrorSurface(page)).toBe(false);
    const nav = page.getByRole("navigation", { name: "Workbench directory" });
    for (const name of ["Search HTC Hub", "Notifications", "Quick create"]) {
      await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
    }
    for (const name of ["Evidence & Drift Workbench", "Readiness Board", "Swarm Chromium Workbench"]) {
      await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await nav.getByRole("link", { name: "Readiness Board", exact: true }).click();
    await expect(page).toHaveURL(/#federation-readiness-board$/);
    expect(await page.evaluate(() => {
      const card = document.querySelector("#federation-readiness-board")!;
      return card.getBoundingClientRect().top >= document.querySelector("header")!.getBoundingClientRect().bottom;
    })).toBe(true);
    await expect(page.locator("#federation-readiness-board").getByRole("link", { name: "Open declared external reference" })).toHaveAttribute(
      "href", "https://atlas-build-release-readiness-board.gracefulalchemist.chatgpt.site/",
    );
    await expect(page.locator("#federation-evidence-drift-workbench").getByRole("link", { name: "Open declared external reference" })).toHaveAttribute(
      "href", "https://endless-project-evidence-workbench.gracefulalchemist.chatgpt.site/",
    );
    const source = page.locator("#federation-swarm-home-hub").getByRole("link", { name: "Open capability source" });
    await expect(source).toHaveAttribute("href", "https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7/docs/BROWSER_WORKBENCH.md");
    await expect(source).toHaveAttribute("rel", "noopener noreferrer");
    expect(await page.getByRole("heading", { name: "Readiness Board", exact: true })
      .evaluate((el) => el.getBoundingClientRect().width >= 200)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("project links preserve the real World Weaver owner and implemented Atlas routes open", async ({ page }) => {
    await gotoSettled(page, "/more/software/federation");
    await expect(page.locator("#federation-world-weaver").getByRole("link", { name: "Open owner project (sign-in required)" })).toHaveAttribute(
      "href", "https://lovable.dev/projects/995593f6-bb03-4373-a951-10f637970a0d",
    );
    await page.locator("#federation-homeflow").getByRole("link", { name: "Open Atlas surface" }).click();
    await expect(page).toHaveURL(/\/more\/homeflow-integration$/);
    expect(await isErrorSurface(page)).toBe(false);
  });
});
