import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const owner = {
  email: `plans-a-${stamp}@example.com`,
  name: "Plans Alpha",
  username: `pa_${stamp}`,
};
const follower = {
  email: `plans-b-${stamp}@example.com`,
  name: "Plans Beta",
  username: `pb_${stamp}`,
};
const tripTitle = `Follower plan ${stamp}`;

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

test("a trip shared with followers is read-only and can be turned off", async ({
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

    // Owner creates a trip.
    await pageA.goto("/trips/new");
    await pageA.locator('input[name="title"]').fill(tripTitle);
    await pageA
      .locator('textarea[name="description"]')
      .fill("A plan shared with followers.");
    await pageA.locator('input[name="startDate"]').fill("2026-12-10");
    await pageA.locator('input[name="endDate"]').fill("2026-12-12");
    await pageA.getByRole("button", { name: /^Create trip$/ }).click();
    await pageA.waitForURL(/\/trips\/(?!new)[^/]+$/);
    const tripUrl = pageA.url();

    // A non-follower sees the prompt, not the plan.
    await pageB.goto(`/u/${owner.username}`);
    await expect(
      pageB.getByText(`Follow @${owner.username} to see shared plans`),
    ).toBeVisible();
    await expect(pageB.getByText(tripTitle, { exact: true })).toHaveCount(0);

    // Following first means B will receive the share notification.
    await pageB
      .getByRole("button", { name: `Follow @${owner.username}` })
      .click();
    await expect(
      pageB.getByRole("button", { name: `Unfollow @${owner.username}` }),
    ).toBeVisible();

    // Owner enables follower sharing from the share dialog.
    await pageA.getByRole("button", { name: `Share ${tripTitle}` }).click();
    const shareDialog = pageA.getByRole("dialog");
    const followerSwitch = shareDialog.getByRole("switch", {
      name: "Share this trip with followers",
    });
    await expect(followerSwitch).toHaveAttribute("aria-checked", "false");
    await followerSwitch.click();
    await expect(
      shareDialog.getByText(/On · followers can see this plan/i),
    ).toBeVisible();
    await shareDialog
      .getByRole("button", { name: "Close share dialog" })
      .click();

    // The follower gets a notification with a direct read-only link.
    await pageB.goto("/notifications");
    await expect(
      pageB.getByText(/shared a plan with followers/i),
    ).toBeVisible();
    await expect(pageB.getByText(tripTitle, { exact: true })).toBeVisible();
    await pageB.getByRole("link", { name: "View plan" }).click();

    await pageB.waitForURL(
      new RegExp(`/u/${owner.username}/trips/[^/]+$`),
    );
    await expect(
      pageB.getByRole("heading", { name: tripTitle, exact: true }),
    ).toBeVisible();
    await expect(
      pageB.getByText("Shared with followers", { exact: true }),
    ).toBeVisible();
    await expect(
      pageB.getByRole("button", { name: /Suggest a change/i }),
    ).toHaveCount(0);

    // The follower can copy the plan into their own account.
    await pageB.getByRole("button", { name: "Copy this plan" }).click();
    await pageB.waitForURL(/\/trips\/(?!new)[^/]+$/);
    await expect(
      pageB.getByRole("heading", { name: `Copy of ${tripTitle}` }),
    ).toBeVisible();
    const copiedId = pageB.url().split("/").pop();
    const copiedResponse = await pageB.request.get(
      `${apiUrl}/api/trips/${copiedId}`,
    );
    expect(copiedResponse.ok()).toBeTruthy();
    const copied = (await copiedResponse.json()) as {
      role: string;
      visibility: string;
    };
    expect(copied.role).toBe("OWNER");
    expect(copied.visibility).toBe("PRIVATE");

    // The plan appears in B's following feed.
    await pageB.goto("/feed");
    await expect(
      pageB.getByRole("heading", { name: "Following feed", exact: true }),
    ).toBeVisible();
    await expect(pageB.getByText(tripTitle, { exact: true })).toBeVisible();
    await expect(pageB.getByText(owner.name, { exact: true }).first()).toBeVisible();

    // The plan also appears on the owner's public profile.
    await pageB.goto(`/u/${owner.username}`);
    await expect(
      pageB.getByText("Plans shared with followers", { exact: true }),
    ).toBeVisible();
    const tripLink = pageB
      .getByRole("link")
      .filter({ hasText: tripTitle })
      .first();
    await expect(tripLink).toBeVisible();

    // Turning sharing off removes it from the public profile.
    await pageA.goto(tripUrl);
    await pageA.getByRole("button", { name: `Share ${tripTitle}` }).click();
    const offSwitch = pageA
      .getByRole("dialog")
      .getByRole("switch", { name: "Share this trip with followers" });
    await offSwitch.click();
    await expect(
      pageA.getByRole("dialog").getByText(/Off · only trip members/i),
    ).toBeVisible();
    await pageA
      .getByRole("button", { name: "Close share dialog" })
      .click();

    await pageB.goto(`/u/${owner.username}`);
    await expect(
      pageB.getByText("No plans shared with followers yet"),
    ).toBeVisible();
    await pageB.goto("/feed");
    await expect(pageB.getByText("No shared plans yet")).toBeVisible();
    await pageB.goto("/notifications");
    await expect(pageB.getByText(tripTitle, { exact: true })).toHaveCount(0);
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await ownerContext.close();
    await followerContext.close();
  }
});
