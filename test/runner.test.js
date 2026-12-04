// @vitest-environment node
import { describe, expect, test } from "vitest"

import { runProgram } from "../server/runner.js"
import { LANGUAGES } from "../shared/constants.js"
import problems from "../shared/problems.js"
import solutions from "./solutions.js"

const TIMEOUT = 60_000

describe.each(Object.keys(LANGUAGES))("%s", (language) => {
  test.each(problems.map((p) => [p.id, p]))(
    "%s: the solution passes, the starter compiles but fails",
    async (_, problem) => {
      const tests = [...problem.visibleTests, ...problem.hiddenTests]

      const solved = await runProgram(
        language,
        solutions[problem.id][language],
        tests,
      )
      expect(solved.compileError).toBeUndefined()
      expect(solved.results.map((r) => r.ok)).toEqual(tests.map(() => true))

      const starter = await runProgram(
        language,
        problem.starterCode[language],
        tests,
      )
      expect(starter.compileError).toBeUndefined()
      expect(starter.results.some((r) => !r.ok)).toBe(true)
    },
    TIMEOUT,
  )
})

describe("safety", () => {
  test("infinite loops are killed", async () => {
    const { results } = await runProgram("python", "while True: pass", [
      { input: "", expected: "" },
    ])
    expect(results[0].error).toMatch(/longer than 2 seconds/)
  })

  test("compile errors are reported without the temp path", async () => {
    const { compileError } = await runProgram("c", "int main( {", [
      { input: "", expected: "" },
    ])
    expect(compileError).toMatch(/^main\.c:/)
  })

  test("Python errors show a short traceback", async () => {
    const { results } = await runProgram("python", "print(1/0)", [
      { input: "", expected: "" },
    ])
    expect(results[0].error).toMatch(/ZeroDivisionError/)
  })

  test.runIf(process.platform === "darwin")(
    "the sandbox blocks file writes, home reads and forking",
    async () => {
      const python = `
import os
try:
    open(os.path.expanduser("/tmp/hotpotato-escape"), "w"); print("write")
except Exception: print("no-write")
try:
    os.listdir("/Users"); print("read")
except Exception: print("no-read")
try:
    os.fork(); print("fork")
except Exception: print("no-fork")
`
      const { results } = await runProgram("python", python, [
        { input: "", expected: "no-write\nno-read\nno-fork" },
      ])
      expect(results[0].output.trim()).toBe("no-write\nno-read\nno-fork")
    },
  )
})
