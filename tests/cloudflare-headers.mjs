// The Cloudflare front-door rules (_headers) are well formed and do not break the site: no embedding (the site has no iframes), no camera or
// microphone (the site never asks for them), the clipboard and folder picker stay allowed (WhatsApp receipt copy, Receipts folder), and the
// HSTS time is short while the move is new. Reads the real file; no network, no browser.
//   node tests/cloudflare-headers.mjs
import { readFileSync } from "node:fs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const text = readFileSync("_headers", "utf8");
const blocks = []; let cur = null;
for (const raw of text.split("\n")) {
  if (!raw.trim() || raw.trim().startsWith("#")) continue;
  if (!/^\s/.test(raw)) { cur = { path: raw.trim(), headers: {} }; blocks.push(cur); continue; }
  const m = raw.trim().match(/^([A-Za-z-]+):\s*(.+)$/);
  if (!m || !cur) { ok(false, "a line that is neither a path nor a header: " + raw); continue; }
  cur.headers[m[1]] = m[2];
}
const all = blocks.find((b) => b.path === "/*")?.headers ?? {};
ok(all["X-Content-Type-Options"] === "nosniff", "nosniff on every file");
ok(all["X-Frame-Options"] === "DENY" && all["Content-Security-Policy"] === "frame-ancestors 'none'", "no other site can put ours in a frame (the site has no iframes of its own)");
ok(/strict-origin-when-cross-origin/.test(all["Referrer-Policy"] ?? ""), "the referrer rule is the same as the pages' own meta tag");
const pp = all["Permissions-Policy"] ?? "";
ok(/camera=\(\)/.test(pp) && /microphone=\(\)/.test(pp) && /geolocation=\(\)/.test(pp), "camera, microphone and location are off");
ok(!/clipboard|file-system|window-management/.test(pp), "the clipboard and the folder picker are not restricted (receipts need them)");
const hsts = Number((all["Strict-Transport-Security"] ?? "").match(/max-age=(\d+)/)?.[1]);
ok(hsts > 0 && hsts <= 31536000 && !/includeSubDomains|preload/.test(all["Strict-Transport-Security"]), `HSTS is on, for ${hsts} seconds, not for sub-domains and not preloaded (raise it once the move is proven)`);
ok(blocks.find((b) => /pages\.dev/.test(b.path))?.headers["X-Robots-Tag"] === "noindex", "the .pages.dev test address is noindex");
ok(!blocks.some((b) => /Cross-Origin-Opener|Cross-Origin-Embedder/i.test(JSON.stringify(b.headers))), "no cross-origin isolation headers (they would cut the WhatsApp tab and the CDN scripts)");
ok(blocks.every((b) => Object.keys(b.headers).length), "every path has at least one header");
const sources = [...text.matchAll(/'unsafe-inline'|unsafe-eval/g)].length;
ok(sources === 0, "the file adds no script permission of its own (the pages' own CSP stays the rule for scripts)");
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
