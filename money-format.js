// Money format shared by the Accounts page and the Dashboard, so an amount looks the same everywhere.
// Indian grouping: the last three digits, then pairs (12,34,567). Decimals only appear when the value has them.

function formatMoney(n) {
  return Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// Money as it is SHOWN (owner request, Heart Logic section 18): the rupee sign, a thin space, then the amount: "₹ 1,09,203". The gap is U+202F, the thin space that
// NEVER breaks a line (U+2009 looks the same but lets the sign sit alone on one line and the digits on the next in a narrow cell). The ONE place the sign and the gap
// are written, so every screen calls this and nobody types a "₹" by hand. Not for money input boxes (digits only) and not for column headings.
function formatRupees(n) {
  return `₹\u202F${formatMoney(n)}`;
}

// Whole rupees only: no decimal point, no minus, no letters. A pasted "12.5" becomes 12 (cut at the point), not 125.
function filterWholeNumber(el) {
  const cleaned = el.value.replace(/\..*$/, "").replace(/\D/g, "");
  if (cleaned !== el.value) el.value = cleaned;
}

// Reads what a money box (or a shown amount) holds, with or without the commas and the rupee sign ("1,23,456", "123456" and "₹ 1,23,456" all give 123456).
function parseMoney(text) {
  return parseFloat(String(text ?? "").replace(/[,₹\s]/g, "")) || 0;
}
