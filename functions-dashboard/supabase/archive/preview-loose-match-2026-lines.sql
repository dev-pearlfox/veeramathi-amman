-- READ ONLY. Changes nothing.
-- Looser check for the 2026 lines with no roll number.
-- It ignores "திரு." / "திருமதி", dots and spaces, and compares
-- only the first part of the name (before " - " or a comma).
-- Result: how many lines have exactly ONE likely person,
-- how many have several, how many still nobody.
with people_keys as (
  select coalesce(roll_number::text, 'D' || donor_no::text) as roll,
         lower(regexp_replace(regexp_replace(
           split_part(split_part(coalesce(name, ''), ' - ', 1), ',', 1),
           '^\s*(திருமதி|திரு|செல்வி)\.?\s*', ''), '[\s\.]', '', 'g')) as k
  from people
  where roll_number is not null or donor_no is not null
), lines as (
  select e.id, e.kind, e.amount,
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
), agg as (
  select id, count(distinct roll) as c from hits group by id
)
select l.kind,
       case when a.c = 1 then 'one likely person'
            when a.c > 1 then 'several people'
            else 'nobody' end as status,
       count(*) as lines,
       sum(l.amount) as rupees
from lines l left join agg a on a.id = l.id
group by 1, 2
order by 1, 2;
