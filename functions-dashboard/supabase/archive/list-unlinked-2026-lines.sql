-- READ ONLY. Changes nothing.
-- Every 2026 donation line that still has no roll number,
-- exactly as typed on the site: name, place, phone, amount.
select receipt_no as receipt,
       amount,
       name as name_and_place,
       phone
from income_entries
where function_id in (select id from functions where year = 2026)
  and kind = 'donation'
  and roll_no = ''
order by nullif(regexp_replace(receipt_no, '\D', '', 'g'), '')::int nulls last,
         receipt_no;
