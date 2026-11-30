import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("preferred currency auto-converts the expense view", async ({ page }) => {
  const email = `currency+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const title = `Currency trip ${Date.now()}`;

  await page.goto("/login");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Currency Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  await page.goto("/profile");
  await page.getByRole("combobox", { name: /Preferred currency/ }).selectOption("EUR");
  await page
    .getByRole("checkbox", { name: /Auto-convert trip expenses/i })
    .check();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();

  const response = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title,
      description: "Automated currency preference test.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
    },
  });
  expect(response.ok()).toBeTruthy();
  const trip = (await response.json()) as { id: string };

  await page.request.post(`${API_URL}/api/trips/${trip.id}/expenses`, {
    data: {
      title: "E2E EUR lunch",
      amount: 18,
      currency: "EUR",
      category: "FOOD",
      expenseDate: "2026-12-10T12:00:00.000Z",
    },
  });

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: "Expenses" }).click();
  await expect(page.getByLabel("Show in")).toHaveValue("EUR");
  await expect(
    page.getByText(/Using your profile currency \(EUR\)/),
  ).toBeVisible();
  await expect(page.locator('option[value="VND"]').first()).toBeAttached();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
