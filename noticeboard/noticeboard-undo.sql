-- Undo of noticeboard-setup.sql: removes the noticeboard door and its wrong-tries counter. No member or money data was changed by the setup, so nothing else to restore.
begin;
drop function if exists noticeboard_board(text);
drop function if exists noticeboard_phone_key(text);
drop table if exists noticeboard_wrong_tries;
commit;
