import { test, expect } from "@playwright/test";
test.skip(
  process.env.DEMO_DATA !== "true",
  "Requires an isolated seeded database",
);
test("add product, sign in, place a COD order and cancel it", async ({
  page,
}) => {
  await page.goto("/");
  // The first click can land on the server-rendered button before React has
  // hydrated the cart, so retry until the bag count reflects the item.
  await expect(async () => {
    await page
      .getByRole("button", { name: "Add Studio wireless headphones" })
      .click();
    await expect(
      page.getByRole("button", { name: "Shopping bag" }).locator("b"),
    ).toHaveText("1", { timeout: 1500 });
  }).toPass({ timeout: 15000 });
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
  if (process.env.TEST_SANDBOX === "true") {
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page
      .getByRole("button", { name: "Add Studio wireless headphones" })
      .click();
    await page.getByRole("button", { name: "Shopping bag" }).click();
    await page.getByRole("button", { name: "Checkout", exact: true }).click();
    for (const [key, value] of Object.entries({
      street: "Lane 2",
      city: "Dhaka",
      postal_code: "1200",
      country: "Bangladesh",
      phone: "+12025550123",
    }))
      await page.locator('input[name="' + key + '"]').fill(value);
    const method = page.getByLabel("Payment method");
    await method.selectOption("test_decline");
    await page.getByRole("button", { name: /Place order/ }).click();
    await expect(page.locator("dialog").getByRole("alert")).toContainText(
      "declined",
    );
    await method.selectOption("test_approve");
    await page.getByRole("button", { name: /Place order/ }).click();
    await expect(page.locator("dialog .line").first()).toContainText(
      "Sandbox payment · completed",
    );
    await page.getByRole("button", { name: "Cancel order" }).first().click();
    await expect(page.locator("dialog .line").first()).toContainText(
      "refunded",
    );
  }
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
  await page.getByRole("button", { name: "Categories", exact: true }).click();
  const slug = "stationery-" + Date.now();
  await page.getByLabel("Category name").fill("Stationery");
  await page.getByLabel("URL slug").fill(slug);
  await page.getByRole("button", { name: "Add category" }).click();
  const row = page.locator("form.line").filter({ hasText: slug });
  await row.getByRole("button", { name: "Archive" }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: "Orders", exact: true }).click();
  await expect(page.locator(".line").first()).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toBe("orders.csv");
});
test("seller submits a listing for moderation and removes it", async ({
  page,
}) => {
  await page.goto("/vendor");
  await page.getByLabel("Email").fill("vendor1@nexamart.com");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "বাংলা" }).click();
  await expect(page.getByText("পণ্য যোগ করুন")).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await page.getByText("Add product").click();
  const unique = "Playwright " + Date.now();
  if (process.env.TEST_SANDBOX === "true") {
    const png = await page.locator("header").screenshot();
    await page.locator("input[type=file]").setInputFiles({
      name: "fixture.png",
      mimeType: "image/png",
      buffer: png,
    });
  }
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
  if (process.env.TEST_SANDBOX === "true") {
    const image = listing.getByRole("img");
    await expect(image).toHaveAttribute("src", /^\/storage\/listings\//);
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  await listing.getByRole("link", { name: "Edit" }).click();
  await page.locator("input[name=stock_quantity]").fill("5");
  await page.getByRole("button", { name: "Save for review" }).click();
  await expect(listing).toContainText("5 in stock");
  await listing.getByRole("button", { name: "Remove" }).click();
  await expect(listing).toHaveCount(0);
});
test("moderator sees the pending store approval queue with applicant details", async ({
  page,
}) => {
  const id = Date.now();
  const store = "Demo Crafts " + id;
  const email = "applicant-" + id + "@example.invalid";
  const applicationResponse = await page.request.post("/api/auth/register", {
    data: {
      email,
      store,
      first_name: "Demo",
      last_name: "Applicant",
      password: "Example-" + id,
    },
  });
  expect(applicationResponse.ok()).toBeTruthy();
  await page.context().clearCookies();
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
  await page.getByRole("button", { name: "Stores", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Pending approvals/ }),
  ).toBeVisible();
  const application = page.locator("article").filter({ hasText: store });
  await expect(application).toContainText(email);
  await expect(application).toContainText("pending");
  await application.getByRole("button", { name: "Approve" }).click();
  await expect(application).toHaveCount(0);
  await page.getByRole("button", { name: /All stores/ }).click();
  await expect(
    page.locator("article").filter({ hasText: store }),
  ).toContainText("approved");
});
