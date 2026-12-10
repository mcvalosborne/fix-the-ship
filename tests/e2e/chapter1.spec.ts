import { expect, test, type Locator, type Page } from "@playwright/test";

// Eval 3: "a scripted child completes Chapter 1 by keyboard only and by touch only".
// The keyboard project only presses Tab and Enter; the touch project only taps.
type Press = (page: Page, name: string | RegExp) => Promise<void>;

const tabTo: Press = async (page, name) => {
  const target = page.getByRole("button", { name });
  await expect(target).toBeEnabled();
  for (let i = 0; i < 80; i++) {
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

const pressFor = (project: string) => (project === "touch" ? tap : tabTo);

/** Read aloud is on by default; most tests turn it off so nothing moves by itself. */
async function readAloud(page: Page, on: boolean) {
  await page.addInitScript(
    (v) => localStorage.setItem("fix-the-ship:read-aloud", v),
    on ? "on" : "off",
  );
}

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

async function playToFix(page: Page, press: Press) {
  await page.goto("/");
  await press(page, /^Start the robot crew/);

  // 1. Symptom
  await expect(
    page.getByRole("heading", { name: "A message from the captain" }),
  ).toBeVisible();
  await expect(page.getByText("ALARM: FUEL SPILL")).toBeVisible();
  await press(page, /Go to the engine room/);

  // 2. Inspect: next stays locked until both things are looked at.
  await expect(
    page.getByRole("heading", { name: "The engine room" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /I've looked/ }),
  ).toBeDisabled();
  await press(page, /Fuel gauge/);
  await expect(page.getByText("The gauge says FULL.")).toBeVisible();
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
    page.getByRole("button", { name: /battery.*Ruled out/ }),
  ).toBeDisabled();
  await press(page, /It never checks if the tank is full/);
  await expect(
    page.getByText("Yes! My rule never tells me to check the tank."),
  ).toBeVisible();
  await press(page, /Fix ENGINE-1/);
  await expect(
    page.getByRole("heading", { name: "Fix ENGINE-1" }),
  ).toBeVisible();
}

const outcome = (page: Page) => page.locator("[data-outcome]");
const gap = (page: Page, kind: "DO" | "CHECK") =>
  page.getByRole("button", { name: new RegExp(`^${kind} gap`) });

test.describe("full chapter", () => {
  test.use({ reducedMotion: "reduce" });
  test.beforeEach(({ page }) => readAloud(page, false));

  test("Chapter 1 start to finish, trying every kind of answer", async ({
    page,
  }, info) => {
    const press = pressFor(info.project.name);
    await playToFix(page, press);
    await expect(page.getByRole("button", { name: "Test" })).toBeDisabled();

    // One tap per block: each block goes straight into its own gap.
    await press(page, /^DO add fuel/);
    await expect(gap(page, "DO")).toHaveAccessibleName(/add fuel/);
    await press(page, /^CHECK tank is empty/);
    await expect(gap(page, "CHECK")).toHaveAccessibleName(/tank is empty/);

    // Stops too soon. No Continue.
    await press(page, "Test");
    await expect(outcome(page)).toHaveAttribute(
      "data-outcome",
      "stops-too-soon",
    );
    await expect(
      page.getByText("It stopped before adding any fuel.", { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Continue/ })).toHaveCount(0);

    // Never stops: swap blocks straight away, no extra step.
    await press(page, /^DO open hatch/);
    await press(page, /^CHECK tank is full/);
    await press(page, "Test");
    await expect(outcome(page)).toHaveAttribute("data-outcome", "never-stops");
    await expect(
      page.getByText("kept going. The ship stopped the test after 30 steps.", {
        exact: false,
      }),
    ).toBeVisible();
    // Second test that did not work: ENGINE-1 gives a clue.
    await expect(
      page.getByText("I should stop when my job is done. When is that?"),
    ).toBeVisible();

    // Works, but the captain has to watch: accepted, with an option to improve.
    await press(page, /^DO add fuel/);
    await press(page, /the captain says stop/);
    await press(page, "Test");
    await expect(outcome(page)).toHaveAttribute(
      "data-outcome",
      "needs-watcher",
    );
    await expect(
      page.getByText("The captain is watching the gauge"),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Continue/ })).toBeVisible();
    await press(page, "Make it better");

    // The real fix.
    await press(page, /^CHECK tank is full/);
    await press(page, "Test");
    await expect(outcome(page)).toHaveAttribute("data-outcome", "success");
    await expect(
      page.getByText("It worked. ENGINE-1 stopped by itself."),
    ).toBeVisible();
    await expect(
      page.getByText("stopped after 10 steps.", { exact: false }),
    ).toBeVisible();

    // Nothing anywhere in the fix scene says "wrong".
    await expect(page.locator("main")).not.toContainText(
      /\bwrong\b|incorrect|fail/i,
    );
    await press(page, /Continue/);

    // Debrief, then the chapter map.
    await expect(
      page.getByText("Every loop needs one.", { exact: false }),
    ).toBeVisible();
    await press(page, /Continue/);
    await expect(page.getByRole("heading", { name: "The crew" })).toBeVisible();
    await expect(page.getByText("✓ Fixed")).toBeVisible();
  });

  test("a filled gap can be emptied, and three misses make the right block glow", async ({
    page,
  }, info) => {
    const press = pressFor(info.project.name);
    await playToFix(page, press);
    await press(page, /^DO open hatch/);
    await press(page, /^DO gap: open hatch/);
    await expect(gap(page, "DO")).toHaveAccessibleName(/empty/);

    await press(page, /^DO open hatch/);
    await press(page, /^CHECK tank is empty/);
    for (let i = 0; i < 3; i++) {
      await press(page, "Test");
      await expect(outcome(page)).toBeVisible();
      if (i < 2)
        await press(
          page,
          i === 0 ? /^CHECK tank is full/ : /^CHECK tank is empty/,
        );
    }
    await expect(
      page.getByText("Try the CHECK block about a full tank."),
    ).toBeVisible();
    await expect(page.locator('[data-block="tank-full"]')).toHaveClass(/glow/);
  });

  test("checkpoint: a lesson can stop and carry on at the same beat", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^Start the robot crew/ }).click();
    await page.getByRole("button", { name: /Go to the engine room/ }).click();
    await expect(
      page.getByRole("heading", { name: "The engine room" }),
    ).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: /Carry on with the robot crew/ }).click();
    await expect(
      page.getByRole("heading", { name: "The engine room" }),
    ).toBeVisible();
  });
});

// ---- read aloud: the game moves on by itself when there is nothing to choose ----

test.describe("read aloud", () => {
  test.use({ reducedMotion: "reduce" });

  test("reads each scene, and moves on by itself after the last clue and the right answer", async ({
    page,
  }) => {
    await readAloud(page, true);
    const mp3: string[] = [];
    page.on("request", (r) => {
      if (r.url().endsWith(".mp3")) mp3.push(r.url());
    });
    await page.goto("/");
    await page.getByRole("button", { name: /^Start the robot crew/ }).click();
    await expect.poll(() => mp3.length).toBeGreaterThan(1); // the captain is speaking
    await page.getByRole("button", { name: /Go to the engine room/ }).click();

    await page.getByRole("button", { name: /Fuel gauge/ }).click();
    await page.getByRole("button", { name: /rule card/ }).click();
    // No tap on "I've looked": it moves on once the clue has been read out.
    await expect(
      page.getByRole("heading", { name: "Why won't ENGINE-1 stop?" }),
    ).toBeVisible({
      timeout: 15000,
    });

    await page
      .getByRole("button", { name: /It never checks if the tank is full/ })
      .click();
    await expect(
      page.getByRole("heading", { name: "Fix ENGINE-1" }),
    ).toBeVisible({ timeout: 15000 });
  });

  test("no Listen buttons; each line is ticked once it has been read", async ({
    page,
  }) => {
    await readAloud(page, true);
    await page.goto("/");
    await page.getByRole("button", { name: /^Start the robot crew/ }).click();
    await expect(
      page.getByRole("button", { name: /^(Listen|Listen to all)$/ }),
    ).toHaveCount(0);
    await expect(page.locator(".line.reading")).toHaveCount(1);
    await expect(page.locator(".read-mark.heard")).toHaveCount(4, {
      timeout: 20000,
    });
    await expect(page.locator(".line.reading")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Hear again/ }),
    ).toBeVisible();
  });

  test("the switch turns it off, and then nothing moves by itself", async ({
    page,
  }) => {
    await readAloud(page, true);
    await page.goto("/");
    await page.getByRole("button", { name: /Read aloud: On/ }).click();
    await expect(
      page.getByRole("button", { name: /Read aloud: Off/ }),
    ).toBeVisible();
    await page.getByRole("button", { name: /^Start the robot crew/ }).click();
    await page.getByRole("button", { name: /Go to the engine room/ }).click();
    await page.getByRole("button", { name: /Fuel gauge/ }).click();
    await page.getByRole("button", { name: /rule card/ }).click();
    await page.waitForTimeout(3000);
    await expect(
      page.getByRole("heading", { name: "The engine room" }),
    ).toBeVisible();
  });

  test("a child who sits still gets pointed at the next thing to try", async ({
    page,
  }) => {
    await readAloud(page, false);
    await page.clock.install();
    await page.goto("/");
    await page.getByRole("button", { name: /^Start the robot crew/ }).click();
    await page.getByRole("button", { name: /Go to the engine room/ }).click();
    await page.getByRole("button", { name: /Fuel gauge/ }).click();
    await page.clock.fastForward(16000);
    await expect(
      page.getByText("Try tapping ENGINE-1's rule card."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /rule card/ })).toHaveClass(
      /glow/,
    );
  });
});

// ---- real drag and drop ----

async function center(l: Locator) {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function mouseDrag(page: Page, from: Locator, to: Locator) {
  const a = await center(from);
  const b = await center(to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x + 10, a.y + 10, { steps: 3 });
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator(".block.dragging")).toHaveCount(0);
  await page.waitForTimeout(100);
}

async function fingerDrag(page: Page, from: Locator, to: Locator) {
  const cdp = await page.context().newCDPSession(page);
  const a = await center(from);
  const b = await center(to);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    x: number,
    y: number,
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  await touch("touchStart", a.x, a.y);
  for (let i = 1; i <= 12; i++)
    await touch(
      "touchMove",
      a.x + ((b.x - a.x) * i) / 12,
      a.y + ((b.y - a.y) * i) / 12,
    );
  await touch("touchEnd", b.x, b.y);
  // Wait until the app has seen the finger lift (the drag overlay is gone),
  // then past dnd-kit's 50ms post-drag click guard, as a real hand would be.
  await expect(page.locator(".block.dragging")).toHaveCount(0);
  await page.waitForTimeout(100);
}

test("drag blocks into the gaps, then watch the test play out", async ({
  page,
}, info) => {
  await readAloud(page, false);
  await playToFix(page, pressFor(info.project.name));
  const drag = info.project.name === "touch" ? fingerDrag : mouseDrag;

  await drag(
    page,
    page.locator('[data-block="add-fuel"]'),
    page.locator('[data-slot="action"]'),
  );
  await expect(gap(page, "DO")).toHaveAccessibleName(/add fuel/);
  await drag(
    page,
    page.locator('[data-block="tank-full"]'),
    page.locator('[data-slot="condition"]'),
  );
  await expect(gap(page, "CHECK")).toHaveAccessibleName(/tank is full/);

  // Dropping a block in the wrong kind of gap leaves the gap as it was.
  await drag(
    page,
    page.locator('[data-block="open-hatch"]'),
    page.locator('[data-slot="condition"]'),
  );
  await expect(gap(page, "CHECK")).toHaveAccessibleName(/tank is full/);
  await expect(
    page.getByText("It goes in the DO gap.", { exact: false }),
  ).toBeVisible();

  await pressFor(info.project.name)(page, "Test");

  // Animated: the gauge passes through levels before reaching FULL.
  await expect(page.getByText(/Testing… step \d+/)).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Fuel gauge: \d+ of 10/ }),
  ).toBeVisible();
  await expect(page.locator('[data-outcome="success"]')).toBeVisible({
    timeout: 5000,
  });
  await expect(
    page.getByRole("img", { name: "Fuel gauge: FULL" }),
  ).toBeVisible();
});

test("Listen plays the recorded line from the game's own files", async ({
  page,
}) => {
  await readAloud(page, false);
  const audio: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".mp3")) audio.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: /^Start the robot crew/ }).click();
  const before = audio.length;
  const first = page
    .locator('[data-line="s1"]')
    .getByRole("button", { name: "Listen" });
  await first.click();
  await expect(
    page.locator('[data-line="s1"]').getByRole("button", { name: "Stop" }),
  ).toBeVisible();
  await expect.poll(() => audio.length).toBeGreaterThan(before);
  expect(new URL(audio.at(-1)!).origin).toBe("http://localhost:4173");
  await expect(first).toBeVisible({ timeout: 10000 });
});

test("Main menu on every game screen goes back to the title and keeps progress", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fix-the-ship:read-aloud", "off"));
  await page.goto("/");
  await expect(page.getByText("Key Stage 1 · ages 5 to 7")).toBeVisible();
  await expect(page.getByText("Key Stage 2 · ages 7 to 11")).toBeVisible();
  await page.getByRole("button", { name: /^Start the robot crew/ }).click();
  await page.getByRole("button", { name: /Go to the engine room/ }).click();
  await page.getByRole("button", { name: /Main menu/ }).click();
  await page.getByRole("button", { name: /Carry on with the robot crew/ }).click();
  await expect(page.getByRole("heading", { name: "The engine room" })).toBeVisible();
  await page.getByRole("button", { name: /Main menu/ }).click();
  await page.getByRole("button", { name: /^Start Pip/ }).click();
  await expect(page.getByRole("button", { name: /Main menu/ })).toBeVisible();
});
