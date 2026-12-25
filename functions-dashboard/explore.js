// Section 2: Explore. The same வரவு / செலவு / மீதி numbers as Overview, narrowed by Year and Function pills, plus
// the per-person ledger and materials tables (with their column filters).

let exploreYear = "";   // "" = all years, otherwise a year as a string
let exploreFn = "";     // "" = all functions, otherwise a function id
let exploreEntries = [];     // ledger rows for the current selection (the people table re-filters these)
let exploreMaterials = [];   // material rows for the current selection

// Called from the Overview scoreboard: jump straight to one function.
function openExplore(functionId) {
  const f = functionsList.find((x) => x.id === functionId);
  exploreYear = f ? String(f.year) : "";
  exploreFn = f ? f.id : "";
  showSection("explore");   // app.js; renders the Individual tab
}

function visibleFunctions() {
  return functionsList
    .filter((f) => !exploreYear || String(f.year) === exploreYear)
    .sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
}

function renderExploreFilters() {
  // A function that no longer matches the chosen year (e.g. the year pill was changed) falls back to "all".
  if (exploreFn && !visibleFunctions().some((f) => f.id === exploreFn)) exploreFn = "";

  const years = sortedYears();   // oldest first: 2026, then 2027
  $("ex-year-pills").innerHTML =
    pill("year", "", "All years", exploreYear === "") + years.map((y) => pill("year", String(y), String(y), exploreYear === String(y))).join("");
  $("ex-fn-pills").innerHTML =
    pill("fn", "", "All functions", exploreFn === "") + visibleFunctions().map((f) => pill("fn", f.id, functionLabel(f), exploreFn === f.id)).join("");
  // Phones show this dropdown instead of the (many, wide) function pills; both edit the same exploreFn.
  $("ex-fn-select").innerHTML =
    `<option value="">All functions</option>` + visibleFunctions().map((f) => `<option value="${f.id}" ${exploreFn === f.id ? "selected" : ""}>${escapeHtml(functionLabel(f))}</option>`).join("");
}

function exploreFunctions() {
  return visibleFunctions().filter((f) => !exploreFn || f.id === exploreFn);
}
const exploreFunctionIds = () => new Set(exploreFunctions().map((f) => f.id));

// Plain-language name of the current selection (also the heading of the printed summary).
function selectionTitle() {
  const f = functionsList.find((x) => x.id === exploreFn);
  if (f) return functionLabel(f);
  return exploreYear ? `All functions in ${exploreYear}` : "All years and all functions";
}

function renderExplore() {
  renderExploreFilters();
  const ids = exploreFunctionIds();
  const s = summarize(ids);
  exploreEntries = s.entries;
  exploreMaterials = materials.filter((m) => ids.has(m.function_id));

  $("ex-selection").textContent = "Showing " + selectionTitle();
  setHeroTiles("ex", s);
  $("ex-income-list").innerHTML = barList(
    INCOME_PARTS.map((p) => ({ label: p.label, amount: p.amount(s.income) })).filter((i) => i.amount > 0),
    s.income.total,
    "credit"
  );
  renderReceiptSeries(ids, s.entries);   // receipt-series.js: the same வரவு in blocks of receipt numbers
  $("ex-carry-note").textContent = s.income.carryNotCounted > 0
    ? `முந்தைய இருப்பு ${money(s.income.carryNotCounted)} of a later year is not counted here: it is last year's money, already counted. Pick that year alone to include it.`
    : "";
  $("ex-expense-list").innerHTML = barList(expenseItems(s.expenses), s.expense, "expense");
  setDetailTiles("ex", s, ids, exploreMaterials);   // widgets.js: the same cards as Overview (its Material Cost tile replaces the old note here)

  renderUnpaid(exploreFunctions());   // unpaid.js

  renderPeopleChart(exploreEntries);
  renderMaterialsChart(exploreMaterials);
  renderPeopleTable(exploreEntries);
  renderMaterialsTable(exploreMaterials);
}

$("ex-year-pills").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-year]");
  if (!btn) return;
  exploreYear = btn.dataset.year;
  renderExplore();
});
$("ex-fn-pills").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-fn]");
  if (!btn) return;
  exploreFn = btn.dataset.fn;
  renderExplore();
});
$("ex-fn-select").addEventListener("change", (e) => {
  exploreFn = e.target.value;
  renderExplore();
});

// ---------- Charts ----------

function renderPeopleChart(entries) {
  const peopleName = Object.fromEntries(people.map((p) => [p.id, p.name || p.name_en]));
  const totals = {};
  entries.forEach((e) => {
    totals[e.person_id] = (totals[e.person_id] || 0) + Number(e.total);
  });
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 10);
  drawChart("people", "chart-people", {
    type: "bar",
    data: {
      labels: sorted.map(([id]) => peopleName[id] || "?"),
      datasets: [{ label: "Total", data: sorted.map(([, v]) => v), backgroundColor: cssVar("--series-1"), borderRadius: 4 }],
    },
    options: horizontalOptions(),
  });
}

function renderMaterialsChart(mats) {
  const totals = {};
  mats.forEach((m) => {
    totals[m.item_name] = (totals[m.item_name] || 0) + Number(m.cost || 0);
  });
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 10);
  drawChart("materials", "chart-materials", {
    type: "bar",
    data: {
      labels: sorted.map(([name]) => name),
      datasets: [{ label: "Cost", data: sorted.map(([, v]) => v), backgroundColor: cssVar("--series-1"), borderRadius: 4 }],
    },
    options: horizontalOptions(),
  });
}

// ---------- Tables ----------

// One row per person who has entries, in member order: { p: the person, v: { santha, total, remarks } }. Explore filters them; the print report prints them all.
function ledgerTotals(entries) {
  const peopleMap = Object.fromEntries(people.map((p) => [p.id, p]));
  const totals = {};
  entries.forEach((e) => {
    if (!totals[e.person_id]) totals[e.person_id] = { santha: 0, total: 0, remarks: [] };
    const t = totals[e.person_id];
    t.santha += Number(e.santha);
    t.total += Number(e.total);
    if (e.paid) t.remarks.push(e.paid);
  });
  return Object.entries(totals)
    .map(([id, v]) => ({ p: peopleMap[id], v }))
    .sort((a, b) => compareMembers(a.p ?? {}, b.p ?? {}));   // member-order.js
}

const ledgerRowHtml = ({ p, v }) => `<tr>
        <td>${p?.member_no ?? ""}</td>
        <td>${escapeHtml(p?.name || p?.name_en || "?")}</td>
        <td>${money(v.santha)}</td>
        <td>${money(v.total)}</td>
        <td>${escapeHtml(v.remarks.join("; "))}</td>
      </tr>`;

function renderPeopleTable(entries) {
  let rows = personLedgerRows(entries, exploreFunctionIds());   // person-income.js: the ledger rows + each person's other வரவு

  const snoQ = $("filter-people-sno").value.trim().toLowerCase();
  const nameQ = $("filter-people-name").value.trim().toLowerCase();
  const santhaQ = $("filter-people-santha").value.trim();
  const totalQ = $("filter-people-total").value.trim();

  const kindFilters = personKindFilters();
  const allRows = rows;   // the columns are chosen from every row, so typing a filter never makes a column vanish
  rows = rows.filter(({ p, v, kinds }) => {
    if (snoQ && !personSno(p).toLowerCase().includes(snoQ)) return false;
    if (nameQ && !(p?.name || p?.name_en || "").toLowerCase().includes(nameQ)) return false;
    if (santhaQ && !money(v.santha).includes(santhaQ)) return false;
    if (totalQ && !money(v.total).includes(totalQ)) return false;
    return kindFilters.every((f) => money(kinds[f.key] || 0).includes(f.text) && kinds[f.key] > 0);
  });

  const shown = shownKinds(allRows);   // a kind nobody has money in is not a column
  showPersonKindColumns(shown);
  $("people-table").innerHTML = rows.map((row) => personRowHtml(row, shown)).join("");
}

// The material rows, newest first, and one row of the table. The print report prints the same.
const materialsNewestFirst = (mats) => mats.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
const materialFunctionNames = () => Object.fromEntries(functionsList.map((f) => [f.id, functionLabel(f)]));
const materialRowHtml = (m, funcMap) => `<tr>
        <td>${escapeHtml(funcMap[m.function_id] || "?")}</td>
        <td>${escapeHtml(m.item_name)}</td>
        <td>${m.quantity ?? ""} ${escapeHtml(m.unit || "")}</td>
        <td>${money(m.cost)}</td>
      </tr>`;

function renderMaterialsTable(mats) {
  const funcMap = materialFunctionNames();
  const funcQ = $("filter-mat-function").value.trim().toLowerCase();
  const itemQ = $("filter-mat-item").value.trim().toLowerCase();
  const qtyQ = $("filter-mat-qty").value.trim().toLowerCase();
  const costQ = $("filter-mat-cost").value.trim();

  const rows = materialsNewestFirst(mats)
    .filter((m) => {
      const funcLabel = (funcMap[m.function_id] || "?").toLowerCase();
      const qtyLabel = `${m.quantity ?? ""} ${m.unit || ""}`.toLowerCase();
      if (funcQ && !funcLabel.includes(funcQ)) return false;
      if (itemQ && !(m.item_name || "").toLowerCase().includes(itemQ)) return false;
      if (qtyQ && !qtyLabel.includes(qtyQ)) return false;
      if (costQ && !money(m.cost).includes(costQ)) return false;
      return true;
    });

  $("materials-table").innerHTML = rows.map((m) => materialRowHtml(m, funcMap)).join("");
}

// Column filter rows above each table: re-filter the current selection as the user types.
["filter-people-sno", "filter-people-name", "filter-people-santha", "filter-people-total"].forEach((id) =>
  $(id).addEventListener("input", () => renderPeopleTable(exploreEntries))
);
addPersonKindColumns(() => renderPeopleTable(exploreEntries));   // person-income.js
["filter-mat-function", "filter-mat-item", "filter-mat-qty", "filter-mat-cost"].forEach((id) =>
  $(id).addEventListener("input", () => renderMaterialsTable(exploreMaterials))
);
