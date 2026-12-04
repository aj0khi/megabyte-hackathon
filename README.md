# edge_case

A daily game for programmers: five prompts, twenty seconds each, and the rarer your answer, the more points you score. Name a programming language and everyone says Python; say Zig and you dig down to the silicon.

Built with [Inglorious Forge](https://inglorious.dev) (`@inglorious/store` + `@inglorious/web`) and [Supabase](https://supabase.com) for shared answer counts.

## Getting started

```sh
pnpm install
pnpm dev
```

| Command        | What it does                         |
| -------------- | ------------------------------------ |
| `pnpm dev`     | Runs the app, reloading on save      |
| `pnpm test`    | Runs the tests in `test/`            |
| `pnpm build`   | Builds into `dist/`, ready to deploy |
| `pnpm preview` | Serves the build                     |

## Supabase

Run `supabase/answers.sql`, then `supabase/players.sql`, in the Supabase SQL editor. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_API_KEY` (the **publishable** key, never the secret one) in `.env.local` for local development, and in the host's environment variables for production. Without them the game runs offline and scores from built-in popularity estimates.

## How it works

- `src/edge/`: prompts and their valid answers, matching, rarity scoring, the daily prompt set and the depth layers.
- `src/online/`: answer counts and players today from Supabase, and submitting answers.
- `src/app/quiz/`: the screens, as one Inglorious Web type.
