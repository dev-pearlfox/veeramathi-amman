// On a PHONE (600px and narrower): every table on every Accounts tab keeps 18px of space on its left and its right, and the S.No column is as compact (46px) on
// every tab as it is on the Overview (owner request 30 Dec; Heart Logic permission given). On 601px and wider nothing changes. Runs the REAL Accounts page on the
// in-memory fake database (accounts-fake-db.mjs): made-up data. Needs the local server on port 8099 (python3 -m http.server 8099 from the project root).
import { chromium } from "playwright-core";
import { fakePeople } from "./members-fake-db.mjs";
import { FAKE_ACCOUNTS_SUPABASE_JS as FAKE } from "./accounts-fake-db.mjs";

const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };

const people = fakePeople().filter((p) => p.member_group === "thalaikattu").slice(0, 3);
const mk = (id, year) => ({ id, name: "தை திருவிழா", year, santha_amount: 1200, mudi_kanikai_amount: 201, hidden_income_kinds: [], completed: false, locked: false });
const donation = { id: "i1", function_id: "f2027", kind: "donation", received_on: null, name: "TEST DONOR", name_en: "", phone: "", amount: 100, receipt_no: "", roll_no: "", note: "" };

async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
  await page.addInitScript(FAKE);
  await page.addInitScript(([p, f, d]) => {
    window.__db.tables = { people: p, functions: f, ledger_entries: [], income_entries: [d], expense_entries: [], materials: [], fund_collections: [], receipt_counter: [] };
  }, [people, [mk("f2026", 2026), mk("f2027", 2027)], donation]);
  await page.goto("http://localhost:8099/function-expenses/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('.pill[data-function="f2027"]');
  await page.click('.pill[data-function="f2027"]');
  await page.waitForSelector(".tabs-menu-btn", { state: "attached" });
  await page.waitForTimeout(700);
  page.errs = errs;
  return page;
}
async function openTab(page, selector) {
  if (await page.$eval(".tabs-menu-btn", (e) => getComputedStyle(e).display !== "none")) { await page.click(".tabs-menu-btn"); await page.waitForTimeout(250); }
  await page.click(selector);
  await page.waitForTimeout(600);
}

// Space left and right of the visible header frame and table frame, and the S.No width of the visible header and first row.
const measure = (page) => page.evaluate(() => {
  const vis = (e) => e.offsetParent !== null;
  const q = (s) => [...document.querySelectorAll(s)].find(vis);
  const gaps = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(innerWidth - r.right)]; };
  const w = (e) => (e ? Math.round(e.getBoundingClientRect().width) : null);
  return {
    head: gaps(q("#income-thead-wrap") || q("#sheet-thead-wrap")),
    body: gaps(q("#income-tbody-wrap") || q("#sheet-tbody-wrap")),
    snoHead: w(q("#income-head th:first-child") || q("table.ledger-sheet thead th:first-child")),
    snoRow: w(q("#income-body td.ic-sno") || q("#income-body tr.all-row td:first-child") || q("table.ledger-sheet tbody td:first-child")),
    scrollW: document.documentElement.scrollWidth,
  };
});

const TABS = [
  ["தலைக்கட்டு", "#toggle-members-btn"], ["Overview", ".tabs-menu .income-btn:first-of-type"],
  ["நன்கொடை", '.tabs-menu .income-btn[data-income="donation"]'], ["செலவு", ".tabs-menu .expense-in-menu"],
];

for (const width of [360, 390, 600]) {
  const page = await open(width);
  for (const [label, button] of TABS) {
    await openTab(page, button);
    const m = await measure(page);
    ok(m.head && m.head[0] >= 18 && m.head[1] >= 18, `${width}px ${label}: header frame has at least 18px each side (${m.head})`);
    ok(m.body && m.body[0] >= 18 && m.body[1] >= 18, `${width}px ${label}: table frame has at least 18px each side (${m.body})`);
    ok(m.head && m.body && m.head[0] === m.body[0] && m.head[1] === m.body[1], `${width}px ${label}: header and table frames line up`);
    // +-1px: the collapsed borders of the தலைக்கட்டு sheet add a fraction of a pixel (it was 70.x before)
    const near = (v) => v !== null && Math.abs(v - 46) <= 1;
    ok(near(m.snoHead) && (m.snoRow === null || near(m.snoRow)), `${width}px ${label}: S.No column is 46px (header ${m.snoHead}, row ${m.snoRow})`);
    ok(m.scrollW <= width, `${width}px ${label}: the page itself does not scroll sideways (${m.scrollW})`);
  }
  ok(page.errs.length === 0, `${width}px: no page errors` + (page.errs.length ? ": " + page.errs.join("; ") : ""));
  await page.close();
}

// 601px and wider: the side space and the S.No width are what they were (12px on a tablet, 16px on a laptop; S.No 70px).
for (const [width, side] of [[601, 12], [1280, 16]]) {
  const page = await open(width);
  for (const [label, button] of TABS.filter(([l]) => l !== "Overview" && l !== "செலவு")) {
    await openTab(page, button);
    const r = await page.evaluate(() => ({ main: getComputedStyle(document.querySelector("main")).paddingLeft, inner: getComputedStyle(document.querySelector(".sticky-top-inner")).paddingLeft,
      sno: Math.round(([...document.querySelectorAll("#income-head th:first-child, table.ledger-sheet thead th:first-child")].find((e) => e.offsetParent !== null) || { getBoundingClientRect: () => ({ width: 0 }) }).getBoundingClientRect().width) }));
    ok(r.main === `${side}px` && r.inner === `${side}px`, `${width}px ${label}: page side padding unchanged (${r.main}, ${r.inner})`);
    ok(Math.abs(r.sno - 70) <= 1, `${width}px ${label}: S.No column stays 70px (${r.sno})`);
  }
  await page.close();
}

console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
