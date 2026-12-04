import { svg } from "@inglorious/web"

// Pixel art as data: each string is a row, each character a palette colour, "." is
// empty. Drawn as SVG rects with crispEdges, so sprites stay sharp at any size.
const PALETTE: Record<string, string> = {
  A: "var(--accent)",
  a: "#b8731a",
  P: "var(--text)",
  m: "#5e5a51",
  D: "var(--bg)",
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
