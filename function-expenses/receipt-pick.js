// A person with TWO mobile numbers (people.mobile2, owner request 18 Dec): pressing WhatsApp in the receipt box first asks which number the receipt goes
// to, then carries on exactly as before (receipt.js sendReceiptOnWhatsApp). A person with one number never sees this.
//   - receiptSecondMobile(tr, mobile): the second number to offer, or "". Only offered when the row's own number is still the member's first number,
//     so a number typed by hand in a donation row is never swapped for somebody else's.
//   - receiptNumbers(data): the usable numbers, first number first.
//   - showReceiptChoice(box, title, choices, onPick) / hideReceiptPick(): the small popup, one button per choice ({ label, value }). A button's click calls
//     onPick(value) in that same click, so receipt.js can still copy the picture and open WhatsApp in the click's first moment (a browser only allows that
//     right after a click). showReceiptPick(box, numbers, onPick) is the which-number popup built on it. receipt-all.js uses it for "this receipt / all receipts".
// Loaded after receipt.js (everything here runs later, on a click). Needs people (app.js), memberForName (income.js), receiptPhone (receipt.js),
// formatMobile (shared.js). Styles: the end of receipt.css.

function receiptSecondMobile(tr, mobile) {
  const typed = (field) => tr.querySelector(`.f-income[data-field="${field}"]`)?.value ?? "";
  const person = tr.dataset.person
    ? people.find((p) => p.id === tr.dataset.person)
    : incomePersonOf(tr, typed("roll")) || memberForName(typed("name")) || memberForName(typed("nameEn"));   // a donation row: by its Roll No. (receipt-icon.js), else by name, like income.js does
  const squash = (n) => String(n ?? "").replace(/\s+/g, "");
  const second = squash(person?.mobile2);
  if (!second || squash(person.mobile) !== squash(mobile) || !receiptPhone(second) || second === squash(mobile)) return "";
  return second;
}

const receiptNumbers = (data) => [data.mobile, data.mobile2].filter((n) => n && receiptPhone(n));

function hideReceiptPick() {
  document.getElementById("receipt-pick")?.remove();
}

function showReceiptChoice(box, title, choices, onPick, warnings = []) {   // warnings: red lines under the buttons (receipt-all.js: why "All" is not offered)
  hideReceiptPick();
  const layer = document.createElement("div");
  layer.id = "receipt-pick";
  layer.className = "receipt-pick";
  layer.innerHTML = `<div class="receipt-pick-card" role="dialog" aria-modal="true" aria-labelledby="receipt-pick-title">
      <h4 id="receipt-pick-title"></h4>
      <div class="receipt-pick-list"></div>
      <button type="button" class="secondary receipt-pick-back">Back</button>
    </div>`;
  const list = layer.querySelector(".receipt-pick-list");
  layer.querySelector("h4").textContent = title;
  warnings.forEach((text) => { const p = document.createElement("p"); p.className = "receipt-status error"; p.textContent = text; list.after(p); });
  choices.forEach(({ label, value }) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "receipt-pick-num";
    b.textContent = label;
    b.addEventListener("click", () => { hideReceiptPick(); onPick(value); });   // the click itself carries on: see the header comment
    list.append(b);
  });
  const back = () => { hideReceiptPick(); box.querySelector("#receipt-wa")?.focus(); };
  layer.querySelector(".receipt-pick-back").addEventListener("click", back);
  layer.addEventListener("mousedown", (e) => { if (e.target === layer) back(); });   // outside the little card: just go back
  layer.addEventListener("keydown", (e) => {
    e.stopPropagation();   // the receipt box behind has its own Esc (closes it) and Tab (focus trap): neither may fire from here
    if (e.key === "Escape") { back(); return; }
    if (e.key !== "Tab") return;
    const stops = [...layer.querySelectorAll("button")];
    const first = stops[0], last = stops[stops.length - 1];
    if ((e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  });
  box.append(layer);
  list.querySelector("button").focus();
}

const showReceiptPick = (box, numbers, onPick) => showReceiptChoice(box, "Send the receipt to which number?",
  numbers.map((n, i) => ({ label: `${formatMobile(n)}  (${i === 0 ? "1st" : "2nd"} number)`, value: n })), onPick);
