-- Undo of set-created-date-2026-01-01.sql:
-- puts every person's old Created date back.
-- Needs the backup table made by that file.
-- People added after the backup are left as they are.
begin;

update people p
  set created_at = b.created_at
  from backup_people_created_at b
  where b.id = p.id;

commit;
-- Check: the old dates are back.
select to_char(created_at at time zone 'Asia/Kolkata', 'DD-MM-YYYY') as created,
       count(*) as people
  from people
  group by 1
  order by 1;
-- Optional cleanup afterwards:
--   drop table backup_people_created_at;
