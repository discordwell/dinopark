/**
 * Who is below, seen through a tunnel's roof: a keeper and his cart (staffway.ts), each at its true place under the grass. They are drawn in a group of their own that is
 * pressed as the tunnel's inside is (looks/brochure/staffway/under.ts), and so stand before its far wall and go under its arches and panes.
 */
import { Group, type Object3D } from 'three'
import { PRESS } from '../../assets/looks/brochure/staffway/index.ts'
import type { EntityView } from '../../contract/view.ts'
import { createEntityLayer } from '../render/entities.ts'

/** What stands under the grass, and all else. */
export function apart(entities: readonly EntityView[]): { readonly above: EntityView[]; readonly below: EntityView[] } {
  const above: EntityView[] = [], below: EntityView[] = []
  for (const e of entities) (e.at.y < -1 ? below : above).push(e)
  return { above, below }
}

export function createBelow(parent: Object3D): { draw(below: readonly EntityView[]): void; dispose(): void } {
  const root = new Group(), layer = createEntityLayer(root)
  root.name = 'below'
  root.matrixAutoUpdate = false
  root.matrix.copy(PRESS)
  parent.add(root)
  return { draw: (below) => layer.sync(below), dispose() { layer.dispose(); root.removeFromParent() } }
}
