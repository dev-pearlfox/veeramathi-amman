-- Sets the Created date of EVERY member and donor now in the list
-- to 01-01-2026 (noon, Indian time, so it shows as 01-01-2026).
-- Only the created_at column changes. Names, numbers and
-- payments are not touched. Nothing appears in Log History.
-- Backup first (the old dates), so it can be undone.
begin;

create table backup_people_created_at as
  select id, created_at from people;
alter table backup_people_created_at enable row level security;

update people
  set created_at = '2026-01-01 12:00:00+05:30';

commit;
-- Check: this should show one row, 01-01-2026, with your total.
select to_char(created_at at time zone 'Asia/Kolkata', 'DD-MM-YYYY') as created,
       count(*) as people
  from people
  group by 1;
