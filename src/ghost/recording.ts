// A ghost run is a list of [timeMs, x, z] samples: the player's path on the ground plane.
export type GhostSample = readonly [timeMs: number, x: number, z: number]
export type GhostRun = readonly GhostSample[]

const FORMAT_PREFIX = "g1_"
const BASE36 = 36
const VALUES_PER_SAMPLE = 3
const SIGNED_BASE36 = /^-?[0-9a-z]+$/

// Positions are sampled at a fixed interval rather than every frame, because frame
// timing varies between devices; playback interpolates between samples instead.
export function createRecorder(intervalMs: number) {
  const samples: GhostSample[] = []

  return {
    record(timeMs: number, x: number, z: number) {
      appendSample(samples, timeMs, x, z, intervalMs)
    },

    samples(): GhostSample[] {
      return [...samples]
    },
  }
}

// The same rule as createRecorder, on a plain array, so it can live in a store entity.
export function appendSample(
  samples: GhostSample[],
  timeMs: number,
  x: number,
  z: number,
  intervalMs: number,
) {
  const last = samples.at(-1)
  if (last && timeMs - last[0] < intervalMs) return
  samples.push([Math.round(timeMs), Math.round(x), Math.round(z)])
}

export function positionAt(
  run: GhostRun,
  timeMs: number,
): [x: number, z: number] | null {
  const first = run[0]
  const last = run.at(-1)
  if (!first || !last) return null
  if (timeMs <= first[0]) return [first[1], first[2]]
  if (timeMs >= last[0]) return [last[1], last[2]]

  const nextIndex = run.findIndex(([t]) => t > timeMs)
  const [t0, x0, z0] = run[nextIndex - 1]
  const [t1, x1, z1] = run[nextIndex]
  const progress = (timeMs - t0) / (t1 - t0)
  return [x0 + (x1 - x0) * progress, z0 + (z1 - z0) * progress]
}

// Delta encoding keeps numbers tiny (a step is a few pixels), and base36 with "_"
// separators stays URL-safe without needing encodeURIComponent.
export function encodeGhost(run: GhostRun): string {
  let previous: GhostSample = [0, 0, 0]
  const values: number[] = []

  for (const sample of run) {
    values.push(
      sample[0] - previous[0],
      sample[1] - previous[1],
      sample[2] - previous[2],
    )
    previous = sample
  }

  return FORMAT_PREFIX + values.map((value) => value.toString(BASE36)).join("_")
}

// Links can be hand-edited or truncated, so anything malformed becomes null
// and the game simply runs without that ghost.
export function decodeGhost(encoded: string): GhostSample[] | null {
  if (!encoded.startsWith(FORMAT_PREFIX)) return null

  const parts = encoded.slice(FORMAT_PREFIX.length).split("_")
  if (parts.length % VALUES_PER_SAMPLE !== 0) return null
  if (!parts.every((part) => SIGNED_BASE36.test(part))) return null

  const deltas = parts.map((part) => parseInt(part, BASE36))
  const run: GhostSample[] = []
  let [t, x, z] = [0, 0, 0]

  for (let i = 0; i < deltas.length; i += VALUES_PER_SAMPLE) {
    t += deltas[i]
    x += deltas[i + 1]
    z += deltas[i + 2]
    run.push([t, x, z])
  }

  return run
}
