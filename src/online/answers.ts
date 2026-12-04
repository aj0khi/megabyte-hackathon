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

  const { error } = await supabase
    .from("answers")
    .insert({ day, prompt_id: promptId, answer })
  return !error
}
