import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const owner = {
  email: `comment-a-${stamp}@example.com`,
  name: "Comment Alpha",
  username: `cma_${stamp}`,
};
const follower = {
  email: `comment-b-${stamp}@example.com`,
  name: "Comment Beta",
};
const tripTitle = `Comment plan ${stamp}`;
const commentBody = `Can we add a rest day? ${stamp}`;
const editedBody = `Updated question about pacing ${stamp}`;
const replyBody = `Good idea, adding a rest day ${stamp}`;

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

test("followers can comment on a shared plan and the owner is notified", async ({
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

    const tripResponse = await pageA.request.post(`${apiUrl}/api/trips`, {
      data: {
        title: tripTitle,
        description: "A plan with a follower comment.",
        startDate: "2026-12-10",
        endDate: "2026-12-12",
      },
    });
    expect(tripResponse.ok()).toBeTruthy();
    const trip = (await tripResponse.json()) as { id: string };
    const shareResponse = await pageA.request.patch(
      `${apiUrl}/api/trips/${trip.id}/visibility`,
      { data: { visibility: "FOLLOWERS" } },
    );
    expect(shareResponse.ok()).toBeTruthy();

    await pageB.goto(`/u/${owner.username}`);
    await pageB
      .getByRole("button", { name: `Follow @${owner.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${owner.username}` }),
    ).toBeVisible();

    await pageB.goto(`/u/${owner.username}/trips/${trip.id}`);
    await expect(
      pageB.getByRole("heading", { name: "Questions & comments" }),
    ).toBeVisible();
    await pageB.getByLabel("Add a comment").fill(commentBody);
    await pageB.getByRole("button", { name: "Post comment" }).click();
    await expect(pageB.getByText(commentBody)).toBeVisible();

    // The follower can edit their own comment.
    await pageB.getByRole("button", { name: "Edit", exact: true }).click();
    await pageB.getByLabel("Edit comment").fill(editedBody);
    await pageB.getByRole("button", { name: "Save", exact: true }).click();
    await expect(pageB.getByText(editedBody)).toBeVisible();
    await expect(pageB.getByText(commentBody)).toHaveCount(0);

    // The owner sees the comment on the normal trip page.
    await pageA.goto(`/trips/${trip.id}`);
    await pageA.getByRole("tab", { name: "Comments" }).click();
    await expect(pageA.getByText(editedBody)).toBeVisible();
    await expect(
      pageA.getByText(follower.name, { exact: true }),
    ).toBeVisible();

    // The owner replies to the follower.
    await pageA.getByRole("button", { name: "Reply", exact: true }).click();
    await pageA.getByLabel("Write a reply").fill(replyBody);
    await pageA.getByRole("button", { name: "Post reply" }).click();
    await expect(pageA.getByText(replyBody)).toBeVisible();

    // The follower sees the reply and is notified.
    await pageB.reload();
    await expect(pageB.getByText(replyBody)).toBeVisible();
    await pageB.goto("/notifications");
    await expect(pageB.getByText(/commented on/i)).toBeVisible();
    await expect(
      pageB.getByText(tripTitle, { exact: true }),
    ).toBeVisible();

    // Deleting the parent removes the reply too.
    await pageA.once("dialog", (dialog) => void dialog.accept());
    await pageA
      .getByRole("button", { name: "Delete", exact: true })
      .first()
      .click();
    await expect(pageA.getByText(editedBody)).toHaveCount(0);
    await expect(pageA.getByText(replyBody)).toHaveCount(0);

    await pageB.goto(`/u/${owner.username}/trips/${trip.id}`);
    await expect(pageB.getByText(editedBody)).toHaveCount(0);
    await expect(pageB.getByText(replyBody)).toHaveCount(0);

    // The owner receives a comment notification.
    await pageA.goto("/notifications");
    await expect(pageA.getByText(/commented on/i)).toBeVisible();
    await expect(
      pageA.getByText(tripTitle, { exact: true }),
    ).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await ownerContext.close();
    await followerContext.close();
  }
});
