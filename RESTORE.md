# Restoring the database from a backup

A nightly job (`.github/workflows/backup.yml`) copies all 9 tables, encrypts the copy with a public key, and stores it in the
owner's Koofr folder `Veeramathi-Backups` as `veeramathi-YYYY-MM-DD_HHMM-UTC.json.age`. Nothing readable is ever stored on GitHub.

## What you need
- The **private key** (one line, `AGE-SECRET-KEY-...`), kept in the owner's password manager and one offline copy. Without it a backup cannot be opened by anyone.
- The tool `age` (`brew install age`).
- A copy of this repo (`git clone`): the rebuild and load scripts are in `scripts/restore/` and `functions-dashboard/supabase/`.

## 1. Download and open a backup
1. In Koofr, download the newest `.json.age` file (or an older one if the newest looks wrong) into `Downloads`.
2. Put the private key in a temporary file (paste it from the password manager; never type it into a command line):
   ```
   pbpaste > /tmp/backup.key
   age -d -i /tmp/backup.key ~/Downloads/veeramathi-....json.age > /tmp/restored.json
   rm /tmp/backup.key
   ```
3. Check it: `python3 -c "import json; d=json.load(open('/tmp/restored.json')); print(d['exported_at'], {k: len(d[k]) for k in d['counts']})"`.
   Row counts should look right (people about 339, and so on). `change_log` only keeps the last 90 days, by design.

## 2. Rebuild an EMPTY Supabase project, then load the backup
Use a new project. Do not restore on top of live data. Everything needed is in this repo (the whole chain is tested with made-up data by `tests/restore-drill.mjs`).

1. **Rebuild the structure.** In the Supabase SQL Editor run the files listed in `scripts/restore/build-order.txt`, in that order, each one pasted whole (`schema.sql` alone is not enough: the later files add the year lock, the receipt counter, the change log and the Noticeboard).
2. **Make the load files** in a private folder outside the repo:
   ```
   python3 scripts/restore/make-import.py /tmp/restored.json ~/restore-work
   ```
3. **Run `restore-1.sql`, `restore-2.sql`, ... in number order**, each pasted whole. Each file is one transaction and stops with an error if a table does not end up with exactly the expected rows (nothing from that file is kept: fix the cause and run that file again).
4. Delete the decrypted copy and the load files, which hold real data: `rm /tmp/restored.json && rm -r ~/restore-work`.

## 3. What the backup does NOT contain (redo these by hand)
- The **two logins** (`accounts@veeramathi.local`, `admin@veeramathi.local`): Authentication -> Users -> add them again with their passwords, and turn **sign-ups off** and **anonymous sign-ins off**.
- The small table `roll_high_water` (the highest roll number ever given). It is rebuilt by itself: the rule falls back to the highest number that exists now.
- Supabase **project settings**. Keep the Free-plan keep-alive and backup workflows pointing at the new project.
- If the project URL or key changed: update both `supabase-config.js` files, bump `?v=`, and update the GitHub secret `SUPABASE_DB_URL`.

## 4. Check it
In the SQL Editor run `select (select count(*) from people) as people, (select count(*) from ledger_entries) as ledger, (select count(*) from income_entries) as income, (select count(*) from expense_entries) as expenses, (select count(*) from functions) as functions;` and compare with the counts printed by the nightly backup run (Actions tab). Then log in to Accounts, Dashboard and Noticeboard and look at last year's totals.

## Keeping the backups healthy
- A failed nightly run emails the repo owner. Do not ignore it.
- GitHub switches off the nightly jobs (backup and keep-alive) after 60 days with no push to this repo. Any push counts. If the site is quiet for about 50 days, push a small change (a line in a note is enough), then open the Actions tab and check that Backup and Keep alive are listed as active and the last Backup run is green. A paused Supabase project and a silent backup are the cost of forgetting.
- If the Supabase DB password changes, re-set the secret: `gh secret set SUPABASE_DB_URL --repo dev-pearlfox/veeramathi-amman` (use the session pooler string, password with letters and digits only).
- Every few months, do one restore test: download a file and open it as in step 1.
- Koofr keeps every file; delete old ones by hand now and then (keep at least the last 30 days).
