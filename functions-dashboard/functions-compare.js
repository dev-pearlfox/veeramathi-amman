// Section 3: Compare (owner request, 25 Dec; the charts under the table are functions-compare-charts.js). Pick any TWO functions (they need not share a name or be in neighbouring years) and see them side by side:
// வரவு, செலவு and மீதி first, then the head tax and every other வரவு kind, every செலவு item, and a few more numbers (material cost, fund collections, who has paid,
// receipts issued). The last column is the change from the first function to the second, coloured good or bad (deltaCell, compare.js).
// Each function is summarised on its own (summarize of just that function), so its own carry-over (முந்தைய இருப்பு) is in its வரவு, as in Explore with that function picked.
// Material cost and fund collections stay apart from வரவு/செலவு, as everywhere else on the Dashboard. (The year-by-year "Compare years" card on Overview is compare.js.)

let fcA = "", fcB = "";   // the ids of the first (usually older) and the second function

const fcFunctions = () => functionsList.slice().sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));   // newest first
const fcCount = (n) => Math.round(n).toLocaleString("en-IN");

// A function that was deleted falls back to "not picked". With nothing picked, the newest function is the second and the first is the same-named function of an
// earlier year (the most useful pair), or, if there is none, the next newest.
function fcSettlePicks() {
  const list = fcFunctions();
  if (!list.some((f) => f.id === fcA)) fcA = "";
  if (!list.some((f) => f.id === fcB)) fcB = "";
  if (!fcA && !fcB && list.length >= 2) {
    const [newest, ...rest] = list;
    fcB = newest.id;
    fcA = (rest.find((f) => f.name === newest.name && f.year < newest.year) ?? rest[0]).id;
  }
}

// Everything the table needs about one function.
function fcFacts(f) {
  const ids = new Set([f.id]);
  const s = summarize(ids);
  const lines = receiptLines(ids, s.entries);   // receipt-series.js: every money line, with its receipt number
  return {
    s,
    paid: santhaStatus(f),   // data.js: { eligible, paid, unpaid, pending }
    material: materials.filter((m) => m.function_id === f.id).reduce((sum, m) => sum + Number(m.cost || 0), 0),
    funds: fundSummaries(ids).reduce((sum, x) => sum + x.total, 0),
    receipts: lines.filter((l) => String(l.receipt ?? "").trim()).length,
    items: new Map(expenseItems(s.expenses).map((i) => [i.label, i.amount])),   // செலவு by description, lines with the same words added together
  };
}

// The rows, top to bottom: { head } is a heading row; the others have a label, get(facts), better (true: higher is good, false: lower is good, null: neither),
// fmt (money unless said), tone (the colour class of a total's number, from the number), strong (a total) and sub (indented: a part of the total above). A row that is empty for both functions is dropped, except the three totals.
function fcRowSpecs(a, b) {
  const expenseLabels = [...new Set([...a.items.keys(), ...b.items.keys()])]
    .sort((x, y) => Math.max(b.items.get(y) || 0, a.items.get(y) || 0) - Math.max(b.items.get(x) || 0, a.items.get(x) || 0));
  return [
    { head: "Summary" },
    { label: "வரவு · Income", get: (x) => x.s.income.total, better: true, strong: true, keep: true, tone: () => "amt-credit" },
    { label: "செலவு · Expense", get: (x) => x.s.expense, better: false, strong: true, keep: true, tone: () => "amt-expense" },
    { label: "மீதி · Balance", get: (x) => x.s.balance, better: true, strong: true, keep: true, tone: (v) => (v < 0 ? "amt-expense" : "amt-credit") },
    { head: "வரவு in detail" },
    { label: "தலைக்கட்டு வரி", get: (x) => x.s.income.santha, better: true, sub: true },
    ...INCOME_KINDS.map((k) => ({ label: k.label, get: (x) => x.s.income.extra[k.key] || 0, better: true, sub: true })),
    { head: "செலவு by item" },
    ...expenseLabels.map((label) => ({ label, get: (x) => x.items.get(label) || 0, better: false, sub: true })),
    { head: "More" },
    { label: "Material cost (separate)", get: (x) => x.material, better: false },
    { label: "Fund collections (separate)", get: (x) => x.funds, better: null },
    { label: "தலைக்கட்டு வரி paid (members)", get: (x) => x.paid.paid, fmt: fcCount, better: true },
    { label: "தலைக்கட்டு வரி not yet paid (members)", get: (x) => x.paid.eligible - x.paid.paid, fmt: fcCount, better: false },
    { label: "தலைக்கட்டு வரி still to come", get: (x) => x.paid.pending, better: false },
    { label: "Average தலைக்கட்டு வரி per payer", get: (x) => (x.paid.paid ? Math.round(x.s.income.santha / x.paid.paid) : 0), better: true },
    { label: "Receipts issued", get: (x) => x.receipts, fmt: fcCount, better: true },
  ];
}

// The <tr> HTML of the table body. Heading rows with nothing under them are dropped.
function fcBodyHtml(a, b) {
  const out = [];
  fcRowSpecs(a, b).forEach((row) => {
    if (row.head) { out.push({ head: row.head }); return; }
    const x = row.get(a), y = row.get(b);
    if (!row.keep && !x && !y) return;
    const fmt = row.fmt ?? money;
    out.push({ html: `<tr class="${row.strong ? "fc-strong" : ""} ${row.sub ? "fc-sub" : ""}">
        <td>${escapeHtml(row.label)}</td>
        <td class="num ${row.tone?.(x) ?? ""}">${fmt(x)}</td>
        <td class="num ${row.tone?.(y) ?? ""}">${fmt(y)}</td>
        <td class="num">${deltaCell(y, x, row.better, fmt)}</td>
      </tr>` });
  });
  return out
    .filter((r, i) => !r.head || (out[i + 1] && !out[i + 1].head))
    .map((r) => (r.head ? `<tr class="fc-head"><td colspan="4">${escapeHtml(r.head)}</td></tr>` : r.html))
    .join("");
}

function renderFunctionCompare() {
  fcSettlePicks();
  const list = fcFunctions();
  const options = (picked) => `<option value="">Pick a function</option>` + list.map((f) => `<option value="${f.id}" ${f.id === picked ? "selected" : ""}>${escapeHtml(functionLabel(f))}</option>`).join("");
  $("fc-a").innerHTML = options(fcA);
  $("fc-b").innerHTML = options(fcB);

  const fa = list.find((f) => f.id === fcA), fb = list.find((f) => f.id === fcB);
  const ready = fa && fb;
  [$("fc-table-card"), $("fc-visual")].forEach((el) => el.classList.toggle("hidden", !ready));
  $("fc-note").textContent = !ready
    ? (list.length < 2 ? "Needs at least two functions to compare." : "Pick two functions above.")
    : fa.id === fb.id ? "Both are the same function: pick two different ones to see a change."
    : "Change = the second function compared with the first. Green is better, red is worse (more செலவு is red). Material cost and fund collections are kept apart from வரவு and செலவு.";
  if (!ready) return;

  const facts = [fcFacts(fa), fcFacts(fb)];
  const heading = (f, which) => `<th class="num fc-col-${which}"><span class="fc-dot fc-dot-${which}"></span><span class="fc-fn-name">${escapeHtml(f.name)}</span><span class="fc-dash"> - </span><span class="fc-fn-year">${escapeHtml(f.year)}</span></th>`;   // same text as functionLabel(f); split so a phone can put the year on its own line
  $("fc-head").innerHTML = `<tr><th>Item</th>${heading(fa, "a")}${heading(fb, "b")}<th class="num">Change</th></tr>`;
  $("fc-body").innerHTML = fcBodyHtml(...facts);
  drawFunctionCompareCharts(fa, fb, facts);   // functions-compare-charts.js (its card is already on screen, so the canvases can size themselves)
}

$("fc-a").addEventListener("change", (e) => { fcA = e.target.value; renderFunctionCompare(); });
$("fc-b").addEventListener("change", (e) => { fcB = e.target.value; renderFunctionCompare(); });
$("fc-swap").addEventListener("click", () => { [fcA, fcB] = [fcB, fcA]; renderFunctionCompare(); });
