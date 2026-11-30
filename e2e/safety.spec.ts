import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const userA = {
  email: `safety-a-${stamp}@example.com`,
  name: "Safety Alpha",
  username: `sa_${stamp}`,
};
const userB = {
  email: `safety-b-${stamp}@example.com`,
  name: "Safety Beta",
  username: `sb_${stamp}`,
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

test("a traveler can block, report, and later unblock someone", async ({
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

    // B follows A so blocking also has a notification and follow to clean up.
    await pageB.goto(`/u/${userA.username}`);
    await pageB
      .getByRole("button", { name: `Follow @${userA.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${userA.username}` }),
    ).toBeVisible();

    // A reports B from the public profile.
    await pageA.goto(`/u/${userB.username}`);
    await pageA.getByRole("button", { name: "Report", exact: true }).click();
    const reportDialog = pageA.getByRole("dialog");
    await expect(reportDialog).toBeVisible();
    await reportDialog.getByLabel("Reason").selectOption("HARASSMENT");
    await reportDialog
      .getByLabel(/Details/)
      .fill("Automated safety check for repeated unwanted messages.");
    await reportDialog.getByRole("button", { name: "Send report" }).click();
    await expect(pageA.getByText(/Report sent/i)).toBeVisible();
    await pageA.getByRole("button", { name: "Close", exact: true }).click();

    // A blocks B. The block removes follows and notifications in both directions.
    pageA.once("dialog", (dialog) => void dialog.accept());
    await pageA.getByRole("button", { name: "Block", exact: true }).click();
    await pageA.waitForURL("**/people");

    await pageA.goto("/notifications");
    await expect(pageA.getByText("Nothing here yet")).toBeVisible();
    await expect(pageA.getByText(userB.name, { exact: true })).toHaveCount(0);

    // B can no longer view A's profile or find them in search.
    await pageB.goto(`/u/${userA.username}`);
    await expect(
      pageB.getByRole("heading", { name: "This page is off the map" }),
    ).toBeVisible();

    // A sees B in the blocked list and can unblock.
    await pageA.goto("/settings/blocked");
    await expect(pageA.getByText(userB.name, { exact: true })).toBeVisible();
    await pageA.getByRole("button", { name: "Unblock" }).click();
    await expect(pageA.getByText(/is unblocked/i)).toBeVisible();
    await expect(pageA.getByText(userB.name, { exact: true })).toHaveCount(0);

    // Access is restored after unblocking.
    await pageB.goto(`/u/${userA.username}`);
    await expect(
      pageB.getByRole("heading", { name: userA.name }),
    ).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await contextA.close();
    await contextB.close();
  }
});
