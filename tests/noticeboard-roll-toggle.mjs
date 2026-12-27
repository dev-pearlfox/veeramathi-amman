// The Roll No. switch at the top of the public Noticeboard (owner, 27 Dec): the Roll No. column (computer, tablet) / number pill (phone) is OFF when the page
// opens; the button shows and hides it again. The visitor's own "Your details" card follows the switch too (owner, 8 Jan): no number pill while OFF, the name alone. Search by Roll No. still works while it is hidden.
// Runs the REAL noticeboard/index.html with made-up people (tests/noticeboard-fake-data.mjs). Needs the local server on port 8099.
import { noticeboardPage, launchChromium } from "./noticeboard-fake-data.mjs";
const browser = await launchChromium();
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

const state = (page) => page.evaluate(() => {
  const btn = document.getElementById("nb-roll-toggle"), rows = [...document.querySelectorAll("#nb-tbody tr:not(.nb-bar)")];
  const head = [...document.querySelectorAll("#nb-thead th")].length, bar = document.querySelector("#nb-tbody tr.nb-bar td");
  const name = document.querySelector("#nb-tbody td.nb-name"), row = name.parentElement;
  return {
    pressed: btn.getAttribute("aria-checked"), label: document.getElementById("nb-roll-label").textContent, isSwitch: btn.getAttribute("role") === "switch", nextToLang: btn.parentElement === document.querySelector(".nb-bar-end .nb-lang").parentElement && btn.nextElementSibling === document.querySelector(".nb-bar-end .nb-lang"), inBarRow: !!btn.closest(".nb-bar-row"),
    rollCells: document.querySelectorAll("#nb-table .nb-roll").length, rows: rows.length, head,
    barSpan: Number(bar.getAttribute("colspan")), cellsPerRow: row.children.length,
    ownRoll: document.querySelector(".nb-mine-roll")?.textContent ?? "",
    ownName: document.querySelector(".nb-mine-name")?.textContent ?? "",
    nameSticky: getComputedStyle(name).position === "sticky",
    nameFill: name.getBoundingClientRect().width / row.getBoundingClientRect().width,
    sideways: document.documentElement.scrollWidth > innerWidth,
    btnBox: (() => { const r = btn.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.top)]; })(),   // pressing must not move or resize the button
  };
});

for (const [kind, width] of [["computer", 1280], ["tablet", 820], ["phone", 390]]) {
  const page = await noticeboardPage(browser, width, 900);
  const off = await state(page);
  ok(off.inBarRow && off.pressed === "false" && off.label === "Roll No.", `${kind}: a "Roll No." button is in the top bar and is OFF when the page opens`);
  const geo = await page.evaluate(() => { const sw = document.getElementById("nb-roll-toggle").getBoundingClientRect(), lang = document.querySelector(".nb-bar-end .nb-lang").getBoundingClientRect(), track = document.querySelector(".nb-switch-track").getBoundingClientRect(), pad = 3;
    return { gap: Math.round(lang.left - sw.right), langRight: Math.round(document.documentElement.clientWidth - lang.right), sameRow: Math.abs((sw.top + sw.bottom) / 2 - (lang.top + lang.bottom) / 2) < 4, trackW: Math.round(track.width), knobLeft: getComputedStyle(document.querySelector(".nb-switch-track"), "::after").transform, pad, sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  });
  ok(off.isSwitch && off.nextToLang && geo.gap <= 14 && geo.sameRow, `${kind}: the Roll No. switch sits right before the language toggle, same row (gap ${geo.gap}px, a switch role: ${off.isSwitch})`);
  ok(!geo.sideways, `${kind}: the bar does not scroll the page sideways`);
  ok(off.rollCells === 0 && off.rows === 11, `${kind}: OFF: no Roll No. cell anywhere in the list (${off.rows} people are still listed)`);
  ok(off.barSpan === (kind === "phone" ? off.cellsPerRow : off.head), `${kind}: OFF: the family / donor bars span exactly the table (${off.barSpan} columns)`);
  ok(off.ownRoll === "" && off.ownName.length > 3, `${kind}: OFF: the visitor's own card has no Roll No. pill, the name is still there`);
  ok(!off.sideways, `${kind}: OFF: nothing slides the page sideways`);
  if (kind === "phone") ok(off.nameFill > 0.9, `${kind}: OFF: the name has the whole line of its card (${Math.round(off.nameFill * 100)} percent)`);
  else ok(off.nameSticky, `${kind}: OFF: the Name column is the pinned one while the table slides`);

  await page.click("#nb-roll-toggle"); await page.waitForTimeout(700);   // the knob slide is a CSS transition; with the real (own) fonts the board draws slower, so wait for it to end, not a guess
  const on = await state(page);
  const geoOn = await page.evaluate(() => ({ trackW: Math.round(document.querySelector(".nb-switch-track").getBoundingClientRect().width), knob: getComputedStyle(document.querySelector(".nb-switch-track"), "::after").transform }));
  ok(geoOn.trackW === geo.trackW && geoOn.knob !== geo.knobLeft && geoOn.knob.includes("18"), `${kind}: ON: the knob slides right (${geoOn.knob}) and the switch keeps its size (${geoOn.trackW}px), so the bar does not jump`);
  ok(on.pressed === "true" && on.rollCells === on.rows + 1 && on.barSpan === (kind === "phone" ? on.cellsPerRow : on.head), `${kind}: ON: Roll No. shows on every row and in the heading (${on.rollCells} cells), the bars still span the table`);
  ok(/\d/.test(on.ownRoll), `${kind}: ON: the visitor's own card shows their Roll No. again`);
  ok(!on.sideways, `${kind}: ON: nothing slides the page sideways`);
  ok(on.btnBox[0] === off.btnBox[0] && on.btnBox[1] === off.btnBox[1], `${kind}: the button keeps its size and place when switched on (${off.btnBox[0]}px wide, ${off.btnBox[1]}px from the top)`);

  const roll = await page.evaluate(() => document.querySelector("#nb-tbody td.nb-roll").textContent);
  await page.click("#nb-roll-toggle"); await page.waitForTimeout(150);
  const again = await state(page);
  ok(again.pressed === "false" && again.rollCells === 0, `${kind}: pressed again: hidden again`);
  await page.fill("#nb-search", roll); await page.waitForTimeout(200);
  const found = await page.evaluate(() => document.querySelectorAll("#nb-tbody tr:not(.nb-bar):not(:has(> .nb-empty))").length);
  ok(found >= 1, `${kind}: searching a Roll No. still finds the person while the Roll No. is hidden (${found})`);
  await page.fill("#nb-search", "");

  await page.click("#nb-roll-toggle"); await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForSelector("#nb-tbody tr"); await page.waitForTimeout(300);
  const reopened = await state(page);
  ok(reopened.pressed === "false" && reopened.rollCells === 0, `${kind}: after the page is opened again it is OFF again (not remembered)`);
  await page.close();
}

const en = await noticeboardPage(browser, 1280, 800, "en");
ok((await state(en)).label === "Roll No.", "English: the button says Roll No.");
await en.close();

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
