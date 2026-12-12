// Receipt numbers are digits only. One listener for every box where a receipt number is typed, so no box can be forgotten.
// It runs in the CAPTURE phase on purpose: that is before the page's own input handlers (auto-save, the receipt popup, the filter),
// so they only ever see the cleaned value. Typing, pasting and dropping all arrive as an "input" event.
// Loaded before income.js and app.js. Styles: style.css (.digits-nudge).

const DIGITS_ONLY_BOXES = ".f-receipt, #receipt-no, td.ic-receipt input, #rs-start, #filter-receipt";   // sheet column, popup, income tabs, gear "start from", filter
const DIGITS_NUDGE_MS = 450;

document.addEventListener("input", (e) => {
  const box = e.target;
  if (!(box instanceof HTMLInputElement) || !box.matches(DIGITS_ONLY_BOXES)) return;
  const cleaned = box.value.replace(/[^0-9]/g, "");
  if (cleaned === box.value) return;
  // Keep the cursor where it was: count the digits that sit before it, and put it after the same number of digits.
  const digitsBeforeCursor = box.value.slice(0, box.selectionStart ?? box.value.length).replace(/[^0-9]/g, "").length;
  box.value = cleaned;
  box.setSelectionRange(digitsBeforeCursor, digitsBeforeCursor);
  // Say why the letter vanished: a short red flash, so it never looks like the keyboard is broken.
  box.classList.add("digits-nudge");
  clearTimeout(box._nudgeTimer);
  box._nudgeTimer = setTimeout(() => box.classList.remove("digits-nudge"), DIGITS_NUDGE_MS);
}, true);
