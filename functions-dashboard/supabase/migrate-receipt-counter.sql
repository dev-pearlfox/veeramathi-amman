-- One shared "Next receipt number" for every phone and computer.
-- (Accounts page: the gear pill after the Expenses tab.)
-- Run in Supabase -> SQL Editor. Safe to run again:
-- it never resets the counter once it exists.
-- Until you run it, the site keeps using the number saved on
-- each device (the old way), so nothing breaks.
--
-- Why functions: two devices ticking at the same moment must
-- never get the same number. take_receipt_number() hands out a
-- number and moves the counter on in ONE step in the database.
--   take_receipt_number()        next number, counter moves on
--   give_back_receipt_number(n)  a number whose save failed or was
--                                cancelled goes back (only if
--                                nobody took the next one)
--   set_receipt_counter(n)       the gear pill's start box
-- No signal: the page leaves the number empty and asks you to
-- type it. It never makes one up.

create table if not exists receipt_counter (
  id      int primary key default 1,
  next_no bigint not null default 1 check (next_no > 0),
  constraint receipt_counter_one_row check (id = 1)
);

-- First value: one more than the highest plain number already
-- used on any receipt (head tax or any other payment).
-- Check the result at the bottom. Change it with the gear pill
-- if the new book starts somewhere else.
insert into receipt_counter (id, next_no)
select 1, coalesce(max(n), 0) + 1
from (
  select receipt_no::bigint as n from income_entries
   where receipt_no ~ '^[0-9]{1,9}$'
  union all
  select receipt_no::bigint from ledger_entries
   where receipt_no ~ '^[0-9]{1,9}$'
) used
on conflict (id) do nothing;

alter table receipt_counter enable row level security;
drop policy if exists "authenticated all receipt_counter"
  on receipt_counter;
create policy "authenticated all receipt_counter"
  on receipt_counter for all to authenticated
  using (true) with check (true);

create or replace function take_receipt_number() returns bigint
language sql as $$
  update receipt_counter set next_no = next_no + 1
   where id = 1 returning next_no - 1;
$$;

create or replace function give_back_receipt_number(n bigint)
returns void language sql as $$
  update receipt_counter set next_no = n
   where id = 1 and next_no = n + 1 and n > 0;
$$;

create or replace function set_receipt_counter(n bigint)
returns void language sql as $$
  update receipt_counter set next_no = n where id = 1 and n > 0;
$$;

revoke all on function take_receipt_number() from public, anon;
revoke all on function give_back_receipt_number(bigint)
  from public, anon;
revoke all on function set_receipt_counter(bigint)
  from public, anon;
grant execute on function take_receipt_number() to authenticated;
grant execute on function give_back_receipt_number(bigint)
  to authenticated;
grant execute on function set_receipt_counter(bigint)
  to authenticated;

-- Check: one row, and the number the next receipt will get.
select next_no as next_receipt_number from receipt_counter;
