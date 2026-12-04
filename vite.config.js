import { fileURLToPath } from "node:url"

import babel from "vite-plugin-babel"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vitest/config"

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

  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },

  test: { environment: "jsdom" },
})
