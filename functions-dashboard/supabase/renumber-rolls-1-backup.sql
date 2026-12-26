-- Renumber the Roll Nos of the first 86 heads in sheet order (26 Dec 2026). STEP 1 of 3: BACKUP. Run it once.
-- It only COPIES: people and income_entries (income lines hold a text copy of the roll, income_entries.roll_no).
-- First run the nightly backup by hand too (GitHub > Actions > "Backup database to Koofr" > Run workflow) and wait for the green tick.
-- It refuses to run twice (the tables must not exist yet), so an old backup is never overwritten.
-- The copies are closed to the public (row level security on, no policy). Drop them when the owner says the check is done:
--   drop table backup_people_before_roll; drop table backup_income_before_roll;

begin;

create table backup_people_before_roll as select * from people;
create table backup_income_before_roll as select * from income_entries;
alter table backup_people_before_roll enable row level security;
alter table backup_income_before_roll enable row level security;

commit;

select
  (select count(*) from people)                         as people_now,
  (select count(*) from backup_people_before_roll)      as people_copied,
  (select count(*) from income_entries)                 as income_now,
  (select count(*) from backup_income_before_roll)      as income_copied;
-- Each pair must be equal.
