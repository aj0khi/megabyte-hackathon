import { describe, expect, test } from "vitest"

import { matchAnswer, normalize } from "@/edge/answers"
import { dailyPrompts, dayNumber } from "@/edge/daily"
import { PROMPTS } from "@/edge/prompts"
import { answerShare, rarityPoints } from "@/edge/scoring"

const prompt = (id: string) => PROMPTS.find((p) => p.id === id)!

describe("normalize", () => {
  test("ignores case, spaces and punctuation that people type differently", () => {
    expect(normalize("  Node.JS ")).toBe("nodejs")
    expect(normalize("cherry-pick")).toBe("cherrypick")
  })

  test("keeps + and #, so C, C++ and C# stay different", () => {
    expect(normalize("C++")).toBe("c++")
    expect(normalize("c#")).toBe("c#")
  })
})

describe("matchAnswer", () => {
  test("accepts the canonical name and its aliases", () => {
    expect(matchAnswer(prompt("language"), "JS")).toBe("javascript")
    expect(matchAnswer(prompt("language"), "golang")).toBe("go")
    expect(matchAnswer(prompt("sorting"), "Bubble Sort")).toBe("bubble sort")
  })

  test("ignores a typed prefix like `git `", () => {
    expect(matchAnswer(prompt("git"), "git commit")).toBe("commit")
  })

  test("rejects answers outside the prompt, so gibberish can't be the rarest", () => {
    expect(matchAnswer(prompt("language"), "asdfgh")).toBeNull()
    expect(matchAnswer(prompt("http-status"), "999")).toBeNull()
    expect(matchAnswer(prompt("language"), "")).toBeNull()
  })

  test("every prompt's popular answers are valid answers", () => {
    for (const p of PROMPTS) {
      for (const answer of Object.keys(p.popular)) {
        expect(matchAnswer(p, answer), `${p.id}: ${answer}`).toBe(answer)
      }
    }
  })

  test("no alias points to two answers in one prompt", () => {
    for (const p of PROMPTS) {
      const seen = new Map<string, string>()
      for (const [answer, aliases] of Object.entries(p.answers)) {
        for (const spelling of [answer, ...aliases].map(normalize)) {
          const owner = seen.get(spelling)
          expect(
            owner === undefined || owner === answer,
            `${p.id}: ${spelling}`,
          ).toBe(true)
          seen.set(spelling, answer)
        }
      }
    }
  })
})

describe("scoring", () => {
  test("counts the player's own answer, so a brand-new answer is never divided by zero", () => {
    expect(answerShare({}, "zig")).toBe(1)
    expect(answerShare({ python: 9 }, "zig")).toBeCloseTo(0.1)
    expect(answerShare({ python: 9 }, "python")).toBeCloseTo(1)
  })

  test("rarer answers score more, from 0 to 100", () => {
    expect(rarityPoints(0.5)).toBeLessThan(rarityPoints(0.1))
    expect(rarityPoints(0.1)).toBeLessThan(rarityPoints(0.01))
    expect(rarityPoints(1)).toBe(0)
    expect(rarityPoints(0.0001)).toBe(100)
  })
})

describe("daily prompts", () => {
  test("everyone gets the same five prompts on the same day", () => {
    expect(dailyPrompts(100)).toEqual(dailyPrompts(100))
    expect(dailyPrompts(100)).toHaveLength(5)
    expect(new Set(dailyPrompts(100).map((p) => p.id)).size).toBe(5)
  })

  test("the set changes from day to day", () => {
    const ids = (day: number) =>
      dailyPrompts(day)
        .map((p) => p.id)
        .join()
    expect(ids(100)).not.toBe(ids(101))
  })

  test("days roll over at midnight UTC", () => {
    expect(dayNumber(new Date("2026-12-03T23:59:00Z"))).toBe(
      dayNumber(new Date("2026-12-03T00:00:00Z")),
    )
  })
})
