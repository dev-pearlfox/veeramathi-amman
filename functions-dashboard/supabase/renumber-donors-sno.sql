-- Makes the S.No of the donors (Others list) continuous:
-- 1, 2, 3 ... with no holes, in the order they are now.
-- Only S.No (member_no) changes. Roll No. (D-numbers),
-- names, payments and everything else stay as they are.
-- Members (தலைக்கட்டு tables) are NOT touched.
-- Backup first, so it can be undone.
begin;

create table if not exists backup_donor_sno (
  id uuid primary key,
  member_no int
);
alter table backup_donor_sno enable row level security;

insert into backup_donor_sno (id, member_no)
  select id, member_no from people
  where member_group = 'others'
on conflict (id) do nothing;

-- Step 1: park the numbers below zero, so that the new
-- numbers never meet an old one (S.No must stay unique).
update people set member_no = -member_no
  where member_group = 'others' and member_no is not null;

-- Step 2: number them 1, 2, 3 ... in the same order.
with new_numbers as (
  select id,
         row_number() over (
           order by -member_no, created_at, id) as n
  from people
  where member_group = 'others' and member_no is not null
)
update people p set member_no = nn.n
  from new_numbers nn where p.id = nn.id;

commit;
-- Result: how many donors, the first and last S.No
-- (last must equal the count), and how many moved.
select count(*) as donors,
       min(p.member_no) as first_sno,
       max(p.member_no) as last_sno,
       count(*) filter (where p.member_no <> b.member_no)
         as numbers_changed
  from people p
  join backup_donor_sno b on b.id = p.id
  where p.member_group = 'others';
