import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
import fs from "fs";
const [,, outDir, ...specs] = process.argv;
const browser = await chromium.launch();
const page = await browser.newPage();
page.on("pageerror", e => console.log("pageerror:", e.message));
for (const spec of specs) {
  const i = spec.indexOf("="); const name = spec.slice(0, i);
  await page.goto(`http://127.0.0.1:8765/gen.html?${spec.slice(i + 1)}`);
  await page.waitForFunction(() => window.__done === true);
  const d = await page.evaluate(() => window.__png);
  fs.writeFileSync(`${outDir}/${name}.png`, Buffer.from(d.split(",")[1], "base64"));
}
await browser.close();
