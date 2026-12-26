-- Undo migrate-paid-date.sql: removes the paid day column. Every saved paid day (the 15 Jan 2026 ones too) is lost,
-- and the head-tax receipts print today's date again. The pages need no change: they check for the column first
-- and simply stop using it. Run once in the Supabase SQL editor.
alter table ledger_entries
  drop column if exists paid_on;
