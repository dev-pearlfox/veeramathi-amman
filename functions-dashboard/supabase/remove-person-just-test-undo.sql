-- Undo of remove-person-just-test.sql: puts the member and
-- their ledger rows back, and the old S.No of that table.
-- Needs the three backup tables made by that file.
begin;

-- Park the current S.No of that table below zero first, so
-- the returning person (S.No 1) does not meet another 1.
update people set member_no = -member_no
  where id in (select id from backup_just_test_table_sno)
    and member_no is not null;

insert into people select * from backup_person_just_test;
insert into ledger_entries
  select * from backup_person_just_test_ledger;

update people p set member_no = b.member_no
  from backup_just_test_table_sno b
  where p.id = b.id and p.member_no <> b.member_no;

commit;
-- Check: this should show 1 row.
select roll_number, name_en, mobile, member_no
  from people where roll_number::text = '1087';
-- Optional cleanup afterwards:
--   drop table backup_person_just_test;
--   drop table backup_person_just_test_ledger;
--   drop table backup_just_test_table_sno;
