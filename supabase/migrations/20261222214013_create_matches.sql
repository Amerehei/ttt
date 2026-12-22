-- Online two-player matches.
--
-- A match is its list of moves; everything else about the board follows from
-- them. Players write moves straight from the browser, so the rules are
-- enforced here: a player can only append one legal move, on their own turn.

create schema if not exists private;
grant usage on schema private to authenticated;

-- The name shown to the opponent. Never falls back to the email address.
create function private.player_name() returns text
language sql stable set search_path = '' as $$
  select left(coalesce(
    nullif(auth.jwt() -> 'user_metadata' ->> 'full_name', ''),
    nullif(auth.jwt() -> 'user_metadata' ->> 'name', ''),
    nullif(auth.jwt() -> 'user_metadata' ->> 'user_name', ''),
    'Player'
  ), 60)
$$;

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  -- The host plays X and moves first; the guest plays O.
  host_id uuid not null default auth.uid() references auth.users on delete cascade,
  guest_id uuid references auth.users on delete cascade,
  host_name text not null default private.player_name(),
  guest_name text,
  -- Cells in the order played, each board * 9 + cell (0-80).
  moves smallint[] not null default '{}',
  -- 0 in progress, 1 X won, -1 O won, 2 draw. Set by the trigger below.
  outcome smallint not null default 0 check (outcome in (-1, 0, 1, 2)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (guest_id <> host_id)
);

create index matches_host_id_idx on public.matches (host_id);
create index matches_guest_id_idx on public.matches (guest_id);

-- Players choose nothing but the moves; defaults and functions set the rest.
alter table public.matches enable row level security;
revoke all on public.matches from anon, authenticated;
grant select, insert (id), update (moves) on public.matches to authenticated;

create policy "Players can see their matches" on public.matches
  for select to authenticated
  using ((select auth.uid()) in (host_id, guest_id));

create policy "Players can host matches" on public.matches
  for insert to authenticated
  with check ((select auth.uid()) = host_id);

create policy "Players can move in their matches" on public.matches
  for update to authenticated
  using ((select auth.uid()) in (host_id, guest_id))
  with check ((select auth.uid()) in (host_id, guest_id));

-- Result of a 3x3 grid: 1 or -1 for a line, 2 for full without one, else 0.
create function private.grid_outcome(grid smallint[]) returns smallint
language plpgsql immutable set search_path = '' as $$
declare
  line int[];
begin
  foreach line slice 1 in array array[
    [1,2,3], [4,5,6], [7,8,9], [1,4,7], [2,5,8], [3,6,9], [1,5,9], [3,5,7]
  ] loop
    if grid[line[1]] in (1, -1)
      and grid[line[1]] = grid[line[2]]
      and grid[line[1]] = grid[line[3]]
    then
      return grid[line[1]];
    end if;
  end loop;
  return case when 0 = any (grid) then 0 else 2 end;
end
$$;

create function private.check_move() returns trigger
language plpgsql set search_path = '' as $$
declare
  played int := cardinality(old.moves);
  cells smallint[] := array_fill(0::smallint, array[81]);
  boards smallint[] := array_fill(0::smallint, array[9]);
  forced int; -- The board that must be played, or null for any.
  move int;
  board int;
  cell int;
begin
  if old.guest_id is null then
    raise exception 'The match has not started';
  end if;
  if old.outcome <> 0 then
    raise exception 'The match is over';
  end if;
  if auth.uid() is distinct from
    (case when played % 2 = 0 then old.host_id else old.guest_id end)
  then
    raise exception 'It is not your turn';
  end if;
  if new.moves is distinct from old.moves || new.moves[played + 1] then
    raise exception 'Only one move can be added';
  end if;

  for i in 1 .. played + 1 loop
    move := new.moves[i];
    board := move / 9;
    cell := move % 9;
    if move is null
      or move not between 0 and 80
      or cells[move + 1] <> 0
      or boards[board + 1] <> 0
      or board <> forced
    then
      raise exception 'Illegal move';
    end if;
    cells[move + 1] := case when i % 2 = 1 then 1 else -1 end;
    boards[board + 1] := private.grid_outcome(cells[board * 9 + 1 : board * 9 + 9]);
    forced := case when boards[cell + 1] = 0 then cell end;
  end loop;

  new.outcome := private.grid_outcome(boards);
  new.updated_at := now();
  return new;
end
$$;

create trigger check_move before update of moves on public.matches
  for each row execute function private.check_move();

-- Row security hides a match from everyone but its players, so joining needs
-- a function that can see it. Knowing the id (the shared link) is the invite.
-- Returns the match if the caller is now, or already was, one of its players.
create function public.join_match(match_id uuid) returns setof public.matches
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  update public.matches
  set guest_id = auth.uid(), guest_name = private.player_name(), updated_at = now()
  where id = match_id and guest_id is null and host_id <> auth.uid();

  return query
    select * from public.matches
    where id = match_id and auth.uid() in (host_id, guest_id);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function public.join_match from public, anon;
grant execute on function public.join_match to authenticated;

-- Send changes to both players. Realtime applies the select policy above.
alter publication supabase_realtime add table public.matches;
