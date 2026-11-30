import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("trip currency defaults expenses and the budget", async ({ page }) => {
  const email = `trip-currency+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  await page.goto("/login");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Trip Currency");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const response = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title: `Japan currency ${Date.now()}`,
      description: "Automated trip currency test.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
      localCurrency: "JPY",
    },
  });
  expect(response.ok()).toBeTruthy();
  const trip = (await response.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await expect(page.getByLabel("Trip currency", { exact: true })).toHaveValue("JPY");

  await page.getByRole("tab", { name: "Expenses" }).click();
  const expenseForm = page
    .locator("form")
    .filter({ has: page.getByRole("heading", { name: "Add expense" }) });
  await expect(expenseForm.getByLabel("Currency")).toHaveValue("JPY");

  await page
    .getByRole("button", { name: /Edit budget|Set trip budget/ })
    .click();
  const budgetForm = page.locator("form").filter({ hasText: "Total budget" });
  await expect(budgetForm.getByLabel("Currency")).toHaveValue("JPY");
  await budgetForm.getByRole("button", { name: "Cancel" }).click();

  await page.getByLabel("Trip currency", { exact: true }).selectOption("THB");
  await expect(
    page.getByLabel("Trip currency", { exact: true }),
  ).toHaveValue("THB");
  await expect(expenseForm.getByLabel("Currency")).toHaveValue("THB");

  await expect
    .poll(async () => {
      const saved = await (
        await page.request.get(`${API_URL}/api/trips/${trip.id}`)
      ).json();
      return saved.localCurrency;
    })
    .toBe("THB");

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
