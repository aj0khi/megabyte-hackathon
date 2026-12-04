// Depends on the game idea: true for "more points wins",
// false for speedruns where less time wins. The leaderboard sorts by it too.
export const HIGHER_SCORE_WINS = true

// Decides whether a finished round replaces the saved ghost.
export function isBetterRun(score: number, bestScore: number | undefined) {
  if (bestScore === undefined) return true
  return HIGHER_SCORE_WINS ? score > bestScore : score < bestScore
}
