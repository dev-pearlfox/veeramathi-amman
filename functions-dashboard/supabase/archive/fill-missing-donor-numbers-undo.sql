-- Undo: takes the D-numbers away again from exactly the
-- donors that fill-missing-donor-numbers.sql numbered.
begin;

update people p set donor_no = null
  from backup_donor_no_fill b
  where p.id = b.id and b.donor_no is null;

commit;
-- Optional, once you are happy:
-- drop table backup_donor_no_fill;
select count(*) as numbers_removed from backup_donor_no_fill;
