-- The server now makes every change through TypeORM (lib/db) and checks moves
-- with lib/game/rules.ts, so browsers only need to read their own matches for
-- Realtime. This removes their write access and the SQL copy of the rules.

drop policy "Players can host matches" on public.matches;
drop policy "Players can move in their matches" on public.matches;
revoke insert (id), update (moves) on public.matches from authenticated;

drop trigger check_move on public.matches;
drop function public.join_match(uuid);
alter table public.matches
  alter column host_id drop default,
  alter column host_name drop default;

drop function private.check_move();
drop function private.grid_outcome(smallint[]);
drop function private.player_name();
drop schema private;
