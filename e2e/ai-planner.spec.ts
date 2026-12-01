import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";
const email = `ai-${Date.now()}@example.com`;

async function signUp(page: Page) {
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("AI Traveler");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
}

test("an approved AI draft creates a trip and revision operations apply", async ({
  page,
}) => {
  await signUp(page);

  const draft = {
    title: "AI Istanbul draft",
    description: "A Muslim-friendly city break.",
    destinationCity: "Istanbul",
    currency: "TRY",
    startDate: "2026-12-10",
    endDate: "2026-12-11",
    dateSuggestions: [
      {
        startDate: "2026-12-10",
        endDate: "2026-12-11",
        reason: "Quiet winter weekdays.",
      },
    ],
    days: [
      {
        date: "2026-12-10",
        activities: [
          { title: "Hagia Sophia", startTime: "09:00", endTime: "11:00" },
          { title: "Spice Bazaar", startTime: "14:00", endTime: "15:30" },
        ],
      },
      {
        date: "2026-12-11",
        activities: [
          { title: "Topkapi Palace", startTime: "10:00", endTime: "12:30" },
        ],
      },
    ],
  };

  const apply = await page.request.post(`${apiUrl}/api/ai/trip-draft/apply`, {
    data: { draft },
  });
  expect(apply.status()).toBe(201);
  const trip = (await apply.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await expect(
    page.getByRole("heading", { name: "AI Istanbul draft", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Hagia Sophia")).toBeVisible();

  const activitiesResponse = await page.request.get(
    `${apiUrl}/api/trips/${trip.id}/activities`,
  );
  const activities = (await activitiesResponse.json()) as {
    id: string;
    title: string;
  }[];
  const hagia = activities.find((activity) => activity.title === "Hagia Sophia");
  const topkapi = activities.find(
    (activity) => activity.title === "Topkapi Palace",
  );
  expect(hagia).toBeTruthy();
  expect(topkapi).toBeTruthy();

  const revision = await page.request.post(
    `${apiUrl}/api/ai/trips/${trip.id}/revise/apply`,
    {
      data: {
        operations: [
          {
            type: "update_activity",
            activityId: hagia!.id,
            title: "Hagia Sophia (guided)",
          },
          {
            type: "add_activity",
            date: "2026-12-11",
            title: "Halal dinner",
            startTime: "19:00",
            endTime: "20:30",
          },
          {
            type: "delete_activity",
            activityId: topkapi!.id,
          },
        ],
      },
    },
  );
  expect(revision.ok()).toBeTruthy();

  const afterResponse = await page.request.get(
    `${apiUrl}/api/trips/${trip.id}/activities`,
  );
  const after = (await afterResponse.json()) as { title: string }[];
  const titles = after.map((activity) => activity.title);
  expect(titles).toContain("Hagia Sophia (guided)");
  expect(titles).toContain("Halal dinner");
  expect(titles).not.toContain("Topkapi Palace");

  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
