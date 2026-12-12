-- One-time change: each function gets a fixed முடி காணிக்கை price, set when the function is added (Dashboard -> Admin -> Add New Function).
-- Run in Supabase -> SQL Editor, BEFORE the new site files go live (the Add Function form saves to this column).
-- Safe to run again: it does nothing if the column exists. Existing functions get 201, the amount in the invitation letter.

alter table functions add column if not exists mudi_kanikai_amount numeric not null default 201;
