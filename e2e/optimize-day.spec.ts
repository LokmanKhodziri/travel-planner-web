import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

function uniqueEmail() {
  return `optimize-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUp(page: Page, email: string) {
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Route Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
}

test("a day can be optimized and the new order is saved", async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);

  const tripResponse = await page.request.post(`${apiUrl}/api/trips`, {
    data: {
      title: "Optimize day trip",
      description: "Automated route optimization test.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-11T00:00:00.000Z",
    },
  });
  expect(tripResponse.ok()).toBeTruthy();
  const trip = (await tripResponse.json()) as { id: string };

  const createActivity = async (title: string, start: string) => {
    const response = await page.request.post(
      `${apiUrl}/api/trips/${trip.id}/activities`,
      {
        data: {
          title,
          startTime: start,
          endTime: start.replace(/T(\d\d)/, (_match, hour) =>
            `T${String(Number(hour) + 1).padStart(2, "0")}`,
          ),
          address: "Kuala Lumpur",
        },
      },
    );
    expect(response.ok()).toBeTruthy();
    return (await response.json()) as { id: string; title: string };
  };

  const first = await createActivity("First stop", "2026-12-10T09:00:00.000Z");
  const second = await createActivity("Second stop", "2026-12-10T10:00:00.000Z");
  const third = await createActivity("Third stop", "2026-12-10T11:00:00.000Z");

  await page.route(
    `**/api/trips/${trip.id}/activities/optimize-day`,
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          date: "2026-12-10",
          mode: "driving",
          startActivityId: first.id,
          endActivityId: second.id,
          activities: [
            {
              id: first.id,
              title: first.title,
              startTime: "2026-12-10T09:00:00.000Z",
              endTime: "2026-12-10T10:00:00.000Z",
              order: 0,
            },
            {
              id: third.id,
              title: third.title,
              startTime: "2026-12-10T10:15:00.000Z",
              endTime: "2026-12-10T11:15:00.000Z",
              order: 1,
            },
            {
              id: second.id,
              title: second.title,
              startTime: "2026-12-10T11:30:00.000Z",
              endTime: "2026-12-10T12:30:00.000Z",
              order: 2,
            },
          ],
          segments: [
            {
              fromActivityId: first.id,
              fromTitle: first.title,
              toActivityId: third.id,
              toTitle: third.title,
              distanceText: "1.2 km",
              distanceMeters: 1200,
              durationText: "5 min",
              durationSeconds: 300,
              mode: "driving",
              modeLabel: "Driving",
              autoWalk: false,
            },
            {
              fromActivityId: third.id,
              fromTitle: third.title,
              toActivityId: second.id,
              toTitle: second.title,
              distanceText: "2.0 km",
              distanceMeters: 2000,
              durationText: "8 min",
              durationSeconds: 480,
              mode: "driving",
              modeLabel: "Driving",
              autoWalk: false,
            },
          ],
          currentTravelSeconds: 1800,
          optimizedTravelSeconds: 780,
          savedSeconds: 1020,
        }),
      });
    },
  );

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: /Planner/i }).click();
  await page.getByRole("button", { name: /Optimize route/i }).click();

  await expect(page.getByText(/Saves about 17 min/i)).toBeVisible();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("list").getByText("Third stop")).toBeVisible();

  const applyResponse = page.waitForResponse(
    (response) =>
      response
        .url()
        .includes(`/api/trips/${trip.id}/activities/optimize-day/apply`) &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: /Apply optimized route/i }).click();
  expect((await applyResponse).ok()).toBeTruthy();

  await expect(page.getByRole("dialog")).toBeHidden();

  const activitiesResponse = await page.request.get(
    `${apiUrl}/api/trips/${trip.id}/activities`,
  );
  const activities = (await activitiesResponse.json()) as {
    id: string;
    startTime: string;
    order: number;
  }[];
  const thirdAfter = activities.find((activity) => activity.id === third.id);
  expect(thirdAfter?.startTime).toContain("2026-12-10T10:15:00");
  expect(thirdAfter?.order).toBe(1);

  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
