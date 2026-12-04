import "./code-editor.js"

import { createStore } from "@inglorious/store"
import { mount } from "@inglorious/web"

import * as net from "./net.js"
import { App, createApp, Match } from "./types/app.js"
import { renderApp } from "./views.js"

const CLOCK_MS = 250

const store = createStore({
  types: { App: { ...App, render: renderApp }, Match },
  entities: {
    app: createApp(),
    match: { type: "Match", phase: null },
  },
})

mount(store, (api) => api.render("app"), document.getElementById("root"))
net.connect(store)

// The countdown is drawn from the server's deadline; re-render a few times a second.
setInterval(() => store.notify("#app:clock"), CLOCK_MS)
