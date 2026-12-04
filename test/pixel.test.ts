import { describe, expect, test } from "vitest"

import {
  BIT,
  FINDS,
  FLAME,
  LAYER_ICONS,
  SPEAKER_OFF,
  SPEAKER_ON,
  strataSprite,
} from "@/app/pixel"
import { DEPTH_LAYERS } from "@/edge/depth"

const sprites = {
  BIT,
  FLAME,
  SPEAKER_ON,
  SPEAKER_OFF,
  strata: strataSprite(48, 2),
  ...FINDS,
  ...Object.fromEntries(LAYER_ICONS.map((s, i) => [i, s])),
}

describe("pixel sprites", () => {
  test.each(Object.entries(sprites))(
    "%s is a clean rectangle of known colours",
    (_, sprite) => {
      const widths = new Set(sprite.map((row) => row.length))
      expect(widths.size).toBe(1)
      expect(sprite.join("")).toMatch(/^[.APamDV]+$/)
    },
  )

  test("the strata has one band per depth layer", () => {
    expect(strataSprite(10, 3)).toHaveLength(DEPTH_LAYERS.length * 3)
  })

  test("every depth layer has an icon", () => {
    expect(LAYER_ICONS).toHaveLength(DEPTH_LAYERS.length)
  })
})
