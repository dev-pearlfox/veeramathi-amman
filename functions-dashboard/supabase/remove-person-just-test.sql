-- Removes ONE member: roll no. 1087, English name
-- "just test", mobile 8681991000 (table 1, S.No 1).
-- Safe: it stops with a message if it does not find exactly
-- that one person, or if that person has any money (in a
-- function or in a payment line). Then nothing is deleted.
-- After the delete the S.No of that one table is made
-- continuous again (1, 2, 3 ...), so there is no hole.
-- Backups first, so it can be undone.
begin;

create table backup_person_just_test as
  select * from people
  where roll_number::text = '1087'
    and lower(name_en) = 'just test'
    and mobile = '8681991000';
alter table backup_person_just_test enable row level security;

create table backup_person_just_test_ledger as
  select * from ledger_entries
  where person_id in (select id from backup_person_just_test);
alter table backup_person_just_test_ledger
  enable row level security;

create table backup_just_test_table_sno as
  select id, member_no from people
  where member_group = 'thalaikattu'
    and family_group is not distinct from
      (select family_group from backup_person_just_test);
alter table backup_just_test_table_sno enable row level security;

do $$
begin
  if (select count(*) from backup_person_just_test) <> 1 then
    raise exception 'Expected exactly 1 person, found %',
      (select count(*) from backup_person_just_test);
  end if;
  if exists (select 1 from backup_person_just_test_ledger
             where santha_checked or donation <> 0
                or total <> 0) then
    raise exception 'This person has money in a function. Not deleted.';
  end if;
  if exists (select 1 from income_entries
             where roll_no::text = '1087') then
    raise exception 'A payment line uses roll no. 1087. Not deleted.';
  end if;
end $$;

delete from people
  where id in (select id from backup_person_just_test);

-- Step 1: park the S.No of that table below zero (S.No must
-- stay unique), step 2: number them 1, 2, 3 ... in order.
update people set member_no = -member_no
  where id in (select id from backup_just_test_table_sno)
    and member_no is not null;

with new_numbers as (
  select id, row_number() over (
           order by -member_no, created_at, id) as n
  from people
  where id in (select id from backup_just_test_table_sno)
    and member_no is not null
)
update people p set member_no = nn.n
  from new_numbers nn where p.id = nn.id;

commit;
-- Check: 0 rows with roll no. 1087, and that table's S.No
-- starts at 1 and ends at the number of people in it.
select (select count(*) from people
          where roll_number::text = '1087') as roll_1087_left,
       count(*) as people_in_table,
       min(member_no) as first_sno,
       max(member_no) as last_sno
  from people
  where id in (select id from backup_just_test_table_sno);
