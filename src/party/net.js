// A thin WebSocket client. Server messages become store events; UI code calls
// `create`, `join` and `event` to talk to the server.
const RECONNECT_MS = 1000
const MAX_RECONNECT_MS = 10_000
// After this many failed tries without ever connecting, tell the player why.
// A sleeping free-tier server takes up to a minute to wake, so be patient first.
const ATTEMPTS_BEFORE_GIVING_UP = 8

let ws = null
let failedAttempts = 0
let store = null
let lastJoin = null

export function connect(appStore) {
  store = appStore
  wakeServer()
  open()
}

// A plain HTTP request wakes a sleeping Render instance sooner than socket retries do.
function wakeServer() {
  const configured = import.meta.env?.VITE_PARTY_WS_URL
  if (!configured) return
  const httpUrl = configured.replace(/^ws/, "http").replace(/\/ws$/, "/")
  fetch(httpUrl, { mode: "no-cors" }).catch(() => {})
}

// A static host (like the Hostinger deploy) has no game server, so the WebSocket can
// point elsewhere: VITE_PARTY_WS_URL, e.g. wss://<app>.onrender.com/ws.
function serverUrl() {
  const configured = import.meta.env?.VITE_PARTY_WS_URL
  if (configured) return configured
  const protocol = location.protocol === "https:" ? "wss" : "ws"
  return `${protocol}://${location.host}/ws`
}

function open() {
  ws = new WebSocket(serverUrl())

  ws.onopen = () => {
    failedAttempts = 0
    store.notify("connectionChange", { connected: true })
    if (lastJoin) ws.send(JSON.stringify(lastJoin))
  }

  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.t === "state") {
      store.notify("serverState", { match: message.match, now: message.now })
    } else if (message.t === "joined") {
      sessionStorage.setItem(`hp:${message.code}`, message.playerId)
      lastJoin = {
        t: "join",
        code: message.code,
        name: lastJoin?.name,
        playerId: message.playerId,
      }
      history.replaceState(null, "", `?room=${message.code}`)
      store.notify("joined", { code: message.code, playerId: message.playerId })
    } else if (message.t === "error") {
      lastJoin = null
      store.notify("serverError", { message: message.message })
    }
  }

  ws.onclose = () => {
    failedAttempts++
    store.notify("connectionChange", {
      connected: false,
      unreachable: failedAttempts >= ATTEMPTS_BEFORE_GIVING_UP,
    })
    // Back off so a missing server isn't hammered forever.
    setTimeout(open, Math.min(RECONNECT_MS * failedAttempts, MAX_RECONNECT_MS))
  }
}

function send(message) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message))
}

export function createRoom(name) {
  lastJoin = { t: "create", name }
  send(lastJoin)
}

export function joinRoom(code, name) {
  const upper = code.trim().toUpperCase()
  const playerId = sessionStorage.getItem(`hp:${upper}`) ?? undefined
  lastJoin = { t: "join", code: upper, name, playerId }
  send(lastJoin)
}

export function event(type, payload = {}) {
  send({ t: "event", type, payload })
}

/** Sends at most once per `ms`, always delivering the latest value. */
export function throttled(fn, ms) {
  let timer = null
  let latest
  return (value) => {
    latest = value
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      fn(latest)
    }, ms)
  }
}
