// The typed-lines tables of the accounts page: the extra வரவு tables (INCOME_KINDS, from ../income-categories.js:
// நன்கொடை, ஏலம், முந்தைய இருப்பு) and the செலவு table (EXPENSE_KIND, from ../expense-lines.js). Clicking one of
// their buttons shows a table of rows for the selected function, instead of the members sheet. These are lists the
// user adds to, so each row has its own id; rows are created in the browser and saved (debounced upsert) once they
// have something in them. Every kind picks its own columns. Income kinds share the income_entries table, told apart
// by income_entries.kind; செலவு has its own table (its `table`), so it has no kind. The names say "income" for
// historical reasons; it is one engine for all of them.
//
// Loaded BEFORE app.js: app.js calls incomeButtonsHtml()/expenseButtonHtml()/syncIncomeView() from updateSheetTitle().
// This file uses app.js globals (client, selectedFunctionId, setStatus, applySheetVisibility) only when its
// functions run, never at load time. Do not redeclare any global.

let incomeView = null;         // key of the kind on screen (null = none; the members sheet or செலவு shows instead)
let incomeRows = [];           // [{ id, date, name, nameEn, phone, amount, receipt, roll, note, saved }] for incomeLoadedFor
let incomeLoadedFor = null;    // "functionId|kind" the rows above belong to
let incomeFetchingKey = null;  // "functionId|kind" whose rows are being fetched right now (body.income-loading: entrance.css shows a skeleton, tab-slide.js waits)
const incomeSaveTimers = {};   // row id -> { timer, row, funcId, kind }: the debounced save still waiting

// What each column `field` (see income-categories.js) is: its input, its income_entries column, and how to read it.
const FIELD_TYPES = {
  date:   { type: "date",   db: "received_on", read: (v) => v,                      fromDb: (v) => v || "",           toDb: (v) => v || null },
  name:   { type: "text",   db: "name",        read: (v) => v.trim(),               fromDb: (v) => v,                  toDb: (v) => v },
  nameEn: { type: "text",   db: "name_en",     read: (v) => v.trim(),               fromDb: (v) => v,                  toDb: (v) => v },
  phone:  { type: "text",   db: "phone",       read: (v) => v.trim(),               fromDb: (v) => v,                  toDb: (v) => v, mode: "numeric" },
  amount: { type: "text",   db: "amount",      read: parseMoney,                   fromDb: (v) => Number(v),          toDb: (v) => v, mode: "numeric" },
  receipt:{ type: "text",   db: "receipt_no",   read: (v) => v.trim(),               fromDb: (v) => v || "",            toDb: (v) => v },   // இரசீது எண்; income_entries only
  roll:   { type: "text",   db: "roll_no",      read: (v) => v.trim(),               fromDb: (v) => v || "",            toDb: (v) => v },   // the person's Roll No.: what links a line to the All tab (all-payments.js)
  note:   { type: "text",   db: "note",        read: (v) => v.trim(),               fromDb: (v) => v || "",            toDb: (v) => v },
};
const INCOME_FIELDS = Object.keys(FIELD_TYPES);

// The fund collections the admin made (fund_collections table), every function's: [{ id, function_id, title }]. Each is one more tab
// of its own function and a table like நன்கொடை (fundKind, income-categories.js). A missing table (SQL not run yet) just means none.
let fundsList = [];
const fundsQuery = () => client.from("fund_collections").select("*").order("created_at");
async function loadFunds() {
  const { data, error } = await (takeEarly("funds") ?? fundsQuery());   // early-reads.js
  if (error) { console.warn("Fund collections not loaded:", error.message); return; }
  fundsList = data;
}
const fundKindsOf = (functionId) => fundsList.filter((x) => x.function_id === functionId).map(fundKind);

const lineKinds = () => [...INCOME_KINDS, ...fundsList.map(fundKind), EXPENSE_KIND];   // every table this engine can show
const lineTable = (k) => k.table || "income_entries";              // where a kind's lines are stored

const incomeKey = () => `${selectedFunctionId}|${incomeView}`;
const incomeKind = () => lineKinds().find((k) => k.key === incomeView);
const incomeRowIsEmpty = (r) => INCOME_FIELDS.every((f) => !r[f]);
const newIncomeRow = () => ({ id: crypto.randomUUID(), date: "", name: "", nameEn: "", phone: "", amount: 0, receipt: "", roll: "", note: "", saved: false });

// (one argument only: it is used as .map(lineButtonHtml), which would hand an index to a second one. The two செலவு copies use lineButtonWithClassHtml.)
const lineButtonWithClassHtml = (k, extraClass) =>
  `<button type="button" class="members-toggle income-btn${extraClass} ${incomeView === k.key ? "active" : ""}" data-income="${k.key}">${escapeHtml(k.label)}</button>`;
const lineButtonHtml = (k) => lineButtonWithClassHtml(k, "");

// The buttons after "வரவு:" (minus the tabs switched off for this function, tab-manage.js), then this function's fund collections.
// The tabs that close the வரவு row, in this order, right before செலவு (owner, 14 Dec): முந்தைய இருப்பு, then உண்டியல். Every other tab (and any fund tab) keeps its
// own order before them. Only this row is reordered; INCOME_KINDS keeps its order, which the Dashboard's totals and letters read.
const ENDING_TABS = ["carry-forward", "hundi"];
const endingRank = (k) => ENDING_TABS.indexOf(k.key);
const endTabsLast = (kinds) => [...kinds.filter((k) => endingRank(k) < 0), ...kinds.filter((k) => endingRank(k) >= 0).sort((x, y) => endingRank(x) - endingRank(y))];
const incomeButtonsHtml = () => endTabsLast([...visibleIncomeKinds(selectedFunctionId), ...fundKindsOf(selectedFunctionId)]).map(lineButtonHtml).join("");
const expenseButtonHtml = () => lineButtonWithClassHtml(EXPENSE_KIND, " expense-out");   // the செலவு button, on its own (hidden on a phone, tabs-menu.css)
// The same button again, as the LAST item of the tabs dropdown. Shown on a phone only (600px and narrower, owner, 30 Dec); everywhere else it is display: none.
// Both copies are .income-btn, so the one click handler and the "active" look (syncIncomeView) treat them alike.
const expenseMenuButtonHtml = () => lineButtonWithClassHtml(EXPENSE_KIND, " expense-in-menu");

// Called by app.js after every title render, and by setIncomeView.
function syncIncomeView() {
  if (incomeView && isFundKind(incomeView) && !fundKindsOf(selectedFunctionId).some((k) => k.key === incomeView)) {
    incomeView = null;   // a fund tab belongs to ONE function: another function was picked (or the fund was deleted), so leave it
    applySheetVisibility();
  }
  if (incomeView && hiddenKindsOf(selectedFunctionId).includes(incomeView)) {
    incomeView = null;   // a standard tab that is switched off for this function (tab-manage.js)
    applySheetVisibility();
  }
  if (!incomeView && headTaxOff(selectedFunctionId)) {   // no தலைக்கட்டு sheet for this function (tab-manage.js): All is the first tab
    incomeView = ALL_VIEW;
    applySheetVisibility();
  }
  playTabsEntrance();    // tab-manage.js: the tabs pop in one after another when a function is shown or a tab was added
  document.getElementById("income-card").classList.toggle("hidden", !incomeView);
  document.getElementById("income-thead-wrap").classList.toggle("hidden", !incomeView);
  document.body.classList.toggle("view-income", !!incomeView);
  document.body.classList.toggle("view-all", incomeView === ALL_VIEW);   // all-view.css
  document.querySelectorAll(".income-btn").forEach((b) => b.classList.toggle("active", b.dataset.income === incomeView));
  syncTabsMenuLabel();   // tabs-menu.js: the phone's one dropdown button shows the open tab (the highlights are set just above and in applySheetVisibility)
  syncIncomeLoading();
  if (incomeView === ALL_VIEW) { renderAllView(); refreshAllPayments(); return; }   // all-view.js draws the people already loaded; all-payments.js fetches what they paid in the other tabs
  if (incomeView && incomeLoadedFor !== incomeKey()) loadIncome();
}

// body.income-loading is derived from state, never set and forgotten: it is on exactly while the table on screen is the one being fetched,
// so switching away or to another table while a fetch is in flight can't leave it stuck.
function syncIncomeLoading() {
  document.body.classList.toggle("income-loading", !!incomeView && incomeFetchingKey === incomeKey());
}

// The tab the page opens on, once, when it first loads (owner request, 27 Dec): the Overview right after a login, then the tab the clerk was last on.
// A remembered tab that does not exist for this function (another function's fund, a tab switched off) is dropped by syncIncomeView, which runs next.
function startingIncomeView() {
  const saved = savedAccountsTab();
  if (!saved) return ALL_VIEW;
  if (saved === "sheet") return null;
  const keys = [ALL_VIEW, EXPENSE_KIND.key, ...INCOME_KINDS.map((k) => k.key), ...fundKindsOf(selectedFunctionId).map((k) => k.key)];
  return keys.includes(saved) ? saved : ALL_VIEW;
}

// Only one of members / செலவு / an income table is on screen at a time.
function setIncomeView(key) {
  incomeView = key;
  rememberAccountsTab(key);   // shared.js: a refresh opens this tab again
  applySheetVisibility();   // app.js
  syncIncomeView();
}

async function loadIncome() {
  const funcId = selectedFunctionId;
  const key = incomeKey();
  const k = incomeKind();
  incomeLoadedFor = key;
  incomeRows = [];
  incomeFetchingKey = key;
  flushPaySaves();       // all-payments.js: an amount typed a moment ago on the All tab must be stored before these rows are read
  syncIncomeLoading();   // before the empty render: the empty table stays behind the skeleton instead of flashing, then growing a row
  renderIncome();
  setStatus("income-status", "", false);
  if (!funcId || !k) { incomeFetchingKey = null; syncIncomeLoading(); return; }
  await whenSavesDone();   // shared.js: a line typed a moment ago (here or on the All tab) is stored before it is read back
  let query = client.from(lineTable(k)).select("*").eq("function_id", funcId);
  if (!k.table) query = query.eq("kind", k.key);   // income lines share one table, told apart by kind
  const { data, error } = await query.order("created_at").order("id");
  if (key !== incomeKey()) return;   // the user switched function or table while this was loading
  if (incomeFetchingKey === key) incomeFetchingKey = null;
  syncIncomeLoading();               // off before the real render below, so the slide (tab-slide.js) sees the finished table
  if (error) {
    incomeLoadedFor = null;          // try again the next time the view is synced
    setStatus("income-status", "Error loading: " + error.message, true);
    return;
  }
  incomeRows = data.map((r) => {
    const row = { ...newIncomeRow(), id: r.id, saved: true, savedReceipt: r.receipt_no ?? "" };   // savedReceipt: the number the database has (receipt-duplicate.js never asks about it again)
    k.columns.forEach((c) => { row[c.field] = FIELD_TYPES[c.field].fromDb(r[FIELD_TYPES[c.field].db]); });   // only this kind's columns exist in its table
    return row;
  });
  if (!incomeRows.length) incomeRows.push(newIncomeRow());   // a table with one empty row to type into
  renderIncome();
}

function renderIncomeTotal() {
  const total = incomeRows.reduce((sum, r) => sum + (r.amount || 0), 0);
  document.getElementById("income-total").textContent = formatRupees(total);
  document.getElementById("line-strip-total").textContent = formatRupees(total);   // the bottom strip, same number
}

const shownColumns = (k) => k.columns.filter((c) => !c.hidden);   // a `hidden` column (income-categories.js) is in the data and in every row, but not on screen

function incomeCell(col, row, rowNo) {
  const t = FIELD_TYPES[col.field];
  const value = col.field === "amount" ? (row.amount ? formatMoney(row.amount) : "") : row[col.field];   // an empty amount shows blank, not 0
  const extra = t.mode ? ` inputmode="${t.mode}"` : "";
  const placeholder = col.placeholder ? ` placeholder="${escapeHtml(col.placeholder)}"` : "";
  const autoDate = col.field === "date" && autoDateFunction(selectedFunctionId) ? " readonly" : "";   // money-rules.js rule 3: the app sets the day, nobody types it
  const input = `<input type="${t.type}" class="f-income" data-field="${col.field}" ${ariaLabelAttr(col.label, `row ${rowNo}`)} value="${escapeHtml(String(value))}"${extra}${placeholder}${autoDate} />`;
  // A table where a person pays (it has a receipt column) gets the receipt icon next to the money (receipt-icon.js).
  const withIcon = col.field === "amount" && incomeKind()?.columns.some((c) => c.field === "receipt");
  return `<td class="ic-${col.field}"${col.hidden ? ' hidden style="display:none"' : ""}>${withIcon ? `<div class="cell-flex">${input}${receiptIconButton(row.amount > 0, `row ${rowNo}`)}</div>` : input}</td>`;
}

// Literal pixel widths, like the members sheet (style.css, "Ledger Sheet table widths"): the header table (pinned in the stack) and
// the body table are two separate tables, so both get the SAME <col> widths and the same total and can never drift apart.
// The name column takes whatever is left of the 1280px the members sheet is wide; a kind with many columns just scrolls sideways.
const COL_PX = { date: 160, amount: 130, receipt: 120, roll: 90, phone: 150, nameEn: 220, note: 240 };
const SNO_PX = 70, DEL_PX = 50, TABLE_PX = 1280, NAME_MIN_PX = 240;
// A kind with `colWidths` (income-categories.js) names the px width of every column itself (S.No and the delete column stay as
// above), so its table can be narrower than the sheet. Without it the columns above apply and the name column takes the rest.
// On a phone the name column is NAME_PHONE_PX wide on EVERY table (the Overview's width too, all-view.js; owner request 22 Dec: as wide as the English
// Name), so that the name can stay pinned on the left (income-pin.css, all-view.css) with room left to scroll the rest. A rotated phone or a resized
// window draws the table again. The தலைக்கட்டு sheet is plain CSS, so it reads the same number from the custom property below (ledger-pin.css).
const NAME_PHONE_PX = 210;
document.documentElement.style.setProperty("--name-phone-px", `${NAME_PHONE_PX}px`);
// The S.No column is just as compact on a phone on EVERY table: the Overview's own 46px (all-view.js ALL_COLS_BEFORE_PAY; owner request 30 Dec, Heart Logic
// permission given). The தலைக்கட்டு sheet reads it from the property below (ledger-pin.css), like the name.
const SNO_PHONE_PX = 46;
document.documentElement.style.setProperty("--sno-phone-px", `${SNO_PHONE_PX}px`);
const incomeOnPhone = window.matchMedia("(max-width: 600px)");
function incomeColumnWidths(k) {
  const shown = shownColumns(k);
  let widths;
  if (k.colWidths) widths = [SNO_PX, ...shown.map((c) => k.colWidths[c.field]), DEL_PX];
  else {
    const others = SNO_PX + DEL_PX + shown.reduce((sum, c) => sum + (c.field === "name" ? 0 : COL_PX[c.field] || 0), 0);
    const name = Math.max(NAME_MIN_PX, TABLE_PX - others);
    widths = [SNO_PX, ...shown.map((c) => (c.field === "name" ? name : COL_PX[c.field] || 0)), DEL_PX];
  }
  const nameAt = shown.findIndex((c) => c.field === "name");
  if (nameAt >= 0 && incomeOnPhone.matches) widths[nameAt + 1] = NAME_PHONE_PX;
  if (incomeOnPhone.matches) widths[0] = SNO_PHONE_PX;
  return widths;
}

function renderIncome() {
  const k = incomeKind();
  if (!k) return;
  const widths = incomeColumnWidths(k);
  const cols = widths.map((w) => `<col style="width:${w}px">`).join("");
  document.getElementById("income-cols-head").innerHTML = cols;
  document.getElementById("income-cols-body").innerHTML = cols;
  const total = widths.reduce((a, b) => a + b, 0) + "px";
  document.querySelectorAll(".income-table").forEach((t) => { t.style.width = total; });
  document.body.style.setProperty("--income-w", `${widths.reduce((a, b) => a + b, 0) + 3}px`);   // the cards around the tables (expenses.css)
  document.getElementById("income-head").innerHTML =
    `<tr><th class="ic-sno">S.No</th>${shownColumns(k).map((c) => `<th class="ic-${c.field}">${c.label}</th>`).join("")}<th class="ic-del"></th></tr>`;
  document.getElementById("income-body").innerHTML = incomeRows.map((r, i) => `<tr data-id="${r.id}">
      <td class="ic-sno">${i + 1}</td>
      ${k.columns.map((c) => incomeCell(c, r, i + 1)).join("")}
      <td class="ic-del"><button type="button" class="income-del" title="நீக்கு" aria-label="Remove this row">&times;</button></td>
    </tr>`).join("");
  // The label sits under the first column that is not the date or the receipt number; the total sits under the தொகை column.
  const shown = shownColumns(k);
  const amountAt = shown.findIndex((c) => c.field === "amount");
  const labelAt = shown.findIndex((c) => !["date", "receipt"].includes(c.field));
  document.getElementById("income-foot").innerHTML = `<tr><td class="ic-sno"></td>${shown.map((c, i) =>
    i === labelAt ? `<td>${k.totalLabel}</td>` : i === amountAt ? `<td id="income-total">0</td>` : "<td></td>").join("")}<td></td></tr>`;
  document.getElementById("line-strip-label").textContent = k.totalLabel;   // "மொத்த உண்டியல்" ... in the bottom strip
  renderIncomeTotal();
}

incomeOnPhone.addEventListener("change", () => { if (incomeKind()) renderIncome(); });

// `row` is the row object itself (not looked up by id) so a save still finds it after the user switched table.
async function saveIncome(row, funcId, kindKey) {
  const k = lineKinds().find((x) => x.key === kindKey);
  const showing = incomeKey() === `${funcId}|${kindKey}`;
  const failKey = `line|${row.id}`;   // save-failures.js
  let error = null, clash = "";
  try {
    if (incomeRowIsEmpty(row)) {
      if (!row.saved) { markSaveOk(failKey); return; }   // nothing typed, nothing stored: nothing to do (and nothing left unsaved)
      ({ error } = await trackedSave(client.from(lineTable(k)).delete().eq("id", row.id)));
      if (!error) row.saved = false;   // the user cleared a stored row: it is gone, the empty row stays to type into
    } else {
      const payload = { id: row.id, function_id: funcId, updated_at: new Date().toISOString() };
      if (!k.table) payload.kind = k.key;
      k.columns.forEach((c) => { payload[FIELD_TYPES[c.field].db] = FIELD_TYPES[c.field].toDb(row[c.field]); });
      if ("receipt_no" in payload) {   // receipt-duplicate.js: a number another line anywhere in the project carries is left out (the rest of the line still saves)
        clash = await receiptWriteClash(payload.receipt_no, { dataset: { id: row.id } }, funcId, row.savedReceipt ?? "");
        if (clash) { delete payload.receipt_no; refuseTypedNumber(document.querySelector(`#income-body tr[data-id="${row.id}"] .f-income[data-field="receipt"]`), row.receipt, row.savedReceipt ?? ""); }
      }
      ({ error } = await trackedSave(client.from(lineTable(k)).upsert(payload, { onConflict: "id" })));
      if (!error) { row.saved = true; if ("receipt_no" in payload) row.savedReceipt = payload.receipt_no; }
    }
  } catch (networkError) {
    error = networkError;   // a dead network rejects instead of answering with an error: same message, same "not saved"
  }
  setStatus("income-status", error ? "Error saving: " + error.message : clash, !!(error || clash));
  const tr = document.querySelector(`#income-body tr[data-id="${row.id}"]`);
  if (error) { markSaveFailed(failKey, () => saveIncome(row, funcId, kindKey), tr, error); return; }
  markSaveOk(failKey, tr);
  if (!showing) return;
  if (!tr) return;
  tr.classList.add("row-saved");
  setTimeout(() => tr.classList.remove("row-saved"), ROW_SAVE_BLINK_MS);
}

// The debounced save of one line (the same timer whether the clerk typed or a receipt number arrived).
function queueIncomeSave(row, funcId, kind) {
  clearTimeout(incomeSaveTimers[row.id]?.timer);
  const timer = setTimeout(() => { delete incomeSaveTimers[row.id]; saveIncome(row, funcId, kind); }, SAVE_DEBOUNCE_MS);
  incomeSaveTimers[row.id] = { timer, row, funcId, kind };
}

// A line that has just got its first money takes the next receipt number (receipt-settings.js) once the money box is FINISHED (Enter or a click outside, owner 14 Dec), like ticking a member's தலைக்கட்டு வரி box.
// Only a tab that has a receipt column, only while the number box is empty, so a typed or cleared number is never overwritten.
// The shared counter answers a moment later (takeReceiptNumber waits for the database): meanwhile the clerk may have typed a number or cleared the money, and then the number goes back.
async function giveRowANumber(row, funcId, kind) {
  const boxOf = () => document.querySelector(`#income-body tr[data-id="${row.id}"] .f-income[data-field="receipt"]`);
  if (!boxOf() || row.receipt) return;
  const number = await takeReceiptNumber();   // "" when this device is not numbering, or the counter could not be reached
  if (!number) return;
  if (row.receipt || !(row.amount > 0)) return giveBackReceiptNumber(number);
  row.receipt = number;
  const box = boxOf();
  if (box) box.value = number;
  queueIncomeSave(row, funcId, kind);
}

// A number that is still on its way is remembered per line: the receipt icon (receipt-icon.js) waits for it, so the receipt box never opens empty
// when the icon is clicked right after the money is typed (that click is also what finishes the money box).
const numbersOnTheirWay = new Map();   // line id -> promise
const incomeNumberSettled = (rowId) => numbersOnTheirWay.get(rowId) ?? Promise.resolve();
function autoReceiptNumber(row, funcId, kind) {
  if (numbersOnTheirWay.has(row.id)) return numbersOnTheirWay.get(row.id);   // one number per line, however often the box is finished
  const job = giveRowANumber(row, funcId, kind).finally(() => numbersOnTheirWay.delete(row.id));
  numbersOnTheirWay.set(row.id, job);
  return job;
}

// money-rules.js: the first money of a line puts today in an empty தேதி box; money removed takes the receipt number (back to the counter) and the date away.
// From 2027 on (rule 3) every entry or change of the money puts today in the box, empty or not.
// A tab without a receipt or date column has no such box, so it skips that part.
function applyMoneyRules(row, hadMoney, tr) {
  const put = (field, value) => { const box = tr.querySelector(`.f-income[data-field="${field}"]`); if (box) { box.value = value; row[field] = value; } };
  if (row.amount > 0 && autoDateFunction(selectedFunctionId)) put("date", todayIso());
  if ((row.amount > 0) === hadMoney) return;
  if (row.amount > 0) { if (!row.date) put("date", todayIso()); return; }
  if (row.receipt) giveBackReceiptNumber(row.receipt);
  put("receipt", "");
  put("date", "");
}

document.getElementById("income-body").addEventListener("input", (e) => {
  const input = e.target.closest(".f-income");
  const row = input && incomeRows.find((r) => r.id === input.closest("tr").dataset.id);
  if (!row || !selectedFunctionId) return;
  if (input.dataset.field === "amount") filterWholeNumber(input);   // whole rupees only
  const hadMoney = row.amount > 0;
  row[input.dataset.field] = FIELD_TYPES[input.dataset.field].read(input.value);
  if (input.dataset.field === "amount") applyMoneyRules(row, hadMoney, input.closest("tr"));
  renderIncomeTotal();
  const funcId = selectedFunctionId;   // captured now: the save still goes to this function if the user switches
  const kind = incomeView;
  if (input.dataset.field === "amount") row.wantsNumber = row.amount > 0 && (row.wantsNumber || !hadMoney);   // first money typed: the number is taken when the box is finished (below), not on the first digit
  queueIncomeSave(row, funcId, kind);
});

// Tab hidden or closed (or the All tab about to read the payments) with a line still waiting on its debounce: save it now (see shared.js).
function flushIncomeSaves() {
  Object.values(incomeSaveTimers).forEach(({ timer, row, funcId, kind }) => {
    clearTimeout(timer);
    delete incomeSaveTimers[row.id];
    saveIncome(row, funcId, kind);
  });
}
registerLeaveSaver(flushIncomeSaves);

// The money box is finished (Enter or a click outside fires "change"): a line whose first money was typed now takes its receipt number.
document.getElementById("income-body").addEventListener("change", (e) => {
  const input = e.target.closest(".f-income");
  const row = input?.dataset.field === "amount" && incomeRows.find((r) => r.id === input.closest("tr").dataset.id);
  if (!row?.wantsNumber || !selectedFunctionId) return;
  row.wantsNumber = false;
  autoReceiptNumber(row, selectedFunctionId, incomeView).then(() => window.offerReceiptForNewMoney?.(row.id));   // receipt-icon.js: the box opens by itself, like a tick
});

// Like the members sheet: once the user leaves a phone box, show the number in groups (shared.js formatMobile).
document.getElementById("income-body").addEventListener("change", (e) => {
  const input = e.target.closest(".f-income");
  if (!input || input.dataset.field !== "phone") return;
  input.value = formatMobile(input.value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
});

// A donor who is also a member: when the பெயர் or English Name box is left and its text is exactly a member's name (Tamil, or English ignoring
// capitals), that member's mobile number is copied into the row's mobile box, replacing what was there. Only rows of a kind that
// has a mobile column (the two donation tabs). A copy, not a link: changing the number on the Members page later does not touch
// rows already filled. `people` is the member list app.js loaded.
function memberForName(text) {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  const byTamil = people.find((p) => (p.name || "").trim().toLowerCase() === t);
  if (byTamil) return byTamil;
  const byEnglish = people.filter((p) => (p.name_en || "").trim().toLowerCase() === t);
  return byEnglish.length === 1 ? byEnglish[0] : null;   // two members with the same English name: do not guess
}

document.getElementById("income-body").addEventListener("change", (e) => {
  const input = e.target.closest(".f-income");
  if (!input || !["name", "nameEn"].includes(input.dataset.field)) return;
  const phoneBox = input.closest("tr").querySelector('.f-income[data-field="phone"]');
  const member = phoneBox && memberForName(input.value);
  if (!member || !member.mobile) return;
  phoneBox.value = member.mobile;
  phoneBox.dispatchEvent(new Event("input", { bubbles: true }));   // stores it in the row and starts the save
});

// The amount box: plain digits while typing, Indian grouping when you leave (see shared.js).
document.getElementById("income-body").addEventListener("focusin", (e) => { if (e.target.dataset?.field === "amount") editMoneyBox(e.target); });
document.getElementById("income-body").addEventListener("focusout", (e) => { if (e.target.dataset?.field === "amount") showMoneyBox(e.target); });

document.getElementById("income-body").addEventListener("click", async (e) => {
  if (!e.target.closest(".income-del")) return;
  const row = incomeRows.find((r) => r.id === e.target.closest("tr").dataset.id);
  if (!row) return;
  if (!incomeRowIsEmpty(row)) {
    const rows = [["Name", row.name || row.nameEn], ["Amount", row.amount ? formatRupees(parseMoney(String(row.amount))) : ""]].filter(([, v]) => v);   // say WHICH line
    const sure = await askDialog({ title: "Remove this row?", message: "இந்த வரியை நீக்கவா?", rows, okText: "Remove", danger: true });   // ../confirm-dialog.js
    if (!sure || !incomeRows.includes(row)) return;   // cancelled, or the row went away while the box was open
  }
  clearTimeout(incomeSaveTimers[row.id]?.timer);
  delete incomeSaveTimers[row.id];
  incomeRows = incomeRows.filter((r) => r !== row);
  if (!incomeRows.length) incomeRows.push(newIncomeRow());
  renderIncome();
  if (!row.saved) return;
  const { error } = await client.from(lineTable(incomeKind())).delete().eq("id", row.id);
  if (error) {                          // still stored: reload so the screen shows the truth, then say why
    incomeLoadedFor = null;
    await loadIncome();
    setStatus("income-status", "Error removing: " + error.message, true);
  }
});

document.getElementById("income-add").addEventListener("click", () => {
  if (!selectedFunctionId || !incomeView) return;
  incomeRows.push(newIncomeRow());
  renderIncome();
  const firstInputs = document.querySelectorAll("#income-body tr:last-child .f-income");
  const toFocus = document.querySelector('#income-body tr:last-child .f-income[data-field="name"]') || firstInputs[0];   // the name, not a receipt number box that may come first
  if (toFocus) toFocus.focus();
});

document.getElementById("sheet-title").addEventListener("click", (e) => {
  const btn = e.target.closest(".income-btn");
  if (btn) setIncomeView(incomeView === btn.dataset.income ? null : btn.dataset.income);
});
