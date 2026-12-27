-- Sri Veeramathi Amman Thunai: the tables and their basic rules, for a brand-new Supabase project. It is NOT the whole database: the later files (year lock, receipt counter, change log, Noticeboard ...) are listed in scripts/restore/build-order.txt.
-- Run it ONCE: Supabase -> SQL Editor -> New query -> paste everything -> Run. Safe to run again (nothing is dropped).
-- There is no member "type" anywhere: every member is on every function's sheet, except those marked Avoid.
--
-- Access rule: every table has Row Level Security ON, and ONLY signed-in users (the Accounts login and the Dashboard
-- login, created under Authentication -> Users) can read or write. Visitors with just the public key get nothing.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- people (the members)
create table if not exists people (
  id          uuid primary key default gen_random_uuid(),
  name        text,                        -- Tamil name (empty only for an Others member who has just an English name; unique when given)
  name_en     text,                        -- English name (optional)
  place       text,                        -- the house head's place (ஊர்)
  address     jsonb,                       -- Home Address {door, street, area, town, city, country, state, district, pincode}, typed in the home-icon popup on the Members page
postal_address jsonb,                    -- Postal Address, same shape, from the second home icon (existing databases: backups/add-postal-address.sql)
  mobile      text,                        -- 10 digits, shown with +91
  mobile2     text,                        -- a second number (the address PDF prints two for some people); shown on the Members page, and the WhatsApp receipt asks which number to use; existing databases: backups/mobile2-and-magesh.sql
  dob         date,                        -- date of birth (optional)
  member_no   int,                         -- S.No., set by the pages (highest + 1)
  roll_number int,                         -- Roll No., starts at 1001, set by the pages; fixed to the person (renumbered once, 26 Dec 2026: archive/renumber-rolls-3-run.sql). income_entries.roll_no holds a TEXT copy: change both together
  donor_no    int,                         -- a donor's (Others') Roll No. as a number, shown as D1, D2 ...; unique; existing databases: backups/donor-numbers.sql
  avoid       boolean not null default false,   -- no longer active (hidden from new function sheets)
  member_group text not null default 'thalaikattu',   -- the Members page list: 'thalaikattu' (has a Roll No.) or 'others' (no Roll No.); existing databases: backups/add-member-groups.sql
  family_group int,                        -- the family table (1, 2, 3 ...) a thalaikattu member sits in, as in the printed booklet; NULL for others
  created_at  timestamptz not null default now(),
  constraint people_name_unique unique (name),   -- several empty names are allowed: NULLs never clash
  constraint people_has_a_name check (name is not null or name_en is not null),
  constraint people_member_group_check check (member_group in ('thalaikattu', 'others')),
  constraint people_donor_no_only_donors check (member_group = 'others' or donor_no is null),
  constraint people_roll_number_unique unique (roll_number),
  constraint people_donor_no_unique unique (donor_no)
);
-- No two people share an English name when they have no Tamil name. (A mobile number MAY be shared: owner's decision, 22 Nov.)
create unique index if not exists people_name_en_unique on people ((lower(btrim(name_en)))) where coalesce(btrim(name), '') = '' and coalesce(btrim(name_en), '') <> '';
-- S.No. (member_no) restarts at 1 inside each family table, so it is unique only inside one (an Others member has no table: 0).
create unique index if not exists people_family_no_unique on people (member_group, coalesce(family_group, 0), member_no);
-- A Roll No. (and a donor's D number) never changes once given (26 Dec 2026; the file to run on an existing database: lock-roll-numbers.sql).
-- A deliberate renumbering must switch this trigger off inside its own transaction (HEART_LOGIC 9b).
create or replace function keep_roll_numbers() returns trigger language plpgsql set search_path = public as $$
begin
  if old.roll_number is not null and new.roll_number is distinct from old.roll_number then
    raise exception 'A Roll No. never changes (Heart Logic). Roll % stays as it is.', old.roll_number;
  end if;
  if old.donor_no is not null and new.donor_no is distinct from old.donor_no then
    raise exception 'A donor''s Roll No. never changes (Heart Logic). D% stays as it is.', old.donor_no;
  end if;
  return new;
end $$;
drop trigger if exists keep_roll_numbers on people;
create trigger keep_roll_numbers before update on people for each row execute function keep_roll_numbers();
-- A number is never given twice, even after the person with the highest one is deleted (26 Dec 2026; the file to run on an existing database: never-reuse-roll-numbers.sql).
create table if not exists roll_high_water (
  kind  text primary key check (kind in ('roll', 'donor')),
  value int not null
);
alter table roll_high_water enable row level security;

-- Start from the highest numbers that exist now (a gap left by an earlier deletion lower down is never reused: highest + 1 skips it).
insert into roll_high_water (kind, value)
select 'roll', coalesce(max(roll_number), 1000) from people
union all
select 'donor', coalesce(max(donor_no), 0) from people
on conflict (kind) do update set value = greatest(roll_high_water.value, excluded.value);

create or replace function never_reuse_roll_numbers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  high int;
begin
  -- "high" = the larger of the number remembered in roll_high_water and the highest number that exists now.
  -- So the guard still works (at the level of "highest now") if roll_high_water is empty, e.g. after a restore: that table is not in the nightly backup.
  if new.roll_number is not null and (tg_op = 'INSERT' or old.roll_number is null) then
    high := greatest(coalesce((select value from roll_high_water where kind = 'roll'), 0), coalesce((select max(roll_number) from people), 1000));
    if new.roll_number <= high then
      new.roll_number := high + 1;
    end if;
    insert into roll_high_water (kind, value) values ('roll', new.roll_number)
      on conflict (kind) do update set value = greatest(roll_high_water.value, excluded.value);
  end if;
  if new.donor_no is not null and (tg_op = 'INSERT' or old.donor_no is null) then
    high := greatest(coalesce((select value from roll_high_water where kind = 'donor'), 0), coalesce((select max(donor_no) from people), 0));
    if new.donor_no <= high then
      new.donor_no := high + 1;
    end if;
    insert into roll_high_water (kind, value) values ('donor', new.donor_no)
      on conflict (kind) do update set value = greatest(roll_high_water.value, excluded.value);
  end if;
  return new;
end
$$;

drop trigger if exists never_reuse_roll_numbers on people;
create trigger never_reuse_roll_numbers
  before insert or update on people
  for each row execute function never_reuse_roll_numbers();

-- ---------------------------------------------------------------- functions (the events)
create table if not exists functions (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  year          int not null,
  santha_amount numeric not null default 1200,   -- the fixed price of one santha, set on the Dashboard
  mudi_kanikai_amount numeric not null default 201,   -- the fixed முடி காணிக்கை price, set on the Dashboard (supabase/migrate-mudi-kanikai.sql)
  hidden_income_kinds text[] not null default '{}',   -- keys of the standard வரவு tabs switched off for THIS function in the Add Function popup (supabase/migrate-hidden-tabs.sql)
  completed     boolean not null default false,   -- the admin marked it completed (Dashboard > Admin > Completed functions; supabase/migrate-function-lock.sql)
  locked        boolean not null default false,   -- the admin's lock, used once completed is true; before that a function is locked by itself after 15 January of its year (function_is_locked in migrate-function-lock.sql)
  created_at    timestamptz not null default now(),
  constraint functions_name_year_unique unique (name, year)   -- one function name per year
);

-- ---------------------------------------------------------------- ledger_entries (income per member per function)
create table if not exists ledger_entries (
  id             uuid primary key default gen_random_uuid(),
  function_id    uuid not null references functions(id) on delete cascade,
  person_id      uuid not null references people(id) on delete cascade,
  receipt_no     text not null default '',         -- இரசீது எண் (receipt number)
  santha         numeric not null default 0,       -- "santha" = தலைக்கட்டு வரி (head tax)
  santha_checked boolean not null default false,   -- ticked = paid; counts as the function's santha_amount
  absent         boolean not null default false,   -- Ab.: away for THIS function only, gives no head tax and is left out of its counts (migrate-absent.sql)
  paid_on        date,                             -- the day the head tax was ticked (printed on its receipt); null = unknown, the receipt prints today (migrate-paid-date.sql)
  donation       numeric not null default 0,       -- நன்கொடை
  total          numeric not null default 0,       -- santha + donation
  paid           text not null default '',         -- the remark text
  created_at     timestamptz not null default now(),
  unique (function_id, person_id)
);

-- ---------------------------------------------------------------- expense_entries (செலவு: a free list of lines)
-- One row per typed line (a description and an amount), as many as the function needs. Same engine as income_entries,
-- see EXPENSE_KIND in expense-lines.js.
create table if not exists expense_entries (
  id          uuid primary key default gen_random_uuid(),
  function_id uuid not null references functions(id) on delete cascade,
  name        text not null default '',       -- விவரம் (what was bought or paid for)
  amount      numeric not null default 0 check (amount >= 0),
  note        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists expense_entries_function_idx on expense_entries (function_id);

-- ---------------------------------------------------------------- income_entries (donations, auctions, last year's balance)
-- One row per typed line. `kind` is a key from income-categories.js.
create table if not exists income_entries (
  id          uuid primary key default gen_random_uuid(),
  function_id uuid not null references functions(id) on delete cascade,
  kind        text not null,
  received_on date,
  name        text not null default '',
  name_en     text not null default '',
  phone       text not null default '',
  amount      numeric not null default 0 check (amount >= 0),
  receipt_no  text not null default '',        -- இரசீது எண் (receipt number); used by the donation tabs
  note        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table income_entries add column if not exists receipt_no text not null default '';   -- for projects created before this column existed
create index if not exists income_entries_function_kind_idx on income_entries (function_id, kind);

-- ---------------------------------------------------------------- materials
-- The Dashboard reads this for its Materials tile and chart. Nothing writes to it; it simply stays empty.
create table if not exists materials (
  id          uuid primary key default gen_random_uuid(),
  function_id uuid not null references functions(id) on delete cascade,
  item_name   text not null,
  quantity    numeric,
  unit        text,
  cost        numeric not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- fund_collections (a named fund drive inside one function)
-- The admin creates one on the Dashboard (Admin > Fund Collections), e.g. "Land Purchase" inside the 2027 function. It becomes a new
-- tab on that function's Accounts page. Its donations are stored in income_entries with kind = 'fund:' || fund_collections.id, so no
-- new entries table; the Dashboard keeps that money OUT of the function's வரவு and balance and shows it separately.
create table if not exists fund_collections (
  id          uuid primary key default gen_random_uuid(),
  function_id uuid not null references functions(id) on delete cascade,
  title       text not null,
  created_at  timestamptz not null default now(),
  constraint fund_collections_title_not_blank check (btrim(title) <> ''),
  constraint fund_collections_title_unique unique (function_id, title)   -- one fund name per function
);
alter table fund_collections enable row level security;
drop policy if exists "authenticated all fund_collections" on fund_collections;
create policy "authenticated all fund_collections" on fund_collections for all to authenticated using (true) with check (true);

-- ---------------------------------------------------------------- access rules (signed-in users only)
alter table people          enable row level security;
alter table functions       enable row level security;
alter table ledger_entries  enable row level security;
alter table expense_entries enable row level security;
alter table income_entries  enable row level security;
alter table materials       enable row level security;

drop policy if exists "authenticated all people" on people;
create policy "authenticated all people" on people for all to authenticated using (true) with check (true);

drop policy if exists "authenticated all functions" on functions;
create policy "authenticated all functions" on functions for all to authenticated using (true) with check (true);

drop policy if exists "authenticated all ledger_entries" on ledger_entries;
create policy "authenticated all ledger_entries" on ledger_entries for all to authenticated using (true) with check (true);

-- expense_entries: read, add, change, delete (the x button).
drop policy if exists "authenticated all expense_entries" on expense_entries;
create policy "authenticated all expense_entries" on expense_entries for all to authenticated using (true) with check (true);

-- income_entries: read, add, change, delete (the x button).
drop policy if exists "authenticated select income_entries" on income_entries;
create policy "authenticated select income_entries" on income_entries for select to authenticated using (true);
drop policy if exists "authenticated insert income_entries" on income_entries;
create policy "authenticated insert income_entries" on income_entries for insert to authenticated with check (true);
drop policy if exists "authenticated update income_entries" on income_entries;
create policy "authenticated update income_entries" on income_entries for update to authenticated using (true) with check (true);
drop policy if exists "authenticated delete income_entries" on income_entries;
create policy "authenticated delete income_entries" on income_entries for delete to authenticated using (true);

drop policy if exists "authenticated select materials" on materials;
create policy "authenticated select materials" on materials for select to authenticated using (true);

-- ---------------------------------------------------------------- receipt_counter (the shared "Next receipt number")
-- One row. The three functions and the first value are in migrate-receipt-counter.sql (run that file; it also seeds the counter
-- from the highest receipt number already used).
create table if not exists receipt_counter (
  id      int primary key default 1,
  next_no bigint not null default 1 check (next_no > 0),
  constraint receipt_counter_one_row check (id = 1)
);
alter table receipt_counter enable row level security;
drop policy if exists "authenticated all receipt_counter" on receipt_counter;
create policy "authenticated all receipt_counter" on receipt_counter for all to authenticated using (true) with check (true);
