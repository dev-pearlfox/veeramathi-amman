// "Receipt settings" box test (static page: the real receipt-settings.js + the real CSS, a fake database and a fake folder picker).
// Checks: two separate sections (numbers / pictures folder); Save and "Turn off numbering" belong to the numbers section only; errors show in their own
// section; the folder row disappears when the browser cannot pick a folder; nothing is cut off on a phone or a desktop screen.
// Needs: python3 -m http.server 8099 (from the project folder).
import { chromium } from "playwright-core";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
const errs = [];
let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const css = ["style.css", "receipt.css", "receipt-phone.css", "receipt-compact.css", "receipt-wide.css", "receipt-settings.css"].map((f) => `<link rel=stylesheet href="${f}">`).join("");

async function openBox(size) {
  const page = await browser.newPage({ viewport: size });
  page.on("pageerror", (e) => errs.push(e.message));
  await page.route("**/function-expenses/settings-box.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset=utf-8>${css}
<div id=title></div>
<script>
  var folderName = null, folderOk = true, pickError = null;
  var client = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ error: { code: "42P01" } }) }) }) }), rpc: async () => ({ error: { code: "42883" } }) };
  var receiptFolderSupported = () => folderOk;
  var getReceiptFolder = async () => (folderName ? { name: folderName } : null);
  var chooseReceiptFolder = async () => { if (pickError) throw pickError; folderName = "Receipts"; };
  var setStatus = () => {};
</script>
<script src="receipt-settings.js" defer></script>
<script>addEventListener("load", () => { document.getElementById("title").innerHTML = settingsPillHtml(); });</script>` }));
  await page.goto("http://localhost:8099/function-expenses/settings-box.html", { waitUntil: "load" });
  await page.click(".settings-pill");
  await page.waitForSelector(".rs-card");
  return page;
}

const layout = (page) => page.evaluate(() => {
  const box = (s) => document.querySelector(s)?.getBoundingClientRect();
  const sec = [...document.querySelectorAll(".rs-section")];
  const card = box(".rs-card");
  const inside = (el, s) => !!el.querySelector(s);
  return {
    sections: sec.length,
    headings: sec.map((s) => s.querySelector("h4").textContent),
    saveIn: sec.findIndex((s) => inside(s, "#rs-save")), offIn: sec.findIndex((s) => inside(s, "#rs-off")),
    startIn: sec.findIndex((s) => inside(s, "#rs-start")), folderIn: sec.findIndex((s) => inside(s, "#rs-folder")),
    closeInSection: sec.some((s) => inside(s, "#rs-close")),
    offText: document.querySelector("#rs-off").textContent,
    card: { top: card.top, bottom: card.bottom, left: card.left, right: card.right, vw: innerWidth, vh: innerHeight, scrollable: document.querySelector(".rs-card").scrollHeight > document.querySelector(".rs-card").clientHeight + 1 },
    sideBySide: sec.length === 2 && sec[0].getBoundingClientRect().bottom <= sec[1].getBoundingClientRect().top + 1,
    overflowX: document.querySelector(".rs-card").scrollWidth > document.querySelector(".rs-card").clientWidth + 1,
  };
});

for (const [name, size] of [["desktop", { width: 1000, height: 900 }], ["phone", { width: 390, height: 720 }]]) {
  const page = await openBox(size);
  const l = await layout(page);
  ok(l.sections === 2 && l.headings[0] === "Receipt numbers" && l.headings[1] === "Receipt pictures folder", `${name}: two sections (${l.headings.join(" | ")})`);
  ok(l.startIn === 0 && l.saveIn === 0 && l.offIn === 0, `${name}: number box, Save and Turn off are all in the numbers section`);
  ok(l.folderIn === 1 && !l.closeInSection, `${name}: Choose folder is in the folder section; Close is outside both`);
  ok(l.offText === "Turn off numbering", `${name}: the button says what it turns off`);
  ok(l.sideBySide, `${name}: the sections are stacked, not overlapping`);
  ok(l.card.left >= 0 && l.card.right <= l.card.vw && l.card.top >= 0 && l.card.bottom <= l.card.vh && !l.overflowX, `${name}: the box fits the screen (no sideways overflow)`);
  await page.screenshot({ path: `/tmp/receipt-settings-${name}.png` });
  await page.close();
}

{
  const page = await openBox({ width: 1000, height: 900 });
  // errors show in their own section
  await page.fill("#rs-start", "abc"); await page.click("#rs-save");
  ok(/Please type a number/.test(await page.textContent("#rs-status")) && (await page.textContent("#rs-folder-status")) === "", "a bad number: the message is in the numbers section only");
  // save a number: stored and the box closes
  await page.fill("#rs-start", "101"); await page.click("#rs-save");
  ok((await page.evaluate(() => localStorage.getItem("veeramathi.nextReceiptNo"))) === "101", "Save stores the number");
  ok(await page.$eval(".receipt-box", (e) => e.classList.contains("hidden")), "Save closes the box");
  const pill = () => page.$eval(".settings-pill", (e) => e.textContent.trim());
  ok((await pill()) === "Next 101", `the pill says "Next 101" while numbering is on (got "${await pill()}")`);
  // reopen: the number is shown, then Turn off numbering only stops numbering
  await page.click(".settings-pill");
  ok((await page.inputValue("#rs-start")) === "101", "reopened: the number is shown again");
  await page.click("#rs-off");
  ok((await page.evaluate(() => localStorage.getItem("veeramathi.nextReceiptNo"))) === null, "Turn off numbering clears this device's number");
  ok((await pill()) === "Off", `numbering off: the pill is just the gear and "Off" (got "${await pill()}")`);
  ok(await page.$eval(".settings-pill svg", (e) => !!e), "numbering off: the gear is still there");
  // the shared counter on a device that turned itself off says the same; before the counter is known the old "Next -" stays (no false "Off")
  const labels = await page.evaluate(() => {
    const was = counterMode; const out = {};
    counterMode = "shared"; localStorage.setItem("veeramathi.receiptAutoOff", "1"); out.sharedOff = nextReceiptLabel();
    localStorage.removeItem("veeramathi.receiptAutoOff"); counterMode = "unknown"; out.unknown = nextReceiptLabel();
    counterMode = "shared"; sharedNext = 107; out.sharedOn = nextReceiptLabel();
    counterMode = was; sharedNext = 0; return out;
  });
  ok(labels.sharedOff === "Off" && labels.unknown === "Next -" && labels.sharedOn === "Next 107", `shared counter labels: ${JSON.stringify(labels)}`);
  // folder: choose works at once and does not touch the number
  await page.click(".settings-pill");
  ok(/normal Downloads/.test(await page.textContent("#rs-folder-label")) && (await page.textContent("#rs-folder")) === "Choose folder", "folder section: nothing chosen yet");
  await page.click("#rs-folder");
  ok(/"Receipts" folder/.test(await page.textContent("#rs-folder-label")) && (await page.textContent("#rs-folder")) === "Change folder", "Choose folder: shows the chosen folder and 'Change folder'");
  ok(!(await page.$eval(".receipt-box", (e) => e.classList.contains("hidden"))), "choosing a folder does not close the box");
  // folder error goes to the folder section
  await page.evaluate(() => { pickError = new Error("blocked"); });
  await page.click("#rs-folder");
  ok(/Could not choose that folder/.test(await page.textContent("#rs-folder-status")) && (await page.textContent("#rs-status")).indexOf("Could not choose") < 0, "a folder error shows in the folder section only");
  // Escape and Close both close
  await page.keyboard.press("Escape");
  ok(await page.$eval(".receipt-box", (e) => e.classList.contains("hidden")), "Escape closes the box");
  await page.click(".settings-pill"); await page.click("#rs-close");
  ok(await page.$eval(".receipt-box", (e) => e.classList.contains("hidden")), "Close closes the box");
  // a browser that cannot pick a folder: the button row is gone, the sentence stays
  await page.evaluate(() => { folderOk = false; });
  await page.click(".settings-pill");
  ok(await page.$eval("#rs-folder", (e) => e.parentElement.hidden) && /normal Downloads folder/.test(await page.textContent("#rs-folder-label")), "no folder support: no button row, only the sentence");
  await page.close();
}

ok(errs.length === 0, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
