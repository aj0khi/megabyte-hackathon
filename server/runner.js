// Compiles and runs player code (Python, C or C++) against stdin/stdout tests.
//
// On macOS every compile and run goes through `sandbox-exec`: no network, no file
// writes outside a throwaway folder, no reads under /Users (so `#include "~/.ssh/…"`
// can't leak a file into compiler errors), and no forking while running. Each run
// also has a time limit and an output cap. Elsewhere there is no sandbox, so only
// host it for people you trust (or put it in a container).
import { spawn } from "node:child_process"
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import {
  COMPILE_TIMEOUT_MS,
  LANGUAGES,
  RUN_TIMEOUT_MS,
} from "../shared/constants.js"

const MAX_OUTPUT = 10_000
const MAX_SHOWN = 1500
const IS_MAC = process.platform === "darwin"
const PYTHON = process.env.PYTHON ?? "python3"

if (!IS_MAC) {
  console.warn("⚠️  No sandbox on this OS: player code runs unconfined.")
}

/**
 * @returns {Promise<{ compileError?: string, results: { ok: boolean, output: string, error: string | null }[] }>}
 */
export async function runProgram(language, source, tests) {
  const dir = await realpath(
    await mkdtemp(path.join(os.tmpdir(), "hotpotato-")),
  )
  try {
    const file = path.join(dir, LANGUAGES[language].file)
    await writeFile(file, source)

    let command
    if (language === "python") {
      command = [PYTHON, "-I", file]
    } else {
      const exe = path.join(dir, "main")
      const compiler =
        language === "c"
          ? ["cc", "-std=c11", "-o", exe, file, "-lm"]
          : ["c++", "-std=c++17", "-o", exe, file]
      const compiled = await exec(compiler, {
        dir,
        timeoutMs: COMPILE_TIMEOUT_MS,
        sandbox: compileProfile(dir),
      })
      if (compiled.code !== 0) {
        const compileError = compiled.timedOut
          ? "Compiling took too long."
          : tidy(compiled.stderr, dir)
        return {
          compileError,
          results: tests.map(() => ({ ok: false, output: "", error: null })),
        }
      }
      command = [exe]
    }

    const results = []
    for (const test of tests) {
      const run = await exec(command, {
        dir,
        input: `${test.input}\n`,
        timeoutMs: RUN_TIMEOUT_MS,
        sandbox: runProfile(dir),
      })
      results.push({
        ok: !run.timedOut && sameOutput(run.stdout, test.expected),
        output: run.stdout.slice(0, MAX_SHOWN),
        error: run.timedOut
          ? "Took longer than 2 seconds (infinite loop?)"
          : run.code === 0
            ? null
            : tidy(run.stderr, dir) || crashMessage(run),
      })
    }
    return { results }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

function sameOutput(actual, expected) {
  return normalize(actual) === normalize(expected)
}

function normalize(text) {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd()
}

function crashMessage({ code, signal }) {
  if (signal === "SIGSEGV")
    return "Crashed: segmentation fault (bad memory access)"
  if (signal) return `Crashed (${signal})`
  return `Program exited with code ${code}`
}

/** Strips the temp folder from messages, so they say main.c rather than a long path. */
function tidy(text, dir) {
  const lines = text.replaceAll(`${dir}/`, "").trim().split("\n")
  return lines.slice(0, 12).join("\n").slice(0, MAX_SHOWN)
}

function baseProfile(dir) {
  return `(version 1)
(allow default)
(deny network*)
(deny file-write*)
(allow file-write* (subpath "${dir}") (literal "/dev/null") (literal "/dev/tty"))
(deny file-read* (subpath "/Users"))
(allow file-read* (subpath "${dir}"))`
}

function compileProfile(dir) {
  // Apple's `cc` shim (xcrun) caches the toolchain lookup in the user temp folder.
  return `${baseProfile(dir)}\n(allow file-write* (regex #"/xcrun_db[^/]*$"))`
}

function runProfile(dir) {
  return `${baseProfile(dir)}\n(deny process-fork)`
}

function exec([cmd, ...args], { dir, input = "", timeoutMs, sandbox }) {
  return new Promise((resolve) => {
    const [bin, argv] = IS_MAC
      ? ["sandbox-exec", ["-p", sandbox, cmd, ...args]]
      : [cmd, args]
    const child = spawn(bin, argv, {
      cwd: dir,
      env: { PATH: process.env.PATH, TMPDIR: dir, HOME: dir, LANG: "C.UTF-8" },
      detached: true, // own process group, so a kill takes any children too
    })

    let stdout = ""
    let stderr = ""
    let timedOut = false
    const kill = () => {
      try {
        process.kill(-child.pid, "SIGKILL")
      } catch {
        // already gone
      }
    }
    const timer = setTimeout(() => {
      timedOut = true
      kill()
    }, timeoutMs)

    child.stdout.on("data", (chunk) => {
      stdout += chunk
      if (stdout.length > MAX_OUTPUT) kill()
    })
    child.stderr.on("data", (chunk) => {
      stderr += chunk
      if (stderr.length > MAX_OUTPUT) kill()
    })
    child.stdin.on("error", () => {})
    child.stdin.end(input)

    child.on("error", (error) => {
      clearTimeout(timer)
      resolve({
        code: -1,
        signal: null,
        stdout,
        stderr: error.message,
        timedOut,
      })
    })
    child.on("close", (code, signal) => {
      clearTimeout(timer)
      resolve({ code, signal, stdout, stderr, timedOut })
    })
  })
}
