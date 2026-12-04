import { describe, expect, test } from "vitest"

import { streak } from "@/app/quiz/history"

describe("streak", () => {
  test("counts consecutive days up to today", () => {
    expect(streak({ 8: 1, 9: 1, 10: 1 }, 10)).toBe(3)
  })

  test("a missed day breaks it", () => {
    expect(streak({ 7: 1, 9: 1, 10: 1 }, 10)).toBe(2)
  })

  test("is kept until you play today", () => {
    expect(streak({ 8: 1, 9: 1 }, 10)).toBe(2)
  })

  test("is zero for a new player", () => {
    expect(streak({}, 10)).toBe(0)
  })
})
