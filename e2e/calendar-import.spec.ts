import { test, expect } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Musafir E2E//EN
BEGIN:VEVENT
UID:e2e-museum
DTSTAMP:20261130T000000Z
DTSTART:20261210T090000Z
DTEND:20261210T103000Z
SUMMARY:Imported museum
LOCATION:Osaka
END:VEVENT
END:VCALENDAR`;

test("importing an ICS file adds planner activities", async ({ page }) => {
  const email = `import+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const title = `Import source ${Date.now()}`;

  await page.goto("/login");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Import Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");

  const response = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title,
      description: "Automated calendar import test.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
    },
  });
  expect(response.ok()).toBeTruthy();
  const trip = (await response.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: "Planner" }).click();
  await page.locator('input[accept*=".ics"]').setInputFiles({
    name: "plan.ics",
    mimeType: "text/calendar",
    buffer: Buffer.from(ics),
  });

  await expect(page.getByText(/Imported 1 event/)).toBeVisible();
  await expect(page.getByText("Imported museum")).toBeVisible();

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
