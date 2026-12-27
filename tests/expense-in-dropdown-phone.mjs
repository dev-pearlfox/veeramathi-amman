// On a PHONE (600px and narrower) the செலவு tab is the last item of the tabs dropdown and the "வரவு:" label is gone (owner, 30 Dec; Heart Logic permission given).
// A tablet (601px and wider) and a laptop keep the label and the separate செலவு pill, and the dropdown there does NOT list செலவு. Runs the REAL Accounts page
// (function-expenses/index.html) on the in-memory fake database (accounts-fake-db.mjs): made-up people, no network.
// Needs the local server on port 8099 (python3 -m http.server 8099 from the project root).
import { chromium } from "playwright-core";
import { fakePeople } from "./members-fake-db.mjs";
import { FAKE_ACCOUNTS_SUPABASE_JS as FAKE } from "./accounts-fake-db.mjs";

const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };

const people = fakePeople().filter((p) => p.member_group === "thalaikattu").slice(0, 3);
const functions = [{ id: "f2027", name: "தை திருவிழா", year: 2027, santha_amount: 1200, mudi_kanikai_amount: 201, hidden_income_kinds: [], completed: false, locked: false },
  { id: "f2026", name: "தை திருவிழா", year: 2026, santha_amount: 1200, mudi_kanikai_amount: 201, hidden_income_kinds: [], completed: false, locked: false }];

async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
  await page.addInitScript(FAKE);
  await page.addInitScript(([people, functions]) => {
    window.__db.tables = { people, functions, ledger_entries: [], income_entries: [], expense_entries: [], materials: [], fund_collections: [], receipt_counter: [] };
  }, [people, functions]);
  await page.goto("http://localhost:8099/function-expenses/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector('.pill[data-function="f2027"]');
  await page.click('.pill[data-function="f2027"]');
  await page.waitForSelector(".tabs-menu-btn", { state: "attached" });
  await page.waitForTimeout(600);
  page.errs = errs;
  return page;
}
const visible = (page, sel) => page.$$eval(sel, (els) => els.filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden").length);
const triggerText = (page) => page.$eval(".tabs-menu-btn", (e) => e.textContent.trim());

// ---------------------------------------------------------------- phone
for (const width of [360, 390, 430, 600]) {
  const page = await open(width, 800);
  ok((await visible(page, ".title-group-label")) === 0, `${width}px: the "வரவு:" label is not shown`);
  ok((await visible(page, ".title-actions > .expense-out")) === 0, `${width}px: the செலவு pill beside the dropdown is not shown`);
  await page.click(".tabs-menu-btn");
  const items = await page.$$eval(".tabs-menu .members-toggle", (els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.textContent.trim()));
  ok(items.length >= 3 && items.at(-1) === "செலவு", `${width}px: செலவு is the LAST item of the open dropdown (${items.join(" | ").slice(0, 80)})`);
  const box = await page.$eval(".tabs-menu .expense-in-menu", (e) => { const r = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect(); return { inside: r.left >= p.left - 1 && r.right <= p.right + 1 && r.bottom <= p.bottom + 1 }; });
  ok(box.inside, `${width}px: the செலவு item sits inside the panel`);
  await page.click(".tabs-menu .expense-in-menu");
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.body.classList.contains("view-income") && !document.querySelector(".tabs-open")), `${width}px: tapping it opens the செலவு table and closes the menu`);
  ok((await triggerText(page)).startsWith("செலவு"), `${width}px: the dropdown button now says செலவு (it says: ${await triggerText(page)})`);
  ok(await page.$eval(".tabs-menu-btn", (e) => e.classList.contains("active")), `${width}px: and is highlighted`);
  await page.click(".tabs-menu-btn");
  await page.waitForTimeout(300);
  await page.click('.tabs-menu .income-btn[data-income="donation"]');
  await page.waitForTimeout(400);
  ok(!(await page.$eval(".tabs-menu .expense-in-menu", (e) => e.classList.contains("active"))), `${width}px: another tab takes the highlight off செலவு`);
  ok(page.errs.length === 0, `${width}px: no page errors` + (page.errs.length ? ": " + page.errs.join("; ") : ""));
  await page.close();
}

// ---------------------------------------------------------------- tablets and laptop: unchanged
for (const [width, height] of [[601, 800], [700, 900], [1000, 800], [1280, 800]]) {
  const page = await open(width, height);
  ok((await visible(page, ".title-group-label")) > 0, `${width}px: the "வரவு:" label is still shown`);
  ok((await visible(page, ".title-actions > .expense-out")) === 1, `${width}px: the செலவு pill is still beside the tabs`);
  ok((await visible(page, ".tabs-menu .expense-in-menu")) === 0, `${width}px: no second செலவு is shown inside the dropdown`);
  if (width <= 1024) {
    await page.click(".tabs-menu-btn");
    ok((await visible(page, ".tabs-menu .expense-in-menu")) === 0, `${width}px: the open dropdown does not list செலவு`);
    await page.keyboard.press("Escape");
  }
  await page.click(".title-actions > .expense-out");
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.body.classList.contains("view-income")), `${width}px: the செலவு pill opens the செலவு table`);
  if (width <= 1024) ok(!(await triggerText(page)).startsWith("செலவு"), `${width}px: the dropdown button does not say செலவு (it says: ${await triggerText(page)})`);
  ok(page.errs.length === 0, `${width}px: no page errors` + (page.errs.length ? ": " + page.errs.join("; ") : ""));
  await page.close();
}

console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
