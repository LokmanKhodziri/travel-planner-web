import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("the printable itinerary shows the plan and hides navigation in print", async ({
  page,
}) => {
  const email = `print+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const title = `Print trip ${Date.now()}`;

  await page.goto("/login");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Print Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const tripResponse = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title,
      description: "Printable itinerary test.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
      localCurrency: "JPY",
    },
  });
  const trip = (await tripResponse.json()) as { id: string };

  await page.request.post(`${API_URL}/api/trips/${trip.id}/locations`, {
    data: {
      address: "Tokyo Station",
      locationTitle: "Tokyo Station",
      latitude: 35.6812,
      longitude: 139.7671,
    },
  });
  await page.request.post(`${API_URL}/api/trips/${trip.id}/activities`, {
    data: {
      title: "Museum visit",
      address: "1-2-3 Chuo, Tokyo",
      startTime: "2026-12-10T09:00:00.000Z",
      endTime: "2026-12-10T10:30:00.000Z",
    },
  });

  await page.goto(`/trips/${trip.id}/print`);
  await expect(
    page.getByRole("heading", { name: title, level: 1 }),
  ).toBeVisible();
  await expect(
    page.locator(".print-activity").getByText("Museum visit", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".print-activity").getByText("1-2-3 Chuo, Tokyo"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Print \/ Save PDF/ }),
  ).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await page.waitForTimeout(300);
  await expect(page.locator("nav").first()).toBeHidden();
  await expect(
    page.getByRole("button", { name: /Print \/ Save PDF/ }),
  ).toBeHidden();

  await page.emulateMedia({ media: "screen" });
  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
