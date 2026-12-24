-- Undo of noticeboard-setup.sql: removes the noticeboard door. No data or table was changed by the setup, so nothing else to restore.
begin;
drop function if exists noticeboard_board(text);
drop function if exists noticeboard_phone_key(text);
commit;
