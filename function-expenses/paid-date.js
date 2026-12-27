// The day a head tax (தலைக்கட்டு வரி) was paid, printed on its receipt (owner request 27 Dec, "Warning: Heart Logic" given: "the date of the day the box was
// ticked", and the 2026 payments all 15.01.2026, later 16.01.2026: data only). Before this the receipt always printed TODAY, so an old receipt opened later showed the wrong day.
// It is stored per person and per function on the ledger row (ledger_entries.paid_on, functions-dashboard/supabase/migrate-paid-date.sql), saved by the same
// saveRow() as the tick. A tick always starts a NEW payment, so it sets today; an untick clears the date (the date follows the money, like the receipt number,
// money-rules.js). A ticked row with no date (paid before this existed) keeps no date, and its receipt prints today as it always did.
// Until the SQL has been run saveRow() does not send the column (the unknown column would fail every save). Loaded after money-rules.js, before app.js / receipt.js.

let paidDateSupported = false;   // set by paidDateColumnExists(); false until the database has the column
let paidDateQuestion = null;     // the one question, kept while it is under way
function paidDateColumnExists() {
  paidDateQuestion ??= client.from("ledger_entries").select("paid_on").limit(1).then(({ error }) => { paidDateSupported = !error; return paidDateSupported; });
  return paidDateQuestion;
}

// Ticks of this visit, by "function|person": "YYYY-MM-DD", or "" for an untick. The tick is noted BEFORE its save lands in ledgerEntries, because the receipt box
// opens at once and must already know the day.
const paidTicks = new Map();
const paidKey = (personId, funcId) => `${funcId}|${personId}`;
const notePaidTick = (personId, checked) => paidTicks.set(paidKey(personId, selectedFunctionId), checked ? todayIso() : "");

// The saved day of a person for the function on screen: "YYYY-MM-DD" or "".
function paidOnOf(personId) {
  const key = paidKey(personId, selectedFunctionId);
  return paidTicks.has(key) ? paidTicks.get(key) : ledgerEntries.find((e) => e.person_id === personId)?.paid_on ?? "";
}

// What saveRow adds to its payload: nothing (undefined) when the column is not there yet, or when the day is not known (another function is on screen and the
// row was not ticked this visit: the stored day stays as it is); null when not ticked; else the day.
function paidOnForSave(personId, funcId, checked) {
  if (!paidDateSupported) return undefined;
  if (!checked) return null;
  const key = paidKey(personId, funcId);
  if (paidTicks.has(key)) return paidTicks.get(key) || undefined;
  return funcId === selectedFunctionId ? paidOnOf(personId) || undefined : undefined;
}

// "2027-01-15" -> "15/01/2027" (the receipt's own format); "" when the person has no saved day.
function paidDateText(personId) {
  const [y, m, d] = paidOnOf(personId).split("-");
  return y && m && d ? `${d}/${m}/${y}` : "";
}
