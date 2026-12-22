<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Ultimate Tic-Tac-Toe

See `README.md` for setup and an overview. Keep notes for agents below the
blocks above, because `next dev` rewrites those.

## Before you finish

Run `npm test`, `npm run lint` and `npm run build`. Pushing to `main` deploys to
production.

## Game

- `lib/game/rules.ts` is the only implementation of the rules. The UI, the
  server and the tests all use it. The engine has its own fast make/unmake, which
  must agree with it.
- `GameState` is immutable. Its typed arrays are copied on every move.
- A move should re-render only the cell that changed. Keep the `onPlay` callback
  stable, and disable cells through the local board's `<fieldset>`, not through
  a prop on each cell.
- Animate only `transform`, `opacity` and `stroke-dashoffset`, and only inside
  the `prefers-reduced-motion: no-preference` block in `app/globals.css`.
- Use the color tokens from `app/globals.css` (`page`, `panel`, `line`, `fg`,
  `muted`, `x`, `o`). They handle light and dark mode.

## Power cards

- `lib/game/cards.ts` says what each card does; `rules.ts` says when it may be
  played. A new card also needs an entry in `CARD_INFO` and `ART`.
- Moves 0-80 are marks. Cards are `100 * (index in CARDS + 1) + target`, and are
  saved in matches, so never reorder `CARDS`.
- A card doesn't end the turn. `game.cards` is null in classic games.
- Online hands are secret. Browsers must never get the `deck` column: send
  matches with `toState(playerId)`, which hides other cards as `null`.
- The computer may use only its own hand, never the opponent's or the deck.

## Database and online play

- `Match` in `lib/db/match.ts` is a TypeORM Active Record. Call `connect()`
  before using it.
- Give every `@Column` an explicit `type`. The build doesn't emit decorator
  metadata, so TypeORM can't infer it.
- Change the schema with a new file in `supabase/migrations`, never with
  TypeORM's `synchronize`. Don't edit migrations that have been applied.
- `DATABASE_URL` bypasses row security, so server actions must check the player
  themselves: start with `getPlayer()`, then load with `Match.findForPlayer()`.
- Browsers have read-only access, limited to their own matches by row security.
  Realtime depends on that select policy. Don't grant write access.
- Two requests can arrive together. Change a match with one conditional
  `UPDATE`, as `join()` and `play()` do, not by loading it and calling `save()`.
- `authenticated` can select named columns only. A new column that browsers need
  must be granted, and added to `COLUMNS` in `use-match.ts`.
- Opponents see player names. Never fall back to an email address.

## Next.js in this project

- Cache Components is on. Read cookies, params and the session inside a
  `<Suspense>` boundary.
- Pages you leave stay mounted but hidden, and keep their state. Undo lasting
  effects, such as an open `<dialog>`, in an effect's cleanup.
- New pages that need sign-in must be added to the `matcher` in `proxy.ts`, and
  must still call `getPlayer()`.

## Tests

- Tests use Node's test runner through `tsx`. `tests/helpers` provides a fake
  Supabase Auth API, Next's request functions and an in-memory Postgres with all
  migrations applied.
- Import those helpers before any app code.
