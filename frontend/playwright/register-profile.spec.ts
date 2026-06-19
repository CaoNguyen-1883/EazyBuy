import { test, expect } from "@playwright/test";

const BASE = "http://localhost:3000";

test.describe("Register & Profile", () => {
  test("Register — validation errors on empty submit", async ({ page }) => {
    await page.goto(`${BASE}/register`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page.getByText("Email is required")).toBeVisible();
    await expect(page.getByText("First name is required")).toBeVisible();
  });

  test("Profile — redirects unauthenticated user", async ({ page }) => {
    await page.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
    await expect(page.getByText("Sign in to view profile")).toBeVisible();
  });

  test("Profile — authenticated user can view and edit", async ({ page }) => {
    // Login
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.getByPlaceholder(/you@example/i).fill("qa@eazybuy.com");
    await page.getByPlaceholder(/enter your password/i).fill("Test12345");
    await Promise.all([
      page.waitForURL("**/admin/dashboard", { timeout: 15000 }),
      page.getByRole("button", { name: /sign in/i }).click(),
    ]);

    // Navigate to profile
    await page.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
    await expect(page.getByText("My Profile")).toBeVisible({ timeout: 5000 });
    await expect(page.getByText("Edit Profile")).toBeVisible();
    await expect(page.getByText("Save Changes")).toBeVisible();

    // Edit first name
    const firstName = page.locator("input").nth(0);
    await firstName.fill("QA Test");
    await page.getByRole("button", { name: /save changes/i }).click();

    // Assert success message
    await expect(
      page.getByText("Profile updated successfully!")
    ).toBeVisible({ timeout: 5000 });
  });
});
