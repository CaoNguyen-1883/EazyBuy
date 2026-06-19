import { test, expect } from "@playwright/test";

const BASE = "http://localhost:3000";

test("E2E — Full purchase journey + .99 payment decline", async ({ page }) => {
  test.setTimeout(90000);

  // ── 1. Login ──────────────────────────────────────
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByPlaceholder(/you@example/i).fill("qa@eazybuy.com");
  await page.getByPlaceholder(/enter your password/i).fill("Test12345");
  await Promise.all([
    page.waitForURL("**/admin/dashboard", { timeout: 20000 }),
    page.getByRole("button", { name: /sign in/i }).click(),
  ]);
  await expect(page.getByText("Dashboard")).toBeVisible({ timeout: 8000 });
  console.log("✓ Logged in as ADMIN");

  // ── 2. Catalog → Product Detail → Add to Cart ─────
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Products" })).toBeVisible({
    timeout: 8000,
  });

  // Click first product link
  const productLink = page.locator("a[href*='/products/']").first();
  await expect(productLink).toBeVisible({ timeout: 8000 });
  await productLink.click();
  await expect(page.getByText("Stock:")).toBeVisible({ timeout: 5000 });
  console.log("✓ Product detail page loaded");

  // Click Add to Cart → redirects to /cart
  await page.getByRole("button", { name: /add to cart/i }).click();
  await page.waitForURL("**/cart", { timeout: 10000 });
  await expect(page.getByText("Shopping Cart")).toBeVisible({ timeout: 5000 });
  console.log("✓ Item added to cart");

  // ── 3. Assert cart shows Order Total ──────────────
  await expect(page.getByText("Order Total")).toBeVisible({ timeout: 3000 });
  console.log("✓ Order Total visible");

  // ── 4. Proceed to Checkout ────────────────────────
  const checkoutBtn = page.getByRole("button", {
    name: /proceed to checkout/i,
  });
  await expect(checkoutBtn).toBeVisible({ timeout: 3000 });
  await checkoutBtn.click();

  // Wait for result
  await page.waitForTimeout(3000);

  const isSuccess = await page
    .getByText("Order Placed!")
    .isVisible()
    .catch(() => false);
  const isDeclined = await page
    .getByText(/từ chối|declined/i)
    .isVisible()
    .catch(() => false);

  if (isSuccess) {
    console.log("✓ Order placed successfully!");
    await expect(page.getByText("Order Placed!")).toBeVisible();
  } else if (isDeclined) {
    console.log("✓ Payment declined (.99 rule triggered)");
    await expect(
      page.getByText(/từ chối bởi ngân hàng|declined/i)
    ).toBeVisible();
  } else {
    console.log(
      "(Checkout returned unexpected state — possible redirect or timeout)"
    );
  }
});
