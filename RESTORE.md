# Restoring the database from a backup

A nightly job (`.github/workflows/backup.yml`) copies all 9 tables, encrypts the copy with a public key, and stores it in the
owner's Koofr folder `Veeramathi-Backups` as `veeramathi-YYYY-MM-DD_HHMM-UTC.json.age`. Nothing readable is ever stored on GitHub.

## What you need
- The **private key** (one line, `AGE-SECRET-KEY-...`), kept in the owner's password manager and one offline copy. Without it a backup cannot be opened by anyone.
- The tool `age` (`brew install age`).
- The **migration folder** kept on the owner's Mac and copied to cloud storage (it is not in this public repo): `02a-create-tables.sql`, `02b-rules-and-permissions.sql`, `make-import.py`.

## 1. Download and open a backup
1. In Koofr, download the newest `.json.age` file (or an older one if the newest looks wrong) into `Downloads`.
2. Put the private key in a temporary file (paste it from the password manager; never type it into a command line):
   ```
   pbpaste > /tmp/backup.key
   age -d -i /tmp/backup.key ~/Downloads/veeramathi-....json.age > /tmp/restored.json
   rm /tmp/backup.key
   ```
3. Check it: `python3 -c "import json; d=json.load(open('/tmp/restored.json')); print(d['exported_at'], {k: len(d[k]) for k in d['counts']})"`.
   Row counts should look right (people about 339, and so on). `change_log` only keeps the last 10 days, by design.

## 2. Load it into an EMPTY Supabase project
Use a new project (or empty the old one with `02-undo.sql`). Do not restore on top of live data.

In the migration folder, run:
```
python3 make-import.py /tmp/restored.json --restore
```
`--restore` matters: without it the script renames the two login emails, which is only right for the original old-project file.

Then, in the Supabase SQL Editor, run in this order, each one pasted whole:
1. `02a-create-tables.sql`
2. `03-import-1.sql` ... `03-import-5.sql` (in number order; each ends with a row-count check)
3. `02b-rules-and-permissions.sql`

Finally delete the decrypted copy: `rm /tmp/restored.json` (and the generated `03-import-*.sql` files, which hold real data).

## 3. What the backup does NOT contain (redo these by hand)
- The **two logins** (`accounts@veeramathi.local`, `admin@veeramathi.local`): Authentication -> Users -> add them again with their passwords, and turn **sign-ups off** and **anonymous sign-ins off**.
- Supabase **project settings**. Keep the Free-plan keep-alive and backup workflows pointing at the new project.
- If the project URL or key changed: update both `supabase-config.js` files, bump `?v=`, and update the GitHub secret `SUPABASE_DB_URL`.

## 4. Check it
Run `04-fingerprint.sql` and compare the counts and money totals with the numbers you expect, then log in to Accounts, Dashboard and Noticeboard.

## Keeping the backups healthy
- A failed nightly run emails the repo owner. Do not ignore it.
- If the Supabase DB password changes, re-set the secret: `gh secret set SUPABASE_DB_URL --repo dev-pearlfox/veeramathi-amman` (use the session pooler string, password with letters and digits only).
- Every few months, do one restore test: download a file and open it as in step 1.
- Koofr keeps every file; delete old ones by hand now and then (keep at least the last 30 days).
