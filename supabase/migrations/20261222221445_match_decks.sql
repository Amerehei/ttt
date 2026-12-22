-- Power cards. A match keeps its shuffled deck; null means a classic match.
alter table public.matches add column deck text[];

-- Hands are secret, so browsers may read every column except the deck. This
-- also keeps it out of Realtime, which only sends columns a player can read.
revoke select on public.matches from authenticated;
grant select (
  id, host_id, host_name, guest_id, guest_name, moves, outcome, created_at, updated_at
) on public.matches to authenticated;
