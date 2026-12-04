// @vitest-environment node
import { createStore } from "@inglorious/store"
import { beforeEach, describe, expect, test } from "vitest"

import { TURN_SECONDS } from "../shared/constants.js"
import { createMatch, getProblem, Match } from "../shared/match.js"

const T0 = 1_000_000
const TURN_MS = TURN_SECONDS * 1000

let store
const match = () => store.getState().match
const send = (type, payload = {}) => store.notify(type, { now: T0, ...payload })
const ok = { ok: true, output: "", error: null }
const bad = { ok: false, output: "", error: null }
const finish = (playerId, kind, results, now = T0) =>
  send("runFinished", {
    playerId,
    kind,
    results,
    turnSeq: match().turnSeq,
    now,
  })

beforeEach(() => {
  store = createStore({
    types: { Match },
    entities: { match: createMatch("ABCD") },
  })
  send("playerJoin", { playerId: "a", name: "Ada" })
  send("playerJoin", { playerId: "b", name: "Bob" })
  send("playerJoin", { playerId: "c", name: "Cy" })
})

describe("lobby", () => {
  test("first player is host; only the host can start", () => {
    expect(match().hostId).toBe("a")
    send("startGame", { playerId: "b" })
    expect(match().phase).toBe("lobby")
    send("startGame", { playerId: "a" })
    expect(match().phase).toBe("playing")
    expect(match().activeId).toBe("a")
    expect(match().language).toBe("python")
    expect(match().source).toBe(
      getProblem(match().problemId).starterCode.python,
    )
    expect(match().problem.hint).toBeNull()
  })

  test("every player gets their own mascot, and a freed one is reused", () => {
    expect(match().players.map((p) => p.mascot)).toEqual([0, 1, 2])
    send("playerLeave", { playerId: "b" })
    send("playerJoin", { playerId: "d", name: "Dee" })
    expect(match().players.map((p) => p.mascot)).toEqual([0, 2, 1])
  })

  test("the host picks the language in the lobby", () => {
    send("setLanguage", { playerId: "b", language: "c" })
    expect(match().language).toBe("python")
    send("setLanguage", { playerId: "a", language: "cpp" })
    send("startGame", { playerId: "a" })
    expect(match().source).toContain("#include <iostream>")
    send("setLanguage", { playerId: "a", language: "python" })
    expect(match().language).toBe("cpp")
  })

  test("players joining mid-game are spectators", () => {
    send("startGame", { playerId: "a" })
    send("playerJoin", { playerId: "d", name: "Dee" })
    expect(match().players.find((p) => p.id === "d").spectator).toBe(true)
  })
})

describe("turns", () => {
  beforeEach(() => send("startGame", { playerId: "a" }))

  test("only the active player can edit", () => {
    send("codeChange", { playerId: "b", source: "hacked" })
    expect(match().source).not.toBe("hacked")
    send("codeChange", { playerId: "a", source: "mine" })
    expect(match().source).toBe("mine")
  })

  test("timing out costs a life and passes the code on", () => {
    send("codeChange", { playerId: "a", source: "half done" })
    send("tick", { now: T0 + TURN_MS })
    const a = match().players.find((p) => p.id === "a")
    expect(a.lives).toBe(2)
    expect(match().activeId).toBe("b")
    expect(match().source).toBe("half done")
    expect(match().turnEndsAt).toBe(T0 + 2 * TURN_MS)
  })

  test("a hint unlocks after the first pass", () => {
    send("tick", { now: T0 + TURN_MS })
    expect(match().hintShown).toBe(true)
    expect(match().problem.hint).toBe(getProblem(match().problemId).hint)
  })

  test("solving scores 100 + 2/s left and starts a break", () => {
    finish("a", "submit", [ok, ok, ok], T0 + 20_000)
    expect(match().phase).toBe("roundOver")
    expect(match().players[0].score).toBe(100 + 2 * (TURN_SECONDS - 20))
    send("tick", { now: T0 + 30_000 })
    expect(match().phase).toBe("playing")
    expect(match().round).toBe(2)
    expect(match().activeId).toBe("b")
  })

  test("a run shows its results to everyone; stale results are ignored", () => {
    send("runStarted", { playerId: "a", kind: "run" })
    expect(match().running).toBe("run")
    finish("a", "run", [ok, bad])
    expect(match().running).toBeNull()
    expect(match().lastRun).toMatchObject({ passed: 1, total: 2 })

    const oldTurn = match().turnSeq
    send("tick", { now: T0 + TURN_MS })
    send("runFinished", {
      playerId: "a",
      kind: "submit",
      results: [ok],
      turnSeq: oldTurn,
    })
    expect(match().phase).toBe("playing")
  })

  test("a failed submit doesn't end the turn", () => {
    finish("a", "submit", [ok, bad, bad])
    expect(match().phase).toBe("playing")
    expect(match().lastSubmit).toMatchObject({ passed: 1, total: 3 })
  })

  test("assist points go to holders whose lines survive", () => {
    send("codeChange", {
      playerId: "a",
      source: "function x() {\n  const keep = 1\n}",
    })
    send("tick", { now: T0 + TURN_MS })
    send("codeChange", {
      playerId: "b",
      source: "function x() {\n  const keep = 1\n  return keep\n}",
    })
    finish("b", "submit", [ok, ok], T0 + TURN_MS + 1000)
    expect(match().lastEvent.assists).toEqual([{ playerId: "a", points: 50 }])
  })

  test("bets pay out only within the window and when right", () => {
    send("placeBet", { playerId: "b", willSolve: false, now: T0 + 5000 })
    send("placeBet", { playerId: "c", willSolve: true, now: T0 + 11_000 })
    send("tick", { now: T0 + TURN_MS })
    const score = (id) => match().players.find((p) => p.id === id).score
    expect(score("b")).toBe(25)
    expect(score("c")).toBe(0)
  })

  test("last player with lives wins", () => {
    let t = T0
    while (match().phase === "playing") {
      t += TURN_MS
      send("tick", { now: t })
    }
    expect(match().phase).toBe("gameOver")
    expect(match().players.filter((p) => p.lives > 0)).toHaveLength(1)
    expect(match().winnerId).toBe(match().players.find((p) => p.lives > 0).id)
  })

  test("if the active player disconnects, the turn passes without a life lost", () => {
    send("playerLeave", { playerId: "a" })
    expect(match().activeId).toBe("b")
    expect(match().players[0].lives).toBe(3)
  })
})
