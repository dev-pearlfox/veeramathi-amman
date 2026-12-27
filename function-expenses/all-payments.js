// What each person paid in the OTHER வரவு tabs, on the All tab (all-view.js draws the table; this file owns the money side).
//
// The person tabs (திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை and every fund tab: PERSON_COLUMNS in ../income-categories.js) store lines in
// income_entries. A line belongs to a person when its Roll No. (income_entries.roll_no, typed in the tab or filled by the name list) is that
// person's Roll No. (shared.js rollText: 1001, D3 ...). So the All tab gets ONE amount column per such tab, both ways:
//   - a payment typed in a tab shows here (fetched each time the All tab opens, after any line still waiting on its debounce was saved);
//   - an amount typed here is saved to that tab: it updates the person's line, or creates one (name, English name and mobile filled in)
//     when there is none. With two or more lines the box shows their total and is read-only (change them in the tab).
//   - clearing the box sets the line's amount to 0; it never deletes a line (a receipt number or note may live on it).
//   - the receipt icon beside each amount (receipt-icon.js) opens the receipt box for that person's line in that tab (the first, when there are several: every
//     line is a receipt of its own and the box has arrows between them, receipt-carousel.js); the receipt number typed there is saved on the line
//     (income_entries.receipt_no), so it also shows in the tab.
// A tab of a FIXED price is not typed but ticked, like the தலைக்கட்டு வரி: the பௌர்ணமி / முடி காணிக்கை column is a tick box beside the price the admin set on the
//   Dashboard (functions.mudi_kanikai_amount, 201 until set). Ticking stores a line with that amount (and the next receipt number, receipt-settings.js) and
//   opens the receipt box; unticking sets the line to 0 (the line stays). Two or more lines in that tab: a ticked, locked box (change them in the tab).
// Nothing here touches the தலைக்கட்டு வரி (that is the ledger sheet's tick box).

const PAY_COL_PX = 140;   // an amount up to 99,99,999 fits; four of these keep the whole All table inside a 1920px screen
const FIXED_COL_PX = 112;   // a tick-box column (முடி காணிக்கை, see FIXED_PRICE_FIELD): tick 18 + price up to 5 digits + receipt icon 26 + gaps (owner, 14 Dec: compact)
const PAY_COL_PREFIX = "pay:";

// Tabs whose money is a fixed price, shown as a tick box: tab key -> [the functions column holding the price, price while that column is empty].
const FIXED_PRICE_FIELD = { pournami: ["mudi_kanikai_amount", 201] };
const isFixedKind = (kindKey) => kindKey in FIXED_PRICE_FIELD;
function fixedPrice(kindKey) {
  const [field, fallback] = FIXED_PRICE_FIELD[kindKey];
  return Number(functionsList.find((f) => f.id === selectedFunctionId)?.[field] ?? fallback);
}
// The column's filter box is "all / paid / unpaid" (like the தலைக்கட்டு வரி one): does a person who paid `total` in that tab pass it?
const payTickMatches = (filter, total) => !filter || (filter === "paid") === (total > 0);

// { funcId, rows: [{ id, kind, roll_no, amount, receipt_no, received_on }] of that function, byKey: "kind|roll" -> rows }: the last fetch.
let allPay = { funcId: null, rows: [], byKey: new Map() };
const allPaySaveTimers = {};   // "personId|kind" -> { timer, personId, kind, funcId, box }: the debounced save still waiting

// The tabs of the selected function that have a Roll No. column and are not switched off for it (tab-manage.js).
const payKinds = () => [...visibleIncomeKinds(selectedFunctionId), ...fundKindsOf(selectedFunctionId)].filter((k) => k.columns.some((c) => c.field === "roll"));
const allPayCols = () => payKinds().map((k) => [PAY_COL_PREFIX + k.key, k.label, FIXED_PRICE_FIELD[k.key] ? FIXED_COL_PX : PAY_COL_PX]);

const payRollKey = (roll) => String(roll ?? "").trim().toLowerCase();
const payMapKey = (kindKey, roll) => `${kindKey}|${payRollKey(roll)}`;
const paymentsOf = (person, kindKey) => (allPay.funcId === selectedFunctionId ? allPay.byKey.get(payMapKey(kindKey, rollText(person))) ?? [] : []);
const paymentTotal = (person, kindKey) => paymentsOf(person, kindKey).reduce((sum, r) => sum + Number(r.amount || 0), 0);

function setAllPayments(funcId, rows) {
  const byKey = new Map();
  rows.forEach((r) => {
    const key = payMapKey(r.kind, r.roll_no);
    byKey.set(key, [...(byKey.get(key) ?? []), r]);
  });
  allPay = { funcId, rows, byKey };
}

// One cell of the All table. A person with no Roll No. cannot be linked: an empty cell.
function payCellHtml(person, colKey) {
  const kindKey = colKey.slice(PAY_COL_PREFIX.length), roll = rollText(person);
  if (!roll) return "<td></td>";
  const lines = paymentsOf(person, kindKey), total = paymentTotal(person, kindKey);
  const label = payKinds().find((k) => k.key === kindKey)?.label ?? "";
  const many = lines.length > 1;
  if (isFixedKind(kindKey)) return fixedCellHtml(person, kindKey, label, lines, total);
  const readonly = many ? ` readonly title="${lines.length} payments: change them in the ${escapeHtml(label)} tab"` : "";
  const waiting = allPay.funcId !== selectedFunctionId ? " disabled" : "";   // not fetched yet (or could not be): nothing typed here could be matched to a line
  const icon = receiptIconButton(!waiting && total > 0, `${displayName(person)} (${label})`, ` data-pay-kind="${escapeHtml(kindKey)}"`);
  return `<td><div class="cell-flex pay-flex"><input type="text" class="pay-input${many ? " pay-many" : ""}" data-pay="${escapeHtml(kindKey)}" inputmode="numeric" ${ariaLabelAttr(label, displayName(person))} value="${total ? formatMoney(total) : ""}"${readonly}${waiting} />${icon}</div></td>`;
}

// The tick-box cell of a fixed-price tab: [tick] [price, faded until ticked] [receipt icon], the same look as the தலைக்கட்டு வரி cell.
function fixedCellHtml(person, kindKey, label, lines, total) {
  const price = fixedPrice(kindKey), many = lines.length > 1, paid = total > 0, waiting = allPay.funcId !== selectedFunctionId;
  const who = `${displayName(person)} (${label})`;
  const hint = many ? `${lines.length} payments: change them in the ${escapeHtml(label)} tab` : !price ? "Set the price on the Dashboard first (Admin)" : "";
  const off = waiting || many || !price;
  const icon = receiptIconButton(!waiting && paid, who, ` data-pay-kind="${escapeHtml(kindKey)}"`);
  return `<td><div class="santha-cell pay-flex"><input type="checkbox" class="pay-check${many ? " pay-many" : ""}" data-pay="${escapeHtml(kindKey)}" ${ariaLabelAttr(label, displayName(person))}${paid ? " checked" : ""}${off ? " disabled" : ""}${hint ? ` title="${escapeHtml(hint)}"` : ""} />` +
    `<span class="pay-fixed${paid ? "" : " faded"}">${formatRupees(paid ? total : price)}</span>${icon}</div></td>`;
}

// ---------- Fetching ----------
let allPayFetching = false;
let allPayFailedFor = null;   // the function whose last fetch failed: renderAllView does not retry it in a loop (opening the tab again does)

// renderAllView calls this: the cache belongs to another function (or none yet), so fetch it.
function ensureAllPayments() {
  if (allPay.funcId !== selectedFunctionId && allPayFailedFor !== selectedFunctionId) refreshAllPayments();
}

const paymentsQuery = (funcId) => client.from("income_entries").select("id, kind, roll_no, amount, receipt_no, received_on").eq("function_id", funcId).neq("roll_no", "");
async function refreshAllPayments() {
  const funcId = selectedFunctionId;
  if (!funcId || allPayFetching) return;
  allPayFetching = true;
  allPayFailedFor = null;
  try {
    flushIncomeSaves(); flushPaySaves();   // a line typed a moment ago in a tab / box here: stored first, so this read sees it
    await whenSavesDone();                 // shared.js
    if (!payKinds().length) { setAllPayments(funcId, []); return; }
    const { data, error } = await (takeEarly(`pay|${funcId}`) ?? paymentsQuery(funcId));   // early-reads.js
    if (funcId !== selectedFunctionId) return;   // another function was picked meanwhile
    if (error) { allPayFailedFor = funcId; const hint = /roll_no/.test(error.message) ? " Run migrate-roll-no.sql (step 1) in Supabase -> SQL Editor once, then reload." : "";
      setStatus("sheet-status", "Could not load what people paid in the other tabs: " + error.message + "." + hint, true); return; }
    setAllPayments(funcId, data);
  } finally {
    allPayFetching = false;
    if (incomeView === ALL_VIEW && !document.activeElement?.classList?.contains("pay-input")) renderAllView();   // not while a box is being typed in
  }
}

// ---------- Saving ----------
// One save after another per box: a second save must see the line the first one created, never create a twin.
const payQueues = {};
// A new line keeps ONE id until it is saved, so a retry (after a reply that never arrived) updates that line and can never make a twin.
const payLineIds = {};
const payLineId = (personId, kindKey) => (payLineIds[`${personId}|${kindKey}`] ??= crypto.randomUUID());
const payFailKey = (personId, kindKey) => `pay|${personId}|${kindKey}`;   // save-failures.js
// The retry re-reads what is in the box now (it may have been typed over since), else the text that failed.
const payRetry = (personId, kindKey, funcId, text, takeNumber) => () => savePayment(personId, kindKey, funcId,
  document.querySelector(`#income-body tr[data-person="${personId}"] [data-pay="${kindKey}"]`)?.value ?? text, takeNumber);
function savePayment(personId, kindKey, funcId, text, takeNumber = true) {
  const key = `${personId}|${kindKey}`;
  payQueues[key] = (payQueues[key] ?? Promise.resolve())
    .then(() => storePayment(personId, kindKey, funcId, text, takeNumber))
    .catch((e) => {
      setStatus("sheet-status", "Error saving: " + (e?.message ?? e), true);
      markSaveFailed(payFailKey(personId, kindKey), payRetry(personId, kindKey, funcId, text, takeNumber), null, e);
    });
  return payQueues[key];
}

// takeNumber false: typed money is stored WITHOUT a receipt number; the number follows when the box is finished (giveLineANumber).
async function storePayment(personId, kindKey, funcId, text, takeNumber = true) {
  const person = people.find((p) => p.id === personId);
  if (!person || allPay.funcId !== funcId) return;
  const amount = parseMoney(text), lines = paymentsOf(person, kindKey);
  if (lines.length > 1) return;   // the box is read-only then; nothing to save
  const stamp = new Date().toISOString();
  let error = null, receiptNo = "";
  let removedNumber = "";   // the number of money that was taken away (money-rules.js): goes back to the counter once that is saved
  if (lines.length === 1) {
    const line = lines[0], hadMoney = Number(line.amount) > 0;
    if (Number(line.amount) === amount) { markSaveOk(payFailKey(personId, kindKey)); return; }
    receiptNo = !takeNumber || hadMoney || line.receipt_no ? "" : await takeReceiptNumber();   // the line's first money and no number yet: the next receipt number (receipt-settings.js)
    const removed = amount <= 0 && hadMoney;   // money removed: the line keeps its row, but its receipt number and date go (money-rules.js)
    const changes = { amount, updated_at: stamp, ...(receiptNo && { receipt_no: receiptNo }),
      ...(removed && { receipt_no: "", received_on: null }), ...(amount > 0 && (autoDateFunction(funcId) || (!hadMoney && !line.received_on)) && { received_on: todayIso() }) };   // money-rules.js rules 2 and 3
    ({ error } = await trackedSave(client.from("income_entries").update(changes).eq("id", line.id)));
    if (!error) { removedNumber = removed ? line.receipt_no ?? "" : ""; Object.assign(line, { amount }, "receipt_no" in changes && { receipt_no: changes.receipt_no }, "received_on" in changes && { received_on: changes.received_on }); }
  } else if (amount > 0) {
    receiptNo = takeNumber ? await takeReceiptNumber() : "";
    const line = { id: payLineId(personId, kindKey), function_id: funcId, kind: kindKey, roll_no: String(rollText(person)), name: person.name ?? "", name_en: person.name_en ?? "", phone: person.mobile ?? "", amount, ...(receiptNo && { receipt_no: receiptNo }), received_on: todayIso(), updated_at: stamp };
    ({ error } = await trackedSave(client.from("income_entries").upsert(line, { onConflict: "id" })));
    if (!error) {
      const key = payMapKey(kindKey, line.roll_no);
      allPay.byKey.set(key, [{ id: line.id, kind: kindKey, roll_no: line.roll_no, amount, receipt_no: receiptNo, received_on: line.received_on }]);
      allPay.rows.push(allPay.byKey.get(key)[0]);
    }
  } else { markSaveOk(payFailKey(personId, kindKey)); return; }   // nothing typed, nothing stored
  if (error && receiptNo) giveBackReceiptNumber(receiptNo);   // not saved, so that number was not used
  setStatus("sheet-status", error ? "Error saving: " + error.message : "", !!error);
  if (error) { markSaveFailed(payFailKey(personId, kindKey), payRetry(personId, kindKey, funcId, text, takeNumber), null, error); return; }
  markSaveOk(payFailKey(personId, kindKey));
  if (removedNumber) giveBackReceiptNumber(removedNumber);
  delete payLineIds[`${personId}|${kindKey}`];
  if (incomeView === ALL_VIEW && funcId === selectedFunctionId) updateAllTotal();   // all-sums.js: the column's sum in the footer
  incomeLoadedFor = null;   // income.js: that tab must read its lines again the next time it is opened
  const tr = document.querySelector(`#income-body tr[data-person="${personId}"]`);
  if (!tr) return;
  tr.classList.add("row-saved");
  setTimeout(() => tr.classList.remove("row-saved"), ROW_SAVE_BLINK_MS);
}

function schedulePaySave(box) {
  const personId = box.closest("tr").dataset.person, kind = box.dataset.pay, key = `${personId}|${kind}`;
  clearTimeout(allPaySaveTimers[key]?.timer);
  const job = { personId, kind, funcId: selectedFunctionId, box };
  job.timer = setTimeout(() => { delete allPaySaveTimers[key]; savePayment(personId, kind, job.funcId, box.value, false); }, SAVE_DEBOUNCE_MS);
  allPaySaveTimers[key] = job;
}

function flushPaySaves() {
  Object.entries(allPaySaveTimers).forEach(([key, job]) => {
    clearTimeout(job.timer);
    delete allPaySaveTimers[key];
    savePayment(job.personId, job.kind, job.funcId, job.box.value, false);   // money only: a number is taken when the box is finished
  });
}
registerLeaveSaver(flushPaySaves);

// ---------- The receipt number of typed money ----------
// Owner, 14 Dec: the number is taken when the money is FINISHED (Enter or a click outside = the box's change event), never while it is being typed:
// typing 3, pausing, then 00 must not hand out a number for 3. Only a box that started empty and without a number asks for one, as before: editing
// the money of a line that was already paid (old lines may have no number) takes none.
const payWantsNumber = new Map();   // "personId|kind" -> true while the current typing started from an empty, number-less line
const payBefore = new Map();   // "personId|kind" -> the line as it was when that typing began (null = no line yet): what Cancel in the receipt box goes back to
function noteTypingStart(box) {
  const key = `${box.closest("tr").dataset.person}|${box.dataset.pay}`;
  if (payWantsNumber.has(key)) return;
  const person = people.find((p) => p.id === box.closest("tr").dataset.person), lines = person ? paymentsOf(person, box.dataset.pay) : [];
  payWantsNumber.set(key, lines.length <= 1 && !(paymentTotal(person, box.dataset.pay) > 0) && !lines[0]?.receipt_no);
  payBefore.set(key, lines[0] ? { ...lines[0] } : null);
}

async function giveLineANumber(personId, kindKey, funcId) {
  const person = people.find((p) => p.id === personId), lines = person && allPay.funcId === funcId ? paymentsOf(person, kindKey) : [];
  if (lines.length !== 1 || !(Number(lines[0].amount) > 0) || lines[0].receipt_no) return;
  const line = lines[0], number = await takeReceiptNumber();   // "" when this device is not numbering, or the counter could not be reached
  if (!number) return;
  if (line.receipt_no || !(Number(line.amount) > 0)) return giveBackReceiptNumber(number);   // typed by hand, or the money was cleared, meanwhile
  const { error } = await trackedSave(client.from("income_entries").update({ receipt_no: number, updated_at: new Date().toISOString() }).eq("id", line.id));
  if (error) { giveBackReceiptNumber(number); setStatus("sheet-status", "Error saving the receipt number: " + error.message, true); return; }
  line.receipt_no = number;
  incomeLoadedFor = null;   // income.js: that tab shows the number the next time it is opened
}

// The box was finished: store the money (if its pause has not run yet), then give the line its number, in the same queue as every save of that box,
// so the receipt icon (openPaymentReceipt waits for this queue) opens the box with the number in it.
function finishPayBox(box) {
  const personId = box.closest("tr").dataset.person, kindKey = box.dataset.pay, key = `${personId}|${kindKey}`, funcId = selectedFunctionId;
  const wants = payWantsNumber.get(key), before = payBefore.get(key) ?? null;
  payWantsNumber.delete(key);
  payBefore.delete(key);
  const waiting = allPaySaveTimers[key];
  if (waiting) { clearTimeout(waiting.timer); delete allPaySaveTimers[key]; savePayment(personId, kindKey, waiting.funcId, box.value, false); }
  if (!wants) return;
  payQueues[key] = (payQueues[key] ?? Promise.resolve()).then(() => giveLineANumber(personId, kindKey, funcId))
    .catch((e) => setStatus("sheet-status", "Error saving the receipt number: " + (e?.message ?? e), true));
  // The first money of the line is finished: the receipt box opens by itself, like a tick does (owner request 30 Dec, "Warning: Heart Logic" given).
  // Cancel in it takes this money back (undoPaymentTick). Nothing opens when the money was cleared again, or for a line that already had money.
  payQueues[key].then(() => openPaymentReceipt(personId, kindKey, () => undoPaymentTick(personId, kindKey, funcId, before)));
}

// ---------- The boxes ----------
const allPayBody = document.getElementById("income-body");
allPayBody.addEventListener("input", (e) => {
  const box = e.target.closest?.(".pay-input");
  if (!box || incomeView !== ALL_VIEW || box.readOnly) return;
  filterWholeNumber(box);   // whole rupees only
  noteTypingStart(box);
  schedulePaySave(box);
  setReceiptIcon(box.parentElement.querySelector(".receipt-btn"), parseMoney(box.value) > 0);   // the icon follows at once (the line is stored by the time it is clicked)
});
allPayBody.addEventListener("focusin", (e) => {
  if (!e.target.classList?.contains("pay-input")) return;
  const visit = `${e.target.closest("tr").dataset.person}|${e.target.dataset.pay}`;
  payWantsNumber.delete(visit);   // a new visit to the box: what an earlier, unfinished one noted is forgotten
  payBefore.delete(visit);
  editMoneyBox(e.target);
});
allPayBody.addEventListener("change", (e) => {
  const box = e.target.closest?.(".pay-input");
  if (box && incomeView === ALL_VIEW && !box.readOnly) finishPayBox(box);
});    // plain digits while typing
allPayBody.addEventListener("focusout", (e) => { if (e.target.classList?.contains("pay-input")) showMoneyBox(e.target); });   // grouped when left

// ---------- The receipt icon ----------
// receipt.js reads a row of an income tab: .f-income inputs and a data-id. This builds such a row (never put on the page) from the person and
// their one line, so the receipt box works unchanged; it names its tab in data-pay-kind (receipt-icon.js incomeReceiptDetails reads that).
function payReceiptRow(person, kindKey, line) {
  const tr = document.createElement("tr");
  tr.dataset.id = line.id;
  tr.dataset.person = person.id;   // receipt-set.js: whose other receipts to offer beside this one
  tr.dataset.payKind = kindKey;
  const fields = [["name", displayName(person)], ["nameEn", person.name_en], ["phone", person.mobile], ["amount", line.amount], ["receipt", line.receipt_no], ["date", line.received_on]];
  tr.innerHTML = fields.map(([name, value]) => `<td><input class="f-income" data-field="${name}" value="${escapeHtml(String(value ?? ""))}" /></td>`).join("");
  tr.querySelector('[data-field="receipt"]').addEventListener("input", (e) => savePayReceipt(line, e.target.value.trim()));   // receipt.js types the number here
  return tr;
}

// One update after another per line, so the last number typed is the one that stays.
function savePayReceipt(line, number) {
  const funcId = selectedFunctionId;
  line.savedReceipt ??= line.receipt_no ?? "";   // the number the database has: the first time, what the line came with
  line.receipt_no = number;
  const key = `receipt|${line.id}`;
  payQueues[key] = (payQueues[key] ?? Promise.resolve()).then(async () => {
    const clash = await receiptWriteClash(number, { dataset: { id: line.id } }, funcId, line.savedReceipt);   // receipt-duplicate.js: a number used anywhere in the project is not saved
    if (clash) { line.receipt_no = line.savedReceipt; return setStatus("sheet-status", clash, true); }   // (the box itself shows the note and holds its buttons)
    const { error } = await trackedSave(client.from("income_entries").update({ receipt_no: number, updated_at: new Date().toISOString() }).eq("id", line.id));
    setStatus("sheet-status", error ? "Error saving the receipt number: " + error.message : "", !!error);
    if (!error) { line.savedReceipt = number; incomeLoadedFor = null; }   // the tab shows the number the next time it is opened
  }).catch((e) => setStatus("sheet-status", "Error saving the receipt number: " + (e?.message ?? e), true));
}

// Opens the receipt box of a person's paid line in a tab (the first one when there are several; the arrows in the box reach the others, receipt-carousel.js),
// once everything typed or ticked a moment ago is stored (so the box shows it and its receipt number).
async function openPaymentReceipt(personId, kindKey, undo = null) {
  const funcId = selectedFunctionId;
  flushPaySaves();
  await (payQueues[`${personId}|${kindKey}`] ?? Promise.resolve());
  const person = people.find((p) => p.id === personId), lines = person ? paymentsOf(person, kindKey) : [];
  if (funcId !== selectedFunctionId || !(Number(lines[0]?.amount) > 0)) return;
  openReceiptBox(payReceiptRow(person, kindKey, lines[0]), undo);
}

allPayBody.addEventListener("click", (e) => {
  const button = e.target.closest?.(".receipt-btn[data-pay-kind]");
  if (!button || button.disabled || incomeView !== ALL_VIEW) return;
  openPaymentReceipt(button.closest("tr").dataset.person, button.dataset.payKind);
});

// A fixed-price tick box (பௌர்ணமி / முடி காணிக்கை) was ticked or unticked: the price is stored (or 0), the icon follows, and a tick opens the receipt box, like the தலைக்கட்டு வரி.
allPayBody.addEventListener("change", (e) => {
  const box = e.target.closest?.(".pay-check");
  if (!box || incomeView !== ALL_VIEW) return;
  const cell = box.closest(".pay-flex"), personId = box.closest("tr").dataset.person, kindKey = box.dataset.pay;
  cell.querySelector(".pay-fixed").classList.toggle("faded", !box.checked);
  setReceiptIcon(cell.querySelector(".receipt-btn"), box.checked);
  const person = people.find((p) => p.id === personId), before = person && paymentsOf(person, kindKey)[0], lineBefore = before ? { ...before } : null;   // the line as it was before this tick
  savePayment(personId, kindKey, selectedFunctionId, box.checked ? String(fixedPrice(kindKey)) : "");
  if (box.checked) openPaymentReceipt(personId, kindKey, () => undoPaymentTick(personId, kindKey, selectedFunctionId, lineBefore));
});

// Cancel in the receipt box after a tick: a line this tick created is deleted; a line that was already there (ticked before, then unticked) goes back to 0 with the number it had.
// The number the counter handed out goes back to the counter. Queued after the tick's own save, so it sees the line that save made.
function undoPaymentTick(personId, kindKey, funcId, lineBefore) {
  const key = `${personId}|${kindKey}`;
  payQueues[key] = (payQueues[key] ?? Promise.resolve()).then(async () => {
    const person = people.find((p) => p.id === personId), line = person && allPay.funcId === funcId ? paymentsOf(person, kindKey)[0] : null;
    if (!line) return;
    const keptNumber = lineBefore?.receipt_no ?? "", takenNumber = keptNumber ? "" : (line.receipt_no ?? "");
    let error;
    if (!lineBefore) {
      ({ error } = await trackedSave(client.from("income_entries").delete().eq("id", line.id)));
      if (!error) setAllPayments(funcId, allPay.rows.filter((r) => r.id !== line.id));
    } else {
      ({ error } = await trackedSave(client.from("income_entries").update({ amount: 0, receipt_no: keptNumber, received_on: lineBefore.received_on ?? null, updated_at: new Date().toISOString() }).eq("id", line.id)));
      if (!error) { line.amount = 0; line.receipt_no = keptNumber; line.received_on = lineBefore.received_on ?? null; }
    }
    setStatus("sheet-status", error ? "Error taking the payment back: " + error.message : "", !!error);
    if (error) return;
    if (takenNumber) giveBackReceiptNumber(takenNumber);
    incomeLoadedFor = null;
    if (incomeView === ALL_VIEW && allPay.funcId === funcId) renderAllView();
  }).catch((e) => setStatus("sheet-status", "Error taking the payment back: " + (e?.message ?? e), true));
}
