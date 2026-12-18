-- Removes the function "தை திருவிழா" 2027 and everything inside it:
-- head tax ticks, வரவு lines, செலவு lines, materials, fund drives.
-- Members (people) and the 2026 function are NOT touched.
-- Safe rules:
--   * it stops (and changes nothing) unless exactly ONE function
--     matches this name AND year 2027
--   * everything is copied to backup tables first (RLS on, locked)
-- Undo: delete-function-thai-thiruvizha-2027-undo.sql
begin;

do $$
declare n int;
begin
  select count(*) into n from functions
   where btrim(name) = 'தை திருவிழா' and year = 2027;
  if n <> 1 then
    raise exception 'Stopped: found % matching functions, expected 1', n;
  end if;
end $$;

create table backup_fn2027_functions as
  select * from functions
  where btrim(name) = 'தை திருவிழா' and year = 2027;
create table backup_fn2027_ledger as
  select * from ledger_entries
  where function_id in (select id from backup_fn2027_functions);
create table backup_fn2027_income as
  select * from income_entries
  where function_id in (select id from backup_fn2027_functions);
create table backup_fn2027_expense as
  select * from expense_entries
  where function_id in (select id from backup_fn2027_functions);
create table backup_fn2027_materials as
  select * from materials
  where function_id in (select id from backup_fn2027_functions);
create table backup_fn2027_funds as
  select * from fund_collections
  where function_id in (select id from backup_fn2027_functions);

-- Names and phones are inside: lock them (RLS on, no policy).
alter table backup_fn2027_functions enable row level security;
alter table backup_fn2027_ledger enable row level security;
alter table backup_fn2027_income enable row level security;
alter table backup_fn2027_expense enable row level security;
alter table backup_fn2027_materials enable row level security;
alter table backup_fn2027_funds enable row level security;

-- The lines inside it go with it (on delete cascade).
delete from functions
  where id in (select id from backup_fn2027_functions);

commit;

-- Report: what was removed (all "left" numbers must be 0).
select
  (select count(*) from backup_fn2027_ledger) as head_tax_rows_removed,
  (select count(*) from backup_fn2027_income) as income_lines_removed,
  (select count(*) from backup_fn2027_expense) as expense_lines_removed,
  (select count(*) from functions
    where btrim(name) = 'தை திருவிழா' and year = 2027) as function_left,
  (select count(*) from ledger_entries
    where function_id in (select id from backup_fn2027_functions)) as rows_left;
