import { fileURLToPath } from "node:url"

import babel from "vite-plugin-babel"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vitest/config"

import { SERVER_PORT } from "./shared/constants.js"

export default defineConfig({
  plugins: [
    babel({
      include: "src/**",
      filter: /\.(ijs|its)$/,
      babelConfig: {
        presets: [
          "@inglorious/inglorious-script",
          [
            "@babel/preset-typescript",
            {
              isTSX: false,
              allExtensions: true,
              onlyRemoveTypeImports: true,
            },
          ],
        ],
      },
    }),
    VitePWA({
      injectRegister: false,
      registerType: "autoUpdate",
      // Party mode is its own page; invite links (party.html?room=ABCD) must
      // not fall back to the solo game's index.html.
      workbox: { navigateFallbackDenylist: [/^\/party/] },
      pwaAssets: {
        image: "public/logo.png",
        preset: "minimal-2023",
      },
      manifest: {
        name: "edge_case",
        short_name: "edge_case",
        description:
          "A daily game for programmers: give the answer nobody else thinks of.",
        theme_color: "#0f0f0d",
        background_color: "#0f0f0d",
        display: "fullscreen",
        start_url: "/",
      },
    }),
  ],

  // Two pages: the solo daily game (index.html) and party mode (party.html).
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        party: fileURLToPath(new URL("./party.html", import.meta.url)),
      },
    },
  },

  // Party mode talks to the game server (server/index.js) over /ws.
  server: {
    host: true, // reachable from phones/laptops on the same network
    proxy: { "/ws": { target: `ws://localhost:${SERVER_PORT}`, ws: true } },
  },

  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },

  test: { environment: "jsdom" },
})
