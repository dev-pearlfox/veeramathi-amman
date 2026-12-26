-- A Roll No. is never given to a second person (owner, 26 Dec 2026). Run once in the Supabase SQL Editor (safe to run again).
-- The app picks "highest + 1" from the people it can see. If the person with the highest number is ever deleted, the next new person
-- would get the SAME number again. This remembers the highest roll (a head's) and donor number (a donor's D) EVER given, in the table
-- roll_high_water (closed to the pages: row level security on, no policy). A new person whose number is not above it is given
-- the next free number instead. The app uses the row the database sends back, so nothing in the app changes.
-- Restoring a deleted person with his old number (SQL only): alter table people disable trigger never_reuse_roll_numbers; ... enable again.
-- roll_high_water is NOT in the nightly backup (it lists 9 tables). That is safe: after a restore the guard falls back to "highest number now".
-- Undo of THIS file: drop trigger never_reuse_roll_numbers on people; drop function never_reuse_roll_numbers(); drop table roll_high_water;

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

-- CHECK 1 (one result): the highest numbers remembered now. Expect roll = your highest roll (1088 or more), donor = your highest D number.
select (select value from roll_high_water where kind = 'roll')  as highest_roll_ever,
       (select value from roll_high_water where kind = 'donor') as highest_donor_ever,
       (select max(roll_number) from people)                    as highest_roll_now,
       (select max(donor_no) from people)                       as highest_donor_now;

-- CHECK 2 (run it as a SEPARATE query). It ends with an error ON PURPOSE, which also undoes the test person, so nothing is saved.
-- The message must say the new person got roll 1089 (one above the highest) although the insert asked for 1001, a number already used.
-- (If your highest roll is not 1088, the message says that number plus one.)
-- do $$
-- declare r int;
-- begin
--   insert into people (name, member_group, family_group, member_no, roll_number)
--     values ('TEST ROLL GUARD', 'thalaikattu', 1, 99999, 1001) returning roll_number into r;
--   raise exception 'TEST OK (this error is on purpose and nothing is saved): the new person got roll %', r;
-- end $$;
