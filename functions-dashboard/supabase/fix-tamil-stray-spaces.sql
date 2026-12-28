-- Fixes expense line names that have a stray space in front of a Tamil pulli or vowel sign (they came from reading a PDF):
--   "ஐயர ் சம்பளம ் + போனஸ ் உட்பட"  ->  "ஐயர் சம்பளம் + போனஸ் உட்பட".
-- A space before a pulli or vowel sign (U+0BBE to U+0BCD, U+0BD7) is never right in Tamil, so removing it is safe. Only expense_entries.name changes;
-- the history list (change_log) keeps what was written then. Run the three steps one at a time in the Supabase SQL editor.
-- If step 2 says "This function is locked", unlock that function on the Dashboard, run step 2, then lock it again.

-- STEP 1, LOOK ONLY (changes nothing): which lines, and what they will become.
select id, function_id, name as before,
       regexp_replace(name, '[ \u00a0]+([\u0BBE-\u0BCD\u0BD7])', '\1', 'g') as after
from public.expense_entries
where name ~ '[ \u00a0][\u0BBE-\u0BCD\u0BD7]'
order by function_id, name;

-- STEP 2, FIX: keeps a copy of the old text in tamil_fix_backup, then corrects the names.
create table if not exists public.tamil_fix_backup as
  select id, name from public.expense_entries where name ~ '[ \u00a0][\u0BBE-\u0BCD\u0BD7]';
update public.expense_entries
   set name = regexp_replace(name, '[ \u00a0]+([\u0BBE-\u0BCD\u0BD7])', '\1', 'g')
 where name ~ '[ \u00a0][\u0BBE-\u0BCD\u0BD7]';

-- UNDO (only if needed): puts the old text back.
-- update public.expense_entries e set name = b.name from public.tamil_fix_backup b where e.id = b.id;
-- When all is well, remove the copy:  drop table public.tamil_fix_backup;
