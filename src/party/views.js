import { html, nothing } from "@inglorious/web"

import {
  BET_WINDOW_SECONDS,
  LANGUAGES,
  MIN_PLAYERS,
  START_LIVES,
  TURN_SECONDS,
} from "../../shared/constants.js"
import * as net from "./net.js"

const TOAST_MS = 3000

// What the spectators see while someone else holds the potato. A new word every
// few seconds, the same on every screen (it's picked from the turn and the clock).
const BUSY_WORDS = [
  "coding",
  "hacking away",
  "debugging",
  "tinkering",
  "noodling",
  "cooking",
  "juggling semicolons",
  "wrangling bugs",
  "pondering",
  "scheming",
  "brewing",
  "untangling",
  "conjuring",
  "fiddling",
  "puzzling",
  "crunching",
  "hatching a plan",
  "typing furiously",
  "sweating",
  "mashing keys",
  "computing",
  "thinking hard",
  "spelunking",
  "whittling",
  "summoning loops",
  "herding variables",
  "polishing",
  "vibing",
  "baking",
  "doodling",
  "deciphering",
  "plotting",
  "riffing",
]
const BUSY_WORD_MS = 4000

function busyWord(match, now) {
  const i = match.turnSeq * 7 + Math.floor(now / BUSY_WORD_MS)
  return BUSY_WORDS[i % BUSY_WORDS.length]
}

const CHEAT_SHEETS = {
  python: [
    ["Print", 'print("Hi")   print(x)'],
    ["Print joined", 'print("Hello, " + name + "!")'],
    ["If / else", "if x > 5:\n    ...\nelif x > 2:\n    ...\nelse:\n    ..."],
    ["Loop 1 to n", "for i in range(1, n + 1):\n    print(i)"],
    ["Loop down", "for i in range(n, 0, -1):"],
    ["While", "while n > 0:\n    n = n // 10"],
    ["Remainder", "x % 2 == 0   # even?"],
    ["Text", 'len(word)   word[::-1]   "*" * 3'],
  ],
  c: [
    ["Print a number", 'printf("%d\\n", x);'],
    ["Print text", 'printf("Hello, %s!\\n", name);'],
    [
      "If / else",
      "if (x > 5) {\n    ...\n} else if (x > 2) {\n    ...\n} else {\n    ...\n}",
    ],
    ["Loop 1 to n", "for (int i = 1; i <= n; i++) {\n    ...\n}"],
    ["While", "while (n > 0) {\n    n = n / 10;\n}"],
    ["Remainder", "x % 2 == 0   // even?"],
    ["Text", "strlen(word)   word[i]   putchar('*');"],
  ],
  cpp: [
    ["Print", "cout << x << endl;"],
    ["Print joined", 'cout << "Hello, " << name << "!" << endl;'],
    [
      "If / else",
      "if (x > 5) {\n    ...\n} else if (x > 2) {\n    ...\n} else {\n    ...\n}",
    ],
    ["Loop 1 to n", "for (int i = 1; i <= n; i++) {\n    ...\n}"],
    ["While", "while (n > 0) {\n    n = n / 10;\n}"],
    ["Remainder", "x % 2 == 0   // even?"],
    ["Text", "word.size()   word[i]   string(3, '*')"],
  ],
}

export function renderApp(app, api) {
  const match = api.getEntity("match")
  return html`
    ${
      app.connected
        ? nothing
        : html`<div class="banner">Connecting to server…</div>`
    }
    ${
      app.roomCode && match.phase
        ? renderRoom(app, match, api)
        : renderHome(app, api)
    }
  `
}

function renderHome(app, api) {
  const set = (field) => (e) =>
    api.notify("#app:setField", { field, value: e.target.value })
  const name = app.name.trim()
  return html`
    <main class="home">
      <a class="back-link" href="/">← edge_case (solo daily game)</a>
      <h1 class="logo">Hot<span>Potato</span>.code</h1>
      <p class="tagline">
        A party game for people learning to code. Take turns solving tiny
        Python, C or C++ puzzles while your friends watch. Run out of time, and
        your code gets passed to the next player!
      </p>
      <label>
        Your name
        <input
          maxlength="16"
          .value=${app.name}
          @input=${set("name")}
          placeholder="Ada"
        />
      </label>
      <button
        class="primary"
        ?disabled=${!name}
        @click=${() => net.createRoom(name)}
      >
        Create a room
      </button>
      <div class="or">or join a friend's room</div>
      <form
        class="join"
        @submit=${(e) => {
          e.preventDefault()
          if (name && app.joinCode) net.joinRoom(app.joinCode, name)
        }}
      >
        <input
          class="code-input"
          maxlength="4"
          .value=${app.joinCode}
          @input=${set("joinCode")}
          placeholder="CODE"
        />
        <button ?disabled=${!name || app.joinCode.length !== 4}>Join</button>
      </form>
      ${app.error ? html`<p class="error">${app.error}</p>` : nothing}
    </main>
  `
}

function renderRoom(app, match, api) {
  if (match.phase === "lobby") return renderLobby(app, match)
  if (match.phase === "gameOver") return renderGameOver(app, match)
  return renderGame(app, match, api)
}

function renderLobby(app, match) {
  const isHost = match.hostId === app.playerId
  const enough = match.players.length >= MIN_PLAYERS
  const link = `${location.origin}/party.html?room=${match.code}`
  return html`
    <main class="lobby">
      <p class="muted">Room code</p>
      <div class="room-code">${match.code}</div>
      <button class="link" @click=${() => navigator.clipboard?.writeText(link)}>
        Copy invite link
      </button>

      <div class="language-picker">
        <p class="muted">
          ${isHost ? "Pick a language for this room" : "Language"}
        </p>
        <div class="language-options">
          ${Object.entries(LANGUAGES).map(
            ([id, { label }]) =>
              html`<button
                class=${match.language === id ? "selected" : ""}
                ?disabled=${!isHost && match.language !== id}
                @click=${() =>
                  isHost && net.event("setLanguage", { language: id })}
              >
                ${label}
              </button>`,
          )}
        </div>
      </div>

      <ul class="lobby-players">
        ${match.players.map(
          (p) =>
            html`<li class=${p.id === app.playerId ? "me" : ""}>
              ${p.id === match.hostId ? "👑 " : ""}${p.name}
            </li>`,
        )}
      </ul>
      ${
        isHost
          ? html`<button
              class="primary"
              ?disabled=${!enough}
              @click=${() => net.event("startGame")}
            >
              ${
                enough
                  ? `Start game in ${LANGUAGES[match.language].label}`
                  : `Waiting for ${MIN_PLAYERS - match.players.length} more player(s)`
              }
            </button>`
          : html`<p class="muted">Waiting for the host to start…</p>`
      }
      ${renderRules()}
    </main>
  `
}

function renderRules() {
  return html`<details class="rules" open>
    <summary>How to play</summary>
    <ol>
      <li>
        Everyone gets the same small puzzle. One player at a time has
        ${TURN_SECONDS} seconds to solve it while the others watch.
      </li>
      <li>
        The code that reads the input is already written. You just fill in the
        part marked <b>TODO</b>.
      </li>
      <li>
        <b>Try it</b> runs your code on the examples. <b>Submit</b> checks it
        against all the tests.
      </li>
      <li>
        Out of time? You lose a ♥ and your code goes to the next player. They
        can fix it or start over. A 💡 hint shows up after the first pass.
      </li>
      <li>
        Watching? Bet whether they'll make it in the first ${BET_WINDOW_SECONDS}
        seconds.
      </li>
      <li>Last player with hearts left wins!</li>
    </ol>
  </details>`
}

function renderGame(app, match, api) {
  const { problem } = match
  const active = match.players.find((p) => p.id === match.activeId)
  const isMe = match.activeId === app.playerId
  const msLeft = Math.max(0, match.turnEndsAt - app.now)
  const secondsLeft = Math.ceil(msLeft / 1000)
  const urgent = secondsLeft <= 10 && match.phase === "playing"

  return html`
    <main class="game ${isMe ? "my-turn" : ""} ${urgent ? "urgent" : ""}">
      <header class="topbar">
        <div class="round">
          Round ${match.round} ·
          <span class="chip">${LANGUAGES[match.language].label}</span>
        </div>
        <div class="turn-label">
          ${
            isMe
              ? html`<b>YOUR TURN!</b>`
              : html`<b>${active?.name}</b> is
                  <span class="busy-word">${busyWord(match, app.now)}</span>…`
          }
        </div>
        <div class="timer">
          ${match.phase === "playing" ? `${secondsLeft}s` : "—"}
        </div>
      </header>
      <div class="timebar">
        <div style="width: ${(msLeft / (TURN_SECONDS * 1000)) * 100}%"></div>
      </div>

      ${renderPlayers(app, match)}

      <section class="board">
        <aside class="problem">
          <h2>${problem.title}</h2>
          <p class="prompt">${problem.prompt}</p>
          ${problem.examples.map((example, i) =>
            renderExample(example, i, match.lastRun),
          )}
          ${
            problem.hint
              ? html`<div class="hint">💡 <b>Hint:</b> ${problem.hint}</div>`
              : html`<p class="muted small">
                  💡 A hint appears if the code gets passed on.
                </p>`
          }
          ${renderCheatSheet(app, match, api)}
          <ul class="feed">
            ${match.feed.map((f) => html`<li>${f.text}</li>`)}
          </ul>
        </aside>

        <div class="editor-col">
          <code-editor
            .language=${match.language}
            .value=${isMe ? app.draft : match.source}
            .readonly=${!isMe || match.phase !== "playing"}
            .resetKey=${`${match.turnSeq}:${app.draftVersion}`}
            @code-change=${(e) => api.notify("#app:edit", e.detail)}
          ></code-editor>
          ${renderConsole(match, isMe)}
          ${
            isMe && match.phase === "playing"
              ? renderControls(match, api)
              : renderSpectator(app, match)
          }
        </div>
      </section>

      ${renderToast(app, match)}
      ${match.phase === "roundOver" ? renderRoundOver(app, match) : nothing}
    </main>
  `
}

function renderPlayers(app, match) {
  return html`<ul class="players">
    ${match.players.map((p) => {
      const classes = [
        p.id === match.activeId ? "active" : "",
        p.lives === 0 ? "out" : "",
        p.id === app.playerId ? "me" : "",
        p.connected ? "" : "offline",
      ].join(" ")
      const bet = match.bets[p.id]
      return html`<li class=${classes}>
        <div class="pname">
          ${p.name}${p.id === app.playerId ? " (you)" : ""}
        </div>
        <div class="hearts">
          ${
            p.spectator
              ? "👀"
              : Array.from({ length: START_LIVES }, (_, i) =>
                  i < p.lives ? "♥" : "♡",
                )
          }
        </div>
        <div class="score">${p.score} pts</div>
        ${
          bet === undefined
            ? nothing
            : html`<div class="bet-chip">${bet ? "✅" : "❌"}</div>`
        }
      </li>`
    })}
  </ul>`
}

function renderExample(example, i, lastRun) {
  const result = lastRun?.compileError ? null : lastRun?.results?.[i]
  const status = !result ? "" : result.ok ? "pass" : "fail"
  return html`<div class="example ${status}">
    <div class="example-title">
      Example ${i + 1}
      ${result ? html`<span>${result.ok ? "✅ correct" : "❌ not yet"}</span>` : nothing}
    </div>
    <div class="io">
      <div>
        <div class="io-label">Input</div>
        <pre>${example.input}</pre>
      </div>
      <div>
        <div class="io-label">Expected output</div>
        <pre>${example.expected}</pre>
      </div>
      ${
        result && !result.ok
          ? html`<div class="io-yours">
              <div class="io-label">Your output</div>
              <pre>${result.output || "(nothing printed)"}</pre>
            </div>`
          : nothing
      }
    </div>
  </div>`
}

function renderCheatSheet(app, match, api) {
  const label = LANGUAGES[match.language].label
  return html`<div class="cheatsheet">
    <button class="link" @click=${() => api.notify("#app:toggleCheatSheet")}>
      ${app.cheatSheetOpen ? "▾" : "▸"} ${label} cheat sheet
    </button>
    ${
      app.cheatSheetOpen
        ? html`<dl>
            ${CHEAT_SHEETS[match.language].map(
              ([term, code]) =>
                html`<dt>${term}</dt>
                  <dd><pre>${code}</pre></dd>`,
            )}
          </dl>`
        : nothing
    }
  </div>`
}

// Shared by everyone: what the server said about the last run or submit.
function renderConsole(match, isMe) {
  const run = match.lastRun
  const submit = match.lastSubmit
  const recent = [run, submit].filter(Boolean).sort((a, b) => b.at - a.at)[0]

  let body
  if (match.running) {
    body = html`<span class="working"
      >⏳
      ${match.running === "run" ? "Running the examples" : "Checking all tests"}…</span
    >`
  } else if (!recent) {
    body = html`<span class="muted"
      >${
        isMe
          ? "Write your code, then press Try it to see what it prints."
          : "Output will show up here."
      }</span
    >`
  } else if (recent === submit) {
    body = html`<span class="fail"
        >Submitted: ${submit.passed}/${submit.total} tests passed. Keep
        going!</span
      >
      ${submit.error ? html`<pre class="error-text">${submit.error}</pre>` : nothing}`
  } else if (run.compileError) {
    body = html`<span class="fail">Your code didn't compile:</span>
      <pre class="error-text">${run.compileError}</pre>`
  } else {
    const error = run.results.find((r) => r.error)?.error
    body = html`<span class=${run.passed === run.total ? "pass" : "fail"}>
        Examples: ${run.passed}/${run.total} correct
        ${run.passed === run.total ? "Now press Submit! 🚀" : ""}
      </span>
      ${error ? html`<pre class="error-text">${error}</pre>` : nothing}`
  }
  return html`<div class="console">${body}</div>`
}

function renderControls(match, api) {
  const busy = Boolean(match.running)
  return html`<div class="controls">
    <button
      ?disabled=${busy}
      @click=${() => api.notify("#app:requestRun", "run")}
    >
      ▶ Try it
    </button>
    <button
      class="primary"
      ?disabled=${busy}
      @click=${() => api.notify("#app:requestRun", "submit")}
    >
      🚀 Submit
    </button>
    <button
      class="danger"
      ?disabled=${busy}
      @click=${() => api.notify("#app:wipe", match.problem.starterCode)}
      title="Throw away the code you were passed and start from the beginning"
    >
      ↺ Start over
    </button>
  </div>`
}

function renderSpectator(app, match) {
  const me = match.players.find((p) => p.id === app.playerId)
  const betOpen =
    match.phase === "playing" &&
    app.now <= match.turnStartedAt + BET_WINDOW_SECONDS * 1000
  const myBet = match.bets[app.playerId]
  const betSecondsLeft = Math.ceil(
    (match.turnStartedAt + BET_WINDOW_SECONDS * 1000 - app.now) / 1000,
  )

  return html`<div class="controls spectator">
    <span class="muted">
      ${
        me?.lives === 0 && !me?.spectator
          ? "You're out, but you can still bet. "
          : "Watch and learn: you might get this code next!"
      }
    </span>
    ${
      myBet !== undefined
        ? html`<span class="bet-placed"
            >You bet: ${myBet ? "they'll make it" : "they won't"}</span
          >`
        : betOpen
          ? html`<span class="bets">
              <span class="muted">Bet (${betSecondsLeft}s):</span>
              <button
                @click=${() => net.event("placeBet", { willSolve: true })}
              >
                ✅ They'll make it
              </button>
              <button
                @click=${() => net.event("placeBet", { willSolve: false })}
              >
                ❌ They won't
              </button>
            </span>`
          : nothing
    }
  </div>`
}

function renderToast(app, match) {
  const event = match.lastEvent
  if (event?.kind !== "timeout" || app.now - event.at > TOAST_MS) return nothing
  const name = (id) => match.players.find((p) => p.id === id)?.name
  return html`<div class="toast">
    ⏰ Time's up for
    ${name(event.playerId)}${event.eliminated ? " (eliminated!)" : ""}. The code
    goes to <b>${name(event.nextId)}</b>.
  </div>`
}

function renderRoundOver(app, match) {
  const event = match.lastEvent
  const name = (id) => match.players.find((p) => p.id === id)?.name
  const nextIn = Math.max(0, Math.ceil((match.breakEndsAt - app.now) / 1000))
  return html`<div class="overlay">
    <div class="card pop">
      <h2>🎉 ${name(event.playerId)} solved it!</h2>
      <p class="big">+${event.points}</p>
      <p class="muted">${event.secondsLeft}s left on the clock</p>
      ${
        event.assists.length
          ? html`<p>
              Teamwork bonus:
              ${event.assists
                .map((a) => `${name(a.playerId)} +${a.points}`)
                .join(", ")}
            </p>`
          : nothing
      }
      ${
        event.betsWon.length
          ? html`<p>Good bets: ${event.betsWon.map(name).join(", ")} (+25)</p>`
          : nothing
      }
      <p class="muted">Next puzzle in ${nextIn}…</p>
    </div>
  </div>`
}

function renderGameOver(app, match) {
  const ranked = [...match.players].sort((a, b) => b.score - a.score)
  const winner = match.players.find((p) => p.id === match.winnerId)
  return html`<main class="lobby">
    <h1 class="logo">🏆 ${winner?.name ?? "Nobody"} wins!</h1>
    <ol class="leaderboard">
      ${ranked.map(
        (p) =>
          html`<li class=${p.id === app.playerId ? "me" : ""}>
            <span>${p.name}${p.id === match.winnerId ? " 🏆" : ""}</span>
            <span class="muted">${p.solves} solved</span>
            <b>${p.score}</b>
          </li>`,
      )}
    </ol>
    ${
      match.hostId === app.playerId
        ? html`<button class="primary" @click=${() => net.event("backToLobby")}>
            Play again
          </button>`
        : html`<p class="muted">Waiting for the host…</p>`
    }
  </main>`
}
