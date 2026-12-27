// ../input-rules.js (owner request 26 Dec: a S.No. or Roll No. filter must not take text). Typing, pasting and the caret are tried on a fixture page; then every
// number box of the REAL Accounts, Members and Dashboard pages is cleaned through its own markup, so a mistyped selector in the table cannot hide.
// Needs the local server on port 8099 (python3 -m http.server 8099, from the project root) and this Mac's Chromium, like the receipt tests.
import { chromium } from "playwright-core";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
const page = await browser.newPage();
await page.route(/fonts\.(googleapis|gstatic)\.com|supabase|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

// ---------- 1. A fixture page: real keystrokes ----------
await page.route("**/function-expenses/input-fixture.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset=utf-8>
<input id="filter-sno"><input class="filter-input" data-filter="roll"><input id="filter-mobile"><input class="filter-input" data-lf="amount">
<input class="filter-input" data-lf="date"><input id="filter-name"><input id="filter-people-kind-5"><input id="function-year">
<script>window.seen = []; document.addEventListener("input", (e) => seen.push(e.target.value));</script>
<script src="../input-rules.js"></script>` }));
await page.goto("http://localhost:8099/function-expenses/input-fixture.html");

const typeInto = async (selector, text) => { await page.fill(selector, ""); await page.focus(selector); await page.keyboard.type(text); return page.inputValue(selector); };
ok((await typeInto("#filter-sno", "12ab3 4")) === "1234", "S.No. filter: letters and spaces are not accepted");
ok((await typeInto('[data-filter="roll"]', "d12x")) === "d12", "Roll No. filter: digits and the donor letter D only");
ok((await typeInto("#filter-mobile", "+91 98a76")) === "+919876", "Mobile filter: digits and + only");
ok((await typeInto('[data-lf="amount"]', "₹1,20,000.50abc")) === "1,20,000.50", "Amount filter: digits, comma and point only");
ok((await typeInto('[data-lf="date"]', "25-12-2026ab")) === "25-12-2026", "Date filter: digits, dash, slash and point only");
ok((await typeInto("#function-year", "20x27")) === "2027", "Dashboard year: digits only");
ok((await typeInto('[id^="filter-people-kind-"]', "5k")) === "5", "Dashboard payment-kind filter: money characters only");
ok((await typeInto("#filter-name", "Ramesh குமார் 5")) === "Ramesh குமார் 5", "a name box still takes any text");

// A paste is cleaned too.
await page.fill("#filter-sno", ""); await page.focus("#filter-sno"); await page.keyboard.insertText("ab12cd34");
ok((await page.inputValue("#filter-sno")) === "1234", "pasted text is cleaned");

// The caret stays where the typist was.
await page.fill("#filter-sno", "12"); await page.focus("#filter-sno"); await page.keyboard.press("Home"); await page.keyboard.type("x");
let caret = await page.evaluate(() => document.querySelector("#filter-sno").selectionStart);
ok((await page.inputValue("#filter-sno")) === "12" && caret === 0, "a refused letter at the start leaves the caret at the start");
await page.keyboard.type("9");
caret = await page.evaluate(() => document.querySelector("#filter-sno").selectionStart);
ok((await page.inputValue("#filter-sno")) === "912" && caret === 1, "a digit typed after it goes in at the caret");

// The page's own listeners (filters, the clear x) only ever see the cleaned text.
await page.evaluate(() => { seen.length = 0; });
await page.fill("#filter-sno", ""); await page.focus("#filter-sno"); await page.keyboard.type("a");
ok((await page.evaluate(() => seen.every((v) => v === ""))), "a listener on the document reads the cleaned value (nothing typed shows as empty)");

// ---------- 1b. A money box (money-format.js: whole rupees only) with REAL keystrokes ----------
// Owner audit: typing "1500.50" used to give 150050 (the cut point vanished and the paise were glued on as rupees).
await page.route("**/function-expenses/money-fixture.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset=utf-8>
<input id="m1"><input id="m2">
<script src="../money-format.js"></script>
<script>document.addEventListener("input", (e) => filterWholeNumber(e.target));</script>` }));
await page.goto("http://localhost:8099/function-expenses/money-fixture.html");
const money = async (text, id = "#m1") => { await page.fill(id, ""); await page.focus(id); await page.keyboard.type(text); return page.inputValue(id); };
ok((await money("1500.50")) === "1500", 'money box: typed "1500.50" is 1500, never 150050');
ok((await money("12.9")) === "12", 'money box: typed "12.9" is 12, never 129');
ok((await money("99.")) === "99", 'money box: typed "99." is 99');
ok((await money("1500")) === "1500" && (await money("0")) === "0" && (await money("007")) === "007", "money box: plain whole rupees are untouched");
ok((await money("ab-5")) === "5", "money box: letters and a minus are refused");
await page.fill("#m2", ""); await page.focus("#m2"); await page.keyboard.type("."); await page.keyboard.type("900");
ok((await page.inputValue("#m2")) === "900", 'money box: a "." typed in an EMPTY box is dropped and the digits after it still go in (they used to be swallowed until the box was left)');
await page.fill("#m1", ""); await page.focus("#m1"); await page.keyboard.insertText("1500.50");
ok((await page.inputValue("#m1")) === "1500", 'money box: pasted "1500.50" is 1500 (typed and pasted agree)');
await money("1500.50"); await page.keyboard.press("Backspace");
await page.keyboard.type("7");
ok((await page.inputValue("#m1")) === "1507" || (await page.inputValue("#m1")) === "157", "money box: after a delete the typist can type digits again (" + (await page.inputValue("#m1")) + ")");
await money("500."); await page.focus("#m2"); await page.focus("#m1"); await page.keyboard.press("End"); await page.keyboard.type("5");
ok((await page.inputValue("#m1")) === "5005", 'money box: leaving the box and coming back clears the memory ("500." then "5" is 5005)');
await money("500."); await page.keyboard.press("Enter"); await page.keyboard.type("5");
ok((await page.inputValue("#m1")) === "5005", "money box: Enter clears the memory too");
await money("300.25"); await money("40");
ok((await page.inputValue("#m1")) === "40", "money box: a box that is cleared and retyped starts afresh");
ok((await page.evaluate(() => [formatMoney("abc"), formatMoney(undefined), formatMoney(null), formatMoney(""), formatMoney("1500"), formatMoney(1234567.5)])).join("|") === "0|0|0|0|1,500|12,34,567.5", "formatMoney: text that is not a number shows 0 (never NaN); real amounts unchanged");

// ---------- 2. The real pages ----------
// value + a real "input" event on the real markup: works even where a login screen hides the box.
async function realBoxes(url, cases) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.readyState !== "loading");
  for (const [selector, typed, expected, what] of cases) {
    const got = await page.evaluate(([s, t]) => {
      const el = document.querySelector(s);
      if (!el) return "NO SUCH BOX";
      el.value = t; el.dispatchEvent(new Event("input", { bubbles: true }));
      return el.value;
    }, [selector, typed]);
    ok(got === expected, `${what} (${selector}) -> "${got}"`);
  }
}
await realBoxes("http://localhost:8099/function-expenses/index.html", [
  ["#filter-sno", "1a2", "12", "Accounts sheet S.No. filter"],
  ["#filter-receipt", "9x8", "98", "Accounts sheet receipt filter (digits-only.js owns it)"],
  ["#filter-mobile", "9a8+", "98+", "Accounts sheet mobile filter"],
  ["#filter-name", "a1", "a1", "Accounts sheet name filter stays free"],
]);
// The receipt number boxes keep digits-only.js: the letter is refused AND the box flashes red (class digits-nudge). input-rules.js must not clean them first.
await page.goto("http://localhost:8099/function-expenses/index.html", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.readyState !== "loading");
const flash = await page.evaluate(() => {
  const el = document.querySelector("#filter-receipt");
  el.value = "7x"; el.dispatchEvent(new Event("input", { bubbles: true }));
  return [el.value, el.classList.contains("digits-nudge")];
});
ok(flash[0] === "7" && flash[1] === true, `receipt box: letter refused and the red flash still fires -> ${JSON.stringify(flash)}`);
await realBoxes("http://localhost:8099/function-expenses/members.html", [
  ["#filter-sno", "3q", "3", "Members S.No. filter"],
  ["#filter-roll", "D4z", "D4", "Members Roll No. filter"],
  ["#filter-mobile", "9x9", "99", "Members mobile filter"],
  ["#filter-created", "01-02-2026x", "01-02-2026", "Members created-date filter"],
  ["#filter-dob", "01/02/1990q", "01/02/1990", "Members birth-date filter"],
  ["#new-m-mobile", "98a", "98", "Members new-row mobile"],
  ["#filter-name", "a1", "a1", "Members name filter stays free"],
]);
await realBoxes("http://localhost:8099/functions-dashboard/index.html", [
  ["#filter-people-sno", "7k", "7", "Dashboard S.No. filter"],
  ["#filter-people-total", "1,0z", "1,0", "Dashboard total filter"],
  ["#function-year", "20z26", "2026", "Dashboard year"],
]);

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
