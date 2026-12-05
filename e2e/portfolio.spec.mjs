import { test, expect } from "@playwright/test";

// Ignore third-party noise that is unrelated to the portfolio's own code.
const IGNORED_ERRORS = [/api\.github\.com/, /rate limit/i, /favicon/];

test.beforeEach(async ({ page }) => {
  // The unauthenticated GitHub API rate-limits (403), which would add console noise.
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
});

test("loads past the spinner and shows every section", async ({ page }) => {
  await expect(page.locator(".spinner-border")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Hello, my name is Omar" })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "I am a full-stack software engineer." })
  ).toBeVisible();
  for (const name of ["About Me", "Projects", "Contact Me"]) {
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  }
  await expect(
    page.getByRole("heading", { name: "Languages and Tools" })
  ).toBeVisible();
});

test("about and project cards are present", async ({ page }) => {
  for (const title of [
    "Education",
    "Experience",
    "Resume",
    "BlackJack",
    "V-Day Gift Generator",
    "RPG Phaser Game & REST-Rant App",
  ]) {
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }
});

test("has the expected videos and project links", async ({ page }) => {
  await expect(page.locator("video")).toHaveCount(6);
  for (const name of ["NJIT", "TEALS", "Play", "Gift Ideas", "REST-rant"]) {
    await expect(
      page.getByRole("link", { name, exact: true })
    ).toHaveAttribute("href", /^https?:\/\//);
  }
  await expect(page.getByRole("link", { name: "GitHub" })).toHaveCount(5);
});

test("top navigation links point at in-page sections", async ({ page }) => {
  const nav = page.getByRole("navigation").first();
  for (const [name, href] of [
    ["HOME", "#home"],
    ["PROJECTS", "#projects"],
    ["ABOUT", "#about"],
    ["CONTACT", "#contactME"],
  ]) {
    await expect(nav.getByRole("link", { name })).toHaveAttribute("href", href);
  }
  await expect(page.locator("#about")).toHaveCount(1);
  await expect(page.locator("#projects")).toHaveCount(1);
  await expect(page.locator("#contactME")).toHaveCount(1);
});

test("contact form has the required fields", async ({ page }) => {
  const form = page.locator("form");
  await expect(form.getByLabel("Name*")).toBeVisible();
  await expect(form.getByLabel("Email*")).toBeVisible();
  await expect(form.getByLabel("Subject")).toBeVisible();
  await expect(form.locator('textarea[name="message"]')).toBeVisible();
  await expect(form.getByRole("button", { name: "Submit" })).toBeVisible();
  await expect(form.getByLabel("Name*")).toHaveAttribute("required", "");
  await expect(form.getByLabel("Email*")).toHaveAttribute("required", "");
});

const fillContactForm = async (page) => {
  const form = page.locator("form");
  await form.getByLabel("Name*").fill("Justin Case");
  await form.getByLabel("Email*").fill("justin@mail.com");
  await form.getByLabel("Subject").fill("Networking");
  await form.getByLabel("Message*").fill("Hello there");
  return form;
};

test("contact form rejects an invalid email without submitting", async ({
  page,
}) => {
  let apiRequests = 0;
  await page.route("**/api/contact", (route) => {
    apiRequests++;
    return route.abort();
  });
  const form = page.locator("form");
  await form.getByLabel("Name*").fill("Justin Case");
  await form.getByLabel("Email*").fill("not-an-email");
  await form.getByLabel("Message*").fill("Hello");
  await form.getByRole("button", { name: "Submit" }).click();
  expect(apiRequests).toBe(0);
});

test("contact form posts to /api/contact and confirms", async ({ page }) => {
  let payload;
  await page.route("**/api/contact", (route) => {
    payload = route.request().postDataJSON();
    return route.fulfill({ json: { ok: true } });
  });
  const form = await fillContactForm(page);
  await form.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByRole("status")).toContainText("Email was submitted");
  expect(payload).toEqual({
    name: "Justin Case",
    email: "justin@mail.com",
    subject: "Networking",
    message: "Hello there",
    website: "",
  });
  await expect(form.getByLabel("Name*")).toHaveValue("");
});

test("contact form shows an error when the API fails", async ({ page }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({ status: 502, json: { error: "nope" } })
  );
  const form = await fillContactForm(page);
  await form.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByRole("status")).toContainText("could not be sent");
  await expect(form.getByLabel("Name*")).toHaveValue("Justin Case");
});

test("honeypot is invisible and skipped by keyboard navigation", async ({
  page,
}) => {
  const honeypot = page.locator('input[name="website"]');
  await expect(honeypot).toHaveAttribute("tabindex", "-1");
  const box = await honeypot.boundingBox();
  expect(box === null || box.x < 0).toBe(true);

  await page.locator("form").getByLabel("Message*").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Submit" })).toBeFocused();
});

test("all images load", async ({ page }) => {
  await page.waitForLoadState("networkidle");
  const broken = await page.$$eval("img", (imgs) =>
    imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.alt || img.src)
  );
  expect(broken).toEqual([]);
});

test("no console errors or page errors on load", async ({ page }) => {
  const problems = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(msg.text());
  });
  page.on("pageerror", (err) => problems.push(err.message));
  await page.reload();
  await expect(page.getByRole("heading", { name: "About Me" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const relevant = problems.filter(
    (text) => !IGNORED_ERRORS.some((re) => re.test(text))
  );
  expect(relevant).toEqual([]);
});

test("renders on a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole("heading", { name: "About Me" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Toggle navigation" })
  ).toBeVisible();
});

for (const width of [320, 390]) {
  test(`has no horizontal overflow at ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.reload();
    await expect(page.getByRole("heading", { name: "About Me" })).toBeVisible();
    await page.locator("img").last().scrollIntoViewIfNeeded();
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(client);
  });
}
