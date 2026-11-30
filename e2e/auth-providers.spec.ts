import { test, expect } from "@playwright/test";

test("login keeps email and no longer offers GitHub", async ({ page }) => {
  await page.goto("/login");
  await page.waitForTimeout(800);

  await expect(
    page.getByRole("button", { name: /Sign In with Email/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Create an email account/i }),
  ).toBeVisible();

  // GitHub was removed in favour of Facebook.
  await expect(page.getByText(/GitHub/i)).toHaveCount(0);
});
