import { test, expect } from "@playwright/test";
test.skip(
  process.env.DEMO_DATA !== "true",
  "Requires an isolated seeded database",
);
test("add product, sign in, place a COD order and cancel it", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Add Studio wireless headphones" })
    .click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByPlaceholder("Email address").fill("buyer1@nexamart.com");
  await page.getByPlaceholder("Password (8+ characters)").fill("Password123!");
  await page
    .locator("dialog")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Shopping bag" }).click();
  await page.getByRole("button", { name: "Checkout", exact: true }).click();
  for (const [name, value] of Object.entries({
    street: "Road 1",
    city: "Dhaka",
    postal_code: "1200",
    country: "Bangladesh",
    phone: "01700000000",
  }))
    await page.locator('input[name="' + name + '"]').fill(value);
  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(page.locator("dialog .line").first()).toContainText(
    "Studio wireless headphones",
  );
  await page.getByRole("button", { name: "Cancel order" }).first().click();
  await expect(page.locator("dialog .line").first()).toContainText("cancelled");
});
test("search by synonym and render a narrow product page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?q=headset");
  await page.getByRole("link", { name: /Studio wireless headphones/ }).click();
  await expect(page.locator("h1")).toHaveText("Studio wireless headphones");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("moderator opens dashboard and filters users", async ({ page }) => {
  await page.goto("/admin");
  await page
    .getByRole("button", { name: "Sign in with an admin account" })
    .click();
  await page.getByPlaceholder("Email address").fill("admin@nexamart.com");
  await page.getByPlaceholder("Password (8+ characters)").fill("Password123!");
  await page
    .locator("dialog")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await page.getByRole("button", { name: "Users", exact: true }).click();
  await page.getByPlaceholder("Search or filter by status").fill("vendor1@");
  await expect(page.locator(".line").first()).toContainText(
    "vendor1@nexamart.com",
  );
});
test("seller submits a listing for moderation and removes it", async ({
  page,
}) => {
  await page.goto("/vendor");
  await page.getByLabel("Email").fill("vendor1@nexamart.com");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByText("Add product").click();
  const unique = "Playwright " + Date.now();
  for (const [name, value] of Object.entries({
    name: unique,
    sku: unique,
    description: "Demo seller listing",
    price: "34",
    stock_quantity: "2",
  }))
    await page.locator('input[name="' + name + '"]').fill(value);
  await page.getByRole("button", { name: "Save for review" }).click();
  const listing = page.locator("article").filter({ hasText: unique });
  await expect(listing).toContainText("draft");
  await listing.getByRole("button", { name: "Remove" }).click();
  await expect(listing).toHaveCount(0);
});
