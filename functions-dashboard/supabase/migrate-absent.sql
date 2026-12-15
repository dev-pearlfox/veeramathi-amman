-- Run once in the Supabase SQL editor (safe to run again).
-- "Ab." (absent) on the Accounts page: a person ticked absent is away for THAT function only
-- (they come to the next ones), so they do not give the head tax and are left out of its counts.
-- One flag per person per function, kept on the ledger row.
-- Until this is run, the Ab. boxes are shown faded and cannot be ticked.
-- The statement is split into short lines on purpose: a long line can wrap and break when pasted.
alter table ledger_entries
  add column if not exists absent
  boolean not null
  default false;
