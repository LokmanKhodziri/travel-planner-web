import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const userA = {
  email: `inbox-a-${stamp}@example.com`,
  name: "Inbox Alpha",
  username: `ina_${stamp}`,
};
const userB = {
  email: `inbox-b-${stamp}@example.com`,
  name: "Inbox Beta",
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

async function deleteAccount(page: Page) {
  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("notifications can be filtered to unread and marked read individually", async ({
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

    await pageB.goto(`/u/${userA.username}`);
    await pageB
      .getByRole("button", { name: `Follow @${userA.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${userA.username}` }),
    ).toBeVisible();

    await pageA.goto("/notifications");
    await expect(
      pageA.getByRole("button", { name: /^Unread\s+1/ }),
    ).toBeVisible();
    await expect(pageA.getByText("New", { exact: true })).toBeVisible();

    await pageA.getByRole("button", { name: "Mark read" }).click();
    await expect(
      pageA.getByRole("button", { name: /^Unread\s+0/ }),
    ).toBeVisible();

    await pageA.getByRole("button", { name: /^Unread/ }).click();
    await expect(pageA.getByText("No unread notifications")).toBeVisible();

    await pageA.getByRole("button", { name: /^All/ }).click();
    await expect(
      pageA.getByText(userB.name, { exact: true }),
    ).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await contextA.close();
    await contextB.close();
  }
});
