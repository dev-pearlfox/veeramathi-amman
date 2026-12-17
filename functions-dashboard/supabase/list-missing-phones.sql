-- READ-ONLY: this changes nothing. It only lists.
-- Everyone with NO mobile number: thalaikattu members and donors.
-- Run: Supabase -> SQL Editor -> New query -> paste -> Run.
-- Then use "Download CSV" under the result.
--
-- type        Thalaikattu or Donor
-- roll_no     1001, 1002 ... for thalaikattu; D1, D2 ... for donors
-- home_city   the city typed in the home-icon popup (Home Address).
--             If that is empty: the town, then the Postal Address city,
--             then the old "place" (ஊர்). Blank = no address typed at all.
-- other_no    the second number, if there is one (so you know a
--             person has a number even though the first is empty)
--
-- People marked Avoid are left out. To include them, delete the
-- line "avoid = false and".

select
  case member_group
    when 'thalaikattu' then 'Thalaikattu'
    else 'Donor'
  end as type,
  coalesce(roll_number::text, 'D' || donor_no::text) as roll_no,
  name,
  name_en,
  coalesce(
    nullif(btrim(address->>'city'), ''),
    nullif(btrim(address->>'town'), ''),
    nullif(btrim(postal_address->>'city'), ''),
    nullif(btrim(place), '')
  ) as home_city,
  mobile2 as other_no
from people
where avoid = false
  and coalesce(btrim(mobile), '') = ''
order by member_group desc, roll_number, donor_no;
