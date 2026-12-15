-- Undo migrate-absent.sql: removes the Ab. (absent) flag. Run once in the Supabase SQL editor.
-- Every Ab. tick is lost; the Accounts page and the Dashboard then work without it.
alter table ledger_entries
  drop column if exists absent;
