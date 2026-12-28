/**
 * Unit `shell`. Sound sixteen (R188 (2); 09 sections 2 and 3.1: "hooves and claws overhead", "a rumble through the steel"):
 * what is heard of the surface from below, under prototype 1's room (scene `below`). Pure, a clock of its own, as prowl.ts
 * is: each animal walking within ROOM_SOUND.overhead.metres of you is heard a step at a time while it moves; at a hatch, each
 * animal standing over it is heard through the steel for as long as it stands there, and nothing when none does (a player
 * listens at the gap to decide). The engine plays what it says (engine.ts).
 */
import { ROOM_SOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeardAnimal } from './scene.ts'

/** Where you are below: in the room or a tunnel, and the hatches over the tunnels' ladders (world x, z). */
export interface Below {
  readonly inRoom: boolean
  /** R354: an area's own hall, with a sound of its own in place of the hum. */
  readonly quiet?: true
  /** R371: the last sensor's quiet: nor are feet heard overhead. */
  readonly still?: true
  readonly hatches: readonly Vec2[]
}

export interface BelowHeard {
  /** Each step heard overhead now: its animal. */
  readonly steps: readonly HeardAnimal[]
  /** Each animal standing over the hatch you are at, by its key. */
  readonly atHatch: readonly HeardAnimal[]
}

const apart = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.z - b.z)

export function createBelow(): { update(below: Below, player: Vec2, animals: readonly HeardAnimal[], now: number): BelowHeard } {
  const last = new Map<string, { readonly at: Vec2; readonly t: number }>()
  return {
    update(below, player, animals, now) {
      const O = ROOM_SOUND.overhead
      const R = ROOM_SOUND.rumble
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
      const hatch = below.hatches.find((h) => apart(h, player) <= R.hatchMetres)
      const atHatch = hatch ? animals.filter((a) => a.key && a.stunned === undefined && apart(a.at, hatch) <= R.animalMetres) : []
      return { steps, atHatch }
    },
  }
}
