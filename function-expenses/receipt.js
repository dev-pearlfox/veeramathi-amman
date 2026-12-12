// The "Send receipt" box. Ticking a member's தலைக்கட்டு வரி box (app.js) opens it; nothing is sent by itself, so a mis-tap
// never messages anybody. The receipt is a picture (receipt-image.js), shown here as a preview, and from the box the clerk can:
//   - WhatsApp: sends the PICTURE only, no text. A phone/tablet opens its share sheet (pick WhatsApp, then the member);
//     a laptop copies the picture and opens that member's WhatsApp chat: click the message box, Ctrl+V, Send.
//     (A WhatsApp link can never attach a picture by itself; this is the closest a web page can get without a paid backend.)
//   - Save image: saves the PNG (into the chosen Receipt folder when there is one, see receipt-folder.js; else a normal download).
//     WhatsApp, Print and SMS save the picture too (same place: the folder, else Downloads), once per picture, so a clerk never has to remember.
//   - Print receipt: the browser's print dialog, printing that same picture on an A5 page.
//   - SMS: opens the messages app with a short text (a laptop has no SMS app).
// Loaded BEFORE app.js, after receipt-image.js and receipt-folder.js. It reads app.js globals (functionsList, selectedFunctionId) only when a tick
// happens, never at load. Needs formatMoney (money-format.js). Styles: receipt.css.

// What the receipt is about, read from the ticked row.
function receiptDetails(tr) {
  const f = functionsList.find((fn) => fn.id === selectedFunctionId);
  const today = new Date().toLocaleDateString("en-GB");   // 16/11/2026
  if (tr.dataset.id) return { festival: f ? `${f.name} (${f.year})` : "", date: today, ...incomeReceiptDetails(tr) };   // a donation row (receipt-icon.js)
  return {
    name: tr.querySelector(".f-name").value,
    place: tr.querySelector(".f-place").value,
    mobile: tr.querySelector(".f-mobile").value.replace(/\s+/g, ""),
    amount: Number(tr.querySelector(".f-santha-check").dataset.amount),
    receipt: tr.querySelector(".f-receipt").value.trim(),
    festival: f ? `${f.name} (${f.year})` : "",
    date: today,
  };
}

// 98765 43210 or 098765... or +91... all become 919876543210 (digits only, with the country code), "" if it cannot be a number.
function receiptPhone(raw) {
  const digits = String(raw).replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return `91${digits}`;
  return digits.length >= 11 ? digits : "";
}

// Tamil letters take more room in an SMS (70 characters each), so the SMS is short.
const receiptSms = (d) =>
  `ஸ்ரீ வீரமாத்தி அம்மன் துணை. ${d.name}, ${d.title || "தலைக்கட்டு வரி"} ரூ.${formatMoney(d.amount)} பெற்றோம்.${d.receipt ? ` இரசீது எண் ${d.receipt}.` : ""} நன்றி.`;

// ---------- the box ----------
let receiptBox = null, receiptRow = null, receiptData = null;
let receiptFolderNote = "";   // "Saved in the Receipts folder." shown with whatever else the status says
let receiptBlobPromise = null, receiptImgUrl = "";   // the picture for the details in the box right now
let receiptKept = false;   // this picture is already saved (folder or Downloads): the other buttons need not save it again
let receiptFile = null;   // the same picture as a File, ready BEFORE the click so the share sheet can be opened in the click itself
let receiptStatusText = "", receiptStatusIsError = false;

const receiptEl = (id) => receiptBox.querySelector(`#${id}`);
// 111_தலைக்கட்டு_இரசீது_Ramesh_Kumar.png: the receipt number (left out while empty), two fixed words and the member's full name;
// spaces and odd characters become "_".
const fileSafe = (text) => text.replace(/[^\w\u0B80-\u0BFF-]+/g, "_").replace(/^_+|_+$/g, "");
const receiptFileName = () => `${[fileSafe(receiptData.receipt), fileSafe(receiptData.title ?? "") || "தலைக்கட்டு", "இரசீது", fileSafe(receiptData.name)].filter(Boolean).join("_")}.png`;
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
  receiptFile = null;
  receiptKept = false;   // a changed receipt number draws a new picture, which has not been saved yet
  mine.then((blob) => {
    if (mine !== receiptBlobPromise) return;   // a newer picture is already on its way
    receiptFile = new File([blob], receiptFileName(), { type: "image/png" });
    if (receiptImgUrl) URL.revokeObjectURL(receiptImgUrl);
    receiptImgUrl = URL.createObjectURL(blob);
    receiptEl("receipt-img").src = receiptImgUrl;
  }).catch((err) => { if (mine === receiptBlobPromise) setReceiptStatus(err.message, true); });
}

// Phone/tablet: the share sheet. Laptop: copy the picture and open the member's chat. Either way the clerk presses Send.
// The share sheet, the copy and the new tab only work in the moment right after the click, so they come FIRST and nothing is awaited
// before them. (Filing the picture in the Receipt folder used to come first: its permission check or prompt used that moment up, and
// WhatsApp then opened on the right number with no picture to send.) The folder save follows.
async function sendReceiptOnWhatsApp() {
  const blobPromise = receiptBlobPromise;
  const touchDevice = window.matchMedia("(pointer: coarse)").matches;
  if (touchDevice) {
    const file = receiptFile ?? new File([await blobPromise], receiptFileName(), { type: "image/png" });   // the await only runs if the click beat the drawing
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        await keepReceiptCopy();
        return;
      } catch (err) {
        if (err.name === "AbortError") { await keepReceiptCopy(); return; }   // the clerk closed the share sheet: nothing went wrong
      }
    }
  }
  let copied = true;
  try {
    // The picture's promise goes in as it is (Chrome and Safari both accept that), so no await sits between the click and the copy.
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blobPromise })]);
  } catch {
    copied = false;   // this browser will not let a page copy a picture: it is saved below so it can be attached with the clip icon
  }
  // (not the "noopener" option: it makes window.open always return null, which looks exactly like a blocked pop-up)
  const tab = window.open(`https://wa.me/${receiptPhone(receiptData.mobile)}`, "_blank");
  if (tab) tab.opener = null;
  if (!tab) setReceiptStatus("The browser blocked the WhatsApp tab. Allow pop-ups for this site, then press WhatsApp again.", true);
  else if (copied) setReceiptStatus("Receipt picture copied. In the WhatsApp chat that just opened, click the message box, press Ctrl+V (Cmd+V on a Mac), then Send.");
  else setReceiptStatus("Could not copy the picture, so it was saved instead. In the WhatsApp chat that just opened, attach it with the clip icon, then Send.");
  await keepReceiptCopy();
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

// What WhatsApp, Print and SMS call: save the picture unless it already is.
const keepReceiptCopy = () => (receiptKept ? Promise.resolve() : saveReceiptImage());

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

function buildReceiptBox() {
  receiptBox = document.createElement("div");
  receiptBox.className = "receipt-box hidden";
  receiptBox.innerHTML = `
    <div class="receipt-card" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
      <h3 id="receipt-title"></h3>
      <p class="receipt-sub" id="receipt-sub"></p>
      <label class="receipt-field">இரசீது எண் <input type="text" id="receipt-no" inputmode="numeric" /></label>
      <div class="receipt-preview"><img id="receipt-img" alt="Receipt preview" /></div>
      <p class="receipt-status" id="receipt-status" role="status" aria-live="polite"></p>
      <div class="receipt-folder" id="receipt-folder-row" hidden>
        <span>Receipts save loose in Downloads. Pick a folder named Receipts once (press New Folder in the window).</span>
        <button type="button" id="receipt-folder-pick" class="secondary">Choose Receipts folder</button>
      </div>
      <div class="receipt-actions">
        <button type="button" id="receipt-wa" class="receipt-wa">WhatsApp</button>
        <button type="button" id="receipt-print">Print receipt</button>
        <button type="button" id="receipt-save" class="secondary">Save image</button>
        <button type="button" id="receipt-sms" class="secondary">SMS</button>
        <button type="button" id="receipt-close" class="secondary">Not now</button>
      </div>
      <p class="receipt-note">Nothing is sent from here by itself: WhatsApp and SMS open with everything ready, and you press Send. Each button also saves the receipt picture.</p>
    </div>`;
  document.body.appendChild(receiptBox);

  receiptEl("receipt-close").addEventListener("click", closeReceiptBox);
  receiptBox.addEventListener("mousedown", (e) => { if (e.target === receiptBox) closeReceiptBox(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !receiptBox.classList.contains("hidden")) closeReceiptBox(); });

  // Typing the receipt number here fills it into the sheet row too (which saves it), and draws the picture again.
  receiptEl("receipt-no").addEventListener("input", (e) => {
    receiptData.receipt = e.target.value.trim();
    const sheetInput = receiptRow.querySelector('.f-receipt, .f-income[data-field="receipt"]');
    sheetInput.value = receiptData.receipt;
    sheetInput.dispatchEvent(new Event("input", { bubbles: true }));
    refreshReceiptImage();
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
  receiptEl("receipt-wa").addEventListener("click", sendReceiptOnWhatsApp);
  receiptEl("receipt-print").addEventListener("click", printReceipt);
  receiptEl("receipt-save").addEventListener("click", saveReceiptImage);
  receiptEl("receipt-sms").addEventListener("click", () => {
    keepReceiptCopy();   // not awaited: opening the messages app does not leave this page
    window.location.href = `sms:+${receiptPhone(receiptData.mobile)}?&body=${encodeURIComponent(receiptSms(receiptData))}`;
  });
}

// The "choose a Receipts folder" row: only while this browser can do it (desktop Chrome / Edge) and no folder is chosen yet.
async function showFolderPrompt() {
  const needed = receiptFolderSupported() && !(await getReceiptFolder());
  if (receiptBox) receiptEl("receipt-folder-row").hidden = !needed;
}

function openReceiptBox(tr) {
  if (!receiptBox) buildReceiptBox();
  receiptRow = tr;
  receiptData = receiptDetails(tr);
  const phone = receiptPhone(receiptData.mobile);
  receiptEl("receipt-title").textContent = receiptData.name;
  receiptEl("receipt-sub").textContent = `${receiptData.place ? `${receiptData.place} · ` : ""}${receiptData.mobile || "no mobile number"} · ${receiptData.title || "தலைக்கட்டு வரி"} ரூ.${formatMoney(receiptData.amount)}`;
  receiptFolderNote = "";
  receiptEl("receipt-no").value = receiptData.receipt;
  receiptEl("receipt-img").removeAttribute("src");
  receiptEl("receipt-wa").disabled = receiptEl("receipt-sms").disabled = !phone;
  setReceiptStatus(phone ? "" : "This person has no usable mobile number, so only Print and Save image are available.", !phone);
  receiptBox.classList.remove("hidden");
  showFolderPrompt();
  refreshReceiptImage();
  (phone ? receiptEl("receipt-wa") : receiptEl("receipt-print")).focus();
}

function closeReceiptBox() {
  receiptBox.classList.add("hidden");
  receiptRow = receiptData = receiptBlobPromise = receiptFile = null;
}
