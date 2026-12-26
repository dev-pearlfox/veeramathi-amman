// The public Noticeboard on a phone (owner, 27 Dec): the table's rows are drawn as CARDS (roll number pill, name, one tile per amount PAID) as short as
// possible, so many people fit on one screen and nothing slides sideways. The visitor's own big card at the top is NOT changed. Tablet and computer keep the table. Runs the REAL noticeboard/index.html, board-view.js and board.css on made-up
// people (tests/noticeboard-fake-data.mjs). Needs the local server on port 8099.
import { noticeboardPage, launchChromium } from "./noticeboard-fake-data.mjs";
const browser = await launchChromium();
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

// ---------- Phones: 390px and the smallest, 320px ----------
for (const width of [390, 320]) {
  const page = await noticeboardPage(browser, width, 800);
  await page.click("#nb-roll-toggle"); await page.waitForTimeout(150);   // the Roll No. pills are hidden when the page opens (owner, 27 Dec): switch them on to measure them
  const m = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("#nb-tbody tr[class=''], #nb-tbody tr.nb-me")];
    const tiles = [...document.querySelectorAll("#nb-tbody td.nb-pay")];
    const vw = innerWidth;
    const sameRowEven = cards.every((c) => {   // the tiles that are showing, grouped by the line they are on: one line = one height
      const lines = {};
      [...c.querySelectorAll("td.nb-pay:not(.nb-blank)")].forEach((t) => { const r = t.getBoundingClientRect(); (lines[Math.round(r.top)] ??= []).push(Math.round(r.height)); });
      return Object.values(lines).every((h) => h.every((x) => x === h[0]));
    });
    return {
      cardsAreGrids: cards.length > 0 && cards.every((c) => getComputedStyle(c).display === "grid"),
      headHidden: getComputedStyle(document.getElementById("nb-thead")).display === "none",
      pageSideways: document.documentElement.scrollWidth > vw,
      tableSideways: document.querySelector(".nb-table-wrap").scrollWidth > document.querySelector(".nb-table-wrap").clientWidth + 1,
      tilesInside: tiles.every((t) => { const r = t.getBoundingClientRect(); return r.left >= 0 && r.right <= vw; }),
      fourCells: cards.every((c) => c.querySelectorAll("td.nb-pay").length === 4),
      blankRed: [...document.querySelectorAll("#nb-tbody td.nb-pay")].every((t) => { const blank = t.classList.contains("nb-blank"), dash = t.querySelector(".nb-none"); return (t.classList.contains("nb-na") ? getComputedStyle(t).display === "none" : getComputedStyle(t).display !== "none") && blank === /^\s*–\s*$/.test(t.textContent) && (!blank || getComputedStyle(dash).color === "rgb(185, 28, 28)"); }),
      donorCards: (() => { const na = cards.filter((c) => c.querySelector("td.nb-na")); return na.length === 2 && cards.every((c) => { const vis = [...c.querySelectorAll("td.nb-pay")].filter((x) => getComputedStyle(x).display !== "none"), has = !!c.querySelector("td.nb-na"); const last = vis[vis.length - 1].getBoundingClientRect(), box = c.getBoundingClientRect(); return has ? vis.length === 3 && last.width > box.width * 0.85 && vis.every((x) => !x.dataset.label.includes("தலைக்கட்டு")) : vis.length === 4; }); })(),
      tileH: (() => { const by = {}; tiles.filter((t) => getComputedStyle(t).display !== "none" && !t.classList.contains("nb-wide")).forEach((t) => (by[t.dataset.label] ??= []).push(Math.round(t.getBoundingClientRect().height))); return Math.max(...Object.values(by).map((h) => Math.max(...h) - Math.min(...h))); })(),   // the same column is the same height on every card (a long column title may wrap, on every card alike)
      cardGap: (() => { const rs = [...document.querySelectorAll("#nb-tbody tr:not(.nb-bar)")].map((r) => r.getBoundingClientRect()); return Math.min(...rs.slice(1).map((r, i) => r.top - rs[i].bottom).filter((g) => g > 0)); })(),   // card to card (the blue bars have their own spacing)
      emptyCardH: Math.max(...cards.filter((c) => !c.querySelector("td.nb-pay:not(.nb-blank)")).map((c) => c.getBoundingClientRect().height)),
      avgH: cards.reduce((n, c) => n + c.getBoundingClientRect().height, 0) / cards.length,
      own: (() => { const c = document.querySelector(".nb-mine-card"), cs = getComputedStyle(c), dd = getComputedStyle(c.querySelector("dd")); return `${cs.paddingTop} ${cs.paddingLeft} ${cs.borderTopWidth} ${cs.borderRadius} ${dd.fontSize} ${getComputedStyle(c.querySelector(".nb-mine-grid")).gridTemplateColumns.split(" ").length}`; })(),
      labelled: tiles.every((t) => t.dataset.label && getComputedStyle(t, "::before").content.includes(t.dataset.label)),
      pillsFit: [...document.querySelectorAll("#nb-tbody td.nb-roll")].every((p) => p.scrollWidth <= p.clientWidth + 1),
      pairsEven: sameRowEven,
      bars: [...document.querySelectorAll("#nb-tbody tr.nb-bar")].every((b) => b.getBoundingClientRect().right <= vw),
      mineMarked: getComputedStyle(document.querySelector("#nb-tbody tr.nb-me")).borderTopWidth === "2px",
      count: cards.length,
    };
  });
  ok(m.cardsAreGrids && m.count === 9 + 2, `${width}px: all ${m.count} people are cards (9 members + 2 donors)`);
  ok(m.headHidden, `${width}px: the column titles row is gone (each tile carries its own title)`);
  ok(!m.pageSideways && !m.tableSideways, `${width}px: nothing slides sideways (page ${m.pageSideways ? "does" : "does not"}, list ${m.tableSideways ? "does" : "does not"})`);
  ok(m.tilesInside && m.fourCells, `${width}px: every amount that was paid is shown, fully inside the screen`);
  ok(m.donorCards, `${width}px: a donor's card has NO head-tax tile (3 tiles, the last one full width); every member card still has 4`);
  ok(m.blankRed, `${width}px: an EMPTY amount keeps its tile and shows a red dash (owner, 8 Jan); paid amounts are untouched`);
  ok(m.tileH <= 14, `${width}px: the same column is the same height on every card, give or take one wrapped column title on the tiniest screens (spread ${m.tileH}px)`);
  ok(m.cardGap >= 14, `${width}px: at least 14px between one card and the next (was 6px; smallest gap ${Math.round(m.cardGap)}px)`);
  ok(m.own === "14px 16px 2px 16px 16.32px 2", `${width}px: the visitor's own big card keeps its size and look (${m.own})`);
  ok(m.labelled, `${width}px: every tile prints its own title (the column name)`);
  ok(m.pillsFit, `${width}px: every roll number fits inside its pill`);
  ok(m.pairsEven, `${width}px: tiles on the same line are the same height`);
  ok(m.bars && m.mineMarked, `${width}px: the blue table bars fit, and the visitor's own card has the blue border`);

  // search: one card, then the empty message
  await page.fill("#nb-search", "1003"); await page.waitForTimeout(150);
  const one = await page.evaluate(() => [...document.querySelectorAll("#nb-tbody tr")].filter((r) => r.querySelector(".nb-roll")).map((r) => r.querySelector(".nb-roll").textContent));
  ok(one.join() === "1003", `${width}px: searching 1003 leaves exactly that card (${one})`);
  await page.fill("#nb-search", "zzzz"); await page.waitForTimeout(150);
  const empty = await page.evaluate(() => { const e = document.querySelector("#nb-tbody .nb-empty"); return e && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right <= innerWidth; });
  ok(!!empty, `${width}px: a search with no match shows the "nothing found" message inside the screen`);
  await page.fill("#nb-search", ""); await page.click('#nb-board [data-lang="en"]'); await page.waitForTimeout(200);
  const en = await page.evaluate(() => ({ title: document.querySelector("#nb-tbody td.nb-pay").dataset.label, side: document.documentElement.scrollWidth > innerWidth }));
  ok(/[A-Za-z]/.test(en.title) && !en.side, `${width}px: in English the tile titles are English ("${en.title}") and nothing slides sideways`);
  await page.close();
}

// ---------- Tablet and computer keep the table ----------
for (const width of [820, 1280]) {
  const page = await noticeboardPage(browser, width, 900);
  await page.click("#nb-roll-toggle"); await page.waitForTimeout(150);   // the Roll No. pills are hidden when the page opens (owner, 27 Dec): switch them on to measure them
  const m = await page.evaluate(() => ({
    table: getComputedStyle(document.getElementById("nb-table")).display === "table",
    head: getComputedStyle(document.getElementById("nb-thead")).display !== "none",
    row: getComputedStyle(document.querySelector("#nb-tbody tr.nb-me")).display === "table-row",
    noTileTitle: getComputedStyle(document.querySelector("#nb-tbody td.nb-pay"), "::before").content === "none",
    sideways: document.documentElement.scrollWidth > innerWidth,
  }));
  ok(m.table && m.head && m.row && m.noTileTitle && !m.sideways, `${width}px: still the table (titles row shown, rows are table rows, no tile titles, nothing sideways)`);
  await page.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
