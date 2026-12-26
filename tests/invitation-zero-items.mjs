// The invitation booklet never prints nothing-paid lines (owner request 27 Dec): a donor / fund / thirupani / expense line of amount 0 is left out
// (no row, no number gap), and a page 12 item row of 0 is left out, but its total rows always stay. Runs the REAL functions of
// functions-dashboard/invitation-pages.js on made-up data: no browser, no server, no database.
//   node tests/invitation-zero-items.mjs
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";
const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "functions-dashboard", "invitation-pages.js");
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };
const source = fs.readFileSync(file, "utf8");
const take = (pattern, what) => { const m = source.match(pattern); if (!m) throw new Error("not found in the real code: " + what); return m[0]; };

const code = [
  take(/const invRupee = [^\n]*/, "invRupee"), take(/const invAmount = [^\n]*/, "invAmount"), take(/const invByAmountDesc = [^\n]*/, "invByAmountDesc"),
  take(/function invIncomeRows[\s\S]*?\n}\n/, "invIncomeRows"), take(/function invExpenseRows[\s\S]*?\n}\n/, "invExpenseRows"), take(/function invSummaryPage[\s\S]*?\n}\n/, "invSummaryPage"),
].join("\n");

const income = (kind, name, amount) => ({ function_id: "f", kind, name, name_en: "", receipt_no: "1", amount });
const state = {
  incomeEntries: [income("donation", "Paid One", 500), income("donation", "Never Filled", 0), income("donation", "Paid Two", 100), income("thirupani", "Zero Thirupani", 0), income("pournami", "Zero Pournami", 0)],
  expenseEntries: [{ function_id: "f", name: "Paid item", amount: 250, created_at: "1" }, { function_id: "f", name: "Zero item", amount: 0, created_at: "2" }],
  summary: { income: { santha: 1200, extra: { "carry-forward": 0, hundi: 0, thirupani: 5000, pournami: 0, donation: 600 } }, expense: 250 },
};
const ctx = vm.createContext({
  get incomeEntries() { return state.incomeEntries; }, get expenseEntries() { return state.expenseEntries; },
  escapeHtml: (t) => String(t), money: (n) => String(n), summarize: () => state.summary,
  invYearText: () => "Y", invFestivalJoined: () => "F", invPage: (no, inner) => inner, invTitle: () => "",
  INV_TEXT: { templeCosts: { 2026: { iyer: 0, cleaners: 65000, abhishekam: 0 } }, requests: [], contacts: [], requestsTitle: "", contactsTitle: "", creditLabel: "" },
});
vm.runInContext(code + "\nthis.api = { invIncomeRows, invExpenseRows, invSummaryPage };", ctx);
const { invIncomeRows, invExpenseRows, invSummaryPage } = ctx.api;
const f = { id: "f", year: 2026, name: "Fest" };

const donors = invIncomeRows(f, "donation");
ok(donors.length === 2 && donors.every((r) => r.amount > 0), "the donor list has only the 2 paid lines; the never-filled line of 0 is left out");
ok(donors.map((r) => r.name).join() === "Paid One,Paid Two", "the paid ones keep their order (largest first)");
ok(invIncomeRows(f, "thirupani").length === 0, "a thirupani line of 0 is left out (page 3)");
ok(invIncomeRows(f, "pournami").length === 0, "a pournami line of 0 is not a row anywhere");
const expenses = invExpenseRows(f);
ok(expenses.length === 1 && expenses[0][0] === "Paid item", "the expense list has only the item with money; the item of 0 is left out");

// page 12, by the words of each row
state.summary = { income: { santha: 1200, extra: { "carry-forward": 0, hundi: 0, thirupani: 5000, pournami: 0, donation: 600 } }, expense: 70000 };
const page = invSummaryPage(12, f);
const has = (text) => page.includes(text);
ok(has("தலைக்கட்டு வரி ரசீது படி வரவு") && has("கோயில்திருப்பணி பெயிண்டிங்") && has("திருவிழாவிற்கு நன்கொடை ரசீது படி வரவு"), "income rows with money stay: head tax 1200, thirupani 5000, donation 600");
ok(!has("உண்டியல் வரவு"), "the உண்டியல் row (0) is left out");
ok(!has("திருவிழா கையிருப்பு"), "the carry-forward row (0) is left out");
ok(!has("கோவில் பராமரிப்பு மற்றும் முடி காணிக்கை வரவுகள்"), "the பௌர்ணமி / முடி காணிக்கை row (0) is left out");
ok(has("தூய்மை பணியாளர்") && !has("ஐயர் சம்பளம்") && !has("அபிஷேக பொருட்கள்"), "expense rows: cleaners (65000) stays; the ஐயர் and அபிஷேக rows (0) are left out");
ok(has("செலவினங்கள்"), "the festival expense row stays when it has money (70000 - 65000)");
ok((page.match(/<tr class="ctr">/g) ?? []).length === 3, "the 3 total rows stay (மொத்த வரவுகள், மொத்த செலவுகள், மொத்த கையிருப்பு)");
ok(has("மொத்த வரவுகள்</td>") || has("மொத்த வரவுகள்"), "the closing table still has its rows");

// a new function: everything is 0
state.summary = { income: { santha: 0, extra: { "carry-forward": 0, hundi: 0, thirupani: 0, pournami: 0, donation: 0 } }, expense: 0 };
const empty = invSummaryPage(12, { id: "f", year: 2027, name: "Fest" });   // 2027 has no typed temple costs
ok(!empty.includes("உண்டியல் வரவு") && !empty.includes("தூய்மை பணியாளர்") && (empty.match(/<tr class="ctr">/g) ?? []).length === 3, "everything 0: no item rows, the 3 total rows still print");
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
