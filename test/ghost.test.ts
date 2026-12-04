import { describe, expect, test } from "vitest"

import {
  createRecorder,
  decodeGhost,
  encodeGhost,
  positionAt,
} from "@/ghost/recording"

describe("createRecorder", () => {
  test("keeps one sample per interval, however often it is called", () => {
    const recorder = createRecorder(50)

    for (let t = 0; t <= 200; t += 10) recorder.record(t, t, t * 2)

    expect(recorder.samples().map(([t]) => t)).toEqual([0, 50, 100, 150, 200])
  })

  test("rounds positions to whole pixels to keep runs small", () => {
    const recorder = createRecorder(50)

    recorder.record(0, 10.4, 20.6)

    expect(recorder.samples()).toEqual([[0, 10, 21]])
  })

  test("returns a copy, so a saved run can't change while recording goes on", () => {
    const recorder = createRecorder(50)
    recorder.record(0, 1, 1)

    const saved = recorder.samples()
    recorder.record(100, 2, 2)

    expect(saved).toHaveLength(1)
  })
})

describe("positionAt", () => {
  const run = [
    [0, 0, 0],
    [100, 100, 200],
  ] as const

  test("interpolates between samples for smooth playback", () => {
    expect(positionAt(run, 50)).toEqual([50, 100])
  })

  test("holds the first position before the run starts", () => {
    expect(positionAt(run, -10)).toEqual([0, 0])
  })

  test("holds the last position after the run ends", () => {
    expect(positionAt(run, 999)).toEqual([100, 200])
  })

  test("returns null for an empty run", () => {
    expect(positionAt([], 0)).toBeNull()
  })
})

describe("encodeGhost / decodeGhost", () => {
  test("round-trips a run through a URL-safe string", () => {
    const run: [number, number, number][] = [
      [0, 400, 300],
      [50, 410, 290],
      [100, 425, 270],
    ]

    const encoded = encodeGhost(run)

    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decodeGhost(encoded)).toEqual(run)
  })

  test("a 60 second run fits comfortably in a link", () => {
    const recorder = createRecorder(50)
    for (let t = 0; t <= 60_000; t += 16) {
      recorder.record(
        t,
        400 + Math.sin(t / 500) * 300,
        300 + Math.cos(t / 700) * 250,
      )
    }

    expect(encodeGhost(recorder.samples()).length).toBeLessThan(16_000)
  })

  test("rejects garbage instead of crashing the game", () => {
    expect(decodeGhost("not-a-ghost!!")).toBeNull()
    expect(decodeGhost("")).toBeNull()
    expect(decodeGhost(encodeURIComponent("[1,2]"))).toBeNull()
  })
})
