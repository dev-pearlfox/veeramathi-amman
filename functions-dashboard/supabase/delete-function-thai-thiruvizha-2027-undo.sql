-- Undo: puts "தை திருவிழா" 2027 back, with all its lines.
-- If you already made a NEW 2027 function with the same name,
-- this stops: delete the new one first.
-- A member removed after the delete is skipped (their tick row).
begin;

insert into functions select * from backup_fn2027_functions;
insert into fund_collections select * from backup_fn2027_funds;
insert into ledger_entries
  select * from backup_fn2027_ledger
  where person_id in (select id from people);
insert into income_entries select * from backup_fn2027_income;
insert into expense_entries select * from backup_fn2027_expense;
insert into materials select * from backup_fn2027_materials;

commit;

-- Report: how many came back.
select
  (select count(*) from functions
    where btrim(name) = 'தை திருவிழா' and year = 2027) as function_back,
  (select count(*) from ledger_entries
    where function_id in (select id from backup_fn2027_functions)) as head_tax_rows_back,
  (select count(*) from income_entries
    where function_id in (select id from backup_fn2027_functions)) as income_lines_back;
-- Optional, once you are happy:
-- drop table backup_fn2027_functions, backup_fn2027_ledger,
--   backup_fn2027_income, backup_fn2027_expense,
--   backup_fn2027_materials, backup_fn2027_funds;
