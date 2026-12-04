import { correctAnswer, matchAnswer } from "@/edge/answers"
import { tierFor } from "@/edge/tiers"

import { confetti } from "./confetti"
import { promptOf, type QuizEntity, totalPoints } from "./quiz/helpers"
import { sounds } from "./sound"

const MUTED_KEY = "edge-case:muted"
const LOW_TIME_S = 5
const RARE_BURST = 70
const LEGENDARY_BURST = 180
const GREAT_RUN_POINTS = 250

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === "1"
  } catch {
    return false
  }
}

// Sound and confetti react to state changes from outside the store, so handlers stay
// pure and templates only describe the screen.
// Only what the effects need from the store, so any typed store fits.
interface WatchedStore {
  subscribe(listener: () => void): unknown
  getEntity(id: string): unknown
}

export function watchEffects(store: WatchedStore) {
  let previous = store.getEntity("quiz") as QuizEntity

  store.subscribe(() => {
    const quiz = store.getEntity("quiz") as QuizEntity
    if (quiz === previous) return
    const before = previous
    previous = quiz

    if (quiz.isMuted !== before.isMuted) saveMuted(quiz.isMuted)
    const play = quiz.isMuted ? null : sounds

    if (quiz.screen === "question" && before.screen === "intro") play?.start()
    if (quiz.isScoring && !before.isScoring) play?.submit()
    if (quiz.error && quiz.error !== before.error) play?.wrong()
    if (
      quiz.screen === "question" &&
      quiz.timeLeft < before.timeLeft &&
      quiz.timeLeft <= LOW_TIME_S &&
      quiz.timeLeft > 0
    ) {
      play?.tick()
    }
    if (quiz.screen === "question" && hasNewSuggestion(before, quiz)) {
      play?.suggestion()
    }

    if (quiz.screen === "reveal" && before.screen !== "reveal") {
      const result = quiz.results.at(-1)!
      const tier = tierFor(result.points, result.answer !== null)
      play?.reveal(tier)
      if (tier === "legendary") burstFrom(".points", LEGENDARY_BURST)
      else if (tier === "rare") burstFrom(".points", RARE_BURST)
    }

    if (quiz.screen === "done" && before.screen !== "done") {
      play?.finish()
      if (totalPoints(quiz) >= GREAT_RUN_POINTS)
        burstFrom(".points", LEGENDARY_BURST)
    }
  })
}

function hasNewSuggestion(before: QuizEntity, quiz: QuizEntity) {
  if (before.typed === quiz.typed || before.index !== quiz.index) return false
  const prompt = promptOf(quiz)
  const suggestionOf = (typed: string) =>
    matchAnswer(prompt, typed) ? null : correctAnswer(prompt, typed)
  const next = suggestionOf(quiz.typed)
  return next !== null && next !== suggestionOf(before.typed)
}

// Wait for the new screen to render, then throw confetti from its big number.
function burstFrom(selector: string, count: number) {
  requestAnimationFrame(() => {
    const element = document.querySelector(selector)
    const box = element?.getBoundingClientRect()
    const origin = box
      ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      : { x: innerWidth / 2, y: innerHeight / 3 }
    confetti(origin, count)
  })
}

function saveMuted(isMuted: boolean) {
  try {
    localStorage.setItem(MUTED_KEY, isMuted ? "1" : "0")
  } catch {
    // Not remembering the choice is fine.
  }
}
