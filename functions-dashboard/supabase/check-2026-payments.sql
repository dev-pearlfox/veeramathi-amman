-- READ ONLY. Changes nothing. Run in the Supabase SQL editor.
-- Part 1 (rows "line"): every 2026 tab line for roll 1013 / Kamalakannan.
-- Part 2 (rows "blank roll no"): how many 2026 lines per tab
-- have NO roll number. Those lines cannot show on the All tab.
select 'line' as what, e.kind, e.roll_no, e.name, e.amount::text as value
from income_entries e
where e.function_id in (select id from functions where year = 2026)
  and (e.roll_no = '1013'
       or e.name ilike '%கமலகண்ணன்%'
       or e.name_en ilike '%kamalakannan%')
union all
select 'blank roll no', e.kind, '', '', count(*)::text
from income_entries e
where e.function_id in (select id from functions where year = 2026)
  and e.roll_no = ''
group by e.kind
order by 1, 2;
