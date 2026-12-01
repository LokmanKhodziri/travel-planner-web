import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const users = {
  a: { email: `feed-a-${stamp}@example.com`, name: "Feed Alpha", username: `ffa_${stamp}` },
  b: { email: `feed-b-${stamp}@example.com`, name: "Feed Beta", username: `ffb_${stamp}` },
  c: { email: `feed-c-${stamp}@example.com`, name: "Feed Gamma", username: `ffc_${stamp}` },
};
const friendUpcoming = `Friend upcoming ${stamp}`;
const friendPast = `Friend past ${stamp}`;
const nonFriendUpcoming = `Nonfriend upcoming ${stamp}`;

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

async function createSharedTrip(
  page: Page,
  title: string,
  startDate: string,
  endDate: string,
) {
  const response = await page.request.post(`${apiUrl}/api/trips`, {
    data: { title, description: "Feed filter test.", startDate, endDate },
  });
  expect(response.ok()).toBeTruthy();
  const trip = (await response.json()) as { id: string };
  const share = await page.request.patch(
    `${apiUrl}/api/trips/${trip.id}/visibility`,
    { data: { visibility: "FOLLOWERS" } },
  );
  expect(share.ok()).toBeTruthy();
}

async function deleteAccount(page: Page) {
  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("the following feed filters by friends and upcoming dates", async ({
  browser,
}) => {
  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const contextC = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  const pageC = await contextC.newPage();

  try {
    for (const [page, user] of [
      [pageA, users.a],
      [pageB, users.b],
      [pageC, users.c],
    ] as const) {
      await signUp(page, user);
      await claimUsername(page, user.username);
    }

    await pageA.request.post(`${apiUrl}/api/users/${users.b.username}/follow`);
    await pageA.request.post(`${apiUrl}/api/users/${users.c.username}/follow`);
    await pageB.request.post(`${apiUrl}/api/users/${users.a.username}/follow`);

    await createSharedTrip(pageB, friendUpcoming, "2027-01-10", "2027-01-12");
    await createSharedTrip(pageB, friendPast, "2025-01-10", "2025-01-12");
    await createSharedTrip(
      pageC,
      nonFriendUpcoming,
      "2027-02-10",
      "2027-02-12",
    );

    await pageA.goto("/feed?scope=friends");
    await expect(
      pageA.getByText(friendUpcoming, { exact: true }),
    ).toBeVisible();
    await expect(pageA.getByText(friendPast, { exact: true })).toBeVisible();
    await expect(
      pageA.getByText(nonFriendUpcoming, { exact: true }),
    ).toHaveCount(0);

    await pageA.goto("/feed?when=upcoming");
    await expect(
      pageA.getByText(friendUpcoming, { exact: true }),
    ).toBeVisible();
    await expect(
      pageA.getByText(nonFriendUpcoming, { exact: true }),
    ).toBeVisible();
    await expect(pageA.getByText(friendPast, { exact: true })).toHaveCount(0);

    await pageA.goto("/feed?when=past");
    await expect(pageA.getByText(friendPast, { exact: true })).toBeVisible();
    await expect(
      pageA.getByText(friendUpcoming, { exact: true }),
    ).toHaveCount(0);
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await deleteAccount(pageC);
    await contextA.close();
    await contextB.close();
    await contextC.close();
  }
});
