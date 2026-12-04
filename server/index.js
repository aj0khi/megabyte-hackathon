// Server-authoritative multiplayer. Modeled on @inglorious/server (a store per game,
// client events dispatched into it, a fixed tick), but with what this game needs that
// the package lacks: rooms, server-stamped player identity, and full state broadcasts.
import { randomUUID } from "node:crypto"
import { createReadStream, existsSync, statSync } from "node:fs"
import http from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { createStore } from "@inglorious/store"
import { WebSocket, WebSocketServer } from "ws"

import { SERVER_PORT } from "../shared/constants.js"
import { createMatch, getProblem, Match } from "../shared/match.js"
import { runProgram } from "./runner.js"

const TICK_MS = 100
const ROOM_IDLE_MS = 10 * 60 * 1000
const CLIENT_EVENTS = new Set([
  "startGame",
  "setLanguage",
  "codeChange",
  "placeBet",
  "backToLobby",
])

/** @type {Map<string, {store: any, sockets: Set<WebSocket>, lastSent: string, emptySince: number | null}>} */
const rooms = new Map()

const server = http.createServer(serveStatic)
const wss = new WebSocketServer({ server, path: "/ws" })

wss.on("connection", (ws) => {
  /** @type {{ roomCode: string, playerId: string } | null} */
  let session = null

  ws.on("message", (raw) => {
    let message
    try {
      message = JSON.parse(raw.toString())
    } catch {
      return
    }

    if (message.t === "create" || message.t === "join") {
      if (session) leave(session)
      const roomCode =
        message.t === "create"
          ? createRoom()
          : String(message.code).toUpperCase()
      const room = rooms.get(roomCode)
      if (!room) return send(ws, { t: "error", message: "Room not found" })

      const playerId = message.playerId || randomUUID()
      session = { roomCode, playerId }
      room.sockets.add(ws)
      room.emptySince = null
      ws.session = session
      send(ws, { t: "joined", code: roomCode, playerId })
      room.store.notify("playerJoin", {
        playerId,
        name: message.name,
        now: Date.now(),
      })
      broadcast(roomCode, true)
      return
    }

    if (message.t === "event" && session && message.type === "runCode") {
      runCode(session, message.payload ?? {})
      return
    }

    if (message.t === "event" && session && CLIENT_EVENTS.has(message.type)) {
      const room = rooms.get(session.roomCode)
      room?.store.notify(message.type, {
        ...message.payload,
        playerId: session.playerId,
        now: Date.now(),
      })
    }
  })

  ws.on("close", () => session && leave(session, ws))
})

// Run = the visible examples; Submit = every test. The code runs here, in a sandbox
// (see runner.js), so results can't be faked and everyone sees them.
async function runCode({ roomCode, playerId }, { kind, source }) {
  const room = rooms.get(roomCode)
  if (!room || (kind !== "run" && kind !== "submit")) return

  const notify = (type, payload) =>
    room.store.notify(type, { ...payload, playerId, now: Date.now() })

  if (typeof source === "string") notify("codeChange", { source })
  notify("runStarted", { kind })

  const match = room.store.getState().match
  if (match.running !== kind || match.activeId !== playerId) return

  const problem = getProblem(match.problemId)
  const tests =
    kind === "run"
      ? problem.visibleTests
      : [...problem.visibleTests, ...problem.hiddenTests]

  let outcome
  try {
    outcome = await runProgram(match.language, match.source, tests)
  } catch (error) {
    console.error(error)
    outcome = {
      compileError: "The server couldn't run your code. Try again.",
      results: tests.map(() => ({ ok: false, output: "", error: null })),
    }
  }

  const results = outcome.results.map((result, i) => ({
    ...result,
    input: tests[i].input,
    expected: tests[i].expected,
  }))
  notify("runFinished", {
    kind,
    turnSeq: match.turnSeq,
    compileError: outcome.compileError,
    results,
  })
}

function leave({ roomCode, playerId }, ws) {
  const room = rooms.get(roomCode)
  if (!room) return
  if (ws) room.sockets.delete(ws)
  const stillConnected = [...room.sockets].some(
    (s) => s.session?.playerId === playerId,
  )
  if (!stillConnected)
    room.store.notify("playerLeave", { playerId, now: Date.now() })
  if (!room.sockets.size) room.emptySince = Date.now()
}

function createRoom() {
  let code
  do {
    code = Array.from(
      { length: 4 },
      () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)],
    ).join("")
  } while (rooms.has(code))

  const store = createStore({
    types: { Match },
    entities: { match: createMatch(code) },
  })
  rooms.set(code, {
    store,
    sockets: new Set(),
    lastSent: "",
    emptySince: Date.now(),
  })
  store.subscribe(() => broadcast(code))
  return code
}

function broadcast(roomCode, force = false) {
  const room = rooms.get(roomCode)
  if (!room) return
  const match = room.store.getState().match
  const json = JSON.stringify(match)
  if (!force && json === room.lastSent) return
  room.lastSent = json
  const message = `{"t":"state","now":${Date.now()},"match":${json}}`
  for (const ws of room.sockets) {
    if (ws.readyState === WebSocket.OPEN) ws.send(message)
  }
}

function send(ws, message) {
  ws.send(JSON.stringify(message))
}

setInterval(() => {
  const now = Date.now()
  for (const [code, room] of rooms) {
    if (room.emptySince && now - room.emptySince > ROOM_IDLE_MS) {
      rooms.delete(code)
      continue
    }
    room.store.notify("tick", { now })
  }
}, TICK_MS)

// In production, serve the built client from the same process and port.
const DIST = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../dist",
)
const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname)
  let file = path.join(DIST, urlPath)
  if (
    !file.startsWith(DIST) ||
    !existsSync(file) ||
    statSync(file).isDirectory()
  ) {
    file = path.join(DIST, "index.html")
  }
  if (!existsSync(file)) {
    res.writeHead(404).end("Run `pnpm build` first, or use `pnpm dev`.")
    return
  }
  res.writeHead(200, {
    "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream",
  })
  createReadStream(file).pipe(res)
}

const port = Number(process.env.PORT) || SERVER_PORT
server.listen(port, () =>
  console.log(`Hot Potato server on http://localhost:${port}`),
)
