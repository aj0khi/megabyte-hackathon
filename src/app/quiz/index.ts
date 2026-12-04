import type { Api } from "@inglorious/store"

import { correctAnswer, matchAnswer } from "@/edge/answers"
import { dailyPrompts, dayNumber, PROMPTS_PER_DAY } from "@/edge/daily"
import { PROMPTS } from "@/edge/prompts"
import {
  type AnswerCounts,
  answerShare,
  mergeCounts,
  rarityPoints,
} from "@/edge/scoring"
import {
  fetchAnswerCounts,
  fetchPlayersToday,
  submitAnswer,
} from "@/online/answers"

import { loadMuted } from "../effects"
import {
  promptOf,
  QUESTION_SECONDS,
  type QuizEntity,
  totalPoints,
} from "./helpers"
import { loadHistory, saveDay, streak } from "./history"
import { template } from "./template"

const TOP_ANSWERS_SHOWN = 5

interface ScoredPayload {
  promptId: string
  typed: string
  answer: string | null
  counts: AnswerCounts
}

export function createQuiz(): QuizEntity {
  const day = dayNumber()
  const history = loadHistory()
  return {
    id: "quiz",
    type: "Quiz",
    screen: "intro",
    day,
    promptIds: dailyPrompts(day).map((prompt) => prompt.id),
    index: 0,
    timeLeft: QUESTION_SECONDS,
    typed: "",
    error: null,
    isScoring: false,
    results: [],
    streak: streak(history, day),
    playedToday: history[day] ?? null,
    playersToday: null,
    isMuted: loadMuted(),
  }
}

export const Quiz = {
  ...template,

  start(entity: QuizEntity) {
    entity.screen = "question"
    entity.index = 0
    entity.results = []
    startQuestion(entity)
  },

  async playersRefresh(entity: QuizEntity, _: unknown, api: Api) {
    const players = await fetchPlayersToday(entity.day)
    if (players !== null) api.notify("#quiz:playersLoad", players)
  },

  playersLoad(entity: QuizEntity, players: number) {
    entity.playersToday = players
  },

  muteToggle(entity: QuizEntity) {
    entity.isMuted = !entity.isMuted
  },

  suggestionAccept(entity: QuizEntity, suggestion: string) {
    entity.typed = suggestion
    entity.error = null
  },

  typedChange(entity: QuizEntity, typed: string) {
    entity.typed = typed
    entity.error = null
  },

  tick(entity: QuizEntity, _: unknown, api: Api) {
    if (entity.screen !== "question" || entity.isScoring) return

    entity.timeLeft = Math.max(entity.timeLeft - 1, 0)
    if (!entity.timeLeft) api.notify("#quiz:answerSubmit")
  },

  async answerSubmit(entity: QuizEntity, _: unknown, api: Api) {
    if (entity.screen !== "question" || entity.isScoring) return

    const prompt = promptOf(entity)
    const { typed, day, timeLeft } = entity
    // Typos close to exactly one valid answer count as that answer.
    const answer = correctAnswer(prompt, typed)

    // A wrong answer with time left is a nudge, not a lost round.
    if (!answer && typed.trim() && timeLeft > 0) {
      entity.error = "Not on our list. Try another!"
      return
    }

    entity.isScoring = true
    const counts = await fetchAnswerCounts(prompt.id)
    if (answer) void submitAnswer(day, prompt.id, answer)
    api.notify("#quiz:answerScore", {
      promptId: prompt.id,
      typed,
      answer,
      counts,
    })
  },

  answerScore(entity: QuizEntity, payload: ScoredPayload) {
    const prompt = PROMPTS.find(({ id }) => id === payload.promptId)!
    const counts = mergeCounts(prompt.popular, payload.counts)
    const share = payload.answer ? answerShare(counts, payload.answer) : 1

    entity.results.push({
      promptId: payload.promptId,
      typed: payload.typed,
      answer: payload.answer,
      wasCorrected:
        payload.answer !== null &&
        matchAnswer(prompt, payload.typed) !== payload.answer,
      share,
      points: payload.answer ? rarityPoints(share) : 0,
      top: topAnswers(counts),
    })
    entity.isScoring = false
    entity.screen = "reveal"
  },

  next(entity: QuizEntity, _: unknown, api: Api) {
    entity.index++
    if (entity.index < PROMPTS_PER_DAY) {
      entity.screen = "question"
      startQuestion(entity)
      return
    }

    const total = totalPoints(entity)
    saveDay(entity.day, total)
    entity.playedToday = total
    entity.streak = streak(loadHistory(), entity.day)
    entity.screen = "done"
    api.notify("#quiz:playersRefresh")
  },
}

function startQuestion(entity: QuizEntity) {
  entity.timeLeft = QUESTION_SECONDS
  entity.typed = ""
  entity.error = null
}

function topAnswers(counts: AnswerCounts) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  return Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, TOP_ANSWERS_SHOWN)
    .map(([answer, count]) => ({ answer, share: count / total }))
}
