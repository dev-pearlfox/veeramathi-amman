-- READ ONLY. Changes nothing.
-- Every 2026 payment line with no roll number, and up to 3 likely
-- people from the Members list, with their contact details.
-- A near match is fine here: you decide by eye.
-- why = "phone" (same mobile), "name" (same name / same start),
--       "word" (one name word is the same, e.g. the surname).
-- Lines with no person at all show "no match".
with people_x as (
  select p.id,
         coalesce(p.roll_number::text, 'D' || p.donor_no::text) as roll,
         p.name, p.name_en, p.mobile, p.mobile2, p.place,
         concat_ws(', ',
           nullif(a.addr->>'door', ''), nullif(a.addr->>'street', ''),
           nullif(a.addr->>'area', ''), nullif(a.addr->>'town', ''),
           nullif(a.addr->>'district', ''), nullif(a.addr->>'pincode', '')
         ) as address,
         right(regexp_replace(coalesce(p.mobile, ''), '\D', '', 'g'), 10) as m1,
         right(regexp_replace(coalesce(p.mobile2, ''), '\D', '', 'g'), 10) as m2,
         lower(regexp_replace(regexp_replace(
           split_part(split_part(coalesce(p.name, ''), ' - ', 1), ',', 1),
           '^\s*(திருமதி|திரு|செல்வி)\.?\s*', ''), '[\s\.]', '', 'g')) as k,
         array(select w from regexp_split_to_table(
                 lower(coalesce(p.name, '') || ' ' || coalesce(p.name_en, '')),
                 '[\s\.\-,]+') w
               where char_length(w) >= 4
                 and w not in ('திரு', 'திருமதி', 'செல்வி', 'thiru', 'mrs', 'miss', 'smt')) as words
  from people p
  cross join lateral (select coalesce(nullif(p.address, 'null'::jsonb), p.postal_address) as addr) a
  where p.roll_number is not null or p.donor_no is not null
), lines as (
  select e.id, e.kind, e.amount, e.name as line_name, e.phone as line_phone,
         right(regexp_replace(coalesce(e.phone, ''), '\D', '', 'g'), 10) as ph,
         lower(regexp_replace(regexp_replace(
           split_part(split_part(coalesce(e.name, ''), ' - ', 1), ',', 1),
           '^\s*(திருமதி|திரு|செல்வி)\.?\s*', ''), '[\s\.]', '', 'g')) as k,
         array(select w from regexp_split_to_table(
                 lower(coalesce(e.name, '') || ' ' || coalesce(e.name_en, '')),
                 '[\s\.\-,]+') w
               where char_length(w) >= 4
                 and w not in ('திரு', 'திருமதி', 'செல்வி', 'thiru', 'mrs', 'miss', 'smt')) as words
  from income_entries e
  where e.function_id in (select id from functions where year = 2026)
    and e.roll_no = ''
    and (e.kind in ('thirupani', 'donation', 'pournami') or e.kind like 'fund:%')
), scored as (
  select l.id, p.roll, p.name, p.name_en, p.mobile, p.mobile2, p.place, p.address,
    case when length(l.ph) = 10 and l.ph in (p.m1, p.m2) then 100
         when length(l.k) >= 2 and l.k = p.k then 90
         when length(l.k) >= 4 and length(p.k) >= 4
              and (p.k like l.k || '%' or l.k like p.k || '%') then 80
         when l.words && p.words then 10 * cardinality(array(select unnest(l.words) intersect select unnest(p.words)))
         else 0 end as score,
    case when length(l.ph) = 10 and l.ph in (p.m1, p.m2) then 'phone'
         when length(l.k) >= 2 and l.k = p.k then 'name'
         when length(l.k) >= 4 and length(p.k) >= 4
              and (p.k like l.k || '%' or l.k like p.k || '%') then 'name'
         else 'word' end as why
  from lines l
  join people_x p on true
), ranked as (
  select *, row_number() over (partition by id order by score desc, roll) as rn
  from scored where score > 0
)
select l.kind, l.amount, l.line_name as typed_on_line, l.line_phone,
       coalesce(r.why, 'no match') as why,
       r.roll, r.name as member, r.name_en as member_en,
       r.mobile, r.mobile2, r.place, r.address
from lines l
left join ranked r on r.id = l.id and r.rn <= 3
order by l.kind, l.line_name, l.id, r.rn;
