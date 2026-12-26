// "வரவு by receipt series" (owner, 25 Dec): in its own card under the by-type and by-item cards, the same வரவு grouped by receipt NUMBER, in blocks of 100 (one receipt book each):
// 1 - 100, 101 - 200 ... Each block shows how many receipts it holds and the money on them. The rows are the same kind of bars as barList (widgets.js).
// Counted: every தலைக்கட்டு வரி line (the `entries` summarize() gives, so a function with its head tax switched off adds none) and every other வரவு line
// of the selected functions, except fund collections (not festival வரவு, as in summarize()) and carry-over money (முந்தைய இருப்பு is not receipted).
// Money with no receipt number, and numbers that are not plain digits, get a row of their own at the end, so nothing disappears.

const RECEIPT_BOOK_SIZE = 100;
const RECEIPT_NONE_LABEL = "No receipt number";
const RECEIPT_ODD_LABEL = "Other receipt numbers";   // text, not digits (a typed "A-12")

// The receipted lines of `ids` as [{ receipt: "12", amount: 500 }, ...]; a line with no money is left out.
function receiptLines(ids, entries) {
  const carryKinds = new Set(INCOME_KINDS.filter((k) => k.isCarryOver).map((k) => k.key));
  const ledger = entries.map((e) => ({ receipt: e.receipt_no, amount: Number(e.santha) || 0 }));
  const others = incomeEntries
    .filter((r) => ids.has(r.function_id) && !isFundKind(r.kind) && !carryKinds.has(r.kind))
    .map((r) => ({ receipt: r.receipt_no, amount: Number(r.amount) || 0 }));
  return [...ledger, ...others].filter((l) => l.amount > 0);
}

// The bar-list items, blocks in number order, then the two catch-all rows (only when they hold something).
function receiptSeriesItems(ids, entries) {
  const blocks = new Map();   // block index -> { amount, count }
  const rest = { none: { amount: 0, count: 0 }, odd: { amount: 0, count: 0 } };
  const add = (row, amount) => { row.amount += amount; row.count += 1; };
  receiptLines(ids, entries).forEach(({ receipt, amount }) => {
    const text = String(receipt ?? "").trim();
    if (!text) return add(rest.none, amount);
    if (!/^\d+$/.test(text) || Number(text) < 1) return add(rest.odd, amount);
    const block = Math.floor((Number(text) - 1) / RECEIPT_BOOK_SIZE);
    if (!blocks.has(block)) blocks.set(block, { amount: 0, count: 0 });
    add(blocks.get(block), amount);
  });
  const named = (label, row, noun = "receipt") => ({ label: `${label}  (${row.count} ${noun}${row.count === 1 ? "" : "s"})`, amount: row.amount });
  return [
    ...[...blocks.keys()].sort((a, b) => a - b).map((b) => named(`${b * RECEIPT_BOOK_SIZE + 1} - ${(b + 1) * RECEIPT_BOOK_SIZE}`, blocks.get(b))),
    ...(rest.odd.count ? [named(RECEIPT_ODD_LABEL, rest.odd, "line")] : []),
    ...(rest.none.count ? [named(RECEIPT_NONE_LABEL, rest.none, "line")] : []),
  ];
}

// Fills #ex-receipt-series (its own card: left column, under the by-type card; the by-item card is on the right, see .ex-type-cards in style.css). Its percentages are of the money listed here, not of s.income.total (carry-over is not in this list).
function renderReceiptSeries(ids, entries) {
  const items = receiptSeriesItems(ids, entries);
  $("ex-receipt-series").innerHTML = barList(items, items.reduce((sum, i) => sum + i.amount, 0), "credit");
}
