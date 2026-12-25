-- READ ONLY. Changes nothing.
-- For every 2026 tab line with no roll number: can it be linked
-- to exactly ONE person (same name, same English name or
-- same mobile)? Result: how many "will link", "several
-- people" (skipped) and "no match" (to set by hand).
with keys as (
  select coalesce(roll_number::text, 'D' || donor_no::text) as roll,
         lower(btrim(name)) as n,
         lower(btrim(name_en)) as ne,
         right(regexp_replace(coalesce(mobile, ''), '\D', '', 'g'), 10) as ph
  from people
  where roll_number is not null or donor_no is not null
), lines as (
  select e.id, e.kind, e.name, e.name_en, e.amount,
         right(regexp_replace(coalesce(e.phone, ''), '\D', '', 'g'), 10) as ph
  from income_entries e
  where e.function_id in (select id from functions where year = 2026)
    and e.roll_no = ''
    and (e.kind in ('thirupani', 'donation', 'pournami')
         or e.kind like 'fund:%')
), hits as (
  select l.id, k.roll
  from lines l
  join keys k
    on (btrim(l.name) <> '' and lower(btrim(l.name)) = k.n)
    or (btrim(l.name_en) <> '' and lower(btrim(l.name_en)) = k.ne)
    or (length(l.ph) = 10 and l.ph = k.ph)
), agg as (
  select id, count(distinct roll) as c from hits group by id
)
select l.kind,
       case when a.c = 1 then 'will link'
            when a.c > 1 then 'several people'
            else 'no match' end as status,
       count(*) as lines,
       sum(l.amount) as rupees
from lines l left join agg a on a.id = l.id
group by 1, 2
order by 1, 2;
