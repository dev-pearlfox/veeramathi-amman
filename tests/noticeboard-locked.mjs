// The Noticeboard gate when the database says {ok:false, locked:true} (too many wrong tries, noticeboard/noticeboard-setup.sql):
// the visitor sees the "too many tries" words in the chosen language, the board stays closed, and a number remembered on the device is NOT
// forgotten (the number was not judged wrong). A plain "not on the list" answer still forgets it. Needs the local server on port 8099.
import { launchChromium } from "./noticeboard-fake-data.mjs";
const browser = await launchChromium();
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

async function gate(answer, { remembered, typed, lang }) {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr/, (r) => r.abort());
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
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
