-- Undo: puts the roll number back to empty on exactly the
-- lines link-2026-lines.sql changed (the ones in the backup).
-- Only the linked lines are in the backup, so nothing else
-- is touched.
begin;

update income_entries e
  set roll_no = b.roll_no
  from backup_lines_roll_no b
  where e.id = b.id;

commit;
-- Optional, once you are happy:
-- drop table backup_lines_roll_no;
select count(*) as lines_restored from backup_lines_roll_no;
