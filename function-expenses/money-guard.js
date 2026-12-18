// Money that is already in a table is never changed by accident: the popup (../confirm-dialog.js, askDialog) asks first.
//   - A money box that already holds an amount (the தொகை of an income tab, a typed box of the All tab): the popup comes when the box is
//     entered. "Change" opens it for typing (the whole amount is selected, so typing replaces it); "No" leaves it untouched. Leaving the box
//     locks it again, so the next visit asks again.
//   - A tick that is already ticked (தலைக்கட்டு வரி on the sheet and the All tab, முடி காணிக்கை on the All tab): unticking takes the payment away,
//     so it asks first. Ticking an empty one asks nothing: there is no money to lose.
// Empty boxes, boxes of two or more payments (read-only, changed in their tab) and everything else are not touched. This file only listens
// (capture phase), it changes no save logic: what it lets through is exactly what happened before. Loaded after the table scripts.

(function () {
  const MONEY_BOX = '.pay-input, .f-income[data-field="amount"]';
  const PAID_TICK = ".f-santha-check, .pay-check";
  const rupees = (box) => parseMoney(box.value);

  // Who and what the popup is about, from the row the control sits in.
  function describe(control) {
    const parts = (control.getAttribute("aria-label") || "").split(" - ");   // "தொகை - row 3" (income tab) or "<column> - <person>" (All tab, sheet)
    const row = control.closest("tr");
    const typedName = row?.querySelector('.f-income[data-field="name"]')?.value.trim() || row?.querySelector('.f-income[data-field="nameEn"]')?.value.trim();
    const isIncomeRow = control.matches(".f-income");
    return {
      where: isIncomeRow ? (incomeKind()?.label ?? "") : parts[0],
      who: isIncomeRow ? (typedName || (parts[1] ?? "").replace(/^row /, "வரி ") + " (" + (parts[1] ?? "") + ")") : (parts.slice(1).join(" - ") || ""),   // a line with no name yet: "வரி 3 (row 3)"
    };
  }

  function rowsFor(control, amountText) {
    const { where, who } = describe(control);
    return [["பகுதி (Section)", where], ["பெயர் (Name)", who], ["தொகை (Amount)", amountText]].filter(([, value]) => value);
  }

  let asking = false;   // one popup at a time

  // ---------- A money box with money in it is entered ----------
  document.addEventListener("focusin", (e) => {
    const box = e.target.closest?.(MONEY_BOX);
    if (!box || box.readOnly || box.disabled || box.dataset.editOk || asking || !(rupees(box) > 0)) return;
    e.stopImmediatePropagation();   // the page's own focus handlers (plain digits while typing ...) wait for the answer
    box.blur();
    asking = true;
    askDialog({
      title: "இந்த தொகையை மாற்றவா? (Change this amount?)",
      message: "இந்த தொகை ஏற்கனவே பதிவாகியுள்ளது. (This amount is already saved.)",
      rows: rowsFor(box, formatRupees(rupees(box))),
      okText: "மாற்று (Change)",
      cancelText: "வேண்டாம் (No)",
    }).then((answer) => {
      asking = false;
      if (!answer) return;
      box.dataset.editOk = "1";
      box.focus();
      box.select();
    });
  }, true);

  document.addEventListener("focusout", (e) => { if (e.target.dataset?.editOk) delete e.target.dataset.editOk; });   // locked again

  // ---------- A ticked payment is unticked ----------
  document.addEventListener("click", (e) => {
    const tick = e.target.closest?.(PAID_TICK);
    if (!tick || tick.checked || tick.disabled || asking) return;   // checked is already the NEW state here: false = being unticked
    e.preventDefault();             // the tick stays on until the answer is yes
    e.stopPropagation();
    asking = true;
    const amount = tick.matches(".f-santha-check") ? Number(tick.dataset.amount) : parseMoney(tick.closest(".pay-flex").querySelector(".pay-fixed").textContent);
    askDialog({
      title: "இந்த கட்டணத்தை நீக்கவா? (Remove this payment?)",
      message: "டிக் நீக்கினால் இந்த தொகை 0 ஆகும். (Unticking sets this amount to 0.)",
      rows: rowsFor(tick, formatRupees(amount)),
      okText: "நீக்கு (Remove)",
      cancelText: "வேண்டாம் (No)",
      danger: true,
    }).then((answer) => {
      asking = false;
      if (!answer) return;
      tick.checked = false;
      tick.dispatchEvent(new Event("change", { bubbles: true }));   // the page reacts exactly as to a normal untick
    });
  }, true);
})();
