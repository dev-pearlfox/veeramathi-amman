// The HTML-escape helper exists in four places (each site loads its own scripts): Accounts shared.js, Dashboard core.js, Noticeboard board-text.js and
// Accounts missing-phones.js. They must never drift apart: a copy that forgets one character is a hole for hostile text (a member name, a note).
// This test (1) cuts each copy out of the real file and runs it, (2) checks they give the same answer on hostile text and match the expected answer,
// (3) fails if a FIFTH copy appears anywhere in the site (a new copy must be added here, or better, shared).
//   node tests/escape-helper-copies.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };

const COPIES = [
  ["function-expenses/shared.js", /function escapeHtml\(str\) \{[\s\S]*?\n\}/, (src) => `${src}; return escapeHtml;`],
  ["functions-dashboard/core.js", /function escapeHtml\(str\) \{[\s\S]*?\n\}/, (src) => `${src}; return escapeHtml;`],
  ["noticeboard/board-text.js", /const esc = \(s\) => [^\n]*;/, (src) => `${src}; return esc;`],
  ["function-expenses/missing-phones.js", /const esc = \(s\) => [^\n]*;/, (src) => `${src}; return esc;`],
];
const fns = COPIES.map(([file, re, wrap]) => {
  const m = readFileSync(file, "utf8").match(re);
  ok(!!m, `${file}: the escape helper is found`);
  return m ? [file, new Function(wrap(m[0]))()] : [file, null];
});

const HOSTILE = [`<img src=x onerror=alert(1)>`, `"><script>alert(1)</script>`, `' onmouseover='alert(1)`, `a & b &amp; c`, `<<>>"'&`, ``, `plain text`, `தமிழ் <b>பெயர்</b>`, `x"y'z`];
const EXPECT = { "<img src=x onerror=alert(1)>": "&lt;img src=x onerror=alert(1)&gt;", "a & b &amp; c": "a &amp; b &amp;amp; c", "<<>>\"'&": "&lt;&lt;&gt;&gt;&quot;&#39;&amp;", "x\"y'z": "x&quot;y&#39;z", "தமிழ் <b>பெயர்</b>": "தமிழ் &lt;b&gt;பெயர்&lt;/b&gt;" };
for (const [file, fn] of fns) {
  if (!fn) continue;
  ok(HOSTILE.every((s) => fn(s) === fns[0][1](s)), `${file}: same answer as the first copy on ${HOSTILE.length} hostile strings`);
  ok(Object.entries(EXPECT).every(([i, o]) => fn(i) === o), `${file}: the expected answer on the known cases`);
  ok(HOSTILE.every((s) => !/[<>"']/.test(fn(s))), `${file}: no < > " ' is left in any answer`);
  ok(fn(5) === "5" && fn(0) === "0", `${file}: numbers are written as text`);
}

// ---- no fifth copy ----
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return /^(tests|audit-prompt|whatsapp-invitations|node_modules|\.git|backups|Invitation.*)$/.test(n) ? [] : statSync(p).isDirectory() ? walk(p) : [p]; });
const holders = walk(".").filter((p) => /\.(js|html)$/.test(p) && readFileSync(p, "utf8").includes(`[&<>"']`));
const known = COPIES.map((c) => c[0]);
const strangers = holders.map((p) => p.replace(/^\.\//, "")).filter((p) => !known.includes(p));
ok(strangers.length === 0, "no other file defines its own escape helper" + (strangers.length ? " (found: " + strangers.join(", ") + ")" : ""));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
