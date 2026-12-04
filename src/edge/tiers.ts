// What a round's answer is worth as a "find": drives the verdict, the pixel ore,
// the share tile, the sound and whether confetti fires.
export type Tier = "none" | "common" | "uncommon" | "rare" | "legendary"

const LEGENDARY = 90
const RARE = 60
const UNCOMMON = 30

export function tierFor(points: number, hasAnswer: boolean): Tier {
  if (!hasAnswer) return "none"
  if (points >= LEGENDARY) return "legendary"
  if (points >= RARE) return "rare"
  if (points >= UNCOMMON) return "uncommon"
  return "common"
}
