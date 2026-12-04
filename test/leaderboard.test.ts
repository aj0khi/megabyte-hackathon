import { describe, expect, test } from "vitest"

import { fetchTopRuns, submitRun } from "@/online/leaderboard"

// Tests run without Supabase keys, like a dev machine with no .env.local:
// the game must carry on offline instead of throwing.
describe("leaderboard without Supabase", () => {
  test("has no online ghosts", async () => {
    expect(await fetchTopRuns()).toEqual([])
  })

  test("reports that a run was not submitted", async () => {
    expect(await submitRun("aj", 5, [[0, 1, 1]])).toBe(false)
  })
})
