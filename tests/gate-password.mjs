// The login gate on the Accounts and Admin pages (the REAL pages, a fake database, no login): (1) each page loads with NO script error, because one repeated
// global name makes the browser refuse a whole file, e.g. the whole Accounts app (a past mistake, 25 Dec); (2) the password box takes 10 to 15 characters and
// all 15 cells show at phone and desktop widths. Run with the site served on port 8099 (python3 -m http.server 8099 from the repo root); Chromium path is this Mac's.
import { chromium } from "playwright-core";
const BASE = process.env.BASE || "http://localhost:8099";
const fake = `window.supabase = { createClient() { const q = { select: () => q, order: () => q, eq: () => q, in: () => q, limit: () => q, then: (r) => r({ data: [], error: null }) };
  return { from: () => q, auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signInWithPassword: async () => { window.__signIns = (window.__signIns || 0) + 1; return { error: { message: "Invalid login credentials" } }; }, signOut: async () => ({}) }, channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {} }; } };`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0; const ok = (g, t) => { console.log((g ? "PASS " : "FAIL ") + t); g ? pass++ : fail++; };
for (const [name, url, sel] of [["Accounts", "/function-expenses/index.html", "#gate-password"], ["Admin", "/functions-dashboard/index.html", "#gate-password"]])
  for (const W of [360, 390, 430, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: W, height: 800 } }), page = await ctx.newPage(), errs = [];
    page.on("pageerror", (e) => errs.push(e.message));
    await page.route("**/cdn.jsdelivr.net/**", (r) => r.fulfill({ contentType: "application/javascript", body: r.request().url().includes("supabase") ? fake : "window.Chart=function(){return{destroy(){},update(){}}};" }));
    await page.route("**/fonts.g*/**", (r) => r.abort());
    await page.route("**/index.html", async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replace(/integrity="[^"]*"/g, "") }); });
    await page.goto(BASE + url, { waitUntil: "load" }); await page.waitForSelector(sel + " >> visible=true", { timeout: 8000 }).catch(() => {});
    const input = page.locator(sel).first();
    if (!(await input.isVisible())) { ok(false, `${name} ${W}: gate box not visible`); await ctx.close(); continue; }
    await input.click(); await page.keyboard.type("abcdefghij12345XYZ", { delay: 10 }); await page.waitForTimeout(400);
    const r = await page.evaluate((sel) => { const i = document.querySelector(sel), w = i.closest(".pw-field"), wr = w.getBoundingClientRect(), cells = [...w.querySelectorAll(".pw-ch")];
      const eye = w.querySelector(".pw-toggle").getBoundingClientRect(), last = cells.at(-1)?.getBoundingClientRect();
      return { value: i.value, n: cells.length, boxW: Math.round(wr.width), parentW: Math.round(w.parentElement.getBoundingClientRect().width), lastRight: last && Math.round(last.right), eyeLeft: Math.round(eye.left), cellW: last && +last.width.toFixed(1), docScroll: document.documentElement.scrollWidth > innerWidth + 1, note: w.dataset.limitNote || "" }; }, sel);
    ok(r.value === "abcdefghij12345" && r.n === 15, `${name} ${W}px: stops at 15 characters, 15 cells (typed 18, kept "${r.value.length}")`);
    ok(r.note === "Only 15 characters", `${name} ${W}px: the note says "${r.note}"`);
    ok(r.lastRight <= r.eyeLeft + 1, `${name} ${W}px: all 15 cells sit left of the eye (last cell ends ${r.lastRight}, eye starts ${r.eyeLeft}; cell ${r.cellW}px; box ${r.boxW} of ${r.parentW})`);
    ok(r.boxW <= r.parentW + 1 && !r.docScroll, `${name} ${W}px: box fits its parent and the page does not scroll sideways`);
    ok(errs.length === 0, `${name} ${W}px: no page errors ${errs.join("|")}`);
    if (W === 390) {   // the Sign in button must reach the login call (the whole Accounts app was dead once, so it did nothing)
      await input.fill(""); await input.click(); await page.keyboard.type("abcde12345", { delay: 10 }); await page.keyboard.press("Enter"); await page.waitForTimeout(500);
      ok(await page.evaluate(() => window.__signIns === 1), `${name} ${W}px: pressing Enter with a 10-character password reaches the login call`);
    }
    if (W === 360 || W === 1280) await page.screenshot({ path: `/tmp/pw15-${name}-${W}.png` });
    await ctx.close();
  }
console.log(`${pass} passed, ${fail} failed`); await browser.close(); process.exit(fail ? 1 : 0);
