import { beforeEach, describe, expect, test } from "vitest"

import { appendSample } from "@/ghost/recording"
import { ghostFromUrl, shareUrl } from "@/ghost/share"
import { loadBestRun, saveBestRun } from "@/ghost/storage"

const run: [number, number, number][] = [
  [0, 400, 300],
  [50, 410, 290],
]

describe("appendSample", () => {
  test("adds a sample only once per interval, so it can live in plain entity data", () => {
    const samples: [number, number, number][] = []

    for (let t = 0; t <= 100; t += 10) appendSample(samples, t, t, t, 50)

    expect(samples.map(([t]) => t)).toEqual([0, 50, 100])
  })
})

describe("best run storage", () => {
  beforeEach(() => localStorage.clear())

  test("is empty on a first visit", () => {
    expect(loadBestRun()).toBeNull()
  })

  test("remembers the best run and its score across visits", () => {
    saveBestRun({ score: 12, run })

    expect(loadBestRun()).toEqual({ score: 12, run })
  })

  test("ignores corrupted storage instead of crashing", () => {
    localStorage.setItem("megabyte:best-run", "{not json")

    expect(loadBestRun()).toBeNull()
  })
})

describe("share links", () => {
  test("a shared link carries the ghost back into the game", () => {
    const url = shareUrl("https://example.com/play", run)

    expect(ghostFromUrl(url)).toEqual(run)
  })

  test("a page without a ghost has none", () => {
    expect(ghostFromUrl("https://example.com/")).toBeNull()
  })
})
