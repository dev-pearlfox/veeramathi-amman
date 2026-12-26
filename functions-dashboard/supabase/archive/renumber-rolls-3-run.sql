-- Renumber the Roll Nos of the first 86 heads in sheet order. STEP 3 of 3: THE RUN (26 Dec 2026).
-- Run only after STEP 1 (backup) and after the preview (STEP 2) was read and approved.
-- ALL OR NOTHING: if any check fails, the script stops with an error and NOTHING is changed.
-- What it does:
--   1. people.roll_number of the 86 heads becomes 1001, 1002 ... in sheet order (family table, then S.No.). Moved through temporary
--      numbers (10000 + old) because a roll number must be unique at every moment.
--   2. income_entries.roll_no (the text copy of the roll on every donation line, all years) follows the person, in ONE update that reads the
--      OLD value of every line, so no line can be moved twice.
--   3. The 2026 function is locked, and the database refuses any change to its lines. The lock trigger of income_entries is switched off for
--      that one update and switched on again. If the script fails, the whole transaction is undone, the switch-off too.
-- Not touched: donors (D1, D2 ...), members added later (1087 and up), names, amounts, ticks, S.No., receipts, the receipt counter.
-- Undo: renumber-rolls-4-undo.sql (from the backup tables of STEP 1). The backup tables were dropped on 28 Dec, so the undo no longer works.

begin;

create temp table roll_map on commit drop as
select id, roll_number as old_roll,
       1000 + row_number() over (order by family_group, member_no) as new_roll
from people
where member_group = 'thalaikattu' and roll_number between 1001 and 1086 and created_at < '2026-01-02';

create temp table income_before on commit drop as
select function_id, kind, count(*) as lines, sum(amount) as amount from income_entries group by function_id, kind;

do $$
begin
  if to_regclass('public.backup_people_before_roll') is null or to_regclass('public.backup_income_before_roll') is null then
    raise exception 'Stopped: run STEP 1 (the backup) first. Nothing changed.';
  end if;
  if (select count(*) from backup_people_before_roll) <> (select count(*) from people)
     or (select count(*) from backup_income_before_roll) <> (select count(*) from income_entries) then
    raise exception 'Stopped: the data changed since the backup. Drop the two backup tables, run STEP 1 again, then this. Nothing changed.';
  end if;
  if (select count(*) from roll_map) <> 86 then
    raise exception 'Stopped: expected 86 heads, found %. Nothing changed.', (select count(*) from roll_map);
  end if;
  if (select count(*) from roll_map where old_roll <> new_roll) <> 56 then
    raise exception 'Stopped: expected 56 changes, found %. Nothing changed.', (select count(*) from roll_map where old_roll <> new_roll);
  end if;
  if exists (select 1 from people where roll_number between 1001 and 1086 and id not in (select id from roll_map)) then
    raise exception 'Stopped: someone else holds a roll between 1001 and 1086. Nothing changed.';
  end if;
end $$;

-- 1. the people, through temporary numbers
update people p set roll_number = m.old_roll + 10000 from roll_map m where p.id = m.id and m.old_roll <> m.new_roll;
update people p set roll_number = m.new_roll          from roll_map m where p.id = m.id and m.old_roll <> m.new_roll;

-- 2. the payment lines (the lock trigger is off for this one statement only)
alter table income_entries disable trigger lock_income_entries;
update income_entries e set roll_no = m.new_roll::text
  from roll_map m
 where e.roll_no = m.old_roll::text and m.old_roll <> m.new_roll;
alter table income_entries enable trigger lock_income_entries;

-- 3. the checks: any failure undoes everything
do $$
begin
  if (select count(*) from people p join roll_map m on m.id = p.id where p.roll_number <> m.new_roll) <> 0 then
    raise exception 'Check failed: a head has the wrong roll. Everything is undone.';
  end if;
  if (select count(distinct roll_number) from people where roll_number between 1001 and 1086) <> 86
     or (select min(roll_number) from roll_map join people using (id)) <> 1001
     or (select max(roll_number) from roll_map join people using (id)) <> 1086 then
    raise exception 'Check failed: the rolls 1001 to 1086 are not exactly 86 different numbers. Everything is undone.';
  end if;
  if (select count(*) from people p join backup_people_before_roll b on b.id = p.id where p.roll_number is distinct from b.roll_number) <> 56 then
    raise exception 'Check failed: not exactly 56 people changed. Everything is undone.';
  end if;
  if exists (
    (select function_id, kind, count(*), sum(amount) from income_entries group by function_id, kind)
    except
    (select function_id, kind, lines, amount from income_before)
  ) or (select count(*) from income_entries) <> (select count(*) from backup_income_before_roll) then
    raise exception 'Check failed: payment lines or amounts per kind differ from before. Everything is undone.';
  end if;
  if exists (select 1 from income_entries e join backup_income_before_roll b on b.id = e.id
              where e.roll_no is distinct from b.roll_no
                and not exists (select 1 from roll_map m where m.old_roll::text = b.roll_no and m.new_roll::text = e.roll_no)) then
    raise exception 'Check failed: a payment line changed in a way the map does not explain. Everything is undone.';
  end if;
  if (select count(*) from income_entries e
       where btrim(e.roll_no) ~ '^[0-9]+$' and not exists (select 1 from people p where p.roll_number::text = btrim(e.roll_no)))
     <> (select count(*) from backup_income_before_roll b
          where btrim(b.roll_no) ~ '^[0-9]+$' and not exists (select 1 from backup_people_before_roll p where p.roll_number::text = btrim(b.roll_no))) then
    raise exception 'Check failed: the number of payment lines with no person changed. Everything is undone.';
  end if;
  if exists (select 1 from pg_trigger where tgname = 'lock_income_entries' and tgenabled = 'D') then
    raise exception 'Check failed: the lock trigger is still off. Everything is undone.';
  end if;
end $$;

commit;

-- RESULT (one row). Expect: people_changed 56, payment_lines_changed 13, heads_with_roll 86, lowest 1001, highest 1086, lock_trigger_on true.
select
  (select count(*) from people p join backup_people_before_roll b on b.id = p.id where p.roll_number is distinct from b.roll_number) as people_changed,
  (select count(*) from income_entries e join backup_income_before_roll b on b.id = e.id where e.roll_no is distinct from b.roll_no)   as payment_lines_changed,
  (select count(*) from people where roll_number between 1001 and 1086) as heads_with_roll,
  (select min(roll_number) from people where roll_number between 1001 and 1086) as lowest,
  (select max(roll_number) from people where roll_number between 1001 and 1086) as highest,
  (select tgenabled = 'O' from pg_trigger where tgname = 'lock_income_entries') as lock_trigger_on;
