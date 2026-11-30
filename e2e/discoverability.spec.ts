import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const userA = {
  email: `discover-a-${stamp}@example.com`,
  name: "Discovery Alpha",
  username: `da_${stamp}`,
};
const userB = {
  email: `discover-b-${stamp}@example.com`,
  name: "Discovery Beta",
  username: `db_${stamp}`,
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

async function setDiscoverable(page: Page, enabled: boolean) {
  await page.goto("/profile");
  const toggle = page.getByLabel(/Show me in Travelers/i);
  if (enabled) await toggle.check();
  else await toggle.uncheck();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();
}

async function deleteAccount(page: Page) {
  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("a traveler can leave and rejoin the public directory", async ({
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

    // A is discoverable by default.
    await pageB.goto("/people");
    await pageB
      .getByRole("searchbox", { name: "Search travelers" })
      .fill(userA.username);
    await expect(pageB.getByText(`@${userA.username}`).first()).toBeVisible();

    // After opting out, search no longer finds A.
    await setDiscoverable(pageA, false);
    await pageB.goto("/people");
    await pageB
      .getByRole("searchbox", { name: "Search travelers" })
      .fill(userA.username);
    await expect(pageB.getByText(/No travelers found/i)).toBeVisible();

    // The direct profile link still works.
    await pageB.goto(`/u/${userA.username}`);
    await expect(
      pageB.getByRole("heading", { name: userA.name }),
    ).toBeVisible();

    // Opting back in restores discovery.
    await setDiscoverable(pageA, true);
    await pageB.goto("/people");
    await pageB
      .getByRole("searchbox", { name: "Search travelers" })
      .fill(userA.username);
    await expect(pageB.getByText(`@${userA.username}`).first()).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await contextA.close();
    await contextB.close();
  }
});
