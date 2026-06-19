import { test, expect } from "@playwright/test";

const BASE = "http://localhost:3000";
const GATEWAY = "http://localhost:8089";

// -----------------------------------------------------------
// GATE 0: Debug — API reachability
// -----------------------------------------------------------
test("GATE 0 — Backend is reachable from browser context", async ({
  page,
}) => {
  const resp = await page.request.post(`${GATEWAY}/api/v1/auth/login`, {
    data: { email: "qa@eazybuy.com", password: "Test12345" },
    headers: { "Content-Type": "application/json" },
  });
  expect(resp.status()).toBe(200);
  const body = await resp.json();
  expect(body.accessToken).toBeTruthy();
});

// -----------------------------------------------------------
// GATE 1: Unauthenticated /admin → 403 Guard
// -----------------------------------------------------------
test("GATE 1 — Unauthenticated /admin redirects to 403 Access Denied", async ({
  page,
}) => {
  await page.goto(`${BASE}/admin/dashboard`, { waitUntil: "networkidle" });
  await expect(page.getByText("403 — Access Denied")).toBeVisible({
    timeout: 5000,
  });
  await expect(
    page.getByRole("link", { name: /back to store/i })
  ).toBeVisible();
});

// -----------------------------------------------------------
// GATE 2: Empty form → Zod validation
// -----------------------------------------------------------
test("GATE 2 — Empty login form shows Zod validation errors", async ({
  page,
}) => {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /sign in/i }).click();

  await expect(page.getByText("Email is required")).toBeVisible({
    timeout: 3000,
  });
  await expect(page.getByText("Password is required")).toBeVisible({
    timeout: 3000,
  });
});

// -----------------------------------------------------------
// GATE 3: Login → redirect to admin dashboard
// -----------------------------------------------------------
test("GATE 3 — Successful login redirects to admin dashboard", async ({
  page,
}) => {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });

  await page.getByPlaceholder(/you@example/i).fill("qa@eazybuy.com");
  await page.getByPlaceholder(/enter your password/i).fill("Test12345");

  // Intercept navigation after clicking sign in
  const navPromise = page.waitForURL("**/admin/dashboard", { timeout: 20000 });
  await page.getByRole("button", { name: /sign in/i }).click();
  await navPromise;

  // KPI cards should appear
  await expect(page.getByText("Total Revenue")).toBeVisible({
    timeout: 15000,
  });
});

// -----------------------------------------------------------
// GATE 4: Product catalog via TanStack Query
// -----------------------------------------------------------
test("GATE 4 — Homepage renders product cards from API", async ({
  page,
}) => {
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });

  await expect(
    page.getByRole("heading", { name: "Products" })
  ).toBeVisible({ timeout: 5000 });

  // Wait for API data — product cards contain "Add to Cart"
  const addToCart = page.getByRole("button", { name: /add to cart/i });
  await expect(addToCart.first()).toBeVisible({ timeout: 20000 });
});
