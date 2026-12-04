import { describe, expect, test } from "vitest"

import { DEPTH_LAYERS, depthFraction, layerFor } from "@/edge/depth"

describe("layerFor", () => {
  test("common answers stay at the surface", () => {
    expect(layerFor(0).name).toBe(DEPTH_LAYERS[0].name)
  })

  test("the rarest answers reach the bottom of the stack", () => {
    expect(layerFor(100).name).toBe(DEPTH_LAYERS.at(-1)!.name)
  })

  test("goes deeper as points rise, never back up", () => {
    const depths = [0, 20, 40, 60, 80, 100].map((points) =>
      DEPTH_LAYERS.indexOf(layerFor(points)),
    )
    expect(depths).toEqual([...depths].sort((a, b) => a - b))
    expect(new Set(depths).size).toBeGreaterThan(3)
  })
})

describe("depthFraction", () => {
  test("puts the probe inside the row of the layer it reached", () => {
    for (const points of [0, 14, 15, 30, 49, 50, 75, 90, 100]) {
      const index = DEPTH_LAYERS.indexOf(layerFor(points))
      const row = depthFraction(points) * DEPTH_LAYERS.length
      expect(row, `${points} points`).toBeGreaterThanOrEqual(index)
      expect(row, `${points} points`).toBeLessThanOrEqual(index + 1)
    }
  })

  test("runs from the surface to the bottom", () => {
    expect(depthFraction(0)).toBe(0)
    expect(depthFraction(100)).toBe(1)
  })
})
