// The authoritative game: one Match entity per room, run by @inglorious/store on the
// server. Every handler gets (entity, payload, api); the server stamps `playerId`
// (from the socket, so it can't be spoofed) and `now` into each payload, which keeps
// these handlers pure and easy to test.
import {
  BET_POINTS,
  BET_WINDOW_SECONDS,
  HINT_AFTER_PASSES,
  LANGUAGES,
  MASCOTS,
  MAX_ASSIST_POINTS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  POINTS_PER_SECOND_LEFT,
  ROUND_BREAK_SECONDS,
  SOLVE_POINTS,
  START_LIVES,
  TURN_SECONDS,
} from "./constants.js"
import problems, { getProblem } from "./problems.js"

export { getProblem }

const MAX_CODE_LENGTH = 20_000
const MAX_NAME_LENGTH = 16
const FEED_SIZE = 6

export function createMatch(code) {
  return {
    type: "Match",
    code,
    phase: "lobby", // lobby | playing | roundOver | gameOver
    language: "python", // python | c | cpp, chosen by the host
    problem: null, // what clients may see of the current problem
    running: null, // "run" | "submit" while the server is executing code
    hostId: null,
    players: [],
    round: 0,
    problemId: null,
    problemOrder: [],
    activeId: null,
    turnSeq: 0,
    turnStartedAt: 0,
    turnEndsAt: 0,
    source: "",
    holders: [],
    passes: 0,
    circleSize: 0,
    hintShown: false,
    bets: {},
    lastRun: null,
    lastSubmit: null,
    lastEvent: null,
    breakEndsAt: 0,
    nextStarterId: null,
    winnerId: null,
    feed: [],
  }
}

export const Match = {
  playerJoin(match, { playerId, name, now }) {
    const cleanName = String(name || "Player")
      .trim()
      .slice(0, MAX_NAME_LENGTH)
    const existing = findPlayer(match, playerId)
    if (existing) {
      existing.connected = true
      say(match, `${existing.name} reconnected`, now)
      return
    }

    const inLobby = match.phase === "lobby"
    if (inLobby && match.players.length >= MAX_PLAYERS) return

    match.players.push({
      id: playerId,
      name: cleanName,
      mascot: freeMascot(match),
      lives: inLobby ? START_LIVES : 0,
      score: 0,
      solves: 0,
      connected: true,
      spectator: !inLobby,
    })
    match.hostId ??= playerId
    say(match, `${cleanName} joined${inLobby ? "" : " as a spectator"}`, now)
  },

  playerLeave(match, { playerId, now }) {
    const player = findPlayer(match, playerId)
    if (!player) return

    if (match.phase === "lobby") {
      match.players = match.players.filter((p) => p.id !== playerId)
    } else {
      player.connected = false
    }
    say(match, `${player.name} left`, now)

    if (match.hostId === playerId) {
      match.hostId = match.players.find((p) => p.connected)?.id ?? null
    }

    if (match.phase === "playing" && match.activeId === playerId) {
      endTurn(match, now, { loseLife: false })
    } else if (match.phase !== "lobby" && match.phase !== "gameOver") {
      checkForWinner(match, now)
    }
  },

  startGame(match, { playerId, now }) {
    if (match.phase !== "lobby" || playerId !== match.hostId) return
    if (match.players.length < MIN_PLAYERS) return

    match.problemOrder = shuffle(problems.map((p) => p.id))
    match.round = 0
    match.winnerId = null
    match.feed = []
    for (const player of match.players) {
      Object.assign(player, { lives: START_LIVES, score: 0, solves: 0 })
      player.spectator = false
    }
    startRound(match, match.players[0].id, now)
  },

  setLanguage(match, { playerId, language }) {
    if (match.phase !== "lobby" || playerId !== match.hostId) return
    if (language in LANGUAGES) match.language = language
  },

  codeChange(match, { playerId, source }) {
    if (!isActive(match, playerId) || typeof source !== "string") return
    match.source = source.slice(0, MAX_CODE_LENGTH)
  },

  // The server runs the code (server/runner.js) between these two events.
  runStarted(match, { playerId, kind }) {
    if (!isActive(match, playerId) || match.running) return
    match.running = kind
  },

  runFinished(match, { playerId, turnSeq, kind, results, compileError, now }) {
    match.running = null
    if (!isActive(match, playerId) || turnSeq !== match.turnSeq) return

    const passed = results.filter((r) => r.ok).length
    const total = results.length

    if (kind === "run") {
      match.lastRun = { passed, total, compileError, results, at: now }
    } else if (total > 0 && passed === total) {
      solve(match, playerId, now)
    } else {
      // Hidden tests stay hidden: only counts and error messages are shared.
      const error = compileError ?? results.find((r) => r.error)?.error ?? null
      match.lastSubmit = { passed, total, error, at: now }
      say(
        match,
        `${nameOf(match, playerId)} submitted: ${passed}/${total} tests passed`,
        now,
      )
    }
  },

  placeBet(match, { playerId, willSolve, now }) {
    if (match.phase !== "playing" || playerId === match.activeId) return
    if (!findPlayer(match, playerId) || playerId in match.bets) return
    if (now > match.turnStartedAt + BET_WINDOW_SECONDS * 1000) return
    match.bets[playerId] = Boolean(willSolve)
  },

  tick(match, { now }) {
    if (match.phase === "playing" && now >= match.turnEndsAt) {
      endTurn(match, now, { loseLife: true })
    } else if (match.phase === "roundOver" && now >= match.breakEndsAt) {
      if (!checkForWinner(match, now))
        startRound(match, match.nextStarterId, now)
    }
  },

  backToLobby(match, { playerId, now }) {
    if (match.phase !== "gameOver" || playerId !== match.hostId) return
    match.phase = "lobby"
    match.players = match.players.filter((p) => p.connected)
    for (const player of match.players) {
      Object.assign(player, { lives: START_LIVES, spectator: false })
    }
    match.activeId = null
    match.lastEvent = null
    say(match, "Back in the lobby", now)
  },
}

function startRound(match, starterId, now) {
  match.round++
  const order = match.problemOrder
  const problemId = order[(match.round - 1) % order.length]
  const problem = getProblem(problemId)
  match.problemId = problemId
  match.problem = {
    id: problem.id,
    title: problem.title,
    prompt: problem.prompt,
    examples: problem.visibleTests,
    totalTests: problem.visibleTests.length + problem.hiddenTests.length,
    starterCode: problem.starterCode[match.language],
    hint: null, // revealed after HINT_AFTER_PASSES passes
  }
  match.source = match.problem.starterCode
  match.running = null
  match.holders = []
  match.passes = 0
  match.circleSize = alivePlayers(match).length
  match.hintShown = false
  match.lastEvent = null
  match.phase = "playing"

  const starter = isAlive(findPlayer(match, starterId))
    ? starterId
    : nextAliveAfter(match, starterId)
  startTurn(match, starter, now)
  say(match, `Round ${match.round}: ${getProblem(problemId).title}`, now)
}

function startTurn(match, playerId, now) {
  match.activeId = playerId
  match.turnSeq++
  match.turnStartedAt = now
  match.turnEndsAt = now + TURN_SECONDS * 1000
  match.bets = {}
  match.lastRun = null
  match.lastSubmit = null
}

function solve(match, playerId, now) {
  const player = findPlayer(match, playerId)
  const secondsLeft = Math.max(0, Math.ceil((match.turnEndsAt - now) / 1000))
  const points = SOLVE_POINTS + POINTS_PER_SECOND_LEFT * secondsLeft
  player.score += points
  player.solves++

  const assists = scoreAssists(match, playerId)
  const betsWon = settleBets(match, true)

  match.lastEvent = {
    kind: "solved",
    playerId,
    points,
    secondsLeft,
    assists,
    betsWon,
    at: now,
  }
  say(match, `${player.name} solved it! +${points}`, now)

  match.phase = "roundOver"
  match.breakEndsAt = now + ROUND_BREAK_SECONDS * 1000
  match.nextStarterId = nextAliveAfter(match, playerId)
}

function endTurn(match, now, { loseLife }) {
  const player = findPlayer(match, match.activeId)
  const betsWon = loseLife ? settleBets(match, false) : []

  match.holders.push({ playerId: player.id, source: match.source })
  match.passes++

  if (loseLife) {
    player.lives = Math.max(0, player.lives - 1)
    say(
      match,
      player.lives
        ? `Time's up for ${player.name}: ${player.lives} ♥ left`
        : `${player.name} is out!`,
      now,
    )
  }

  if (checkForWinner(match, now)) return

  const nextId = nextAliveAfter(match, player.id)
  match.lastEvent = {
    kind: "timeout",
    playerId: player.id,
    nextId,
    eliminated: player.lives === 0,
    betsWon,
    at: now,
  }

  if (match.passes >= HINT_AFTER_PASSES && !match.hintShown) {
    match.hintShown = true
    match.problem.hint = getProblem(match.problemId).hint
    say(match, "Hint unlocked! 💡", now)
  }

  startTurn(match, nextId, now)
}

function checkForWinner(match, now) {
  const alive = alivePlayers(match)
  if (alive.length > 1) return false

  const winner =
    alive[0] ?? [...match.players].sort((a, b) => b.score - a.score)[0]
  match.phase = "gameOver"
  match.winnerId = winner?.id ?? null
  match.activeId = null
  if (winner) say(match, `${winner.name} wins!`, now)
  return true
}

// Previous holders earn points for the share of their own lines (lines that were
// not in the starter code) still present in the final solution.
function scoreAssists(match, solverId) {
  const starterLines = toLines(match.problem.starterCode)
  const finalLines = new Set(toLines(match.source))
  const best = new Map()

  for (const { playerId, source } of match.holders) {
    if (playerId === solverId) continue
    const own = toLines(source).filter((line) => !starterLines.includes(line))
    if (!own.length) continue
    const kept = own.filter((line) => finalLines.has(line)).length / own.length
    best.set(playerId, Math.max(best.get(playerId) ?? 0, kept))
  }

  const assists = []
  for (const [playerId, kept] of best) {
    const points = Math.round(MAX_ASSIST_POINTS * kept)
    if (!points) continue
    findPlayer(match, playerId).score += points
    assists.push({ playerId, points })
  }
  return assists
}

function settleBets(match, solved) {
  const winners = []
  for (const [playerId, willSolve] of Object.entries(match.bets)) {
    if (willSolve !== solved) continue
    const player = findPlayer(match, playerId)
    if (!player) continue
    player.score += BET_POINTS
    winners.push(playerId)
  }
  return winners
}

function toLines(source) {
  return source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !["{", "}", "return 0;"].includes(line))
}

function isActive(match, playerId) {
  return match.phase === "playing" && match.activeId === playerId
}

function isAlive(player) {
  return Boolean(
    player && player.lives > 0 && !player.spectator && player.connected,
  )
}

function alivePlayers(match) {
  return match.players.filter(isAlive)
}

function nextAliveAfter(match, playerId) {
  const { players } = match
  const start = players.findIndex((p) => p.id === playerId)
  for (let i = 1; i <= players.length; i++) {
    const candidate = players[(start + i) % players.length]
    if (isAlive(candidate)) return candidate.id
  }
  return null
}

function findPlayer(match, playerId) {
  return match.players.find((p) => p.id === playerId)
}

function nameOf(match, playerId) {
  return findPlayer(match, playerId)?.name ?? "Someone"
}

function say(match, text, now) {
  match.feed = [...match.feed, { text, at: now }].slice(-FEED_SIZE)
}

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Each player gets their own robot: the first one nobody in the room has yet.
function freeMascot(match) {
  const taken = new Set(match.players.map((p) => p.mascot))
  for (let i = 0; i < MASCOTS; i++) if (!taken.has(i)) return i
  return match.players.length % MASCOTS
}
