import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("saves date options and applies one to a draft", async ({ page }) => {
  const email = `options+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Options Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const tripResponse = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title: `Date options ${Date.now()}`,
      description: "A draft with a few candidate windows.",
      isDraft: true,
      draftDays: 3,
      localCurrency: "JPY",
    },
  });
  const trip = (await tripResponse.json()) as {
    id: string;
    startDate: string;
  };
  const placeholder = new Date(trip.startDate);
  await page.request.post(`${API_URL}/api/trips/${trip.id}/activities`, {
    data: {
      title: "Sunrise walk",
      startTime: new Date(placeholder.getTime() + 9 * 3_600_000).toISOString(),
      endTime: new Date(placeholder.getTime() + 10 * 3_600_000).toISOString(),
    },
  });

  await page.goto(`/trips/${trip.id}`);
  await expect(page.getByText("Windows worth watching")).toBeVisible();

  await page.getByRole("button", { name: "Add a date option" }).click();
  await page.locator("#date-option-label").fill("March school holidays");
  await page.locator("#date-option-start").fill("2027-03-10");
  await page.locator("#date-option-end").fill("2027-03-12");
  await page.locator("#date-option-fare").fill("1200");
  await page.locator("#date-option-currency").selectOption("MYR");
  await page.locator("#date-option-airline").fill("AirAsia KUL-KIX");
  await page.locator("#date-option-note").fill("Direct, red-eye");
  await page.getByRole("button", { name: /Save option/i }).click();

  await expect(page.getByText("March school holidays")).toBeVisible();
  await expect(page.getByText(/MYR\s+1,200\s+target/)).toBeVisible();
  await expect(page.getByText("AirAsia KUL-KIX")).toBeVisible();
  await expect(page.getByText("Direct, red-eye")).toBeVisible();
  await page.getByRole("button", { name: /^Use$/ }).click();
  await page.waitForTimeout(3500);

  await expect(page.getByText("10/03/2027").first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Change dates/i }),
  ).toBeVisible();

  const afterTrip = (await (
    await page.request.get(`${API_URL}/api/trips/${trip.id}`)
  ).json()) as { isDraft: boolean };
  expect(afterTrip.isDraft).toBe(false);

  const activities = (await (
    await page.request.get(`${API_URL}/api/trips/${trip.id}/activities`)
  ).json()) as { title: string; startTime: string }[];
  const walk = activities.find((activity) => activity.title === "Sunrise walk");
  expect(new Date(walk!.startTime).toISOString()).toBe(
    "2027-03-10T09:00:00.000Z",
  );

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
