// A new function starts with last year's செலவு lines (owner request 27 Dec). When the Add Function form (admin.js) makes a function, the lines of the
// NEWEST EARLIER function with the same name (தை திருவிழா 2026 for தை திருவிழா 2027) are copied into it: the description only. Every amount is
// 0 (the Accounts page shows an empty box) and every note is empty, so the clerk just types this year's money. There is no button: it happens by itself.
// Nothing is copied when there is no earlier function of that name, or it has no lines. A failed copy never stops the function from being added.

// The newest function with the same name and an EARLIER year (a gap year is fine: 2029 copies 2027 when there is no 2028).
function previousSameNameFunction(name, year) {
  const wanted = name.trim().toLowerCase();
  return functionsList.filter((f) => f.year < year && f.name.trim().toLowerCase() === wanted).sort((a, b) => b.year - a.year)[0] || null;
}

// { from, names, error }: the function the lines come from (null = nothing to copy from), their descriptions in the order they were typed
// (empty descriptions left out), and the database error if the lines could not be read. Read from the database, not from what the page loaded earlier:
// the Accounts page may have changed them since.
async function expenseLinesToCopy(name, year) {
  const from = previousSameNameFunction(name, year);
  if (!from) return { from: null, names: [], error: null };
  const { data, error } = await client.from("expense_entries").select("name").eq("function_id", from.id).order("created_at").order("id");
  if (error) return { from, names: [], error };
  return { from, names: data.map((r) => (r.name || "").trim()).filter(Boolean), error: null };
}

// Adds the lines to the new function. `created_at` is set one millisecond apart: a plain batch would give every line the same time and the Accounts page
// (which sorts by it) would then show them in a random order.
async function copyExpenseLines(functionId, names) {
  if (!names.length) return { error: null };
  const start = Date.now();
  return client.from("expense_entries").insert(names.map((name, i) => ({ function_id: functionId, name, amount: 0, note: "", created_at: new Date(start + i).toISOString() })));
}
