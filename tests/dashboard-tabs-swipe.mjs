// The Dashboard's tab pill (Overview / Individual / Compare / Admin) on a PHONE (600px and narrower; owner request 30 Dec): the four buttons do not fit, so the pill swipes
// left and right instead of Admin spilling out of it and the page scrolling sideways. keepTabInView() (app.js) brings the chosen tab on screen. Tablet and laptop: unchanged.
// A stand-in page with the REAL tab markup (index.html), the REAL style.css and the REAL keepTabInView source. Needs `python3 -m http.server 8099` from the project root.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };

const html = readFileSync("functions-dashboard/index.html", "utf8");
const nav = html.match(/<nav class="tabs"[\s\S]*?<\/nav>/)[0];
const keepSrc = readFileSync("functions-dashboard/app.js", "utf8").match(/function keepTabInView\(\) \{[\s\S]*?\n\}\n/)[0];
const FIX = `<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="../fonts/dashboard.css"><link rel=stylesheet href="style.css"></head>
<body>${nav}<div style="height:1200px"></div><script>const $ = (id) => document.getElementById(id); let currentSection = "overview"; ${keepSrc}</script></body></html>`;

const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: 500 } });
  await page.route("**/functions-dashboard/_t.html", (r) => r.fulfill({ contentType: "text/html", body: FIX }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto("http://localhost:8099/functions-dashboard/_t.html", { waitUntil: "load" });
  return page;
}
const state = (page) => page.evaluate(() => {
  const row = document.querySelector(".tabs-inner"), rr = row.getBoundingClientRect(), tabs = [...document.querySelectorAll(".tab")].map((t) => t.getBoundingClientRect());
  return { clientW: row.clientWidth, scrollW: row.scrollWidth, scrollLeft: Math.round(row.scrollLeft), overflowX: getComputedStyle(row).overflowX, pageW: document.documentElement.scrollWidth,
    order: [...document.querySelectorAll(".tab")].map((t) => t.textContent), inside: tabs.map((t) => t.left >= rr.left - 1 && t.right <= rr.right + 1), tabW: tabs.map((t) => Math.round(t.width)), sb: row.offsetHeight - row.clientHeight - parseFloat(getComputedStyle(row).borderTopWidth) - parseFloat(getComputedStyle(row).borderBottomWidth) };   // what is left after the 1px borders is a scroll bar
});

for (const width of [320, 360, 390, 430]) {
  const page = await open(width);
  const s = await state(page);
  ok(s.pageW <= width, `${width}px: the page does not scroll sideways (${s.pageW})`);
  ok(s.scrollW > s.clientW && s.overflowX === "auto", `${width}px: the pill swipes (content ${s.scrollW}px in ${s.clientW}px)`);
  ok(s.order.join() === "Overview,Individual,Compare,Admin", `${width}px: all four buttons, in order`);
  ok(s.inside[0] && !s.inside[3], `${width}px: Overview is on screen, Admin is further right (part of it hidden)`);
  ok(s.sb === 0, `${width}px: no scroll bar is drawn`);
  await page.evaluate(() => { document.querySelector(".tabs-inner").scrollLeft = 9999; });
  await page.waitForTimeout(150);
  const e = await state(page);
  ok(e.inside[3] && e.scrollLeft > 0 && e.pageW <= width, `${width}px: swiped to the end, Admin is fully on screen`);
  // the chosen tab is brought on screen
  await page.evaluate(() => { document.querySelector(".tabs-inner").scrollLeft = 0; currentSection = "admin"; keepTabInView(); });
  await page.waitForTimeout(700);
  ok((await state(page)).inside[3], `${width}px: choosing Admin (for example by #admin) scrolls it into view`);
  await page.evaluate(() => { currentSection = "overview"; keepTabInView(); });
  await page.waitForTimeout(700);
  ok((await state(page)).inside[0], `${width}px: choosing Overview again scrolls it back`);
  await page.close();
}
{ // 600px: it fits, nothing needs to swipe, the four buttons share the pill equally as before
  const page = await open(600); const s = await state(page);
  ok(s.scrollW <= s.clientW && s.inside.every(Boolean) && Math.max(...s.tabW) - Math.min(...s.tabW) <= 1, `600px: everything fits, four equal buttons (${s.tabW})`);
  await page.close();
}
for (const width of [601, 1280]) {
  const page = await open(width); const s = await state(page);
  ok(s.overflowX === "visible" && s.inside.every(Boolean) && s.pageW <= width, `${width}px: unchanged (no swiping needed, nothing set to scroll)`);
  await page.close();
}
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
