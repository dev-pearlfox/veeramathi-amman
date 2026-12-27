// Page 3 of the invitation (the paint-work donors): the REAL invitation-pages.js + invitation.css drawn in a real browser with made-up names and amounts.
//   Needs `python3 -m http.server 8099` from the project root and this Mac's Chromium (like the other invitation tests).
// Guards two bugs found 27 Dec: (1) "₹ ₹ 5,001" (money() already writes the sign; invRupee wrote it again), (2) a 7-digit amount cut short with "..." in a fixed 0.95in column.
import { chromium } from "playwright-core";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const FACES = [500, 600, 700, 800].map((w) => `@font-face { font-family: "Noto Sans Tamil"; font-weight: ${w}; src: url(fonts/NotoSansTamil-${w}.ttf); }`).join("\n");
const FIXTURE = `<!doctype html><meta charset=utf-8><link rel=stylesheet href="style.css"><link rel=stylesheet href="invitation.css"><style>${FACES}@media screen{#inv-share{display:block!important}#inv-share .inv-page{display:block;position:relative;overflow:hidden;width:9in;height:12in;margin:0}}</style><body class="inv-printing inv-sharing"><div id="inv-share"></div><script src="../money-format.js"></script><script src="core.js"></script><script src="invitation-text.js"></script><script src="invitation-pages.js"></script>`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
const page = await browser.newPage({ viewport: { width: 864, height: 1152 } });
await page.route("**/functions-dashboard/_donors.html", (r) => r.fulfill({ contentType: "text/html", body: FIXTURE }));
await page.goto("http://localhost:8099/functions-dashboard/_donors.html");
await page.evaluate(() => document.fonts.ready);

const draw = (amounts) => page.evaluate((amounts) => {
  window.incomeEntries = amounts.map((a, i) => ({ function_id: 1, kind: "thirupani", name: "Test Name " + (i + 1), amount: a, receipt_no: "R" + i }));
  document.getElementById("inv-share").innerHTML = invDonorsPage(3, { id: 1, year: 2026, name: "x" });
  const pg = document.querySelector(".inv-page").getBoundingClientRect(), edge = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right - pg.left; };
  const cells = [...document.querySelectorAll(".inv-plain td.amt")], total = document.querySelector(".inv-total-line b");
  const frame = document.querySelector(".inv-frame"), fr = frame.getBoundingClientRect(), border = parseFloat(getComputedStyle(frame).borderRightWidth);
  return {
    texts: cells.map((c) => c.textContent), total: total.textContent,
    clipped: cells.filter((c) => c.scrollWidth > c.clientWidth).length, totalClipped: total.scrollWidth > total.clientWidth,
    rights: cells.map(edge), totalRight: edge(total),
    titleRight: document.querySelector(".inv-title-wrap").getBoundingClientRect().right - pg.left,
    frameInner: fr.right - border - pg.left,
  };
}, amounts);

for (const [label, amounts] of [["small amounts", [5001, 2003, 2001]], ["a 7-digit amount", [1000000, 500001, 5001]], ["8-digit amounts and a big total", [98765432, 12345678, 500001, 5001]]]) {
  const r = await draw(amounts);
  ok([...r.texts, r.total].every((t) => (t.match(/₹/g) || []).length === 1), `${label}: every amount and the total carry ONE rupee sign (${r.texts[0]} / ${r.total})`);
  ok(r.clipped === 0 && !r.totalClipped, `${label}: nothing is cut short (no "...")`);
  ok(r.rights.every((x) => Math.abs(x - r.rights[0]) < 0.6) && Math.abs(r.totalRight - r.rights[0]) < 0.6, `${label}: the amounts and the total end on the same line`);
  ok(Math.abs(r.rights[0] - r.titleRight) < 0.6, `${label}: that line is the right edge of the title box (${r.rights[0].toFixed(1)} vs ${r.titleRight.toFixed(1)})`);
  ok(r.frameInner - r.rights[0] >= 0.15 * 96, `${label}: at least 0.15in is left between the numbers and the frame line (${((r.frameInner - r.rights[0]) / 96).toFixed(2)}in)`);
}
const one = await page.evaluate(() => ({ r: invRupee(103200), m: money(103200), a: invAmount(5001), z: invAmount(0) }));
ok(one.r === one.m && (one.r.match(/₹/g) || []).length === 1, "invRupee (pages 3, 11, 12) is exactly money(): one sign, nothing added");
ok((one.a.match(/₹/g) || []).length === 1 && one.z === "-", "invAmount (page 12): one sign, and a dash for nothing");
await browser.close();
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
