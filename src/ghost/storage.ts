import { decodeGhost, encodeGhost, type GhostRun } from "./recording"

export interface BestRun {
  score: number
  run: GhostRun
}

const STORAGE_KEY = "megabyte:best-run"

export function loadBestRun(): BestRun | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return null

    const { score, ghost } = JSON.parse(stored)
    const run = typeof ghost === "string" ? decodeGhost(ghost) : null
    return typeof score === "number" && run ? { score, run } : null
  } catch {
    // Private browsing or a hand-edited value: play on without a ghost.
    return null
  }
}

export function saveBestRun({ score, run }: BestRun) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ score, ghost: encodeGhost(run) }),
    )
  } catch {
    // Storage full or blocked: losing the ghost must never stop the game.
  }
}
