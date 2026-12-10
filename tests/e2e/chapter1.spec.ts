import { expect, test, type Page } from "@playwright/test";

// One helper per input method. The keyboard project only uses Tab and Enter;
// the touch project only taps. Same script, so both paths stay covered.
type Press = (page: Page, name: string | RegExp) => Promise<void>;

const tabTo: Press = async (page, name) => {
  const target = page.getByRole("button", { name });
  await expect(target).toBeEnabled();
  for (let i = 0; i < 40; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) {
      await page.keyboard.press("Enter");
      return;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`Could not reach "${name}" with Tab`);
};

const tap: Press = async (page, name) => {
  await page.getByRole("button", { name }).tap();
};

test.beforeEach(async ({ page }) => {
  // Safeguarding check: the game must never contact another origin.
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.origin !== "http://localhost:4173" && url.protocol !== "data:")
      throw new Error(`Request left the device: ${req.url()}`);
  });
  page.on("pageerror", (e) => {
    throw e;
  });
});

test("scenes 1 to 3: symptom, inspect, diagnose", async ({ page }, info) => {
  const press = info.project.name === "touch" ? tap : tabTo;
  await page.goto("/");

  await press(page, /^Start/);

  // 1. Symptom
  await expect(
    page.getByRole("heading", { name: "A message from the captain" }),
  ).toBeVisible();
  await expect(page.getByText("ALARM: FUEL SPILL")).toBeVisible();
  await expect(
    page.getByText("Fuel is spilling into the engine room."),
  ).toBeVisible();
  await press(page, /Go to the engine room/);

  // 2. Inspect: Continue stays locked until both things are looked at.
  await expect(
    page.getByRole("heading", { name: "The engine room" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /I've looked/ }),
  ).toBeDisabled();
  await expect(
    page.getByText("Tap 2 more things to look closer."),
  ).toBeVisible();
  await press(page, /Fuel gauge/);
  await expect(page.getByText("The gauge says FULL.")).toBeVisible();
  await expect(
    page.getByText("Tap one more thing to look closer."),
  ).toBeVisible();
  await press(page, /rule card/);
  await expect(
    page.getByText("There is nothing on the card about stopping."),
  ).toBeVisible();
  await press(page, /I've looked/);

  // 3. Diagnose: a wrong pick shows evidence, is ruled out, and lets them pick again.
  await expect(
    page.getByRole("heading", { name: "Why won't ENGINE-1 stop?" }),
  ).toBeVisible();
  await press(page, /Its battery is broken/);
  await expect(page.getByText("Battery light:")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Its battery is broken.*Ruled out/ }),
  ).toBeDisabled();
  await expect(
    page.getByText(/wrong/i).filter({ hasNotText: "colour" }),
  ).toHaveCount(0);

  await press(page, /The fuel is the wrong colour/);
  await expect(page.getByText("Fuel colour today:")).toBeVisible();

  await press(page, /It never checks if the tank is full/);
  await expect(
    page.getByText("Yes! My rule never tells me to check the tank."),
  ).toBeVisible();
  await press(page, /Fix ENGINE-1/);

  await expect(
    page.getByRole("heading", { name: "Fix ENGINE-1" }),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/m3-${info.project.name}-fix.png`,
  });
});

test("checkpoint: a lesson can stop and carry on at the same beat", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Start/ }).click();
  await page.getByRole("button", { name: /Go to the engine room/ }).click();
  await expect(
    page.getByRole("heading", { name: "The engine room" }),
  ).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /Carry on/ }).click();
  await expect(
    page.getByRole("heading", { name: "The engine room" }),
  ).toBeVisible();
});
