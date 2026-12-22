# Ultimate Tic-Tac-Toe

Nine tic-tac-toe boards, one winner. The cell you play in decides which board
your opponent must play in next.

**Play it:** https://ttt-beta-three.vercel.app

- **vs Computer**, with four difficulty levels
- **Two players** on one device, or online by sharing a link
- Sign-in with Google or GitHub, light and dark themes

Built with Next.js, TypeScript and Tailwind CSS. Supabase provides sign-in,
Postgres and Realtime, and TypeORM handles the database.

## Run it locally

You need Node.js 22.13 or later, and a Supabase project.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000.

| Variable | Where to find it in Supabase |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings > API Keys |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings > API Keys |
| `DATABASE_URL` (secret) | Connect > Transaction pooler, with your database password |

### Set up a new Supabase project

1. Run the files in `supabase/migrations` in order, for example in the SQL
   editor.
2. Under Authentication > Providers, turn on Google and GitHub with your own
   OAuth credentials. Both use `https://<project>.supabase.co/auth/v1/callback`
   as the callback URL.
3. Under Authentication > URL Configuration, set the Site URL to your live site
   and add these Redirect URLs:
   - `https://<your-site>/auth/callback`
   - `http://localhost:3000/auth/callback`

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs all tests; needs no network, accounts or database |
| `npm run lint` | Runs ESLint |
| `npm run build` | Type-checks and builds for production |

## How it works

| Path | Contents |
| --- | --- |
| `lib/game` | Rules, computer player and the state of a local game |
| `lib/db` | Database connection and the `Match` model |
| `lib/online` | Match data and invite links, shared by server and browser |
| `components/game` | Board and local game |
| `components/online` | Online matches |
| `app/play` | Online match page and its server actions |
| `proxy.ts` | Session refresh and login redirects |

**Computer player.** A negamax search with alpha-beta pruning runs in a Web
Worker, so the page stays smooth. If the worker fails, a short search runs on
the main thread instead.

**Online matches.** A match is stored as its list of moves. A player's move goes
to a server action, which checks it against the rules and saves it. Supabase
Realtime then sends the new row to both players. Browsers can read only their
own matches and can't write to the database.

## Deployment

Vercel deploys every push to `main` to production. Set the three variables above
in the Vercel project first.
