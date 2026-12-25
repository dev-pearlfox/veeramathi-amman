// Section 1: Overview. Everything, all years and all functions together: வரவு / செலவு / மீதி, charts, and a
// scoreboard with one row per function. Clicking a scoreboard row opens that function in Explore.

// The note under the Overview tiles; the print report says the same.
const overviewCarryNote = (all) => all.income.carryNotCounted > 0
  ? "Each function's row includes its முந்தைய இருப்பு. This all-years வரவு counts the first year's, but leaves out the later years' so the same money is not counted twice."
  : "";

function renderOverview() {
  const all = summarize(allFunctionIds());
  setHeroTiles("ov", all);
  setDetailTiles("ov", all, allFunctionIds(), materials);   // widgets.js: the same cards Explore shows
  $("ov-carry-note").textContent = overviewCarryNote(all);

  renderOverviewCharts(all);
  renderCompare();   // compare.js
  renderScoreboard(all);
}

// The four Overview charts as { id, config } (id = the end of the canvas id: chart-ov-<id>). Overview draws them on its own canvases; the print report
// (print-report.js) draws the same definitions on its own, because a chart cannot be sized inside a hidden tab.
function overviewChartDefs(all) {
  const years = sortedYears();
  const perYear = years.map((y) => summarize(functionIdsForYear(y)));
  const credit = cssVar("--credit");
  const expense = cssVar("--expense");

  const year = {
    type: "bar",
    data: {
      labels: years,
      datasets: [
        { label: "வரவு (income)", data: perYear.map((s) => s.income.total), backgroundColor: credit, borderRadius: 4 },
        { label: "செலவு (expense)", data: perYear.map((s) => s.expense), backgroundColor: expense, borderRadius: 4 },
      ],
    },
    options: baseOptions(),
  };

  // Running totals year by year; the gap between the two lines is the balance (மீதி).
  let incomeSoFar = 0;
  let expenseSoFar = 0;
  const cumulative = perYear.map((s, i) => {
    incomeSoFar += i === 0 ? s.income.total : incomeWithoutCarry(s.income);   // the first year's opening balance counts (as in the hero tile); later carried-over money would be counted again
    expenseSoFar += s.expense;
    return { income: incomeSoFar, expense: expenseSoFar };
  });
  const cumulativeChart = {
    type: "line",
    data: {
      labels: years,
      datasets: [
        { label: "Cumulative வரவு", data: cumulative.map((c) => c.income), borderColor: credit, backgroundColor: credit, borderWidth: 2, pointRadius: 4, tension: 0.15 },
        { label: "Cumulative செலவு", data: cumulative.map((c) => c.expense), borderColor: expense, backgroundColor: expense, borderWidth: 2, pointRadius: 4, tension: 0.15 },
      ],
    },
    options: baseOptions(),
  };

  const components = {
    type: "bar",
    data: {
      labels: years,
      datasets: INCOME_PARTS.map((p) => ({ label: p.label, data: perYear.map((s) => p.amount(s.income)), backgroundColor: cssVar(p.color), borderRadius: 4 })),
    },
    options: stackedOptions(),
  };

  const categories = expenseItems(all.expenses, 10);   // the ten biggest lines
  const expenseCat = {
    type: "bar",
    data: {
      labels: categories.map((c) => c.label),
      datasets: [{ label: "செலவு", data: categories.map((c) => c.amount), backgroundColor: expense, borderRadius: 4 }],
    },
    options: horizontalOptions(),
  };
  return [{ id: "year", config: year }, { id: "cumulative", config: cumulativeChart }, { id: "components", config: components }, { id: "expense-cat", config: expenseCat }];
}

function renderOverviewCharts(all) {
  overviewChartDefs(all).forEach(({ id, config }) => drawChart("ov-" + id, "chart-ov-" + id, config));
}

// One scoreboard row, and the totals row. `clickable` rows open the function in Explore; the print report prints the same rows without that.
const scoreboardRowHtml = ({ f, s }, clickable = true) => `<tr${clickable ? ` class="clickable" data-function="${f.id}" tabindex="0" title="Open in Individual"` : ""}>
            <td>${escapeHtml(f.name)}<span class="year-inline"> &middot; ${f.year}</span></td>
            <td class="col-year">${f.year}</td>
            <td class="num">${money(s.income.total)}</td>
            <td class="num">${money(s.expense)}</td>
            <td class="num ${s.balance < 0 ? "amt-expense" : "amt-credit"}">${money(s.balance)}</td>
          </tr>`;
const scoreboardTotalHtml = (all) => `<tr>
      <td>All functions</td>
      <td class="col-year"></td>
      <td class="num">${money(all.income.total)}</td>
      <td class="num">${money(all.expense)}</td>
      <td class="num ${all.balance < 0 ? "amt-expense" : "amt-credit"}">${money(all.balance)}</td>
    </tr>`;

// One row per function (newest year first), then a totals row. Row click -> the Individual tab (id "explore") on that function.
function renderScoreboard(all) {
  const rows = functionRows(allFunctionIds());
  $("ov-scoreboard").innerHTML = rows.length
    ? rows.map((row) => scoreboardRowHtml(row)).join("")
    : `<tr><td colspan="5" class="empty">No functions yet. Add one in Admin.</td></tr>`;
  $("ov-scoreboard-total").innerHTML = scoreboardTotalHtml(all);
}

function onScoreboardActivate(e) {
  const tr = e.target.closest("tr[data-function]");
  if (!tr) return;
  if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  openExplore(tr.dataset.function);   // explore.js
}
$("ov-scoreboard").addEventListener("click", onScoreboardActivate);
$("ov-scoreboard").addEventListener("keydown", onScoreboardActivate);
