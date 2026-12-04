import type { AnswerCounts } from "@/edge/scoring"
import { supabase } from "@/supabase"

// Failures resolve to "no data": the game then scores from the hand estimates alone.
export async function fetchAnswerCounts(
  promptId: string,
): Promise<AnswerCounts> {
  if (!supabase) return {}

  const { data, error } = await supabase
    .from("answer_counts")
    .select("answer, count")
    .eq("prompt_id", promptId)
  if (error || !data) return {}

  return Object.fromEntries(
    data.map(({ answer, count }) => [answer, Number(count)]),
  )
}

export async function submitAnswer(
  day: number,
  promptId: string,
  answer: string,
): Promise<boolean> {
  if (!supabase) return false

  const row = { day, prompt_id: promptId, answer }
  const { error } = await supabase
    .from("answers")
    .insert({ ...row, player_id: playerId() })
  if (!error) return true

  // Before the player_id column exists, still record the answer for rarity.
  const retry = await supabase.from("answers").insert(row)
  return !retry.error
}

export async function fetchPlayersToday(day: number): Promise<number | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from("daily_players")
    .select("players")
    .eq("day", day)
    .maybeSingle()
  if (error) return null
  return Number(data?.players ?? 0)
}

const PLAYER_ID_KEY = "edge-case:player-id"

// An anonymous random id per browser: enough to count players once a day,
// without accounts or anything that identifies a person.
export function playerId(): string {
  try {
    const stored = localStorage.getItem(PLAYER_ID_KEY)
    if (stored) return stored
    const id = crypto.randomUUID()
    localStorage.setItem(PLAYER_ID_KEY, id)
    return id
  } catch {
    return crypto.randomUUID()
  }
}
