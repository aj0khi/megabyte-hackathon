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
  let text = typed.trim().toLowerCase()
  for (const prefix of prompt.ignorePrefixes ?? []) {
    if (text.startsWith(prefix)) text = text.slice(prefix.length)
  }

  const wanted = normalize(text)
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
