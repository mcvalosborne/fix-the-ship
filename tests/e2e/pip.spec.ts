import { expect, test, type Page } from "@playwright/test";

type Press = (page: Page, name: string | RegExp) => Promise<void>;
const tabTo: Press = async (page, name) => {
  const target = page.getByRole("button", { name, exact: typeof name === "string" });
  await expect(target).toBeEnabled();
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return void (await page.keyboard.press("Enter"));
    await page.keyboard.press("Tab");
  }
  throw new Error(`Could not reach "${name}" with Tab`);
};
const tap: Press = async (page, name) => {
  await page.getByRole("button", { name, exact: typeof name === "string" }).tap();
};

const readAloud = (page: Page, on: boolean) =>
  page.addInitScript((v) => localStorage.setItem("fix-the-ship:read-aloud", v), on ? "on" : "off");

test.beforeEach(async ({ page }) => {
  page.on("request", (req) => {
    if (new URL(req.url()).origin !== "http://localhost:4173") throw new Error(`Request left the device: ${req.url()}`);
  });
  page.on("pageerror", (e) => {
    throw e;
  });
});

test.describe("Pip", () => {
  test.use({ reducedMotion: "reduce" });

  test("a 5-year-old's run: all five levels, then back to the start", async ({ page }, info) => {
    const press = info.project.name === "touch" ? tap : tabTo;
    await readAloud(page, false);
    await page.goto("/");
    await press(page, /^Start Pip/);

    // 1. One hop.
    await expect(page.getByText("Tap an arrow. Then tap Go.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Go!" })).toBeDisabled();
    await press(page, "right");
    await press(page, "Go!");
    await expect(page.getByText("You did it! Pip got the spanner!")).toBeVisible();
    await press(page, /Next/);

    // 2. Three hops, round the box. First a bump, then the fix.
    await expect(page.getByText("Pip needs three hops this time.")).toBeVisible();
    await press(page, "up");
    await press(page, "right");
    await press(page, "right");
    await press(page, "Go!");
    await expect(page.getByText("Boing! Pip bumped into something.")).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/\bwrong\b|mistake|fail/i);
    await press(page, "Box 1: up"); // tap a filled box to empty it
    await press(page, "Box 2: right");
    await press(page, "Box 3: right");
    await press(page, "right");
    await press(page, "right");
    await press(page, "up");
    await press(page, "Go!");
    await expect(page.getByText("You did it! Pip got the spanner!")).toBeVisible();
    await press(page, /Next/);

    // 3. Predict: Go stays off until there is a guess.
    await expect(page.getByText("Where will Pip land? Tap a square.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Go!" })).toBeDisabled();
    await press(page, "row 3, square 3");
    await press(page, "Go!");
    await expect(page.getByText("Yes! You knew where Pip would land!")).toBeVisible();
    await press(page, /Next/);

    // 4. Fix the bug: run it as it is, then swap the bad arrow.
    await expect(page.getByText("Oh no! One arrow is a bug.")).toBeVisible();
    await press(page, "Go!");
    await expect(page.getByText("Boing! Pip bumped into something.")).toBeVisible();
    await press(page, "Box 2: down");
    await press(page, "right");
    await expect(page.getByRole("button", { name: "Box 2: right" })).toBeVisible();
    await press(page, "Go!");
    await expect(page.getByText("You did it! Pip got the spanner!")).toBeVisible();
    await press(page, /Next/);

    // 5. Hop, hop, hop… stop.
    await expect(page.getByText("Tap a box to put stop there.")).toBeVisible();
    await press(page, "Box 2: right");
    await press(page, "Go!");
    await expect(page.getByText("Pip stopped. The spanner is not here.")).toBeVisible();
    await press(page, "Box 3: right"); // moves the stop card along
    await expect(page.getByRole("button", { name: "Box 2: right" })).toBeVisible();
    await press(page, "Go!");
    await expect(page.getByText("You did it! Pip got the spanner!")).toBeVisible();
    await press(page, /Next/);

    await expect(page.getByText("You fixed every bug!")).toBeVisible();
    await press(page, /Done/);
    await expect(page.getByRole("heading", { name: "Fix the Ship" })).toBeVisible();
  });

  test("checkpoint: Pip carries on at the level reached", async ({ page }) => {
    await readAloud(page, false);
    await page.goto("/");
    await page.getByRole("button", { name: /^(Start|Carry on with) Pip/ }).click();
    await page.getByRole("button", { name: "right", exact: true }).click();
    await page.getByRole("button", { name: "Go!" }).click();
    await page.getByRole("button", { name: /Next/ }).click();
    await expect(page.getByText("Pip needs three hops this time.")).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: /^(Start|Carry on with) Pip/ }).click();
    await expect(page.getByText("Pip needs three hops this time.")).toBeVisible();
  });

  test("with Read aloud on, Pip moves on by itself after a success", async ({ page }) => {
    await readAloud(page, true);
    await page.goto("/");
    await page.getByRole("button", { name: /^(Start|Carry on with) Pip/ }).click();
    await expect(page.getByRole("button", { name: /^(Listen|Listen to all)$/ })).toHaveCount(0);
    await page.getByRole("button", { name: "right", exact: true }).click();
    await page.getByRole("button", { name: "Go!" }).click();
    await expect(page.getByText("Pip needs three hops this time.")).toBeVisible({ timeout: 15000 });
  });
});
