import { decodeGhost, encodeGhost, type GhostRun } from "./recording"

const HASH_KEY = "ghost"

// The ghost travels in the hash, which browsers never send to the server,
// so links work on any static host and stay out of server logs.
export function shareUrl(pageUrl: string, run: GhostRun): string {
  const url = new URL(pageUrl)
  url.hash = `${HASH_KEY}=${encodeGhost(run)}`
  return url.toString()
}

export function ghostFromUrl(pageUrl: string) {
  const hash = new URL(pageUrl).hash.slice(1)
  const encoded = new URLSearchParams(hash).get(HASH_KEY)
  return encoded ? decodeGhost(encoded) : null
}
