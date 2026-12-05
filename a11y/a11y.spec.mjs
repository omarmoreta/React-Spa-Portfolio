import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const viewports = {
  desktop: { width: 1280, height: 900 },
  mobile: { width: 390, height: 844 },
};

// Strictest setting: every WCAG level (incl. AAA), best practices and experimental rules.
const TAGS = [
  "wcag2a", "wcag2aa", "wcag2aaa",
  "wcag21a", "wcag21aa",
  "wcag22aa",
  "best-practice", "experimental",
];

for (const [name, viewport] of Object.entries(viewports)) {
  test(`no axe accessibility violations (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route("https://api.github.com/**", (route) =>
      route.fulfill({
        json: {
          name: "Omar Moreta",
          html_url: "https://github.com/omarmoreta",
          avatar_url: "",
        },
      })
    );
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "About Me" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();

    const summary = results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => n.target.join(" ")),
    }));
    expect(summary).toEqual([]);
  });
}
