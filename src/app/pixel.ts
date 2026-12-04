import { svg } from "@inglorious/web"

import type { Tier } from "@/edge/tiers"

// Pixel art as data: each string is a row, each character a palette colour, "." is
// empty. Drawn as SVG rects with crispEdges, so sprites stay sharp at any size.
const PALETTE: Record<string, string> = {
  A: "var(--accent)",
  a: "#b8731a",
  P: "var(--text)",
  m: "#5e5a51",
  D: "var(--bg)",
  V: "#b06cff",
}

export type Sprite = readonly string[]

export function pixelSprite(sprite: Sprite, className = "") {
  const width = sprite[0].length
  const height = sprite.length

  return svg`<svg
    class="pixel ${className}"
    viewBox="0 0 ${width} ${height}"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    ${sprite.flatMap((row, y) =>
      [...row].map((key, x) =>
        key === "."
          ? null
          : svg`<rect x=${x} y=${y} width="1" height="1" fill=${PALETTE[key]} />`,
      ),
    )}
  </svg>`
}

// "bit", the mascot: a little drill-bot that digs through the stack.
export const BIT: Sprite = [
  "....AAAA....",
  "...AAAAAA...",
  "..AAPPPPAA..",
  "..APDPPDPA..",
  "..APPPPPPA..",
  "..AAPaaPAA..",
  "...AAAAAA...",
  "....aaaa....",
  ".....mm.....",
  ".....mm.....",
  "......m.....",
  "......m.....",
]

// One icon per depth layer, top to bottom.
export const LAYER_ICONS: Sprite[] = [
  // userland: a window
  [
    "PPPPPPPP",
    "PAPAPmmP",
    "PPPPPPPP",
    "P......P",
    "P.mmm..P",
    "P......P",
    "PPPPPPPP",
    "........",
  ],
  // framework: stacked blocks
  [
    "........",
    "..AAAA..",
    "..AAAA..",
    "PPPPmmmm",
    "PPPPmmmm",
    "mmmmPPPP",
    "mmmmPPPP",
    "........",
  ],
  // runtime: a gear
  [
    "...PP...",
    ".PPPPPP.",
    ".PP..PP.",
    "PP.AA.PP",
    "PP.AA.PP",
    ".PP..PP.",
    ".PPPPPP.",
    "...PP...",
  ],
  // kernel: a core
  [
    "..mmmm..",
    ".mPPPPm.",
    "mPPAAPPm",
    "mPAAAAPm",
    "mPAAAAPm",
    "mPPAAPPm",
    ".mPPPPm.",
    "..mmmm..",
  ],
  // firmware: a chip
  [
    ".m.m.m..",
    "PPPPPPP.",
    "PAAAAAP.",
    "PAaaaAP.",
    "PAAAAAP.",
    "PPPPPPP.",
    ".m.m.m..",
    "........",
  ],
  // silicon: a crystal
  [
    "...AA...",
    "..APPA..",
    ".APPPPA.",
    "APPAAPPA",
    ".AaAAaA.",
    "..AaaA..",
    "...AA...",
    "........",
  ],
]

// What each rarity tier "digs up", shown big on the reveal and as an inventory at the end.
export const FINDS: Record<Tier, Sprite> = {
  // a dull pebble: no valid answer
  none: [
    "..........",
    "..........",
    "...mmmm...",
    "..mmmmmm..",
    ".mmmDmmmm.",
    ".mmmmmmDm.",
    "..mmmmmm..",
    "..........",
  ],
  // a lump of dirt: everyone said it
  common: [
    "..........",
    "...aaaa...",
    "..aaaaaa..",
    ".aaDaaaaa.",
    ".aaaaaDaa.",
    ".aaaaaaaa.",
    "..aaaaaa..",
    "..........",
  ],
  // copper ore
  uncommon: [
    "..........",
    "...mmmm...",
    "..mmammm..",
    ".mmaAammm.",
    ".mmmmmaAm.",
    ".maAmmmmm.",
    "..mmmmmm..",
    "..........",
  ],
  // a gold nugget
  rare: [
    "..........",
    "....AA....",
    "..AAPAAA..",
    ".AAPAAAAa.",
    ".AAAAAAAa.",
    "..AAAAaa..",
    "...aaa....",
    "..........",
  ],
  // a diamond
  legendary: [
    "...PPPP...",
    "..PVVVVP..",
    ".PVVPVVVP.",
    "PVVVVVVVVP",
    ".PVVVVVVP.",
    "..PVVVVP..",
    "...PVVP...",
    "....PP....",
  ],
}

export const SPEAKER_ON: Sprite = [
  "....P...",
  "...PP.P.",
  "PPPPP..P",
  "PPPPP.P.",
  "PPPPP..P",
  "...PP.P.",
  "....P...",
]

export const SPEAKER_OFF: Sprite = [
  "....P...",
  "...PP...",
  "PPPPP.m.",
  "PPPPP..m",
  "PPPPP.m.",
  "...PP...",
  "....P...",
]

export const FLAME: Sprite = [
  "...A....",
  "...AA...",
  "..AAA.A.",
  ".AAPAAA.",
  ".APPPAA.",
  "AAPPPPAA",
  ".AAPPAA.",
  "..AAAA..",
]

// A cross-section of the ground for the intro: one band per depth layer, dithered
// with a fixed pseudo-random pattern so it looks hand-placed but never changes.
export function strataSprite(width: number, bandHeight: number): Sprite {
  const bands = ["m", "a", "m", "a", "A", "V"]
  const rows: string[] = []
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

  bands.forEach((key, band) => {
    for (let y = 0; y < bandHeight; y++) {
      let row = ""
      for (let x = 0; x < width; x++) {
        const speckle = random() < 0.12 + band * 0.03
        row += speckle ? (band % 2 ? "m" : "a") : random() < 0.08 ? "D" : key
      }
      rows.push(row)
    }
  })
  return rows
}
