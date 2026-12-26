// A donation receipt prints the person's NAME and ADDRESS from the Members list (owner request 27 Dec: "address is not printed on the nankodai receipt",
// "the name also comes from the Members page, that is the standard name"). The head-tax receipt always did; a donation line has only text copies, so
// receipt-icon.js incomePersonOf finds the person by the line's Roll No. (donation tab row) or by data-person (the All tab's payment row).
// Runs the REAL code (receipt-icon.js, shared.js rollText and displayName, all-payments.js payRollKey)
// on made-up people: no browser, no server, no database.
//   node tests/donation-receipt-address.mjs
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "function-expenses");
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const take = (source, pattern, what) => { const m = source.match(pattern); if (!m) throw new Error("not found in the real code: " + what); return m[0]; };

const code = [
  take(read("shared.js"), /const DONOR_PREFIX = "D";/, "DONOR_PREFIX"),
  take(read("shared.js"), /const rollText = [^\n]*/, "rollText"),
  take(read("shared.js"), /const displayName = [^\n]*/, "displayName"),
  take(read("all-payments.js"), /const payRollKey = [^\n]*/, "payRollKey"),
  take(read("receipt-icon.js"), /function incomePersonOf[\s\S]*?\n}\n/, "incomePersonOf"),
].join("\n");

const people = [
  { id: "p1", roll_number: 1001, name: "Head One", place: "Town One" },
  { id: "p2", roll_number: 1002, name: "Head Two", place: null },
  { id: "p3", roll_number: null, donor_no: 3, name: "Donor Three", place: "Town Three" },
  { id: "p4", roll_number: 1004, name: "", name_en: "English Only Four", place: "Town Four" },
];
const incomeRows = [{ id: "line-a", roll: "1001" }, { id: "line-b", roll: "" }];
const ctx = vm.createContext({ people, incomeRows });
vm.runInContext(code + "\nthis.incomePersonOf = incomePersonOf; this.displayName = displayName;", ctx);
const person = (tr, typed = "") => ctx.incomePersonOf(tr, typed);
const place = (tr, typed = "") => person(tr, typed)?.place ?? "";   // what incomeReceiptDetails prints in the address row

ok(place({ dataset: { id: "x" } }, "1001") === "Town One", "a donation tab row with Roll No. 1001 prints that person's place");
ok(place({ dataset: { id: "x" } }, "D3") === "Town Three", "a donor's D3 finds the donor");
ok(place({ dataset: { id: "x" } }, " d3 ") === "Town Three", "a typed d3 with spaces still matches (the All tab's own rule)");
ok(place({ dataset: { id: "line-a" } }, "") === "Town One", "no Roll No. box on the tab: the line's saved roll is used");
ok(place({ dataset: { id: "line-b" } }, "") === "", "a line with no Roll No. at all: empty address, as before");
ok(place({ dataset: { id: "x" } }, "9999") === "", "a Roll No. nobody has: empty address, no error");
ok(place({ dataset: { id: "x" } }, "1002") === "", "a person with no place saved: empty address, not the word null");
ok(place({ dataset: { id: "x", person: "p3" } }, "") === "Town Three", "the All tab's payment row names its person: that person's place");
ok(place({ dataset: { id: "x", person: "nobody" } }, "1001") === "", "an All tab row for a person that is not in the list: empty, never another person's");
// the NAME: the Members list's name (Tamil, else English), whatever the line says
const nameOf = (tr, typed) => { const p = person(tr, typed); return (p && ctx.displayName(p)) || "the line's own name"; };
ok(nameOf({ dataset: { id: "x" } }, "1001") === "Head One", "the receipt name is the Members name, not the text typed on the line");
ok(nameOf({ dataset: { id: "x" } }, "1004") === "English Only Four", "a member with only an English name: that name");
ok(nameOf({ dataset: { id: "x" } }, "9999") === "the line's own name", "no such person: the line's own typed name is kept");
ok(nameOf({ dataset: { id: "x", person: "p3" } }, "") === "Donor Three", "the All tab's payment row: the Members name");
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
