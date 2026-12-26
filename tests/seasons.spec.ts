import { test, expect, type Page } from "playwright/test";

// Far from Montréal on purpose: the season follows Montréal's date, not the visitor's.
test.use({ timezoneId: "Asia/Tokyo" });

const shown = (page: Page) => page.locator("html").getAttribute("data-season");
const accent = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());

const RUST = "#c6381c";
const CHRISTMAS = "2026-12-25T12:00:00-05:00";
const OFF_SEASON = "2026-11-15T12:00:00-05:00";

const BOUNDS: [string, string | null][] = [
  ["2026-11-30T23:59:00-05:00", null],
  ["2026-12-01T00:00:00-05:00", "noel"],
  ["2026-12-30T23:59:00-05:00", "noel"],
  ["2026-12-31T00:00:00-05:00", "nouvel-an"],
  ["2027-01-06T23:59:00-05:00", "nouvel-an"],
  ["2027-01-07T00:00:00-05:00", null],
  ["2027-01-31T23:59:00-05:00", null],
  ["2027-02-01T00:00:00-05:00", "histoire-noire"],
  ["2027-02-07T23:59:00-05:00", "histoire-noire"],
  ["2027-02-08T00:00:00-05:00", "saint-valentin"],
  ["2027-02-14T23:59:00-05:00", "saint-valentin"],
  ["2027-02-15T00:00:00-05:00", "histoire-noire"],
  ["2028-02-29T23:59:00-05:00", "histoire-noire"],
  ["2027-03-01T00:00:00-05:00", null],
  ["2027-03-17T12:00:00-04:00", null],
  ["2027-08-31T23:59:00-04:00", null],
  ["2027-09-01T00:00:00-04:00", "anniversaire"],
  ["2027-09-30T23:59:00-04:00", "anniversaire"],
  ["2027-10-01T00:00:00-04:00", null],
];

test("each season starts and ends on its Montréal date", async ({ page }) => {
  for (const [at, id] of BOUNDS) {
    await page.clock.setFixedTime(new Date(at));
    await page.goto("/fr/contact");
    expect(await shown(page), at).toBe(id);
  }
});

test("off season, nothing seasonal is rendered", async ({ page }) => {
  await page.clock.setFixedTime(new Date(OFF_SEASON));
  await page.goto("/fr");
  await expect(page.locator("header .rg-season-mark").first()).toBeHidden();
  await expect(page.getByRole("button", { name: /saisonnier/ })).toHaveCount(0);
  expect(await accent(page)).toBe(RUST);
});

test("the visitor can turn it off and on again, and the choice is kept", async ({ page }) => {
  await page.clock.setFixedTime(new Date(CHRISTMAS));
  await page.goto("/fr");
  await expect(page.getByText("Joyeux Noël")).toBeVisible();
  await expect(page.locator("header .rg-season-mark").first()).toBeVisible();
  await page.getByRole("button", { name: "Désactiver le thème saisonnier" }).click();
  await expect(page.getByText("Joyeux Noël")).toHaveCount(0);
  expect(await accent(page)).toBe(RUST);

  await page.goto("/fr/about");
  expect(await shown(page)).toBeNull();
  const toggle = page.getByRole("button", { name: "Thème saisonnier : Noël" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect(await shown(page)).toBe("noel");
});

test("the season survives a language switch", async ({ page }) => {
  await page.clock.setFixedTime(new Date(CHRISTMAS));
  await page.goto("/fr");
  // The greeting only renders after hydration, when the language button is live.
  await expect(page.getByText("Joyeux Noël")).toBeVisible();
  await page.getByRole("button", { name: "Switch to English" }).first().click();
  await page.waitForURL("**/en");
  await expect(page.getByText("Merry Christmas")).toBeVisible();
  expect(await shown(page)).toBe("noel");
});

test("a season can be previewed by link and from the terminal", async ({ page }) => {
  await page.clock.setFixedTime(new Date(OFF_SEASON));
  await page.goto("/fr?saison=nouvel-an");
  await expect(page.getByText("Bonne année")).toBeVisible();

  await page.getByRole("button", { name: /terminal/i }).first().click();
  const input = page.getByPlaceholder(/tape une commande/);
  await input.fill("saison saint valentin");
  await input.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-season", "saint-valentin");
  await input.fill("saison auto");
  await input.press("Enter");
  await expect(page.locator("html")).not.toHaveAttribute("data-season", /.*/);
});

test("the printed CV keeps the usual colours", async ({ page }) => {
  await page.clock.setFixedTime(new Date(CHRISTMAS));
  await page.goto("/fr/recruteur");
  expect(await accent(page)).not.toBe(RUST);
  await page.emulateMedia({ media: "print" });
  expect(await accent(page)).toBe(RUST);
  await expect(page.locator(".rg-season-mark").first()).toBeHidden();
});
