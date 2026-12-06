import { test, expect, type Page } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

async function signUp(page: Page, email: string) {
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("Offline Privacy");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
}

test("logging out clears private offline data", async ({ page, context }) => {
  const email = `offline-privacy+${Date.now()}@example.com`;
  await signUp(page, email);

  const response = await page.request.post(`${apiUrl}/api/trips`, {
    data: {
      title: `Offline privacy ${Date.now()}`,
      description: "Checks that logout removes saved offline data.",
      startDate: "2026-12-10",
      endDate: "2026-12-12",
    },
  });
  expect(response.ok()).toBeTruthy();
  const trip = (await response.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await page.waitForTimeout(1800);

  const before = await page.evaluate(() =>
    window.localStorage.getItem("musafir-offline-packs-v1"),
  );
  expect(before).toContain(trip.id);

  const jwt = (await context.cookies()).find(
    (cookie) => cookie.name === "jwt",
  )?.value;

  await page.getByRole("button", { name: /Sign Out/i }).click();
  await page.waitForURL("**/");

  const after = await page.evaluate(() => ({
    packs: window.localStorage.getItem("musafir-offline-packs-v1"),
    queue: window.localStorage.getItem("musafir-offline-mutations-v1"),
  }));
  expect(after.packs).toBeNull();
  expect(after.queue).toBeNull();

  // The access token is still valid after logout, so use it to clean up.
  if (jwt) {
    await page.request.delete(`${apiUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${jwt}` },
      data: { password, confirm: "DELETE" },
    });
  }
});
