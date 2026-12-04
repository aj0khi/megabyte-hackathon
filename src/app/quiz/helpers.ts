import { PROMPTS } from "@/edge/prompts"

export const QUESTION_SECONDS = 20

export interface Result {
  promptId: string
  typed: string
  answer: string | null
  // true when a typo was autocorrected to `answer`
  wasCorrected: boolean
  points: number
  share: number
  top: { answer: string; share: number }[]
}

export interface QuizEntity {
  id: string
  type: string
  screen: "intro" | "question" | "reveal" | "done"
  day: number
  promptIds: string[]
  index: number
  timeLeft: number
  typed: string
  error: string | null
  isScoring: boolean
  results: Result[]
  streak: number
  playedToday: number | null
  // null until Supabase answers (or when offline)
  playersToday: number | null
  isMuted: boolean
}

export function promptOf(entity: QuizEntity) {
  return PROMPTS.find(({ id }) => id === entity.promptIds[entity.index])!
}

export function totalPoints(entity: QuizEntity) {
  return entity.results.reduce((sum, { points }) => sum + points, 0)
}
