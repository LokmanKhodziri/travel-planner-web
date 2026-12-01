import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const userA = {
  email: `pref-a-${stamp}@example.com`,
  name: "Pref Alpha",
  username: `pra_${stamp}`,
};
const userB = {
  email: `pref-b-${stamp}@example.com`,
  name: "Pref Beta",
};

async function signUp(page: Page, user: { email: string; name: string }) {
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill(user.name);
  await page.locator('input[name="email"]').fill(user.email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
}

async function claimUsername(page: Page, username: string) {
  await page.goto("/profile");
  await page.getByLabel("Username").fill(username);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();
}

async function setPreference(
  page: Page,
  label: string,
  enabled: boolean,
) {
  await page.goto("/profile");
  const checkbox = page.getByLabel(label);
  if (enabled) await checkbox.check();
  else await checkbox.uncheck();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();
}

async function createTrip(page: Page, title: string) {
  const response = await page.request.post(`${apiUrl}/api/trips`, {
    data: {
      title,
      description: "Notification preference test trip.",
      startDate: "2026-12-10",
      endDate: "2026-12-12",
    },
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as { id: string; title: string };
}

async function addMember(page: Page, tripId: string, email: string) {
  const response = await page.request.post(
    `${apiUrl}/api/trips/${tripId}/members`,
    { data: { email, role: "VIEWER" } },
  );
  expect(response.ok()).toBeTruthy();
}

async function deleteAccount(page: Page) {
  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("notification preferences mute followers and trip invites", async ({
  browser,
}) => {
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();

  try {
    await signUp(pageA, userA);
    await claimUsername(pageA, userA.username);
    await signUp(pageB, userB);

    // Follow notifications are muted.
    await setPreference(pageA, "New followers", false);
    await pageB.goto(`/u/${userA.username}`);
    await pageB
      .getByRole("button", { name: `Follow @${userA.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${userA.username}` }),
    ).toBeVisible();

    await pageA.goto("/notifications");
    await expect(pageA.getByText("Nothing here yet")).toBeVisible();

    // Re-enabling and following again creates the notification.
    await setPreference(pageA, "New followers", true);
    await pageB
      .getByRole("button", { name: `Unfollow @${userA.username}` })
      .click();
    await pageB
      .getByRole("button", { name: `Follow @${userA.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${userA.username}` }),
    ).toBeVisible();

    await pageA.goto("/notifications");
    await expect(
      pageA.getByText(userB.name, { exact: true }),
    ).toBeVisible();
    await expect(
      pageA.getByText(/started following you/i),
    ).toBeVisible();

    // Trip invites are muted.
    await setPreference(
      pageA,
      "Trip invites when I am added to a trip",
      false,
    );
    const tripOne = await createTrip(pageB, `Muted invite ${stamp}`);
    await addMember(pageB, tripOne.id, userA.email);

    await pageA.goto("/notifications");
    await expect(pageA.getByText(tripOne.title, { exact: true })).toHaveCount(
      0,
    );

    // Re-enabling and adding to another trip creates the notification.
    await setPreference(
      pageA,
      "Trip invites when I am added to a trip",
      true,
    );
    const tripTwo = await createTrip(pageB, `Active invite ${stamp}`);
    await addMember(pageB, tripTwo.id, userA.email);

    await pageA.goto("/notifications");
    await expect(pageA.getByText(tripTwo.title, { exact: true })).toBeVisible();
    await expect(
      pageA.getByRole("link", { name: "Open trip" }),
    ).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await contextA.close();
    await contextB.close();
  }
});
