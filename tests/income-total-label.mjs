// Every income tab's bottom total says just "மொத்தம்" (owner, 28 Dec). The expense tab (expense-lines.js) keeps "மொத்த செலவு": it is not an income tab.
import { readFileSync } from "node:fs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const labels = [...readFileSync("income-categories.js", "utf8").matchAll(/totalLabel:\s*"([^"]*)"/g)].map((m) => m[1]);
ok(labels.length >= 5, `found ${labels.length} total labels in income-categories.js`);
ok(labels.every((l) => l === "மொத்தம்"), `every income total label is exactly "மொத்தம்" (found: ${[...new Set(labels)].join(" | ")})`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
