// A filter row under the column titles of every line tab: திருப்பணி, நன்கொடை, பௌர்ணமி, Land purchase, முந்தைய இருப்பு, உண்டியல், செலவு (the same
// look as the தலைக்கட்டு and Overview filter boxes; the x button comes from ../filter-clear.js, which adds itself to every `.filter-input`).
// It reads and hides the DOM only: income.js draws the table as before, saves as before and knows nothing about this file.
//  - One box per column. A row stays when its cell CONTAINS the typed text (the two name boxes each look in both name cells) (case and commas ignored; a date matches 2026-12-25 and 25-12-2026).
//  - Boxes of one tab are remembered per function while the page is open: leave the tab and come back, they are still filled.
//  - A completely blank row (the one to type into, or a new one) is never hidden.
//  - A filter is applied when it is TYPED or when the table is drawn, never while a cell is being edited: the row you are typing in does not vanish.
//  - The total at the bottom still counts every line, filtered or not (like the Overview footer, all-sums.js).
//  - The zebra stripes are re-numbered over the visible rows (style.css stripes by nth-child, which counts hidden rows too).
const lineFilters = {};   // `${function id}|${tab key}` -> { field: typed text }
const LINE_FILTER_LABELS = { sno: "S.No" };   // every other box is named after its column title

const lineBody = document.getElementById("income-body");
const lineHead = document.getElementById("income-head");
const lineText = (s) => String(s ?? "").toLowerCase().replace(/,/g, "");

// What a row shows under one column. A date also answers to the day-first way it is written.
function lineCellText(tr, field) {
  if (field === "sno") return tr.querySelector("td.ic-sno")?.textContent ?? "";
  const value = tr.querySelector(`.f-income[data-field="${field}"]`)?.value ?? tr.querySelector(`td.ic-${field}`)?.textContent ?? "";
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return iso ? `${value} ${iso[3]}-${iso[2]}-${iso[1]}` : value;
}

// The two name boxes each search BOTH name cells (Tamil and English), like the other tabs (shared.js nameFilterHits). A newline joins them, so typed text never matches across the two.
const lineFilterText = (tr, field) => (field === "name" || field === "nameEn" ? `${lineCellText(tr, "name")}\n${lineCellText(tr, "nameEn")}` : lineCellText(tr, field));

const lineRowIsBlank = (tr) => [...tr.querySelectorAll(".f-income")].every((box) => box.value.trim() === "");

function lineFilterRow() {
  const heads = [...lineHead.querySelectorAll("tr:first-child th")];
  const key = incomeKey();
  const cells = heads.map((th) => {
    const field = [...th.classList].find((c) => c.startsWith("ic-"))?.slice(3);
    if (!field || field === "del") return "<td></td>";
    const label = LINE_FILTER_LABELS[field] ?? th.textContent.trim();
    const mode = ["sno", "amount", "phone", "receipt", "roll"].includes(field) ? ' inputmode="numeric"' : "";
    const shown = (lineFilters[key]?.[field] ?? "").replace(/"/g, "&quot;");
    return `<td class="ic-${field}"><input type="text" class="filter-input line-filter" data-lf="${field}" placeholder="Filter" aria-label="Filter by ${label.replace(/"/g, "&quot;")}"${mode} value="${shown}" /></td>`;
  });
  return `<tr class="filter-row line-filter-row">${cells.join("")}</tr>`;
}

function applyLineFilters() {
  const active = Object.entries(lineFilters[incomeKey()] ?? {}).filter(([, text]) => text.trim() !== "");
  let zebra = 0, shown = 0, total = 0;
  lineBody.querySelectorAll("tr[data-id]").forEach((tr) => {
    const blank = lineRowIsBlank(tr);
    const keep = blank || active.every(([field, text]) => lineText(lineFilterText(tr, field)).includes(lineText(text).trim()));
    tr.classList.toggle("line-hidden", !keep);
    if (!blank) total++;
    if (keep) { tr.dataset.lfZebra = zebra++ % 2 ? "even" : "odd"; if (!blank) shown++; } else delete tr.dataset.lfZebra;
  });
  document.body.classList.toggle("line-filtering", active.length > 0);
  document.body.classList.toggle("line-no-match", active.length > 0 && total > 0 && shown === 0);
}

function drawLineFilters() {
  const lineTab = document.body.classList.contains("view-income") && !document.body.classList.contains("view-all");
  if (!lineTab || !lineHead.querySelector("tr:first-child th")) {   // the தலைக்கட்டு tab, or the Overview (its own filters): nothing to do here
    document.body.classList.remove("line-filtering", "line-no-match");
    return;
  }
  if (!lineHead.querySelector(".line-filter-row")) {
    lineHead.insertAdjacentHTML("beforeend", lineFilterRow());
    window.attachFilterClear?.(lineHead);   // ../filter-clear.js: the x button for the boxes just drawn
  }
  applyLineFilters();
}

["input", "change"].forEach((type) => lineHead.addEventListener(type, (e) => {
  const box = e.target.closest?.(".line-filter");
  if (!box) return;
  const key = incomeKey();
  (lineFilters[key] ??= {})[box.dataset.lf] = box.value;
  applyLineFilters();
}));
// income.js writes the head and then the body in one go: one callback after both.
new MutationObserver(drawLineFilters).observe(lineBody, { childList: true });
drawLineFilters();
