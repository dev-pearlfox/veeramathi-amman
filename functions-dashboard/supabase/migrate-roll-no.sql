-- One-time change: the person tabs (திருப்பணி நன்கொடை, நன்கொடை, பௌர்ணமி / முடி காணிக்கை and every fund tab) get a Roll No. column.
-- The All tab of the Accounts page uses it to show, per person, what they paid in each of those tabs (and to save what you type there).
-- Run in Supabase -> SQL Editor, BEFORE the new site files go live (the tabs save to this column).
-- Safe to run again.

-- 1) The new column. Required.
alter table income_entries
  add column if not exists roll_no text
  not null default '';

-- 2) OPTIONAL, for lines typed before this column existed: PREVIEW (changes nothing). Each old line whose பெயர் or English Name is exactly
--    ONE person's name, and the Roll No. step 3 would give it. A name that fits two people is skipped: set those by hand in the tab.
with keys as (
  select coalesce(roll_number::text, 'D' || donor_no::text) as roll, lower(btrim(name)) as n, lower(btrim(name_en)) as ne
  from people
  where roll_number is not null or donor_no is not null
), hits as (
  select e.id as entry_id, k.roll
  from income_entries e
  join keys k on (btrim(e.name) <> '' and lower(btrim(e.name)) = k.n) or (btrim(e.name_en) <> '' and lower(btrim(e.name_en)) = k.ne)
  where e.roll_no = '' and (e.kind in ('thirupani', 'donation', 'pournami') or e.kind like 'fund:%')
), one as (
  select entry_id, min(roll) as roll from hits group by entry_id having count(distinct roll) = 1
)
select e.kind, e.name, e.name_en, e.amount, one.roll as will_get_roll_no
from income_entries e join one on one.entry_id = e.id
order by e.kind, one.roll;

-- 3) OPTIONAL: do it (the same rule as step 2). Delete this block if you do not want old lines linked.
with keys as (
  select coalesce(roll_number::text, 'D' || donor_no::text) as roll, lower(btrim(name)) as n, lower(btrim(name_en)) as ne
  from people
  where roll_number is not null or donor_no is not null
), hits as (
  select e.id as entry_id, k.roll
  from income_entries e
  join keys k on (btrim(e.name) <> '' and lower(btrim(e.name)) = k.n) or (btrim(e.name_en) <> '' and lower(btrim(e.name_en)) = k.ne)
  where e.roll_no = '' and (e.kind in ('thirupani', 'donation', 'pournami') or e.kind like 'fund:%')
), one as (
  select entry_id, min(roll) as roll from hits group by entry_id having count(distinct roll) = 1
)
update income_entries e set roll_no = one.roll
from one
where e.id = one.entry_id;
