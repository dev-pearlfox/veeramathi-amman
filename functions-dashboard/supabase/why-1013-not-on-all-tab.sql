-- READ ONLY. Changes nothing. Run in the Supabase SQL editor.
-- Why does roll 1013 (Kamalakannan) not show on the All tab?
-- Part "person": the member record (roll, name, mobile, date).
-- Part "head tax": the தலைக்கட்டு வரி tick in each year.
-- Part "line": every payment line typed on a tab that is his
-- (roll 1013, or his name, or his mobile). If roll_no is
-- empty on a line, the All tab cannot connect it to him.
with p as (
  select * from people where roll_number = 1013
)
select 'person' as what, '' as year, roll_number::text as a,
       name as b, mobile as c, '' as d
from p
union all
select 'head tax', f.year::text,
       case when l.santha_checked then 'PAID' else 'not ticked' end,
       'absent=' || l.absent::text, 'receipt=' || l.receipt_no,
       'note=' || l.paid
from ledger_entries l
join functions f on f.id = l.function_id
where l.person_id in (select id from p)
union all
select 'line', f.year::text, e.kind,
       'roll_no=[' || e.roll_no || ']', e.name,
       e.amount::text
from income_entries e
join functions f on f.id = e.function_id
cross join (select * from p limit 1) p1
where e.roll_no = '1013'
   or btrim(e.name) = btrim(p1.name)
   or e.name ilike '%கமலகண்ணன்%'
   or e.name_en ilike '%kamalakannan%'
   or (length(regexp_replace(e.phone, '\D', '', 'g')) >= 10
       and right(regexp_replace(e.phone, '\D', '', 'g'), 10)
         = right(regexp_replace(coalesce(p1.mobile, ''), '\D', '', 'g'), 10))
order by 1, 2;
