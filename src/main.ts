import "./pwa.ts"

import { createStore } from "@inglorious/store"
import { html, mount } from "@inglorious/web"

import { watchEffects } from "./app/effects"
import { createQuiz, Quiz } from "./app/quiz"

const ONE_SECOND = 1000
const PLAYERS_REFRESH_MS = 15_000

const store = createStore({
  types: { Quiz },
  entities: { quiz: createQuiz() },
})

watchEffects(store)

mount(
  store,
  (api) => html`${api.render("quiz")}`,
  document.getElementById("root")!,
)

// The countdown lives outside the store; the quiz decides what a tick means.
setInterval(() => store.notify("#quiz:tick"), ONE_SECOND)

// Poll rather than subscribe: a 15 s refresh feels live on a projector and costs one tiny query.
store.notify("#quiz:playersRefresh")
setInterval(() => store.notify("#quiz:playersRefresh"), PLAYERS_REFRESH_MS)
