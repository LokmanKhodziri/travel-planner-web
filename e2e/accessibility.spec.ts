import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const password = "E2ePassword123!";

function uniqueEmail() {
  return `a11y+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUp(page: Page, email: string) {
  await page.goto("/login");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Create an email account/i }).click();
  await page.locator('input[name="name"]').fill("A11y Tester");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /Sign Up with Email/i }).click();
  await page.waitForURL("**/dashboard");
}

async function audit(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  const significant = results.violations.filter(
    (violation) =>
      violation.impact === "critical" || violation.impact === "serious",
  );

  if (significant.length > 0) {
    console.log(
      `\n[${label}] ${significant.length} serious/critical violations`,
    );
    for (const violation of significant) {
      console.log(
        `- ${violation.id} (${violation.impact}): ${violation.help} [${violation.nodes.length} nodes]`,
      );
      for (const node of violation.nodes) {
        console.log(
          `  ${node.target.join(" ")} :: ${(node.failureSummary ?? "").replace(/\n/g, " ")}`,
        );
      }
    }
  }

  return significant;
}

test("login, dashboard, travelers and trip pages have no serious or critical accessibility issues", async ({
  page,
}) => {
  await page.goto("/login");
  await page.waitForTimeout(500);
  const loginViolations = await audit(page, "login");

  const email = uniqueEmail();
  await signUp(page, email);
  const dashboardViolations = await audit(page, "dashboard");

  await page.goto("/trips/new");
  await page.waitForTimeout(1200);
  const newTripViolations = await audit(page, "new trip");

  const meResponse = await page.request.get(`${API_URL}/api/auth/me`);
  expect(meResponse.ok()).toBeTruthy();
  const me = (await meResponse.json()) as { username?: string | null };

  await page.goto("/people");
  await page.waitForTimeout(1000);
  const peopleViolations = await audit(page, "travelers");

  let profileViolations: Awaited<ReturnType<typeof audit>> = [];
  if (me.username) {
    await page.goto(`/u/${me.username}`);
    await page.waitForTimeout(1000);
    profileViolations = await audit(page, "public profile");
  }

  const tripResponse = await page.request.post(`${API_URL}/api/trips`, {
    data: {
      title: "Accessibility trip",
      description: "Automated accessibility check.",
      startDate: "2026-12-10T00:00:00.000Z",
      endDate: "2026-12-12T00:00:00.000Z",
    },
  });
  expect(tripResponse.ok()).toBeTruthy();
  const trip = (await tripResponse.json()) as { id: string };

  await page.goto(`/trips/${trip.id}`);
  await page.waitForTimeout(1500);
  const tripViolations = await audit(page, "trip");

  const blockers = [
    ...loginViolations,
    ...dashboardViolations,
    ...newTripViolations,
    ...peopleViolations,
    ...profileViolations,
    ...tripViolations,
  ].filter(
    (violation) =>
      violation.impact === "critical" || violation.impact === "serious",
  );
  expect(blockers).toEqual([]);

  await page.request.delete(`${API_URL}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
});
