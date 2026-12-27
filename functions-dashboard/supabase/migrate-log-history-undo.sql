-- Undo of migrate-log-history.sql: removes the log triggers, the function and the log itself.
-- Your members, accounts and functions are not touched.
-- NOTE: the history already written in change_log is lost (it is only a 90-day record).
begin;

do $$
declare
  t text;
begin
  foreach t in array array['people', 'ledger_entries', 'income_entries', 'expense_entries',
                           'materials', 'functions', 'fund_collections']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists log_history on %I', t);
    end if;
  end loop;
end
$$;

drop trigger if exists log_history_reset on receipt_counter;
drop trigger if exists log_history on receipt_counter;
drop function if exists log_change();
drop table if exists change_log;

commit;
