// RESTORE DRILL (made-up data only). Proves the whole recovery chain works, so a bad night is not the first time it is tried:
//   a seeded database -> scripts/backup-export.sql (the nightly export) -> scripts/restore/make-import.py -> a NEW database rebuilt from
//   scripts/restore/build-order.txt -> every table identical (a content hash per table, so a dropped column cannot hide) -> the rules still hold.
// Also fails if a new migrate-/lock-/never- SQL file appears that build-order.txt does not list (the list would be stale).
// PGlite is not part of the project (same as tests/noticeboard-limit-sql.mjs): npm i @electric-sql/pglite in /tmp/pgt, or set PGLITE to its dist/index.js.
import { readFileSync, existsSync, readdirSync, writeFileSync, mkdtempSync, rmSync, chmodSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
const lib = process.env.PGLITE ?? "/tmp/pgt/node_modules/@electric-sql/pglite/dist/index.js";
if (!existsSync(lib)) { console.log("FAIL PGlite is not installed (see the top of this file)"); process.exit(1); }
const { PGlite } = await import(lib);
const { pgcrypto } = await import(join(dirname(lib), "contrib", "pgcrypto.js"));

let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };
const TABLES = ["change_log", "expense_entries", "functions", "fund_collections", "income_entries", "ledger_entries", "materials", "people", "receipt_counter"];
const order = readFileSync("scripts/restore/build-order.txt", "utf8").split("\n").filter((l) => l && !l.startsWith("#"));

// ---- the build list is not stale ----
const ONE_OFF = new Set(["migrate-mudi-kanikai.sql", "migrate-paid-date-2026.sql", "migrate-paid-date-2026-16jan.sql"]);   // data fixes, or already inside schema.sql
const unlisted = readdirSync("functions-dashboard/supabase").filter((f) => /^(migrate|lock|never)-.*\.sql$/.test(f) && !f.endsWith("-undo.sql")
  && !order.some((o) => o.endsWith("/" + f)) && !ONE_OFF.has(f));
ok(unlisted.length === 0, "build-order.txt lists every structure file" + (unlisted.length ? " (missing: " + unlisted.join(", ") + ")" : ""));

const newDb = async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin; create schema if not exists auth;
    create or replace function auth.uid() returns uuid language sql as $$ select null::uuid $$; create or replace function auth.role() returns text language sql as $$ select 'authenticated' $$;`);
  for (const f of order) await db.exec(readFileSync(f, "utf8"));
  return db;
};

// ---- the "live" database: made-up people and money, one finished (locked) year ----
const src = await newDb();
const F25 = "00000000-0000-4000-8000-000000000025", F26 = "00000000-0000-4000-8000-000000000026";
await src.exec(`
  insert into functions (id, name, year, santha_amount, completed, locked) values ('${F25}', 'Test Function', 2025, 1500, true, false), ('${F26}', 'Test Function', 2026, 2001, true, false);
  insert into people (id, name, name_en, roll_number, member_group, family_group, member_no, mobile) values
    ('00000000-0000-4000-8000-000000000001', 'Test One', 'Test One', 1001, 'thalaikattu', 1, 1, '9000000001'),
    ('00000000-0000-4000-8000-000000000002', 'Test Two', 'Test Two', 1002, 'thalaikattu', 2, 1, '9000000002');
  insert into ledger_entries (function_id, person_id, santha, santha_checked, total, absent)
    select f, p, 1500, true, 1500, false from (values ('${F25}'::uuid), ('${F26}'::uuid)) a(f), (select id p from people) b;
  insert into income_entries (function_id, kind, amount, name) values ('${F26}', 'donation', 5000, 'Test Donor'), ('${F25}', 'donation', 700, 'Test Donor');
  insert into expense_entries (function_id, name, amount) values ('${F26}', 'Test Flowers', 1200);
  insert into materials (function_id, item_name, quantity, unit, cost) values ('${F26}', 'Test Rice', 10, 'kg', 800);
  insert into fund_collections (function_id, title) values ('${F26}', 'Test Fund');
  update receipt_counter set next_no = 7;
  update functions set locked = true where year = 2025;`);
const hashes = async (db) => Object.fromEntries(await Promise.all(TABLES.map(async (t) =>
  [t, (await db.query(`select count(*)::int n, md5(coalesce(jsonb_agg(to_jsonb(x) order by x.id::text)::text, '')) h from public.${t} x`)).rows[0]])));
const before = await hashes(src);
ok(before.people.n === 2 && before.ledger_entries.n === 4 && before.change_log.n > 0, "the made-up database has people, money, a locked year and a change log");
const exported = (await src.query(readFileSync("scripts/backup-export.sql", "utf8"))).rows[0].data;
ok(Object.keys(exported.counts).length === 9, "the nightly export lists 9 tables");

// ---- the backup file -> restore files ----
const tmp = mkdtempSync(join(tmpdir(), "restore-drill-")); chmodSync(tmp, 0o700);
writeFileSync(join(tmp, "backup.json"), JSON.stringify(exported));
execFileSync("python3", ["scripts/restore/make-import.py", join(tmp, "backup.json"), join(tmp, "out")], { stdio: "pipe" });
const files = readdirSync(join(tmp, "out")).filter((f) => /^restore-\d+\.sql$/.test(f)).sort((a, b) => parseInt(a.slice(8)) - parseInt(b.slice(8)));
ok(files.length >= 3, "the loader wrote " + files.length + " restore files");

// ---- a naive load (triggers left on) really would fail: proves the locked year bites, so the switch-off in the files is needed ----
const naive = await newDb();
let naiveFailed = false;
try { await naive.exec(readFileSync(join(tmp, "out", files[0]), "utf8").replace(/alter table .* (disable|enable) trigger user;\n/g, "")); await naive.exec(readFileSync(join(tmp, "out", files[1]), "utf8").replace(/alter table .* (disable|enable) trigger user;\n/g, "")); }
catch { naiveFailed = true; await naive.exec("rollback").catch(() => {}); }
ok(naiveFailed, "WITHOUT switching triggers off the load is refused (locked year / duplicate counter row): the loader's switch is needed");

// ---- the real restore into a rebuilt database ----
const dst = await newDb();
let loadError = "";
for (const f of files) { try { await dst.exec(readFileSync(join(tmp, "out", f), "utf8")); } catch (e) { loadError = f + ": " + String(e.message).split("\n")[0]; await dst.exec("rollback").catch(() => {}); break; } }
ok(loadError === "", "every restore file runs without error" + (loadError ? " (" + loadError + ")" : ""));
const after = await hashes(dst);
for (const t of TABLES) ok(JSON.stringify(before[t]) === JSON.stringify(after[t]), `${t}: ${before[t].n} rows, identical content after the restore`);

// ---- the rules came back to life ----
ok(Number((await dst.query("select count(*) c from pg_trigger where not tgisinternal and tgenabled <> 'O'")).rows[0].c) === 0, "no trigger was left switched off");
let locked = false; try { await dst.query(`insert into expense_entries (function_id, name, amount) values ('${F25}', 'Test late', 1)`); } catch { locked = true; }
ok(locked, "the locked year still refuses a new row after the restore");
const maxLog = Number((await dst.query("select max(id) m from change_log")).rows[0].m);
await dst.exec(`insert into expense_entries (function_id, name, amount) values ('${F26}', 'Test after restore', 1)`);
ok(Number((await dst.query("select max(id) m from change_log")).rows[0].m) > maxLog, "the change log keeps counting upward after the restore (no clash of numbers)");
ok(Number((await dst.query("select next_no n from receipt_counter")).rows[0].n) === 7, "the receipt counter is the backed-up value, not the fresh start");

rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
