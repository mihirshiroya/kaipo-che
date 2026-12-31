import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 740, height: 375 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") console.log(m.text());
});
await page.goto("http://localhost:4173");
await page.waitForTimeout(1600);
await page.screenshot({ path: "/tmp/home.jpg" });
for (let id of ["lang", "map", "l1", "start"])
  await page.evaluate((id) => document.getElementById(id).click(), id);
await page.waitForTimeout(1400);
await page.screenshot({ path: "/tmp/play.jpg" });
await page.waitForSelector("#stats");
await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
await page.context().setOffline(true);
await page.reload();
await page.waitForSelector("#map");
if ((await page.locator("#lang").innerText()) === "EN")
  throw Error("language not saved");
console.log("Offline restart and saved language verified");
await browser.close();
if (errors.length) throw Error(errors.join());
