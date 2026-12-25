# Hardening plan: clean, safe, secure, fast, consistent

Goal: keep the Veeramathi Amman project healthy for many years.
We do ONE step at a time. Tick a step only after it is done AND checked.
No phone numbers, real names or keys in this file (the repo is public).

## 1. Safe (before go-live, first week of January)

- [x] 1.1 Remove the mobile numbers from three old SQL files in `functions-dashboard/supabase/`
      (`remove-person-1087.sql`, `remove-person-just-test.sql`, `remove-person-man-test.sql`).
      Done 25 Dec 2026 (local, not pushed yet). Old commits on GitHub still hold them (see 1.7).
      Confirmed 25 Dec 2026: the example number "+971501234567" in code comments and HEART_LOGIC.md belongs to nobody (read-only query on people.mobile and mobile2 returned no rows). Nothing to change.
- [x] 1.2 Add a LICENSE / "not for reuse" note to the repo.
      Done 25 Dec 2026 (local, not pushed). Owner confirmed 25 Dec 2026: the owner named in the LICENSE is Nevedha S. No (c) line added (not asked for).
- [x] 1.3 Run `fix-anon-functions.sql` (closes 5 functions anonymous callers can run, plus the noticeboard_phone_key helper), then test both sites.
      Script updated and tested on PGlite with fake data 25 Dec 2026. Run in the SQL Editor 25 Dec 2026: result 0. Accounts, Dashboard and Noticeboard logins tested OK by the owner. Undo: fix-anon-functions-undo.sql (kept off GitHub).
- [x] 1.4 Check Supabase Authentication: sign-ups off, anonymous sign-ins off, strong passwords.
      Done 25 Dec 2026: sign-ups off and anonymous sign-ins off (also confirmed by live calls, both refused); only 2 users;
      email provider set to minimum length 10 + letters and digits (applies only when a password is set or changed).
      2-step login on the owner account moves to 1.5 (do it on the NEW owner account).
      Note: the two logins use fake emails ending .local on purpose (no mailbox, no email password reset).
- [x] 1.5 Move the database to a NEW Supabase account (owner's choice: a copy into a new project, not an Owner invite).
      The new email exists (25 Dec 2026). The old project stays untouched as the fallback until the new one is proven.
      Parts (one at a time):
      a) DONE 25 Dec 2026: new account, new project in Mumbai (closest to users; old one is Ireland). Still to confirm: 2-step login, old plan.
         02a-create-tables.sql already run in the new project (9 empty tables).
      b) DONE (tested on PGlite with fake data): schema + policies + triggers + functions as SQL, and an export/import pair for the data (JSON per table,
         keeps ids and created_at). Test everything on PGlite with fake data first.
      c) DONE: structure of old project read; rebuilt copy is identical (columns, keys, indexes, rules, triggers, functions). Compare the old project's real structure with the rebuilt one (columns, policies, triggers, functions) so nothing is missed.
      Files (private, git-ignored): Invitation and address final source/migration/ (01 read, 02a, 02b, 03a export, make-import.py).
      Order in the new project: 02a (done) -> 03-import files 1..9 -> 02b. Left behind on purpose: people_names_backup, rls_auto_enable.
      Safer in the new project: anon touches no table; only noticeboard_board is public.
      e-rehearsal) DONE 25 Dec 2026: data copied into the new project (people 339, ledger 98, income 159, expenses 62, change log 1590, counter 1), 02b run, structure compared with old: identical. Old project untouched. The REAL copy is redone fresh on switch day.
      d-names) DECIDED 25 Dec 2026: new login emails match the committee's words: accounts@veeramathi.local = Accounts page, admin@veeramathi.local = Dashboard page. Code (2 supabase-config.js files + ARCHITECTURE.md + functions-dashboard/README.md) changes ONLY on switch day with the new URL/key, because the live sites still use the old logins. make-import.py already relabels the old change-log rows (437 and 115).
      d-done) DONE 25 Dec 2026: 2 logins created in the new project; sign-ups OFF and anonymous OFF (read back from the project's public settings: disable_signup true); stranger tests passed (no table readable, only noticeboard_board public). Local test copy on the new project: Accounts + Dashboard 2026 totals match the audit. Only 2 files hold the URL/key (function-expenses/supabase-config.js, functions-dashboard/supabase-config.js); the noticeboard reuses the first. Still to check: password minimum 10 saved in the dashboard (cannot be read from outside).
      Switch-day order: freeze edits -> fresh export (03a) -> 02-undo -> 02a -> 03-import-1..5 -> 02b -> compare counts/totals (counter 1000) -> config + emails + ?v= -> test -> push.
      d) Recreate the 2 logins (.local emails) in the new project, same passwords; repeat the Authentication settings (1.4).
      e) DONE: switch-day copy of the data, checked against the old project (counts, money totals, receipt counter, content hash of every table; change_log without
         the renamed `who` column): all identical. Old project untouched.
      f) DONE 26 Dec 2026: code switched and pushed (2 supabase-config.js files, new login emails, docs, ?v= bumped in 5 pages). Owner logged in to Accounts,
         Dashboard and Noticeboard on the live site. Checked: no trace of the old project in the 167 live files; a clean headless browser talks ONLY to the new
         project on all 3 pages (login and noticeboard calls). 2-step login on the new owner account: DONE (owner, 26 Dec 2026). Plan of the NEW account: FREE (owner, 26 Dec 2026; see 2.1). Open before ticking 1.5: step g.
      g) DONE 25 Dec 2026: the old project (Ireland) was paused, then DELETED by the owner (reported in chat). It took its backup_ tables and all old data with it; the only copies now are the new project and the nightly Koofr backups.
- [x] 1.6 Lock 2026 again. Done 26 Dec 2026 by the owner, on the NEW project (the live sites use it).
- [x] 1.7 Decide: keep the repo public and tidy, or make it private (private Pages needs a paid GitHub plan; Cloudflare Pages is an option after go-live).
      DECIDED 25 Dec 2026: stay PUBLIC with the history cleaned. Scan found one real member's roll no./name/mobile in the 6 remove-person-*.sql files; they were removed from all 115 commits with git-filter-repo and force-pushed (main cbaa463). 0 forks/stars/watchers. Old history kept only in a private bundle at ~/Documents/veeramathi-history-backup/ (delete it when sure). Local clone re-synced; those 6 files are now local-only and ignored via .git/info/exclude. Optional: ask GitHub Support to purge cached views of old commits.

## 2. Reliable for years

- [x] 2.1 Find out which Supabase plan we are on (free or paid). Done 26 Dec 2026: the NEW account is on the FREE plan (so no daily backups, and the project can pause after about a week of no use: see 2.2 and 2.3).
- [x] 2.2 Backups: a regular CSV export (`scripts/backup-to-csv.mjs`) kept OFF GitHub, or a paid plan with daily backups.
      Done 25 Dec 2026: nightly GitHub Action (`backup.yml`, 02:00 India time) exports all 9 tables, checks counts, encrypts with age (post-quantum key; private key in the owner's password manager) and uploads to Koofr `Veeramathi-Backups`. First run OK; the owner decrypted it and the counts matched (restore-open test passed). Restore guide: `RESTORE.md`. Still to do: a second OFFLINE copy of the private key; copy the Mac-only migration folder to cloud storage; a full restore into an empty project once before go-live. Manual extra copy: `node scripts/backup-to-csv.mjs` before/after each function.
      Lesson: a DB password containing @ broke the connection string and psql's error leaked part of it into a public log (log deleted, password reset, psql errors now hidden).
- [x] 2.3 Pausing: free projects may pause after about a week of no use. Decide: paid plan, or a keep-alive.
      26 Dec 2026: keep-alive written and tested locally: `.github/workflows/keep-alive.yml` (every 3 days, one harmless noticeboard lookup, no secrets,
      reads the URL/key from function-expenses/supabase-config.js, FAILS loudly so GitHub emails the owner). PUSHED and run once on GitHub 26 Dec 2026: success (HTTP 200).
      If a failure email ever arrives: open the Supabase dashboard and click Restore. GitHub stops scheduled runs after 60 days with no repo activity (re-enable with one click).
- [x] 2.5 Dashboard change-password box (functions-dashboard/admin.js) accepted only 6 to 10 characters.
      Done 25 Dec 2026 (commit 7286426): passwords are now 10 to 15 characters with letters and digits (owner's choice, not 64).
      The limits live in one place (PW_MIN, PW_MAX in password-toggle.js); the login box and the Admin change-password cards both use them.
      Verified by the owner 25 Dec 2026: passwords changed on the live Dashboard (15 characters) and logins work with them.
- [ ] 2.4 Noticeboard: limit repeated number guessing (accepted risk for now; add a limit later).

## 3. Clean

- [x] 3.1 Export every `backup_` table to CSV (off GitHub), then drop them (about 57 tables down to about 9).
      Done 25 Dec 2026: the NEW project has exactly the 9 real tables (checked by listing public tables, 0 extra). The old `backup_` tables stayed in the old (paused) project and vanish when it is deleted before go-live.
- [x] 3.2 Move the 65 one-off SQL files into `functions-dashboard/supabase/archive/`; keep `schema.sql` as the single current truth.
      Done 25 Dec 2026 (local, not pushed): 65 files on disk = 39 tracked + 26 already git-ignored (left alone). Moved 24 unreferenced one-off files (checks, previews, data fixes + undos) into archive/ with a README. KEPT in place: schema.sql, the 11 migrate-*.sql (code comments, on-screen messages and docs name them in ~40 places), list-missing-phones.sql, and the delete-function-2027 pair (needed for 3.3).
      LATER (new task): confirm schema.sql contains every migrate-*.sql change, then archive those too and update the ~40 references in one pass.
- [x] 3.3a Delete the 2027 TEST function. Done 25 Dec 2026 with `delete-test-function-2027.sql` (no backup_ tables made; undo was the Koofr backup).
      Check result: test function left 0, orphan rows 0 (head tax, income, expense), 1 function left (2026).
- [x] 3.3b Create the real 2027 function (Dashboard > Admin > Add New Function) and set the start receipt number.
      Done 25 Dec 2026 by the owner (reported in chat; not checked by me against the database). The delete had not reset the receipt counter, so the owner set the start number by hand.
- [x] 3.4 Update `AUDIT_REPORT.md` and document the created_at / Overview rule (people added after 16 Jan are missing from that year's Overview).
      Done 25 Dec 2026 (local, not pushed): AUDIT_REPORT.md section 9 added (hardening round + the created_at / 16 January Overview rule), plus a correction in section 8 (the old 'no phone number ever pushed' claim was wrong) and a status pointer. Public-safe: no open gaps listed there.

## 4. Fast (measure first, do not guess)

- [ ] 4.1 Check image sizes (use webp, resize photos).
- [ ] 4.2 Add database indexes only where a query is measured to be slow.
- [ ] 4.3 After go-live: consider Cloudflare Pages (private repo, bot protection, own cache control).

## 5. Consistent

- [ ] 5.1 Move code that the two sites repeat into one shared place (DRY).
- [ ] 5.2 One release checklist: 360, 390, 430, 1280 px simulation plus a real phone.
- [ ] 5.3 Automate the `?v=` cache-buster so a missed bump cannot happen.
- [ ] 5.4 Real-phone checks still pending (Print button, Address Directory, receipts and WhatsApp PDF, iPhone keyboard, noticeboard).
