// The All tab's money controls (the table itself is drawn by all-view.js, the payment boxes by all-payments.js): the தலைக்கட்டு வரி tick
// and the receipt number of the rows.
//
// There is NO adding of people here (owner decision, 14 Dec): the All tab only lists them. A person is added on the Members page.

const allBody = document.getElementById("income-body");

allBody.addEventListener("input", (e) => {
  if (incomeView !== ALL_VIEW) return;
  if (e.target.classList.contains("f-receipt")) {   // a receipt number: the same debounced save as on the sheet
    const tr = e.target.closest("tr");
    scheduleSave(tr.dataset.person, tr, false);
  }
});

allBody.addEventListener("change", (e) => {
  if (incomeView !== ALL_VIEW || !e.target.classList.contains("f-santha-check")) return;
  fillReceiptFields(e.target.closest("tr"));   // all-view.js: the receipt box reads these
  santhaTicked(e.target);                      // app.js: saves, numbers the receipt, offers the receipt box
  updateAllTotal();
});
