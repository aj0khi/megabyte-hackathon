import "./pwa.ts"

import { createStore } from "@inglorious/store"
import { html, mount } from "@inglorious/web"

import { createQuiz, Quiz } from "./app/quiz"

const ONE_SECOND = 1000

const store = createStore({
  types: { Quiz },
  entities: { quiz: createQuiz() },
})

mount(
  store,
  (api) => html`${api.render("quiz")}`,
  document.getElementById("root")!,
)

// The countdown lives outside the store; the quiz decides what a tick means.
setInterval(() => store.notify("#quiz:tick"), ONE_SECOND)
