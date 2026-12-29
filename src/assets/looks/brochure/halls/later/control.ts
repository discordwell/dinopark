import { Group } from 'three'
import { LATER, type LaterId } from '../../../../../core/data/laterHalls.ts'

/** The place of what is done by hand in a room, its front +Z: his hand is at `hand.high` over the floor and `hand.out` before it. */
export function control(id: LaterId): Group {
  const root = new Group(), { at, turn } = LATER[id].work!
  root.position.set(at.x, 0, at.z)
  root.rotation.y = turn
  return root
}
