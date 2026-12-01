import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const owner = {
  email: `remove-a-${stamp}@example.com`,
  name: "Remove Alpha",
  username: `rma_${stamp}`,
};
const follower = {
  email: `remove-b-${stamp}@example.com`,
  name: "Remove Beta",
  username: `rmb_${stamp}`,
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

test("a profile owner can remove a follower without blocking them", async ({
  browser,
}) => {
  const ownerContext = await browser.newContext();
  const followerContext = await browser.newContext();
  const pageA = await ownerContext.newPage();
  const pageB = await followerContext.newPage();

  try {
    await signUp(pageA, owner);
    await claimUsername(pageA, owner.username);
    await signUp(pageB, follower);
    await claimUsername(pageB, follower.username);

    await pageB.goto(`/u/${owner.username}`);
    await pageB
      .getByRole("button", { name: `Follow @${owner.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${owner.username}` }),
    ).toBeVisible();

    await pageA.goto("/people");
    await pageA.getByRole("button", { name: /^Followers/ }).click();
    await expect(
      pageA.getByText(follower.name, { exact: true }),
    ).toBeVisible();

    pageA.once("dialog", (dialog) => void dialog.accept());
    await pageA.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(
      pageA.getByText(`@${follower.username} is no longer following you.`),
    ).toBeVisible();
    await expect(
      pageA.getByText(follower.name, { exact: true }),
    ).toHaveCount(0);

    await pageB.goto(`/u/${owner.username}`);
    await expect(
      pageB.getByRole("button", { name: `Follow @${owner.username}` }),
    ).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await ownerContext.close();
    await followerContext.close();
  }
});
