import { describe, expect, test } from "vitest"

import { correctAnswer } from "@/edge/answers"
import { PROMPTS } from "@/edge/prompts"

const prompt = (id: string) => PROMPTS.find((p) => p.id === id)!

describe("correctAnswer", () => {
  test("fixes a typo to the closest valid answer", () => {
    expect(correctAnswer(prompt("language"), "pyhton")).toBe("python")
    expect(correctAnswer(prompt("language"), "javascirpt")).toBe("javascript")
    expect(correctAnswer(prompt("git"), "git comit")).toBe("commit")
    expect(correctAnswer(prompt("sorting"), "bogo srot")).toBe("bogosort")
  })

  test("leaves short words alone, where one letter is a different answer", () => {
    expect(correctAnswer(prompt("language"), "x")).toBeNull()
    expect(correctAnswer(prompt("language"), "gp")).toBeNull()
  })

  test("never guesses numbers: 405 is not a typo of 404", () => {
    expect(correctAnswer(prompt("http-status"), "499")).toBeNull()
  })

  test("refuses when the typo is too far from anything", () => {
    expect(correctAnswer(prompt("language"), "banana")).toBeNull()
  })

  test("refuses when two answers are equally close", () => {
    // one letter from both "rust" and "ruby": guessing would be a coin flip
    expect(correctAnswer(prompt("language"), "rusy")).toBeNull()
  })
})
