-- Undo of remove-person-1087.sql: puts the member and their ledger rows back.
-- Needs the two backup tables made by that file.
begin;

insert into people select * from backup_person_1087;
insert into ledger_entries select * from backup_person_1087_ledger;

commit;
-- Check: this should show 1 row.
select roll_number, name_en, mobile from people where roll_number::text = '1087';
-- Optional cleanup afterwards:
--   drop table backup_person_1087;
--   drop table backup_person_1087_ledger;
