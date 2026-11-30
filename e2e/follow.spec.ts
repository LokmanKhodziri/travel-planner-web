import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const userA = {
  email: `follow-a-${stamp}@example.com`,
  name: "Follow Alpha",
  username: `fa_${stamp}`,
};
const userB = {
  email: `follow-b-${stamp}@example.com`,
  name: "Follow Beta",
  username: `fb_${stamp}`,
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
  const input = page.getByLabel("Username");
  await input.fill(username);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();
}

async function deleteAccount(page: Page) {
  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("travelers can follow each other, become friends and invite members by username", async ({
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
    await claimUsername(pageB, userB.username);

    // B finds A's public profile and follows.
    await pageB.goto(`/u/${userA.username}`);
    await expect(
      pageB.getByRole("heading", { name: userA.name }),
    ).toBeVisible();
    await pageB
      .getByRole("button", { name: `Follow @${userA.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${userA.username}` }),
    ).toBeVisible();

    // A gets a follower notification and follows back, creating a friendship.
    await pageA.goto("/notifications");
    await expect(pageA.getByText(userB.name, { exact: true })).toBeVisible();
    await expect(
      pageA.getByText(/started following you/i),
    ).toBeVisible();
    await pageA
      .getByRole("button", { name: `Follow back @${userB.username}` })
      .click();
    await expect(
      pageA.getByText("Following", { exact: true }).first(),
    ).toBeVisible();

    await pageA.goto("/people");
    await pageA.getByRole("button", { name: /^Following/ }).click();
    await expect(pageA.getByText(userB.name, { exact: true })).toBeVisible();
    await expect(pageA.getByText("Friends", { exact: true }).first()).toBeVisible();

    // Mutual counts are visible on the public profile.
    await pageA.goto(`/u/${userA.username}`);
    await expect(pageA.getByText("1", { exact: true }).first()).toBeVisible();
    await expect(pageA.getByText(/followers/i).first()).toBeVisible();

    // Search by username finds the other traveler.
    await pageB.goto("/people");
    await pageB
      .getByRole("searchbox", { name: "Search travelers" })
      .fill(userA.username);
    await expect(pageB.getByText(`@${userA.username}`).first()).toBeVisible();

    // A trip member can be invited by username.
    await pageA.goto("/trips/new");
    await pageA.locator('input[name="title"]').fill(`Follow trip ${stamp}`);
    await pageA
      .locator('textarea[name="description"]')
      .fill("Invite a friend by username.");
    await pageA.locator('input[name="startDate"]').fill("2026-12-10");
    await pageA.locator('input[name="endDate"]').fill("2026-12-12");
    await pageA.getByRole("button", { name: /^Create trip$/ }).click();
    await pageA.waitForURL(/\/trips\/(?!new)[^/]+$/);

    await pageA.getByRole("button", { name: /Members of/ }).click();
    await pageA
      .getByLabel("Member email or username")
      .fill(`@${userB.username}`);
    await pageA.getByRole("button", { name: /^Add$/ }).click();
    await expect(
      pageA.getByRole("link", { name: `@${userB.username}` }),
    ).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await contextA.close();
    await contextB.close();
  }
});
