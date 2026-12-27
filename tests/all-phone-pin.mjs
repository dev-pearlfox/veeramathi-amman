// The All tab on a PHONE (owner request 28 Dec, Heart Logic permission given): only S.No stays pinned, Roll No. / Ab. / name scroll away, the frame has
// 18px of space on each side (it was edge to edge until 30 Dec), and the footer sums line up with the scrolling columns. On a computer nothing changes (S.No, Roll No. and name stay pinned, 24px each side).
// A fixture page with the REAL style.css, expenses.css, all-view.css and all-sums.js (stubbed data only). Needs `python3 -m http.server 8099` and this Mac's Chromium.
import { chromium } from "playwright-core";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const COLS = [["sno", "S.No", 46], ["absent", "Ab.", 44], ["roll", "Roll No.", 60], ["name", "Name", 104], ["place", "Home", 150], ["santha", "Tax", 156], ["pay-a", "A", 100]];
const cells = (tag, withAb) => COLS.filter((c) => withAb || c[0] !== "absent").map((c) => `<${tag} style="min-width:${c[2]}px;width:${c[2]}px">${c[1]}</${tag}>`).join("");
const fixture = (withAb) => `<!doctype html><meta charset=utf-8>
<link rel=stylesheet href="style.css"><link rel=stylesheet href="expenses.css"><link rel=stylesheet href="all-view.css">
<body class="view-all${withAb ? " all-pin4" : ""}" style="margin:0; --income-w:2000px; --all-pin-1:46px; --all-pin-2:106px; --all-pin-3:150px">
<div style="width:100%">
<div id="income-thead-wrap"><table><thead id="income-head"><tr>${cells("th", withAb)}</tr></thead></table></div>
<div id="income-card"><div id="income-tbody-wrap" style="overflow-x:auto;width:100%"><table class="income-table" style="width:${withAb ? 660 : 616}px"><tbody id="income-body"><tr class="all-row" data-person="p1">${cells("td", withAb).replace("S.No</td>", `S.No<input type="checkbox" class="f-santha-check" checked></td>`)}</tr></tbody></table></div></div>
</div>
<div id="totals-track" style="width:100px"></div>
<div id="all-sums"><span id="all-sums-pin"></span><div class="all-sums-scroll"><div class="all-sums-track" id="all-sums-track"></div></div></div><span id="all-grand-total"></span>
<script>
  var incomeView = "all", ALL_VIEW = "all", PAY_COL_PREFIX = "pay-", ledgerEntries = [];
  var peopleOfThisFunction = () => [{ id: "p1" }], currentSanthaAmount = () => 100, paymentTotal = () => 500, formatRupees = (n) => "R" + n;
</script>
<script src="all-sums.js"></script>`;

async function open(width, withAb) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/function-expenses/_all-fixture.html", (r) => r.fulfill({ contentType: "text/html", body: fixture(withAb) }));
  await page.goto("http://localhost:8099/function-expenses/_all-fixture.html", { waitUntil: "load" });
  const cols = COLS.filter((c) => withAb || c[0] !== "absent");
  await page.evaluate((cols) => renderAllSums(cols), cols);
  return { page, errors, cols };
}
const positions = (page) => page.$$eval("#income-body tr.all-row > td, #income-head th", (els) => els.map((e) => getComputedStyle(e).position));

for (const withAb of [false, true]) {
  const label = withAb ? "with the Ab. column (4 leading columns)" : "no Ab. column (3 leading columns)";
  // ---- phone ----
  const { page, errors, cols } = await open(390, withAb);
  const pos = await positions(page), n = cols.length;
  ok(pos[0] === "sticky" && pos[n] === "sticky", `phone, ${label}: S.No is pinned (body cell and header cell)`);
  ok(pos.slice(1, 4).concat(pos.slice(n + 1, n + 4)).every((p) => p === "static") && (!withAb || (pos[3] === "static" && pos[n + 3] === "static")), `phone, ${label}: the next columns up to the name are NOT pinned`);
  const card = await page.$eval("#income-card", (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; });
  ok(card[0] === 18 && card[1] === 354, `phone, ${label}: the frame keeps 18px on each side (left ${card[0]}, width ${card[1]} of 390)`);
  await page.$eval("#income-tbody-wrap", (e) => { e.scrollLeft = 300; });
  const moved = await page.$$eval("#income-body tr.all-row > td", (tds) => tds.map((t) => Math.round(t.getBoundingClientRect().left)));
  const wrapLeft = await page.$eval("#income-tbody-wrap", (e) => Math.round(e.getBoundingClientRect().left));
  ok(moved[0] === wrapLeft, `phone, ${label}: after a sideways scroll S.No still sits at the left edge (${moved[0]})`);
  const nameAt = cols.findIndex((c) => c[0] === "name"), nameRight = moved[nameAt] + cols[nameAt][2];
  ok(nameRight < wrapLeft, `phone, ${label}: after the same scroll the name column has gone off the left edge (its right side is at ${nameRight}), it did not stay pinned`);
  const pinW = await page.$eval("#all-sums-pin", (e) => e.style.width);
  const sumSpans = await page.$$eval("#all-sums-track .all-sum", (s) => s.map((e) => e.style.width));
  ok(pinW === "46px", `phone, ${label}: the footer's pinned box is the S.No width (${pinW})`);
  ok(sumSpans.length === n - 1 && sumSpans[0] === `${cols[1][2]}px`, `phone, ${label}: the sums start with the 2nd column, no empty lead (${sumSpans.length} boxes for ${n - 1} columns)`);
  if (process.env.SHOT && !withAb) { await page.$eval("#income-tbody-wrap", (e) => { e.scrollLeft = 0; }); await page.screenshot({ path: process.env.SHOT + "-0.png" }); await page.$eval("#income-tbody-wrap", (e) => { e.scrollLeft = 120; }); await page.screenshot({ path: process.env.SHOT + "-1.png" }); }   // SHOT=/some/path-prefix: pictures for the owner
  ok(errors.length === 0, `phone, ${label}: no script errors${errors.length ? " -> " + errors[0] : ""}`);
  await page.close();

  // ---- computer: unchanged ----
  const d = await open(1000, withAb), dpos = await positions(d.page), dn = d.cols.length, lead = withAb ? 4 : 3;
  ok(dpos.slice(0, lead).every((p) => p === "sticky") && dpos.slice(dn, dn + lead).every((p) => p === "sticky"), `computer, ${label}: ${lead} leading columns are still pinned`);
  const dcard = await d.page.$eval("#income-card", (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; });
  ok(dcard[0] === 24 && dcard[1] === 952, `computer, ${label}: the frame still keeps 24px each side (left ${dcard[0]}, width ${dcard[1]})`);
  const dpin = await d.page.$eval("#all-sums-pin", (e) => e.style.width);
  ok(dpin === `${d.cols.slice(0, lead).reduce((a, c) => a + c[2], 0)}px`, `computer, ${label}: the footer's pinned box is all ${lead} columns (${dpin})`);
  await d.page.close();
}
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
