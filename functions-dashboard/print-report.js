// Print report (owner request, 22 Dec 2026): the Print button in the header opens a dialog with ticks; Print fills #pr-sheet with the ticked parts of the
// ALL-YEARS Overview and prints it on A4 (print-report.css). The ticks are remembered on this device only.
// It builds everything from the data (not from the tabs, which are only drawn while shown), with the same pieces the tabs use: setHeroTiles /
// setDetailTiles (widgets.js), overviewChartDefs (overview.js), compareRows (compare.js), scoreboardRowHtml (overview.js), unpaidHtml (unpaid.js),
// personLedgerPrintHtml (person-income.js) / materialRowHtml (explore.js). Needs core.js ($), data.js, charts.js (drawChart) and app.js (dataLoaded).

const PR_KEY = "veeramathi-print-ticks";
const PR_PARTS = ["summary", "charts", "grand", "totals", "lists"];   // the data-part of each tick and the id (pr-<part>) of its block in the sheet
const prBoxes = () => [...document.querySelectorAll("#pr-choose input[data-part]")];

// The remembered ticks; everything is ticked the first time (or if the saved value is unreadable, or the browser keeps nothing).
function prSavedTicks() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(PR_KEY)); } catch { /* blocked or damaged: use the default */ }
  return Object.fromEntries(PR_PARTS.map((part) => [part, !saved || saved[part] !== false]));
}
function prRememberTicks(ticks) {
  try { localStorage.setItem(PR_KEY, JSON.stringify(ticks)); } catch { /* private mode: it just will not be remembered */ }
}
const prCurrentTicks = () => Object.fromEntries(prBoxes().map((box) => [box.dataset.part, box.checked]));

const prIsOpen = () => $("pr-choose").classList.contains("open");
function prOpenChooser() {
  const saved = prSavedTicks();
  prBoxes().forEach((box) => { box.checked = saved[box.dataset.part]; });
  setStatus("pr-status", "", false);
  $("pr-choose").classList.add("open");
  prBoxes()[0].focus();   // the first tick, so the card opens scrolled to its top
}
function prCloseChooser() {
  $("pr-choose").classList.remove("open");
  $("header-print-btn").focus();
}

// Fills the blocks of the sheet (all years, all functions).
function prFill(ticks) {
  const ids = allFunctionIds();
  const all = summarize(ids);
  $("pr-date").textContent = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  PR_PARTS.forEach((part) => $("pr-" + part).classList.toggle("hidden", !ticks[part]));

  if (ticks.summary) {
    setHeroTiles("pr", all);
    setDetailTiles("pr", all, ids, materials.filter((m) => ids.has(m.function_id)));
    $("pr-carry-note").textContent = overviewCarryNote(all);   // overview.js
  }
  if (ticks.grand) $("pr-grand-body").innerHTML = scoreboardTotalHtml(all);
  if (ticks.totals) {
    $("pr-cmp-body").innerHTML = compareRows("").html;   // all functions together
    $("pr-scoreboard").innerHTML = functionRows(ids).map((row) => scoreboardRowHtml(row, false)).join("");
    $("pr-scoreboard-total").innerHTML = scoreboardTotalHtml(all);
  }
  if (ticks.lists) {
    $("pr-unpaid").innerHTML = unpaidHtml(functionsList, true);
    const ledger = personLedgerPrintHtml(all.entries, ids);   // person-income.js: also each person's other வரவு, one column per kind in use
    $("pr-people-head").innerHTML = ledger.head;
    $("pr-people").innerHTML = ledger.body;
    const funcMap = materialFunctionNames();
    $("pr-materials").innerHTML = materialsNewestFirst(materials.filter((m) => ids.has(m.function_id))).map((m) => materialRowHtml(m, funcMap)).join("");
  }
  if (ticks.charts) {
    // Fixed size, no animation, sharper than the screen (a printer shows more). Drawn while the sheet is off screen but laid out.
    overviewChartDefs(all).forEach(({ id, config }) => {
      drawChart("pr-" + id, "pr-chart-" + id, { ...config, options: { ...config.options, responsive: false, animation: false, devicePixelRatio: 3 } });
    });
  }
}

// After printing: the charts are let go and the sheet emptied, so nothing stale or heavy stays in the page.
function prCleanUp(originalTitle) {
  document.body.classList.remove("pr-printing");
  document.title = originalTitle;
  ["year", "cumulative", "components", "expense-cat"].forEach((id) => { charts["pr-" + id]?.destroy(); delete charts["pr-" + id]; });   // charts.js
  ["pr-grand-body", "pr-cmp-body", "pr-scoreboard", "pr-scoreboard-total", "pr-unpaid", "pr-people", "pr-materials", "pr-extra-tiles", "pr-fund-tiles"]
    .forEach((id) => { $(id).innerHTML = ""; });
}

async function printReport() {
  if (!dataLoaded) { setStatus("pr-status", "The numbers are still loading. Try again in a moment.", true); return; }   // app.js
  const ticks = prCurrentTicks();
  if (!PR_PARTS.some((part) => ticks[part])) { setStatus("pr-status", "Tick at least one thing to print.", true); return; }
  prRememberTicks(ticks);
  prCloseChooser();

  prFill(ticks);
  const originalTitle = document.title;
  document.title = `Veeramathi report ${new Date().toISOString().slice(0, 10)}`;   // the PDF's default file name
  document.body.classList.add("pr-printing");
  await document.fonts.ready;
  window.addEventListener("afterprint", () => prCleanUp(originalTitle), { once: true });
  window.print();
}

$("header-print-btn").addEventListener("click", prOpenChooser);
$("pr-go").addEventListener("click", printReport);
$("pr-cancel").addEventListener("click", prCloseChooser);
$("pr-choose").addEventListener("click", (e) => { if (e.target === $("pr-choose")) prCloseChooser(); });   // a click on the dark backdrop
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && prIsOpen()) prCloseChooser(); });
