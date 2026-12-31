import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 740, height: 375 } });
  const errors = [];
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  // Older save format with campaign complete, in a fresh isolated browser context.
  await page.addInitScript(
    () =>
      (localStorage.pench = JSON.stringify({
        en: true,
        stars: Array(10).fill(3),
        low: true,
      })),
  );
  await page.goto("http://localhost:4173");
  await page.waitForSelector("#map");
  for (const id of [5, 7, 8, 6, 10]) {
    await page.evaluate((id) => {
      for (const key of ["map", "l" + id, "start"])
        document.getElementById(key).click();
    }, id);
    await page.waitForFunction(() =>
      document.querySelector("#stats")?.textContent.includes("m/s"),
    );
    if ([5, 7, 8].includes(id))
      await page.screenshot({ path: "/tmp/level" + id + ".jpg" });
    await page.evaluate(() => {
      for (const key of ["pause", "home"]) document.getElementById(key).click();
    });
    console.log("rendered", id);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
