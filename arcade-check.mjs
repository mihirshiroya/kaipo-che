import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 740, height: 375 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("http://localhost:4173");
  await page.waitForSelector("#arcade");
  await clickShop();
  async function clickShop() {
    await page.evaluate(() => {
      for (const id of ["shop", "fabric3", "equip", "home"])
        document.getElementById(id).click();
    });
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.pench).design),
      3,
    );
  }
  const click = (...ids) =>
    page.evaluate((ids) => {
      for (const id of ids) document.getElementById(id).click();
    }, ids);
  await click(
    "settings",
    "left",
    "toggle",
    "vibration",
    "classic",
    "classic",
    "home",
  );
  const config = await page.evaluate(() => JSON.parse(localStorage.pench));
  assert.ok(config.stable && config.left && config.toggle && !config.vibration);
  await click("lang", "arcade", "sky2", "wind1", "rings", "start");
  await page.waitForFunction(() =>
    document.querySelector("aside")?.textContent.includes("◎"),
  );
  await page.screenshot({ path: "/tmp/rings.jpg" });
  await click("pause", "resume", "view", "view");
  assert.equal(await page.locator("#view").innerText(), "360°");
  await click(
    "pause",
    "home",
    "arcade",
    "practice",
    "start",
    "pause",
    "finish",
  );
  assert.equal(await page.locator("h2").innerText(), "Flight complete");
  await click("review", "rate", "done");
  assert.equal(await page.locator("h2").innerText(), "Flight complete");
  await click("arcade", "duel", "start");
  await page.waitForFunction(() =>
    document.querySelector("aside")?.textContent.includes("0 / 1"),
  );
  for (const [id, marker] of [
    ["daily", "◎"],
    ["survival", "⚔"],
    ["sprint", "/ 3"],
  ]) {
    await click("pause", "home", "arcade", id, "start");
    await page.waitForFunction(
      (marker) => document.querySelector("aside")?.textContent.includes(marker),
      marker,
    );
  }
  const save = await page.evaluate(() => JSON.parse(localStorage.pench));
  assert.equal(save.sky, 8);
  assert.equal(save.weather, 2);
  assert.deepEqual(save.stars, Array(10).fill(0));
  assert.deepEqual(errors, []);
  console.log(
    "All six arcade modes, shop, settings, replay controls, night, crosswind, camera, pause and separate progress verified",
  );
} finally {
  await browser.close();
}
