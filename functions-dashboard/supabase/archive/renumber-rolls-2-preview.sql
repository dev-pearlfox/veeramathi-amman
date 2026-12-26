-- Renumber the Roll Nos of the first 86 heads in sheet order. STEP 2 of 3: PREVIEW. Reads only, changes nothing. Run as often as you like.
-- Who is renumbered: head-tax members (thalaikattu) whose roll is 1001 to 1086 and who were created in the first import (1 Jan 2026 placeholder date).
-- Order of the new numbers: family table (family_group), then S.No. (member_no). New roll = 1000 + position, so 1001, 1002, 1003 ...
-- Nobody else is touched: later members (1087 and up) and donors (D1, D2 ...) keep their numbers.
-- payment_lines_to_update = the income lines (all years) that carry the OLD roll as text and will be given the new one.

with heads as (
  select id, roll_number as old_roll, family_group, member_no, name,
         1000 + row_number() over (order by family_group, member_no) as new_roll
  from people
  where member_group = 'thalaikattu'
    and roll_number between 1001 and 1086
    and created_at < '2026-01-02'
),
lines as (
  select roll_no, count(*) as n from income_entries group by roll_no
)
select h.new_roll, h.old_roll,
       case when h.new_roll <> h.old_roll then 'CHANGES' else '' end as status,
       h.family_group as table_no, h.member_no as s_no, h.name,
       case when h.new_roll <> h.old_roll then coalesce(l.n, 0) else 0 end as payment_lines_to_update,
       count(*) over ()                                        as total_people,
       count(*) filter (where h.new_roll <> h.old_roll) over () as total_changing
from heads h
left join lines l on l.roll_no = h.old_roll::text
order by h.new_roll;
-- Expect total_people = 86 and total_changing = 56. Read the list: 1031 must be the person who is now S.No. 16 of table 2 (old 1083).
