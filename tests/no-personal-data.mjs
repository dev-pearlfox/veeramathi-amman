// The repo is PUBLIC and history is permanent. This test fails if a tracked file holds something that must never be published:
//   1. a real-looking Indian mobile number (anything that is not an obvious made-up one, and not in the allowed file);
//   2. a secret key (age private key, private-key block, Supabase secret/service key, a database password in a URL);
//   3. a file type that holds member lists or backups (pdf, xlsx, csv, psv, sqlite, age, pem, .env ...).
// It NEVER prints a number or a key: only the file, the line and a masked hint.
// Run:  node tests/no-personal-data.mjs     (a made-up number needs no change; a NEW kind of fake number: see FAKE below)
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

// ---- What is allowed -----------------------------------------------------------------------------------------------------------
// Owner's decision (RULES.md rule 7): this file keeps the committee's printed contact numbers and some first names. Nothing else may.
const ALLOWED_FILES = new Set(["functions-dashboard/invitation-text.js"]);
// A number is a MADE-UP one (fine anywhere) when it matches one of these shapes. Use only these shapes in tests and examples:
const FAKE = [
  /^[6-9](\d)\1{8}$/,        // 9111111111, 9333333333 ... (one digit repeated)
  /^[6-9]0{8}\d$/,           // 9000000000, 9000000001, 9000000002
  /^98000100\d\d$/,          // 9800010001 .. 9800010099
  /^987650000\d$/,           // 9876500001 .. 9876500009 (tests/address-forms.mjs)
  /^9876543210$/, /^9123456789$/, /^9812345678$/, /^9998887776$/, /^6543210987$/,
];
const FORBIDDEN_FILE = /\.(pdf|xlsx?|xlsm|psv|csv|tsv|sqlite3?|db|age|pem|key|p12|pfx|env)$|(^|\/)\.env(\.|$)/i;
// A key that is only a WORD in a document (RESTORE.md says "AGE-SECRET-KEY") is fine; the real shape is not.
const KEY_SHAPES = [
  ["an age private key", /AGE-SECRET-KEY-1[QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L]{50,}/],
  ["a private-key block", /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY/],
  ["a Supabase secret key", /sb_secret_[A-Za-z0-9_-]{16,}/],
  ["a database password inside a URL", /postgres(?:ql)?:\/\/[^\s:@/"']+:(?!\*+@|%s|\$|\{|<|password|PASSWORD|xxx)[^\s@/"']{3,}@/],
];
const JWT = /eyJ[A-Za-z0-9_-]{15,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g;
// 10 digits starting 6-9, optional +91, and a single space, dash or dot allowed between ANY two digits (98765 43210, 9876-543-210, 987.654.3210)
const MOBILE = /(?<![0-9])(?:\+?91[ .-]?)?([6-9](?:[ .-]?[0-9]){9})(?![0-9])/g;

// A phone is written with ONE kind of separator and a usual grouping; SVG paths ("6 5 12 14") and number lists are not.
const GROUPINGS = new Set(["10", "5-5", "4-3-3", "3-3-4", "3-4-3", "4-6", "6-4"]);
const phoneShaped = (text) => {
  const separators = new Set(text.replace(/[0-9]/g, "").split(""));
  if (separators.size > 1) return false;
  return GROUPINGS.has(text.split(/[ .-]/).map((g) => g.length).join("-"));
};

// ---- The scanner (pure: text in, problems out; the self-proof below feeds it planted samples) -----------------------------------
const mask = (n) => n.slice(0, 2) + "******" + n.slice(-2);
export function scanText(path, text) {
  const problems = [];
  text.split("\n").forEach((line, i) => {
    const at = `${path}:${i + 1}`;
    if (!ALLOWED_FILES.has(path)) {
      for (const m of line.matchAll(MOBILE)) {
        const n = m[1].replace(/\D/g, "");
        if (!phoneShaped(m[1])) continue;                                // icon drawings and number lists have no phone-style grouping
        if (!FAKE.some((re) => re.test(n))) problems.push(`${at}  a mobile number that is not an obvious made-up one (${mask(n)})`);
      }
    }
    for (const [what, re] of KEY_SHAPES) if (re.test(line)) problems.push(`${at}  looks like ${what}`);
    for (const m of line.matchAll(JWT)) {
      let role = "?";
      try { role = JSON.parse(Buffer.from(m[1], "base64url").toString("utf8")).role ?? "none"; } catch { /* not a token after all */ }
      if (role !== "anon") problems.push(`${at}  a login token whose role is "${role}" (only the public "anon" key may be in the repo)`);
    }
  });
  return problems;
}
export const forbiddenFile = (path) => FORBIDDEN_FILE.test(path);

// ---- Run ------------------------------------------------------------------------------------------------------------------------
let passed = 0, failed = 0;
const check = (ok, label, extra = []) => {
  ok ? passed++ : failed++;
  console.log((ok ? "PASS " : "FAIL ") + label);
  extra.slice(0, 20).forEach((l) => console.log("     " + l));
};

// 1. The scanner itself works (planted samples; none of these is a real number or key).
const digits = ["9", "4", "7", "1", "5", "2", "6", "3", "8", "4"].join("");                              // looks real, is not: must be caught
const plantedNumber = "call " + digits;
check(scanText("x.js", plantedNumber).length === 1, "self-proof: a real-looking number is caught");
const grouped = [
  "+91 " + digits.slice(0, 5) + " " + digits.slice(5), digits.slice(0, 5) + "-" + digits.slice(5), digits.slice(0, 4) + " " + digits.slice(4, 7) + " " + digits.slice(7),
  digits.slice(0, 3) + "-" + digits.slice(3, 6) + "-" + digits.slice(6), digits.slice(0, 6) + " " + digits.slice(6), digits.slice(0, 3) + "." + digits.slice(3, 6) + "." + digits.slice(6),
  "+91" + digits, "91" + digits, "tel:" + digits,
];
check(grouped.every((g) => scanText("x.js", g).length === 1), "self-proof: caught with +91 and any grouping (5+5, 4+3+3, 3-3-4, 6+4, dots)");
check(scanText("functions-dashboard/invitation-text.js", plantedNumber).length === 0, "self-proof: the one allowed file is allowed");
check(scanText("x.js", "9800010001 9876543210 9333333333 9000000002 +91 98000 10005").length === 0, "self-proof: made-up numbers pass");
check(scanText("x.js", '<svg viewBox="0 0 24 24"><path d="M9 5.5 1.1 8 4 6.2 3.9 7 6 8 5 1.2z"/></svg>').length === 0, "self-proof: SVG icon drawings are not phones");
check(scanText("x.js", "order 1234567890123 id 5551234 year 2027").length === 0, "self-proof: long ids and short numbers are not phones");
check(scanText("x.md", "the word AGE-SECRET-KEY in a document").length === 0, "self-proof: the word 'AGE-SECRET-KEY' alone is fine");
check(scanText("x.md", "AGE-SECRET-KEY-1" + "QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L".repeat(2)).length === 1, "self-proof: a full age key is caught");
check(scanText("x.js", "-----BEGIN " + "PRIVATE KEY-----").length === 1, "self-proof: a private-key block is caught");
check(scanText("x.js", "sb_" + "secret_" + "a".repeat(24)).length === 1, "self-proof: a Supabase secret key is caught");
check(scanText("x.js", "postgres://user:" + "hunter22" + "@db.example.com/x").length === 1 && scanText("x.js", "postgres://user:***@db.example.com/x").length === 0, "self-proof: a password in a URL is caught, a masked one is not");
const jwt = (role) => "eyJhbGciOiJIUzI1NiJ9." + Buffer.from(JSON.stringify({ role })).toString("base64url") + ".abcdefghijklmnop";
check(scanText("x.js", jwt("service_role")).length === 1 && scanText("x.js", jwt("anon")).length === 0, "self-proof: a service_role token is caught, an anon token is not");
check(["a.pdf", "b/c.xlsx", "d.CSV", "list.psv", "backup.age", ".env", "x/.env.local", "k.pem"].every(forbiddenFile) && !["a.js", "b.md", "c.json", "d.sql", "e.jpg"].some(forbiddenFile), "self-proof: member-list and backup file types are recognised");

// 2. The real repo: every tracked file.
const tracked = execSync("git ls-files -z", { encoding: "buffer", maxBuffer: 1e8 }).toString("utf8").split("\0").filter(Boolean);
const badFiles = tracked.filter(forbiddenFile);
check(badFiles.length === 0, `no member-list or backup file type is tracked (${tracked.length} files looked at)`, badFiles.map((f) => f + "  (move it to a git-ignored folder)"));
const found = [];
for (const path of tracked) {
  let text;
  try { text = readFileSync(path, "utf8"); } catch { continue; }
  if (text.includes("\0")) continue;                                  // a picture or other binary: not text
  found.push(...scanText(path, text));
}
check(found.length === 0, "no real-looking mobile number, secret key or password is in any tracked file", found);

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
