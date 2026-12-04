import { describe, expect, test } from "vitest"

import { tierFor } from "@/edge/tiers"

describe("tierFor", () => {
  test("no valid answer finds nothing", () => {
    expect(tierFor(0, false)).toBe("none")
  })

  test("rarer answers dig up better finds", () => {
    expect(tierFor(10, true)).toBe("common")
    expect(tierFor(30, true)).toBe("uncommon")
    expect(tierFor(60, true)).toBe("rare")
    expect(tierFor(90, true)).toBe("legendary")
    expect(tierFor(100, true)).toBe("legendary")
  })
})
