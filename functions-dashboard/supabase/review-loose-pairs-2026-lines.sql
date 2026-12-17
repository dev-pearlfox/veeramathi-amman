-- READ ONLY. Changes nothing.
-- The pairs: each 2026 line with no roll number and the ONE
-- likely person. Check them by eye. Several people / nobody
-- are not listed.
-- It ignores "திரு." / "திருமதி", dots and spaces, and compares
-- only the first part of the name (before " - " or a comma).
with people_keys as (
  select coalesce(roll_number::text, 'D' || donor_no::text) as roll,
         lower(regexp_replace(regexp_replace(
           split_part(split_part(coalesce(name, ''), ' - ', 1), ',', 1),
           '^\s*(திருமதி|திரு|செல்வி)\.?\s*', ''), '[\s\.]', '', 'g')) as k
  from people
  where roll_number is not null or donor_no is not null
), lines as (
  select e.id, e.kind, e.amount, e.name as line_name,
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
select l.kind, l.amount, l.line_name as typed_on_line,
       p.roll_number::text as roll, p.name as member
from lines l
join agg a on a.id = l.id and a.c = 1
join hits h on h.id = l.id
join people p on coalesce(p.roll_number::text, 'D' || p.donor_no::text) = h.roll
order by l.kind, l.line_name;
