"""Turns a decrypted nightly backup (see RESTORE.md) into a few SQL files you paste into the Supabase SQL Editor, in number order.

    python3 scripts/restore/make-import.py backup.json  OUTPUT_FOLDER

Run them AFTER the database has been rebuilt from scripts/restore/build-order.txt (an empty project: no members, no money).
The output holds REAL member data: write it to a private folder outside the repo and delete it afterwards.

Each file is one transaction. It switches the tables' own triggers off while loading (so the lock on a finished year, the change log and the
roll-number rules do not fight the load), switches them on again, and STOPS with an error if a table does not hold exactly the rows expected.
Money never passes through a float: every decimal number is kept as its exact original text."""
import json, os, re, sys

if len(sys.argv) != 3:
    sys.exit(__doc__)
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, mode=0o700, exist_ok=True)

raw = json.load(open(SRC, encoding="utf-8"), parse_float=lambda t: "@@N" + t + "N@@")
EXACT = re.compile(r'"@@N(.*?)N@@"')
d = raw[0]["data"] if isinstance(raw, list) else raw.get("data", raw)
TAG = "$vdata$"
CHUNK = 530   # change_log rows per file
ALL = ["change_log", "expense_entries", "functions", "fund_collections", "income_entries", "ledger_entries", "materials", "people", "receipt_counter"]

for t in ALL:
    assert t in d and len(d[t]) == d["counts"][t], f"{t}: the file holds {len(d.get(t, []))} rows but the backup counted {d['counts'].get(t)}"

def insert(table, rows):
    body = EXACT.sub(r"\1", json.dumps(rows, ensure_ascii=False))
    assert TAG not in body
    ident = "overriding system value " if table == "change_log" else ""
    return f"insert into public.{table} {ident}select * from jsonb_populate_recordset(null::public.{table}, {TAG}{body}{TAG}::jsonb);"

log = d["change_log"]
parts = [log[i:i + CHUNK] for i in range(0, len(log), CHUNK)]
files = [("functions + people", [("functions", d["functions"]), ("people", d["people"])]),
         ("ledger, income, expenses, funds, materials, receipt counter",
          [(t, d[t]) for t in ["ledger_entries", "income_entries", "expense_entries", "fund_collections", "materials", "receipt_counter"]])]
files += [(f"change_log part {k} of {len(parts)}", [("change_log", p)]) for k, p in enumerate(parts, 1)]

for name in os.listdir(OUT):
    if re.fullmatch(r"restore-\d+\.sql", name):
        os.remove(os.path.join(OUT, name))
loaded = {t: 0 for t in ALL}
for n, (label, tables) in enumerate(files, 1):
    sql = [f"-- restore-{n}.sql  ({label})  paste into the SQL Editor of the REBUILT project, in number order", "begin;"]
    sql += [f"alter table public.{t} disable trigger user;" for t in ALL]
    for table, rows in tables:
        if table == "receipt_counter":
            sql.append("delete from public.receipt_counter;")   # a rebuilt project starts with a fresh row: the backup's row replaces it
        if rows:
            sql.append(insert(table, rows))
        loaded[table] += len(rows)
    if tables[0][0] == "change_log" and n == len(files):
        sql.append("select setval(pg_get_serial_sequence('public.change_log', 'id'), coalesce((select max(id) from public.change_log), 1), (select count(*) > 0 from public.change_log));")
    sql += [f"alter table public.{t} enable trigger user;" for t in ALL]
    for table, _ in tables:
        sql.append(f"do $$ begin if (select count(*) from public.{table}) <> {loaded[table]} then raise exception '{table}: expected {loaded[table]} rows'; end if; end $$;")
    sql += ["commit;", "select 'restore-%d.sql done' as result;" % n, ""]
    path = os.path.join(OUT, f"restore-{n}.sql")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(sql))
    os.chmod(path, 0o600)
    print(f"restore-{n}.sql  {label}  {os.path.getsize(path) // 1024} KB")
