-- Undo: puts the old S.No back on every donor
-- that renumber-donors-sno.sql changed.
begin;

update people set member_no = -member_no
  where id in (select id from backup_donor_sno);

update people p set member_no = b.member_no
  from backup_donor_sno b where p.id = b.id;

commit;
-- Optional, once you are happy:
-- drop table backup_donor_sno;
select count(*) as donors_restored from backup_donor_sno;
