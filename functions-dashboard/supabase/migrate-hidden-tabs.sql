-- Run once in the Supabase SQL editor (safe to run again).
-- The Add Function popup (Dashboard) can switch off the standard income tabs
-- (உண்டியல், நன்கொடை ...) of ONE function. The keys of the switched-off tabs are kept here,
-- and the Accounts page then does not show them.
-- Until this is run, the - buttons on the standard tabs are greyed out; new custom tabs
-- (fund collections) work without it.
-- The statement is split into short lines on purpose: a long line can wrap and break when pasted.
alter table functions
  add column if not exists hidden_income_kinds text[]
  not null
  default '{}';
