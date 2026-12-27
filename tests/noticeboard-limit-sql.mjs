// Runs the REAL noticeboard/noticeboard-setup.sql in a small in-memory Postgres (PGlite) with invented people, and checks the wrong-try limit:
// 5 wrong tries from one address in 15 minutes locks that address; 60 wrong tries from anyone in 1 hour locks everyone; a locked answer is
// not counted; the public key cannot touch the tries table. PGlite is not part of the project: install it once with
//   mkdir -p /tmp/pgt && cd /tmp/pgt && npm init -y && npm i @electric-sql/pglite      (or set PGLITE to its dist/index.js)
import { readFileSync, existsSync } from "node:fs";
const lib = process.env.PGLITE ?? "/tmp/pgt/node_modules/@electric-sql/pglite/dist/index.js";
if (!existsSync(lib)) { console.log("FAIL PGlite is not installed (see the top of this file)"); process.exit(1); }
const { PGlite } = await import(lib);

const db = new PGlite();
let pass = 0, fail = 0;
const ok = (good, text) => { console.log((good ? "PASS " : "FAIL ") + text); good ? pass++ : fail++; };

await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create table people (id uuid primary key default gen_random_uuid(), name text, name_en text, roll_number text, donor_no text, member_group text, family_group int,
    member_no int, created_at timestamptz default now(), avoid boolean default false, mobile text, mobile2 text);
  create table functions (id uuid primary key default gen_random_uuid(), name text, year int, santha_amount numeric, hidden_income_kinds text[]);
  create table ledger_entries (function_id uuid, person_id uuid, santha numeric, santha_checked boolean, absent boolean);
  create table income_entries (function_id uuid, kind text, roll_no text, amount numeric);
  create table fund_collections (id uuid primary key default gen_random_uuid(), function_id uuid, title text);
  insert into people (name, roll_number, mobile, mobile2) values ('Test One', '1001', '9000000001', null), ('Test Two', '1002', null, '+91 90000 00002');
  insert into functions (name, year, santha_amount) values ('Test', 2026, 2001);
`);
await db.exec(readFileSync("noticeboard/noticeboard-setup.sql", "utf8"));

const call = async (phone, address, fake) => {
  // as the live gateway sends it: cf-connecting-ip is the real address; x-forwarded-for may start with whatever the caller wrote
  await db.exec(`select set_config('request.headers', ${address ? `'{"cf-connecting-ip":"${address}","x-forwarded-for":"${fake ?? "9.9.9.9"},${address}"}'` : "''"}, false)`);
  return (await db.query("select noticeboard_board($1) as r", [phone])).rows[0].r;
};
const tries = async () => Number((await db.query("select count(*) as c from noticeboard_wrong_tries")).rows[0].c);
const age = (minutes) => db.exec(`update noticeboard_wrong_tries set tried_at = tried_at - interval '${minutes} minutes'`);

// ---- a right number still works, and still sends what the board needs ----
let r = await call("90000 00001", "1.1.1.1");
ok(r.ok === true && r.mine.length === 1 && r.people.length === 2, "a right number opens the board");
ok(r.people.every((p) => "created_at" in p && "avoid" in p) && !JSON.stringify(r).includes("9000000001"), "the board gets created_at and avoid (it needs them), and no phone number");
ok((await call("+91 9000000002", "1.1.1.1")).ok === true, "the 2nd mobile and a +91 number work too");
ok(await tries() === 0, "right numbers are not written down");

// ---- one address: 5 wrong tries, then locked ----
for (let i = 0; i < 5; i++) { r = await call("9111111111", "2.2.2.2"); if (r.ok !== false || r.locked) break; }
ok(r.ok === false && !r.locked && await tries() === 5, "5 wrong tries are answered 'not on the list' and written down");
r = await call("9111111111", "2.2.2.2");
ok(r.ok === false && r.locked === true, "the 6th try from that address is locked");
ok(r.wait_seconds >= 899 && r.wait_seconds <= 900, `a locked answer says how long is left for the timer: about 15 minutes (${r.wait_seconds} s)`);
ok((await call("9000000001", "2.2.2.2")).locked === true, "a RIGHT number from the locked address is locked too");
ok(await tries() === 5, "a locked answer is not written down (hammering does not lengthen the lock)");
ok((await call("9000000001", "3.3.3.3")).ok === true, "another address is not locked");
ok((await call("9000000001", "2.2.2.2", "7.7.7.7")).locked === true, "a FAKED x-forwarded-for does not escape the lock (the real address counts)");
const viaForwardedOnly = async (phone, list) => {   // no cf-connecting-ip at all: only the forwarded list
  await db.exec(`select set_config('request.headers', '{"x-forwarded-for":"${list}"}', false)`);
  return (await db.query("select noticeboard_board($1) as r", [phone])).rows[0].r;
};
ok((await viaForwardedOnly("9000000001", "8.8.8.8, 2.2.2.2")).locked === true, "without cf-connecting-ip the LAST forwarded entry counts: 2.2.2.2 is locked whatever is written first");
ok((await viaForwardedOnly("9000000001", "2.2.2.2, 8.8.8.8")).ok === true, "and a different last entry is a different visitor");

// ---- the lock ends ----
await age(10);
r = await call("9000000001", "2.2.2.2");
ok(r.locked === true && r.wait_seconds >= 290 && r.wait_seconds <= 300, `10 minutes later: still locked, about 5 minutes left (${r.wait_seconds} s)`);
await age(6);
ok((await call("9000000001", "2.2.2.2")).ok === true, "16 minutes later the address works again");
ok(await tries() === 5, "the old tries stay until a day has passed");

// ---- everyone: 60 wrong tries in an hour, from many addresses ----
await db.exec("delete from noticeboard_wrong_tries");
await db.exec("insert into noticeboard_wrong_tries (who, tried_at) select 'bot' || g, now() - interval '5 minutes' from generate_series(1, 60) g");
r = await call("9000000001", "4.4.4.4");
ok(r.locked === true, "60 wrong tries from many addresses in an hour lock everyone, even a right number");
ok(r.wait_seconds >= 3290 && r.wait_seconds <= 3300, `the hour lock says about 55 minutes are left (${r.wait_seconds} s)`);
await age(56);
ok((await call("9000000001", "4.4.4.4")).ok === true, "an hour later everyone is let in again");

// ---- short, empty and missing-header tries count as wrong ----
await db.exec("delete from noticeboard_wrong_tries");
r = await call("123", null); ok(r.ok === false && await tries() === 1, "a too-short number is a wrong try too (the page check can be skipped by a bot)");
r = await call("", null); ok(r.ok === false && await tries() === 2, "an empty number is a wrong try too");
ok((await db.query("select who from noticeboard_wrong_tries limit 1")).rows[0].who === "unknown", "with no address in the header the try is written as 'unknown'");

// ---- old rows are removed ----
await age(60 * 25); await call("9000000001", "5.5.5.5");
ok(await tries() === 0, "tries older than a day are deleted");

// ---- the public key cannot touch the table; it can call the function ----
await db.exec("set role anon");
let blocked = false; try { await db.query("select * from noticeboard_wrong_tries"); } catch { blocked = true; }
ok(blocked, "the public key (anon) cannot read the tries table");
blocked = false; try { await db.query("delete from noticeboard_wrong_tries"); } catch { blocked = true; }
ok(blocked, "the public key (anon) cannot delete from the tries table");
r = (await db.query("select noticeboard_board('9000000001') as r")).rows[0].r;
ok(r.ok === true, "the public key can still call noticeboard_board");
blocked = false; try { await db.query("select noticeboard_phone_key('1')"); } catch { blocked = true; }
ok(blocked, "the public key cannot call the helper noticeboard_phone_key");
await db.exec("reset role");

// ---- the undo file really removes everything ----
await db.exec(readFileSync("noticeboard/noticeboard-undo.sql", "utf8"));
const left = (await db.query("select count(*) c from pg_proc where proname like 'noticeboard%'")).rows[0].c + (await db.query("select count(*) c from pg_tables where tablename='noticeboard_wrong_tries'")).rows[0].c;
ok(Number(left) === 0, "noticeboard-undo.sql removes both functions and the tries table");

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
