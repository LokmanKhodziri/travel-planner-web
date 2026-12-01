import { test, expect } from "@playwright/test";

const email = `e2e+${Date.now()}@example.com`;
const password = "E2ePassword123!";
const tripTitle = `E2E Trip ${Date.now()}`;
const coverUrl =
  "https://upload.wikimedia.org/wikipedia/commons/6/6c/Eagle_square_at_Kuah_Langkawi.jpg";

test("signup, trip cover, expenses, sharing, suggestion and account deletion", async ({
  page,
  browser,
}) => {
  // Sign up
  await page.goto("/login");
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await expect(page.locator('input[name="name"]')).toBeVisible();
  await page.locator('input[name="name"]').fill("E2E Traveler");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
  await expect(page.getByText("Verify your email address")).toBeVisible();

  // Create a trip with a manual cover URL.
  await page.goto("/trips/new");
  await page.locator('input[name="title"]').fill(tripTitle);
  await page
    .locator('textarea[name="description"]')
    .fill("Automated end-to-end test trip.");
  await page.locator('input[name="startDate"]').fill("2026-12-10");
  await page.locator('input[name="endDate"]').fill("2026-12-12");
  await page.getByRole("button", { name: /Upload Use your own image/i }).click();
  await page.locator('input[type="url"]').fill(coverUrl);
  await page.getByRole("button", { name: /Use URL/i }).click();
  await expect(
    page.locator('img[alt="Uploaded trip cover preview"]'),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Create trip$/ }).click();
  await page.waitForURL(/\/trips\/(?!new)[^/]+$/);

  await expect(
    page.getByRole("heading", { name: tripTitle, exact: true }),
  ).toBeVisible();
  await expect(page.locator(`img[alt="${tripTitle}"]`).first()).toBeVisible();

  // Add travelers and an expense, then check settle-up.
  await page.getByRole("tab", { name: "Expenses" }).click();
  const travelerInput = page.getByPlaceholder("Add a traveler by name");
  for (const name of ["Aisyah", "Omar"]) {
    await travelerInput.fill(name);
    await page.getByRole("button", { name: /^Add$/ }).click();
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
  }
  await page.getByPlaceholder("e.g. Grab to KLCC").fill("E2E dinner");
  await page.locator('input[type="number"][placeholder="0.00"]').fill("100");
  await page.getByLabel("Paid by").selectOption("Aisyah");
  await page.getByRole("button", { name: /^Add expense$/ }).click();
  await expect(
    page.getByRole("heading", { name: "Who owes whom" }),
  ).toBeVisible();
  await expect(page.getByText("Omar pays Aisyah")).toBeVisible();
  await expect(page.getByText("MYR 50.00")).toBeVisible();

  // Share the trip and leave a guest suggestion.
  await page.getByRole("button", { name: /^Share / }).click();
  await page.getByRole("button", { name: /Create view-only link/i }).click();
  const shareInput = page.locator("#share-url");
  await expect(shareInput).toBeVisible();
  await expect(shareInput).not.toHaveValue("");
  const shareUrl = await shareInput.inputValue();
  expect(shareUrl).toContain("/shared/");
  await page.getByRole("button", { name: /Close share dialog/i }).click();

  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  await guestPage.goto(shareUrl);
  await expect(
    guestPage.getByRole("heading", { name: tripTitle, exact: true }),
  ).toBeVisible();
  await expect(guestPage.getByText("No suggestions yet")).toBeVisible();
  await guestPage.getByLabel("Your name").fill("E2E Guest");
  await guestPage
    .getByLabel("Your suggestion")
    .fill("Please add a mosque stop before the airport.");
  await guestPage.getByRole("button", { name: /Send suggestion/i }).click();
  await expect(
    guestPage.getByText("Sent. The trip owner will see your suggestion."),
  ).toBeVisible();
  await guestContext.close();

  // Owner sees and resolves the suggestion.
  await page.getByRole("button", { name: /^Share / }).click();
  await expect(page.getByText("E2E Guest")).toBeVisible();
  await expect(
    page.getByText("Please add a mosque stop before the airport."),
  ).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: /^Stop sharing$/ }).click();
  await page.getByRole("button", { name: /Close share dialog/i }).click();

  // Revoked link no longer works.
  const revokedContext = await browser.newContext();
  const revokedPage = await revokedContext.newPage();
  await revokedPage.goto(shareUrl);
  await expect(
    revokedPage.getByText(/no longer available/i).first(),
  ).toBeVisible();
  await revokedContext.close();

  // Export data is available from the profile.
  await page.goto("/profile");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download my data/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^musafir-go-export-.*\.json$/);

  // Delete the account and confirm the credentials no longer work.
  await page.getByRole("button", { name: /Delete my account/i }).click();
  await page.getByLabel(/Confirm your password/i).fill(password);
  await page.getByLabel(/Type DELETE to confirm/i).fill("DELETE");
  await page.getByRole("button", { name: /Permanently delete account/i }).click();
  await page.waitForURL(/account=deleted/);

  await page.goto("/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign In with Email/i }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
});
