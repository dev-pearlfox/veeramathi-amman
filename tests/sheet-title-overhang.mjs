// The title box (#sheet-title) hangs over the first table row (its text is scaled with a transform, the box is not). On the Income tabs touches already passed through it;
// since 28 Dec (owner permission, Heart Logic) they pass through on the தலைக்கட்டு sheet too, while the title's own buttons still catch them.
// Fixture page with the REAL style.css and expenses.css. Needs `python3 -m http.server 8099` and this Mac's Chromium.
import { chromium } from "playwright-core";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const body = (cls) => `<!doctype html><meta charset=utf-8><link rel=stylesheet href="style.css"><link rel=stylesheet href="expenses.css">
<body class="is-compact ${cls}" style="margin:0; --sheet-title-margin-collapse:-60px">
<h2 id="sheet-title"><span class="sheet-title-inner"><span>Test function</span><button type="button" id="title-btn" class="print-btn">Print</button></span></h2>
<div class="sheet-table-card" style="margin-top:0"><table><tbody><tr style="height:90px"><td><input id="row1-input" style="width:100%;height:60px"></td></tr></tbody></table></div>`;

async function whatIsAt(cls, extraCss) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  await page.route("**/function-expenses/_title-fixture.html", (r) => r.fulfill({ contentType: "text/html", body: body(cls) }));
  await page.goto("http://localhost:8099/function-expenses/_title-fixture.html", { waitUntil: "load" });
  if (extraCss) await page.addStyleTag({ content: extraCss });
  const out = await page.evaluate(() => {
    const t = document.getElementById("sheet-title").getBoundingClientRect(), row = document.getElementById("row1-input").getBoundingClientRect(), b = document.getElementById("title-btn").getBoundingClientRect();
    const overlapY = t.bottom - 15;   // inside the strip of the title that hangs over the first row
    const x = row.left + row.width / 2;
    const hit = document.elementFromPoint(x, overlapY);
    const overlaps = overlapY > row.top && overlapY < row.bottom;
    const btnHit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return { overlaps, onStrip: hit?.closest("#sheet-title") ? "the title" : hit?.id || hit?.tagName, onButton: btnHit?.id || btnHit?.tagName };
  });
  await page.close();
  return out;
}

const sheet = await whatIsAt("");                    // the தலைக்கட்டு sheet: no view-income
const income = await whatIsAt("view-income");        // an income tab: as before
const control = await whatIsAt("", "#sheet-title { pointer-events: auto !important; }");   // the old behaviour on the sheet: the strip catches the touch
ok(control.overlaps && control.onStrip === "the title", `control: with touches ON the title does hang over the first row and catches the touch (${control.onStrip})`);
ok(sheet.overlaps && sheet.onStrip === "row1-input", `தலைக்கட்டு sheet: a touch on the strip over the first row reaches the row (${sheet.onStrip})`);
ok(income.overlaps && income.onStrip === "row1-input", `income tab: still reaches the row (${income.onStrip})`);
ok(sheet.onButton === "title-btn" && income.onButton === "title-btn", `the title's own button still catches its touch on both views (${sheet.onButton} / ${income.onButton})`);
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
