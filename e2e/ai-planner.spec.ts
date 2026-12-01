import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";
const onePixelPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl9sAAAAASUVORK5CYII=",
  "base64",
);

function uniqueEmail() {
  return `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUp(page: Page, email: string) {
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("AI Traveler");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
}

async function createTrip(page: Page, title: string) {
  const response = await page.request.post(`${apiUrl}/api/trips`, {
    data: {
      title,
      description: "Automated AI expense test.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
    },
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as { id: string };
}

async function deleteAccount(page: Page) {
  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("an approved AI draft creates a trip with a budget, expenses and revisions", async ({
  page,
}) => {
  const email = uniqueEmail();
  await signUp(page, email);

  const draft = {
    title: "AI Istanbul draft",
    description: "A Muslim-friendly city break.",
    destinationCity: "Istanbul",
    currency: "TRY",
    timeZone: "Europe/Istanbul",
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
    budget: {
      totalAmount: 4500,
      categoryBudgets: { TRANSPORT: 2500, FOOD: 2000 },
    },
    expenses: [
      {
        title: "Airport transfer",
        category: "TRANSPORT",
        amount: 350,
        date: "2026-12-10",
      },
      {
        title: "Halal dinner",
        category: "FOOD",
        amount: 120,
        date: "2026-12-10",
      },
    ],
  };

  const apply = await page.request.post(`${apiUrl}/api/ai/trip-draft/apply`, {
    data: { draft, prompt: "Two days in Istanbul with halal food." },
  });
  expect(apply.status()).toBe(201);
  const trip = (await apply.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await expect(
    page.getByRole("heading", { name: "AI Istanbul draft", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Hagia Sophia")).toBeVisible();

  const budget = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/budget`)
  ).json()) as { totalAmount: number; currency: string };
  expect(budget.totalAmount).toBe(4500);
  expect(budget.currency).toBe("TRY");

  const expenses = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/expenses`)
  ).json()) as { title: string; category: string; amount: number }[];
  expect(expenses.length).toBe(2);
  expect(expenses.map((expense) => expense.category).sort()).toEqual([
    "FOOD",
    "TRANSPORT",
  ]);

  const activities = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/activities`)
  ).json()) as { id: string; title: string }[];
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
        instruction: "Prefer late starts and add a halal dinner.",
        summary: "Moved the first stop later and added a dinner.",
        memoryNotes: ["Prefers late starts"],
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

  const after = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/activities`)
  ).json()) as { title: string }[];
  const titles = after.map((activity) => activity.title);
  expect(titles).toContain("Hagia Sophia (guided)");
  expect(titles).toContain("Halal dinner");
  expect(titles).not.toContain("Topkapi Palace");

  await deleteAccount(page);
});

test("the AI budget modal previews and applies a suggestion", async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  const trip = await createTrip(page, "AI budget trip");

  await page.route(`**/api/ai/trips/${trip.id}/expenses`, async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        suggestion: {
          summary: "A comfortable budget for two travelers.",
          tier: "comfort",
          tierNotes: "Comfort: metro and taxi mix, 4-star stays, mid-range halal food.",
          totalBudget: 1200,
          budget: {
            totalAmount: 1200,
            categoryBudgets: { FOOD: 500, TRANSPORT: 700 },
          },
          dayAllocations: [
            {
              date: "2026-12-10",
              amount: 700,
              focus: "Old city",
              transport: "Metro",
            },
            {
              date: "2026-12-11",
              amount: 500,
              focus: "Market",
              transport: "Taxi",
            },
          ],
          expenses: [
            {
              title: "Halal dinner",
              category: "FOOD",
              amount: 120,
              date: "2026-12-10",
            },
          ],
          warnings: ["This is a sample warning."],
          suggestions: ["Use the metro."],
        },
      }),
    });
  });

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("button", { name: /AI budget:/i }).click();
  await page.getByRole("button", { name: /Suggest budget/i }).click();
  await expect(page.getByText("A comfortable budget for two travelers.")).toBeVisible();
  await expect(page.getByText(/Estimated budget/)).toBeVisible();
  await expect(page.getByText("Day allocation")).toBeVisible();
  await expect(page.getByText("This is a sample warning.")).toBeVisible();
  await page.getByRole("button", { name: /Apply budget/i }).click();

  await expect(page.getByRole("dialog")).toBeHidden();
  const budget = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/budget`)
  ).json()) as { totalAmount: number };
  expect(budget.totalAmount).toBe(1200);
  const expenses = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/expenses`)
  ).json()) as { title: string }[];
  expect(expenses.map((expense) => expense.title)).toContain("Halal dinner");

  await deleteAccount(page);
});

test("a scanned bill pre-fills the expense form", async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  const trip = await createTrip(page, "AI bill trip");

  await page.route(
    `**/api/ai/trips/${trip.id}/expenses/scan`,
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          expense: {
            isReceipt: true,
            title: "Nasi Kandar Pelita",
            amount: 46.5,
            currency: "MYR",
            date: "2026-12-10",
            category: "FOOD",
            notes: "Dinner in Kuala Lumpur",
            confidence: "high",
          },
        }),
      });
    },
  );

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: "Expenses" }).click();
  await page
    .locator('input[type="file"][accept="image/*"]')
    .setInputFiles({ name: "bill.png", mimeType: "image/png", buffer: onePixelPng });

  const description = page.getByPlaceholder("e.g. Grab to KLCC");
  await expect(description).toHaveValue("Nasi Kandar Pelita");
  await expect(page.getByText("Scanned Nasi Kandar Pelita")).toBeVisible();
  await expect(page.locator('input[type="number"]').first()).toHaveValue("46.5");

  const createResponse = page.waitForResponse(
    (response) =>
      response.url().includes(`/api/trips/${trip.id}/expenses`) &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: /Add expense/i }).click();
  expect((await createResponse).ok()).toBeTruthy();

  const expenses = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/expenses`)
  ).json()) as { title: string; amount: number }[];
  expect(expenses.some((expense) => expense.title === "Nasi Kandar Pelita")).toBe(
    true,
  );

  await deleteAccount(page);
});

test("the AI planner collects prayer, halal and pasted-plan context in one pass", async ({
  page,
}) => {
  const email = uniqueEmail();
  await signUp(page, email);

  const draftRequests: {
    destination?: string;
    context?: string;
    answers?: { id: string; answer: string }[];
  }[] = [];

  await page.route("**/api/ai/trip-draft/budget", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        plan: {
          summary: "A comfortable plan for two travelers.",
          tier: "comfort",
          tierNotes: "Comfort: metro and taxi mix, 4-star stays, mid-range halal food.",
          totalBudget: 3000,
          budget: {
            totalAmount: 3000,
            categoryBudgets: { FOOD: 1000, TRANSPORT: 2000 },
          },
          dayAllocations: [
            {
              date: "2026-12-10",
              amount: 2000,
              focus: "Old city",
              transport: "Metro",
            },
            {
              date: "2026-12-11",
              amount: 1000,
              focus: "Market",
              transport: "Taxi",
            },
          ],
          expenses: [
            {
              title: "Halal dinner",
              category: "FOOD",
              amount: 150,
              date: "2026-12-10",
            },
          ],
          warnings: [],
          suggestions: ["Use the metro."],
        },
      }),
    });
  });

  await page.route("**/api/ai/trip-draft", async (route) => {
    draftRequests.push(
      route.request().postDataJSON() as (typeof draftRequests)[number],
    );
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        draft: {
          title: "Relaxed Istanbul",
          description: "A calm family trip with prayer stops.",
          destinationCity: "Istanbul",
          currency: "TRY",
          timeZone: "Europe/Istanbul",
          startDate: "2026-12-10",
          endDate: "2026-12-11",
          dateSuggestions: [
            {
              startDate: "2026-12-10",
              endDate: "2026-12-11",
              reason: "Quiet winter weekdays.",
            },
          ],
          prayerNotes: "Dhuhr and Asr at mosques near the old city.",
          halalNotes: "Halal restaurants in Sultanahmet.",
          days: [
            {
              date: "2026-12-10",
              activities: [
                {
                  title: "Blue Mosque and Dhuhr",
                  startTime: "09:00",
                  endTime: "11:00",
                },
              ],
            },
          ],
        },
      }),
    });
  });

  await page.goto("/trips/new");
  await page.getByRole("button", { name: /Plan with AI/i }).first().click();
  await page
    .getByPlaceholder(/e.g. 5 days in Istanbul/)
    .fill("4 days in Istanbul for 2 people with halal food and pray on time.");
  await page
    .getByPlaceholder(/e.g. Istanbul, Turkey/)
    .fill("Istanbul, Turkey");
  await page
    .getByRole("button", { name: /Already have a plan from another AI/i })
    .click();
  await page
    .getByPlaceholder(/Paste an itinerary from ChatGPT/)
    .fill("Day 1: Blue Mosque, Grand Bazaar, dinner.");
  await page
    .getByRole("combobox", { name: "Prayer style", exact: true })
    .selectOption("on_time");
  await page
    .getByRole("combobox", { name: "Halal food", exact: true })
    .selectOption("strict");
  await page
    .getByRole("combobox", { name: "Pace", exact: true })
    .selectOption("relaxed");
  await page.getByRole("button", { name: /Generate plan/i }).click();

  await expect(page.getByText("Prayer plan:")).toBeVisible();
  const draftBody = draftRequests[0];
  expect(draftBody?.destination).toBe("Istanbul, Turkey");
  expect(draftBody?.context).toContain("Blue Mosque");
  expect(draftBody?.answers).toEqual(
    expect.arrayContaining([
      { id: "prayer", answer: "Pray on time" },
      { id: "halal", answer: "Strict halal" },
      { id: "pace", answer: "Relaxed" },
    ]),
  );

  await page.getByRole("button", { name: /Estimate budget/i }).click();
  await expect(page.getByText("Estimated budget")).toBeVisible();
  await expect(page.getByText(/3,000/)).toBeVisible();

  await deleteAccount(page);
});

test("pasted bill text pre-fills the expense form", async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  const trip = await createTrip(page, "AI bill text trip");

  await page.route(
    `**/api/ai/trips/${trip.id}/expenses/parse-text`,
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          expense: {
            isReceipt: true,
            title: "Nasi Kandar Pelita",
            amount: 46.5,
            currency: "MYR",
            date: "2026-12-10",
            category: "FOOD",
            notes: "Dinner in Kuala Lumpur",
            confidence: "high",
          },
        }),
      });
    },
  );

  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: "Expenses" }).click();
  await page.getByRole("button", { name: /Paste bill text/i }).click();
  await page
    .getByPlaceholder(/Paste the receipt text/i)
    .fill("NASI KANDAR PELITA\nTOTAL MYR 46.50");
  await page.getByRole("button", { name: /Read text/i }).click();

  await expect(page.getByPlaceholder("e.g. Grab to KLCC")).toHaveValue(
    "Nasi Kandar Pelita",
  );
  await expect(page.getByText("Scanned Nasi Kandar Pelita")).toBeVisible();

  const createResponse = page.waitForResponse(
    (response) =>
      response.url().includes(`/api/trips/${trip.id}/expenses`) &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: /Add expense/i }).click();
  expect((await createResponse).ok()).toBeTruthy();

  const expenses = (await (
    await page.request.get(`${apiUrl}/api/trips/${trip.id}/expenses`)
  ).json()) as { title: string }[];
  expect(expenses.some((expense) => expense.title === "Nasi Kandar Pelita")).toBe(
    true,
  );

  await deleteAccount(page);
});
