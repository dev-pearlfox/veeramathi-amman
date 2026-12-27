// The Noticeboard gate when the database says {ok:false, locked:true} (too many wrong tries, noticeboard/noticeboard-setup.sql):
// the visitor sees the "too many tries" words in the chosen language, the board stays closed, and a number remembered on the device is NOT
// forgotten (the number was not judged wrong). A plain "not on the list" answer still forgets it. Needs the local server on port 8099.
import { launchChromium } from "./noticeboard-fake-data.mjs";
const browser = await launchChromium();
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

async function gate(answer, { remembered, typed, lang }) {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
  await page.addInitScript(({ answer, remembered, lang }) => {
    window.supabase = { createClient: () => ({ rpc: async () => ({ data: answer, error: null }) }) };
    if (remembered) localStorage.setItem("nb-phone", remembered);
    if (lang) localStorage.setItem("nb-lang", lang);
  }, { answer, remembered, lang });
  await page.goto("http://localhost:8099/noticeboard/index.html", { waitUntil: "domcontentloaded" });
  if (typed) { await page.fill("#nb-phone", typed); await page.click("#nb-enter"); }
  await page.waitForFunction(() => document.getElementById("nb-gate-msg").textContent.trim() !== "" && !document.getElementById("nb-gate").hidden, null, { timeout: 5000 });
  const r = await page.evaluate(() => ({ msg: document.getElementById("nb-gate-msg").textContent, gateShown: !document.getElementById("nb-gate").hidden, boardHidden: document.getElementById("nb-board").hidden, kept: localStorage.getItem("nb-phone"), enabled: !document.getElementById("nb-enter").disabled }));
  await page.close(); return r;
}

let r = await gate({ ok: false, locked: true }, { typed: "9000000001", lang: "en" });
ok(/too many/i.test(r.msg) && r.gateShown && r.boardHidden && r.enabled, "typed number, locked answer: English 'too many' message, gate open, board closed, button usable again");
r = await gate({ ok: false, locked: true }, { typed: "9000000001", lang: "ta" });
ok(r.msg.includes("பல முறை") && r.boardHidden, "the same message in Tamil");
r = await gate({ ok: false, locked: true }, { remembered: "9000000001", lang: "en" });
ok(/too many/i.test(r.msg) && r.boardHidden && r.kept === "9000000001", "a remembered number meets the lock: message shown, number KEPT");
r = await gate({ ok: false }, { remembered: "9000000001", lang: "en" });
ok(/not on our list/i.test(r.msg) && r.kept === null, "a plain 'not on the list' answer still forgets the remembered number");

// the timer: the database also says how many seconds are left (wait_seconds)
{
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
  await page.addInitScript(() => { window.supabase = { createClient: () => ({ rpc: async () => ({ data: { ok: false, locked: true, wait_seconds: 65 }, error: null }) }) }; localStorage.setItem("nb-lang", "en"); });
  await page.goto("http://localhost:8099/noticeboard/index.html", { waitUntil: "domcontentloaded" });
  await page.fill("#nb-phone", "9000000001"); await page.click("#nb-enter");
  await page.waitForFunction(() => !document.getElementById("nb-gate-timer").hidden, null, { timeout: 5000 });
  const state = () => page.evaluate(() => ({ timer: document.getElementById("nb-gate-timer").textContent, off: document.getElementById("nb-enter").disabled, msg: document.getElementById("nb-gate-msg").textContent, hiddenFromReaders: document.getElementById("nb-gate-timer").getAttribute("aria-hidden") }));
  let s = await state();
  ok(/You can try again in 1:0[45]/.test(s.timer) && s.off && /too many/i.test(s.msg) && s.hiddenFromReaders === "true", "locked with wait_seconds 65: the card shows a countdown (1:05 or 1:04), the button is off, the 'too many' words stay");
  await page.waitForTimeout(2200);
  const later = await state();
  ok(later.timer !== s.timer && /1:0[0-3]/.test(later.timer), "the countdown moves down by itself (" + later.timer + ")");
  await page.click("[data-lang=ta]");
  ok(/மீண்டும் முயலலாம்: 1:0\d/.test((await state()).timer), "changing the language while it counts: the timer words follow");
  await page.evaluate(() => { lockEndsAt = Date.now() + 1200; });   // jump to the end: the real 65 s would make the test slow
  await page.waitForFunction(() => document.getElementById("nb-gate-timer").hidden, null, { timeout: 5000 });
  s = await state();
  ok(!s.off && s.msg === "", "when the time is up: the timer and the message go, the button works again");
  await page.close();
}
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
