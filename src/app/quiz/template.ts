import type { Api } from "@inglorious/store"
import { html } from "@inglorious/web"
import { ref } from "@inglorious/web/directives/ref"

import { PROMPTS_PER_DAY } from "@/edge/daily"

// UTC day number of the first edition, so players see "#1" rather than a raw day count
const LAUNCH_DAY = 20_791

import {
  promptOf,
  QUESTION_SECONDS,
  type QuizEntity,
  type Result,
  totalPoints,
} from "./helpers"

const PERCENT = 100
// Rarity tiers for the share grid and the reveal headline.
const LEGENDARY = 90
const RARE = 60
const UNCOMMON = 30

export const template = {
  render(entity: QuizEntity, api: Api) {
    const notify = (event: string, payload?: unknown) =>
      api.notify(`#${entity.id}:${event}`, payload)

    return html`<main class="app">
      <header class="masthead">
        <span class="logo">edge<span class="accent">_</span>case</span>
        <span class="meta"
          >#${entity.day - LAUNCH_DAY + 1} · streak ${entity.streak}</span
        >
      </header>
      ${screen(entity, notify)}
    </main>`
  },
}

type Notify = (event: string, payload?: unknown) => void

function screen(entity: QuizEntity, notify: Notify) {
  switch (entity.screen) {
    case "intro":
      return intro(entity, notify)
    case "question":
      return question(entity, notify)
    case "reveal":
      return reveal(entity, notify)
    case "done":
      return done(entity)
  }
}

function intro(entity: QuizEntity, notify: Notify) {
  return html`<section class="screen intro">
    <p class="eyebrow">a daily game for programmers</p>
    <h1>Everyone says <code>404</code>.<br />Be the edge case.</h1>
    <p class="lede">
      ${PROMPTS_PER_DAY} prompts. ${QUESTION_SECONDS} seconds each. The fewer
      players who give your answer, the more points you score.
    </p>
    ${
      entity.playedToday !== null
        ? html`<p class="note">
            You scored <strong>${entity.playedToday}</strong> today. Playing
            again is for fun: your first score stands.
          </p>`
        : ""
    }
    <button class="cta" @click=${() => notify("start")}>
      Start today's run
    </button>
    <p class="party-link">
      Got friends around?
      <a href="/party.html">Party mode: HotPotato.code →</a>
      <span>pass-the-code coding game for 2–6 players</span>
    </p>
  </section>`
}

function question(entity: QuizEntity, notify: Notify) {
  const prompt = promptOf(entity)
  const progress = entity.timeLeft / QUESTION_SECONDS

  return html`<section class="screen question">
    <p class="eyebrow">
      prompt ${entity.index + 1} / ${PROMPTS_PER_DAY}
      <span class="timer ${entity.timeLeft <= 5 ? "is-low" : ""}"
        >${entity.timeLeft}s</span
      >
    </p>
    <div class="timebar" style="--progress: ${progress}"></div>
    <h2>${prompt.text}</h2>
    <form
      class="answer"
      @submit=${(event: Event) => {
        event.preventDefault()
        notify("answerSubmit")
      }}
    >
      <span class="prompt-sign" aria-hidden="true">&gt;</span>
      <input
        ${ref((element) => (element as HTMLInputElement | undefined)?.focus())}
        aria-label=${prompt.text}
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        .value=${entity.typed}
        ?disabled=${entity.isScoring}
        @input=${(event: Event) =>
          notify("typedChange", (event.target as HTMLInputElement).value)}
      />
      <button class="cta" ?disabled=${entity.isScoring}>
        ${entity.isScoring ? "Scoring…" : "Submit"}
      </button>
    </form>
    <p class="error" role="status">${entity.error ?? ""}</p>
  </section>`
}

function reveal(entity: QuizEntity, notify: Notify) {
  const result = entity.results.at(-1)!
  const isLast = entity.index + 1 >= PROMPTS_PER_DAY

  return html`<section class="screen reveal">
    <p class="eyebrow">${promptOf(entity).text}</p>
    <h2 class="points">+${result.points}</h2>
    <p class="verdict">${verdict(result)}</p>
    <ol class="chart" aria-label="Most common answers">
      ${withYours(result).map(
        ({ answer, share }) =>
          html`<li class=${answer === result.answer ? "is-yours" : ""}>
            <span class="label">${answer}</span>
            <span class="bar" style="--share: ${share}"></span>
            <span class="pct">${Math.round(share * PERCENT)}%</span>
          </li>`,
      )}
    </ol>
    <button class="cta" @click=${() => notify("next")}>
      ${isLast ? "See your score" : "Next prompt"}
    </button>
  </section>`
}

function done(entity: QuizEntity) {
  const total = totalPoints(entity)
  const rarest = [...entity.results].sort((a, b) => b.points - a.points)[0]
  const shareText = `edge_case #${entity.day - LAUNCH_DAY + 1}: ${total} pts\n${entity.results
    .map(tile)
    .join("")}\n${location.origin}`

  return html`<section class="screen done">
    <p class="eyebrow">today's run</p>
    <h2 class="points">${total}<span class="unit"> pts</span></h2>
    <p class="verdict">
      ${
        rarest?.answer
          ? html`Your edgiest answer: <code>${rarest.answer}</code>, given by
              ${percent(rarest.share)} of players.`
          : "No valid answers today. Tomorrow's prompts are waiting."
      }
    </p>
    <pre class="grid">${entity.results.map(tile).join("")}</pre>
    <button
      class="cta"
      @click=${(event: Event) => {
        const button = event.currentTarget as HTMLButtonElement
        void navigator.clipboard?.writeText(shareText).then(() => {
          button.textContent = "Copied!"
        })
      }}
    >
      Copy result
    </button>
    <p class="note">
      Streak: ${entity.streak} day${entity.streak === 1 ? "" : "s"}. New prompts
      at midnight UTC.
    </p>
  </section>`
}

function verdict(result: Result) {
  if (!result.answer) {
    return result.typed.trim()
      ? html`<code>${result.typed}</code> isn't on our list. 0 points.`
      : "Time's up. 0 points."
  }

  const label =
    result.points >= LEGENDARY
      ? "Legendary edge case."
      : result.points >= RARE
        ? "Rare find."
        : result.points >= UNCOMMON
          ? "Uncommon."
          : "Everyone thought of that one."
  return html`<code>${result.answer}</code>: ${percent(result.share)} of
    players. ${label}`
}

// Your answer always appears in the chart, even when it's far from the top five.
function withYours(result: Result) {
  const isListed = result.top.some(({ answer }) => answer === result.answer)
  return result.answer && !isListed
    ? [...result.top, { answer: result.answer, share: result.share }]
    : result.top
}

function percent(share: number) {
  const value = share * PERCENT
  return value < 1 ? "<1%" : `${Math.round(value)}%`
}

function tile({ points, answer }: Result) {
  if (!answer) return "⬛"
  if (points >= LEGENDARY) return "🟪"
  if (points >= RARE) return "🟩"
  if (points >= UNCOMMON) return "🟨"
  return "🟥"
}
