import { expect, test } from "@playwright/test";

const HOST_PASSWORD = process.env.E2E_HOST_PASSWORD ?? "aPPLe#jU1Ce";

test.describe("Host & Voter End-to-End Flow", () => {
  test("unauthenticated /host redirects to login and wrong password shows error", async ({ page }) => {
    await page.goto("/host");
    await expect(page).toHaveURL(/\/auth\/login/);

    await page.getByLabel("Host Password").fill("wrong-password");
    await page.getByRole("button", { name: "Login" }).click();
    await expect(page.getByText("Incorrect password")).toBeVisible();
  });

  test("host logs in, starts session, voter votes and comments, host ends session and logs out", async ({
    browser,
  }) => {
    const hostContext = await browser.newContext();
    const voterContext = await browser.newContext();
    const hostPage = await hostContext.newPage();
    const voterPage = await voterContext.newPage();

    try {
      // 1. Voter opens root page -> sees Loading state
      await voterPage.goto("/");
      await expect(voterPage.getByText(/loading|waiting/i)).toBeVisible();

      // 2. Host logs in -> navigates to /host and connects via SignalR with JWT
      await hostPage.goto("/auth/login");
      await hostPage.getByLabel("Host Password").fill(HOST_PASSWORD);
      await hostPage.getByRole("button", { name: "Login" }).click();
      await expect(hostPage).toHaveURL(/\/host/);
      await expect(hostPage.getByText("Status: Connected")).toBeVisible();

      // 3. Host starts session -> Voter transitions to Voting UI
      await hostPage.getByRole("button", { name: "Start Session" }).click();
      await expect(hostPage.getByRole("button", { name: "End Session" })).toBeVisible();
      await expect(voterPage.getByRole("heading", { name: "Voting" })).toBeVisible();

      // 4. Voter casts Yes vote -> Host sees 1 (100%) on Yes
      await voterPage.getByRole("button", { name: /yes/i }).click();
      await expect(hostPage.getByText("1 (100%)")).toBeVisible();

      // 5. Host ends session -> Host sees Final Votes, Voter returns to Loading
      await hostPage.getByRole("button", { name: "End Session" }).click();
      await expect(hostPage.getByText(/Final Votes/)).toBeVisible();
      await expect(voterPage.getByText(/loading|waiting/i)).toBeVisible();

      // 6. Host returns to settings and logs out -> protected route redirects again
      await hostPage.getByRole("button", { name: "Return to Settings" }).click();
      await hostPage.getByRole("button", { name: "Logout" }).click();
      await expect(hostPage).toHaveURL(/\/auth\/login/);

      await hostPage.goto("/host");
      await expect(hostPage).toHaveURL(/\/auth\/login/);
    } finally {
      await hostContext.close();
      await voterContext.close();
    }
  });
});
