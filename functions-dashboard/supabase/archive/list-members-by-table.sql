-- READ ONLY. Changes nothing.
-- Every தலைக்கட்டு member, table by table, in S.No order,
-- to compare name by name with the invitation.
select family_group as "table",
       member_no as s_no,
       roll_number,
       name
from people
where member_group = 'thalaikattu'
order by family_group, member_no;
