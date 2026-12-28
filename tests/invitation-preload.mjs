// invitation-preload.js: the Color / Rich Festive print fetches its print-only pictures (frame pictures, gold ornaments, gift cards) BEFORE the print dialog opens,
// with a progress bar. The REAL invitation style sheets and scripts run in a real browser on a stand-in page.
//   Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium (like the other invitation tests).
// Root cause guarded: those pictures sit in @media print rules, so the browser does not ask for them until the print layout is built; the first preview was drawn before they arrived.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const D = "functions-dashboard/", read = (f) => readFileSync(D + f, "utf8");
const SHEETS = ["invitation.css", "invitation-share.css", "invitation-festive.css", "invitation-gifts.css", "invitation-thumb.css"];
const FIXTURE = `<!doctype html><meta charset=utf-8>${SHEETS.map((s) => `<link rel=stylesheet href="${s}">`).join("")}
<body><div id="inv-share"></div><div class="inv-prep" id="inv-prep"><p id="inv-prep-text"></p><progress id="inv-prep-bar" max="1" value="0"></progress></div>
<script>var SUPABASE_URL = "x", SUPABASE_ANON_KEY = "y"; window.supabase = { createClient: () => ({ auth: {} }) };</script>   <!-- core.js makes its Supabase client first; a stand-in is enough here -->
<script src="../money-format.js"></script><script src="core.js"></script><script src="invitation-text.js"></script><script src="invitation-pages.js"></script><script src="invitation-preload.js"></script>`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });

// open({ limit, showAfter, hang, fail, slow }): `limit` / `showAfter` replace the script's two timing constants; hang / fail / slow = picture names that never answer / fail / answer late.
async function open({ limit, showAfter, hang = [], fail: failing = [], slow = [] } = {}) {
  const page = await browser.newPage(), requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.route("**/functions-dashboard/_preload.html", (r) => r.fulfill({ contentType: "text/html", body: FIXTURE }));
  await page.route("**/functions-dashboard/invitation-preload.js*", (r) => {
    let js = read("invitation-preload.js");
    if (limit) js = js.replace("INV_PRELOAD_LIMIT_MS = 20000", `INV_PRELOAD_LIMIT_MS = ${limit}`);
    if (showAfter !== undefined) js = js.replace("INV_PRELOAD_SHOW_AFTER_MS = 250", `INV_PRELOAD_SHOW_AFTER_MS = ${showAfter}`);
    r.fulfill({ contentType: "application/javascript", body: js });
  });
  await page.route("**/functions-dashboard/invitation/**", async (r) => {
    const u = r.request().url();
    if (hang.some((n) => u.includes(n))) return;   // never answers
    if (failing.some((n) => u.includes(n))) return r.abort();
    if (slow.some((n) => u.includes(n))) await new Promise((res) => setTimeout(res, 1500));
    r.continue();
  });
  await page.goto("http://localhost:8099/functions-dashboard/_preload.html", { waitUntil: "load" });
  await page.evaluate(() => { document.getElementById("inv-share").innerHTML = invGiftsPage(10, { year: 2026, name: "x" }); });   // the gift rows carry their --pic pictures
  return { page, requests };
}
const PRINT_ONLY = ["cover-frame.jpg", "parchment-frame.jpg", "corner-gold.png", "toran-maroon.png", "dancer-maroon.png", "peacock-maroon.png"];   // every picture the festive CSS names (the gold wing is an <img>, loaded at once)
const have = (requests, name) => requests.some((u) => u.includes(name));

// 1. the root cause: nothing print-only has been asked for before the print layout is built
{
  const { page, requests } = await open(); await page.waitForTimeout(500);
  ok(PRINT_ONLY.every((n) => !have(requests, n)), "BEFORE the fix's step: none of the print-only pictures has been requested (that is why the first preview lacked the frame)");
  // 2. the address list comes from the style sheets, none typed by hand
  const urls = await page.evaluate(() => invPrintPictureUrls(document.getElementById("inv-share")));
  const files = new Set(urls.map((u) => new URL(u).pathname.split("/functions-dashboard/")[1]));
  const fromCss = new Set(SHEETS.flatMap((s) => [...read(s).matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)].map((m) => m[1]).filter((u) => !u.startsWith("data:")).map((u) => u.split("?")[0])));
  ok([...fromCss].every((f) => files.has(f)), `every picture named in the 4 style sheets is on the list (${fromCss.size} of them, found by reading the sheets, nested @media print rules included)`);
  ok(PRINT_ONLY.every((n) => urls.some((u) => u.includes(n))), "the frame pictures, the gold corner and the maroon ornaments are on the list");
  ok(urls.filter((u) => u.includes("/invitation/gifts/")).length >= 5, "the gift-card pictures of page 10 (--pic in the rows) are on the list too");
  ok(urls.every((u) => u.startsWith("http://localhost:8099/")) && new Set(urls).size === urls.length, "full addresses, each once (the same address the print layout will ask for, so the browser reuses it)");
  // 3. loading: everything gets requested, progress runs 0..total
  const steps = await page.evaluate(async () => { const s = []; const r = await invPreloadPrintPictures(document.getElementById("inv-share"), (d, t) => s.push([d, t])); return { s, r }; });
  const total = urls.length;
  ok(steps.r.total === total && steps.r.done === total, `all ${total} pictures loaded (done ${steps.r.done} of ${steps.r.total})`);
  ok(steps.s[0][0] === 0 && steps.s.at(-1)[0] === total && steps.s.every((x, i) => i === 0 || x[0] === steps.s[i - 1][0] + 1), "progress starts at 0 and climbs one by one to the total");
  ok(PRINT_ONLY.every((n) => have(requests, n)), "now every print-only picture HAS been requested, before any print layout exists");
  await page.close();
}
// 4. a picture that fails does not stall the print
{
  const { page } = await open({ fail: ["parchment-frame.jpg"] });
  const r = await page.evaluate(() => invPreloadPrintPictures(document.getElementById("inv-share"), () => {}));
  ok(r.done === r.total && r.total > 0, "one picture failing (offline, 404): the others finish and the step ends");
  await page.close();
}
// 5. a picture that never answers: the step gives up after the limit (1.5 s here, 20 s for real)
{
  const { page } = await open({ limit: 1500, hang: ["cover-frame.jpg"] });
  const t0 = Date.now(); const r = await page.evaluate(() => invPreloadPrintPictures(document.getElementById("inv-share"), () => {})); const took = Date.now() - t0;
  ok(r.done === r.total - 1 && took >= 1400 && took < 4000, `a picture that never arrives: gives up at the limit (${took} ms), the rest are loaded (${r.done} of ${r.total})`);
  await page.close();
}
// 6. the bar: shown while a slow picture is awaited, filled to the end, hidden again
{
  const { page } = await open({ showAfter: 0, slow: ["cover-frame.jpg"] });
  const seen = await page.evaluate(async () => {
    const box = document.getElementById("inv-prep"), bar = document.getElementById("inv-prep-bar"), text = document.getElementById("inv-prep-text"); let openSeen = false, midText = "";
    const iv = setInterval(() => { if (box.classList.contains("open")) { openSeen = true; midText = midText || text.textContent; } }, 50);
    await invPreparePrintPictures(document.getElementById("inv-share")); clearInterval(iv);
    return { openSeen, midText, after: box.classList.contains("open"), max: bar.max, value: bar.value, text: text.textContent };
  });
  ok(seen.openSeen && /of \d+/.test(seen.midText), `a slow picture: the bar card is on screen while waiting ("${seen.midText}")`);
  ok(!seen.after && seen.value === seen.max && seen.max > 1, `done: the card is gone, the bar is full (${seen.value} of ${seen.max}), "${seen.text}"`);
  await page.close();
}
// 7. quick (already cached): the card never flashes
{
  const { page } = await open({ showAfter: 100000 });
  const flashed = await page.evaluate(async () => { const box = document.getElementById("inv-prep"); let f = false; const iv = setInterval(() => { f = f || box.classList.contains("open"); }, 10); await invPreparePrintPictures(document.getElementById("inv-share")); clearInterval(iv); return f; });
  ok(!flashed, "when the pictures come at once the progress card is never shown");
  await page.close();
}
await browser.close();

// 8. wiring (static): the step runs for Color and Rich Festive only, before the print layout classes are added and before window.print()
const js = read("invitation.js"), html = read("index.html");
const prep = js.indexOf("if (festive) await invPreparePrintPictures"), classes = js.indexOf("document.body.classList.add(...bodyClasses)"), print = js.lastIndexOf("window.print();");
ok(prep > 0 && prep < classes && classes < print, "invitation.js: pictures are fetched (festive only) before the print classes are added and before window.print()");
ok(/invPrintBusy/.test(js), "invitation.js: a second click while the pictures are coming is ignored");
ok(html.indexOf("invitation-preload.js") > 0 && html.indexOf("invitation-preload.js") < html.indexOf('src="invitation.js'), "index.html loads invitation-preload.js before invitation.js");
ok(/id="inv-prep"[\s\S]*<progress id="inv-prep-bar"/.test(html) && /\.inv-prep \{ display: none; \}/.test(read("invitation.css")) && /\.inv-view-menu, \.inv-rail, \.inv-prep \{ display: none; \}/.test(read("invitation.css")), "index.html has the progress card; it is hidden on screen until needed and never printed");
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
