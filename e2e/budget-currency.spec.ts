import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("changing the budget currency converts the limits", async ({ page }) => {
  const email = `budget+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  await page.goto("/login");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Budget Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const tripResponse = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title: `Budget currency ${Date.now()}`,
      description: "Automated budget currency test.",
      startDate: "2026-12-01T00:00:00.000Z",
      endDate: "2026-12-03T00:00:00.000Z",
    },
  });
  const trip = (await tripResponse.json()) as { id: string };

  await page.request.put(`${API_URL}/api/trips/${trip.id}/budget`, {
    data: {
      currency: "IDR",
      totalAmount: 8_000_000,
      categoryBudgets: {
        TRANSPORT: 1_800_000,
        ACCOMMODATION: 3_000_000,
        FOOD: 1_400_000,
        ACTIVITIES: 1_800_000,
      },
    },
  });

  await page.route("**/api/exchange-rate**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        from: "IDR",
        to: "MYR",
        rate: 0.00025,
        rateDate: "2026-11-30",
      }),
    }),
  );

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: "Expenses" }).click();
  await page.getByRole("button", { name: "Edit budget" }).click();

  const form = page.locator("form").filter({ hasText: "Total budget" });
  const total = form.locator('input[type="number"]').first();
  await expect(total).toHaveValue("8000000");

  await form.getByLabel("Currency").selectOption("MYR");
  await expect(page.getByText(/Converted from IDR/)).toBeVisible();
  await expect(total).toHaveValue("2000");

  const numbers = await form
    .locator('input[type="number"]')
    .evaluateAll((elements) =>
      elements.map((element) => Number((element as HTMLInputElement).value)),
    );
  const categoryTotal = numbers
    .slice(1)
    .reduce((sum, value) => sum + (Number.isFinite(value) ? value : 0), 0);
  expect(Math.abs(numbers[0] - categoryTotal)).toBeLessThan(1);

  await form.getByRole("button", { name: "Save budget" }).click();
  await expect(page.getByText("Overall (MYR)")).toBeVisible();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
