// The head-tax receipt prints the day the box was ticked (owner request 27 Dec), not always today. Runs the REAL function-expenses/paid-date.js on made-up
// people: no browser, no server, no database.
//   node tests/paid-date.mjs
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "function-expenses");
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const asked = [];
const database = { error: null };   // flip to an error: the column does not exist yet
const client = { from: (table) => ({ select: (column) => ({ limit: async () => { asked.push(`${table}.${column}`); return { error: database.error }; } }) }) };
const ctx = vm.createContext({ client, selectedFunctionId: "f2026", ledgerEntries: [], todayIso: () => "2027-03-09" });
vm.runInContext(fs.readFileSync(path.join(root, "paid-date.js"), "utf8") +
  "\nthis.api = { paidDateColumnExists, notePaidTick, paidOnOf, paidOnForSave, paidDateText, supported: () => paidDateSupported };", ctx);
const api = ctx.api;

// before the SQL: nothing is sent, the receipt prints today
database.error = { message: "column ledger_entries.paid_on does not exist" };
ok((await api.paidDateColumnExists()) === false && api.supported() === false, "no column yet: the page knows");
ok(api.paidOnForSave("p1", "f2026", true) === undefined, "no column yet: a save sends nothing about the day (it would fail every save)");

// after the SQL (a new page load)
const fresh = () => { const c = vm.createContext({ client, selectedFunctionId: "f2026", ledgerEntries: [{ person_id: "old", paid_on: "2026-01-15" }, { person_id: "undated" }], todayIso: () => "2027-03-09" });
  vm.runInContext(fs.readFileSync(path.join(root, "paid-date.js"), "utf8") + "\nthis.api = { paidDateColumnExists, notePaidTick, paidOnOf, paidOnForSave, paidDateText };", c); return { api: c.api, c }; };
database.error = null;
const { api: a, c } = fresh();
await a.paidDateColumnExists();
ok(asked.includes("ledger_entries.paid_on"), "the page asks the database for the paid_on column once");

ok(a.paidDateText("old") === "15/01/2026", "a 2026 payment prints 15/01/2026, the standard day");
ok(a.paidDateText("undated") === "", "a ticked row with no saved day: empty, so the receipt falls back to today");
ok(a.paidDateText("nobody") === "", "a person with no ledger row: empty");
ok(a.paidOnForSave("old", "f2026", true) === "2026-01-15", "saving a remark on an old payment keeps its day");
ok(a.paidOnForSave("undated", "f2026", true) === undefined, "saving an undated payment invents no day (the column is left as it is)");

a.notePaidTick("p1", true);
ok(a.paidDateText("p1") === "09/03/2027", "a tick today: the receipt box (opened at once) already shows today's day");
ok(a.paidOnForSave("p1", "f2026", true) === "2027-03-09", "a tick today: the save sends today's day");
ok(a.paidOnForSave("p1", "f2026", false) === null, "an untick: the day is cleared (the date follows the money)");

a.notePaidTick("old", false);
a.notePaidTick("old", true);
ok(a.paidDateText("old") === "09/03/2027", "untick then tick again an old payment: a new payment, today's day");

c.selectedFunctionId = "f2027";
ok(a.paidOnForSave("undated", "f2026", true) === undefined, "a save for a function that is not on screen never sends another function's day");
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
