// One receipt number, ONE payment, in the WHOLE project (owner, 30 Dec; HEART_LOGIC 13f). Runs the REAL Accounts page (index.html, app.js, income.js,
// receipt-duplicate.js ...) against an in-memory stand-in for Supabase with made-up people. The 2026 function already has numbers; a 2027 function is
// the new one. Checks: a number of 2026 typed in 2027 is refused (head tax cell and a donation line), a free number saves, a number that is already
// stored is never asked about (2026 stays untouched), and the receipt box holds its buttons and names the function. No network, nothing real.
// Needs the local server on port 8099 (python3 -m http.server 8099 from the project root).
import { chromium } from "playwright-core";
import { fakePeople } from "./members-fake-db.mjs";

const FAKE = `(() => {
  const db = window.__db = { tables: {}, writes: [] };
  const matches = (q, r) => q.filters.every(([op, c, v]) => (op === "eq" ? r[c] === v : op === "neq" ? r[c] !== v : v.includes(r[c])));
  const query = (table) => {
    const q = { op: "select", filters: [], values: null, onConflict: "id", one: false, maybe: false };
    const rows = () => (db.tables[table] ??= []);
    const run = async () => {
      const hit = rows().filter((r) => matches(q, r));
      if (q.op === "select") return { data: q.one ? (hit[0] ?? null) : hit.map((r) => ({ ...r })), error: null };
      db.writes.push({ table, op: q.op, values: JSON.parse(JSON.stringify(q.values)) });
      if (q.op === "update") { hit.forEach((r) => Object.assign(r, q.values)); return { data: null, error: null }; }
      if (q.op === "delete") { db.tables[table] = rows().filter((r) => !matches(q, r)); return { data: null, error: null }; }
      const keys = q.onConflict.split(",");
      const old = rows().find((r) => keys.every((k) => r[k] === q.values[k]));
      if (old) Object.assign(old, q.values);   // like Postgres: only the columns that were sent change
      else rows().push({ receipt_no: "", ...q.values });
      return { data: null, error: null };
    };
    const api = {
      select() { return api; }, order() { return api; }, limit() { return api; },
      maybeSingle() { q.one = true; return api; }, single() { q.one = true; return api; },
      eq(c, v) { q.filters.push(["eq", c, v]); return api; }, neq(c, v) { q.filters.push(["neq", c, v]); return api; }, in(c, v) { q.filters.push(["in", c, v]); return api; },
      insert(v) { q.op = "upsert"; q.values = v; return api; }, update(v) { q.op = "update"; q.values = v; return api; }, delete() { q.op = "delete"; return api; },
      upsert(v, o) { q.op = "upsert"; q.values = v; q.onConflict = o?.onConflict ?? "id"; return api; },
      then(res, rej) { return run().then(res, rej); },
    };
    return api;
  };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: "test" } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
    from: (t) => query(t), rpc: async () => ({ data: null, error: { code: "42883", message: "function does not exist (test)" } }),
  }) };
})();`;

const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };

const people = fakePeople().filter((p) => p.member_group === "thalaikattu").slice(0, 4);   // roll 1001..1004
const F26 = "f2026", F27 = "f2027";
const functions = [
  { id: F26, name: "தை திருவிழா", year: 2026, santha_amount: 1200, mudi_kanikai_amount: 201, hidden_income_kinds: [], completed: false, locked: false },
  { id: F27, name: "தை திருவிழா", year: 2027, santha_amount: 1200, mudi_kanikai_amount: 201, hidden_income_kinds: [], completed: false, locked: false },
];
// 2026 already has numbers: a head tax 101 (person 1001) and a donation line 202. Another head tax in 2026 has 303.
const ledger = [
  { function_id: F26, person_id: people[0].id, receipt_no: "101", santha: 1200, santha_checked: true, total: 1200, paid: "", donation: 0, absent: false },
  { function_id: F26, person_id: people[1].id, receipt_no: "303", santha: 1200, santha_checked: true, total: 1200, paid: "", donation: 0, absent: false },
];
const income = [
  { id: "line-2026", function_id: F26, kind: "thirupani", name: "Made Up Donor", name_en: "", phone: "", amount: 500, receipt_no: "202", note: "", received_on: "2026-01-16" },
  // a 2027 line that ALREADY carries a repeated number (as if two were given by mistake): it must stay exactly as it is
  { id: "line-old-dup", function_id: F27, kind: "donation", name: "Old Repeat", name_en: "", phone: "", amount: 300, receipt_no: "202", note: "", received_on: "2027-01-05" },
];

async function openPage(selectFunction) {
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
  await page.addInitScript(FAKE);
  await page.addInitScript(([people, functions, ledger, income]) => {
    window.__db.tables = { people, functions, ledger_entries: ledger, income_entries: income, expense_entries: [], materials: [], fund_collections: [], receipt_counter: [] };
  }, [people, functions, ledger, income]);
  await page.goto("http://localhost:8099/function-expenses/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(`.pill[data-function="${selectFunction}"]`);
  await page.click(`.pill[data-function="${selectFunction}"]`);
  page.errs = errs;
  return page;
}
const writes = (page, table) => page.evaluate((t) => window.__db.writes.filter((w) => w.table === t), table);
const status = (page, id) => page.$eval("#" + id, (e) => e.textContent);

// ---------------------------------------------------------------- 1. head tax cell in 2027
{
  const page = await openPage(F27);
  await page.click('button.members-toggle:has-text("தலைக்கட்டு")');   // the page opens on the Overview tab
  await page.waitForSelector("#sheet-body tr[data-person] .f-receipt");
  const row = (n) => page.locator(`#sheet-body tr[data-person="${people[n].id}"] .f-receipt`);
  // 101 is person 1's receipt in 2026: typed for person 2 in 2027 it is refused
  await row(2).click(); await row(2).fill("101"); await page.waitForTimeout(1200);
  let w = await writes(page, "ledger_entries");
  ok(w.length === 1 && !("receipt_no" in w[0].values), "2027: a number already used in 2026 (101) is left out of the save");
  ok(/Receipt number 101 is already used by .*\(தை திருவிழா - 2026\).*NOT saved/.test(await status(page, "sheet-status")), "the message names who has it and the function and year (" + (await status(page, "sheet-status")).slice(0, 110) + "...)");
  ok(await row(2).inputValue() === "101", "while the clerk is still in the cell, the cell is left alone (so 10 on the way to 101 is not wiped)");
  await page.locator("#sheet-body tr[data-person] .f-receipt").nth(3).click();   // leave the cell
  await page.waitForTimeout(500);
  ok(await row(2).inputValue() === "", "leaving the cell puts the real (empty) number back: the refused number is not left on screen as if it were saved");
  // a free number saves
  await row(2).click(); await row(2).fill("555"); await page.waitForTimeout(1200);
  w = await writes(page, "ledger_entries");
  ok(w.some((x) => x.values.receipt_no === "555"), "a free number (555) is saved");
  ok((await status(page, "sheet-status")) === "", "and the message is gone");
  // the same person's own 2026 number typed again in 2027
  await row(1).click(); await row(1).fill("303"); await page.waitForTimeout(1200);
  ok(!(await writes(page, "ledger_entries")).some((x) => x.values.receipt_no === "303" && x.values.person_id === people[1].id), "the SAME member's own 2026 number is refused in 2027 too");
  ok((await page.evaluate(() => window.__db.tables.ledger_entries.filter((r) => r.function_id === "f2026").map((r) => r.receipt_no).join(","))) === "101,303", "the 2026 numbers are exactly as they were");
  ok(page.errs.length === 0, "no page errors" + (page.errs.length ? ": " + page.errs.join("; ") : ""));
  await page.close();
}

// ---------------------------------------------------------------- 2. a donation line in 2027
{
  const page = await openPage(F27);
  await page.click('.income-btn[data-income="thirupani"]');
  await page.waitForSelector("#income-body tr[data-id]");
  const cell = (n, f) => page.locator(`#income-body tr[data-id] .f-income[data-field="${f}"]`).nth(n);
  await cell(0, "name").fill("Test Donor 2027"); await cell(0, "amount").fill("100"); await cell(0, "amount").press("Tab");
  // the page opens the receipt box by itself for new money: a 2026 number typed THERE holds every button and names the function
  await page.waitForSelector(".receipt-box:not(.hidden)");
  await page.fill("#receipt-no", "202"); await page.waitForTimeout(900);
  ok(/Number 202 is already on Made Up Donor \(தை திருவிழா - 2026\).*only once/.test(await page.$eval("#receipt-dup", (e) => e.textContent)), "receipt box: a 2026 number names the donor and the 2026 function");
  const off = (id) => page.$eval("#" + id, (e) => e.disabled);
  ok((await off("receipt-print")) && (await off("receipt-save-close")), "receipt box: Print and Save and close are held");
  await page.waitForTimeout(900);
  ok(!(await writes(page, "income_entries")).some((x) => x.values.receipt_no === "202"), "the number typed in the box is not saved on the line either");
  await page.fill("#receipt-no", "888"); await page.waitForTimeout(900);
  ok(!(await off("receipt-print")) && !(await off("receipt-save-close")) && (await page.$eval("#receipt-dup", (e) => e.textContent)) === "", "receipt box: a free number (888) lets everything go again");
  await page.keyboard.press("Escape");
  await page.fill("#receipt-no", "").catch(() => {});
  await cell(0, "receipt").fill(""); await page.waitForTimeout(1300);
  await cell(0, "receipt").click(); await cell(0, "receipt").fill("202"); await page.waitForTimeout(1300);
  let w = (await writes(page, "income_entries")).filter((x) => x.values.name === "Test Donor 2027");
  ok(w.length > 0 && w.every((x) => !("receipt_no" in x.values && x.values.receipt_no === "202")), "donation line: 202 (a 2026 donation's number) is refused, the name and amount still save");
  ok(w.some((x) => x.values.amount === 100), "the rest of the line saved");
  ok(/Receipt number 202 is already used by Made Up Donor \(தை திருவிழா - 2026\)/.test(await status(page, "income-status")), "the message names the 2026 donor");
  await cell(0, "note").click(); await page.waitForTimeout(500);
  ok(await cell(0, "receipt").inputValue() === "", "leaving the cell puts the empty number back");
  await cell(0, "receipt").click(); await cell(0, "receipt").fill("101"); await page.waitForTimeout(1300);
  ok(!(await writes(page, "income_entries")).some((x) => x.values.receipt_no === "101"), "a 2026 HEAD TAX number (101) is refused on a donation line too");
  await cell(0, "receipt").fill("777"); await page.waitForTimeout(1300);
  ok((await writes(page, "income_entries")).some((x) => x.values.receipt_no === "777"), "a free number (777) is saved");
  ok(page.errs.length === 0, "no page errors" + (page.errs.length ? ": " + page.errs.join("; ") : ""));
  await page.close();
}

// ---------------------------------------------------------------- 3. numbers that are already stored are never disturbed
{
  const page = await openPage(F27);
  await page.click('.income-btn[data-income="donation"]');
  await page.waitForSelector('#income-body tr[data-id="line-old-dup"]');
  await page.waitForTimeout(800);   // the tab finishes loading and drawing first
  const note = page.locator('#income-body tr[data-id="line-old-dup"] .f-income[data-field="note"]');
  await note.fill("changed note"); await page.waitForTimeout(1300);   // (an existing amount has its own "Change?" popup, money-guard.js)
  const w = (await writes(page, "income_entries")).filter((x) => x.values.id === "line-old-dup");
  ok(w.length > 0 && w.every((x) => x.values.receipt_no === "202" && x.values.note === "changed note"), "a line that already carries a repeated number (202) saves another change (the note) with its number untouched");
  ok((await status(page, "income-status")) === "", "no message for a number that was not changed");
  ok(await page.locator('#income-body tr[data-id="line-old-dup"] .f-income[data-field="receipt"]').inputValue() === "202", "and the number stays on screen");
  await page.close();
}

console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
