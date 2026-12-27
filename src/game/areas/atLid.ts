/**
 * What the animal of a pen does with somebody under the lid of its hatch (R428), drawn only and at its life's size, for he sees it from its feet. A hunter finds him, comes
 * to the lid and puts its nose to the gap; one that knows him since the night (R389) does so too, whatever it eats. Any other that eats plants goes about its day, and its way
 * leads past him: the longest over him. Then each goes back to its own day (running/life.ts), and comes again after a while.
 */
import { WALKS_AT } from '../../assets/looks/brochure/day-pen.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { SoundCue } from '../../contract/view.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { WILD } from '../../core/data/control.ts'
import { drawnScale } from '../../core/data/genes.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { sideOf, xOf, yOf, type FbPen } from '../../core/frontback/park.ts'
import type { AnimalPose } from '../builder/roam.ts'

/** Metres from a kind's middle to its nose as it has it down at the ground, at life size, and what it does there (read off its model). The longest never has its own so low. */
const NOSE: Readonly<Record<SpeciesId, { readonly metres: number; readonly clip: 'sniff' | 'eat' | 'idle' }>> = {
  velociraptor: { metres: 1.4, clip: 'sniff' }, dilophosaurus: { metres: 2.7, clip: 'sniff' }, tyrannosaurus: { metres: 5.1, clip: 'sniff' },
  gallimimus: { metres: 2.2, clip: 'eat' }, stegosaurus: { metres: 3.8, clip: 'eat' }, triceratops: { metres: 3.6, clip: 'eat' }, diplodocus: { metres: 7, clip: 'idle' },
}
/** Metres from his eyes to the lid's rim, where a nose stops; and from there to the middle of one that goes by, over half its own width. */
const RIM = 1.05, BESIDE = 1.9
/** Half as wide as each stands. */
const HALF: Readonly<Record<SpeciesId, number>> = { velociraptor: 0.3, dilophosaurus: 0.45, tyrannosaurus: 1.2, gallimimus: 0.4, stegosaurus: 1, triceratops: 1.1, diplodocus: 1.6 }
/** Seconds of the island's life before it has found him, or its way leads to him; how long it looks before it comes, stays, and leaves him be till the next time. */
const FINDS = { hunts: 1.6, knows: 2.4, grazes: 2 }, LOOKS = 0.9, STAYS = { nose: 5.5, by: 6 }, RESTS = 13
/** Metres a second of the island's life, which goes slower while he is down there: as it comes up to him, a hunter and any other; and the most from the far end of its pen, whence it is to be here within so many seconds. */
const COMES = 4.6, AMBLES = 3.4, MOST = 13, WITHIN = 5, NEAR = 9
const TURNS = 3.2
/** Metres along its fence from which one comes past him, and over him. */
const PAST = { by: 11, over: 17 }

export interface AtLid {
  /** Its pose in `poses`, `seconds` of the island's life on. Gives back what is heard of it, in the area's metres, and how hard it is at the lid in this frame. */
  frame(poses: Map<string, AnimalPose>, pen: FbPen, at: PenWays, seconds: number): { readonly heard: readonly SoundCue[]; readonly knocks: number }
  /** He is up again. */
  over(): void
}
interface Leg { readonly x: number; readonly z: number; /** Which way it looks there; absent: the way it came. */ readonly to?: number; readonly stays: number; readonly clip: AnimalPose['clip']; readonly nose?: true }
interface Going { x: number; z: number; facing: number; what: 'day' | 'looks' | 'goes' | 'stays' | 'home'; t: number; legs: Leg[]; pace: number; steps: number; knocks: number }

const turned = (from: number, to: number, most: number): number => { const by = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-most, Math.min(most, by)) }

export function createAtLid(): AtLid {
  let g: Going | null = null, of = -1
  return {
    frame(poses, pen, { hatch, gate }, seconds) {
      const key = `pen:${pen.id}:animal`, own = poses.get(key), heard: SoundCue[] = []
      let knocks = 0
      // Asleep, or not at home.
      if (!own) return { heard, knocks }
      if (of !== pen.id || !g) { of = pen.id; g = { x: own.x, z: own.z, facing: own.facing, what: 'day', t: 0, legs: [], pace: AMBLES, steps: 0, knocks: 0 } }
      const { species } = pen, size = drawnScale(pen.genes), nature = WILD[species].nature, hunts = nature === 'hunter' || nature === 'tyrant', noses = (hunts || pen.knows === true) && species !== 'diplodocus'
      const sleeps = ['sleep', 'stunned', 'stunHold'].includes(own.clip)
      const says = (sound: SoundCue['sound'], volume: number, more: Partial<SoundCue> = {}): void => void heard.push({ sound, at: { x: g!.x, y: 1, z: g!.z }, volume, by: species, ...more })
      g.t += seconds
      const toHim = Math.atan2(hatch.x - g.x, hatch.z - g.z)
      if (g.what === 'day') {
        Object.assign(g, { x: own.x, z: own.z, facing: own.facing })
        if (sleeps) g.t = 0
        else if (g.t > (hunts ? FINDS.hunts : noses ? FINDS.knows : FINDS.grazes)) {
          g.what = 'looks'
          g.t = 0
          g.legs = noses ? toTheGap(g, hatch, species, size) : pastHim(g, pen, hatch, gate, species, size)
          if (hunts) says(species === 'tyrannosaurus' ? 'animal.breath' : 'animal.seek', 0.8)
        }
        return { heard, knocks }
      }
      const put = (clip: AnimalPose['clip']): void => void poses.set(key, { x: g!.x, z: g!.z, facing: g!.facing, clip, held: true })
      /** One step on the way to a place; true once it is there. */
      const goes = (x: number, z: number, pace: number): boolean => {
        const dx = x - g!.x, dz = z - g!.z, d = Math.hypot(dx, dz), step = pace * seconds
        if (d <= Math.max(step, 0.02)) { g!.x = x; g!.z = z; return true }
        g!.facing = turned(g!.facing, Math.atan2(dx, dz), TURNS * seconds)
        // It goes the way it looks, and slower while that is not yet where it wants to go.
        const k = Math.max(0, Math.cos(Math.atan2(dx, dz) - g!.facing)), by = step * k
        g!.x += (dx / d) * by
        g!.z += (dz / d) * by
        g!.steps += by
        const stride = WALKS_AT[species] * size * 0.8
        if (g!.steps > stride) { g!.steps -= stride; says('animal.step', 0.7) }
        return false
      }
      if (g.what === 'looks') {
        g.facing = noses ? turned(g.facing, toHim, TURNS * seconds) : g.facing
        put(noses ? (hunts ? 'listen' : 'idle') : own.clip === 'walk' ? 'idle' : own.clip)
        if (g.t > LOOKS) { g.what = 'goes'; g.pace = Math.hypot(g.legs[0]!.x - g.x, g.legs[0]!.z - g.z) / WITHIN }
      } else if (g.what === 'goes') {
        const leg = g.legs[0]!, left = Math.hypot(leg.x - g.x, leg.z - g.z), ease = noses && hunts ? COMES : AMBLES
        g.pace = Math.max(ease, Math.min(MOST, g.pace, left > NEAR ? Infinity : ease + (left / NEAR) * (MOST - ease)))
        put('walk')
        if (goes(leg.x, leg.z, g.pace)) { g.what = 'stays'; g.t = 0; g.knocks = 0 }
      } else if (g.what === 'stays') {
        const leg = g.legs[0]!
        if (leg.to !== undefined) g.facing = turned(g.facing, leg.to, TURNS * seconds)
        put(leg.stays > 0 ? leg.clip : 'walk')
        // At the lid it breathes in at once, and once more; and the lid gives a little under it.
        if (leg.nose && g.t > 0.35 + g.knocks * 1.7 && g.knocks < 3) {
          knocks = g.knocks === 1 ? 1 : 0.5
          says(hunts ? 'animal.sniff' : 'animal.snort', 1)
          if (g.knocks === 1) says(hunts ? 'glass.claws' : 'animal.sigh', 0.5, { count: 1 })
          g.knocks++
        }
        if (g.t > leg.stays) { g.legs.shift(); g.what = g.legs.length ? 'goes' : 'home'; g.t = 0 }
      } else {
        put('walk')
        if (goes(own.x, own.z, AMBLES * 1.6)) { g.what = 'day'; g.t = -RESTS }
      }
      return { heard, knocks }
    },
    over() { g = null; of = -1 },
  }
}

/** Straight to the lid, its nose at the rim. */
function toTheGap(g: Pick<Going, 'x' | 'z'>, hatch: { readonly x: number; readonly z: number }, species: SpeciesId, size: number): Leg[] {
  const { metres, clip } = NOSE[species], dx = g.x - hatch.x, dz = g.z - hatch.z, d = Math.max(0.1, Math.hypot(dx, dz)), off = metres * size + RIM
  return [{ x: hatch.x + (dx / d) * off, z: hatch.z + (dz / d) * off, to: Math.atan2(-dx, -dz), stays: STAYS.nose, clip, nose: true }]
}
/** Along its fence past him, on the pen's side of the lid, with a stop beside it to graze; the longest straight over it, its legs on either side. */
function pastHim(g: Pick<Going, 'x' | 'z'>, pen: FbPen, hatch: { readonly x: number; readonly z: number }, gate: { readonly x: number; readonly z: number }, species: SpeciesId, size: number): Leg[] {
  const long = Math.hypot(hatch.x - gate.x, hatch.z - gate.z), inward = { x: (hatch.x - gate.x) / long, z: (hatch.z - gate.z) / long }, side = { x: -inward.z, z: inward.x }
  const over = species === 'diplodocus', off = over ? 0 : RIM + BESIDE + HALF[species] * size, run = over ? PAST.over : PAST.by
  // At both ends it stays so far off the fences it goes toward: that is where its head and its tail are.
  const x0 = xOf(pen.corner) * M, z0 = yOf(pen.corner) * M, span = sideOf(pen) * M, room = (over ? 12.5 : 5) * size
  const keeps = (v: number, from: number): number => Math.min(from + span - room, Math.max(from + room, v))
  const at = (along: number): { x: number; z: number } => {
    const x = hatch.x + side.x * along + inward.x * off, z = hatch.z + side.z * along + inward.z * off
    return Math.abs(side.x) > 0.5 ? { x: keeps(x, x0), z } : { x, z: keeps(z, z0) }
  }
  const from = (g.x - hatch.x) * side.x + (g.z - hatch.z) * side.z >= 0 ? 1 : -1, first = at(from * run), beside = at(0), last = at(-from * run)
  return [{ ...first, stays: 0, clip: 'walk' }, ...(over ? [] : [{ ...beside, stays: STAYS.by, clip: 'eat' as const }]), { ...last, stays: over ? 2 : 0, clip: over ? 'eat' : 'walk' }]
}
