// COUNTER PRINT, the printing half (owner idea 28 Dec 2026; separate and removable, see RECEIPT_RULES.md "Counter print"): prints ONLY the changing words of a receipt, in
// black, onto the pre-printed form (counter-form.js). One A5 landscape page = one receipt: the Kovil copy and the member copy side by side.
//   - "Print on form (black)" in the receipt box: the same rules as Print (needs a receipt number, files the colour picture first, Cancel turns into Close).
//   - "Form settings": move everything a little (the paper never sits exactly the same twice), and print an alignment test to hold over a blank form.
// The words are the SAME words the colour receipt shows (tamilFunctionName, formatRupees, amountInWords); only the look is different. A word that is too long gets
// a little smaller (down to COUNTER_SHRINK_TO) and then loses its last words: nothing is ever cut through a letter, nothing spills out of its box.
// Needs: counter-layout.js, counter-form.js; receipt-image.js (tamilFunctionName, AMOUNT_END, loadReceiptFonts), money-format.js (formatRupees), amount-words.js (amountInWords).
// For the buttons also receipt.js's box and state (receiptBox, receiptData, receiptNumberTaken, receiptHandedOut, keepReceiptCopy, syncCancelButton, setReceiptStatus);
// receipt.js calls counterPrint.sync() (optional). Styles: counter-print.css.

const COUNTER_OFFSET_KEY = "counterPrintOffset", COUNTER_OFFSET_MAX = 6;   // the saved move, in mm (kept in this browser only)
const COUNTER_SHRINK_TO = 0.8, COUNTER_WHOLE_MIN_PT = 6;   // a long name may shrink to 80% before its last words are dropped; a text that must stay whole (counter-layout.js: whole) may shrink down to 6 pt, the smallest that is still easy to read on paper
const COUNTER_DEFAULT_TITLE = "தலைக்கட்டு வரி";   // the income name when a line has none (the same default as the colour receipt's orange box)
// Made-up details for the alignment test, with a name that needs both lines: nothing here is a real person.
const COUNTER_SAMPLE = Object.freeze({ receipt: "1001", date: "01/01/2027", name: "திரு. சோதனை பெயர் செட்டியார் - சோதனை குடும்பம் இரண்டாவது வரி", place: "சோதனை நகர்", festival: "Thai Thiruvizha - 2027", amount: 12345, title: COUNTER_DEFAULT_TITLE });

const counterClamp = (v) => Math.round(Math.max(-COUNTER_OFFSET_MAX, Math.min(COUNTER_OFFSET_MAX, Number(v) || 0)) * 10) / 10;
function counterOffset() {
  try {
    const saved = JSON.parse(localStorage.getItem(COUNTER_OFFSET_KEY) || "{}");
    return { x: counterClamp(saved.x), y: counterClamp(saved.y) };
  } catch { return { x: 0, y: 0 }; }   // no storage, or a damaged value: no move
}
const counterSaveOffset = (x, y) => { try { localStorage.setItem(COUNTER_OFFSET_KEY, JSON.stringify({ x: counterClamp(x), y: counterClamp(y) })); } catch { /* storage is off: the move lasts until the page closes */ } };

// The words of one copy, by field.
const counterValues = (d, copy) => ({
  number: String(d.receipt ?? "").trim(), date: d.date ?? "", name: d.name ?? "", place: d.place ?? "", festival: tamilFunctionName(d.festival),
  title: d.title || COUNTER_DEFAULT_TITLE, amount: formatRupees(d.amount) + AMOUNT_END, words: amountInWords(d.amount) || "", copy: COUNTER_COPY_LABELS[copy],
});

function counterFieldEl(key, text) {
  const f = COUNTER_FIELDS[key], box = document.createElement("div"), inner = document.createElement("span");
  box.className = `counter-field counter-f-${key}`;
  box.dataset.field = key; box.dataset.lines = f.lines; box.dataset.whole = f.whole;
  box.style.cssText = `left:${f.x}mm;top:${f.y}mm;width:${f.w}mm;height:${f.h}mm;font-size:${f.pt}pt;text-align:${f.align};font-family:${RECEIPT_FONT}`;   // receipt-image.js's own font stack
  inner.textContent = text;   // textContent, never HTML: a name is typed by a person
  box.append(inner);
  return box;
}

// One page: the two copies. `offset` moves only the words, never the page.
function counterPageEl(d, offset = counterOffset(), test = false) {
  const page = document.createElement("div");
  page.className = test ? "counter-page counter-test" : "counter-page";
  page.style.cssText = `width:${COUNTER_PAGE.w}mm;height:${COUNTER_PAGE.h}mm`;
  COUNTER_PAGE.forms.forEach((at, copy) => {
    const form = document.createElement("div"), ink = document.createElement("div"), values = counterValues(d, copy);
    form.className = "counter-form";
    form.style.cssText = `left:${at.x}mm;top:${at.y}mm;width:${COUNTER_FORM.w}mm;height:${COUNTER_FORM.h}mm`;
    ink.className = "counter-ink";
    ink.style.transform = `translate(${offset.x}mm, ${offset.y}mm)`;
    for (const key of Object.keys(COUNTER_FIELDS)) ink.append(counterFieldEl(key, values[key]));
    form.append(ink);
    page.append(form);
  });
  return page;
}

// Makes every text fit its box. The box must be laid out (visible, or held off screen) or nothing can be measured.
// Returns the names of the fields that could not be made to fit WITHOUT losing a word they must keep: the caller must then not print.
function counterFit(root) {
  const failed = [];
  for (const box of root.querySelectorAll(".counter-field")) {
    const text = box.firstElementChild, lines = Number(box.dataset.lines), whole = box.dataset.whole === "true", base = parseFloat(getComputedStyle(box).fontSize);
    const over = () => text.scrollWidth > box.clientWidth + 0.5 || text.offsetHeight > Math.min(box.clientHeight, lines * parseFloat(getComputedStyle(text).lineHeight)) + 0.5;   // never taller than the box itself, or overflow:hidden would clip a line
    const floor = whole ? Math.min(base, COUNTER_WHOLE_MIN_PT * 96 / 72) : base * COUNTER_SHRINK_TO;   // px
    for (let size = base; over() && size > floor; ) { size = Math.max(floor, size - base * 0.02); box.style.fontSize = `${size}px`; }
    if (whole) { if (over()) failed.push(box.dataset.field); continue; }   // never drop a word of these
    const words = text.textContent.split(" ");
    while (over() && words.length > 1) { words.pop(); text.textContent = words.join(" "); }   // still too long: the last words are not printed (no dots, as on the colour receipt)
    if (over()) failed.push(box.dataset.field);   // ONE word that is wider than its box: it would be cut through a letter, so it is not printed at all
  }
  return [...new Set(failed)];   // (both copies have every field: each name once)
}

// Details that must never reach a pre-printed form: no number, or an amount that has no words (0, negative, with paise, past the crores the words can say).
function counterRefusal(d) {
  if (!String(d?.receipt ?? "").trim()) return "there is no receipt number";
  if (!Number.isInteger(d.amount) || d.amount <= 0 || !amountInWords(d.amount)) return "the amount cannot be written in words";
  return "";
}

// Fills #print-sheet (the one place the app prints from: style.css hides everything else) with the page and prints it.
async function counterPrintPage(d, test = false) {
  const refusal = test ? "" : counterRefusal(d);
  if (refusal) throw new Error(`Not printed: ${refusal}. Use the colour Print or WhatsApp for this receipt.`);
  await loadReceiptFonts();   // receipt-image.js: the words use the receipt's own fonts, so they look like the receipt
  const sheet = document.getElementById("print-sheet");
  sheet.replaceChildren(counterPageEl(d, counterOffset(), test));
  const before = sheet.style.cssText;
  sheet.style.cssText = "display:block;position:fixed;left:-10000px;top:0";   // laid out but out of sight, so the texts can be measured
  const failed = counterFit(sheet);
  sheet.style.cssText = before;
  if (failed.length) { sheet.replaceChildren(); throw new Error(`Not printed: the ${failed.join(", ")} is too long to fit the form without cutting it. Use the colour Print or WhatsApp for this receipt.`); }
  const title = document.title;
  document.title = test ? "Counter print alignment test" : `Counter print ${String(d.receipt || "").trim()}`;
  window.addEventListener("afterprint", () => { document.title = title; sheet.replaceChildren(); }, { once: true });
  window.print();
}

// ---------- the buttons in the receipt box ----------
const counterEl = (id) => receiptBox.querySelector(`#${id}`);

function counterBuildRow() {
  receiptBox.querySelector(".receipt-actions").insertAdjacentHTML("beforebegin", `<div class="counter-row">
    <button type="button" id="counter-print" class="secondary">Print on form (black)</button>
    <button type="button" id="counter-settings" class="secondary" aria-expanded="false">Form settings</button>
    <div class="counter-panel" id="counter-panel" hidden>
      <label>Move right (mm) <input type="number" id="counter-x" step="0.1" min="-${COUNTER_OFFSET_MAX}" max="${COUNTER_OFFSET_MAX}" /></label>
      <label>Move down (mm) <input type="number" id="counter-y" step="0.1" min="-${COUNTER_OFFSET_MAX}" max="${COUNTER_OFFSET_MAX}" /></label>
      <button type="button" id="counter-test" class="secondary">Print alignment test</button>
      <button type="button" id="counter-reset" class="secondary">Reset</button>
      <button type="button" id="counter-blank" class="secondary">Download blank form (for the press)</button>
      <p class="counter-help">Print the test on plain paper, hold it over a blank form against a window, and move the words until they sit in the boxes. The move is kept in this browser.</p>
    </div>
  </div>`);
  counterEl("counter-print").addEventListener("click", counterPrintClick);
  counterEl("counter-settings").addEventListener("click", () => {
    const panel = counterEl("counter-panel"), open = panel.hidden;
    panel.hidden = !open;
    counterEl("counter-settings").setAttribute("aria-expanded", String(open));
    const { x, y } = counterOffset();
    counterEl("counter-x").value = x; counterEl("counter-y").value = y;
  });
  const save = () => counterSaveOffset(counterEl("counter-x").value, counterEl("counter-y").value);
  ["counter-x", "counter-y"].forEach((id) => counterEl(id).addEventListener("change", () => { save(); const { x, y } = counterOffset(); counterEl("counter-x").value = x; counterEl("counter-y").value = y; }));
  counterEl("counter-reset").addEventListener("click", () => { counterSaveOffset(0, 0); counterEl("counter-x").value = 0; counterEl("counter-y").value = 0; });
  counterEl("counter-blank").addEventListener("click", () => counterDownloadBlankForm().catch((err) => setReceiptStatus(err.message, true)));   // counter-form.js
  counterEl("counter-test").addEventListener("click", () => counterPrintPage(COUNTER_SAMPLE, true).catch((err) => setReceiptStatus(err.message, true)));
}

// Same rules as Print (receipt.js): the receipt exists from the first press, so Cancel can no longer take the payment back; the colour picture is filed first.
// The details are copied BEFORE the first wait: the box may be closed, or turned to another receipt, while the picture is made or the folder asks permission, and a form
// must print the receipt that was pressed, or nothing. `counterBusy` stops a second press from printing a second pre-printed form.
let counterBusy = false;
async function counterPrintClick() {
  if (counterBusy) return;
  counterBusy = true;
  const data = { ...receiptData };
  receiptHandedOut = true; syncCancelButton();
  try {
    await receiptBlobPromise;   // the colour picture is ready (as Print waits for it), then it is filed
    await keepReceiptCopy();
    if (receiptData?.receipt !== data.receipt) return;   // closed, or another receipt is open now: nothing is printed
    await counterPrintPage(data);
  } catch (err) { if (receiptBox && receiptData) setReceiptStatus(err.message, true); }
  finally { counterBusy = false; }
}

function counterSync() {
  if (!receiptBox || !receiptData) return;
  if (!counterEl("counter-print")) counterBuildRow();
  counterEl("counter-print").disabled = !receiptData.receipt || receiptNumberTaken;   // no number, or a number another line already has: nothing leaves the page
}

window.counterPrint = { sync: counterSync };
