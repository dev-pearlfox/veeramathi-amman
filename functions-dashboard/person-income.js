// Per-Person Ledger (Explore tab), owner request 25 Dec: next to each person's தலைக்கட்டு வரி and the existing Total, every other வரவு kind they gave
// (உண்டியல், திருப்பணி நன்கொடை, நன்கொடை ...), one column per INCOME_KINDS kind, placed before Total.
// A line belongs to a person by its Roll No. (income_entries.roll_no = the person's Roll No., or D + the donor number), the same link Accounts' All tab and
// receipt-view.js use. A donor who gave money but has no ledger row still gets a row. A kind nobody has money in (in the selection) hides its column.
// Fund collections are left out (not festival வரவு, as in summarize()). The note (குறிப்பு) column is not shown here (owner, 25 Dec). The print report (personLedgerPrintHtml, below) now has the same kind columns, and keeps the குறிப்பு column.
// The Total column (owner, 26 Dec: "total is not calculated correctly") is personTotal(): the stored ledger total (தலைக்கட்டு வரி + the ledger's own donation) PLUS every kind
// column of the row. The two are different tables (ledger_entries, income_entries), so nothing is counted twice: the same sum as the audit SQL (led_total + inc_total) and summarize().

const PERSON_KIND_FILTER_PREFIX = "filter-people-kind-";

// The Roll No. as Accounts matches it (all-payments.js payRollKey): the Roll No., or D + the donor number, lower case.
const personRollKey = (p) => String(p?.roll_number ?? (p?.donor_no ? `D${p.donor_no}` : "")).trim().toLowerCase();

// Map: roll key -> { kind key -> money } for the lines of `ids` (no fund kinds, no empty money, no line without a Roll No.).
function incomeByRoll(ids) {
  const byRoll = new Map();
  incomeEntries.forEach((r) => {
    const roll = String(r.roll_no ?? "").trim().toLowerCase();
    const amount = Number(r.amount) || 0;
    if (!roll || !(amount > 0) || !ids.has(r.function_id) || isFundKind(r.kind)) return;
    const kinds = byRoll.get(roll) ?? {};
    kinds[r.kind] = (kinds[r.kind] || 0) + amount;
    byRoll.set(roll, kinds);
  });
  return byRoll;
}

// The rows of the table: ledgerTotals() (explore.js) rows, each with `kinds`, plus donors with money but no ledger row; all in member order.
function personLedgerRows(entries, ids) {
  const byRoll = incomeByRoll(ids);
  const rows = ledgerTotals(entries).map((row) => ({ ...row, kinds: byRoll.get(personRollKey(row.p)) ?? {} }));
  const listed = new Set(rows.map((r) => r.p?.id));
  people.forEach((p) => {
    const kinds = byRoll.get(personRollKey(p));
    if (kinds && !listed.has(p.id)) rows.push({ p, v: { santha: 0, total: 0, remarks: [] }, kinds });
  });
  return rows.sort((a, b) => compareMembers(a.p ?? {}, b.p ?? {}));   // member-order.js
}

// The kinds with money anywhere in `rows`, in INCOME_KINDS order: these are the columns shown.
const shownKinds = (rows) => INCOME_KINDS.filter((k) => rows.some((r) => r.kinds[k.key] > 0));

// The two header cells of every kind, built once (the filter boxes keep what was typed). They go just before the Total column.
function addPersonKindColumns(onFilter) {
  const headRow = document.querySelector("table.ledger-live thead tr:not(.filter-row)");
  const filterRow = document.querySelector("table.ledger-live thead tr.filter-row");
  const totalIndex = [...headRow.children].findIndex((th) => th.textContent.trim() === "Total");
  const totalHead = headRow.children[totalIndex], totalFilter = filterRow.children[totalIndex];   // every new cell goes just before these, so the kinds stay in order
  INCOME_KINDS.forEach((k) => {
    const th = document.createElement("th");
    th.textContent = k.label;
    th.dataset.kind = k.key;
    headRow.insertBefore(th, totalHead);
    const td = document.createElement("td");
    td.dataset.kind = k.key;
    td.innerHTML = `<label for="${PERSON_KIND_FILTER_PREFIX}${k.key}" class="sr-only">Filter by ${escapeHtml(k.label)}</label><input type="text" id="${PERSON_KIND_FILTER_PREFIX}${k.key}" class="filter-input" placeholder="Filter" />`;
    td.querySelector("input").addEventListener("input", onFilter);
    filterRow.insertBefore(td, totalFilter);
  });
}

// Shows the header and filter cells of the kinds in use; hides the rest.
const showPersonKindColumns = (kinds) => {
  const used = new Set(kinds.map((k) => k.key));
  document.querySelectorAll("table.ledger-live [data-kind]").forEach((cell) => { cell.hidden = !used.has(cell.dataset.kind); });
};

// What was typed in each kind's filter box: [{ key, text }] for the boxes that have something.
const personKindFilters = () => INCOME_KINDS
  .map((k) => ({ key: k.key, text: $(PERSON_KIND_FILTER_PREFIX + k.key).value.trim() }))
  .filter((f) => f.text);

// The S.No. cell: the member number, or D + the donor number for a donor (who has no member number).
const personSno = (p) => String(p?.member_no ?? (p?.donor_no ? `D${p.donor_no}` : ""));

// What the person gave in all: the ledger total + all their other வரவு kinds. The Total cell, the Total filter box and the print report all use this one sum.
const personTotal = ({ v, kinds }) => v.total + Object.values(kinds).reduce((sum, amount) => sum + amount, 0);

const personRowHtml = ({ p, v, kinds }, shown, withNote = false) => `<tr>
        <td>${personSno(p)}</td>
        <td>${escapeHtml(p?.name || p?.name_en || "?")}</td>
        <td>${money(v.santha)}</td>
        ${shown.map((k) => `<td>${kinds[k.key] ? money(kinds[k.key]) : ""}</td>`).join("")}
        <td>${money(personTotal({ v, kinds }))}</td>
        ${withNote ? `<td>${escapeHtml(v.remarks.join("; "))}</td>` : ""}
      </tr>`;

// The print report's Per-Person Ledger (print-report.js): the same rows and kind columns as the screen, plus the குறிப்பு note column. Returns { head, body } HTML.
function personLedgerPrintHtml(entries, ids) {
  const rows = personLedgerRows(entries, ids), shown = shownKinds(rows);
  const head = `<tr><th>S.No.</th><th>Name</th><th>தலைக்கட்டு வரி</th>${shown.map((k) => `<th>${escapeHtml(k.label)}</th>`).join("")}<th>Total</th><th>குறிப்பு</th></tr>`;
  return { head, body: rows.map((row) => personRowHtml(row, shown, true)).join("") };
}
