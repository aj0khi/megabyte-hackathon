import type { Handler, Render, UpdateHandler } from "@inglorious/engine"
import type { CircleEntity } from "@inglorious/renderer-2d/shapes/circle.js"
import type { Vector3 } from "@inglorious/utils/vector.js"

import type { GhostSample } from "../src/ghost/recording"

export interface GhostEntity extends CircleEntity {
  position: Vector3
  // undefined: not loaded yet; null: nothing to race
  run?: GhostSample[] | null
  recording: GhostSample[]
  elapsedMs: number
}

export type GhostType = {
  render: Render<GhostEntity>
  update: UpdateHandler<GhostEntity>
  roundStart: Handler<GhostEntity>
  roundOver: Handler<GhostEntity>
}
