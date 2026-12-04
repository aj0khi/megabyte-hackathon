import { decodeGhost, encodeGhost, type GhostRun } from "@/ghost/recording"
import { HIGHER_SCORE_WINS } from "@/ghost/scoring"
import { supabase } from "@/supabase"

export interface OnlineRun {
  playerName: string
  score: number
  run: GhostRun
}

const TABLE = "runs"
const DEFAULT_LIMIT = 3

// Every failure resolves to "no data" rather than throwing:
// venue Wi-Fi dropping mid-demo must never stop the game.
export async function fetchTopRuns(
  limit = DEFAULT_LIMIT,
): Promise<OnlineRun[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from(TABLE)
    .select("player_name, score, ghost")
    .order("score", { ascending: !HIGHER_SCORE_WINS })
    .limit(limit)
  if (error || !data) return []

  return data.flatMap(({ player_name, score, ghost }) => {
    const run = decodeGhost(ghost)
    return run ? [{ playerName: player_name, score, run }] : []
  })
}

export async function submitRun(
  playerName: string,
  score: number,
  run: GhostRun,
): Promise<boolean> {
  if (!supabase) return false

  const { error } = await supabase
    .from(TABLE)
    .insert({ player_name: playerName, score, ghost: encodeGhost(run) })
  return !error
}
