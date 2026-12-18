// Which receipts ONE person has in the open function (owner request 26 Dec). The receipt box (receipt.js) shows one receipt at a time; when the person has more,
// receipt-carousel.js adds the arrows. The receipts of a person are:
//   - the தலைக்கட்டு வரி, when its box is ticked (the Overview's row or the sheet's row, whichever the clerk is on), then
//   - every paid line (amount above 0) of every payment tab, in the order of the Overview's columns (all-payments.js: allPay, payKinds).
// receiptSetFor(tr) answers for the receipt the box is opening on: { items: [{ key, tr }], index } (each tr is a row receipt.js can read), or null when the
// person cannot be told or has no other receipt. Needs people, rollText, incomeView / ALL_VIEW, selectedFunctionId (app.js, all-view.js), fillReceiptFields
// (all-view.js) and allPay, payKinds, paymentsOf, payRollKey, payReceiptRow, refreshAllPayments (all-payments.js).

// A payment row (a tab's row, or the one all-payments.js builds) carries its line's id; a தலைக்கட்டு வரி row does not.
const receiptKeyOf = (tr) => (tr.dataset.id ? `pay:${tr.dataset.id}` : "head");

// The sheet's rows and the Overview's rows say whose they are (data-person); a donation row says it by its Roll No. box.
function receiptPersonOf(tr) {
  if (tr.dataset.person) return people.find((p) => p.id === tr.dataset.person);
  const roll = payRollKey(tr.querySelector('.f-income[data-field="roll"]')?.value);
  return roll ? people.find((p) => payRollKey(rollText(p)) === roll) : undefined;
}

// The person's தலைக்கட்டு வரி row if it is paid: on the Overview its own row, anywhere else the sheet's.
function headTaxRowOf(personId) {
  const onOverview = incomeView === ALL_VIEW ? document.querySelector(`#income-body tr.all-row[data-person="${personId}"]`) : null;
  const row = onOverview ?? document.querySelector(`#sheet-body tr[data-person="${personId}"]`);
  return row?.querySelector(".f-santha-check")?.checked ? row : null;
}

async function receiptSetFor(tr) {
  const person = receiptPersonOf(tr);
  if (!person) return null;
  if (incomeView !== ALL_VIEW) await refreshAllPayments();   // the Overview reads the other tabs' lines when it opens; from anywhere else they are read now, so none is missed
  const here = receiptKeyOf(tr), items = [];
  const head = here === "head" ? tr : headTaxRowOf(person.id);
  if (head) {
    if (head.classList.contains("all-row")) fillReceiptFields(head);   // the hidden name / place / mobile boxes receipt.js reads
    items.push({ key: "head", tr: head });
  }
  if (allPay.funcId === selectedFunctionId) {
    payKinds().forEach((kind) => paymentsOf(person, kind.key).filter((line) => Number(line.amount) > 0).forEach((line) => {
      const key = `pay:${line.id}`;
      items.push({ key, tr: key === here ? tr : payReceiptRow(person, kind.key, line) });   // the row the box already has stays as it is
    }));
  }
  const index = items.findIndex((item) => item.key === here);
  return items.length > 1 && index >= 0 ? { items, index } : null;
}
