-- Undo migrate-function-lock.sql: removes the lock rules and the two columns.
-- Run once in the Supabase SQL Editor.
-- backup_functions_before_lock is kept (drop it yourself when you no longer need it).
begin;

drop trigger if exists lock_functions on functions;
drop trigger if exists lock_ledger_entries on ledger_entries;
drop trigger if exists lock_income_entries on income_entries;
drop trigger if exists lock_expense_entries on expense_entries;
drop trigger if exists lock_materials on materials;
drop trigger if exists lock_fund_collections on fund_collections;

drop function if exists block_locked_function_rows();
drop function if exists block_locked_function_edit();
drop function if exists function_is_locked(functions);

alter table functions
  drop column if exists completed,
  drop column if exists locked;

commit;

-- Check: expect 0 rows.
select trigger_name from information_schema.triggers
where trigger_name like 'lock\_%';
