import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs";
const [,, page_, outDir, vw, ...specs] = process.argv;
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: +vw, height: +vw } });
page.on("console", m => console.log("console:", m.text()));
page.on("pageerror", e => console.log("pageerror:", e.message));
for (const spec of specs) {
  const i = spec.indexOf("="); const name = spec.slice(0, i), qs = spec.slice(i + 1);
  await page.goto(`http://127.0.0.1:8765/${page_}?${qs}`);
  await page.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
  await page.screenshot({ path: `${outDir}/${name}.png` });
}
await browser.close();
