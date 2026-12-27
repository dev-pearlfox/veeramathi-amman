-- Undo migrate-paid-date-2026-16jan.sql: puts the saved days back, then removes the backup table.
begin;
alter table ledger_entries disable trigger lock_ledger_entries;
alter table income_entries disable trigger lock_income_entries;

update ledger_entries le set paid_on = b.old_day from backup_dates_2026 b where b.source = 'ledger' and b.id = le.id;
update income_entries ie set received_on = b.old_day from backup_dates_2026 b where b.source = 'income' and b.id = ie.id;

alter table ledger_entries enable trigger lock_ledger_entries;
alter table income_entries enable trigger lock_income_entries;
drop table backup_dates_2026;
commit;
