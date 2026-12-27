-- NOTICEBOARD: the one read-only door the public noticeboard (noticeboard/index.html) uses.
-- Run in the Supabase SQL Editor (safe to run again: it replaces the functions and keeps the tries table). It changes NO member or money data.
-- It adds two functions and ONE small table (noticeboard_wrong_tries) that only counts wrong mobile numbers, see "Wrong-try limit".
--
-- Why a function and not a table policy: every table stays closed to the public key. This function is the ONLY thing an
-- anonymous visitor can call, and it answers only when the typed mobile number belongs to a person. It never returns a
-- phone number. It returns what the Accounts Overview already shows: names, roll numbers, and what each person paid.
--
-- Which functions: every function of the newest year, plus every function of the year before it.
-- Wrong-try limit (owner, 27 Dec): a number that is not on the list is written to noticeboard_wrong_tries (when, and from which internet
-- address). 5 wrong tries from one address in 15 minutes, or 60 wrong tries from anyone in 1 hour, and the function answers
-- {ok:false, locked:true} to EVERY number (even a right one) until the count falls again, so nobody can run through numbers to find a
-- real one. A locked answer also says how long is left ('wait_seconds', 28 Dec, for the timer on the login card): the moment the oldest try that
-- still counts becomes 15 minutes (or 1 hour) old, the count falls below the limit. A locked answer is not written down, so hammering the door never makes the lock longer. Tries older than a day are deleted.
-- The table has no policy, so the public key cannot read or change it; only this function (security definer) can.
-- Undo: noticeboard/noticeboard-undo.sql (drops the two functions and the tries table; nothing else was touched).

begin;

create table if not exists noticeboard_wrong_tries (
  id       bigint generated always as identity primary key,
  tried_at timestamptz not null default now(),
  who      text not null
);
create index if not exists noticeboard_wrong_tries_when on noticeboard_wrong_tries (tried_at);
alter table noticeboard_wrong_tries enable row level security;
revoke all on table noticeboard_wrong_tries from anon, authenticated;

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
language plpgsql volatile security definer set search_path = public
as $$
declare
  k text := noticeboard_phone_key(p_phone);
  mine uuid[];
  fids uuid[];
  wait_s numeric;
  hdrs json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  -- the visitor's internet address. cf-connecting-ip is set by Cloudflare in front of Supabase and a caller cannot fake it (checked
  -- live 27 Dec: a faked one is refused). Fallback: the LAST x-forwarded-for entry (the gateway appends the real address at the end;
  -- the FIRST entry is whatever the caller wrote, so it is never used). 'unknown' when both are missing.
  visitor text := coalesce(
    nullif(btrim(hdrs ->> 'cf-connecting-ip'), ''),
    nullif(btrim((string_to_array(coalesce(hdrs ->> 'x-forwarded-for', ''), ','))[cardinality(string_to_array(coalesce(hdrs ->> 'x-forwarded-for', ''), ','))]), ''),
    'unknown');
begin
  delete from noticeboard_wrong_tries where tried_at < now() - interval '1 day';
  if (select count(*) from noticeboard_wrong_tries where who = visitor and tried_at > now() - interval '15 minutes') >= 5
     or (select count(*) from noticeboard_wrong_tries where tried_at > now() - interval '1 hour') >= 60 then
    select greatest(
      coalesce((select extract(epoch from tried_at + interval '15 minutes' - now()) from noticeboard_wrong_tries
                 where who = visitor and tried_at > now() - interval '15 minutes' order by tried_at desc offset 4 limit 1), 0),
      coalesce((select extract(epoch from tried_at + interval '1 hour' - now()) from noticeboard_wrong_tries
                 where tried_at > now() - interval '1 hour' order by tried_at desc offset 59 limit 1), 0)) into wait_s;
    return jsonb_build_object('ok', false, 'locked', true, 'wait_seconds', greatest(ceil(wait_s), 1));
  end if;

  if k is not null and length(k) >= 7 then
    select array_agg(id) into mine from people
     where noticeboard_phone_key(mobile) = k or noticeboard_phone_key(mobile2) = k;
  end if;
  if mine is null then
    insert into noticeboard_wrong_tries (who) values (visitor);
    return jsonb_build_object('ok', false);
  end if;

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
