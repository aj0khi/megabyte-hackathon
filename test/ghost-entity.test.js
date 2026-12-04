import { createGame } from "@inglorious/engine/test.js"
import { beforeEach, describe, test } from "vitest"

import gameConfig from "@/game.its"
import { loadBestRun, saveBestRun } from "@/ghost/storage"

const ROUND_END = 31 // seconds: past ROUND_SECONDS

describe("ghost", () => {
  beforeEach(() => localStorage.clear())

  test("stays hidden until there is a run to race", () => {
    const game = createGame(gameConfig)

    game.step(10)

    game.check(game.entity("ghost").run === null, "there is no ghost yet")
  })

  test("replays the best run from where it was at each moment", () => {
    saveBestRun({
      score: 5,
      run: [
        [0, 100, 100],
        [1000, 300, 100],
      ],
    })
    const game = createGame(gameConfig)

    game.advance(0.5)

    const [x, , z] = game.entity("ghost").position
    game.check(x > 150 && x < 250, "halfway along its path")
    game.check(z === 100, "on the same line")
  })

  test("a round that beats the best becomes the new ghost", () => {
    const game = createGame(gameConfig)
    game.entity("score").points = 7

    game.hold("ArrowRight", 30).advance(ROUND_END)

    const best = loadBestRun()
    game.check(best?.score === 7, "the new best score is saved")
    game.check((best?.run.length ?? 0) > 10, "with the path that earned it")
    game.check(game.entity("ghost").run !== null, "and it is raced next round")
  })

  test("a worse round leaves the best ghost alone", () => {
    saveBestRun({ score: 99, run: [[0, 1, 1]] })
    const game = createGame(gameConfig)

    game.advance(ROUND_END)

    game.check(loadBestRun()?.score === 99, "the best run is kept")
  })
})
