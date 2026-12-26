// A tiny in-memory stand-in for Supabase, for tests of the REAL Members page (members.js) with made-up people: no network, no real data.
// It is injected as the `supabase` global (the page loads it from a CDN, which the tests block). It answers only what the page asks:
// from("people").select / order / update / insert / eq / single, auth.getSession, and it enforces the database's own rule
// people_family_no_unique = (member_group, coalesce(family_group, 0), member_no) is unique, answering code 23505 like Postgres.
// window.__db.people is the table; window.__db.updates logs every update (id, values) in order; window.__db.failNext(n, skip) makes n updates fail, after letting `skip` updates through (a connection that drops half-way).

export const FAKE_SUPABASE_JS = `(() => {
  const db = window.__db = { people: [], updates: [], failures: 0, skip: 0, failNext(n = 1, skip = 0) { this.failures = n; this.skip = skip; } };
  const keyOf = (p) => [p.member_group ?? "thalaikattu", p.family_group ?? 0, p.member_no].join("|");
  const clash = (rows) => { const seen = new Set(); for (const p of rows) { if (p.member_no == null) continue; const k = keyOf(p); if (seen.has(k)) return true; seen.add(k); } return false; };
  const query = () => {
    const q = { op: "select", orders: [], filters: [], values: null, one: false };
    const run = async () => {
      let rows = db.people.filter((p) => q.filters.every(([c, v]) => p[c] === v));
      if (q.op === "select") {
        for (const [c, asc] of [...q.orders].reverse()) rows = [...rows].sort((a, b) => ((a[c] ?? 1e9) > (b[c] ?? 1e9) ? 1 : (a[c] ?? 1e9) < (b[c] ?? 1e9) ? -1 : 0) * (asc ? 1 : -1));
        return { data: rows.map((p) => ({ ...p })), error: null };
      }
      if (q.op === "update") {
        db.updates.push({ filters: q.filters.map(([c, v]) => v), values: { ...q.values } });
        if (db.skip > 0) db.skip--; else if (db.failures > 0) { db.failures--; return { data: null, error: { code: "08006", message: "network down (test)" } }; }
        const before = db.people.map((p) => ({ ...p }));
        rows.forEach((p) => Object.assign(p, q.values));
        if (clash(db.people)) { db.people.splice(0, db.people.length, ...before); return { data: null, error: { code: "23505", message: 'duplicate key value violates unique constraint "people_family_no_unique"' } }; }
        return { data: null, error: null };
      }
      if (q.op === "insert") {
        const row = { id: "new-" + (db.people.length + 1), created_at: new Date().toISOString(), avoid: false, ...q.values };
        if (clash([...db.people, row])) return { data: null, error: { code: "23505", message: 'duplicate key value violates unique constraint "people_family_no_unique"' } };
        db.people.push(row);
        return { data: q.one ? { ...row } : [{ ...row }], error: null };
      }
    };
    const api = {
      select() { return api; }, single() { q.one = true; return api; },
      order(c, o = {}) { q.orders.push([c, o.ascending !== false]); return api; },
      update(v) { q.op = "update"; q.values = v; return api; }, insert(v) { q.op = "insert"; q.values = v; return api; },
      eq(c, v) { q.filters.push([c, v]); return api; },
      then(res, rej) { return run().then(res, rej); },
    };
    return api;
  };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: "test" } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
    from: () => query(),
  }) };
})();`;

// Made-up people: table 1 has 4 members, table 2 has 3, table 3 has 2, and 2 Donors (no table, no Roll No.). Roll No. is permanent and never reused.
export function fakePeople() {
  const people = [];
  let roll = 1000;
  const tables = { 1: 4, 2: 3, 3: 2 };
  for (const [family, count] of Object.entries(tables)) {
    for (let no = 1; no <= count; no++) {
      roll++;
      people.push({ id: `p${roll}`, member_group: "thalaikattu", family_group: Number(family), member_no: no, roll_number: String(roll), donor_no: null,
        name: `பெயர் ${roll}`, name_en: `Person ${roll}`, place: "Town", postal_address: null, mobile: "98765" + String(roll).padStart(5, "0"), mobile2: null, dob: null, avoid: false,
        created_at: "2026-12-2" + family + "T08:00:00+05:30" });
    }
  }
  [1, 2].forEach((no) => people.push({ id: `d${no}`, member_group: "others", family_group: null, member_no: no, roll_number: null, donor_no: no, name: `நன்கொடையாளர் ${no}`, name_en: `Donor ${no}`,
    place: "Town", postal_address: null, mobile: null, mobile2: null, dob: null, avoid: false, created_at: "2026-12-20T08:00:00+05:30" }));
  return people;
}
