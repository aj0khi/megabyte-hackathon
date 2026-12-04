import type { Api } from "@inglorious/store"
import { html } from "@inglorious/web"
import { ref } from "@inglorious/web/directives/ref"

import {
  BIT,
  FINDS,
  FLAME,
  LAYER_ICONS,
  pixelSprite,
  SPEAKER_OFF,
  SPEAKER_ON,
  strataSprite,
} from "@/app/pixel"
import { correctAnswer, matchAnswer } from "@/edge/answers"
import { PROMPTS_PER_DAY } from "@/edge/daily"
import { DEPTH_LAYERS, depthFraction, layerFor } from "@/edge/depth"
import { type Tier, tierFor } from "@/edge/tiers"

import {
  promptOf,
  QUESTION_SECONDS,
  type QuizEntity,
  type Result,
  totalPoints,
} from "./helpers"

// UTC day number of the first edition, so players see "#1" rather than a raw day count
const LAUNCH_DAY = 20_791
const PERCENT = 100
const STRATA_WIDTH = 48
const STRATA_BAND_HEIGHT = 2
// Built once: the pattern is fixed, so there's no reason to redo it every render.
const STRATA = strataSprite(STRATA_WIDTH, STRATA_BAND_HEIGHT)

const TIER_LABELS: Record<Tier, string> = {
  none: "",
  common: "Everyone thought of that one.",
  uncommon: "Uncommon.",
  rare: "Rare find.",
  legendary: "Legendary edge case.",
}
const TIER_FINDS: Record<Tier, string> = {
  none: "a pebble",
  common: "dirt",
  uncommon: "copper",
  rare: "gold",
  legendary: "a diamond",
}
const TIER_TILES: Record<Tier, string> = {
  none: "⬛",
  common: "🟥",
  uncommon: "🟨",
  rare: "🟩",
  legendary: "🟪",
}

export const template = {
  render(entity: QuizEntity, api: Api) {
    const notify = (event: string, payload?: unknown) =>
      api.notify(`#${entity.id}:${event}`, payload)

    return html`<main class="app">
      <header class="masthead">
        <span class="logo">edge<span class="accent">_</span>case</span>
        <span class="meta">
          #${entity.day - LAUNCH_DAY + 1}
          <span class="streak ${entity.streak ? "is-lit" : ""}"
            >${pixelSprite(FLAME, "flame")}${entity.streak}</span
          >
          <button
            class="mute"
            aria-pressed=${entity.isMuted ? "true" : "false"}
            aria-label=${entity.isMuted ? "Turn sound on" : "Turn sound off"}
            @click=${() => notify("muteToggle")}
          >
            ${pixelSprite(entity.isMuted ? SPEAKER_OFF : SPEAKER_ON)}
          </button>
        </span>
      </header>
      ${screen(entity, notify)}
      <footer class="colophon">
        <span>made at the megabyte hackathon</span>
        <span
          >built with
          <a href="https://inglorious.dev" target="_blank" rel="noopener"
            >inglorious forge</a
          ></span
        >
      </footer>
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
    <div class="hero">
      ${pixelSprite(BIT, "mascot")}
      <p class="eyebrow">a daily game for programmers</p>
    </div>
    <div class="strata" aria-hidden="true">
      ${pixelSprite(STRATA, "strata-ground")} ${pixelSprite(BIT, "strata-bit")}
    </div>
    <h1>
      <span class="line">Everyone says <code>404</code>.</span>
      <span class="line">Be the edge case.</span>
    </h1>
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
    <div class="start">
      <button class="cta" @click=${() => notify("start")}>
        Start today's run
      </button>
      ${playersLine(entity.playersToday)}
    </div>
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
  // Only suggest once the player is close to exactly one answer, so the list never leaks.
  const suggestion = matchAnswer(prompt, entity.typed)
    ? null
    : correctAnswer(prompt, entity.typed)

  return html`<section class="screen question">
    <p class="eyebrow">
      prompt ${entity.index + 1} / ${PROMPTS_PER_DAY}
      <span class="timer ${entity.timeLeft <= 5 ? "is-low" : ""}"
        >${entity.timeLeft}s</span
      >
    </p>
    <div class="timebar" style="--progress: ${progress}"></div>
    <h2 class="typed" style="--chars: ${prompt.text.length}">${prompt.text}</h2>
    <form
      class="answer ${entity.error ? "is-wrong" : ""}"
      @submit=${(event: Event) => {
        event.preventDefault()
        notify("answerSubmit")
      }}
    >
      <span class="prompt-sign" aria-hidden="true">&gt;</span>
      <input
        ${ref(focusOnAttach)}
        aria-label=${prompt.text}
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        .value=${entity.typed}
        ?disabled=${entity.isScoring}
        @input=${(event: Event) =>
          notify("typedChange", (event.target as HTMLInputElement).value)}
        @keydown=${(event: KeyboardEvent) => {
          if (event.key === "Tab" && suggestion) {
            event.preventDefault()
            notify("suggestionAccept", suggestion)
          }
        }}
      />
      <button class="cta" ?disabled=${entity.isScoring}>
        ${entity.isScoring ? "Scoring…" : "Submit"}
      </button>
    </form>
    <p class="error" role="status">
      ${
        suggestion
          ? html`<span class="suggestion"
              >autocorrect → <code>${suggestion}</code> <kbd>Tab</kbd> to fill,
              <kbd>Enter</kbd> to send</span
            >`
          : (entity.error ?? "")
      }
    </p>
  </section>`
}

function reveal(entity: QuizEntity, notify: Notify) {
  const result = entity.results.at(-1)!
  const isLast = entity.index + 1 >= PROMPTS_PER_DAY

  return html`<section class="screen reveal with-depth">
    ${depthGauge(result.answer ? result.points : 0)}
    <div class="reveal-body tier-${tierOf(result)}">
      <p class="eyebrow">${promptOf(entity).text}</p>
      <div class="dig">
        <h2 class="points count-up" style="--to: ${result.points}">
          <span class="visually-hidden">+${result.points}</span>
        </h2>
        <figure class="find">
          ${pixelSprite(FINDS[tierOf(result)], "find-sprite")}
          <figcaption>found ${TIER_FINDS[tierOf(result)]}</figcaption>
        </figure>
      </div>
      <p class="verdict">${verdict(result)}</p>
      <ol class="chart" aria-label="Most common answers">
        ${withYours(result).map(
          ({ answer, share }, index) =>
            html`<li
              class=${answer === result.answer ? "is-yours" : ""}
              style="--i: ${index}"
            >
              <span class="label">${answer}</span>
              <span class="bar" style="--share: ${share}"></span>
              <span class="pct">${Math.round(share * PERCENT)}%</span>
            </li>`,
        )}
      </ol>
      <button class="cta" @click=${() => notify("next")}>
        ${isLast ? "See your score" : "Next prompt"}
      </button>
    </div>
  </section>`
}

function done(entity: QuizEntity) {
  const total = totalPoints(entity)
  const rarest = [...entity.results].sort((a, b) => b.points - a.points)[0]
  const shareText = `edge_case #${entity.day - LAUNCH_DAY + 1}: ${total} pts\n${entity.results
    .map(tile)
    .join("")}\n${location.origin}`

  const averageDepth = Math.round(total / PROMPTS_PER_DAY)

  return html`<section class="screen done with-depth">
    ${depthGauge(averageDepth)}
    <div class="reveal-body">
      <p class="eyebrow">
        today's run · reached ${layerFor(averageDepth).name}
      </p>
      <h2 class="points">
        <span class="count-up" style="--to: ${total}"
          ><span class="visually-hidden">${total}</span></span
        ><span class="unit"> pts</span>
      </h2>
      <p class="verdict">
        ${
          rarest?.answer
            ? html`Your edgiest answer: <code>${rarest.answer}</code>, given by
                ${percent(rarest.share)} of players.`
            : "No valid answers today. Tomorrow's prompts are waiting."
        }
      </p>
      <p class="grid" aria-label="Your run as tiles">
        ${entity.results.map(
          (result, index) =>
            html`<span class="tile" style="--i: ${index}"
              >${tile(result)}</span
            >`,
        )}
        ${pixelSprite(BIT, "mascot is-cheering")}
      </p>
      <ul class="inventory" aria-label="What you dug up">
        ${entity.results.map(
          (result, index) =>
            html`<li style="--i: ${index}" title=${TIER_FINDS[tierOf(result)]}>
              ${pixelSprite(FINDS[tierOf(result)], "find-sprite")}
            </li>`,
        )}
      </ul>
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
        Streak: ${entity.streak} day${entity.streak === 1 ? "" : "s"}. New
        prompts at midnight UTC.
      </p>
      ${playersLine(entity.playersToday)}
    </div>
  </section>`
}

// A cross-section of the machine: the marker sinks as deep as the answer was rare.
function depthGauge(points: number) {
  const reached = layerFor(points)
  const reachedIndex = DEPTH_LAYERS.indexOf(reached)

  return html`<figure
    class="depth"
    style="--depth: ${depthFraction(points)}"
    aria-label="Your answer reached the ${reached.name} layer"
  >
    <ol class="layers">
      ${DEPTH_LAYERS.map(
        ({ name }, index) =>
          html`<li
            class=${index <= reachedIndex ? "is-reached" : ""}
            style="--i: ${index}"
          >
            ${pixelSprite(LAYER_ICONS[index], "layer-icon")} ${name}
          </li>`,
      )}
    </ol>
    <div class="probe" aria-hidden="true">
      <span class="probe-head"></span>${pixelSprite(BIT, "probe-bit")}
    </div>
  </figure>`
}

function playersLine(players: number | null) {
  if (!players) return ""
  return html`<p class="players">
    <span class="players-count">${players}</span>
    ${players === 1 ? "player has" : "players have"} dug in today
  </p>`
}

function verdict(result: Result) {
  if (!result.answer) {
    return result.typed.trim()
      ? html`<code>${result.typed}</code> isn't on our list. 0 points.`
      : "Time's up. 0 points."
  }

  const label = TIER_LABELS[tierOf(result)]
  const corrected = result.wasCorrected
    ? html`<span class="corrected"
        >(autocorrected from <s>${result.typed}</s>)</span
      >`
    : ""
  return html`<code>${result.answer}</code> ${corrected}:
    ${percent(result.share)} of players. ${label}`
}

// Your answer always appears in the chart, even when it's far from the top five.
function withYours(result: Result) {
  const isListed = result.top.some(({ answer }) => answer === result.answer)
  return result.answer && !isListed
    ? [...result.top, { answer: result.answer, share: result.share }]
    : result.top
}

// lit hands the element over before it is in the page, where focus() does nothing:
// wait one frame, and leave focus alone if the player already moved it.
function focusOnAttach(element?: Element) {
  if (!(element instanceof HTMLInputElement)) return
  if (document.activeElement === element) return
  requestAnimationFrame(() => {
    if (document.activeElement === document.body) element.focus()
  })
}

function percent(share: number) {
  const value = share * PERCENT
  return value < 1 ? "<1%" : `${Math.round(value)}%`
}

function tierOf({ points, answer }: Result) {
  return tierFor(points, answer !== null)
}

function tile(result: Result) {
  return TIER_TILES[tierOf(result)]
}
