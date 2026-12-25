-- Undo: puts the Home Address of rolls 1033 to 1041 back as it was.
begin;

update people p
  set address = b.address
  from backup_people_home_1033_1041 b
  where p.id = b.id;

commit;
-- Optional, once you are happy:
-- drop table backup_people_home_1033_1041;
select count(*) as people_restored from backup_people_home_1033_1041;
