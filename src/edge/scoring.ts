export type AnswerCounts = Record<string, number>

const MAX_POINTS = 100
// 50 points per factor of ten in rarity: 10% of players → 50, 1% → 100.
const POINTS_PER_DECADE = 50

// The player's own answer is counted too, so a never-seen answer has a share of
// 1 / (everyone + 1) rather than zero.
export function answerShare(counts: AnswerCounts, answer: string): number {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  return ((counts[answer] ?? 0) + 1) / (total + 1)
}

export function rarityPoints(share: number): number {
  const points = -Math.log10(share) * POINTS_PER_DECADE
  return Math.round(Math.min(MAX_POINTS, Math.max(0, points)))
}

// Hand-estimated popularity plus what real players have answered.
export function mergeCounts(...sources: AnswerCounts[]): AnswerCounts {
  const merged: AnswerCounts = {}
  for (const source of sources) {
    for (const [answer, count] of Object.entries(source)) {
      merged[answer] = (merged[answer] ?? 0) + count
    }
  }
  return merged
}
