// The Content-Security-Policy of every page (a <meta> tag, because GitHub Pages cannot send headers).
//  1. Static: all 7 pages carry the SAME policy; no page has an inline <script> block or an inline on...= handler other than the one
//     allowed by hash (the Google Fonts link's onload="this.media='all'"). Adding another inline handler later fails here.
//  2. Browser: each page loads with the real jsDelivr libraries and ends with ZERO policy violations, and on the two pages that use the
//     font trick the font link really switched to media="all" (blocked handler = fonts never apply = page quietly looks wrong).
//  3. Control: the policy really blocks an inline script and a script from another site.
// Needs the local server on port 8099 and an internet connection (jsDelivr). The Supabase address is only contacted, never logged in to.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { launchChromium } from "./noticeboard-fake-data.mjs";

const PAGES = ["index.html", "function-expenses/index.html", "function-expenses/members.html", "function-expenses/missing-phones.html", "functions-dashboard/index.html", "noticeboard/index.html", "noticeboard/gallery.html"];
const FONT_HANDLER = "this.media='all'";
const FONT_HASH = "sha256-" + createHash("sha256").update(FONT_HANDLER).digest("base64");
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

// ---- 1. static ----
const policyOf = (html) => html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1];
const policies = PAGES.map((p) => policyOf(readFileSync(p, "utf8")));
ok(policies.every(Boolean), "every page has a Content-Security-Policy meta tag");
ok(new Set(policies).size === 1, "all pages carry the same policy (one wording to keep in step)");
ok(policies[0]?.includes(`'${FONT_HASH}'`), "the policy allows exactly the hash of the fonts onload handler");
ok(/default-src 'self'/.test(policies[0]) && /object-src 'none'/.test(policies[0]) && !/script-src[^;]*'unsafe-inline'/.test(policies[0]) && !/unsafe-eval/.test(policies[0]), "scripts: no unsafe-inline, no unsafe-eval; objects off");
for (const page of PAGES) {
  const html = readFileSync(page, "utf8");
  const inlineScripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].filter((m) => m[1].trim());
  const handlers = [...html.matchAll(/\son[a-z]+="([^"]*)"/g)].map((m) => m[1]).filter((h) => h !== FONT_HANDLER);
  ok(inlineScripts.length === 0 && handlers.length === 0, `${page}: no inline script and no inline handler except the allowed fonts one`);
}

// ---- 2. browser ----
const browser = await launchChromium();
for (const page of PAGES) {
  const tab = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  const violations = [];
  await tab.addInitScript(() => { window.__csp = []; document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} blocked ${e.blockedURI || "inline"}`)); });
  tab.on("console", (m) => { if (/Content Security Policy|Refused to/.test(m.text())) violations.push(m.text().slice(0, 150)); });
  await tab.route(/fonts\.googleapis\.com/, (r) => r.fulfill({ contentType: "text/css", body: "/* fonts css (stand-in) */" }));
  await tab.route(/fonts\.gstatic\.com/, (r) => r.abort());
  await tab.goto("http://localhost:8099/" + page, { waitUntil: "load" });
  await tab.waitForTimeout(1800);
  const seen = [...violations, ...(await tab.evaluate(() => window.__csp))];
  ok(seen.length === 0, `${page}: loads with no policy violation${seen.length ? " -> " + [...new Set(seen)].join(" | ") : ""}`);
  const fontLinks = await tab.evaluate(() => [...document.querySelectorAll('link[rel=stylesheet][onload]')].map((l) => l.media));
  if (fontLinks.length) ok(fontLinks.every((m) => m === "all"), `${page}: the Google Fonts link switched to media="all" (fonts apply)`);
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
await tab.route(/fonts\./, (r) => r.abort());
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
