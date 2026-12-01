import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const userA = {
  email: `sug-a-${stamp}@example.com`,
  name: "Suggestion Alpha",
  username: `sga_${stamp}`,
};
const userB = {
  email: `sug-b-${stamp}@example.com`,
  name: "Suggestion Beta",
  username: `sgb_${stamp}`,
};
const userC = {
  email: `sug-c-${stamp}@example.com`,
  name: "Suggestion Gamma",
  username: `sgc_${stamp}`,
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

test("friends-of-friends appear as suggestions and disappear after following", async ({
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
      [pageA, userA],
      [pageB, userB],
      [pageC, userC],
    ] as const) {
      await signUp(page, user);
      await claimUsername(page, user.username);
    }

    await pageA.goto(`/u/${userB.username}`);
    await pageA
      .getByRole("button", { name: `Follow @${userB.username}` })
      .click();
    await expect(
      pageA.getByRole("button", { name: `Unfollow @${userB.username}` }),
    ).toBeVisible();

    await pageB.goto(`/u/${userC.username}`);
    await pageB
      .getByRole("button", { name: `Follow @${userC.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${userC.username}` }),
    ).toBeVisible();

    await pageA.goto("/people");
    await expect(
      pageA.getByRole("heading", { name: "Suggested for you" }),
    ).toBeVisible();
    await expect(
      pageA.getByText(userC.name, { exact: true }),
    ).toBeVisible();
    await expect(pageA.getByText("1 mutual connection")).toBeVisible();

    await pageA
      .getByRole("button", { name: `Follow @${userC.username}` })
      .click();
    await expect(
      pageA.getByText(userC.name, { exact: true }),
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
