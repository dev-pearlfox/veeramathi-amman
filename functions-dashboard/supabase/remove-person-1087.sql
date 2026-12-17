-- Removes ONE member: roll no. 1087, English name Suresh, mobile 8695125333.
-- Safe: it stops with a message if it does not find exactly that one person,
-- or if that person has any money in a function (then nothing is deleted).
-- Backup first (people row + ledger rows), so it can be undone.
begin;

create table backup_person_1087 as
  select * from people
  where roll_number::text = '1087'
    and name_en = 'Suresh'
    and mobile = '8695125333';
alter table backup_person_1087 enable row level security;

create table backup_person_1087_ledger as
  select * from ledger_entries
  where person_id in (select id from backup_person_1087);
alter table backup_person_1087_ledger enable row level security;

do $$
begin
  if (select count(*) from backup_person_1087) <> 1 then
    raise exception 'Expected exactly 1 person, found %',
      (select count(*) from backup_person_1087);
  end if;
  if exists (select 1 from backup_person_1087_ledger
             where santha_checked or donation <> 0 or total <> 0) then
    raise exception 'This person has money in a function. Not deleted.';
  end if;
end $$;

delete from people where id in (select id from backup_person_1087);

commit;
-- Check: this should now show 0 rows.
select count(*) from people where roll_number::text = '1087';
