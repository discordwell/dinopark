/**
 * What the animal of a pen does with somebody under the lid of its hatch (R428), drawn only and at its life's size, for he sees it from its feet. A hunter finds him, comes
 * to the lid and puts its nose to the gap; one that knows him since the night (R389) does so too, whatever it eats. Any other that eats plants goes about its day, and its way
 * leads past him: the longest over him, its shadow first. Then each goes back to its own day (running/life.ts), and comes again after a while. The people at its rail look at it
 * and not at him, but for one child. And what of all that is heard down there.
 */
import { WALKS_AT } from '../../assets/looks/brochure/day-pen.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { SoundCue } from '../../contract/view.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { WILD } from '../../core/data/control.ts'
import { drawnScale } from '../../core/data/genes.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { sideOf, xOf, yOf, type FbPen } from '../../core/frontback/park.ts'
import type { Walker } from '../builder/crowd.ts'
import type { AnimalPose } from '../builder/roam.ts'

interface At { readonly x: number; readonly z: number }
/** Metres from a kind's middle to its nose as it has it down at the ground, at life size, and what it does there (read off its model). The longest never has its own so low. */
const NOSE: Readonly<Record<SpeciesId, { readonly metres: number; readonly clip: 'sniff' | 'eat' | 'idle' }>> = {
  velociraptor: { metres: 1.4, clip: 'sniff' }, dilophosaurus: { metres: 2.7, clip: 'sniff' }, tyrannosaurus: { metres: 5.1, clip: 'sniff' },
  gallimimus: { metres: 2.2, clip: 'eat' }, stegosaurus: { metres: 3.8, clip: 'eat' }, triceratops: { metres: 3.6, clip: 'eat' }, diplodocus: { metres: 7, clip: 'idle' },
}
/** Metres from his eyes to the lid's rim, where a nose stops; and from there to the middle of one that goes by, over half its own width. */
const RIM = 1.05, BESIDE = 1.9
/** Half as wide as each stands. */
const HALF: Readonly<Record<SpeciesId, number>> = { velociraptor: 0.3, dilophosaurus: 0.45, tyrannosaurus: 1.2, gallimimus: 0.4, stegosaurus: 1, triceratops: 1.1, diplodocus: 1.6 }
/** Those whose step goes through the ground. */
const HEAVY: ReadonlySet<SpeciesId> = new Set(['tyrannosaurus', 'stegosaurus', 'triceratops', 'diplodocus'])

/*
 * Seconds here are the island's, of which there go 0.4 to one of his while he is down there (core/areas/frontSeat.ts SEAT.pace).
 */
/** Before a hunter has found him, one that knows him, and before any other's way leads to him; how long the first two look at him before they come; how long each stays, and leaves him be till the next time. */
const FINDS = { hunts: 1.4, knows: 1.2, grazes: 0.2 }, LOOKS = 0.8, STAYS = { nose: 5.5, by: 7 }, RESTS = 7
/**
 * Metres off at the most as he puts his head out: from the far end of a pen it would take a minute. He goes down in the dark, and nobody sees that it was elsewhere. A grazer is with him
 * within some ten seconds of his, the longest within thirty.
 */
const FROM = { hunts: 32, grazes: 17, over: 34 }
/** Metres a second: a hunter as it sets out, and as it comes up to him; a grazer on its way, and as it comes to a stand; the longest; and each on its way home. */
const PACE = { sets: 6.5, comes: 4.2, by: 5.8, slows: 2.8, over: 5, home: 5.4 }, NEAR = 7
const TURNS = 3.2
/** Metres along its fence from which one comes past him, and over him. */
const PAST = { by: 6, over: 17 }
/** From one mouthful to the next. */
const CHEWS = 0.75

/** Metres round a pen in which people are at its rail; before the child sees him, and how long it looks before it waves, and waves. */
const RAIL = 26, CHILD = { size: 0.68, sees: 2.4, looks: 2.2, waves: 1.8, within: 60 }

export interface AtLid {
  /** Its pose in `poses`, `seconds` of the island's life on. Gives back what is heard of it, in the area's metres, and how hard it is at the lid in this frame. */
  frame(poses: Map<string, AnimalPose>, pen: FbPen, at: PenWays, seconds: number): { readonly heard: readonly SoundCue[]; readonly knocks: number }
  /** The guests, those at its rail turned to it wherever it is now; and a child of theirs to him. */
  people(guests: readonly Walker[]): readonly Walker[]
  /** He is up again. */
  over(): void
}
interface Leg extends At { /** Which way it looks there; absent: the way it came. */ readonly to?: number; readonly stays: number; readonly clip: AnimalPose['clip']; readonly nose?: true }
interface Going { x: number; z: number; facing: number; what: 'day' | 'looks' | 'goes' | 'stays' | 'home'; t: number; legs: Leg[]; steps: number; did: number }
/** The pen he is in, and since when. */
interface Here { readonly pen: FbPen; readonly hatch: At; t: number; child: At | null }

const turned = (from: number, to: number, most: number): number => { const by = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-most, Math.min(most, by)) }
const isHunter = (s: SpeciesId): boolean => WILD[s].nature === 'hunter' || WILD[s].nature === 'tyrant'

export function createAtLid(): AtLid {
  let g: Going | null = null, here: Here | null = null
  return {
    frame(poses, pen, { hatch, gate }, seconds) {
      const key = `pen:${pen.id}:animal`, own = poses.get(key), heard: SoundCue[] = []
      let knocks = 0
      if (here?.pen.id !== pen.id) { here = { pen, hatch, t: 0, child: null }; g = null }
      here.t += seconds
      // Not at home.
      if (!own) return { heard, knocks }
      const { species } = pen, size = drawnScale(pen.genes), hunts = isHunter(species), over = species === 'diplodocus', noses = (hunts || pen.knows === true) && !over
      const sleeps = ['sleep', 'stunned', 'stunHold'].includes(own.clip)
      const says = (sound: SoundCue['sound'], volume: number, more: Partial<SoundCue> = {}): void => void heard.push({ sound, at: { x: g!.x, y: 1, z: g!.z }, volume, by: species, ...more })
      if (!g) {
        g = { x: own.x, z: own.z, facing: own.facing, what: 'day', t: 0, legs: [], steps: 0, did: 0 }
        const d = Math.hypot(own.x - hatch.x, own.z - hatch.z), most = noses && hunts ? FROM.hunts : over ? FROM.over : FROM.grazes
        if (!sleeps && d > most) Object.assign(g, { x: hatch.x + ((own.x - hatch.x) / d) * most, z: hatch.z + ((own.z - hatch.z) / d) * most, what: 'looks', t: -(hunts ? FINDS.hunts : noses ? FINDS.knows : FINDS.grazes) })
      }
      g.t += seconds
      if (g.what === 'day') {
        Object.assign(g, { x: own.x, z: own.z, facing: own.facing })
        if (sleeps) g.t = 0
        else if (g.t > (hunts ? FINDS.hunts : noses ? FINDS.knows : FINDS.grazes)) { g.what = 'looks'; g.t = 0 }
        if (g.what === 'day') return { heard, knocks }
      }
      const put = (clip: AnimalPose['clip']): void => void poses.set(key, { x: g!.x, z: g!.z, facing: g!.facing, clip, held: true })
      /** One step on the way to a place; true once it is there. */
      const goes = (to: At, pace: number): boolean => {
        const dx = to.x - g!.x, dz = to.z - g!.z, d = Math.hypot(dx, dz), step = pace * seconds
        if (d <= Math.max(step, 0.02)) { g!.x = to.x; g!.z = to.z; return true }
        g!.facing = turned(g!.facing, Math.atan2(dx, dz), TURNS * seconds)
        // It goes the way it looks, and slower while that is not yet where it wants to go.
        const by = step * Math.max(0, Math.cos(Math.atan2(dx, dz) - g!.facing))
        g!.x += (dx / d) * by
        g!.z += (dz / d) * by
        g!.steps += by
        const stride = WALKS_AT[species] * size * 0.8
        if (g!.steps > stride) {
          g!.steps -= stride
          says('animal.step', HEAVY.has(species) ? 1 : 0.6)
          const off = Math.hypot(g!.x - hatch.x, g!.z - hatch.z)
          // The heavy ones he has in his ribs before he hears them, and the lid has it too.
          if (HEAVY.has(species) && off < 14) { says('animal.overhead', 0.9 * (1 - off / 16), { over: 0.5 }); knocks = 0.3 * (1 - off / 14) }
        }
        return false
      }
      if (g.what === 'looks') {
        if (noses) g.facing = turned(g.facing, Math.atan2(hatch.x - g.x, hatch.z - g.z), TURNS * seconds)
        put(g.t < 0 || !noses ? (own.clip === 'walk' ? 'idle' : own.clip) : hunts ? 'listen' : 'idle')
        if (g.t > (noses ? LOOKS : 0)) {
          g.what = 'goes'
          g.legs = noses ? toTheGap(g, hatch, species, size) : pastHim(g, pen, hatch, gate, species, size)
          if (hunts) says(species === 'tyrannosaurus' ? 'animal.breath' : 'animal.seek', 0.9)
        }
      } else if (g.what === 'goes') {
        const leg = g.legs[0]!, left = Math.hypot(leg.x - g.x, leg.z - g.z), k = Math.min(1, left / NEAR), ends = leg.stays > 0 && !over
        const [fast, slow] = noses && hunts ? [PACE.sets, PACE.comes] : over ? [PACE.over, PACE.over] : [PACE.by, PACE.slows]
        if (goes(leg, ends ? slow + (fast - slow) * k : fast)) Object.assign(g, { what: 'stays', t: 0, did: 0 })
        put('walk')
      } else if (g.what === 'stays') {
        const leg = g.legs[0]!
        if (leg.to !== undefined) g.facing = turned(g.facing, leg.to, TURNS * seconds)
        put(leg.stays > 0 ? leg.clip : 'walk')
        // At the lid it breathes in at once, and twice more; and the lid gives a little under its nose.
        if (leg.nose && g.did < 3 && g.t > 0.35 + g.did * 1.7) {
          knocks = g.did === 1 ? 1 : 0.5
          says(hunts ? 'animal.sniff' : 'animal.snort', 1)
          if (g.did === 1) says(hunts ? 'glass.claws' : 'animal.sigh', 0.5, { count: 1 })
          g.did++
        } else if (leg.clip === 'eat' && !leg.nose && g.t > 0.5 + g.did * CHEWS) { says('animal.feed', 0.9); g.did++ }
        if (g.t > leg.stays) { g.legs.shift(); g.what = g.legs.length ? 'goes' : 'home'; g.t = 0 }
      } else {
        if (goes(own, PACE.home)) { g.what = 'day'; g.t = -RESTS }
        put('walk')
      }
      return { heard, knocks }
    },
    people(guests) {
      const h = here, it = g
      if (!h || !it) return guests
      const x0 = xOf(h.pen.corner) * M, z0 = yOf(h.pen.corner) * M, span = sideOf(h.pen) * M
      const atRail = (w: Walker): boolean => w.clip !== undefined && !w.hidden && w.x > x0 - RAIL && w.x < x0 + span + RAIL && w.z > z0 - RAIL && w.z < z0 + span + RAIL
      const far = (w: At): number => Math.hypot(w.x - h.hatch.x, w.z - h.hatch.z)
      // One child at the most, chosen once: the nearest to him that is one, or else the nearest there is, who is small then.
      if (h.child === null && h.t > CHILD.sees * 0.5) { const near = guests.filter((w) => atRail(w) && far(w) < CHILD.within).sort((a, b) => Number(b.size !== undefined) - Number(a.size !== undefined) || far(a) - far(b))[0]; if (near) h.child = { x: near.x, z: near.z } }
      const since = h.t - CHILD.sees
      return guests.map((w) => {
        if (!atRail(w)) return w
        if (h.child && Math.abs(w.x - h.child.x) + Math.abs(w.z - h.child.z) < 0.5) {
          const small = { ...w, size: w.size ?? CHILD.size }
          return since < 0 ? { ...small, clip: 'idle' as const, facing: Math.atan2(it.x - w.x, it.z - w.z) } : { ...small, clip: since > CHILD.looks && since < CHILD.looks + CHILD.waves ? 'wave' as const : 'idle' as const, facing: Math.atan2(h.hatch.x - w.x, h.hatch.z - w.z) }
        }
        return { ...w, facing: Math.atan2(it.x - w.x, it.z - w.z) }
      })
    },
    over() { g = null; here = null },
  }
}

/** Straight to the lid, its nose at the rim. */
function toTheGap(g: At, hatch: At, species: SpeciesId, size: number): Leg[] {
  const { metres, clip } = NOSE[species], dx = g.x - hatch.x, dz = g.z - hatch.z, d = Math.max(0.1, Math.hypot(dx, dz)), off = metres * size + RIM
  return [{ x: hatch.x + (dx / d) * off, z: hatch.z + (dz / d) * off, to: Math.atan2(-dx, -dz), stays: STAYS.nose, clip, nose: true }]
}
/** Along its fence past him, on the pen's side of the lid, with a stop beside it to graze; the longest straight over it, its legs on either side, from where the sun is, so that its shadow comes first. */
function pastHim(g: At, pen: FbPen, hatch: At, gate: At, species: SpeciesId, size: number): Leg[] {
  const long = Math.hypot(hatch.x - gate.x, hatch.z - gate.z), inward = { x: (hatch.x - gate.x) / long, z: (hatch.z - gate.z) / long }, side = { x: -inward.z, z: inward.x }
  const over = species === 'diplodocus', off = over ? 0 : RIM + BESIDE + HALF[species] * size, run = over ? PAST.over : PAST.by
  // At both ends it stays so far off the fences it goes toward: that is where its head and its tail are.
  const x0 = xOf(pen.corner) * M, z0 = yOf(pen.corner) * M, span = sideOf(pen) * M, room = (over ? 12.5 : 5) * size
  const keeps = (v: number, from: number): number => Math.min(from + span - room, Math.max(from + room, v))
  const at = (along: number): At => {
    const x = hatch.x + side.x * along + inward.x * off, z = hatch.z + side.z * along + inward.z * off
    return Math.abs(side.x) > 0.5 ? { x: keeps(x, x0), z } : { x, z: keeps(z, z0) }
  }
  const [sx, , sz] = PLAN_LOOK.kitSun, nearer = (g.x - hatch.x) * side.x + (g.z - hatch.z) * side.z >= 0 ? 1 : -1, sunny = sx * side.x + sz * side.z >= 0 ? 1 : -1
  const goes = (s: number): number => { const a = at(s * run); return Math.hypot(a.x - hatch.x, a.z - hatch.z) }
  const from = over && goes(sunny) > PAST.over * 0.6 ? sunny : nearer, first = at(from * run), beside = at(0), last = at(-from * run)
  return over ? [{ ...first, stays: 0, clip: 'walk' }, { ...last, stays: 2, clip: 'eat' }] : [{ ...first, stays: 0, clip: 'walk' }, { ...beside, stays: STAYS.by, clip: 'eat' }]
}

/**
 * A sound of the pen's as it is heard from under the lid, for the day's engine, which hears by where a thing is on the page (sound/heard.ts onScreen): from the side he has it on, by the way he
 * looks (`yaw`, 0 along +Z, toward +X), and as loud as it is near. `half`: metres from the view's middle to its side.
 */
export function heardUnder(c: SoundCue, eye: At, yaw: number, view: At, half: number): SoundCue {
  if (!c.at) return c
  const dx = c.at.x - eye.x, dz = c.at.z - eye.z, d = Math.hypot(dx, dz), right = d < 0.3 ? 0 : (dz * Math.sin(yaw) - dx * Math.cos(yaw)) / d
  return { ...c, at: { x: view.x + right * half * 0.8, y: c.at.y, z: view.z }, volume: Math.min(1, (c.volume * 1.15) / (1 + (d / 9) ** 1.4)) }
}
