import { type Prompt, PROMPTS } from "./prompts"

export const PROMPTS_PER_DAY = 5
const MS_PER_DAY = 86_400_000

// UTC days, so every player worldwide shares the same set and the same leaderboard.
export function dayNumber(date = new Date()): number {
  return Math.floor(date.getTime() / MS_PER_DAY)
}

export function dailyPrompts(day: number): Prompt[] {
  const random = seededRandom(day)
  const shuffled = [...PROMPTS]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled.slice(0, PROMPTS_PER_DAY)
}

// mulberry32: a tiny deterministic PRNG, so the same day always gives the same shuffle.
function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
