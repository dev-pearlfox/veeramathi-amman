// Business rules shared by the Accounts page (function-expenses/) and the dashboard (functions-dashboard/), kept in
// ONE file so the two can never disagree about who belongs to a function.

// The society's usual functions. The dashboard's "Add New Function" box suggests these when clicked (a new name can
// still be typed). Add more Tamil names here as the society needs them.
const FUNCTION_NAMES = ["தை திருவிழா"];

// How a function is named everywhere (buttons, tables, receipts): the name, a dash, the year. No brackets (owner request 26 Dec): தை திருவிழா - 2027.
const functionLabel = (f) => `${f.name} - ${f.year}`;

// A person belongs to a function if they were created on or before the function's day: 16 January of its year, to the end of that day,
// Indian time (people.created_at, the "Created" column of the Members page). Someone added later is NOT in the older functions; a
// person with no created_at (an old database) is in every function.
const FUNCTION_DAY = "01-16";
const functionEnds = (fn) => new Date(`${fn.year}-${FUNCTION_DAY}T23:59:59+05:30`);
const startedBy = (p, fn) => !p.created_at || !fn || new Date(p.created_at) <= functionEnds(fn);

// Who belongs to `fn` at all: everyone who had started by then, plus anyone who already has an entry in it (recorded money never
// disappears from view). `entriesForFunction` must be the ledger rows of that one function.
function joinedPeople(allPeople, fn, entriesForFunction) {
  const hasEntry = new Set(entriesForFunction.map((e) => e.person_id));
  return allPeople.filter((p) => hasEntry.has(p.id) || startedBy(p, fn));
}

// Who is expected to take part in `fn`: those who joined it, except people flagged `avoid`, UNLESS they already have an entry
// for this function (so recorded money never disappears from view).
function eligiblePeople(allPeople, fn, entriesForFunction) {
  const hasEntry = new Set(entriesForFunction.map((e) => e.person_id));
  return joinedPeople(allPeople, fn, entriesForFunction).filter((p) => !p.avoid || hasEntry.has(p.id));
}

// Who OWES the head tax (தலைக்கட்டு வரி). A தலைக்கட்டு member should pay. An Others member (a donor) is NOT on the head-tax sheet and cannot be
// ticked there (owner, 12 Dec; owner again: donors may not pay it), so they never count as unpaid. The `|| paid` only keeps a payment that is
// already stored (a member who paid and was later moved to Donors): that money stays counted. isThalaikattu is in member-order.js.
const owesSantha = (p, paid) => isThalaikattu(p) || paid;

// "Ab." (absent): a person ticked absent for ONE function is away for that function only (ledger_entries.absent) and comes to the next ones.
// They do not give the head tax for it, so every count and total of that function leaves them out. A person who has already paid cannot be
// ticked absent (the Accounts page fades the box), so paid and absent never overlap. `entriesForFunction` must be the ledger rows of one function.
const absentIdsOf = (entriesForFunction) => new Set(entriesForFunction.filter((e) => e.absent).map((e) => e.person_id));
