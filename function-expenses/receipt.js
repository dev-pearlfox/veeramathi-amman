// The "Send receipt" box. Ticking a member's தலைக்கட்டு வரி box (app.js) opens it; nothing is sent by itself, so a mis-tap
// never messages anybody. The receipt is a picture (receipt-image.js), shown here as a preview, and from the box the clerk can:
//   - WhatsApp: sends the PICTURE only, no text. It copies the picture and opens that member's WhatsApp chat (https://wa.me/<number>), on a laptop and on a
//     phone alike: click / long-press the message box, Paste, Send. The chat opens for ANY number on WhatsApp, saved in the phone's contacts or not
//     (owner, 14 Dec). The phone's share sheet is NOT used: it only lists saved contacts, so an unsaved number could not be picked there.
//     (A WhatsApp link can never attach a picture by itself; this is the closest a web page can get without a paid backend.)
//   - (No "Save image" button any more, owner request 26 Dec.) The picture is saved by WhatsApp, Print and Save and close (the chosen Receipt folder when there is one,
//     see receipt-folder.js; else a normal download), once per picture, so a clerk never has to remember.
//   - Print receipt: the browser's print dialog, printing that same picture on an A5 page.
//   - Save and close: saves the picture and closes the box; the payment and its receipt number stay.
//   - Cancel: takes the payment back, when this box was opened by the tick that made it (openReceiptBox(tr, undo): app.js santhaTicked, all-payments.js).
//     Opened from a receipt icon (an old payment), or after the receipt was sent / printed / saved, there is nothing to take back and the button reads Close.
//     Esc and a click outside the card just close, keeping the payment (never a silent undo).
// Loaded BEFORE app.js, after receipt-image.js and receipt-folder.js. It reads app.js globals (functionsList, selectedFunctionId) only when a tick
// happens, never at load. Needs formatMoney (money-format.js). Styles: receipt.css.

// What the receipt is about, read from the ticked row.
function receiptDetails(tr) {
  const f = functionsList.find((fn) => fn.id === selectedFunctionId);
  const today = new Date().toLocaleDateString("en-GB");   // 16/11/2026
  if (tr.dataset.id) return { festival: f ? functionLabel(f) : "", date: today, ...incomeReceiptDetails(tr) };   // a donation row (receipt-icon.js)
  return {
    name: tr.querySelector(".f-name").value,
    place: tr.querySelector(".f-place").value,
    mobile: tr.querySelector(".f-mobile").value.replace(/\s+/g, ""),
    amount: Number(tr.querySelector(".f-santha-check").dataset.amount),
    receipt: tr.querySelector(".f-receipt").value.trim(),
    festival: f ? functionLabel(f) : "",
    date: paidDateText(tr.dataset.person) || today,   // the day the box was ticked (paid-date.js); no saved day (an old payment): today
  };
}

// 98765 43210 or 098765... or +91... all become 919876543210 (digits only, with the country code), "" if it cannot be a number.
function receiptPhone(raw) {
  if (/^\s*\+/.test(raw)) {   // "+971501234567": the number carries its own country code (any country), so it is used as it is
    const full = String(raw).replace(/\D/g, "");
    return full.length >= 8 ? full : "";
  }
  const digits = String(raw).replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return `91${digits}`;
  return digits.length >= 11 ? digits : "";
}

// ---------- the box ----------
let receiptBox = null, receiptRow = null, receiptData = null;
let receiptDupTimer = null;
let receiptNumberTaken = false;   // another line of this function already has the number in the box, or the check is still running (receipt-duplicate.js): nothing can leave the page
let receiptOpener = null;   // the control that had the keyboard focus when the box opened; closing hands the focus back to it
let receiptFolderNote = "";   // "Saved in the Receipts folder." shown with whatever else the status says
let receiptBlobPromise = null, receiptImgUrl = "";   // the picture for the details in the box right now
let receiptUndo = null;   // what Cancel does: takes back the tick that opened the box (null: nothing to take back, the button reads Close)
let receiptHandedOut = false;   // WhatsApp, Print or a save was pressed in this box: the receipt exists now, so Cancel can no longer take the payment back
let receiptKept = false;   // this picture is already saved (folder or Downloads): the other buttons need not save it again
let receiptStatusText = "", receiptStatusIsError = false;

const receiptEl = (id) => receiptBox.querySelector(`#${id}`);
// 111_தலைக்கட்டு_இரசீது_Ramesh_Kumar.png: the receipt number (left out while empty), two fixed words and the member's full name;
// spaces and odd characters become "_".
const fileSafe = (text) => text.replace(/[^\w\u0B80-\u0BFF-]+/g, "_").replace(/^_+|_+$/g, "");
const receiptFileName = (d = receiptData) => `${[fileSafe(d.receipt), fileSafe(d.title ?? "") || "தலைக்கட்டு", "இரசீது", fileSafe(d.name)].filter(Boolean).join("_")}.png`;   // d: the receipt's details; the open one by default (receipt-all.js passes the others)
const setReceiptStatus = (text, isError = false) => {
  receiptStatusText = text; receiptStatusIsError = isError;
  const el = receiptEl("receipt-status");
  el.textContent = [text, isError ? "" : receiptFolderNote].filter(Boolean).join(" ");
  el.classList.toggle("error", isError);
};

// Files the picture in the chosen Receipt folder. True when it was saved there; false when no folder is set up (or it failed, which
// is said in the status), so the caller can fall back to a normal download.
async function filePictureInFolder() {
  try {
    const folder = await saveReceiptToFolder(await receiptBlobPromise, receiptFileName());
    receiptFolderNote = folder ? `Saved in the "${folder}" folder.` : "";
    if (folder) setReceiptStatus(receiptStatusIsError ? "" : receiptStatusText);   // re-draw the same message, now with the folder note
    return !!folder;
  } catch (err) {
    receiptFolderNote = "";
    setReceiptStatus(`Could not save into the receipt folder (${err.message}). Press "Choose Receipts folder" (or use the gear at the top) and choose it again.`, true);
    return false;
  }
}

// Draws the picture again for the current details (on open, and each time the receipt number changes).
function refreshReceiptImage() {
  const mine = receiptBlobPromise = renderReceiptBlob(receiptData);
  receiptKept = false;   // a changed receipt number draws a new picture, which has not been saved yet
  mine.then((blob) => {
    if (mine !== receiptBlobPromise) return;   // a newer picture is already on its way
    if (receiptImgUrl) URL.revokeObjectURL(receiptImgUrl);
    receiptImgUrl = URL.createObjectURL(blob);
    receiptEl("receipt-img").src = receiptImgUrl;
  }).catch((err) => { if (mine === receiptBlobPromise) setReceiptStatus(err.message, true); });
}

// Copy the picture and open the member's chat; either way the clerk presses Send. The copy and the new tab only work in the moment right after the click,
// so they come FIRST and nothing is awaited before them. (Filing the picture in the Receipt folder used to come first: its permission check or prompt used that
// moment up, and WhatsApp then opened on the right number with no picture to send.) The folder save follows.
async function sendReceiptOnWhatsApp(number, scope = "one") {   // scope "all": every receipt of the person as one picture (receipt-all.js)
  receiptHandedOut = true; syncCancelButton();   // only now (not on the WhatsApp button's first press): backing out of the which-number popup sends nothing
  const blobPromise = scope === "all" ? allReceiptsBlobPromise() : receiptBlobPromise;
  const touchDevice = window.matchMedia("(pointer: coarse)").matches;
  let copied = true;
  try {
    // The picture's promise goes in as it is (Chrome and Safari both accept that), so no await sits between the click and the copy.
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blobPromise })]);
  } catch {
    copied = false;   // this browser will not let a page copy a picture: it is saved below so it can be attached with the clip icon
  }
  // (not the "noopener" option: it makes window.open always return null, which looks exactly like a blocked pop-up)
  const tab = window.open(`https://wa.me/${receiptPhone(number)}`, "_blank");
  if (tab) tab.opener = null;
  if (!tab) setReceiptStatus("The browser blocked the WhatsApp tab. Allow pop-ups for this site, then press WhatsApp again.", true);
  else if (copied && scope === "all") setReceiptStatus(`Copied ${receiptCountInBox()}`);   // owner request 30 Dec: no long note, just how many
  else if (copied) setReceiptStatus(touchDevice
    ? "Receipt picture copied. In the WhatsApp chat that just opened, touch and hold the message box, choose Paste, then Send."
    : "Receipt picture copied. In the WhatsApp chat that just opened, click the message box, press Ctrl+V (Cmd+V on a Mac), then Send.");
  else setReceiptStatus("Could not copy the picture, so it was saved instead. In the WhatsApp chat that just opened, attach it with the clip (+) icon, then Send.");
  await keepReceiptCopy();
  if (scope === "all") await saveOtherReceipts();   // receipt-all.js: the picture sent was ONE stack, so each receipt is also filed on its own
}

// Folder if one was chosen, else an ordinary download.
async function saveReceiptImage() {
  receiptKept = true;
  if (await filePictureInFolder()) return;
  const a = document.createElement("a");
  a.href = receiptImgUrl;
  a.download = receiptFileName();
  a.click();
  receiptFolderNote = "Saved to your Downloads.";
  setReceiptStatus(receiptStatusText, receiptStatusIsError);
}

// What WhatsApp and Print call: save the picture unless it already is.
const keepReceiptCopy = () => (receiptKept || !receiptData?.receipt ? Promise.resolve() : saveReceiptImage());   // never a copy without a receipt number

// The picture itself goes in the print-only block, on its own A5 page; the browser's dialog also has "Save as PDF".
async function printReceipt() {
  await receiptBlobPromise;
  await keepReceiptCopy();
  document.getElementById("print-sheet").innerHTML = `<div class="print-receipt"><img src="${receiptImgUrl}" alt="Receipt" /></div>`;
  await document.querySelector("#print-sheet img").decode();
  const originalTitle = document.title;
  document.title = `Receipt ${receiptData.receipt || ""} - ${receiptData.name}`.trim();
  window.addEventListener("afterprint", () => { document.title = originalTitle; }, { once: true });
  window.print();
}

// The box is modal (aria-modal), so Tab and Shift+Tab go round its own controls instead of wandering off into the page behind it.
// Disabled buttons (no receipt number yet) and the hidden folder row are skipped.
function keepFocusInReceiptBox(e) {
  if (e.key !== "Tab") return;
  const card = receiptBox.querySelector(".receipt-card");
  const stops = [...card.querySelectorAll("input, button")].filter((el) => !el.disabled && el.offsetParent !== null);
  if (!stops.length) return;
  const first = stops[0], last = stops[stops.length - 1], now = document.activeElement;
  if (!card.contains(now) || (e.shiftKey && now === first) || (!e.shiftKey && now === last)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
}

function buildReceiptBox() {
  receiptBox = document.createElement("div");
  receiptBox.className = "receipt-box hidden";
  receiptBox.innerHTML = `
    <div class="receipt-card receipt-main" role="dialog" aria-modal="true" aria-labelledby="receipt-title" tabindex="-1">
      <h3 id="receipt-title"></h3>
      <p class="receipt-sub" id="receipt-sub"></p>
      <div class="receipt-preview"><img id="receipt-img" alt="Receipt preview" /></div>
      <label class="receipt-field">இரசீது எண் <input type="text" id="receipt-no" inputmode="numeric" /></label>
      <p class="receipt-status" id="receipt-status" role="status" aria-live="polite"></p>
      <p class="receipt-status error" id="receipt-dup" role="status" aria-live="polite"></p>
      <div class="receipt-folder" id="receipt-folder-row" hidden>
        <span>Receipts save loose in Downloads. Pick a folder named Receipts once (press New Folder in the window).</span>
        <button type="button" id="receipt-folder-pick" class="secondary">Choose Receipts folder</button>
      </div>
      <div class="receipt-actions">
        <button type="button" id="receipt-wa" class="receipt-wa">WhatsApp</button>
        <button type="button" id="receipt-print">Print receipt</button>
        <button type="button" id="receipt-save-close" class="secondary">Save and close</button>
        <button type="button" id="receipt-close" class="secondary">Cancel</button>
      </div>
    </div>`;
  document.body.appendChild(receiptBox);
  window.receiptFit?.watch(receiptBox);   // receipt-fit.js: the picture is as tall as the room left on a phone (optional)

  receiptEl("receipt-close").addEventListener("click", cancelReceipt);
  receiptBox.addEventListener("mousedown", (e) => { if (e.target === receiptBox) closeReceiptBox(); });   // outside the card: close only, the payment stays
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !receiptBox.classList.contains("hidden")) closeReceiptBox(); });
  receiptBox.addEventListener("keydown", keepFocusInReceiptBox);

  // Typing the receipt number here fills it into the sheet row too (which saves it), and draws the picture again.
  receiptEl("receipt-no").addEventListener("input", (e) => {
    receiptData.receipt = e.target.value.trim();
    receiptNumberTaken = !!receiptData.receipt;   // held until the check answers (receipt-duplicate.js), so a number cannot slip out in between
    syncReceiptActions();
    const sheetInput = receiptRow.querySelector('.f-receipt, .f-income[data-field="receipt"]');
    sheetInput.value = receiptData.receipt;
    sheetInput.dispatchEvent(new Event("input", { bubbles: true }));
    refreshReceiptImage();
    clearTimeout(receiptDupTimer);
    receiptDupTimer = setTimeout(checkReceiptDuplicate, 400);   // receipt-duplicate.js: not on every key
  });
  // Must be the click's own first step: the folder window only opens right after a click.
  receiptEl("receipt-folder-pick").addEventListener("click", async () => {
    try {
      await chooseReceiptFolder();
    } catch (err) {
      if (err.name !== "AbortError") setReceiptStatus(`Could not choose that folder (${err.message}). Make a folder named Receipts inside Downloads and choose that one.`, true);
      return;
    }
    await showFolderPrompt();
    receiptKept = false;   // the picture goes into the new folder now (if an earlier button already dropped it in Downloads, this is the one copy in the folder)
    await keepReceiptCopy();
  });
  // Two numbers: ask which one first (receipt-pick.js); its button is a click of its own, so the copy and the new tab still come right after a click.
  // Several receipts (arrows): first "this one or all?" (receipt-all.js). Every popup button is a click of its own, so the copy still comes right after a click.
  receiptEl("receipt-wa").addEventListener("click", () => {
    const sendTo = (scope) => {
      const numbers = receiptNumbers(receiptData);
      if (numbers.length > 1) showReceiptPick(receiptBox, numbers, (number) => sendReceiptOnWhatsApp(number, scope));
      else sendReceiptOnWhatsApp(receiptData.mobile, scope);
    };
    if (receiptCountInBox() > 1) askWhichReceipts(receiptBox, sendTo);
    else sendTo("one");
  });
  receiptEl("receipt-print").addEventListener("click", printReceipt);
  receiptEl("receipt-save-close").addEventListener("click", async () => {
    await keepReceiptCopy();   // the picture is filed first (the box forgets it when it closes); it needs a receipt number, the button is off without one
    closeReceiptBox();
  });
  // Print and Save and close: from the first press the receipt exists (WhatsApp sets it itself, after the which-number popup). Its own listener, so the button's own click (the copy of the picture and
  // the folder window need the click's first moment) is not delayed by anything.
  ["receipt-print", "receipt-save-close"].forEach((id) => receiptEl(id).addEventListener("click", () => { receiptHandedOut = true; syncCancelButton(); }));
}

// Cancel takes the payment back only while that is possible: this box was opened by the tick, and nothing was sent, printed or saved yet. Else it is just "Close".
const receiptCanUndo = () => !!receiptUndo && !receiptHandedOut;
function syncCancelButton() {
  receiptEl("receipt-close").textContent = receiptCanUndo() ? "Cancel" : "Close";
}
function cancelReceipt() {
  const undo = receiptCanUndo() ? receiptUndo : null;
  closeReceiptBox();
  if (undo) undo();
}

// The "choose a Receipts folder" row: only while this browser can do it (desktop Chrome / Edge) and no folder is chosen yet.
async function showFolderPrompt() {
  const needed = receiptFolderSupported() && !(await getReceiptFolder());
  if (receiptBox) receiptEl("receipt-folder-row").hidden = !needed;
}

// A receipt without a receipt number must not leave the page (owner decision, 14 Dec): WhatsApp, Print and Save and close stay off until the
// number box has something in it. The same for a number another line of this function already has (owner decision, 28 Dec, HEART_LOGIC 13f).
// (WhatsApp also needs a usable mobile number, as before.)
function syncReceiptActions() {
  const hasNumber = !!receiptData.receipt;
  const canLeave = hasNumber && !receiptNumberTaken;
  const phone = receiptPhone(receiptData.mobile);
  receiptEl("receipt-wa").disabled = !phone || !canLeave;
  receiptEl("receipt-print").disabled = receiptEl("receipt-save-close").disabled = !canLeave;
  window.receiptSheet?.sync();   // receipt-sheet.js: the A4 sheet row (optional)
  window.counterPrint?.sync();   // counter-print.js: Print on the pre-printed form (optional, removable)
  if (!hasNumber) setReceiptStatus("Type the இரசீது எண் first. Nothing can be sent, printed or saved without a receipt number.", true);
  else setReceiptStatus(phone ? "" : "This person has no usable mobile number, so only Print and Save and close are available.", !phone);
}

// `undo` (optional): what Cancel does, given by the tick that opens the box. Without it (a receipt icon) the button just closes.
function openReceiptBox(tr, undo = null) {
  if (!receiptBox) buildReceiptBox();
  receiptOpener = document.activeElement;
  showReceipt(tr, undo, true);
  window.receiptCarousel?.start(tr, undo);   // receipt-carousel.js: when this person has more receipts, arrows and the next one peeking in (optional: the box works alone)
}

// Puts ONE receipt in the box. `opening`: the box is opening now (the old picture goes, the cursor is placed); false: the clerk moved to another of the
// person's receipts (receipt-carousel.js), so the old picture stays until the new one is drawn and the focus stays on the arrow that was pressed.
// The words on top of the box and the number box: whose receipt, what for, how much (also painted by receipt-carousel.js as a slide starts).
function paintReceiptText(data) {
  receiptEl("receipt-title").textContent = data.name;
  receiptEl("receipt-sub").textContent = `${data.place ? `${data.place} · ` : ""}${data.mobile || "no mobile number"} · ${data.title || "தலைக்கட்டு வரி"} ${formatRupees(data.amount)}`;
  receiptEl("receipt-no").value = data.receipt;
}

function showReceipt(tr, undo, opening) {
  receiptRow = tr;
  receiptUndo = undo;
  receiptHandedOut = false;
  receiptNumberTaken = false;   // the check below answers for this receipt
  syncCancelButton();
  receiptData = receiptDetails(tr);
  receiptData.mobile2 = receiptSecondMobile(tr, receiptData.mobile);   // receipt-pick.js: "" for nearly everybody
  hideReceiptPick();
  const phone = receiptPhone(receiptData.mobile);
  paintReceiptText(receiptData);
  receiptFolderNote = "";
  if (opening) receiptEl("receipt-img").removeAttribute("src");
  syncReceiptActions();
  receiptBox.classList.remove("hidden");
  window.receiptFit?.fit();
  showFolderPrompt();
  refreshReceiptImage();
  checkReceiptDuplicate();   // receipt-duplicate.js: a number from another phone's counter can already be taken
  if (opening) (!receiptData.receipt ? receiptEl("receipt-no") : phone ? receiptEl("receipt-wa") : receiptEl("receipt-print")).focus();   // no number yet: the cursor goes to the number box
}

function closeReceiptBox() {
  receiptBox.classList.add("hidden");
  window.receiptCarousel?.stop();
  receiptRow = receiptData = receiptBlobPromise = receiptUndo = null;
  clearTimeout(receiptDupTimer);
  if (receiptOpener?.isConnected && receiptOpener !== document.body) receiptOpener.focus({ preventScroll: true });   // a redrawn table has no such control any more: nothing to return to
  receiptOpener = null;
}
