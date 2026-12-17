-- Gives a roll number to the 2026 tab lines that have none.
-- Looser match (checked by eye first): ignores "திரு." / "திருமதி",
-- dots and spaces, compares the first part of the name only
-- (before " - " or a comma). A line is linked ONLY when exactly
-- ONE person matches. Several people, or nobody: left alone
-- (use the red Link button on the Accounts page for those).
-- Skipped on purpose (wife's name differs, check by hand):
-- roll 1020 and roll 1026.
-- Only income_entries.roll_no changes. Names and amounts do not.
-- The backup holds exactly the lines changed, for the undo.
begin;

create temp table pairs on commit drop as
with people_keys as (
  select coalesce(roll_number::text, 'D' || donor_no::text) as roll,
         lower(regexp_replace(regexp_replace(
           split_part(split_part(coalesce(name, ''), ' - ', 1), ',', 1),
           '^\s*(திருமதி|திரு|செல்வி)\.?\s*', ''), '[\s\.]', '', 'g')) as k
  from people
  where roll_number is not null or donor_no is not null
), lines as (
  select e.id,
         lower(regexp_replace(regexp_replace(
           split_part(split_part(coalesce(e.name, ''), ' - ', 1), ',', 1),
           '^\s*(திருமதி|திரு|செல்வி)\.?\s*', ''), '[\s\.]', '', 'g')) as k
  from income_entries e
  where e.function_id in (select id from functions where year = 2026)
    and e.roll_no = ''
    and (e.kind in ('thirupani', 'donation', 'pournami')
         or e.kind like 'fund:%')
), hits as (
  select l.id, p.roll
  from lines l
  join people_keys p
    on length(l.k) >= 4 and length(p.k) >= 4
   and (p.k like l.k || '%' or l.k like p.k || '%')
)
select id, min(roll) as roll
from hits
group by id
having count(distinct roll) = 1
   and min(roll) not in ('1020', '1026');

create table backup_lines_roll_no as
  select e.id, e.roll_no from income_entries e
  where e.id in (select id from pairs);
alter table backup_lines_roll_no enable row level security;

update income_entries e
  set roll_no = pairs.roll
  from pairs
  where e.id = pairs.id and e.roll_no = '';

commit;
-- Check: how many lines were linked, and how many 2026 lines
-- are still without a roll number (for hand fixing).
select 'linked' as what, count(*) as lines from backup_lines_roll_no
union all
select 'still no roll no', count(*) from income_entries
  where function_id in (select id from functions where year = 2026)
    and roll_no = ''
    and (kind in ('thirupani', 'donation', 'pournami')
         or kind like 'fund:%');
