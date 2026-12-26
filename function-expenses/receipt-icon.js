// The receipt icon next to the money, on every table where a PERSON pays: the தலைக்கட்டு sheet, the All tab (the head-tax cell and each payment
// box, all-payments.js) and the donation tabs that have a receipt column (the தொகை cell). It starts FADED and switched off; once the money is in (the tick ball is
// ticked, or a donation amount is typed) it turns coloured, and a click on it opens the receipt box (receipt.js): the picture, WhatsApp,
// Print, Save. Unticking, or clearing the amount, fades it again. Tabs about no person (உண்டியல், பௌர்ணமி ...) have no icon.
// Loaded after receipt.js, before income.js / app.js. Styles: receipt-icon.css.

// A torn-edge receipt with a rupee sign on it (the rupee is what tells it apart from the note icon, sheet-note.js).
const RECEIPT_ICON_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="receipt-paper" d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 6.5h6M9 9.5h6M9 6.5h1a3 3 0 0 1 0 6H9l4.5 4"/></svg>';

const receiptIconButton = (on, who, extraAttrs = "") =>
  `<button type="button" class="receipt-btn"${extraAttrs} ${on ? "" : "disabled"} title="${on ? "View receipt" : "Receipt (available once paid)"}" aria-label="Receipt of ${escapeHtml(who)}">${RECEIPT_ICON_SVG}</button>`;

function setReceiptIcon(button, on) {
  button.disabled = !on;
  button.title = on ? "View receipt" : "Receipt (available once paid)";
}

const incomeAmountOf = (tr) => Number((tr.querySelector('.f-income[data-field="amount"]')?.value ?? "").replace(/\D/g, ""));

// Switch a row's icon on or off from what the row says now. The tick ball decides on the sheet and the All tab, the amount in a donation row.
function syncReceiptIcon(tr) {
  const button = tr?.querySelector(".receipt-btn");
  if (!button) return;
  const tick = tr.querySelector(".f-santha-check");
  const on = tick ? tick.checked : incomeAmountOf(tr) > 0;
  setReceiptIcon(button, on);
}

// The person a donation line belongs to, so its receipt prints what the head-tax receipt prints: the person's name (displayName: Tamil, else English), place and
// mobile (the line's own phone only when Members has none) from the Members list, not the text copies on the line (owner request 27 Dec, "Warning: Heart Logic" given: Members holds THE standard name and address).
// A donation line has no address of its own (income_entries has none); it is linked to its person by the Roll No. (1001, D3 ...), and the All tab's payment row
// (all-payments.js payReceiptRow) names its person itself (data-person). No Roll No. or no such person: null, and the receipt keeps the line's own typed name and an empty address.
function incomePersonOf(tr, rollTyped) {
  const roll = rollTyped || incomeRows.find((row) => row.id === tr.dataset.id)?.roll || "";
  if (tr.dataset.person) return people.find((p) => p.id === tr.dataset.person) ?? null;
  return roll ? people.find((p) => payRollKey(rollText(p)) === payRollKey(roll)) ?? null : null;   // the same match the All tab uses (all-payments.js)
}

// The receipt's details for a donation row (a head-tax row is read by receipt.js itself).
function incomeReceiptDetails(tr) {
  const value = (field) => tr.querySelector(`.f-income[data-field="${field}"]`)?.value.trim() ?? "";
  const [y, m, d] = value("date").split("-");
  const person = incomePersonOf(tr, value("roll"));
  const details = {
    name: (person && displayName(person)) || value("name") || value("nameEn"), place: person?.place ?? "", mobile: (person?.mobile || value("phone")).replace(/\s+/g, ""),   // the Members number, else the one typed on the line
    amount: incomeAmountOf(tr), receipt: value("receipt"), title: (tr.dataset.payKind ? lineKinds().find((k) => k.key === tr.dataset.payKind) : incomeKind())?.label ?? "",   // an All tab payment row (all-payments.js) names its own tab
  };
  if (y && m && d) details.date = `${d}/${m}/${y}`;   // the date typed in the row; otherwise receipt.js uses today
  return details;
}

document.addEventListener("click", async (e) => {
  const button = e.target.closest(".receipt-btn");
  if (!button || button.disabled || button.dataset.payKind) return;   // the All tab's payment icons are opened by all-payments.js
  const tr = button.closest("tr");
  if (tr.classList.contains("all-row")) fillReceiptFields(tr);   // all-view.js: the hidden .f-name / .f-place / .f-mobile the box reads
  if (tr.dataset.id) await incomeNumberSettled(tr.dataset.id);   // income.js: the line's receipt number may still be coming from the counter
  openReceiptBox(tr);
});

// The first money of a line was finished (and its receipt number given): open the receipt box by itself, like a tick does (owner request 30 Dec,
// "Warning: Heart Logic" given). Cancel in the box takes the money back: the amount box is emptied the way a person would, so income.js's own rules run (the number goes
// back to the counter, the date goes, the line is saved). A tab without a receipt icon (செலவு) opens nothing. The row is found again by its id: it may have been drawn again.
const incomeAmountBoxOf = (id) => document.querySelector(`#income-body tr[data-id="${id}"] .f-income[data-field="amount"]`);
function offerReceiptForNewMoney(rowId) {
  const box = incomeAmountBoxOf(rowId), tr = box?.closest("tr");
  if (!tr || !tr.querySelector(".receipt-btn") || !(incomeAmountOf(tr) > 0)) return;
  openReceiptBox(tr, () => {
    const live = incomeAmountBoxOf(rowId);
    if (!live) return;
    live.value = "";
    live.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
window.offerReceiptForNewMoney = offerReceiptForNewMoney;

// Typing in a donation row's தொகை box: the icon follows at once (income.js saves the row by itself).
document.getElementById("income-body").addEventListener("input", (e) => {
  if (e.target.matches('.f-income[data-field="amount"]')) syncReceiptIcon(e.target.closest("tr"));
});
