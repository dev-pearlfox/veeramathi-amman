-- READ ONLY. Changes nothing.
-- Every person with the roll label that should print above the address:
--   members and others with a roll number show it, donors show D + number.
-- Download the result as CSV and save it in the
-- "Invitation and address final source" folder.
select coalesce(roll_number::text, 'D' || donor_no::text) as roll_label,
       roll_number,
       donor_no,
       member_group,
       family_group as "table",
       member_no as s_no,
       name,
       name_en,
       mobile,
       mobile2,
       postal_address::text as postal_address
from people
order by member_group = 'thalaikattu' desc,
         family_group, member_no, donor_no, roll_number, name;
