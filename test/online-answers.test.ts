import { describe, expect, test } from "vitest"

import {
  fetchAnswerCounts,
  fetchPlayersToday,
  playerId,
  submitAnswer,
} from "@/online/answers"

// Without Supabase keys (tests, offline demo) rarity falls back to the hand estimates.
describe("online answers without Supabase", () => {
  test("has no real counts", async () => {
    expect(await fetchAnswerCounts("language")).toEqual({})
  })

  test("reports that the answer was not saved", async () => {
    expect(await submitAnswer(20000, "language", "zig")).toBe(false)
  })

  test("doesn't know how many people played", async () => {
    expect(await fetchPlayersToday(20000)).toBeNull()
  })
})

describe("playerId", () => {
  test("stays the same between visits, so a player is counted once a day", () => {
    localStorage.clear()
    expect(playerId()).toBe(playerId())
  })
})
