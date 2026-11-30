import { test, expect } from "@playwright/test";

// No JavaScript means no React hydration: the server HTML must not be able to
// submit credentials as a GET query before the client handlers are attached.
test.use({ javaScriptEnabled: false });

test("auth forms cannot natively submit credentials before hydration", async ({
  page,
}) => {
  await page.goto("/login");

  const form = page.locator("form").first();
  await expect(form).toHaveAttribute("method", "post");
  await expect(
    page.getByRole("button", { name: /Sign In with Email/i }),
  ).toBeDisabled();

  await page.goto("/forgot-password");
  await expect(page.locator("form").first()).toHaveAttribute("method", "post");
  await expect(
    page.getByRole("button", { name: /Send reset link/i }),
  ).toBeDisabled();
});
