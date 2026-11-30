import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("sends beta feedback and shows it in the admin inbox", async ({
  page,
  browser,
}) => {
  const email = `feedback+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const message = `E2E feedback ${Date.now()} — the planner read clearly.`;

  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Feedback Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  await page.getByRole("button", { name: "Send feedback" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.locator("#feedback-message").fill(message);
  await dialog.getByRole("button", { name: /^Send feedback$/ }).click();
  await expect(page.getByText("Thank you")).toBeVisible();
  await page.getByRole("button", { name: /^Close$/ }).click();

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.goto("/login");
  await adminPage.waitForTimeout(500);
  await adminPage.locator('input[name="email"]').fill("admin123@travel.com");
  await adminPage.locator('input[name="password"]').fill("Admin123!");
  await adminPage.getByRole("button", { name: /Sign In with Email/i }).click();
  await adminPage.waitForURL("**/dashboard");
  await adminPage.goto("/admin#feedback");
  await adminPage.waitForTimeout(1500);
  await expect(adminPage.getByText(message)).toBeVisible();
  await adminContext.close();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
