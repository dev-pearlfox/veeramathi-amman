// A receipt number belongs to ONE payment. When the box shows a number that another line of the same function already carries, it says so under
// the picture AND holds WhatsApp, Print, Save and close and Add to A4 sheet until the number is changed (owner decision, 28 Dec, after "Warning:
// Heart Logic"; before that it only warned. HEART_LOGIC 13f). The numbers come from one counter in the database (receipt-settings.js), so a clash
// means a typed number or an old book that repeats one. There is no "save anyway".
// Asked of the database, not of what is on screen, because the numbers live in two tables (head tax: ledger_entries, every other
// payment: income_entries) and a tab only holds its own.
// receipt.js keeps the flag (receiptNumberTaken): true from the moment a number is typed until this check has answered.

let receiptDupAsk = 0;   // the newest question: an older answer that arrives late is thrown away

// Who else has this number in this function, as a list of names. `tr` is the row the box is open on; its own line is left out.
async function receiptNumberHolders(number, tr, funcId) {
  const ownPerson = tr.dataset.person ?? null, ownLine = tr.dataset.id ?? null;
  const [ledger, lines] = await Promise.all([
    client.from("ledger_entries").select("person_id").eq("function_id", funcId).eq("receipt_no", number),
    client.from("income_entries").select("id, name, name_en").eq("function_id", funcId).eq("receipt_no", number),
  ]);
  if (ledger.error || lines.error) return [];   // a failed check must not look like a clash (or the box could never be used offline)
  const heads = ledger.data.filter((l) => l.person_id !== ownPerson).map((l) => displayName(people.find((p) => p.id === l.person_id) ?? {}) || "a member");
  const others = lines.data.filter((l) => l.id !== ownLine).map((l) => l.name || l.name_en || "a donor");
  return [...heads, ...others];
}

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
  note.textContent = `Number ${number} is already on ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` and ${names.length - 2} more` : ""} in this function. Change the number: nothing can be sent, printed or saved until it is different.`;
  const box = receiptEl("receipt-no");
  if (document.activeElement !== box) box.focus();   // the button that had the cursor is off now
}
