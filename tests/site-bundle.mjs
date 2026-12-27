// The folder built by scripts/build-site.sh (the only thing put on the internet) must have (1) nothing private: no notes, database files, tests,
// scripts, workflows, developer tools; and (2) everything the pages need: every file that a page, stylesheet or script names, and that exists in
// the repo, is still in it. Reads the real repo; no network, no browser.
//   node tests/site-bundle.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, normalize, extname } from "node:path";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const walk = (d, base = d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p, base) : [p.slice(base.length + 1)]; });

const tmp = mkdtempSync(join(tmpdir(), "site-")), out = join(tmp, "site");
execFileSync("sh", ["scripts/build-site.sh", out], { stdio: "pipe" });
const bundle = new Set(walk(out));

// ---- 1. nothing private ----
const PRIVATE = [/(^|\/)(tests|scripts|\.github|supabase|audit-prompt|whatsapp-invitations)\//, /\.(md|sql|py|mjs|yml|txt|csv)$/, /(^|\/)\.gitignore$/];
const leaked = [...bundle].filter((f) => PRIVATE.some((r) => r.test(f)));
ok(leaked.length === 0, "no notes, database files, tests, scripts, workflows or developer tools in the site folder" + (leaked.length ? " (found: " + leaked.slice(0, 5).join(", ") + ")" : ""));
ok(bundle.has("index.html") && bundle.has("_headers"), "index.html and _headers (the Cloudflare rules) are in it");

// ---- 2. nothing the pages need is missing ----
const SITE = [...bundle].filter((f) => /\.(html|js|css)$/.test(f));
const NAMED = /["'(=]\s*((?:\.{0,2}\/)?[\w@%~.\/-]*[\w-]\.(?:png|jpe?g|webp|svg|gif|ico|ttf|woff2?|js|css|html|json))(?:[?#][^"')\s]*)?/g;
let checked = 0; const missing = [];
for (const f of SITE) {
  const text = readFileSync(join(out, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of text.matchAll(NAMED)) {
    const ref = m[1]; if (/^(https?:|\/\/|data:)/.test(ref) || ref.includes("..") && !ref.startsWith("../")) continue;
    // a page-relative or root-relative name that exists in the REPO must exist in the bundle
    for (const cand of [normalize(join(dirname(f), ref)), normalize(ref.replace(/^\//, ""))]) {
      if (cand.startsWith("..")) continue;
      if (existsSync(cand) && statSync(cand).isFile()) { checked++; if (!bundle.has(cand)) missing.push(f + " -> " + cand); break; }
    }
  }
}
ok(checked > 100, `${checked} file names named by the pages were looked up in the repo (a real check, not an empty one)`);
ok(missing.length === 0, "every one of them is in the site folder" + (missing.length ? " (missing: " + [...new Set(missing)].slice(0, 5).join("; ") + ")" : ""));

// ---- 3. the site folder holds every tracked site file except the private kinds ----
const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
const lost = tracked.filter((f) => !PRIVATE.some((r) => r.test(f)) && !bundle.has(f));
ok(lost.length === 0, "no other tracked file was dropped" + (lost.length ? " (dropped: " + lost.slice(0, 5).join(", ") + ")" : ""));

rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
