// The "Overview" tab of the Accounts page (called "All" until 20 Dec; the code still says All: ALL_VIEW, view-all) (first button of the வரவு row, before தலைக்கட்டு). ONE table with every person: the தலைக்கட்டு
// members first (in their family tables, "Table N - X members" bars), then a "Donors" banner and the donors. Each row has the member
// details (the Members page's columns) AND this function's தலைக்கட்டு வரி and note, so the clerk sees and fills
// everything about a person in one place (the receipt number has no column: the tick's receipt box shows and sets it). Donors get no தலைக்கட்டு வரி box (they do not pay it; the sheet lists தலைக்கட்டு only):
// a hidden, disabled box keeps whatever is saved, because app.js saveRow() reads it. The tick and the receipt number are handled by all-controls.js. There is no adding of people on this tab.
//
// It is a view key like the வரவு tabs ("all", ALL_VIEW): the existing tab engine (income.js) shows/hides, highlights and slides it,
// and this file draws into the same #income-head / #income-body boxes. Nothing is fetched: it is drawn from `people` and
// `ledgerEntries` (app.js). The தலைக்கட்டு sheet itself (the next button) is untouched and still lists தலைக்கட்டு members only.
//
// The money controls reuse the sheet's own classes (.f-receipt, .f-santha-check, .santha-amount, .f-paid, note button), so app.js's
// scheduleSave() / santhaTicked(), the note popup and the receipt box all work on these rows exactly as on the sheet.
// People's details here are READ-ONLY, the addresses included (owner decision, 14 Dec: no address icons, no address popup on this page; the
// address is edited on the Members page). Loaded after income.js, before app.js. Styles: all-view.css.
//
// The header has a filter row (like the Ledger Sheet's). ONE set of boxes filters BOTH parts, so the தலைக்கட்டு tables and the Donors
// read as one continuous table: a row stays only if it matches every box. The bars count what is showing ("Table 2 - 5 members",
// "Donors - 3"), a table with nothing left loses its bar, and the bottom total ignores the filters (like the sheet's).

const ALL_VIEW = "all";

// [key, header text, px]. The table is much wider than the sheet's 1280px: it scrolls sideways inside its frame like the other tables.
// Between தலைக்கட்டு வரி and குறிப்பு come the payment columns, one per person tab (all-payments.js allPayCols: they change with the
// function's tabs and funds), so the columns are a function, not a constant.
const ALL_COLS_BEFORE_PAY = [
  ["sno", "S.No", 46], ["absent", "Ab.", 44], ["roll", "Roll No.", 60], ["name", "பெயர்", 220], ["nameEn", "English Name", 190],   // Ab. = absent for this function (absent.js), between S.No and Roll No. (owner, 26 Dec)
  ["place", "Home Address", 150], ["postal", "Postal Address", 130], ["mobile", "மொபைல் எண்", 140],
  ["santha", "தலைக்கட்டு வரி", 130],
];
const ALL_NOTE_COL = ["note", "குறிப்பு", 56];   // compact (owner, 14 Dec): the word needs ~39px + 12px padding, the note button 28px (33px zoomed)
// On a phone the three pinned columns (S.No, Roll No., பெயர்) must leave room for the payment columns: at 220px the name alone took 326 of the 340px frame at 390px
// wide and nothing else could be seen (14 Dec audit, owner-approved). The name box shows an ellipsis when it is cut; the full name is on the Members page.
const ALL_NAME_PHONE_PX = NAME_PHONE_PX;   // income.js: one phone width for the name column on every table
const allOnPhone = window.matchMedia("(max-width: 600px)");
// A function with தலைக்கட்டு switched off (tab-manage.js) has no தலைக்கட்டு வரி column.
const allColsBeforePay = () => ALL_COLS_BEFORE_PAY.filter((c) => !["santha", "absent"].includes(c[0]) || !headTaxOff(selectedFunctionId))
  .map((c) => (c[0] === "name" && allOnPhone.matches ? [c[0], c[1], ALL_NAME_PHONE_PX] : c));
// The tick columns (தலைக்கட்டு வரி and the fixed-price payment ones) get 26px more on a phone, so the bigger tick box (tick-phone.css) fits and is easy to hit
// (owner request, Heart Logic permission given). The one place the widths are made, so the table, the pinned offsets and the sums all follow.
const TICK_PHONE_EXTRA_PX = 26;
const isTickColumn = (key) => key === "santha" || (key.startsWith(PAY_COL_PREFIX) && isFixedKind(key.slice(PAY_COL_PREFIX.length)));
const roomForTick = (c) => (allOnPhone.matches && isTickColumn(c[0]) ? [c[0], c[1], c[2] + TICK_PHONE_EXTRA_PX] : c);
const allCols = () => [...allColsBeforePay(), ...allPayCols(), ALL_NOTE_COL].map(roomForTick);
allOnPhone.addEventListener("change", () => { if (incomeView === ALL_VIEW) renderAllView(); });   // a rotated phone or a resized window: widths and pinned offsets again

const allButtonHtml = () =>
  `<button type="button" class="members-toggle income-btn ${incomeView === ALL_VIEW ? "active" : ""}" data-income="${ALL_VIEW}">Overview</button>`;

const allCell = (p, field, value, extra = "") =>
  `<td><input type="text" class="cell-input" data-field="${field}" ${ariaLabelAttr(allCols().find((c) => c[0] === field)?.[1] ?? field, displayName(p))} value="${escapeHtml(value)}" readonly ${extra} /></td>`;

// The receipt box (receipt.js) reads .f-name / .f-place / .f-mobile from the ticked row. Here those boxes are the visible read-only
// ones with other classes, so the values are copied into hidden .f-* inputs in the S.No cell, fresh at the moment of the tick.
// There is no receipt-number column here: the number lives in a hidden .f-receipt (the receipt box writes it there and the row saves it).
function fillReceiptFields(tr) {
  const p = people.find((x) => x.id === tr.dataset.person);
  if (!p) return;
  const set = (cls, value) => { tr.querySelector(`.${cls}`).value = value ?? ""; };
  set("f-name", displayName(p));
  set("f-place", p.place);
  set("f-mobile", p.mobile);
}

// A donor never owes the head tax, so that cell is not left looking forgotten: one short red line, centred (owner request, 27 Dec; all-view.css .no-tax).
const NO_TAX_MARK = '<div class="santha-cell no-tax" role="img" aria-label="No head tax (donor)" title="Donors do not pay the head tax"><span></span></div>';
function allRowHtml(p, e) {
  const who = displayName(p), santhaAmount = currentSanthaAmount(), thal = isThalaikattu(p), noHeadTax = headTaxOff(selectedFunctionId);
  return `<tr data-person="${p.id}" class="all-row${p.avoid ? " row-avoided" : ""}${absentRowClass(e)}">
    <td><span>${p.member_no ?? ""}</span><input type="hidden" class="f-receipt" value="${escapeHtml(e.receipt_no || "")}" />
      <input type="hidden" class="f-name" /><input type="hidden" class="f-place" /><input type="hidden" class="f-mobile" /></td>
    ${noHeadTax ? "" : thal ? absentCellHtml(e, who) : '<td class="absent-cell"></td>'}   <!-- absent.js: only a தலைக்கட்டு person has the box; no column at all when the function has no head tax -->
    <td><span>${escapeHtml(String(rollText(p)))}</span></td>
    ${allCell(p, "name", p.name ?? "")}
    ${allCell(p, "name_en", p.name_en ?? "")}
    ${allCell(p, "place", p.place ?? "", `title="${escapeHtml(p.place ?? "")}"`)}
    <td><input type="text" class="postal-town" tabindex="-1" readonly ${ariaLabelAttr("Postal Address", who)} value="${escapeHtml(addrPlaceText(p.postal_address))}" title="${escapeHtml(addrPlaceText(p.postal_address))}" /></td>
    ${allCell(p, "mobile", formatMobile(p.mobile))}
    <td${noHeadTax ? " hidden" : ""}>${thal && !noHeadTax ? `<div class="santha-cell">
      <input type="checkbox" class="f-santha-check" ${ariaLabelAttr("தலைக்கட்டு வரி", who)} data-amount="${santhaAmount}" ${e.santha_checked ? "checked" : ""} ${e.absent ? 'disabled data-absent-off="1"' : ""} />
      <span class="santha-amount ${e.santha_checked ? "" : "faded"}">${formatRupees(santhaAmount)}</span>
      ${receiptIconButton(e.santha_checked, who)}
    </div>` : `${noHeadTax ? "" : NO_TAX_MARK}<input type="checkbox" class="f-santha-check" hidden disabled data-amount="${santhaAmount}" ${e.santha_checked ? "checked" : ""} />`}</td>
    ${allPayCols().map(([key]) => payCellHtml(p, key)).join("")}
    <td class="note-cell"><input type="hidden" class="f-paid" value="${escapeHtml(e.paid || "")}" />${noteButton(e.paid || "", who)}</td>
  </tr>`;
}

// The label is its own box so it can stay pinned in the middle of the visible part while the table scrolls sideways (all-view.css .all-bar-label).
const allBar = (cls, text) => `<tr class="${cls}"><td colspan="${allCols().length}"><span class="all-bar-label">${text}</span></td></tr>`;
const membersWord = (n) => `${n} member${n === 1 ? "" : "s"}`;

// The தலைக்கட்டு part: a "Table N - X members" bar above each family table, like the Members page.
function thalaikattuRowsHtml(list, entryOf) {
  const counts = {};
  list.forEach((p) => { counts[p.family_group] = (counts[p.family_group] || 0) + 1; });
  return list.map((p, i) => {
    const newTable = p.family_group != null && (i === 0 || p.family_group !== list[i - 1].family_group);
    return (newTable ? allBar("all-strip", `Table ${p.family_group} - ${membersWord(counts[p.family_group])}`) : "") + allRowHtml(p, entryOf(p));
  }).join("");
}

// ---------- Header filters ----------
// What is typed / chosen per column. Kept here (not read back from the boxes) so it survives a visit to another tab, when the header is redrawn.
const allFilters = {};
const ALL_NO_FILTER = ["note", "absent"];   // an icon: nothing to type
const ALL_SANTHA_CHOICES = [["", "அனைத்தும்"], ["paid", "செலுத்தியவர்"], ["unpaid", "செலுத்தாதவர்"]];

function allFilterCell([key, label]) {
  if (ALL_NO_FILTER.includes(key)) return "<td></td>";
  const aria = `aria-label="Filter by ${escapeHtml(label)}"`;
  if (isTickColumn(key)) {   // the two tick columns: all / paid / unpaid
    const options = ALL_SANTHA_CHOICES.map(([value, text]) => `<option value="${value}"${allFilters[key] === value ? " selected" : ""}>${text}</option>`).join("");
    return `<td><select class="filter-input" data-filter="${key}" ${aria}>${options}</select></td>`;
  }
  const numeric = key === "sno" || key === "mobile" || key.startsWith(PAY_COL_PREFIX) ? ' inputmode="numeric"' : "";
  return `<td><input type="text" class="filter-input" data-filter="${key}" placeholder="Filter" ${aria}${numeric} value="${escapeHtml(allFilters[key] || "")}" /></td>`;
}

const allText = (s) => String(s ?? "").toLowerCase();
const allSquash = (s) => allText(s).replace(/\s+/g, "");           // mobile numbers: spaces never matter

// A person stays when they pass every box that has something in it. Donors have no birth date, so a birth date filter drops them;
// they never pay தலைக்கட்டு வரி, so they are never "unpaid" (like the Dashboard's unpaid list), only "paid" if one was ticked.
function allRowMatches(p, e) {
  const f = allFilters, thal = isThalaikattu(p), noSantha = headTaxOff(selectedFunctionId);   // the hidden column's old filter must not hide rows
  const has = (key, text, clean = allText) => !f[key] || clean(text).includes(clean(f[key]).trim());
  // the two name boxes each find the Tamil or the English name (shared.js)
  return has("sno", p.member_no) && has("roll", rollText(p)) && nameFilterHits(f.name, p.name, p.name_en) && nameFilterHits(f.nameEn, p.name, p.name_en) &&
    has("place", p.place) && has("postal", Object.values(p.postal_address ?? {}).join(" ")) && has("mobile", formatMobile(p.mobile), allSquash) &&
    allPayCols().every(([key]) => { const kind = key.slice(PAY_COL_PREFIX.length), total = paymentTotal(p, kind); return isFixedKind(kind) ? payTickMatches(f[key], total) : has(key, total || ""); }) &&
    (noSantha || f.santha !== "paid" || !!e.santha_checked) && (noSantha || f.santha !== "unpaid" || (thal && !e.santha_checked && !e.absent));   // an absent person is not expected to pay
}

// A box changed: remember it and redraw the body (not the header, so the cursor stays). Typing is debounced; saves in flight are flushed first,
// because the redraw replaces the rows they came from (app.js, like the sheet's own filters).
const redrawAllFiltered = debounce(() => { flushPendingCellSaves(); renderAllView(); }, FILTER_DEBOUNCE_MS);
function onAllFilterChange(e) {
  const key = e.target.dataset?.filter;
  if (!key || incomeView !== ALL_VIEW) return;
  if ((allFilters[key] || "") === e.target.value) return;   // leaving a box fires "change" after the typing was already applied: a redraw then would throw away the cell the user just clicked (owner bug 9)
  allFilters[key] = e.target.value;
  redrawAllFiltered();
}
["input", "change"].forEach((type) => document.getElementById("income-head").addEventListener(type, onAllFilterChange));

// The footer of the screen on this tab: the sum of each money column (all-sums.js).
function updateAllTotal() {
  renderAllSums(allCols());
}

// Draws the rows. A text box that has the cursor (the user clicked a cell a moment after typing in a filter, before the redraw came) gets its cursor back in the new
// row: same person, same box, same place in the text. Only text boxes: a button or a popup that took the focus must keep it (owner bug 9).
function setAllBodyHtml(html) {
  const body = document.getElementById("income-body"), now = document.activeElement;
  const tr = now && body.contains(now) && now.matches('input:not([type="checkbox"]), textarea') ? now.closest("tr[data-person]") : null;
  const keep = tr && { person: tr.dataset.person, at: [...tr.querySelectorAll("input, textarea")].indexOf(now), from: now.selectionStart, to: now.selectionEnd };
  body.innerHTML = html;
  const back = keep && [...body.querySelectorAll("tr[data-person]")].find((row) => row.dataset.person === keep.person)?.querySelectorAll("input, textarea")[keep.at];
  if (!back || back.disabled) return;
  back.focus({ preventScroll: true });
  try { back.setSelectionRange(keep.from, keep.to); } catch { /* a box type without a caret */ }
}

function renderAllView() {
  if (incomeView !== ALL_VIEW) return;
  incomeLoadedFor = null;   // the body now holds this table, not the rows of any tab: income.js must draw a tab again when it is opened next (else tab -> All -> same tab kept showing All)
  const columns = allCols();
  const widths = columns.map((c) => c[2]);
  const cols = widths.map((w) => `<col style="width:${w}px">`).join("");
  document.getElementById("income-cols-head").innerHTML = cols;
  document.getElementById("income-cols-body").innerHTML = cols;
  const total = widths.reduce((a, b) => a + b, 0);
  document.querySelectorAll(".income-table").forEach((t) => { t.style.width = `${total}px`; });
  document.body.style.setProperty("--income-w", `${total + 3}px`);   // the cards around the tables (expenses.css)
  document.body.style.setProperty("--all-pin-1", `${widths[0]}px`);   // where the pinned columns stick (all-view.css): S.No, Roll No., பெயர்
  document.body.style.setProperty("--all-pin-2", `${widths[0] + widths[1]}px`);
  document.body.style.setProperty("--all-pin-3", `${widths[0] + widths[1] + widths[2]}px`);   // the name, when Ab. sits before it
  document.body.classList.toggle("all-pin4", columns[1][0] === "absent");   // four pinned columns instead of three (all-view.css)
  const head = document.getElementById("income-head");
  const signature = columns.map((c) => c[0]).join(",");
  if (!head.querySelector(".all-filter-row") || head.dataset.cols !== signature) {   // built once per visit (redrawing it on every keystroke would drop the cursor), and again when the columns change
    head.dataset.cols = signature;
    head.innerHTML = `<tr>${columns.map(([key, label]) => `<th class="ic-all-${key.replace(":", "-")}" title="${escapeHtml(label)}">${escapeHtml(label)}</th>`).join("")}</tr>` +
      `<tr class="filter-row all-filter-row">${columns.map(allFilterCell).join("")}</tr>`;
    window.attachFilterClear?.(head);   // filter-clear.js: the x and the highlighted border, like the other filter boxes
  }

  const entryMap = Object.fromEntries(ledgerEntries.map((e) => [e.person_id, e]));
  const entryOf = (p) => entryMap[p.id] || { receipt_no: "", santha_checked: false, paid: "" };
  const joined = peopleOfThisFunction();   // not the people who were added after this function
  const shown = (list) => list.filter((p) => allRowMatches(p, entryOf(p)));   // the header filters decide, for both parts alike
  const thalaikattu = shown(joined.filter(isThalaikattu)), donors = shown(joined.filter((p) => !isThalaikattu(p)));
  setAllBodyHtml(thalaikattuRowsHtml(thalaikattu, entryOf) +
    allBar("all-banner", `Donors - ${donors.length}`) + donors.map((p) => allRowHtml(p, entryOf(p))).join(""));
  document.getElementById("income-foot").innerHTML = "";
  updateAllTotal();
  ensureAllPayments();   // all-payments.js: what people paid in the other tabs, when not fetched for this function yet
}
