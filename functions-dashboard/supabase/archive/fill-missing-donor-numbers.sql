-- Gives a Roll No. (D-number) to every donor (Others list)
-- that has none, like the rows 136 and 137 with a blank Roll No.
-- Same way as the first numbering (backups/donor-numbers.sql):
-- in S.No order, continuing after the highest D-number.
-- Nothing else changes. S.No stays as it is (it is only the
-- row position). Donors that already have a number keep it.
-- Safe to run again: it only touches donors with no number.
-- Backup first, so it can be undone.
begin;

create table if not exists backup_donor_no_fill (
  id uuid primary key,
  donor_no int
);
alter table backup_donor_no_fill enable row level security;

insert into backup_donor_no_fill (id, donor_no)
  select id, donor_no from people
  where member_group = 'others' and donor_no is null
on conflict (id) do nothing;

with next_numbers as (
  select id,
         row_number() over (order by member_no, created_at, id)
           + coalesce((select max(donor_no) from people), 0) as n
  from people
  where member_group = 'others' and donor_no is null
)
update people p set donor_no = nn.n
  from next_numbers nn where p.id = nn.id;

commit;
-- Result: who got which number, then how many Members
-- (தலைக்கட்டு list) still have no Roll No. (should be 0).
select 'D' || p.donor_no as roll_no, p.member_no as s_no,
       coalesce(p.name, p.name_en) as name
  from people p
  where p.id in (select id from backup_donor_no_fill)
union all
select 'members without roll no', count(*), ''
  from people
  where member_group = 'thalaikattu' and roll_number is null
order by 1;
