// 27 Dec, owner request: while the Members page is LOCKED (not editing) the green add rows are not shown at all: not the real one, not the empty
// look-alikes at the end of each table, not the orange "New table N" bar, on the தலைக்கட்டு list and on Donors. Edit brings them back; Save & Lock or
// Cancel (x) hides them again. Made-up people, in-memory database (tests/members-fake-db.mjs). Needs the local server on port 8099.
import { chromium } from "playwright-core";
import { FAKE_SUPABASE_JS, fakePeople } from "./members-fake-db.mjs";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const page = await browser.newPage({ viewport: { width: 1900, height: 900 } });
await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
await page.addInitScript(FAKE_SUPABASE_JS);
await page.addInitScript((people) => { window.__db.people = people; }, fakePeople());
page.on("dialog", (d) => d.accept());
await page.goto("http://localhost:8099/function-expenses/members.html", { waitUntil: "domcontentloaded" });
await page.waitForSelector("#members-body tr[data-person]");
await page.waitForTimeout(300);

// How many add rows of each kind are in the page, and how many can be SEEN (display is not none).
const addRows = () => page.evaluate(() => {
  const seen = (sel) => [...document.querySelectorAll(sel)].filter((el) => getComputedStyle(el).display !== "none").length;
  return { real: seen("#new-member-row"), ghosts: seen("#members-body .new-member-ghost"), newTable: seen("#members-body .new-table-strip"), inPage: document.querySelectorAll("#members-body .new-member-ghost").length };
});

let r = await addRows();
ok(r.real === 0 && r.ghosts === 0 && r.newTable === 0, `locked, தலைக்கட்டு: no add row of any kind is visible (real ${r.real}, empty look-alikes ${r.ghosts}, New table bar ${r.newTable})`);
ok(r.inPage > 0, `(they are still in the page, just not drawn: ${r.inPage} look-alikes, so Edit shows them with no redraw)`);
const shown = await page.evaluate(() => {
  const rows = [...document.querySelectorAll("#members-body tr")].filter((tr) => getComputedStyle(tr).display !== "none");
  return { members: rows.filter((tr) => tr.dataset.person).length, bars: rows.filter((tr) => tr.classList.contains("family-strip")).length, other: rows.filter((tr) => !tr.dataset.person && !tr.classList.contains("family-strip")).length };
});
ok(shown.members === 9 && shown.bars === 2 && shown.other === 0, `locked: the table shows only the 9 members and the orange bars of tables 2 and 3 (table 1's bar is the caption) (${shown.members} members, ${shown.bars} bars, ${shown.other} others)`);

await page.click("#master-lock-btn"); await page.waitForTimeout(250);
r = await addRows();
ok(r.real === 1 && r.ghosts === 3 && r.newTable === 1, `editing: they are back: the real row (${r.real}), an empty row at the end of each of the other tables (${r.ghosts}), and the New table bar (${r.newTable})`);

await page.click("#master-cancel-btn"); await page.waitForTimeout(400);
r = await addRows();
ok(r.real === 0 && r.ghosts === 0 && r.newTable === 0, "Cancel (x): hidden again");
await page.click("#master-lock-btn"); await page.waitForTimeout(250);
await page.click("#master-lock-btn"); await page.waitForTimeout(400);   // Save & Lock
r = await addRows();
ok(r.real === 0 && r.ghosts === 0 && r.newTable === 0, "Save & Lock: hidden again");

// Donors: the real row lives in the table footer
await page.click('.pill[data-group="others"]'); await page.waitForTimeout(300);
const donorsLocked = await page.evaluate(() => getComputedStyle(document.getElementById("new-member-row")).display);
ok(donorsLocked === "none", `locked, Donors: the add row in the table footer is not shown (display: ${donorsLocked})`);
await page.click("#master-lock-btn"); await page.waitForTimeout(250);
const donorsEditing = await page.evaluate(() => getComputedStyle(document.getElementById("new-member-row")).display);
ok(donorsEditing !== "none", `editing, Donors: it is back (display: ${donorsEditing})`);

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
