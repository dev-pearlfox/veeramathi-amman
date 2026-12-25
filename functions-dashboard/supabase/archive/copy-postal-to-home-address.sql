-- Copies the Postal Address into the Home Address, for everyone whose
-- Home Address is empty and whose Postal Address is filled.
-- Safe rules:
--   * a Home Address that is already filled is NEVER changed
--   * the Postal Address is never changed
-- Old values are copied to backup_people_home_address first.
-- Undo: copy-postal-to-home-address-undo.sql
begin;

create table backup_people_home_address as
  select id, roll_number, donor_no, member_group, name_en, address, postal_address
  from people
  where (address is null or address = '{}'::jsonb)
    and postal_address is not null and postal_address <> '{}'::jsonb;
-- Personal data: lock it (RLS on, no policy = only you can read it).
alter table backup_people_home_address enable row level security;

update people p
  set address = p.postal_address
  where p.id in (select id from backup_people_home_address);

commit;

-- Report 1: how many people got a Home Address.
select count(*) as home_address_filled from backup_people_home_address;

-- Report 2: roll 1037 (S. MURALIDHARAN) now.
select roll_number, name_en, address, postal_address
from people where roll_number = 1037;
