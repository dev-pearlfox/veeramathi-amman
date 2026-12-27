// Two rules about a payment's money (owner, 21 Dec), kept in the places that save money:
//   1. Money removed (the amount cleared / 0, or the தலைக்கட்டு வரி / முடி காணிக்கை tick taken off): the line's receipt number is removed
//      too (and its date, where the table has one), and the number goes back to the counter when it is the latest one
//      (receipt-settings.js giveBackReceiptNumber). Income tabs: income.js; Overview boxes: all-payments.js; head tax: app.js.
//   2. Money entered on a line with no date, in a table that has a தேதி column: the date becomes today.
//      A date that is already there is never replaced.
//   3. From 2027 on (owner, 28 Dec, "Warning: Heart Logic" given): a donation line's date (இரசீது தேதி) is ALWAYS the day its money was last entered or
//      changed, set by the app only (the date box is read-only). Earlier years keep rule 2. Head taxes already work this way (paid-date.js: the tick day).
// todayIso and autoDateFunction are the shared pieces: today's date on this device as "YYYY-MM-DD", the value a date box and income_entries.received_on use.
const todayIso = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};
const AUTO_DATE_FROM_YEAR = 2027;
const autoDateFunction = (funcId) => (functionsList.find((f) => f.id === funcId)?.year ?? 0) >= AUTO_DATE_FROM_YEAR;   // functionsList: app.js, read only when called
