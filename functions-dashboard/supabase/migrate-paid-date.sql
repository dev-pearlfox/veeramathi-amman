-- Run once in the Supabase SQL editor (safe to run again). Step 1 of 2.
-- The day a head tax (thalaikattu vari) was paid, printed on its receipt.
-- Until this is run the Accounts page keeps printing today's date.
-- It only ADDS an empty column: nothing existing changes.
-- The statement is split into short lines on purpose: a long line can wrap and break when pasted.
alter table ledger_entries
  add column if not exists paid_on
  date;
