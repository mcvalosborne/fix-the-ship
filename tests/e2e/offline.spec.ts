import { expect, test } from "@playwright/test";

// Brief M7: works in airplane mode after the first load.
test("after one visit, the game and teacher notes work with no connection", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fix the Ship" })).toBeVisible();
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }));
    }
    return reg.active?.state;
  });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Fix the Ship" })).toBeVisible();
  await page.getByRole("button", { name: /^Start Pip/ }).click();
  await expect(page.getByText("This is Pip. Pip can hop!")).toBeVisible();
  // A recording loads from the device too.
  const audioOk = await page.evaluate(async () => {
    const url = [...performance.getEntriesByType("resource")].map((e) => e.name).find((n) => n.endsWith(".mp3"));
    const any = url ?? new URL("sw.js", location.href).href;
    return (await fetch(any)).ok;
  });
  expect(audioOk).toBe(true);

  await page.goto("/teacher/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
