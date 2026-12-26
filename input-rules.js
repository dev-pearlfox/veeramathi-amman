// Keeps the WRONG characters out of every box that holds a number (owner request 26 Dec: "the S.No and Roll No filters let me type text, this is basic,
// correct it in all areas"). inputmode="numeric" only changes the keypad on a phone: a computer keyboard and a paste can still put letters in.
//
// ONE table says which boxes take which characters, and ONE listener on the document applies it. A box that is drawn later (a row, a filter header that is
// redrawn on every tab change) needs no code of its own: add its selector to the table. It runs in the CAPTURE phase, so it cleans the text BEFORE
// the page's own "input" listeners (the filters, the clear x button) read it, and they only ever see the cleaned value. The caret stays where the
// typist was, and a paste is cleaned too.
//
// Not here: money boxes that already cut to whole rupees themselves (filterWholeNumber in money-format.js), and every name, address and note box (they
// take any text). Shared by the Accounts page, the Members page and the Dashboard.

(function () {
  // What each rule REMOVES.
  const DIGITS = /\D/g;                 // numbers only: S.No., receipt number, a year
  const ROLL = /[^\dDd]/g;              // a Roll No. is 1001 or a donor's D12: digits and the donor letter D
  const PHONE = /[^\d+]/g;              // a mobile or a filter on it: digits and the country "+" (the spaces of "98765 43210" are for reading only, the page adds them)
  const MONEY = /[^\d,.]/g;             // an amount filter: digits, and the comma and point of "1,20,000.50"
  const DATE = /[^\d\-/.]/g;            // a date filter: 25-12-2026, 2026-12-25, 25/12/2026

  const RULES = [
    [DIGITS, [
      "#filter-sno", '.filter-input[data-filter="sno"]', '.filter-input[data-lf="sno"]', "#filter-people-sno",   // the S.No. filters of every tab
      "#filter-receipt", '.filter-input[data-lf="receipt"]', ".f-receipt", '.f-income[data-field="receipt"]',   // the receipt number: filters and the boxes
      "#receipt-no", "#rs-start",                                                                              // the receipt box and "starting receipt number"
      "#function-year",                                                                                        // the Dashboard's year
    ]],
    [ROLL, ["#filter-roll", '.filter-input[data-filter="roll"]', '.filter-input[data-lf="roll"]', '.f-income[data-field="roll"]']],
    [PHONE, [
      "#filter-mobile", '.filter-input[data-filter="mobile"]', '.filter-input[data-lf="phone"]',                // the mobile filters
      '.cell-input[data-field="mobile"]', '.cell-input[data-field="mobile2"]', "#new-m-mobile", "#new-m-mobile2",   // the number part of a member's mobile (the country code is its own button)
      '.f-income[data-field="phone"]',                                                                        // the mobile box of a donation line
    ]],
    [MONEY, [
      '.filter-input[data-lf="amount"]', '.filter-input[data-filter^="pay:"]',                                   // the amount filters of the line tabs and of the Overview
      "#filter-people-santha", "#filter-people-total", '[id^="filter-people-kind-"]',                          // the Dashboard's people table filters
    ]],
    [DATE, ["#filter-created", "#filter-dob", '.filter-input[data-lf="date"]']],
  ].map(([drop, selectors]) => [drop, selectors.join(",")]);

  const ruleOf = (el) => RULES.find(([, selector]) => el.matches(selector));

  // Cuts the removed characters out of the box and puts the caret back where it was (counting only what was kept in front of it).
  function clean(el, drop) {
    const before = el.value, after = before.replace(drop, "");
    if (after === before) return;
    const caret = el.selectionStart;
    el.value = after;
    if (caret !== null) { const kept = before.slice(0, caret).replace(drop, "").length; el.setSelectionRange(kept, kept); }
  }

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (e.isComposing || !(el instanceof HTMLInputElement)) return;
    const rule = ruleOf(el);
    if (rule) clean(el, rule[0]);
  }, true);
})();
