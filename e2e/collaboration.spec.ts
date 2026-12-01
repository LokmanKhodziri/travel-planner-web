import { test, expect, type Page } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";
const photoUrl =
  "https://upload.wikimedia.org/wikipedia/commons/6/6c/Eagle_square_at_Kuah_Langkawi.jpg";

function uniqueEmail(prefix: string) {
  return `${prefix}+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUp(page: Page, email: string, name: string) {
  await page.goto("/login");
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill(name);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
}

async function createTrip(page: Page, title: string) {
  const response = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title,
      description: "Automated collaboration test trip.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
    },
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as { id: string };
}

test("owner invites a viewer, promotes them to editor, and the member leaves", async ({
  page,
  browser,
}) => {
  const ownerEmail = uniqueEmail("roles-owner");
  const viewerEmail = uniqueEmail("roles-viewer");
  const tripTitle = `Roles Trip ${Date.now()}`;

  await signUp(page, ownerEmail, "Role Owner");
  const trip = await createTrip(page, tripTitle);
  await page.goto(`/trips/${trip.id}`);
  await expect(
    page.getByRole("heading", { name: tripTitle, exact: true }),
  ).toBeVisible();
  const ownerCalendar = await page.request.get(
    `${API_URL}/api/trips/${trip.id}/calendar.ics`,
  );
  expect(ownerCalendar.status()).toBe(200);
  expect(ownerCalendar.headers()["content-type"]).toContain("text/calendar");
  expect(await ownerCalendar.text()).toContain("BEGIN:VCALENDAR");

  const photoResponse = await page.request.post(
    `${API_URL}/api/trips/${trip.id}/photos`,
    { data: { url: photoUrl, caption: "E2E photo" } },
  );
  expect(photoResponse.ok()).toBeTruthy();
  await page.getByRole("tab", { name: "Photos" }).click();
  await expect(page.getByText("E2E photo")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Choose photo/ }),
  ).toBeVisible();

  // Sign the viewer up in an isolated browser context.
  const viewerContext = await browser.newContext();
  const viewerPage = await viewerContext.newPage();
  await signUp(viewerPage, viewerEmail, "Role Viewer");
  await viewerPage.goto("/dashboard");

  // Owner adds the viewer.
  await page.getByRole("button", { name: /Members/ }).click();
  await page.getByPlaceholder("Email or @username").fill(viewerEmail);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText(viewerEmail)).toBeVisible();

  // Viewer gets a trip-invite notification with a direct link.
  await viewerPage.goto("/notifications");
  await expect(viewerPage.getByText(/added you to/i)).toBeVisible();
  await expect(
    viewerPage.getByText(tripTitle, { exact: true }),
  ).toBeVisible();
  await viewerPage.getByRole("link", { name: "Open trip" }).click();
  await viewerPage.waitForURL(`**/trips/${trip.id}`);

  // Viewer sees a read-only trip.
  await expect(viewerPage.getByText("View only")).toBeVisible();
  await expect(
    viewerPage.getByRole("button", { name: /^Members/ }),
  ).toBeVisible();
  await expect(
    viewerPage.getByRole("button", { name: /^Share/ }),
  ).toHaveCount(0);
  await expect(
    viewerPage.getByRole("link", { name: /Add Location/i }),
  ).toHaveCount(0);
  await expect(viewerPage.getByRole("tab", { name: "Planner" })).toHaveCount(0);
  await expect(viewerPage.getByRole("tab", { name: "Expenses" })).toHaveCount(0);

  const viewerCalendar = await viewerContext.request.get(
    `${API_URL}/api/trips/${trip.id}/calendar.ics`,
  );
  expect(viewerCalendar.status()).toBe(200);
  expect(await viewerCalendar.text()).toContain("BEGIN:VCALENDAR");

  await viewerPage.getByRole("tab", { name: "Photos" }).click();
  await expect(viewerPage.getByText("E2E photo")).toBeVisible();
  await expect(
    viewerPage.getByRole("button", { name: /Choose photo/ }),
  ).toHaveCount(0);
  const viewerPhotoAttempt = await viewerContext.request.post(
    `${API_URL}/api/trips/${trip.id}/photos`,
    { data: { url: photoUrl, caption: "Viewer photo" } },
  );
  expect(viewerPhotoAttempt.status()).toBe(404);

  // Owner promotes the viewer to editor.
  const roleSelect = page.locator('select[aria-label^="Role for"]').first();
  await roleSelect.selectOption("EDITOR");
  await expect(roleSelect).toHaveValue("EDITOR");
  await page.getByRole("button", { name: /Close members dialog/i }).click();

  // Editor can edit but cannot manage the trip.
  await viewerPage.reload();
  await expect(viewerPage.getByText("Editor access")).toBeVisible();
  await expect(
    viewerPage.getByRole("link", { name: /Add Location/i }),
  ).toBeVisible();
  await expect(viewerPage.getByRole("tab", { name: "Planner" })).toBeVisible();
  await expect(
    viewerPage.getByRole("button", { name: /^Share/ }),
  ).toHaveCount(0);

  // Editor leaves, then loses access.
  page.once("dialog", (dialog) => void dialog.accept());
  await viewerPage.getByRole("button", { name: /^Members/ }).click();
  viewerPage.once("dialog", (dialog) => void dialog.accept());
  await viewerPage.getByRole("button", { name: /Leave/ }).click();
  await viewerPage.waitForURL("**/dashboard");
  await viewerPage.goto(`/trips/${trip.id}`);
  await expect(viewerPage.getByText("Trip Not Found.")).toBeVisible();

  // Leaving removes the trip-invite notification.
  await viewerPage.goto("/notifications");
  await expect(viewerPage.getByText(tripTitle, { exact: true })).toHaveCount(0);

  // Add a plan change so the activity log covers expenses and activities.
  const expenseResponse = await page.request.post(
    `${API_URL}/api/trips/${trip.id}/expenses`,
    {
      data: {
        title: "Activity dinner",
        amount: 20,
        currency: "MYR",
        category: "FOOD",
        expenseDate: "2026-12-10",
      },
    },
  );
  expect(expenseResponse.ok()).toBeTruthy();
  const activityResponse = await page.request.post(
    `${API_URL}/api/trips/${trip.id}/activities`,
    {
      data: {
        title: "Activity walk",
        startTime: "2026-12-10T10:00:00.000Z",
        endTime: "2026-12-10T11:00:00.000Z",
      },
    },
  );
  expect(activityResponse.ok()).toBeTruthy();

  // The owner can see the membership and plan history.
  await page.goto(`/trips/${trip.id}`);
  await page.getByRole("tab", { name: "Activity" }).click();
  await expect(
    page.getByText(/added Role Viewer as viewer/i),
  ).toBeVisible();
  await expect(
    page.getByText(/changed Role Viewer's role from viewer to editor/i),
  ).toBeVisible();
  await expect(page.getByText(/left the trip/i)).toBeVisible();
  await expect(
    page.getByText(/added an expense: Activity dinner/i),
  ).toBeVisible();
  await expect(
    page.getByText(/added an activity: Activity walk/i),
  ).toBeVisible();

  // Clean up both accounts.
  await viewerContext.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
  await viewerContext.close();
});

test("activity and expense changes made offline sync after reconnect", async ({
  page,
  context,
}) => {
  const email = uniqueEmail("offline");
  const tripTitle = `Offline Trip ${Date.now()}`;

  await signUp(page, email, "Offline Tester");
  const trip = await createTrip(page, tripTitle);
  await page.goto(`/trips/${trip.id}`);

  await context.setOffline(true);
  await page.getByRole("tab", { name: "Planner" }).click();
  await page.getByRole("button", { name: "Add activity" }).first().click();
  await page.locator('input[name="title"]').fill("Offline E2E activity");
  await page
    .locator("form")
    .getByRole("button", { name: "Add activity" })
    .click();
  await expect(page.getByText(/Saved on this device/i).first()).toBeVisible();

  await page.getByRole("tab", { name: "Expenses" }).click();
  const expenseForm = page
    .locator("form")
    .filter({ has: page.getByRole("heading", { name: "Add expense" }) });
  await expenseForm
    .locator('input[placeholder="e.g. Grab to KLCC"]')
    .fill("Offline E2E expense");
  await expenseForm.locator('input[type="number"]').first().fill("15");
  await expenseForm.getByRole("button", { name: "Add expense" }).click();
  await expect(page.getByText("Offline E2E expense")).toBeVisible();

  await context.setOffline(false);

  await expect
    .poll(
      async () => {
        const response = await page.request.get(
          `${API_URL}/api/trips/${trip.id}/activities`,
        );
        const activities = (await response.json()) as { title: string }[];
        return activities.map((activity) => activity.title);
      },
      { timeout: 20_000 },
    )
    .toContain("Offline E2E activity");

  await expect
    .poll(
      async () => {
        const response = await page.request.get(
          `${API_URL}/api/trips/${trip.id}/expenses`,
        );
        const expenses = (await response.json()) as { title: string }[];
        return expenses.map((expense) => expense.title);
      },
      { timeout: 20_000 },
    )
    .toContain("Offline E2E expense");

  const queueLength = await page.evaluate(() => {
    const raw = localStorage.getItem("musafir-offline-mutations-v1");
    return raw ? JSON.parse(raw).length : 0;
  });
  expect(queueLength).toBe(0);

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
