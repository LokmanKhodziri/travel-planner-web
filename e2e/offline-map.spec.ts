import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("shows the offline map estimate once a trip has a location", async ({
  page,
}) => {
  const email = `offline+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Offline Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const tripResponse = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title: `Offline map ${Date.now()}`,
      description: "Offline map panel test.",
      startDate: "2026-12-09T00:00:00.000Z",
      endDate: "2026-12-15T00:00:00.000Z",
      localCurrency: "JPY",
    },
  });
  const trip = (await tripResponse.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: /^Map/ }).click();
  await expect(page.getByText(/Add a location first/i)).toBeVisible();

  await page.request.post(`${API_URL}/api/trips/${trip.id}/locations`, {
    data: {
      address: "Tokyo Station",
      locationTitle: "Tokyo Station",
      latitude: 35.6812,
      longitude: 139.7671,
    },
  });

  await page.reload();
  await page.getByRole("tab", { name: /^Map/ }).click();
  await expect(page.getByText("Take this map with you")).toBeVisible();
  await expect(page.getByText(/About \d+ tiles/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Download map/i })).toBeVisible();

  // The actual offline cache is exercised against a production build, where
  // the service worker is active; see the deployment notes.
  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
