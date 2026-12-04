// Local, per-browser state. The authoritative game lives in the `match` entity,
// mirrored from the server.
import { CODE_SYNC_MS } from "../../../shared/constants.js"
import * as net from "../net.js"

const sendCode = net.throttled(
  (source) => net.event("codeChange", { source }),
  CODE_SYNC_MS,
)

export const App = {
  connectionChange(app, { connected, unreachable = false }) {
    app.connected = connected
    app.unreachable = !connected && unreachable
  },

  setField(app, { field, value }) {
    app[field] = value
    if (field === "name") localStorage.setItem("hp:name", value)
  },

  joined(app, { code, playerId }) {
    app.roomCode = code
    app.playerId = playerId
    app.error = null
  },

  serverError(app, { message }) {
    app.error = message
  },

  serverState(app, { match, now }) {
    app.clockOffset = now - Date.now()
    app.now = now
    // A fresh turn for me: start editing from whatever code was passed to me.
    if (match.activeId === app.playerId && match.turnSeq !== app.draftTurn) {
      app.draftTurn = match.turnSeq
      app.draft = match.source
      app.draftVersion++
    }
    if (match.activeId !== app.playerId) app.draftTurn = null
  },

  clock(app) {
    app.now = Date.now() + app.clockOffset
  },

  edit(app, source) {
    app.draft = source
    sendCode(source)
  },

  wipe(app, starterCode) {
    app.draft = starterCode
    app.draftVersion++
    sendCode(starterCode)
  },

  // The server runs the code in a sandbox and shares the results via `match`.
  requestRun(app, kind) {
    net.event("runCode", { kind, source: app.draft })
  },

  toggleCheatSheet(app) {
    app.cheatSheetOpen = !app.cheatSheetOpen
  },
}

export function createApp() {
  const params = new URLSearchParams(location.search)
  return {
    type: "App",
    connected: false,
    unreachable: false,
    name: localStorage.getItem("hp:name") ?? "",
    joinCode: params.get("room") ?? "",
    roomCode: null,
    playerId: null,
    error: null,
    clockOffset: 0,
    now: Date.now(),
    draft: "",
    draftTurn: null,
    draftVersion: 0,
    cheatSheetOpen: false,
  }
}

export const Match = {
  serverState(match, payload) {
    Object.assign(match, payload.match)
  },
}
