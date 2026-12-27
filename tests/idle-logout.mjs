// idle-logout.js (SEC-011): the REAL file runs in a real browser on a small stand-in page with a stand-in Supabase client (no network, no login).
//   node tests/idle-logout.mjs      (needs playwright-core and this Mac's Chromium, like the other browser tests; no local server)
// Also checks (static) that the four login pages load it, after their own `client`, with the agreed minutes.
import { readFileSync } from "node:fs";
import { launchChromium } from "./noticeboard-fake-data.mjs";
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const script = readFileSync("idle-logout.js", "utf8");
const MIN = 15, LIMIT = MIN * 60000;

// ---- static: the pages ----
const PAGES = { "function-expenses/index.html": ["accounts", 30, "app.js"], "function-expenses/members.html": ["accounts", 30, "scroll-calm.js"], "function-expenses/missing-phones.html": ["accounts", 30, "missing-phones.js"], "functions-dashboard/index.html": ["dashboard", 15, "app.js"] };
for (const [page, [site, minutes]] of Object.entries(PAGES)) {
  const html = readFileSync(page, "utf8"), tags = [...html.matchAll(/<script [^>]*>/g)].map((m) => m[0]);
  const idle = tags.find((t) => t.includes("idle-logout.js"));
  ok(!!idle && idle.includes(`data-site="${site}"`) && idle.includes(`data-minutes="${minutes}"`) && idle.includes("defer"), `${page}: loads idle-logout.js (deferred) for the ${site} login, ${minutes} minutes`);
  const own = tags.findIndex((t) => /src="(app|members|missing-phones)\.js/.test(t)), at = tags.findIndex((t) => t.includes("idle-logout.js"));
  ok(own >= 0 && at > own, `${page}: idle-logout.js comes after the page's own script that creates \`client\``);
}
ok(new Set(Object.values(PAGES).map((v) => v[0])).size === 2, "two separate logins: accounts (3 pages) and dashboard");

// ---- browser ----
const stub = () => `<!doctype html><meta charset=utf-8><p id=gate-status class="status error"></p>
<script>
  sessionStorage.__log = sessionStorage.__log || "[]";
  const note = (x) => sessionStorage.__log = JSON.stringify([...JSON.parse(sessionStorage.__log), x]);
  const client = { auth: { getSession: async () => ({ data: { session: sessionStorage.__in === "1" ? { user: {} } : null } }), signOut: async (o) => { note("signOut " + JSON.stringify(o)); sessionStorage.__in = "0"; } } };
  function forgetAccountsTab() { note("forgetTab"); }
</script><script src="/idle-logout.js" data-site="accounts" data-minutes="${MIN}"></script>`;
const browser = await launchChromium();
async function open(signedIn, stamp) {
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.route("http://idle.test/**", (r) => r.fulfill(r.request().url().endsWith("idle-logout.js") ? { contentType: "application/javascript", body: script } : { contentType: "text/html", body: stub() }));
  await page.goto("http://idle.test/x.html");
  await page.evaluate(([s, t]) => { sessionStorage.__in = s ? "1" : "0"; sessionStorage.__log = "[]"; if (t === null) localStorage.removeItem("veeramathi-last-active-accounts"); else localStorage.setItem("veeramathi-last-active-accounts", String(Date.now() - t)); }, [signedIn, stamp]);
  return { ctx, page };
}
const log = (page) => page.evaluate(() => JSON.parse(sessionStorage.__log));
const stampAge = (page) => page.evaluate(() => Date.now() - Number(localStorage.getItem("veeramathi-last-active-accounts")));
const wake = (page) => page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
const settle = (page) => page.waitForTimeout(500);

{ // 1. in use: fresh stamp, wake-up check does nothing
  const { ctx, page } = await open(true, 60000); await wake(page); await settle(page);
  ok((await log(page)).length === 0, "signed in and used a minute ago: stays signed in");
  await ctx.close();
}
{ // 2. idle too long, signed in: signs out this browser only, reloads, says why
  const { ctx, page } = await open(true, LIMIT + 60000); const nav = page.waitForNavigation({ timeout: 4000 }).catch(() => null);
  await wake(page); await nav; await page.waitForTimeout(1200);
  ok(await page.evaluate(() => sessionStorage.__in) === "0", "idle for 16 minutes while signed in: signed out");
  const note = await page.locator("#gate-status").textContent();
  ok(/no activity for 15 minutes/.test(note), `after the reload the login card says why ("${note}")`);
  await ctx.close();
}
{ // 3. the call itself: local scope, tab forgotten (recorded outside the page, because the page reloads)
  const { ctx, page } = await open(true, LIMIT + 60000);
  const calls = [];
  await page.exposeFunction("__rec", (x) => calls.push(x));
  await page.evaluate(() => { const orig = client.auth.signOut; client.auth.signOut = async (o) => { window.__rec("signOut " + JSON.stringify(o)); return orig(o); }; window.forgetAccountsTab = () => window.__rec("forgetTab"); });
  await wake(page); await page.waitForTimeout(1500);
  ok(calls.includes('signOut {"scope":"local"}'), `sign-out is local only (only this browser; the shared login stays valid elsewhere): ${calls.join(", ")}`);
  ok(calls.includes("forgetTab"), "the Accounts page's remembered tab is forgotten (the next login starts on the Overview)");
  await ctx.close();
}
{ // 4. idle but NOT signed in (the login card): nothing happens, no reload loop, clock restarts
  const { ctx, page } = await open(false, LIMIT * 4); let reloads = 0; page.on("framenavigated", () => reloads++);
  await wake(page); await settle(page);
  ok(reloads === 0 && (await log(page)).length === 0, "not signed in: no sign-out, no reload");
  ok(await stampAge(page) < 3000, "not signed in: the clock simply restarts");
  await ctx.close();
}
{ // 5. activity keeps it alive; the stamp moves forward
  const { ctx, page } = await open(true, LIMIT - 60000);
  await page.mouse.move(10, 10); await page.mouse.move(40, 40); await page.keyboard.press("a"); await settle(page);
  ok(await stampAge(page) < 3000, "a touch 14 minutes into the quiet time restarts the clock");
  await wake(page); await settle(page);
  ok(await page.evaluate(() => sessionStorage.__in) === "1", "...and the session stays");
  await ctx.close();
}
{ // 6. a sleeping phone: the tap that wakes it must NOT count as activity
  const { ctx, page } = await open(true, LIMIT + 3600000);
  await page.mouse.click(20, 20); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => sessionStorage.__in) === "0", "the first tap after a long sleep signs out instead of reviving the session");
  await ctx.close();
}
{ // 7. another tab of the same login is in use: this one stays signed in
  const { ctx, page } = await open(true, LIMIT + 60000);
  await page.evaluate(() => localStorage.setItem("veeramathi-last-active-accounts", String(Date.now())));   // what the other tab does on every touch
  await wake(page); await settle(page);
  ok(await page.evaluate(() => sessionStorage.__in) === "1", "a second tab in use keeps the first one signed in (shared clock)");
  await ctx.close();
}
{ // 8. the other login (dashboard) has its own clock
  const { ctx, page } = await open(true, LIMIT + 60000);
  ok(await page.evaluate(() => localStorage.getItem("veeramathi-last-active-dashboard")) === null, "the dashboard clock is a different key (untouched by the accounts page)");
  await ctx.close();
}
{ // 9. no data attributes: the script stays out of the way
  const ctx = await browser.newContext(); const page = await ctx.newPage(); const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://idle.test/**", (r) => r.fulfill(r.request().url().endsWith("idle-logout.js") ? { contentType: "application/javascript", body: script } : { contentType: "text/html", body: "<!doctype html><script src=/idle-logout.js></script>" }));
  await page.goto("http://idle.test/y.html"); await page.waitForTimeout(300);
  ok(errors.length === 0 && await page.evaluate(() => localStorage.length) === 0, "without data-site / data-minutes it does nothing and raises no error");
  await ctx.close();
}
await browser.close();
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
