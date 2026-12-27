// The REAL functions-dashboard/supabase/migrate-log-history.sql run in a small in-memory Postgres (PGlite) with invented rows. Checks the 90-day keep,
// that the receipt counter is logged when it is set back or replaced (and NOT on every normal receipt), that a table without a uuid id still logs,
// and that a failing log can never block a save. PGlite is not part of the project: see the top of tests/noticeboard-limit-sql.mjs.
import { readFileSync, existsSync } from "node:fs";
const lib = process.env.PGLITE ?? "/tmp/pgt/node_modules/@electric-sql/pglite/dist/index.js";
if (!existsSync(lib)) { console.log("FAIL PGlite is not installed"); process.exit(1); }
const { PGlite } = await import(lib);
const { pgcrypto } = await import(lib.replace("index.js", "contrib/pgcrypto.js"));
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); c ? pass++ : fail++; };
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(`create role anon nologin; create role authenticated nologin; create schema if not exists auth;
  create or replace function auth.uid() returns uuid language sql as $$ select null::uuid $$;`);
for (const f of ["schema.sql", "migrate-receipt-counter.sql", "migrate-log-history.sql"]) await db.exec(readFileSync("functions-dashboard/supabase/" + f, "utf8"));
const n = async (where = "true") => Number((await db.query(`select count(*) c from change_log where ${where}`)).rows[0].c);
const as = (email) => db.exec(`select set_config('request.jwt.claims', '{"email":"${email}"}', false)`);
await as("accounts@veeramathi.local");

// ---- 90 days ----
await db.exec(`insert into change_log (at, table_name, action, label) values (now() - interval '89 days', 'people', 'added', 'Test 89'), (now() - interval '91 days', 'people', 'added', 'Test 91'), (now() - interval '40 days', 'people', 'added', 'Test 40');`);
await db.exec(`insert into functions (name, year, santha_amount) values ('Test Function', 2027, 1500)`);   // a new log row triggers the clean-up
ok(await n("label = 'Test 89'") === 1 && await n("label = 'Test 40'") === 1, "rows 40 and 89 days old are kept");
ok(await n("label = 'Test 91'") === 0, "a row 91 days old is removed");
ok(await n("table_name = 'functions' and action = 'added'") === 1, "an ordinary add is still logged");

// ---- the receipt counter ----
const before = await n("table_name = 'receipt_counter'");
for (let i = 0; i < 5; i++) await db.query("select take_receipt_number()");
ok(await n("table_name = 'receipt_counter'") === before, "taking 5 receipt numbers (the counter moving up) writes NO log rows");
await db.query("select set_receipt_counter(500)");
ok(await n("table_name = 'receipt_counter'") === before, "setting the counter UP is a normal move too: not logged");
await db.query("select set_receipt_counter(3)");
const r = (await db.query("select * from change_log where table_name = 'receipt_counter' order by id desc limit 1")).rows[0];
ok(r && r.action === "changed" && r.label === "Next receipt number" && r.who === "accounts@veeramathi.local", "setting the counter BACK is logged, with a label and who did it");
ok(r && JSON.stringify(r.changes.next_no) === "[500,3]", "the log shows the old and the new number (500 -> 3)");
await db.query("select give_back_receipt_number(2)");   // counter is 3, so 2 goes back to... 2 (needs next_no = n + 1)
ok(await n("table_name = 'receipt_counter'") === before + 2, "giving a number back (counter moves down) is logged");
await db.exec("delete from receipt_counter");
ok(await n("table_name = 'receipt_counter' and action = 'deleted'") === 1, "deleting the counter row is logged");
await db.exec("insert into receipt_counter (id, next_no) values (1, 9)");
ok(await n("table_name = 'receipt_counter' and action = 'added'") === 1, "a new counter row is logged");

// ---- a failing log never blocks a save ----
await db.exec("alter table change_log add constraint test_break check (label <> 'Break me')");
let blocked = false; try { await db.exec("insert into functions (name, year, santha_amount) values ('Break me', 2028, 1)"); } catch { blocked = true; }
ok(!blocked && Number((await db.query("select count(*) c from functions where year = 2028")).rows[0].c) === 1, "when writing the log fails, the save still goes through");

// ---- the log is read-only for the pages ----
await db.exec("set role authenticated");
let denied = 0; for (const q of ["delete from change_log", "update change_log set label = 'x'", "insert into change_log (table_name, action) values ('x','added')"]) { try { await db.exec(q); } catch { denied++; } }
ok(denied === 3, "a logged-in page cannot add, edit or erase log rows");
await db.exec("reset role");
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
