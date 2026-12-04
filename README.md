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

## Party mode: HotPotato.code

`party.html` (linked from the edge_case home screen) is a multiplayer game. `pnpm dev` now starts the game server too (`pnpm dev:web` runs Vite alone). Party mode needs that Node server for WebSockets and code execution, so it does not run on a static host like Vercel: deploy with `pnpm build && pnpm start` on a Node host.

A multiplayer hot-potato coding party game for **beginners**, made for the Megabyte Hackathon ("create a gamified experience").

The host picks **Python, C or C++** for the room. Each round is one tiny puzzle ("read a number, print its square"). The active player has 90 seconds while everyone watches their code live. If the clock runs out, they lose a ♥ and their unfinished code goes to the next player. The last player with lives wins.

It trains two things beginners rarely practice: coding while being watched, and reading and finishing someone else's code.

### Run it

```sh
pnpm install
pnpm dev        # game server on :3001 + Vite on :5173 (proxied /ws)
# then open http://localhost:5173/party.html
```

Open http://localhost:5173/party.html in two browser windows, or join from phones and laptops on the same Wi-Fi with the `Network:` URL that Vite prints. The machine running the server needs `python3` and a C/C++ compiler (`cc`/`c++`; on a Mac, the Xcode Command Line Tools).

| Command      | What it does                                                            |
| ------------ | ----------------------------------------------------------------------- |
| `pnpm dev`   | Server + client with reload                                             |
| `pnpm test`  | Game rules + every problem solved in every language through the sandbox |
| `pnpm build` | Builds the client into `dist/`                                          |
| `pnpm start` | One process serves `dist/` and the WebSocket on `$PORT`                 |

### Beginner mode

- Every problem reads input and prints output, so it works the same way in all three languages.
- The starter code already reads the input. Players fill in the `TODO`.
- **Try it** runs the examples and shows _your output_ next to the _expected output_. **Submit** runs every test.
- Compiler errors and Python tracebacks show up in a console that everyone sees.
- A per-language cheat sheet (print, if/else, loops, remainder, strings).
- 90-second turns; the hint unlocks after the first pass; Tab indents (4 spaces).

### Running untrusted code

Player code runs **on the server**, so results can't be faked. On macOS, every compile and run is wrapped in `sandbox-exec`: no network, no writes outside a throwaway temp folder, no reads under `/Users`, no forking, a 2-second time limit and an output cap (see `server/runner.js`). On Linux there is no sandbox. Host it only for people you trust, or run it in a container.

### How it's built (Inglorious Forge)

```
shared/match.js           the game: a Match entity type for @inglorious/store (pure handlers)
shared/problems.js        15 beginner stdin/stdout problems with Python/C/C++ starters
server/runner.js          sandboxed compile + run against the tests
shared/constants.js       timings and scoring
server/index.js           Node + ws: one store per room, 10 Hz tick, broadcasts match state
src/party/main.js         client store + @inglorious/web mount
src/party/types/app.js    local UI state (App) + mirror of the server's match (Match)
src/party/views.js        lit-html screens: home, lobby, game, round result, game over
src/party/code-editor.js  <code-editor>: CodeMirror 6 as a custom element
test/solutions.js         reference solutions (45) used by the tests
```

- **Server-authoritative.** Clients send events such as `codeChange`, `runCode` and `placeBet`. The server stamps `playerId` (from the socket) and `now` into the payload and calls `store.notify`. Then it broadcasts the `match` entity whenever it changes.
- **Turn deadline.** `turnEndsAt` is a server timestamp. Clients draw the countdown from it, corrected for clock offset. The server's `tick` event passes the turn when it expires.
- **Why not `@inglorious/server`?** It relays raw events between clients and has no rooms, player identity or state broadcasts. Our server keeps its pattern (a store per game, a fixed tick) and adds those three.

### Rules implemented

- Lobby with room codes and invite links; the host picks the language and starts the game (`MIN_PLAYERS` is 2 for easier testing)
- 90 s turns, Try it (examples) / Submit (all tests) / Start over (reset to starter)
- Solve: 100 + 2 per second left. Timeout: −1 ♥, and the code passes on as-is
- Hint unlocks after the first pass
- Assist points: up to 50 for previous holders, by the share of their lines that survive into the final solution
- Spectator bets in the first 10 s of each turn: +25 if right
- Disconnect/reconnect (same tab): the turn passes without losing a life
- Last player with lives wins; leaderboard; play again

### TODO

- Sudden-death race finale
- Sound effects, more animations (`@inglorious/motion`), score chart (`@inglorious/charts`)
- More problems
