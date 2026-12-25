-- Read-only check. Changes nothing.
-- One row per list (family table or Others).
-- Healthy: gaps = 0 and duplicates = 0 (S.No runs 1, 2, 3 ... with no hole).
-- The last row shows where the removed "just test" person was.
select member_group,
       family_group,
       count(*) as people,
       min(member_no) as first_sno,
       max(member_no) as last_sno,
       max(member_no) - count(*) as gaps,
       count(*) - count(distinct member_no) as duplicates,
       count(*) filter (where member_no is null) as no_sno
from people
group by member_group, family_group
union all
select 'REMOVED PERSON WAS IN: ' || member_group,
       family_group, 1, member_no, member_no, null, null, null
from backup_person_just_test
order by member_group, family_group;
