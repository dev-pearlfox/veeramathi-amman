// From 2027 on a donation line's date (இரசீது தேதி) is the day its money was last entered or changed, and nobody can type it (owner, 28 Dec,
// "Warning: Heart Logic" given). Earlier years keep the old rule (today only into an empty box). Runs the REAL money-rules.js and the REAL
// applyMoneyRules / incomeCell of income.js on made-up rows: no browser, no server, no database.
//   node tests/auto-date-2027.mjs
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const take = (source, pattern, what) => { const m = source.match(pattern); if (!m) throw new Error("not found in the real code: " + what); return m[0]; };

const code = [
  read("function-expenses/money-rules.js"),
  take(read("function-expenses/income.js"), /function applyMoneyRules[\s\S]*?\n}\n/, "applyMoneyRules"),
  take(read("function-expenses/income.js"), /function incomeCell[\s\S]*?\n}\n/, "incomeCell"),
].join("\n");

const gaveBack = [];
const ctx = vm.createContext({
  functionsList: [{ id: "f2026", year: 2026 }, { id: "f2027", year: 2027 }, { id: "f2028", year: 2028 }],
  selectedFunctionId: "f2027",
  giveBackReceiptNumber: (n) => gaveBack.push(n),
  FIELD_TYPES: { date: { type: "date" }, amount: { type: "text", mode: "numeric" } },
  formatMoney: String, escapeHtml: String, ariaLabelAttr: () => "", receiptIconButton: () => "",
  incomeKind: () => ({ columns: [{ field: "receipt" }] }),
});
vm.runInContext(code + "\nthis.api = { autoDateFunction, applyMoneyRules, incomeCell, todayIso };", ctx);
const api = ctx.api;
const today = api.todayIso();

// a row and its boxes, the way the page has them
const rowOf = (amount, date, receipt = "") => {
  const boxes = { date: { value: date }, receipt: { value: receipt } };
  return { row: { amount, date, receipt }, tr: { querySelector: (sel) => boxes[sel.match(/data-field="(\w+)"/)[1]] ?? null }, boxes };
};
const type = (r, amount) => { const had = r.row.amount > 0; r.row.amount = amount; api.applyMoneyRules(r.row, had, r.tr); };

ok(!api.autoDateFunction("f2026") && api.autoDateFunction("f2027") && api.autoDateFunction("f2028"), "automatic from the 2027 function on, not for 2026");
ok(api.autoDateFunction("nobody") === false, "an unknown function is never automatic");

// 2027: first money
let r = rowOf(0, "");
type(r, 500);
ok(r.row.date === today && r.boxes.date.value === today, "2027: the first money puts today in the date box");

// 2027: the amount is changed on another day: the day moves to that day
r = rowOf(500, "2027-01-10");
type(r, 600);
ok(r.row.date === today && r.boxes.date.value === today, "2027: the amount changed later (500 to 600): the date becomes that day, not 10 January");
type(r, 50);
ok(r.row.date === today, "2027: a smaller amount also moves the date to that day");

// 2027: money removed takes the number and the date away
r = rowOf(500, "2027-01-10", "1234");
type(r, 0);
ok(r.row.date === "" && r.boxes.date.value === "" && r.boxes.receipt.value === "" && gaveBack.includes("1234"), "2027: money removed takes the date and the receipt number away (number back to the counter)");

// 2026 keeps the old rule
ctx.selectedFunctionId = "f2026";
r = rowOf(500, "2026-01-16");
type(r, 600);
ok(r.row.date === "2026-01-16", "2026: changing the amount does not touch a date that is there");
r = rowOf(0, "");
type(r, 500);
ok(r.row.date === today, "2026: the first money still puts today in an EMPTY box");
r = rowOf(0, "2026-01-16");
type(r, 500);
ok(r.row.date === "2026-01-16", "2026: first money with a date already there keeps it");

// the date box
const cell = (fid) => { ctx.selectedFunctionId = fid; return api.incomeCell({ field: "date", label: "இரசீது தேதி" }, { amount: 0, date: "2027-01-10" }, 1); };
ok(/readonly/.test(cell("f2027")), "2027: the date box is read-only");
ok(!/readonly/.test(cell("f2026")), "2026: the date box can still be typed");
ctx.selectedFunctionId = "f2027";
ok(!/readonly/.test(api.incomeCell({ field: "amount", label: "தொகை" }, { amount: 5, date: "" }, 1)), "2027: the amount box is not read-only");

// the All tab and the column name (wiring guards on the real files)
ok(/autoDateFunction\(funcId\)/.test(read("function-expenses/all-payments.js")), "the All tab's payment save uses the same 2027 rule");
const labels = [...read("income-categories.js").matchAll(/field: "date", label: "([^"]*)"/g)].map((m) => m[1]);
ok(labels.length >= 3 && labels.every((l) => l === "இரசீது தேதி"), `every income table's date column is named "இரசீது தேதி" (found ${labels.length})`);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
