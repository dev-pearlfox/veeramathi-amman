-- Log History (Dashboard > Admin > Log History).
-- Run once in the Supabase SQL Editor (safe to run again).
-- Every add, change and delete on these tables is written to change_log by the
-- database itself, whichever page made it (Members, Accounts or Dashboard):
--   people, ledger_entries, income_entries, expense_entries, materials,
--   functions, fund_collections
-- and the receipt counter, but only when it is set back or replaced (a normal receipt moving it up by one is not logged).
-- The log keeps 90 days (was 10; 27 Dec 2026). Older rows are removed each time a new one is written.
-- Nobody can edit or erase the log from the pages: they may only read it.
-- Logging can never stop a save: if writing the log fails, the save still goes through.
-- Nothing in your existing tables is changed. Undo: migrate-log-history-undo.sql
begin;

create table if not exists change_log (
  id             bigint generated always as identity primary key,
  at             timestamptz not null default now(),
  table_name     text not null,
  action         text not null check (action in ('added', 'changed', 'deleted')),
  row_id         uuid,
  label          text not null default '',   -- who or what it is about: member name, entry name, function
  detail         text not null default '',   -- income tab key (or fund name) for an income line
  function_label text not null default '',   -- the function it belongs to, e.g. "Aadi Thiruvizha 2027"
  who            text not null default '',   -- the login that made it
  changes        jsonb not null default '{}' -- changed: {column: [old, new]}; added / deleted: {column: value}
);
create index if not exists change_log_at_idx on change_log (at desc);

alter table change_log enable row level security;
drop policy if exists "authenticated read change_log" on change_log;
create policy "authenticated read change_log" on change_log
  for select to authenticated using (true);
-- No insert / update / delete policy on purpose: only the trigger below writes.
revoke insert, update, delete, truncate on change_log from anon, authenticated;
grant select on change_log to authenticated;

create or replace function log_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  act     text;
  old_j   jsonb;
  new_j   jsonb;
  row_j   jsonb;
  diff    jsonb := '{}';
  k       text;
  fid     uuid;
  rid     uuid;
  lbl     text := '';
  det     text := '';
  fl      text := '';
  noise   text[] := array['id', 'created_at', 'updated_at'];
begin
  begin
    if tg_op = 'INSERT' then
      act := 'added';   row_j := to_jsonb(new);
    elsif tg_op = 'DELETE' then
      act := 'deleted'; row_j := to_jsonb(old);
    else
      act := 'changed'; old_j := to_jsonb(old); new_j := to_jsonb(new); row_j := new_j;
      for k in select jsonb_object_keys(new_j) loop
        if k <> all (noise) and (old_j -> k) is distinct from (new_j -> k) then
          diff := diff || jsonb_build_object(k, jsonb_build_array(old_j -> k, new_j -> k));
        end if;
      end loop;
      -- Saved again with the same values (an autosave that changed nothing): not a change, not logged.
      if diff = '{}'::jsonb then
        return null;
      end if;
    end if;

    -- Most tables have a uuid id; the receipt counter's id is the number 1, which is not a row id worth keeping.
    rid := case when row_j ->> 'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (row_j ->> 'id')::uuid end;

    -- Added / deleted: keep the filled-in columns, so a deleted row can be re-entered by hand.
    if act <> 'changed' then
      select coalesce(jsonb_object_agg(e.key, e.value), '{}')
        into diff
        from jsonb_each(row_j) e
       where e.key <> all (noise)
         and e.value <> 'null'::jsonb
         and e.value <> '""'::jsonb;
    end if;

    -- What it is about.
    if tg_table_name = 'people' then
      lbl := coalesce(nullif(row_j ->> 'name', ''), row_j ->> 'name_en', '');
    elsif tg_table_name = 'ledger_entries' then
      select coalesce(nullif(p.name, ''), p.name_en, '') into lbl
        from people p where p.id = (row_j ->> 'person_id')::uuid;
    elsif tg_table_name in ('income_entries', 'expense_entries') then
      lbl := coalesce(nullif(row_j ->> 'name', ''), row_j ->> 'name_en', '');
      if tg_table_name = 'income_entries' then
        det := coalesce(row_j ->> 'kind', '');
        if det like 'fund:%' then
          select coalesce(f.title, det) into det
            from fund_collections f where f.id::text = substr(det, 6);
        end if;
      end if;
    elsif tg_table_name = 'functions' then
      lbl := coalesce(row_j ->> 'name', '') || ' ' || coalesce(row_j ->> 'year', '');
    elsif tg_table_name = 'fund_collections' then
      lbl := coalesce(row_j ->> 'title', '');
    elsif tg_table_name = 'materials' then
      lbl := coalesce(row_j ->> 'item_name', '');
    elsif tg_table_name = 'receipt_counter' then
      lbl := 'Next receipt number';
    end if;

    -- Which function it belongs to.
    if tg_table_name = 'functions' then
      fl := btrim(lbl);
    elsif row_j ? 'function_id' then
      fid := (row_j ->> 'function_id')::uuid;
      select f.name || ' ' || f.year into fl from functions f where f.id = fid;
    end if;

    insert into change_log (table_name, action, row_id, label, detail, function_label, who, changes)
    values (
      tg_table_name, act, rid, btrim(coalesce(lbl, '')), coalesce(det, ''), coalesce(fl, ''),
      coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', ''),
      diff
    );

    delete from change_log where at < now() - interval '90 days';
  exception when others then
    null;   -- logging must never block a save
  end;
  return null;   -- an AFTER trigger: the return value is ignored
end
$$;

do $$
declare
  t text;
begin
  foreach t in array array['people', 'ledger_entries', 'income_entries', 'expense_entries',
                           'materials', 'functions', 'fund_collections']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists log_history on %I', t);
      execute format(
        'create trigger log_history after insert or update or delete on %I
           for each row execute function log_change()', t);
    end if;
  end loop;
end
$$;

-- The receipt counter: a change that does NOT move it up (set back, restarted, replaced) is logged; moving up by one is every receipt, so it is not.
-- (Only when the table exists: this file may be run before migrate-receipt-counter.sql.)
do $$
begin
  if to_regclass('public.receipt_counter') is not null then
    drop trigger if exists log_history_reset on receipt_counter;
    create trigger log_history_reset after update on receipt_counter
      for each row when (new.next_no <= old.next_no) execute function log_change();
    drop trigger if exists log_history on receipt_counter;
    create trigger log_history after insert or delete on receipt_counter
      for each row execute function log_change();
  end if;
end
$$;

commit;
