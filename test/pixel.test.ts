import { describe, expect, test } from "vitest"

import { BIT, LAYER_ICONS } from "@/app/pixel"
import { DEPTH_LAYERS } from "@/edge/depth"

const sprites = {
  BIT,
  ...Object.fromEntries(LAYER_ICONS.map((s, i) => [i, s])),
}

describe("pixel sprites", () => {
  test.each(Object.entries(sprites))(
    "%s is a clean rectangle of known colours",
    (_, sprite) => {
      const widths = new Set(sprite.map((row) => row.length))
      expect(widths.size).toBe(1)
      expect(sprite.join("")).toMatch(/^[.APamD]+$/)
    },
  )

  test("every depth layer has an icon", () => {
    expect(LAYER_ICONS).toHaveLength(DEPTH_LAYERS.length)
  })
})
