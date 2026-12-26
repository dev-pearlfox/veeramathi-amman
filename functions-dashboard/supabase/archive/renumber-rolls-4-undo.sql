-- UNDO of renumber-rolls-3-run.sql: puts every roll back as it was in the STEP 1 backup tables. Run only if the run went wrong
-- or the owner changes their mind. Needs backup_people_before_roll and backup_income_before_roll (do not drop them before the owner is happy).
-- Only the roll of people, and income_entries.roll_no, are restored; nothing else is touched. A payment line typed AFTER the run keeps
-- its roll (it is not in the backup); a line whose roll was edited after the run goes back to the backup value.
-- All or nothing, like the run.

begin;

do $$
begin
  if to_regclass('public.backup_people_before_roll') is null or to_regclass('public.backup_income_before_roll') is null then
    raise exception 'Stopped: the backup tables are not there. Nothing changed.';
  end if;
end $$;

-- lock-roll-numbers.sql (if run) refuses any roll change: switched off for these two updates only, on again below
do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'keep_roll_numbers') then alter table people disable trigger keep_roll_numbers; end if;
end $$;
update people p set roll_number = b.roll_number + 10000
  from backup_people_before_roll b where p.id = b.id and p.roll_number is distinct from b.roll_number;
update people p set roll_number = b.roll_number
  from backup_people_before_roll b where p.id = b.id and p.roll_number >= 10000;
do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'keep_roll_numbers') then alter table people enable trigger keep_roll_numbers; end if;
end $$;

alter table income_entries disable trigger lock_income_entries;
update income_entries e set roll_no = b.roll_no
  from backup_income_before_roll b where e.id = b.id and e.roll_no is distinct from b.roll_no;
alter table income_entries enable trigger lock_income_entries;

do $$
begin
  if exists (select 1 from people p join backup_people_before_roll b on b.id = p.id where p.roll_number is distinct from b.roll_number)
     or exists (select 1 from income_entries e join backup_income_before_roll b on b.id = e.id where e.roll_no is distinct from b.roll_no) then
    raise exception 'Check failed: something is not back as in the backup. Everything is undone.';
  end if;
end $$;

commit;

-- RESULT: every number must be 0, lock_trigger_on true.
select
  (select count(*) from people p join backup_people_before_roll b on b.id = p.id where p.roll_number is distinct from b.roll_number) as people_differ,
  (select count(*) from income_entries e join backup_income_before_roll b on b.id = e.id where e.roll_no is distinct from b.roll_no) as lines_differ,
  (select tgenabled = 'O' from pg_trigger where tgname = 'lock_income_entries') as lock_trigger_on,
  (select coalesce(bool_and(tgenabled = 'O'), true) from pg_trigger where tgname = 'keep_roll_numbers') as roll_guard_on;
