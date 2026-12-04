import { describe, expect, test } from "vitest"

import { fetchAnswerCounts, submitAnswer } from "@/online/answers"

// Without Supabase keys (tests, offline demo) rarity falls back to the hand estimates.
describe("online answers without Supabase", () => {
  test("has no real counts", async () => {
    expect(await fetchAnswerCounts("language")).toEqual({})
  })

  test("reports that the answer was not saved", async () => {
    expect(await submitAnswer(20000, "language", "zig")).toBe(false)
  })
})
