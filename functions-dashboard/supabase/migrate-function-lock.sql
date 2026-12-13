-- Completed functions and the lock (Dashboard > Admin > Completed functions).
-- Run once in the Supabase SQL Editor (safe to run again).
-- It adds two columns to functions: completed and locked.
-- A function is completed by itself once 15 January of its year has passed
-- (Indian time), or when the admin marks it (completed = true).
-- A completed function starts locked. Once the admin has touched the lock
-- (completed = true), the locked column decides, so an unlock stays unlocked.
-- While a function is locked, the database itself refuses every change to it:
-- its ledger, income, expense, material and fund rows, and its prices.
-- Changing the lock (the completed and locked columns) is the only change allowed.
-- NOTE: every function whose 15 January has passed is locked as soon as this runs.
-- Old rows go to backup_functions_before_lock first.
-- Undo: migrate-function-lock-undo.sql
begin;

create table if not exists backup_functions_before_lock as
  select * from functions;
alter table backup_functions_before_lock enable row level security;

alter table functions
  add column if not exists completed boolean not null default false,
  add column if not exists locked boolean not null default false;

create or replace function function_is_locked(f functions)
returns boolean
language sql
stable
set search_path = public
as $$
  select case
    when f.completed then f.locked
    else (now() at time zone 'Asia/Kolkata')
         > make_timestamp(f.year, 1, 15, 23, 59, 59)
  end
$$;

create or replace function block_locked_function_rows()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  fid uuid;
  fr functions;
begin
  if tg_op = 'DELETE' then
    fid := old.function_id;
  else
    fid := new.function_id;
  end if;
  select * into fr from functions where id = fid;
  if found and function_is_locked(fr) then
    raise exception 'This function is locked. Unlock it on the Dashboard first.';
  end if;
  if tg_op = 'UPDATE' and old.function_id is distinct from new.function_id then
    select * into fr from functions where id = old.function_id;
    if found and function_is_locked(fr) then
      raise exception 'This function is locked. Unlock it on the Dashboard first.';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end
$$;

create or replace function block_locked_function_edit()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if function_is_locked(old) then
      raise exception 'This function is locked. Unlock it on the Dashboard first.';
    end if;
    return old;
  end if;
  if function_is_locked(old)
     and (to_jsonb(new) - 'locked' - 'completed')
         is distinct from (to_jsonb(old) - 'locked' - 'completed') then
    raise exception 'This function is locked. Unlock it on the Dashboard first.';
  end if;
  return new;
end
$$;

drop trigger if exists lock_functions on functions;
create trigger lock_functions
  before update or delete on functions
  for each row execute function block_locked_function_edit();

drop trigger if exists lock_ledger_entries on ledger_entries;
create trigger lock_ledger_entries
  before insert or update or delete on ledger_entries
  for each row execute function block_locked_function_rows();

drop trigger if exists lock_income_entries on income_entries;
create trigger lock_income_entries
  before insert or update or delete on income_entries
  for each row execute function block_locked_function_rows();

drop trigger if exists lock_expense_entries on expense_entries;
create trigger lock_expense_entries
  before insert or update or delete on expense_entries
  for each row execute function block_locked_function_rows();

drop trigger if exists lock_materials on materials;
create trigger lock_materials
  before insert or update or delete on materials
  for each row execute function block_locked_function_rows();

drop trigger if exists lock_fund_collections on fund_collections;
create trigger lock_fund_collections
  before insert or update or delete on fund_collections
  for each row execute function block_locked_function_rows();

commit;

-- Check: expect 7 triggers (1 on functions, 5 on the tables) and the two new columns.
select event_object_table, trigger_name
from information_schema.triggers
where trigger_name like 'lock\_%'
group by 1, 2
order by 1;
