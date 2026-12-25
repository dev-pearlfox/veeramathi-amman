-- Undo: puts the Home Address of those people back to empty (as it was).
begin;

update people p
  set address = b.address
  from backup_people_home_address b
  where p.id = b.id;

commit;
-- Optional, once you are happy:
-- drop table backup_people_home_address;
select count(*) as people_restored from backup_people_home_address;
