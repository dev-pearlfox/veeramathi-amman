-- Rolls 1033 to 1041 (Table 3): make the Home Address the same as the
-- Postal Address. The old Home Address is replaced on purpose (kept in the backup).
-- Safe rules:
--   * only roll numbers 1033 to 1041 are touched
--   * a person with an empty Postal Address is skipped
--   * the Postal Address is never changed
-- Old values are copied to backup_people_home_1033_1041 first.
-- Undo: copy-postal-to-home-1033-1041-undo.sql
begin;

create table backup_people_home_1033_1041 as
  select id, roll_number, name_en, address, postal_address
  from people
  where roll_number between 1033 and 1041
    and postal_address is not null and postal_address <> '{}'::jsonb;
-- Personal data: lock it (RLS on, no policy = only you can read it).
alter table backup_people_home_1033_1041 enable row level security;

update people p
  set address = p.postal_address
  where p.id in (select id from backup_people_home_1033_1041);

commit;

-- Report: one row per roll number, home_same_as_postal should be true for all.
select p.roll_number, p.name_en,
       (p.address = p.postal_address) as home_same_as_postal
from people p
where p.roll_number between 1033 and 1041
order by p.roll_number;
