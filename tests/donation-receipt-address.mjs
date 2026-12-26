// A donation receipt prints the person's NAME, ADDRESS and MOBILE from the Members list (owner request 27 Dec: "address is not printed on the nankodai receipt",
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
  take(read("receipt-icon.js"), /function incomeReceiptDetails[\s\S]*?\n}\n/, "incomeReceiptDetails"),
].join("\n");

const people = [
  { id: "p1", roll_number: 1001, name: "Head One", place: "Town One", mobile: "9000000001" },
  { id: "p2", roll_number: 1002, name: "Head Two", place: null },
  { id: "p3", roll_number: null, donor_no: 3, name: "Donor Three", place: "Town Three", mobile: "+971 500000003" },
  { id: "p4", roll_number: 1004, name: "", name_en: "English Only Four", place: "Town Four" },
];
const incomeRows = [{ id: "line-a", roll: "1001" }, { id: "line-b", roll: "" }];
const ctx = vm.createContext({ people, incomeRows, incomeAmountOf: () => 100, lineKinds: () => [], incomeKind: () => ({ label: "K" }) });
vm.runInContext(code + "\nthis.incomePersonOf = incomePersonOf; this.displayName = displayName; this.incomeReceiptDetails = incomeReceiptDetails;", ctx);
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
// the whole receipt details of a donation row: the phone comes from Members too
const row = (fields, dataset = { id: "x" }) => ({ dataset, querySelector: (sel) => { const m = sel.match(/data-field="(\w+)"/); return m && fields[m[1]] !== undefined ? { value: fields[m[1]] } : null; } });
const details = (fields, dataset) => ctx.incomeReceiptDetails(row(fields, dataset));
ok(details({ roll: "1001", phone: "9111111111" }).mobile === "9000000001", "the receipt phone is the Members number, not the one typed on the line");
ok(details({ roll: "D3", phone: "" }).mobile === "+971500000003", "a donor with a number from another country: the Members number, spaces removed");
ok(details({ roll: "1002", phone: "9222222222" }).mobile === "9222222222", "Members has no phone for that person: the line's own phone is the fallback");
ok(details({ roll: "9999", phone: "9333333333" }).mobile === "9333333333", "no such person: the line's own phone, as before");
ok(details({ roll: "", phone: "" }).mobile === "", "nothing anywhere: empty");
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
