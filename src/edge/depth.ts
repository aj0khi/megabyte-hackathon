// The rarer the answer, the deeper it digs through the computer:
// from the app everyone sees down to the silicon nobody thinks about.
export interface DepthLayer {
  name: string
  // lowest points that reach this layer
  from: number
}

export const DEPTH_LAYERS: DepthLayer[] = [
  { name: "userland", from: 0 },
  { name: "framework", from: 15 },
  { name: "runtime", from: 30 },
  { name: "kernel", from: 50 },
  { name: "firmware", from: 70 },
  { name: "silicon", from: 90 },
]

export function layerFor(points: number): DepthLayer {
  return DEPTH_LAYERS.findLast(({ from }) => points >= from) ?? DEPTH_LAYERS[0]
}

const MAX_POINTS = 100

// Where the probe stops, from 0 (surface) to 1 (bottom). Layers are drawn as equal
// rows but cover uneven point ranges, so interpolate within the layer reached.
export function depthFraction(points: number): number {
  const layer = layerFor(points)
  const index = DEPTH_LAYERS.indexOf(layer)
  const end = DEPTH_LAYERS[index + 1]?.from ?? MAX_POINTS
  const within = Math.min(1, (points - layer.from) / (end - layer.from))
  return (index + within) / DEPTH_LAYERS.length
}
