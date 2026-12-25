-- Deletes the TEST function "தை திருவிழா" 2027 and everything inside it:
-- head tax ticks, வரவு lines, செலவு lines, materials, fund drives (Land Purchase).
-- NOT touched: members (people), the 2026 function, the receipt counter.
-- No backup_* tables are made (the project must keep only its 9 real tables).
-- Your undo is the encrypted Koofr backup: run it by hand BEFORE this
-- (GitHub > Actions > "Backup database to Koofr" > Run workflow) and wait for the green tick.
--
-- Run STEP 1 first and read it. Run STEP 2 only if it shows the one test function.

-- ======================================================== STEP 1: look only, changes nothing
select f.id, f.name, f.year, f.completed, f.locked,
  (select count(*) from ledger_entries  where function_id = f.id) as head_tax_rows,
  (select count(*) from income_entries  where function_id = f.id) as income_lines,
  (select count(*) from expense_entries where function_id = f.id) as expense_lines,
  (select count(*) from materials       where function_id = f.id) as material_lines,
  (select count(*) from fund_collections where function_id = f.id) as fund_drives
from functions f
where btrim(f.name) = 'தை திருவிழா' and f.year = 2027;
-- Expect exactly ONE row. It must be your test function (about 13 head tax rows).

-- ======================================================== STEP 2: the delete
begin;

do $$
declare n int;
begin
  select count(*) into n from functions
   where btrim(name) = 'தை திருவிழா' and year = 2027;
  if n <> 1 then
    raise exception 'Stopped: found % matching functions, expected 1. Nothing deleted.', n;
  end if;
end $$;

-- The lines inside it go with it (on delete cascade).
-- If the function is already locked (after 15 January 2027, or locked by the admin) the lock trigger refuses: unlock it first.
delete from functions
 where btrim(name) = 'தை திருவிழா' and year = 2027;

commit;

-- ======================================================== STEP 3: check (every number must be 0, except functions_left = your other functions)
select
  (select count(*) from functions where btrim(name) = 'தை திருவிழா' and year = 2027) as test_function_left,
  (select count(*) from ledger_entries  where function_id not in (select id from functions)) as orphan_head_tax,
  (select count(*) from income_entries  where function_id not in (select id from functions)) as orphan_income,
  (select count(*) from expense_entries where function_id not in (select id from functions)) as orphan_expense,
  (select count(*) from functions) as functions_left;
