// Starts the first reads of a visit EARLY (owner report: after login the data took too long). Before this file the page did:
//   password accepted -> wait for the green "Success" blink and the gate to leave (about 1.9 s) -> read members, functions and funds
//   -> wait for all three -> read this function's ledger and payments -> draw.
// Now the reads for members, functions, funds and the absent check start the moment the password is accepted (while the blink plays),
// and this function's ledger and payments start as soon as the (tiny) functions answer, without waiting for the members.
// The normal loaders (loadPeople, loadFunctions, loadFunds, loadLedgerEntries, refreshAllPayments) still run exactly as before; each one
// first asks takeEarly() for the read that is already under way, and falls back to asking itself. An early read is used ONCE and only
// within EARLY_READ_MAX_MS, so a later reload (after a save, or a tab opened a minute later) always reads fresh data.
const EARLY_READ_MAX_MS = 10000;
const earlyReads = {};
let earlyStarted = false;

// A database query only goes out once somebody waits for it, so Promise.resolve() is what actually sends it now.
const keepEarly = (name, query) => { earlyReads[name] = { promise: Promise.resolve(query), at: Date.now() }; };
function takeEarly(name) {
  const read = earlyReads[name];
  delete earlyReads[name];
  return read && Date.now() - read.at < EARLY_READ_MAX_MS ? read.promise : undefined;
}

function startEarlyReads() {   // safe to call twice: sign-in calls it, and unlockApp calls it for a visitor who was already signed in
  if (earlyStarted) return;
  earlyStarted = true;
  keepEarly("functions", functionsQuery());
  keepEarly("people", peopleQuery());
  keepEarly("funds", fundsQuery());
  absentColumnExists();   // absent.js remembers the answer
  earlyReads.functions.promise.then(({ data }) => {
    const funcId = pickFunctionId(data ?? [], selectedFunctionId);   // app.js: the same choice the pills will make
    if (!funcId) return;
    keepEarly(`ledger|${funcId}`, ledgerQuery(funcId));
    keepEarly(`pay|${funcId}`, paymentsQuery(funcId));   // all-payments.js
  });
}
