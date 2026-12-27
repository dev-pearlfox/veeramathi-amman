// The Content-Security-Policy of every page (a <meta> tag, so it also works on a host that cannot send headers).
//  1. Static: all 7 pages carry the SAME policy; scripts only from our own site (no jsDelivr, no hash, no unsafe-hashes), fonts and styles only
//     from our own site (no Google), no inline <script> and no inline on...= handler anywhere.
//  2. Browser: each page loads with ZERO policy violations and makes NO request to any site except our own and the Supabase address (the
//     libraries and fonts are our own files in vendor/ and fonts/); the fonts really load on the pages that use them.
//  3. Control: the policy really blocks an inline script and a script from another site.
// Needs the local server on port 8099. No internet needed. The Supabase address is only contacted, never logged in to.
import { readFileSync } from "node:fs";
import { launchChromium } from "./noticeboard-fake-data.mjs";

const PAGES = ["index.html", "function-expenses/index.html", "function-expenses/members.html", "function-expenses/missing-phones.html", "functions-dashboard/index.html", "noticeboard/index.html", "noticeboard/gallery.html"];
const FONT_PAGES = new Set(PAGES.filter((p) => p !== "index.html"));   // the home page has no text that needs the web fonts
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

// ---- 1. static ----
const policyOf = (html) => html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1];
const policies = PAGES.map((p) => policyOf(readFileSync(p, "utf8")));
ok(policies.every(Boolean), "every page has a Content-Security-Policy meta tag");
ok(new Set(policies).size === 1, "all pages carry the same policy (one wording to keep in step)");
ok(/script-src 'self';/.test(policies[0]) && !/unsafe-hashes|sha256-/.test(policies[0]), "script-src is 'self' only: no other site, no hash exception");
ok(!/jsdelivr|googleapis|gstatic|https:\/\/(?!amkvdetaixgxemdmaxyq\.supabase\.co)/.test(policies[0].replace(/wss:\/\/\S+/g, "")), "the policy names no outside site except the Supabase address");
ok(/default-src 'self'/.test(policies[0]) && /object-src 'none'/.test(policies[0]) && !/script-src[^;]*'unsafe-inline'/.test(policies[0]) && !/unsafe-eval/.test(policies[0]), "scripts: no unsafe-inline, no unsafe-eval; objects off");
for (const page of PAGES) {
  const html = readFileSync(page, "utf8");
  const inlineScripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].filter((m) => m[1].trim());
  const handlers = [...html.matchAll(/\son[a-z]+="([^"]*)"/g)].map((m) => m[1]);
  ok(inlineScripts.length === 0 && handlers.length === 0, `${page}: no inline script and no inline handler at all`);
}

// ---- 2. browser ----
const browser = await launchChromium();
for (const page of PAGES) {
  const tab = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  const violations = [];
  await tab.addInitScript(() => { window.__csp = []; document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} blocked ${e.blockedURI || "inline"}`)); });
  tab.on("console", (m) => { if (/Content Security Policy|Refused to/.test(m.text())) violations.push(m.text().slice(0, 150)); });
  const outside = [];
  tab.on("request", (r) => { const u = new URL(r.url()); if (!["localhost", "amkvdetaixgxemdmaxyq.supabase.co"].includes(u.hostname) && u.protocol.startsWith("http")) outside.push(u.hostname); });
  await tab.goto("http://localhost:8099/" + page, { waitUntil: "load" });
  await tab.waitForTimeout(1800);
  const seen = [...violations, ...(await tab.evaluate(() => window.__csp))];
  ok(seen.length === 0, `${page}: loads with no policy violation${seen.length ? " -> " + [...new Set(seen)].join(" | ") : ""}`);
  ok(outside.length === 0, `${page}: no request to any outside site${outside.length ? " -> " + [...new Set(outside)].join(", ") : ""}`);
  if (FONT_PAGES.has(page)) {
    const loaded = await tab.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family); });
    ok(loaded.length > 0, `${page}: our own web fonts load (${[...new Set(loaded)].join(", ") || "none"})`);
  }
  await tab.close();
}

// ---- 2b. the receipt fonts are OUR OWN files (function-expenses/receipt-fonts/, loaded with FontFace): the policy must let them load ----
{
  const tab = await browser.newPage();
  const seen = [];
  await tab.addInitScript(() => { window.__csp = []; document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} blocked ${e.blockedURI}`)); });
  await tab.goto("http://localhost:8099/function-expenses/index.html", { waitUntil: "load" });
  const result = await tab.evaluate(async () => {
    try { const face = new FontFace("CspProbe", "url(receipt-fonts/poppins-latin-500.woff2)"); await face.load(); return "loaded"; } catch (e) { return "failed: " + e.message; }
  });
  seen.push(...(await tab.evaluate(() => window.__csp)));
  ok(result === "loaded" && seen.length === 0, `own font file (receipt-fonts/poppins-latin-500.woff2) loads under the policy${seen.length ? " -> " + seen.join(" | ") : ""} (${result})`);
  ok(/font-src 'self'/.test(policies[0]), "font-src names 'self' (receipt fonts are served from our own site)");
  await tab.close();
}

// ---- 3. control: the policy really blocks ----
const tab = await browser.newPage();
await tab.goto("http://localhost:8099/noticeboard/index.html", { waitUntil: "load" });
await tab.addInitScript(() => {});
const blocked = await tab.evaluate(() => new Promise((resolve) => {
  const got = [];
  document.addEventListener("securitypolicyviolation", (e) => { got.push(e.violatedDirective + ":" + (e.blockedURI || "inline")); if (got.length === 2) resolve(got); });
  const inline = document.createElement("script"); inline.textContent = "window.__ran = true"; document.head.append(inline);
  const outside = document.createElement("script"); outside.src = "https://example.com/x.js"; document.head.append(outside);
  setTimeout(() => resolve(got), 3000);
}));
ok(blocked.length === 2 && !(await tab.evaluate(() => window.__ran)), `control: an inline script and a script from another site are both blocked (${blocked.join(", ")})`);
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
