// The A4 sheet (owner request 25 Dec): four receipt pictures on one A4 page, printed for the paper file. Each receipt is printed TWICE, side by side,
// one row per receipt: "கோவில் நிர்வாகம் நகல்" (left) and "உறுப்பினர் நகல்" (right). The labels are drawn only for this print (receipt-image.js: copyLabel);
// the picture that is stored, sent on WhatsApp or seen in Admin never has one.
//   - "Add to A4 sheet" puts the receipt in the box into a small waiting tray (up to 2: one sheet). It can be a different person each time.
//     The tray is kept in the page's memory only: closing or reloading the tab empties it. Adding counts as handing the receipt out (like Print):
//     the picture is saved and Cancel turns into Close, so a payment can never be taken back while its receipt waits for paper.
//   - "Print A4 sheet" prints the waiting receipts (one or two) and empties the tray.
// receipt.js calls receiptSheet.sync() whenever the box shows a receipt or its number changes; without this file the box works as before.
// Needs receipt.js's box and state (receiptBox, receiptData, receiptRow, receiptHandedOut, keepReceiptCopy, syncCancelButton, setReceiptStatus)
// and renderReceiptBlob (receipt-image.js). Styles and the A4 page: receipt-sheet.css.

const SHEET_MAX = 2;   // receipts per sheet: two rows, each row the Kovil copy and the member copy
const COPY_LABELS = ["கோவில் நிர்வாகம் நகல்", "உறுப்பினர் நகல்"];
const sheetTray = [];   // [{ row, data }]: the receipts waiting; data is a copy of the details as they were when added

const sheetEl = (id) => receiptBox.querySelector(`#${id}`);
// The open receipt's place in the tray: the same row, or the same receipt number (a table that was redrawn has new rows).
const sheetIndexOpen = () => sheetTray.findIndex((it) => it.row === receiptRow || (receiptData.receipt && it.data.receipt === receiptData.receipt));

function buildSheetRow() {
  receiptBox.querySelector(".receipt-actions").insertAdjacentHTML("beforebegin", `<div class="receipt-sheet">
    <span class="receipt-sheet-note" id="sheet-note" role="status" aria-live="polite"></span>
    <button type="button" id="sheet-add" class="secondary"></button>
    <button type="button" id="sheet-print" class="secondary">Print A4 sheet</button>
  </div>`);
  sheetEl("sheet-add").addEventListener("click", addToSheet);
  sheetEl("sheet-print").addEventListener("click", printReceiptSheet);
}

function syncReceiptSheet() {
  if (!receiptBox || !receiptData) return;
  if (!sheetEl("sheet-add")) buildSheetRow();
  const at = sheetIndexOpen(), full = at < 0 && sheetTray.length >= SHEET_MAX;
  sheetEl("sheet-add").textContent = at >= 0 ? "Remove from A4 sheet" : "Add to A4 sheet";
  sheetEl("sheet-add").disabled = at < 0 && (!receiptData.receipt || receiptNumberTaken || full);   // taking one out is always allowed
  sheetEl("sheet-print").disabled = !sheetTray.length;
  sheetEl("sheet-print").textContent = sheetTray.length ? `Print A4 sheet (${sheetTray.length})` : "Print A4 sheet";
  sheetEl("sheet-note").textContent = full ? "The A4 sheet is full. Print it first." : sheetTray.length ? `${sheetTray.length} of ${SHEET_MAX} waiting for the A4 sheet` : "";
}

async function addToSheet() {
  const at = sheetIndexOpen();
  if (at >= 0) { sheetTray.splice(at, 1); syncReceiptSheet(); return; }
  const kept = keepReceiptCopy();   // saved like Print does it; its first step runs inside this click
  receiptHandedOut = true; syncCancelButton();
  sheetTray.push({ row: receiptRow, data: { ...receiptData } });
  syncReceiptSheet();
  await kept;
}

// Each receipt twice (Kovil copy, member copy), one receipt per row. The pictures go in the print-only block; the browser's dialog also has "Save as PDF".
async function printReceiptSheet() {
  const jobs = sheetTray.map((it) => it.data), urls = [];
  try {
    for (const data of jobs) for (const copyLabel of COPY_LABELS) urls.push(URL.createObjectURL(await renderReceiptBlob({ ...data, copyLabel })));
  } catch (err) { urls.forEach((u) => URL.revokeObjectURL(u)); setReceiptStatus(err.message, true); return; }
  const sheet = document.getElementById("print-sheet");
  sheet.innerHTML = `<div class="print-a4">${urls.map((u) => `<div class="print-cell"><img src="${u}" alt="Receipt copy" /></div>`).join("")}</div>`;
  await Promise.all([...sheet.querySelectorAll("img")].map((img) => img.decode()));
  const originalTitle = document.title;
  document.title = `Receipts ${jobs.map((d) => d.receipt).join(", ")}`;
  window.addEventListener("afterprint", () => { document.title = originalTitle; urls.forEach((u) => URL.revokeObjectURL(u)); }, { once: true });
  window.print();
  sheetTray.length = 0;   // printed: the next sheet starts empty
  syncReceiptSheet();
}

window.receiptSheet = { sync: syncReceiptSheet };
