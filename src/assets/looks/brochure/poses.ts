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

// Mutually exclusive building interiors. Only the active shell is drawn.
// The first key is the safe fallback for an unposed catalogue instance.
export function shells(states: Record<string, Object3D>, lengths: Record<string, number> = {}, pose?: (clip: string, seconds: number) => void) {
  const root = new Group()
  const names = Object.keys(states)
  const parts = [...new Set(Object.values(states))]
  root.add(...parts)
  const select = (clip: string, t: number) => {
    const selected = Object.hasOwn(states, clip) ? states[clip] : parts[0]
    for (const part of parts) part.visible = part === selected
    pose?.(clip, t)
  }
  select(names[0]!, 0)
  return instance(root, Object.fromEntries(names.map(key => [key, lengths[key] ?? 1])), select)
}
