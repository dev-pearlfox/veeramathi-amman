// The T column of the Members page (27 Dec, owner request): while editing, every தலைக்கட்டு member has a dropdown of the tables (T1, T2 ...); picking another
// moves the member to the END of that table (next S.No.), the old table is renumbered to close the gap, the Roll No. never changes, and Cancel (x) puts everybody
// back. Runs the REAL members.html / members.js / member-table-move.js on made-up people against an in-memory database that refuses a repeated (table, S.No.)
// exactly like the real one (tests/members-fake-db.mjs), so a renumbering in the wrong order fails here.
// Needs the local server on port 8099 (python3 -m http.server 8099 from the project root) and this Mac's Chromium, like the other tests.
import { chromium } from "playwright-core";
import { FAKE_SUPABASE_JS, fakePeople } from "./members-fake-db.mjs";
const browser = await chromium.launch({ headless: true, executablePath: process.env.HOME + "/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-x64/chrome-headless-shell" });
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1900, height: 900 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr|\/vendor\//, (r) => r.abort());
  await page.addInitScript(FAKE_SUPABASE_JS);
  await page.addInitScript((people) => { window.__db.people = people; }, fakePeople());
  page.on("dialog", (d) => d.accept());   // "Undo your changes ...?"
  await page.goto("http://localhost:8099/function-expenses/members.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#members-body tr[data-person]");
  await page.waitForTimeout(300);
  return page;
}
const db = (page) => page.evaluate(() => Object.fromEntries(window.__db.people.map((p) => [p.id, `${p.family_group ?? "-"}#${p.member_no}`])));
const snapshot = (page) => page.evaluate(() => JSON.stringify(window.__db.people.map((p) => [p.id, p.family_group, p.member_no, p.roll_number])));
const status = (page) => page.evaluate(() => document.querySelector("#members-status").textContent);
const unlock = async (page) => { await page.click("#master-lock-btn"); await page.waitForTimeout(250); };
const pickTable = async (page, id, n) => { await page.evaluate(() => { document.querySelector("#members-status").textContent = ""; }); await page.selectOption(`tr[data-person="${id}"] .t-select`, String(n)); await page.waitForFunction(() => /^(Moved|Could not|Somebody)/.test(document.querySelector("#members-status").textContent)); await page.waitForTimeout(150); };
const tableOf = (page, id) => page.evaluate((i) => document.querySelector(`#members-body tr[data-person="${i}"]`)?.dataset.family, id);
const sameNumbers = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- 1. Locked: no T column anywhere ----------
let page = await openPage();
const lockedT = await page.evaluate(() => [...document.querySelectorAll(".col-t")].every((el) => getComputedStyle(el).display === "none"));
ok(lockedT, "locked: the T header, filter cell, every row's T cell and the add row's are all hidden (the page looks as before)");
const initial = await snapshot(page);

// ---------- 2. Editing: the column and the dropdowns ----------
await unlock(page);
const edit = await page.evaluate(() => ({
  header: [...document.querySelectorAll(".members-thead-wrap thead tr:first-child th")].filter((t) => getComputedStyle(t).display !== "none").map((t) => t.textContent.trim()).slice(0, 4),
  selects: document.querySelectorAll("#members-body .t-select").length,
  options: [...document.querySelector('tr[data-person="p1002"] .t-select').options].map((o) => o.textContent),
  chosen: [...document.querySelectorAll("#members-body tr[data-person]")].filter((r) => r.querySelector(".t-select")).every((r) => r.querySelector(".t-select").value === r.dataset.family),
  donorSelects: document.querySelectorAll('#members-body tr[data-person^="d"] .t-select').length,
  stripSpan: document.querySelector(".family-strip td").colSpan,
}));
ok(edit.header.join("|") === "S.No|Roll No.|T|Created", `editing: the T title sits after Roll No. (${edit.header.join(" | ")})`);
ok(edit.selects === 9 && edit.options.join(",") === "T1,T2,T3", `editing: every member has a dropdown listing the tables that exist (${edit.selects} dropdowns, options ${edit.options})`);
ok(edit.chosen, "editing: each dropdown shows the member's own table");
ok(edit.donorSelects === 0, "Donors (no table) have no dropdown");
ok(edit.stripSpan === 11, "editing: the orange table bars span all 11 columns");

// ---------- 3. A move: end of the new table, the old table renumbered, Roll No. unchanged ----------
await pickTable(page, "p1002", 2);   // T1 #2 -> T2
const afterMove = await db(page);
ok(afterMove.p1002 === "2#4", `the member goes to the END of table 2 with the next S.No. (${afterMove.p1002})`);
ok(afterMove.p1001 === "1#1" && afterMove.p1003 === "1#2" && afterMove.p1004 === "1#3", `table 1 is renumbered with no gap (${afterMove.p1001}, ${afterMove.p1003}, ${afterMove.p1004})`);
ok(afterMove.p1005 === "2#1" && afterMove.p1007 === "2#3", "table 2's own members are untouched");
ok(JSON.parse(await snapshot(page)).find((r) => r[0] === "p1002")[3] === "1002", "the Roll No. never changes");
ok((await tableOf(page, "p1002")) === "2", "on screen the member's row is now in table 2");
ok(/^Moved to T2: S\.No\. 4\./.test(await status(page)), `the status says what happened: "${await status(page)}"`);
const onScreen = await page.evaluate(() => [...document.querySelectorAll('#members-body tr[data-family="2"][data-person]')].map((r) => r.children[0].textContent + ":" + r.dataset.person));
ok(onScreen.join(",") === "1:p1005,2:p1006,3:p1007,4:p1002", `table 2 on screen is 1,2,3 then the new member as 4 (${onScreen})`);
const blinked = await page.waitForSelector('tr[data-person="p1002"].table-blink', { timeout: 4000 }).then(() => true, () => false);
ok(blinked, "the moved row is scrolled into view and blinks once (the same blink as the T1/T2 jump buttons)");

// ---------- 4. Cancel (x) moves back, S.No. included ----------
await page.click("#master-cancel-btn"); await page.waitForTimeout(600);
ok((await snapshot(page)) === initial, "Cancel (x): the member is back in table 1 at S.No. 2 and every number is as before the edit");
ok(await page.evaluate(() => document.body.classList.contains("master-locked")), "Cancel (x) locks the page again");

// ---------- 5. Several moves, then Cancel: undone newest first ----------
await unlock(page);
await pickTable(page, "p1001", 3);   // T1 #1 -> T3
await pickTable(page, "p1006", 1);   // T2 #2 -> T1
await pickTable(page, "p1001", 2);   // the same member again, T3 -> T2
const afterThree = await db(page);
ok(afterThree.p1001 === "2#3" && afterThree.p1006 === "1#4", `three moves in a row end where expected (${afterThree.p1001}, ${afterThree.p1006})`);
await page.click("#master-cancel-btn"); await page.waitForTimeout(900);
ok((await snapshot(page)) === initial, "Cancel (x) after three moves restores every member's table and S.No.");

// ---------- 6. Save & Lock keeps the move; the last member of a table can leave (the table disappears) ----------
await unlock(page);
await pickTable(page, "p1008", 1); await pickTable(page, "p1009", 1);   // table 3 had 2 members
const tablesLeft = await page.evaluate(() => [...document.querySelector("#members-body .t-select").options].map((o) => o.textContent).join(","));
ok(tablesLeft === "T1,T2", `an emptied table is no longer offered (${tablesLeft})`);
await page.click("#master-lock-btn"); await page.waitForTimeout(500);   // Save & Lock
const kept = await db(page);
ok(kept.p1008 === "1#5" && kept.p1009 === "1#6", `Save & Lock keeps the moves (${kept.p1008}, ${kept.p1009})`);
await unlock(page);
await page.click("#master-cancel-btn"); await page.waitForTimeout(400);
ok((await db(page)).p1008 === "1#5", "a new edit session starts with nothing to undo: Cancel (x) does not undo the saved moves");
await page.close();

// ---------- 7. The connection dies half-way: no repeated S.No., the page shows the database ----------
page = await openPage(); await unlock(page);
await page.evaluate(() => window.__db.failNext(1, 1));   // the 1st save (the member moves) works, the 2nd (closing the gap) fails
await pickTable(page, "p1001", 2);
const half = await db(page);
ok(half.p1001 === "2#4" && new Set(Object.values(half)).size === Object.values(half).length, `half-way failure: the member moved and no two members share a (table, S.No.) (${half.p1001})`);
ok(/Could not move/.test(await status(page)) && (await tableOf(page, "p1001")) === "2", `the error is shown and the page shows what the database holds: "${(await status(page)).slice(0, 60)}..."`);
await page.close();

// ---------- 8. Somebody else added a member to the target table meanwhile: nothing is overwritten ----------
page = await openPage(); await unlock(page);
await page.evaluate(() => window.__db.people.push({ id: "other-admin", member_group: "thalaikattu", family_group: 2, member_no: 4, roll_number: "1099", name: "x", name_en: "Other admin's member", place: "", postal_address: null, mobile: null, mobile2: null, dob: null, avoid: false, created_at: "2026-12-26T09:00:00+05:30" }));
const before8 = await snapshot(page);
await pickTable(page, "p1002", 2);
ok(/Somebody else changed these tables/.test(await status(page)), `a clash is explained in plain words: "${(await status(page)).slice(0, 55)}..."`);
ok(sameNumbers(JSON.parse(await snapshot(page)).filter((r) => r[0] !== "other-admin"), JSON.parse(before8).filter((r) => r[0] !== "other-admin")), "a clash changes nobody's numbers");
await page.close();

// ---------- 9. Printing never includes T ----------
page = await openPage(); await unlock(page);
const printed = await page.evaluate(() => ({ head: printRows(".members-thead-wrap thead tr:first-child")[0], row: printRow(document.querySelector("#members-body tr[data-person]")) }));
ok(printed.head.length === 10 && !printed.head.includes("T") && printed.row.length === 10, `print: ${printed.head.length} columns, no T (${printed.head.slice(0, 3).join(" | ")})`);
await page.close();

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
