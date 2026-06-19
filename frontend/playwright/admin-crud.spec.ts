import { test, expect } from "@playwright/test";

const BASE = "http://localhost:3000";

test.describe("Admin CRUD — Categories & Products", () => {
  test.use({ storageState: undefined });

  test("Admin can create category and verify in table", async ({ page }) => {
    // Login
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.getByPlaceholder(/you@example/i).fill("qa@eazybuy.com");
    await page.getByPlaceholder(/enter your password/i).fill("Test12345");
    await Promise.all([
      page.waitForURL("**/admin/dashboard", { timeout: 15000 }),
      page.getByRole("button", { name: /sign in/i }).click(),
    ]);

    // Navigate to Categories
    await page.goto(`${BASE}/admin/categories`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible({ timeout: 5000 });

    // Click Add Category
    await page.getByRole("button", { name: /add category/i }).click();

    // Fill form
    const ts = Date.now();
    const testCode = `CAT${ts}`;
    await page.locator("input").nth(0).fill(`PW Cat ${ts}`);
    await page.locator("input").nth(1).fill(testCode);
    await page.getByRole("button", { name: /save/i }).click();

    // Assert success message
    await expect(page.getByText("Category created!")).toBeVisible({
      timeout: 10000,
    });

    // Assert new category appears in table
    await expect(page.getByText(testCode)).toBeVisible({ timeout: 3000 });
  });

  test("Admin can create product with imageUrl", async ({ page }) => {
    // Login
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.getByPlaceholder(/you@example/i).fill("qa@eazybuy.com");
    await page.getByPlaceholder(/enter your password/i).fill("Test12345");
    await Promise.all([
      page.waitForURL("**/admin/dashboard", { timeout: 15000 }),
      page.getByRole("button", { name: /sign in/i }).click(),
    ]);

    // Navigate to Products
    await page.goto(`${BASE}/admin/products`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Products" })).toBeVisible({ timeout: 5000 });

    // Open create form
    await page.getByRole("button", { name: /new product/i }).click();

    // Fill all fields including imageUrl
    const testSku = `PLAY-${Date.now()}`;
    const inputs = page.locator("input");
    // name
    await inputs.nth(0).fill("Playwright Test Product");
    // sku
    await inputs.nth(1).fill(testSku);
    // price
    await inputs.nth(2).fill("99.99");
    // category (select)
    await page.locator("select").nth(0).selectOption("1");
    // imageUrl
    await inputs.nth(3).fill("https://picsum.photos/200");

    // Submit
    await page.getByRole("button", { name: /save/i }).click();

    // Assert success
    await expect(page.getByText("Product created!")).toBeVisible({
      timeout: 5000,
    });

    // Assert new product appears
    await expect(page.getByText(testSku)).toBeVisible({ timeout: 3000 });
  });
});
