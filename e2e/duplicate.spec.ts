import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

test("duplicating a trip opens an editable copy", async ({ page }) => {
  const email = `duplicate+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const title = `Duplicate source ${Date.now()}`;

  await page.goto("/login");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Duplicate Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const response = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title,
      description: "Automated duplicate test.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
    },
  });
  expect(response.ok()).toBeTruthy();
  const trip = (await response.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Duplicate trip" }).click();
  await page.waitForFunction(
    (sourceId) => !window.location.pathname.endsWith(sourceId),
    trip.id,
  );
  await page.waitForLoadState("domcontentloaded");

  expect(page.url()).not.toContain(trip.id);
  await expect(
    page.getByRole("heading", { name: `Copy of ${title}`, exact: true }),
  ).toBeVisible();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
