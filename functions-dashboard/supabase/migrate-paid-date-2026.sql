-- Step 2 of 2 (after migrate-paid-date.sql). Every head tax of the 2026 function(s) that is ticked and has no
-- paid day yet gets 15 January 2026, the owner's standard day for all of 2026.
-- The 2026 function is locked (a database rule stops edits), so the rule is switched off for this one transaction
-- and switched on again before COMMIT. Nothing else is touched: only ledger_entries.paid_on, only where it is empty.
-- Undo: migrate-paid-date-undo.sql removes the whole column.
begin;

alter table ledger_entries disable trigger lock_ledger_entries;

update ledger_entries le
set paid_on = date '2026-01-15'
from functions f
where f.id = le.function_id
  and f.year = 2026
  and le.santha_checked
  and le.paid_on is null;

alter table ledger_entries enable trigger lock_ledger_entries;

-- Check before COMMIT: the rule is on again (O = on) and how many rows got the day.
select
  (select tgenabled from pg_trigger where tgname = 'lock_ledger_entries' and tgrelid = 'ledger_entries'::regclass) as lock_rule_on,
  (select count(*) from ledger_entries where paid_on = date '2026-01-15') as rows_with_15_jan_2026;

commit;
