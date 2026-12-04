import browserConfig from "@inglorious/eslint-config/browser"
import typescriptConfig from "@inglorious/eslint-config/typescript"
import globals from "globals"

export default [
  { ignores: ["dist/**"] },
  ...browserConfig,
  ...typescriptConfig,
  {
    rules: {
      "no-magic-numbers": "off",
      "@typescript-eslint/no-magic-numbers": "off",
    },
  },
  {
    files: ["**/*.its"],
    rules: {
      "@typescript-eslint/triple-slash-reference": [
        "error",
        { path: "always" },
      ],
    },
  },
  {
    files: ["server/**", "test/**"],
    languageOptions: { globals: globals.node },
    rules: { "no-console": "off" },
  },
]
