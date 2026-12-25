-- Read-only check. Changes nothing.
-- Expect: roll_1087_left = 0, backup_rows = 1,
-- first_sno = 1, last_sno = people_in_table.
select
  (select count(*) from people
     where roll_number::text = '1087') as roll_1087_left,
  (select count(*) from people
     where lower(name_en) = 'just test') as just_test_left,
  (select count(*) from backup_person_just_test) as backup_rows,
  count(*) as people_in_table,
  min(member_no) as first_sno,
  max(member_no) as last_sno,
  count(*) filter (where member_no < 0) as negative_left
from people
where id in (select id from backup_just_test_table_sno);
