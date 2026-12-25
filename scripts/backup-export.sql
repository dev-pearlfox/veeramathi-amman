-- backup-export.sql  (READ ONLY: changes nothing)
-- Used by .github/workflows/backup.yml. Returns ONE cell of JSON holding every row of the 9 tables, plus the row counts
-- (so a cut-off copy is caught). The result is encrypted before it leaves the runner: it is private data.
select jsonb_build_object(
  'exported_at', now(),
  'counts', jsonb_build_object(
    'change_log', (select count(*) from public.change_log),
    'expense_entries', (select count(*) from public.expense_entries),
    'functions', (select count(*) from public.functions),
    'fund_collections', (select count(*) from public.fund_collections),
    'income_entries', (select count(*) from public.income_entries),
    'ledger_entries', (select count(*) from public.ledger_entries),
    'materials', (select count(*) from public.materials),
    'people', (select count(*) from public.people),
    'receipt_counter', (select count(*) from public.receipt_counter)),
  'change_log', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.change_log t), '[]'),
  'expense_entries', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.expense_entries t), '[]'),
  'functions', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.functions t), '[]'),
  'fund_collections', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.fund_collections t), '[]'),
  'income_entries', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.income_entries t), '[]'),
  'ledger_entries', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.ledger_entries t), '[]'),
  'materials', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.materials t), '[]'),
  'people', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.people t), '[]'),
  'receipt_counter', coalesce((select jsonb_agg(to_jsonb(t)) from public.receipt_counter t), '[]')
) as data;
