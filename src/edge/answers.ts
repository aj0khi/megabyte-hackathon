import type { Prompt } from "./prompts"

// People type "Node.JS", "node js" and "nodejs" for the same thing. Keep + and #
// because they carry meaning in names like C++ and C#.
export function normalize(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s.\-_'"`]/g, "")
}

export function matchAnswer(prompt: Prompt, typed: string): string | null {
  const wanted = normalize(stripPrefixes(prompt, typed))
  if (!wanted) return null

  for (const [answer, aliases] of Object.entries(prompt.answers)) {
    if (
      [answer, ...aliases].some((spelling) => normalize(spelling) === wanted)
    ) {
      return answer
    }
  }
  return null
}

// Autocorrect: when a typed answer isn't on the list, accept the one valid answer
// it is a typo of. Short words and numbers are never corrected, because there one
// letter or digit is a different, valid answer ("c"/"r", 404/405).
const MIN_LENGTH_TO_CORRECT = 4
const LONG_WORD = 7

export function correctAnswer(prompt: Prompt, typed: string): string | null {
  const exact = matchAnswer(prompt, typed)
  if (exact) return exact

  const wanted = normalize(stripPrefixes(prompt, typed))
  if (wanted.length < MIN_LENGTH_TO_CORRECT || /^\d+$/.test(wanted)) return null

  const maxEdits = wanted.length >= LONG_WORD ? 2 : 1
  let best: string | null = null
  let bestDistance = Infinity
  let isTie = false

  for (const [answer, aliases] of Object.entries(prompt.answers)) {
    const distance = Math.min(
      ...[answer, ...aliases].map((spelling) =>
        editDistance(wanted, normalize(spelling)),
      ),
    )
    if (distance < bestDistance) {
      best = answer
      bestDistance = distance
      isTie = false
    } else if (distance === bestDistance && answer !== best) {
      isTie = true
    }
  }

  return bestDistance <= maxEdits && !isTie ? best : null
}

function stripPrefixes(prompt: Prompt, typed: string) {
  let text = typed.trim().toLowerCase()
  for (const prefix of prompt.ignorePrefixes ?? []) {
    if (text.startsWith(prefix)) text = text.slice(prefix.length)
  }
  return text
}

// Optimal string alignment distance: insertions, deletions, substitutions and
// swapped neighbours ("pyhton") each cost one edit.
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) =>
      i === 0 ? j : j === 0 ? i : 0,
    ),
  )

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost,
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
      }
    }
  }
  return rows[a.length][b.length]
}
