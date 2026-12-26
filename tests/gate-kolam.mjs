// The kolam watermarks behind the ACCOUNTS, the ADMIN and the NOTICEBOARD login cards (owner, 27 Dec; gate-kolam-base.css shared, plus each site's
// gate-kolam.css and kolam-watermark.webp: three different kolams). Checks, on each real page:
// the kolam is drawn, faint, behind the card and not clickable; the card, the password box and the button are on top and usable; nothing slides sideways on
// a phone / tablet / computer; and the Members page does NOT load it. Needs the local server on port 8099.
import { launchChromium } from "./noticeboard-fake-data.mjs";
import fs from "fs";
const browser = await launchChromium();
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

// [site, folder, the page's login box, its card, its password / phone input, its button]: the Noticeboard names things its own way
const SITES = [["Accounts", "function-expenses", "gate", ".card", "gate-password", "#gate-form button"], ["Admin", "functions-dashboard", "gate", ".card", "gate-password", "#gate-form button"],
  ["Noticeboard", "noticeboard", "nb-gate", ".nb-gate-card", "nb-phone", "#nb-enter"]];
for (const [site, dir, gateId, cardSel, pwId, btnSel] of SITES) for (const [size, w, h] of [["phone", 390, 844], ["tablet", 820, 1100], ["computer", 1280, 800]]) {
  const name = `${site} ${size}`;
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.route("**/*supabase*/**", (r) => r.abort());
  await page.goto(`http://localhost:8099/${dir}/index.html`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById("gate")?.classList.remove("gate-pending"));
  await page.waitForTimeout(3000);   // the card slides in; the Admin page is slower than the Accounts one
  const m = await page.evaluate(({ gateId, cardSel, pwId, btnSel }) => {
    const gate = document.getElementById(gateId), before = getComputedStyle(gate, "::before");
    const at = (el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); };
    const pw = document.getElementById(pwId), btn = document.querySelector(btnSel), card = gate.querySelector(cardSel);
    return {
      drawn: before.content !== "none" && /kolam-watermark\.webp/.test(before.maskImage || before.webkitMaskImage || ""),
      faint: Number(before.opacity) > 0.05 && Number(before.opacity) <= 0.2,
      untouchable: before.pointerEvents === "none",
      cardOnTop: getComputedStyle(card).position === "relative",   // positioned and later than the kolam, so it paints above it
      passwordUsable: pw.contains(at(pw)), buttonUsable: btn.contains(at(btn)),   // contains: the click may land on the button's own icon
      sideways: document.documentElement.scrollWidth > innerWidth,
      gateBox: [gate.getBoundingClientRect().width, gate.getBoundingClientRect().height],
    };
  }, { gateId, cardSel, pwId, btnSel });
  ok(m.drawn, `${name}: the kolam is drawn behind the login (mask: kolam-watermark.webp)`);
  ok(m.faint && m.untouchable, `${name}: it is faint (opacity 5 to 20 percent) and cannot be clicked`);
  ok(m.cardOnTop && m.passwordUsable && m.buttonUsable, `${name}: the card, password box and Login button are on top of it and reachable`);
  ok(!m.sideways && m.gateBox[0] === w, `${name}: nothing slides sideways, the login fills the screen (${m.gateBox[0]} x ${Math.round(m.gateBox[1])})`);
  await page.close();
}

for (const [site, dir] of SITES) {
  const img = fs.statSync(`${dir}/kolam-watermark.webp`).size;
  ok(img > 5000 && img < 120000, `${site}: the kolam image is a small file (${Math.round(img / 1024)} KB)`);
  const html = fs.readFileSync(`${dir}/index.html`, "utf8");
  ok(/gate-kolam-base\.css\?v=/.test(html) && /href="gate-kolam\.css\?v=/.test(html), `${dir}/index.html loads the shared shape and its own kolam, with version tags`);
}
const imgs = SITES.map(([, dir]) => fs.readFileSync(`${dir}/kolam-watermark.webp`).toString("base64"));
ok(new Set(imgs).size === SITES.length, "the three login pages have three different kolams");
ok(!fs.readFileSync("function-expenses/members.html", "utf8").includes("gate-kolam"), "function-expenses/members.html does not load a kolam (the three logins only)");

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
