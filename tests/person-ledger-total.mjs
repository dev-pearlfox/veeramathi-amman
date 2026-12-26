// Per-Person Ledger (Admin > Explore, and the print report), owner request 26 Dec: "total is not calculated correctly".
// The Total of a row is the ledger total + every kind column of that row (person-income.js personTotal). Runs the REAL person-income.js on made-up people:
// no browser, no server, no database. The three rows are the numbers from the owner's screenshot (3,201 + 5,000 + 300 showed 3,201; it must be 8,501).
//   node tests/person-ledger-total.mjs
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const kinds = [{ key: "thirupani", label: "திருப்பணி நன்கொடை" }, { key: "nankodai", label: "நன்கொடை" }, { key: "undiyal", label: "உண்டியல்" }];
const people = [1, 2, 3, 4].map((n) => ({ id: `p${n}`, member_no: n, roll_number: `R${n}`, name: `Person ${n}` }));
const ledger = { p1: 3201, p2: 3201, p3: 3201, p4: 3700 };   // p4: a ledger donation too (total 3,700 = 3,201 + 499)
const lines = [
  ["R1", "thirupani", 5000], ["R1", "nankodai", 300],   // row 1: 3,201 + 5,000 + 300 = 8,501
  ["R3", "thirupani", 2003],                            // row 3: 3,201 + 2,003 = 5,204
  ["R4", "undiyal", 100],                               // row 4: 3,700 + 100 = 3,800
  ["R4", "undiyal", 50],                                // the same kind twice adds up: 3,850
];
const ctx = vm.createContext({
  incomeEntries: lines.map(([roll_no, kind, amount]) => ({ roll_no, kind, amount, function_id: "f1" })),
  isFundKind: () => false, INCOME_KINDS: kinds, people, compareMembers: (a, b) => a.member_no - b.member_no,
  money: (n) => "Rs" + n.toLocaleString("en-IN"), escapeHtml: (s) => String(s), $: () => ({ value: "" }),
  ledgerTotals: () => people.map((p) => ({ p, v: { santha: 3201, total: ledger[p.id], remarks: [] } })),
});
vm.runInContext(fs.readFileSync(path.join(root, "functions-dashboard/person-income.js"), "utf8") + "\nglobalThis.personLedgerRows = personLedgerRows; globalThis.personLedgerPrintHtml = personLedgerPrintHtml; globalThis.personTotal = personTotal;", ctx);

const rows = ctx.personLedgerRows([], new Set(["f1"]));
const totals = rows.map((r) => ctx.personTotal(r));
ok(totals[0] === 8501, `row 1: 3,201 + 5,000 + 300 = 8,501 (got ${totals[0]})`);
ok(totals[1] === 3201, `row 2: a person with only the head tax stays 3,201 (got ${totals[1]})`);
ok(totals[2] === 5204, `row 3: 3,201 + 2,003 = 5,204 (got ${totals[2]})`);
ok(totals[3] === 3850, `row 4: ledger total 3,700 (with a ledger donation) + 100 + 50 = 3,850 (got ${totals[3]})`);

const { body } = ctx.personLedgerPrintHtml([], new Set(["f1"]));
const cellsOf = (tr) => [...tr.matchAll(/<td>([^<]*)<\/td>/g)].map((m) => m[1]);
const trs = body.split("</tr>").filter((t) => t.includes("<td>"));
const cells = trs.map(cellsOf);
ok(cells[0].includes("Rs8,501") && !cells[0].includes("Rs3,201,"), `the print report row 1 prints the same Total: ${cells[0].join(" | ")}`);
ok(cells[2].includes("Rs5,204"), `the print report row 3 prints Rs5,204`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
