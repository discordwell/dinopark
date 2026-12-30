/**
 * Unit `shell`. Sound sixteen (R188 (2); 09 sections 2 and 3.1: "hooves and claws overhead"):
 * what is heard of the surface from below, under prototype 1's room (scene `below`). Pure, a clock of its own, as prowl.ts
 * is: each animal walking within ROOM_SOUND.overhead.metres of you is heard a step at a time while it
 * moves. The engine plays what it says (engine.ts).
 */
import { ROOM_SOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeardAnimal } from './scene.ts'

/** Where you are below: in the room or a tunnel. */
export interface Below {
  readonly inRoom: boolean
  /** R354: an area's own hall, with a sound of its own in place of the hum. */
  readonly quiet?: true
  /** R371: the last sensor's quiet: nor are feet heard overhead. */
  readonly still?: true
}

export interface BelowHeard {
  /** Each step heard overhead now: its animal. */
  readonly steps: readonly HeardAnimal[]
}

const apart = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.z - b.z)

export function createBelow(): { update(below: Below, player: Vec2, animals: readonly HeardAnimal[], now: number): BelowHeard } {
  const last = new Map<string, { readonly at: Vec2; readonly t: number }>()
  return {
    update(below, player, animals, now) {
      const O = ROOM_SOUND.overhead
      const steps: HeardAnimal[] = []
      if (below.still !== true) for (const a of animals) {
        if (!a.key || a.stunned !== undefined || apart(a.at, player) > O.metres) continue
        const was = last.get(a.key)
        if (!was) {
          last.set(a.key, { at: a.at, t: now })
          continue
        }
        if (now - was.t < O.stepSeconds || apart(a.at, was.at) < O.movedMetres) continue
        steps.push(a)
        last.set(a.key, { at: a.at, t: now })
      }
      return { steps }
    },
  }
}
