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

// The receipt's details for a donation row (a head-tax row is read by receipt.js itself). The name is the Tamil one, else the English one.
function incomeReceiptDetails(tr) {
  const value = (field) => tr.querySelector(`.f-income[data-field="${field}"]`)?.value.trim() ?? "";
  const [y, m, d] = value("date").split("-");
  const details = {
    name: value("name") || value("nameEn"), place: "", mobile: value("phone").replace(/\s+/g, ""),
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

// Typing in a donation row's தொகை box: the icon follows at once (income.js saves the row by itself).
document.getElementById("income-body").addEventListener("input", (e) => {
  if (e.target.matches('.f-income[data-field="amount"]')) syncReceiptIcon(e.target.closest("tr"));
});
