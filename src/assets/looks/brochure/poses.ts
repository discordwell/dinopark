import { Group, type Object3D } from 'three'
import { Cut, instance } from './ink.ts'

// Bake both shells for instant, reversible clip changes, optionally on a common chassis.
export function switchPose(
  first: string,
  second: string,
  build: (changed: boolean) => Cut,
  { root = new Group(), seconds = 1, cast = true }: { root?: Object3D; seconds?: number; cast?: boolean } = {},
) {
  const a = build(false).finish(cast)
  const b = build(true).finish(cast)
  root.add(a, b)
  b.visible = false
  return instance(root, { [first]: 1, [second]: seconds }, (clip) => {
    a.visible = clip !== second
    b.visible = !a.visible
  })
}
