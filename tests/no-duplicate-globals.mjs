// Two script files of the SAME page must not define the same top-level function, const, let or class name.
// A repeated const stops the whole page loudly; a repeated function does not: the later file silently wins, and a button
// ends up running the wrong code (this happened with printSheet: the table Print button ran the receipt printer).
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, normalize, basename } from "node:path";

const PAGES = ["function-expenses/index.html", "function-expenses/members.html", "functions-dashboard/index.html", "noticeboard/index.html", "noticeboard/gallery.html"];
const NAME = /^(?:async\s+)?(?:function\s*\*?\s*([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/gm;
let passed = 0, failed = 0;
const check = (ok, label) => { ok ? passed++ : failed++; console.log((ok ? "PASS " : "FAIL ") + label); };

for (const page of PAGES) {
  const folder = dirname(page), owners = {};
  const scripts = [...readFileSync(page, "utf8").matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map((m) => m[1]).filter((s) => !s.startsWith("http"));
  for (const src of scripts) {
    const file = normalize(join(folder, src));
    if (!existsSync(file)) { check(false, `${page}: script ${src} exists`); continue; }
    for (const m of readFileSync(file, "utf8").matchAll(NAME)) (owners[m[1] ?? m[2]] ??= new Set()).add(basename(file));
  }
  const repeated = Object.entries(owners).filter(([, files]) => files.size > 1).map(([n, f]) => `${n} (${[...f].join(", ")})`);
  check(repeated.length === 0, `${page}: no name is defined in two files${repeated.length ? " -> " + repeated.join("; ") : ""}`);
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
