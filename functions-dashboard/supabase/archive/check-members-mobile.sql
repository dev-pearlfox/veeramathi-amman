-- READ ONLY. Changes nothing.
-- First row: how many தலைக்கட்டு members have a good mobile number.
-- Then one row for each member who has none or a wrong one.
-- Good = 10 digits (India) or a number starting with + (abroad).
with m as (
  select family_group, member_no, roll_number, name, mobile,
         regexp_replace(coalesce(mobile, ''), '\D', '', 'g') as digits
  from people
  where member_group = 'thalaikattu'
), p as (
  select *,
         case
           when btrim(coalesce(mobile, '')) = '' then 'no mobile'
           when btrim(mobile) like '+%' or length(digits) = 10 then null
           else 'not 10 digits'
         end as problem
  from m
)
select 0 as sort_order, null::int as "table", null::int as s_no,
       null::int as roll_number,
       'TOTAL ' || count(*) || ' members' as name,
       null as mobile,
       count(*) filter (where problem is null) || ' good, '
         || count(*) filter (where problem = 'no mobile') || ' no mobile, '
         || count(*) filter (where problem = 'not 10 digits') || ' wrong length' as problem
from p
union all
select 1, family_group, member_no, roll_number, name, mobile, problem
from p
where problem is not null
order by sort_order, "table", s_no;
