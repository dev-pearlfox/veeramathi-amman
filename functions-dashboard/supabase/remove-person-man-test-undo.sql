-- Undo of remove-person-man-test.sql: puts the member and their ledger rows back.
-- Needs the two backup tables made by that file.
begin;

insert into people select * from backup_person_man_test;
insert into ledger_entries select * from backup_person_man_test_ledger;

commit;
-- Check: this should show 1 row.
select roll_number, name_en, mobile from people where lower(name_en) = 'man test';
-- Optional cleanup afterwards:
--   drop table backup_person_man_test;
--   drop table backup_person_man_test_ledger;
