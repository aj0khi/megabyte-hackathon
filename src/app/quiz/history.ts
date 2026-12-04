// Totals per UTC day, kept in the browser for streaks and "already played today".
export type History = Record<number, number>

const STORAGE_KEY = "edge-case:history"

export function loadHistory(): History {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}")
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

export function saveDay(day: number, total: number) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...loadHistory(), [day]: total }),
    )
  } catch {
    // Blocked storage only costs the streak, never the game.
  }
}

// Consecutive days played, ending today (or yesterday, so a streak isn't lost before you play).
export function streak(history: History, today: number): number {
  let day = history[today] !== undefined ? today : today - 1
  let count = 0
  while (history[day] !== undefined) {
    count++
    day--
  }
  return count
}
