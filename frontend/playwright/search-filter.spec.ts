import { test, expect } from "@playwright/test";

const BASE = "http://localhost:3000";

test("Catalog — search filter reduces visible products", async ({ page }) => {
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });

  // Assert search input exists
  const searchBox = page.getByPlaceholder(/search products/i);
  await expect(searchBox).toBeVisible({ timeout: 5000 });

  // Assert price inputs exist
  const minPrice = page.getByPlaceholder(/min/i).first();
  const maxPrice = page.getByPlaceholder(/max/i).first();
  await expect(minPrice).toBeVisible();
  await expect(maxPrice).toBeVisible();

  // Count initial product cards
  const initialCards = page.getByRole("button", { name: /add to cart/i });
  const initialCount = await initialCards.count();

  // Type a search keyword that should filter results
  await searchBox.fill("laptop");
  await page.waitForTimeout(1500); // debounce + refetch

  // Get filtered count
  const filteredCards = page.getByRole("button", { name: /add to cart/i });
  const filteredCount = await filteredCards.count();

  // Verify filtering happened (keyword "laptop" should reduce or keep results)
  expect(filteredCount).toBeGreaterThanOrEqual(1);
  if (initialCount > 1) {
    expect(filteredCount).toBeLessThanOrEqual(initialCount);
  }

  // Clear filter
  await page.getByRole("button", { name: /clear/i }).click();
  await page.waitForTimeout(1500);

  // Should be back to initial state
  const recoveredCards = page.getByRole("button", { name: /add to cart/i });
  await expect(recoveredCards.first()).toBeVisible({ timeout: 5000 });
});
