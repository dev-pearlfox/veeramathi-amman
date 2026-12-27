// On a PHONE (600px and narrower) ONLY the S.No column stays pinned on every Accounts tab; the name scrolls away with the rest (owner, 30 Dec; Heart Logic
// permission given). Tabs: தலைக்கட்டு, Overview, a line tab (நன்கொடை, with one made-up line) and செலவு. Header and rows are checked. On a tablet and a laptop
// (601px and wider) the தலைக்கட்டு sheet and the line tabs pin nothing. Runs the REAL Accounts page on the in-memory fake database (accounts-fake-db.mjs): made-up data,
// no network. Needs the local server on port 8099 (python3 -m http.server 8099 from the project root).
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

// Open a tab by its button, whatever the screen: on a phone/tablet the buttons are in the dropdown (open it first, it closes itself after a tap).
async function openTab(page, selector) {
  if (await page.$eval(".tabs-menu-btn", (e) => getComputedStyle(e).display !== "none")) { await page.click(".tabs-menu-btn"); await page.waitForTimeout(250); }
  await page.click(selector);
  await page.waitForTimeout(600);
}

// Where do the S.No and the name cells sit (left edge, in px) before and after the table is scrolled sideways by 250px?
async function pinTest(page, wrapId, sel) {
  const lefts = () => page.evaluate(([sel]) => {
    const left = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().left) : null; };
    return { headSno: left(sel.headSno), headName: left(sel.headName), rowSno: left(sel.rowSno), rowName: left(sel.rowName) };
  }, [sel]);
  await page.evaluate((id) => { document.getElementById(id).scrollLeft = 0; }, wrapId);
  await page.waitForTimeout(300);
  const before = await lefts();
  await page.evaluate((id) => { const w = document.getElementById(id); w.scrollLeft = 250; w.dispatchEvent(new Event("scroll")); }, wrapId);
  await page.waitForTimeout(500);
  const after = await lefts();
  return { before, after, scrolled: await page.evaluate((id) => document.getElementById(id).scrollLeft, wrapId) };
}

const stays = (b, a) => b !== null && a !== null && Math.abs(a - b) <= 1;
const moves = (b, a) => b !== null && a !== null && b - a >= 100;

const TABS = [
  { label: "தலைக்கட்டு", button: "#toggle-members-btn", wrap: "sheet-tbody-wrap", sel: {
      headSno: "table.ledger-sheet thead th:nth-child(1)", headName: "table.ledger-sheet thead th:nth-child(4)",
      rowSno: "table.ledger-sheet tbody td:nth-child(1)", rowName: "table.ledger-sheet tbody td:nth-child(4)" } },
  { label: "Overview", button: ".tabs-menu .income-btn:first-of-type", wrap: "income-tbody-wrap", sel: {
      headSno: "#income-head tr > :nth-child(1)", headName: "#income-head tr > :nth-child(4)",
      rowSno: "#income-body tr.all-row > :nth-child(1)", rowName: "#income-body tr.all-row > :nth-child(4)" } },
  { label: "நன்கொடை", button: '.tabs-menu .income-btn[data-income="donation"]', wrap: "income-tbody-wrap", sel: {
      headSno: "#income-head th.ic-sno", headName: "#income-head th.ic-name",
      rowSno: "#income-body td.ic-sno", rowName: "#income-body td.ic-name" } },
  { label: "செலவு", button: ".tabs-menu .expense-in-menu", wrap: "income-tbody-wrap", sel: {
      headSno: "#income-head th.ic-sno", headName: "#income-head th.ic-name", rowSno: "#income-body td.ic-sno", rowName: "#income-body td.ic-name" } },
];

// ---------------------------------------------------------------- phones: only S.No is pinned
for (const width of [360, 390, 600]) {
  const page = await open(width);
  for (const t of TABS) {
    if (t.label === "செலவு" && width > 600) continue;
    await openTab(page, t.button);
    // the Overview and the name cells: the Overview's name is the 4th cell only with the Ab. column; this fake function has the head tax on, so it has it.
    const r = await pinTest(page, t.wrap, t.sel);
    ok(r.scrolled >= 100, `${width}px ${t.label}: the table really scrolled sideways (${r.scrolled}px)`);
    ok(stays(r.before.headSno, r.after.headSno), `${width}px ${t.label}: the header's S.No stays (${r.before.headSno} -> ${r.after.headSno})`);
    ok(moves(r.before.headName, r.after.headName), `${width}px ${t.label}: the header's name scrolls away (${r.before.headName} -> ${r.after.headName})`);
    if (r.before.rowSno !== null) {
      ok(stays(r.before.rowSno, r.after.rowSno), `${width}px ${t.label}: a row's S.No stays (${r.before.rowSno} -> ${r.after.rowSno})`);
      ok(moves(r.before.rowName, r.after.rowName), `${width}px ${t.label}: a row's name scrolls away (${r.before.rowName} -> ${r.after.rowName})`);
    } else console.log(`note ${width}px ${t.label}: no body row to measure (header only)`);
  }
  ok(page.errs.length === 0, `${width}px: no page errors` + (page.errs.length ? ": " + page.errs.join("; ") : ""));
  await page.close();
}

// ---------------------------------------------------------------- 601px and wider: the தலைக்கட்டு sheet and the line tabs pin nothing (as before)
for (const width of [601, 1280]) {
  const page = await open(width);
  await openTab(page, "#toggle-members-btn");
  const ledger = await page.evaluate(() => [...document.querySelectorAll("table.ledger-sheet tbody tr:first-child td")].map((c) => getComputedStyle(c).position));
  ok(ledger.length > 0 && ledger.every((p) => p !== "sticky"), `${width}px தலைக்கட்டு: no cell is pinned`);
  await openTab(page, '.tabs-menu .income-btn[data-income="donation"]');
  const line = await page.evaluate(() => [...document.querySelectorAll("#income-body tr:first-child td")].map((c) => getComputedStyle(c).position));
  ok(line.length > 0 && line.every((p) => p !== "sticky"), `${width}px நன்கொடை: no cell is pinned`);
  ok(page.errs.length === 0, `${width}px: no page errors`);
  await page.close();
}

console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
