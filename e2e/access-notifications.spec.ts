import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";
const owner = {
  email: `access-a-${stamp}@example.com`,
  name: "Access Owner",
};
const viewer = {
  email: `access-b-${stamp}@example.com`,
  name: "Access Viewer",
};
const tripTitle = `Access trip ${stamp}`;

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

async function deleteAccount(page: Page) {
  await page.request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("members are notified when their role changes or access is removed", async ({
  browser,
}) => {
  const ownerContext = await browser.newContext();
  const viewerContext = await browser.newContext();
  const pageA = await ownerContext.newPage();
  const pageB = await viewerContext.newPage();

  try {
    await signUp(pageA, owner);
    await signUp(pageB, viewer);

    const tripResponse = await pageA.request.post(`${apiUrl}/api/trips`, {
      data: {
        title: tripTitle,
        description: "Access notification test.",
        startDate: "2026-12-10",
        endDate: "2026-12-12",
      },
    });
    const trip = (await tripResponse.json()) as { id: string };

    const memberResponse = await pageA.request.post(
      `${apiUrl}/api/trips/${trip.id}/members`,
      { data: { email: viewer.email, role: "VIEWER" } },
    );
    expect(memberResponse.status()).toBe(201);
    const member = (await memberResponse.json()) as { id: string };

    await pageB.goto("/notifications");
    await expect(pageB.getByText(/added you to/i)).toBeVisible();

    await pageA.request.patch(
      `${apiUrl}/api/trips/${trip.id}/members/${member.id}`,
      { data: { role: "EDITOR" } },
    );
    await pageB.reload();
    await expect(
      pageB.getByText(
        new RegExp(`changed your role on\\s+${tripTitle}`, "i"),
      ),
    ).toBeVisible();
    await expect(
      pageB.getByRole("link", { name: "Open trip" }).first(),
    ).toBeVisible();

    await pageA.request.delete(
      `${apiUrl}/api/trips/${trip.id}/members/${member.id}`,
    );
    await pageB.reload();
    await expect(
      pageB.getByText(
        new RegExp(`removed you from\\s+${tripTitle}`, "i"),
      ),
    ).toBeVisible();
    await expect(pageB.getByText("Access removed")).toBeVisible();
  } finally {
    await deleteAccount(pageA);
    await deleteAccount(pageB);
    await ownerContext.close();
    await viewerContext.close();
  }
});
