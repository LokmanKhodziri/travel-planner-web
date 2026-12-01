import { test, expect } from "@playwright/test";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const stamp = Date.now().toString(36);
const password = "E2ePassword123!";

async function signUp(
  request: import("@playwright/test").APIRequestContext,
  email: string,
  name: string,
) {
  const response = await request.post(`${apiUrl}/auth/signup`, {
    data: { email, password, name },
  });
  expect(response.status()).toBe(201);
}

async function deleteAccount(
  request: import("@playwright/test").APIRequestContext,
) {
  await request.delete(`${apiUrl}/api/auth/me`, {
    data: { password, confirm: "DELETE" },
  });
}

test("account export includes follows, comments, notifications and safety data", async ({
  browser,
}) => {
  const ownerContext = await browser.newContext();
  const followerContext = await browser.newContext();
  const owner = ownerContext.request;
  const follower = followerContext.request;
  const ownerEmail = `export-a-${stamp}@example.com`;
  const followerEmail = `export-b-${stamp}@example.com`;
  const ownerUsername = `exa_${stamp}`;

  try {
    await signUp(owner, ownerEmail, "Export Alpha");
    await signUp(follower, followerEmail, "Export Beta");

    const usernameResponse = await owner.patch(`${apiUrl}/api/auth/me`, {
      data: { username: ownerUsername },
    });
    expect(usernameResponse.ok()).toBeTruthy();

    const tripResponse = await owner.post(`${apiUrl}/api/trips`, {
      data: {
        title: `Export trip ${stamp}`,
        description: "Export test.",
        startDate: "2026-12-10",
        endDate: "2026-12-12",
      },
    });
    const trip = (await tripResponse.json()) as { id: string };

    await owner.patch(`${apiUrl}/api/trips/${trip.id}/visibility`, {
      data: { visibility: "FOLLOWERS" },
    });
    await follower.post(`${apiUrl}/api/users/${ownerUsername}/follow`);

    const commentResponse = await follower.post(
      `${apiUrl}/api/users/${ownerUsername}/trips/${trip.id}/comments`,
      { data: { body: `Export comment ${stamp}` } },
    );
    expect(commentResponse.status()).toBe(201);
    const comment = (await commentResponse.json()) as { id: string };

    const replyResponse = await owner.post(
      `${apiUrl}/api/trips/${trip.id}/comments`,
      { data: { body: `Export reply ${stamp}`, parentId: comment.id } },
    );
    expect(replyResponse.status()).toBe(201);

    const exportResponse = await owner.get(`${apiUrl}/api/auth/me/export`);
    expect(exportResponse.ok()).toBeTruthy();
    const data = (await exportResponse.json()) as {
      exportVersion: number;
      followers: unknown[];
      following: unknown[];
      commentsAuthored: { body: string }[];
      blocksMade: unknown[];
      reportsMade: unknown[];
      notifications: { type: string }[];
    };

    expect(data.exportVersion).toBe(2);
    expect(data.followers).toHaveLength(1);
    expect(data.following).toHaveLength(0);
    expect(data.commentsAuthored.map((item) => item.body)).toContain(
      `Export reply ${stamp}`,
    );
    expect(data.blocksMade).toHaveLength(0);
    expect(data.reportsMade).toHaveLength(0);
    expect(data.notifications.map((item) => item.type)).toEqual(
      expect.arrayContaining(["FOLLOW", "TRIP_COMMENT"]),
    );
  } finally {
    await deleteAccount(owner);
    await deleteAccount(follower);
    await ownerContext.close();
    await followerContext.close();
  }
});
