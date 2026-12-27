-- Owner decision 28 Dec: every receipt of the 2026 function prints 16 January 2026 (it was 15 January for head taxes).
-- Run once in the Supabase SQL editor. No personal data in this file.
--   * head taxes: every TICKED 2026 head tax gets paid_on = 2026-01-16 (even where 15 January was saved)
--   * donation lines: every 2026 income line WITH MONEY (amount > 0) gets received_on = 2026-01-16 (even where another day was typed)
--   * lines with no money are not touched; 2027 and later functions are not touched
-- The 2026 function is locked (database rules stop edits), so the two rules are switched off for this one transaction
-- and switched on again before COMMIT. The old days are saved first in backup_dates_2026 (rows are locked down, only you can read them).
-- Undo: migrate-paid-date-2026-16jan-undo.sql
begin;

create table backup_dates_2026 as
  select 'ledger'::text as source, le.id, le.paid_on as old_day
  from ledger_entries le join functions f on f.id = le.function_id
  where f.year = 2026 and le.santha_checked
  union all
  select 'income', ie.id, ie.received_on
  from income_entries ie join functions f on f.id = ie.function_id
  where f.year = 2026 and ie.amount > 0;
alter table backup_dates_2026 enable row level security;

alter table ledger_entries disable trigger lock_ledger_entries;
alter table income_entries disable trigger lock_income_entries;

update ledger_entries le
set paid_on = date '2026-01-16'
from functions f
where f.id = le.function_id and f.year = 2026 and le.santha_checked
  and le.paid_on is distinct from date '2026-01-16';

update income_entries ie
set received_on = date '2026-01-16'
from functions f
where f.id = ie.function_id and f.year = 2026 and ie.amount > 0
  and ie.received_on is distinct from date '2026-01-16';

alter table ledger_entries enable trigger lock_ledger_entries;
alter table income_entries enable trigger lock_income_entries;

-- Check before COMMIT: both rules are on again (O = on); every row below must be 16 January; other_days must be 0.
select
  (select tgenabled from pg_trigger where tgname = 'lock_ledger_entries' and tgrelid = 'ledger_entries'::regclass) as ledger_rule_on,
  (select tgenabled from pg_trigger where tgname = 'lock_income_entries' and tgrelid = 'income_entries'::regclass) as income_rule_on,
  (select count(*) from ledger_entries le join functions f on f.id = le.function_id
     where f.year = 2026 and le.santha_checked and le.paid_on = date '2026-01-16') as head_taxes_16_jan,
  (select count(*) from income_entries ie join functions f on f.id = ie.function_id
     where f.year = 2026 and ie.amount > 0 and ie.received_on = date '2026-01-16') as donation_lines_16_jan,
  (select count(*) from ledger_entries le join functions f on f.id = le.function_id
     where f.year = 2026 and le.santha_checked and le.paid_on is distinct from date '2026-01-16')
  + (select count(*) from income_entries ie join functions f on f.id = ie.function_id
     where f.year = 2026 and ie.amount > 0 and ie.received_on is distinct from date '2026-01-16') as other_days;

commit;
