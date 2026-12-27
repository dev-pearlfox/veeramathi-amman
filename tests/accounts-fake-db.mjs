// An in-memory stand-in for Supabase for tests of the REAL Accounts page (function-expenses/index.html): made-up data, no network.
// Injected as the `supabase` global before the page runs (the page's own copy of the library must be blocked: route /vendor/ and the CDN to abort).
// Answers what the page asks of ANY table: select (eq / neq / in, maybeSingle / single), insert / upsert (onConflict), update, delete, auth.getSession.
// window.__db.tables is filled by the test (people, functions, ledger_entries, income_entries ...); window.__db.writes logs every write (table, op, values).
// rpc() always says the function does not exist, so the receipt counter stays off. (Members page: use members-fake-db.mjs instead.)

export const FAKE_ACCOUNTS_SUPABASE_JS = `(() => {
  const db = window.__db = { tables: {}, writes: [] };
  const matches = (q, r) => q.filters.every(([op, c, v]) => (op === "eq" ? r[c] === v : op === "neq" ? r[c] !== v : v.includes(r[c])));
  const query = (table) => {
    const q = { op: "select", filters: [], values: null, onConflict: "id", one: false, maybe: false };
    const rows = () => (db.tables[table] ??= []);
    const run = async () => {
      const hit = rows().filter((r) => matches(q, r));
      if (q.op === "select") return { data: q.one ? (hit[0] ?? null) : hit.map((r) => ({ ...r })), error: null };
      db.writes.push({ table, op: q.op, values: JSON.parse(JSON.stringify(q.values)) });
      if (q.op === "update") { hit.forEach((r) => Object.assign(r, q.values)); return { data: null, error: null }; }
      if (q.op === "delete") { db.tables[table] = rows().filter((r) => !matches(q, r)); return { data: null, error: null }; }
      const keys = q.onConflict.split(",");
      const old = rows().find((r) => keys.every((k) => r[k] === q.values[k]));
      if (old) Object.assign(old, q.values);   // like Postgres: only the columns that were sent change
      else rows().push({ receipt_no: "", ...q.values });
      return { data: null, error: null };
    };
    const api = {
      select() { return api; }, order() { return api; }, limit() { return api; },
      maybeSingle() { q.one = true; return api; }, single() { q.one = true; return api; },
      eq(c, v) { q.filters.push(["eq", c, v]); return api; }, neq(c, v) { q.filters.push(["neq", c, v]); return api; }, in(c, v) { q.filters.push(["in", c, v]); return api; },
      insert(v) { q.op = "upsert"; q.values = v; return api; }, update(v) { q.op = "update"; q.values = v; return api; }, delete() { q.op = "delete"; return api; },
      upsert(v, o) { q.op = "upsert"; q.values = v; q.onConflict = o?.onConflict ?? "id"; return api; },
      then(res, rej) { return run().then(res, rej); },
    };
    return api;
  };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: "test" } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
    from: (t) => query(t), rpc: async () => ({ data: null, error: { code: "42883", message: "function does not exist (test)" } }),
  }) };
})();`;
