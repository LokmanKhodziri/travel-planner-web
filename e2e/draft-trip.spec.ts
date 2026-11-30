import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("a draft trip can be planned, then moved onto real dates", async ({
  page,
}) => {
  const email = `draft+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const title = `Draft Japan ${Date.now()}`;

  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Draft Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  await page.goto("/trips/new");
  await page.locator('input[name="title"]').fill(title);
  await page
    .locator('textarea[name="description"]')
    .fill("Plan first, set the dates when the fare drops.");
  await page.getByLabel(/I don't know my dates yet/i).check();
  await page.locator("#draft-days").fill("3");
  await page.getByRole("button", { name: /^Create trip$/ }).click();
  await page.waitForURL(/\/trips\/(?!new)[^/]+$/);

  await expect(page.getByText("Dates not set").first()).toBeVisible();
  await expect(page.getByText("Draft plan · dates not set").first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Add trip to calendar/i }),
  ).toHaveCount(0);

  const tripId = page.url().split("/").pop()!;
  const tripResponse = await page.request.get(`${API_URL}/api/trips/${tripId}`);
  const trip = (await tripResponse.json()) as {
    startDate: string;
    isDraft: boolean;
  };
  expect(trip.isDraft).toBe(true);

  const calendarResponse = await page.request.get(
    `${API_URL}/api/trips/${tripId}/calendar.ics`,
  );
  expect(calendarResponse.status()).toBe(400);

  const placeholder = new Date(trip.startDate);
  const activityStart = new Date(placeholder.getTime() + 9 * 3_600_000);
  const activityEnd = new Date(activityStart.getTime() + 3_600_000);
  await page.request.post(`${API_URL}/api/trips/${tripId}/activities`, {
    data: {
      title: "Sunrise walk",
      startTime: activityStart.toISOString(),
      endTime: activityEnd.toISOString(),
    },
  });
  const expenseDate = new Date(placeholder.getTime() + 86_400_000);
  await page.request.post(`${API_URL}/api/trips/${tripId}/expenses`, {
    data: {
      title: "Draft lunch",
      amount: 42,
      currency: "JPY",
      category: "FOOD",
      expenseDate: expenseDate.toISOString(),
    },
  });

  await page.reload();
  await page.getByRole("button", { name: /^Set dates$/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#trip-start-date").fill("2027-03-10");
  await dialog.locator("#trip-end-date").fill("2027-03-12");
  await dialog.getByRole("button", { name: /^Set dates$/ }).click();
  await page.waitForTimeout(3500);

  await expect(page.getByText("10/03/2027").first()).toBeVisible();
  await expect(page.getByText("Draft plan · dates not set")).toHaveCount(0);

  const afterTrip = (await (
    await page.request.get(`${API_URL}/api/trips/${tripId}`)
  ).json()) as { isDraft: boolean };
  expect(afterTrip.isDraft).toBe(false);

  const activities = (await (
    await page.request.get(`${API_URL}/api/trips/${tripId}/activities`)
  ).json()) as { title: string; startTime: string }[];
  const walk = activities.find((activity) => activity.title === "Sunrise walk");
  expect(new Date(walk!.startTime).toISOString()).toBe(
    "2027-03-10T09:00:00.000Z",
  );

  const expenses = (await (
    await page.request.get(`${API_URL}/api/trips/${tripId}/expenses`)
  ).json()) as { title: string; expenseDate: string }[];
  const lunch = expenses.find((expense) => expense.title === "Draft lunch");
  expect(new Date(lunch!.expenseDate).toISOString()).toBe(
    "2027-03-11T00:00:00.000Z",
  );

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
