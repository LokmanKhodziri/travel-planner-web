import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("first-run onboarding creates a sample trip", async ({ page }) => {
  const email = `sample+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Sample Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  await expect(
    page.getByText("Your first journey starts with one trip"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Explore a sample trip/i }),
  ).toBeVisible();

  await page.getByRole("button", { name: /Explore a sample trip/i }).click();
  await page.waitForURL(/\/trips\/(?!new)[^/]+$/);

  await expect(
    page.getByRole("heading", { name: "Sample: Osaka, Nara & Kyoto" }),
  ).toBeVisible();
  await expect(page.getByText("4 days").first()).toBeVisible();

  await page.getByRole("tab", { name: "Locations" }).click();
  await expect(page.getByText("Dotonbori").first()).toBeVisible();
  await expect(page.getByText("Nara Park").first()).toBeVisible();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
