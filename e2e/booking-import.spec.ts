import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

const BOOKING = `Flight MH 123 Kuala Lumpur (KUL) → Tokyo (HND)
10 Dec 2026, 09:00 - 12:30

Namba Oriental Hotel
Check-in: 12 Dec 2026, 15:00
Check-out: 14 Dec 2026, 11:00`;

function uniqueEmail() {
  return `booking+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUpAndCreateTrip(page: import("@playwright/test").Page) {
  const email = uniqueEmail();
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Booking Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const response = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title: `Booking Import ${Date.now()}`,
      description: "A trip created to test booking import.",
      startDate: "2026-12-09T00:00:00.000Z",
      endDate: "2026-12-15T00:00:00.000Z",
      localCurrency: "MYR",
    },
  });
  expect(response.ok()).toBeTruthy();
  const trip = (await response.json()) as { id: string };
  return trip.id;
}

test("imports a pasted booking, previews it and adds the chosen stops", async ({
  page,
}) => {
  const tripId = await signUpAndCreateTrip(page);

  await page.goto(`/trips/${tripId}`);
  await page.getByRole("tab", { name: "Planner" }).click();
  await page.getByRole("button", { name: /Import booking/i }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.locator("#booking-text").fill(BOOKING);
  await page.getByRole("button", { name: /Find stops/i }).click();

  await expect(page.getByText(/Found 3 dated stops/i)).toBeVisible();
  await expect(page.getByText(/Flight MH 123/)).toBeVisible();
  await expect(page.getByText(/Check-in · Namba Oriental Hotel/)).toBeVisible();
  await expect(page.getByText(/Check-out · Namba Oriental Hotel/)).toBeVisible();

  await page.getByRole("button", { name: /Add 3 stops/i }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/Imported 3 booking stops/i)).toBeVisible();

  await page.getByRole("button", { name: /^Day 2/ }).click();
  await expect(page.getByText(/Flight MH 123/).first()).toBeVisible();

  await page.getByRole("button", { name: /^Day 4/ }).click();
  await expect(
    page.getByText(/Check-in · Namba Oriental Hotel/).first(),
  ).toBeVisible();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});

test("shows a readable message when the pasted text has no dates", async ({
  page,
}) => {
  const tripId = await signUpAndCreateTrip(page);

  await page.goto(`/trips/${tripId}`);
  await page.getByRole("tab", { name: "Planner" }).click();
  await page.getByRole("button", { name: /Import booking/i }).click();
  await page.locator("#booking-text").fill("Thanks for booking with us. See you soon!");
  await page.getByRole("button", { name: /Find stops/i }).click();

  await expect(page.getByText(/No dated stops found/i)).toBeVisible();
  await expect(page.getByRole("dialog")).toBeVisible();

  await page
    .locator("#booking-text")
    .fill("20 Dec 2026 09:00 - 10:00 A stop after the trip");
  await page.getByRole("button", { name: /Find stops/i }).click();
  await expect(
    page.getByText(/Those dates fall outside this trip/i),
  ).toBeVisible();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
