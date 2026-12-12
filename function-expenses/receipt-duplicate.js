// A receipt number should belong to one payment. When the box shows a number that another line of the same function already carries,
// it says so under the picture (HEART_LOGIC 13a). It only WARNS: it never blocks, because an old book may legitimately repeat a number,
// and the owner decides. Two phones each keep their own "Next N" counter (receipt-settings.js), so this is where they meet.
// Asked of the database, not of what is on screen, because the numbers live in two tables (head tax: ledger_entries, every other
// payment: income_entries) and a tab only holds its own.

let receiptDupAsk = 0;   // the newest question: an older answer that arrives late is thrown away

// Who else has this number in this function, as a list of names. `tr` is the row the box is open on; its own line is left out.
async function receiptNumberHolders(number, tr, funcId) {
  const ownPerson = tr.dataset.person ?? null, ownLine = tr.dataset.id ?? null;
  const [ledger, lines] = await Promise.all([
    client.from("ledger_entries").select("person_id").eq("function_id", funcId).eq("receipt_no", number),
    client.from("income_entries").select("id, name, name_en").eq("function_id", funcId).eq("receipt_no", number),
  ]);
  if (ledger.error || lines.error) return [];   // a failed check must not look like a warning
  const heads = ledger.data.filter((l) => l.person_id !== ownPerson).map((l) => displayName(people.find((p) => p.id === l.person_id) ?? {}) || "a member");
  const others = lines.data.filter((l) => l.id !== ownLine).map((l) => l.name || l.name_en || "a donor");
  return [...heads, ...others];
}

// Called by receipt.js when the box opens and when the number is typed.
async function checkReceiptDuplicate() {
  const note = receiptEl("receipt-dup"), mine = ++receiptDupAsk;
  const number = receiptData?.receipt ?? "", row = receiptRow, funcId = selectedFunctionId;
  note.textContent = "";
  if (!number || !row) return;
  let names;
  try { names = await receiptNumberHolders(number, row, funcId); } catch { return; }
  if (mine !== receiptDupAsk || receiptRow !== row) return;
  if (names.length) note.textContent = `Number ${number} is already on ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` and ${names.length - 2} more` : ""} in this function. Check it before you send.`;
}
