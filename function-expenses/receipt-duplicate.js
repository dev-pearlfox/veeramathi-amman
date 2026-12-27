// A receipt number belongs to ONE payment, in the WHOLE project: no other line of any function or year may carry it (owner decision, 30 Dec, after
// "Warning: Heart Logic"; until 28 Dec a clash only warned, until 30 Dec it was only looked for inside the same function. HEART_LOGIC 13f).
// Two places enforce it:
//   1. the receipt box: when it shows a number that another line already carries, it says so under the picture AND holds WhatsApp, Print, Save and
//      close and Add to A4 sheet until the number is changed. There is no "save anyway".
//   2. the three places that WRITE a typed number (saveRow in app.js, saveIncome in income.js, savePayReceipt in all-payments.js) ask receiptWriteClash
//      first and leave the number out of the save when it is taken; the rest of the line still saves. A number that is unchanged is never asked
//      about, so the numbers already given in 2026 are never touched, even if two of them should happen to be equal.
// Asked of the database, not of what is on screen, because the numbers live in two tables (head tax: ledger_entries, every other
// payment: income_entries) and a tab only holds its own. A failed check (offline) never looks like a clash.
// receipt.js keeps the flag (receiptNumberTaken): true from the moment a number is typed until this check has answered.

let receiptDupAsk = 0;   // the newest question: an older answer that arrives late is thrown away

// Who else has this number anywhere in the project, as a list of names; a holder in ANOTHER function is followed by that function's name and year.
// `tr` is the row the box is open on (only its data-person / data-id are read): its own line, in its own function, is left out.
async function receiptNumberHolders(number, tr, funcId) {
  const ownPerson = tr.dataset.person ?? null, ownLine = tr.dataset.id ?? null;
  const [ledger, lines] = await Promise.all([
    client.from("ledger_entries").select("person_id, function_id").eq("receipt_no", number),
    client.from("income_entries").select("id, name, name_en, function_id").eq("receipt_no", number),
  ]);
  if (ledger.error || lines.error) return [];   // a failed check must not look like a clash (or the box could never be used offline)
  const where = (fid) => { const f = fid === funcId ? null : functionsList.find((x) => x.id === fid); return f ? ` (${functionLabel(f)})` : ""; };
  const heads = ledger.data.filter((l) => l.function_id !== funcId || l.person_id !== ownPerson).map((l) => (displayName(people.find((p) => p.id === l.person_id) ?? {}) || "a member") + where(l.function_id));
  const others = lines.data.filter((l) => l.id !== ownLine).map((l) => (l.name || l.name_en || "a donor") + where(l.function_id));
  return [...heads, ...others];
}

// The write guard (see the top): "" when `number` may be saved, else the sentence to show. `saved` is the number the line already has in the database,
// which is never asked about again. `own` is anything with a dataset (data-person / data-id) that names the line, as receiptNumberHolders reads it.
async function receiptWriteClash(number, own, funcId, saved = "") {
  if (!number || number === saved) return "";
  let names = [];
  try { names = await receiptNumberHolders(number, own, funcId); } catch { /* a failed check lets the save through, as above */ }
  return names.length ? `Receipt number ${number} is already used by ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` and ${names.length - 2} more` : ""}. It was NOT saved: a receipt number can be used only once in the whole project.` : "";
}

// A refused number must not stay on screen as if it were saved. A cell that is not being typed in goes back at once; the cell being typed in goes back
// when the clerk leaves it (the save fires 700 ms after a key, so "10" on the way to "101" is not wiped). Going back is an ordinary `input`, so the page's
// own line and its save follow, as for any typed change.
function refuseTypedNumber(cell, number, saved) {
  if (!cell || !cell.isConnected) return;
  cell.dataset.refusedNumber = number;
  cell.dataset.savedNumber = saved;
  if (document.activeElement !== cell) putRefusedNumberBack(cell);
}
function putRefusedNumberBack(cell) {
  const stillThere = cell.value.trim() === cell.dataset.refusedNumber;   // typed on since: that newer number has its own check
  const saved = cell.dataset.savedNumber;
  delete cell.dataset.refusedNumber;
  delete cell.dataset.savedNumber;
  if (!stillThere) return;
  cell.value = saved;
  cell.dispatchEvent(new Event("input", { bubbles: true }));
}
document.addEventListener("focusout", (e) => { if (e.target.dataset?.refusedNumber !== undefined) putRefusedNumberBack(e.target); });

// The OTHER receipts of the person's stack (the arrows, receipt-carousel.js): the box checks only the one in view, but "All receipts" also sends and files the
// others, so each of them is asked too (owner, 28 Dec). Returns what receipt-all.js shows: ["Number 105 (Name One) is already on Name Two", ...]; empty = all clear.
async function otherReceiptClashes() {
  const set = window.receiptCarousel?.all(), funcId = selectedFunctionId;
  if (!set) return [];
  const asked = set.items.filter((_, n) => n !== set.index).map((item) => ({ item, d: receiptDetails(item.tr) })).filter(({ d }) => d.receipt);
  const holders = await Promise.all(asked.map(({ item, d }) => receiptNumberHolders(d.receipt, item.tr, funcId).catch(() => [])));
  return asked.flatMap(({ d }, n) => (holders[n].length ? [`Number ${d.receipt} (${d.name}) is already on ${holders[n].slice(0, 2).join(", ")}`] : []));
}

// Called by receipt.js when the box opens and 400 ms after the number is typed.
async function checkReceiptDuplicate() {
  const note = receiptEl("receipt-dup"), mine = ++receiptDupAsk;
  const number = receiptData?.receipt ?? "", row = receiptRow, funcId = selectedFunctionId;
  note.textContent = "";
  if (!number || !row) { receiptNumberTaken = false; return; }
  let names = [];
  try { names = await receiptNumberHolders(number, row, funcId); } catch { /* a failed check lets the box work, as with any error above */ }
  if (mine !== receiptDupAsk || receiptRow !== row) return;
  receiptNumberTaken = names.length > 0;
  syncReceiptActions();
  if (!names.length) return;
  note.textContent = `Number ${number} is already on ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` and ${names.length - 2} more` : ""} anywhere in the project: a receipt number can be used only once. Change the number: nothing can be sent, printed or saved until it is different.`;
  const box = receiptEl("receipt-no");
  if (document.activeElement !== box) box.focus();   // the button that had the cursor is off now
}
