-- A Roll No. never changes (owner, 26 Dec 2026, after the one-off renumbering). Run once in the Supabase SQL Editor (safe to run again).
-- Once a person HAS a roll_number (a head, 1001 ...) or a donor_no (a donor, D1 ...), the database refuses every UPDATE that changes it
-- or empties it, whoever sends it: the app, the SQL editor, an import. Giving a roll to a person who has none is still allowed.
-- Nothing in the app changes a roll today (the Roll No. is plain text on the Members page, and the Edit popup does not send it);
-- this stops a future bug or a hand-typed SQL.
-- A deliberate renumbering needs the owner's yes AND this switched off inside the same transaction, then on again:
--   alter table people disable trigger keep_roll_numbers;  ...  alter table people enable trigger keep_roll_numbers;
-- (and income_entries.roll_no, the text copy on the donation lines, must be changed together: HEART_LOGIC 9b).
-- Undo of THIS file: drop trigger keep_roll_numbers on people; drop function keep_roll_numbers();

create or replace function keep_roll_numbers()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.roll_number is not null and new.roll_number is distinct from old.roll_number then
    raise exception 'A Roll No. never changes (Heart Logic). Roll % stays as it is.', old.roll_number;
  end if;
  if old.donor_no is not null and new.donor_no is distinct from old.donor_no then
    raise exception 'A donor''s Roll No. never changes (Heart Logic). D% stays as it is.', old.donor_no;
  end if;
  return new;
end
$$;

drop trigger if exists keep_roll_numbers on people;
create trigger keep_roll_numbers
  before update on people
  for each row execute function keep_roll_numbers();

-- CHECK 1 (one row; expect trigger_on = true).
select (select tgenabled = 'O' from pg_trigger where tgname = 'keep_roll_numbers') as trigger_on;

-- CHECK 2 (run it as a SEPARATE query). It MUST fail with "A Roll No. never changes (Heart Logic). Roll 1001 stays as it is."
-- If it does not fail, the rollback below still undoes it; tell the developer.
-- begin;
-- update people set roll_number = 99999 where roll_number = 1001;
-- rollback;
