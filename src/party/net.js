// A thin WebSocket client. Server messages become store events; UI code calls
// `create`, `join` and `event` to talk to the server.
const RECONNECT_MS = 1000

let ws = null
let store = null
let lastJoin = null

export function connect(appStore) {
  store = appStore
  open()
}

function open() {
  const protocol = location.protocol === "https:" ? "wss" : "ws"
  ws = new WebSocket(`${protocol}://${location.host}/ws`)

  ws.onopen = () => {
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
    store.notify("connectionChange", { connected: false })
    setTimeout(open, RECONNECT_MS)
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
