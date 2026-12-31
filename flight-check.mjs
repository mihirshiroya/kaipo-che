import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 690, height: 360 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("http://localhost:4173");
  await page.waitForSelector("#lang");
  const menu = (...ids) =>
    page.evaluate((ids) => {
      for (const id of ids) document.getElementById(id).click();
    }, ids);
  await menu(
    "lang",
    "settings",
    "low",
    "home",
    "map",
    "school",
    "lesson0",
    "start",
  );
  await page.waitForSelector("#more");
  assert.equal(await page.locator("h2").innerText(), "Lesson complete");
  console.log("Flight school complete for launch");
  await menu("home", "arcade", "practice", "start");
  await page.keyboard.down("e");
  await page.waitForFunction(() =>
    /↻ [1-9]/.test(document.querySelector("aside")?.textContent),
  );
  await page.keyboard.up("e");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#finish");
  await menu("finish", "review");
  await page.waitForFunction(
    () => Number(document.querySelector("#seek")?.value) > 0,
  );
  await menu("rate", "done");
  assert.equal(await page.locator("h2").innerText(), "Flight complete");
  console.log("Spin, pause and replay verified");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector("#map");
  await menu("map", "school");
  assert.match(await page.locator("#lesson0").innerText(), /✓/);
  assert.deepEqual(errors, []);
  console.log("Offline lesson progress verified");
} finally {
  await browser.close();
}
