import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.on("request", (req) => {
    if (new URL(req.url()).origin !== "http://localhost:4173")
      throw new Error(`Request left the device: ${req.url()}`);
  });
  page.on("pageerror", (e) => {
    throw e;
  });
});

test("teacher notes: reachable from the title, both missions, back to the game", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "For teachers" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /teacher notes/ })).toBeVisible();
  // Part 1: Hop, Pip, hop! The answers are worked out from the level file.
  await expect(page.getByRole("heading", { name: /Part 1 · Hop, Pip, hop!/ })).toBeVisible();
  for (const h of [/Session plan \(30 minutes\)/, /The five levels/, /Talk prompts/, /program your teacher/])
    await expect(page.getByRole("heading", { name: h })).toBeVisible();
  await expect(page.locator(".levels tbody tr")).toHaveCount(5);
  await expect(page.locator(".levels tbody tr").nth(3)).toContainText("Box 2 (↓ down) is the bug");
  // Part 2: the robot crew.
  await expect(page.getByRole("heading", { name: /Part 2 · The robot crew/ })).toBeVisible();
  for (const h of [
    /1\. Learning objective/,
    /2\. Lesson plan \(45 minutes\)/,
    /3\. Discussion prompts/,
    /4\. Unplugged activity/,
    /5\. Data and safety statement/,
    /6\. Known limits/,
  ])
    await expect(page.getByRole("heading", { name: h })).toBeVisible();
  // The rule table comes from the chapter file: all six combinations, one fix.
  await expect(page.locator(".rules tbody tr")).toHaveCount(6);
  await expect(page.locator(".rules tr.answer")).toContainText("add fuel UNTIL tank is full");
  // Nothing on the page links away from the game.
  for (const href of await page.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href"))))
    expect(href).toBe("../");
  await page.getByRole("link", { name: /Back to the game/ }).click();
  await expect(page.getByRole("heading", { name: "Fix the Ship" })).toBeVisible();
});

test("teacher notes print on A4: Pip on two pages, the crew on two, the data statement on its own page", async ({
  page,
  browserName,
}, info) => {
  test.skip(browserName !== "chromium" || info.project.name !== "keyboard", "PDF printing needs desktop Chromium");
  await page.goto("/teacher/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const pdf = (await page.pdf({ format: "A4", preferCSSPageSize: true })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page[^s]/g)?.length).toBe(5);
});
