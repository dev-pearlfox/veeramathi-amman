-- NOTICEBOARD: the one read-only door the public noticeboard (noticeboard/index.html) uses.
-- Run once in the Supabase SQL Editor. It changes NO data and NO table: it only adds two functions.
--
-- Why a function and not a table policy: every table stays closed to the public key. This function is the ONLY thing an
-- anonymous visitor can call, and it answers only when the typed mobile number belongs to a person. It never returns a
-- phone number. It returns what the Accounts Overview already shows: names, roll numbers, and what each person paid.
--
-- Which functions: every function of the newest year, plus every function of the year before it.
-- Undo: noticeboard/noticeboard-undo.sql (drops the two functions; nothing else was touched).

begin;

-- "90000 00000", "+91 90000 00000", "090000 00000" and "9000000000" are all the same number: digits only, and an Indian
-- number loses its 91 / 0 in front. Other countries keep their code (a number saved as +971... must be typed with it).
create or replace function noticeboard_phone_key(p text)
returns text language sql immutable as $$
  select case
    when d ~ '^91[0-9]{10}$' then right(d, 10)
    when d ~ '^0[0-9]{10}$'  then right(d, 10)
    else nullif(d, '')
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x
$$;

create or replace function noticeboard_board(p_phone text)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  k text := noticeboard_phone_key(p_phone);
  mine uuid[];
  fids uuid[];
begin
  if k is null or length(k) < 7 then return jsonb_build_object('ok', false); end if;

  select array_agg(id) into mine from people
   where noticeboard_phone_key(mobile) = k or noticeboard_phone_key(mobile2) = k;
  if mine is null then return jsonb_build_object('ok', false); end if;

  select array_agg(id) into fids from functions
   where year >= (select max(year) from functions) - 1;

  return jsonb_build_object(
    'ok', true,
    'mine', to_jsonb(mine),
    'functions', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'year', year,
        'santha_amount', santha_amount, 'hidden_income_kinds', hidden_income_kinds) order by year desc, name)
      from functions where id = any(fids)), '[]'::jsonb),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'name_en', name_en,
        'roll_number', roll_number, 'donor_no', donor_no, 'member_group', member_group, 'family_group', family_group,
        'member_no', member_no, 'created_at', created_at, 'avoid', avoid)) from people), '[]'::jsonb),
    'ledger', coalesce((select jsonb_agg(jsonb_build_object('function_id', function_id, 'person_id', person_id,
        'santha', santha, 'santha_checked', santha_checked, 'absent', absent))
      from ledger_entries where function_id = any(fids)), '[]'::jsonb),
    'income', coalesce((select jsonb_agg(jsonb_build_object('function_id', function_id, 'kind', kind, 'roll_no', roll_no, 'amount', amount))
      from (select function_id, kind, roll_no, sum(amount) as amount from income_entries
             where function_id = any(fids) and btrim(roll_no) <> '' group by function_id, kind, roll_no) s), '[]'::jsonb),
    'funds', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'function_id', function_id, 'title', title))
      from fund_collections where function_id = any(fids)), '[]'::jsonb)
  );
end $$;

revoke all on function noticeboard_phone_key(text) from public;
revoke all on function noticeboard_board(text) from public;
grant execute on function noticeboard_board(text) to anon, authenticated;

commit;
