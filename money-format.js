// Money format shared by the Accounts page and the Dashboard, so an amount looks the same everywhere.
// Indian grouping: the last three digits, then pairs (12,34,567). Decimals only appear when the value has them.

function formatMoney(n) {
  return (Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });   // text that is not a number shows 0, never NaN
}

// Money as it is SHOWN (owner request, Heart Logic section 18): the rupee sign, a thin space, then the amount: "₹ 1,09,203". The gap is U+202F, the thin space that
// NEVER breaks a line (U+2009 looks the same but lets the sign sit alone on one line and the digits on the next in a narrow cell). The ONE place the sign and the gap
// are written, so every screen calls this and nobody types a "₹" by hand. Not for money input boxes (digits only) and not for column headings.
function formatRupees(n) {
  return `₹\u202F${formatMoney(n)}`;
}

// Whole rupees only: no decimal point, no minus, no letters. A pasted "12.5" becomes 12 (cut at the point), not 125.
// TYPED the same way: after the point is cut ("1500." -> "1500"), the digits that follow ("50") are the paise and are ignored too, so "1500.50" is 1500 and
// never 150050 (the cut point used to vanish and the paise were glued on as rupees). The box remembers the cut in data-point-cut until the typist
// deletes, leaves the box or presses Enter. Whole rupees is the rule of the whole app: there is no paise anywhere.
function filterWholeNumber(el) {
  const raw = el.value, kept = el.dataset.pointCut;
  if (kept !== undefined && raw.length > kept.length && raw.startsWith(kept)) { el.value = kept; return; }   // a digit typed after the cut point: ignored
  delete el.dataset.pointCut;   // anything else (a delete, a replaced text, a new paste) starts afresh
  const cleaned = raw.replace(/\..*$/, "").replace(/\D/g, "");
  if (raw.includes(".") && cleaned) el.dataset.pointCut = cleaned;   // only after digits: a point in an EMPTY box is just dropped (an empty memory would swallow every later digit, and Backspace has nothing to delete to clear it)
  if (cleaned !== raw) el.value = cleaned;
}
if (typeof document !== "undefined") {   // the box is done with: the next visit (or the next line) starts afresh
  document.addEventListener("focusout", (e) => { if (e.target.dataset) delete e.target.dataset.pointCut; });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset) delete e.target.dataset.pointCut; });
}

// Reads what a money box (or a shown amount) holds, with or without the commas and the rupee sign ("1,23,456", "123456" and "₹ 1,23,456" all give 123456).
function parseMoney(text) {
  return parseFloat(String(text ?? "").replace(/[,₹\s]/g, "")) || 0;
}
