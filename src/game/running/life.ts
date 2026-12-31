/**
 * How the zoo's animals live in their pens while it runs (R270), drawn only: no rule reads it. Each has its own day: it
 * grazes or prowls, drinks at its pool, rests by its trees, comes over when a crowd stands at its platform and calls to
 * them, trots to its rack when the keepers bring the feed, walks up and down its back fence when nobody does, looks out over
 * its fence while it is the next to go for it, calls over the rail to another of its kind that it can see and is answered (R387), and sleeps through the night. What it is about is said on its card, so what a player reads is what he sees it do.
 */
import { habitatPlaces } from '../../assets/looks/brochure/assets/ground.exhibit.ts'
import { inProfile, turnsAt } from '../../assets/looks/brochure/day-pen.ts'
import { assetSpec, type ClipName } from '../../contract/asset-names.ts'
import { along } from '../../core/data/genes.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { WILD } from '../../core/data/control.ts'
import type { SceneryKind } from '../../core/data/scenery.ts'
import { SPECIES } from '../../core/data/species.ts'
import { kinOf } from '../../core/frontback/looksOver.ts'
import { penById, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { furnitureOf, railOf } from '../../core/frontback/scenery.ts'
import { lightNow } from '../../core/running/light.ts'
import { sightsIn } from '../../core/running/sights.ts'
import type { Run } from '../../core/running/state.ts'
import { createRng, type Rng } from '../../core/rng.ts'
import type { Doing } from '../../core/view/runView.ts'
import { createAtGlass, type GlassNow, type Knock } from './atGlass.ts'
import { createBeside, type Cry } from './besideTrain.ts'
import type { TrainNow } from './coasterHand.ts'
import { cellCentre } from '../builder/fbScene.ts'
import type { AnimalPose } from '../builder/roam.ts'

export interface Life {
  /** Everyone `seconds` of the zoo's life on. `trains`: those that run now, the empty one by the page's own time (`page`). `over`: whom THREAT names, while they can go for their fence at any hour. `him`: where the player stands among them on his own feet (R444), in the site's metres; they are as large as life then. */
  frame(run: Run, seconds: number, trains?: readonly TrainNow[], page?: number, glass?: readonly GlassNow[], over?: readonly number[], him?: { readonly x: number; readonly z: number } | null): Map<string, AnimalPose>
  /** What it is about, and whether it is still on its way to it. */
  doing(pen: number): { readonly what: Doing; readonly there: boolean; readonly to?: number } | null
  /** Animals that called to their platform in this frame, or to the one of their kind in the pen `to`. */
  called(): readonly Called[]
  /** One goes for its electric fence, which holds (core/running/escapes.ts): there, in shares of its pen's side, where the page can say which of `sidesSeen` is clear of the names. */
  tries(pen: number, there?: Place): void
  /** Where a fence threw one back in this frame. */
  sparks(): readonly { readonly pen: number; readonly x: number; readonly z: number }[]
  /** Animals that cried out at a train in this frame. */
  cries(): readonly Cry[]
  /** Blows at a ride's glass in this frame (R351). */
  knocks(): readonly Knock[]
}

interface Called { readonly pen: number; readonly x: number; readonly z: number; readonly to?: number }
/** A place in a pen, in shares of its side. */
export interface Place { readonly x: number; readonly z: number }
/** Places along the two fences the plan is seen from, the south and the east: behind the others one sees a spark and nobody. */
export const SIDES_SEEN: readonly Place[] = [0.5, 0.3, 0.7].flatMap((v) => [{ x: v, z: 1 }, { x: 1, z: v }])

/** Metres a second at the plan's size: at ease, and coming to its feed. */
const WALKS = 3.2, TROTS = 8
/** And going for its fence. */
const CHARGES = 17
/** So many times faster than it turns at ease it turns to its fence and from it; how far off, radians, it is not the way it is to look yet, and steps round; and how far off it stands and turns before it goes. */
const AT_ONCE = 2, STEPS_ROUND = 0.01, TURNS_FIRST = 1.1
/** People at a platform that are a crowd to it. */
const CROWD = 8
/** How often one that THREAT names turns from anything else to its fence. */
const GAZES = 0.65
/** R389, 332: how often one that knows him since the night comes to the side of its fence he sees it from, and the seconds it stands there and looks at him: longer than any stands for anybody. */
const KNOWS = 0.45, STAYS = 24
/** How often one that sees another of its kind turns to it; what can be left for an answer; and the seconds either stands there, who calls first the longer. */
const HAILS = 0.16, LEAVES: readonly Doing[] = ['grazes', 'prowls', 'drinks', 'rests', 'scratches', 'shows', 'gazes', 'knows', 'tramps'], CALLS = { first: 11, answer: 6 }
/** A keeper's round is a fresh meal for this long, in seconds. */
const MEAL = 14
/** The light it is up in: always, but late on an evening of his. */
const UP = 6.5, DOWN = 20.6

interface Animal {
  readonly rng: Rng
  x: number
  z: number
  /** The way it is drawn: seen from above, as it goes, more to the side than its way is (looks/brochure/day-pen.ts `inProfile`). */
  facing: number
  doing: Doing
  /** Where it goes and which way it stands there. */
  goal: { x: number; z: number; facing: number | null } | null
  /** Seconds of what it does once it is there. */
  left: number
  calls: number
  /** It has come to where it does it. */
  there: boolean
  fedTo: number
  /** Not twice running: what it did before. */
  last: Doing | null
  /** Where it goes for its fence. */
  tryAt?: Place
  /** It is one of those that THREAT names. */
  over?: boolean
  /** The place on its fence before which he stands (R444), in shares of its pen's side. */
  him?: Place | null
  /** The pen of the one it calls to, and whether that one called first. */
  to?: number
  answers?: boolean
}

const M = CELL_WORLD_METRES
/** Nearer than this share of its pen to a fence, the plan would draw it small (day-pen.ts). */
const EDGE = 0.29
/** As large as life, for him who stands beside its fence (R444), it comes so many metres near it with its nose. He is at its fence within so many metres, and how often it stays with him there or comes back. */
const NOSE = 1.5, AT_RAIL = 12, STAYS_BY = 0.6
/** The same where the player set something by the fence himself: he wants it there. */
const BY_THE_FENCE = 0.2
/** What it does at each thing the player put in its pen: which, how far from its middle it stands, and whether it looks at it. */
const OWN: Readonly<Partial<Record<Doing, { readonly kind: SceneryKind; readonly metres: number; readonly facing: boolean }>>> = {
  eats: { kind: 'rack', metres: 6, facing: true }, drinks: { kind: 'pool', metres: 9, facing: true }, rests: { kind: 'shade', metres: 5, facing: false }, sleeps: { kind: 'shade', metres: 5, facing: false }, scratches: { kind: 'post', metres: 4, facing: false },
}
const hunts = (p: FbPen): boolean => WILD[p.species].nature === 'hunter' || WILD[p.species].nature === 'tyrant'

export function createLife(): Life {
  const all = new Map<number, Animal>(), beside = createBeside(), atGlass = createAtGlass()
  let time = 0
  let called: Called[] = [], sparks: { pen: number; x: number; z: number }[] = []
  /** They are as large as life now, and not as the plan draws them. */
  let lifeSize = false
  const inside = (p: FbPen, v: number): number => { const edge = lifeSize ? Math.min(EDGE, (assetSpec(SPECIES[p.species].asset).size[2] / 2 + NOSE) / (sideOf(p) * M)) : EDGE; return Math.min(1 - edge, Math.max(edge, v)) }
  /** Where on its fence he stands before, or null. */
  const atFence = (p: FbPen, him: { readonly x: number; readonly z: number }): Place | null => {
    const span = sideOf(p) * M, x = him.x - xOf(p.corner) * M, z = him.z - yOf(p.corner) * M, in_ = (v: number): number => Math.min(span, Math.max(0, v))
    return Math.hypot(x - in_(x), z - in_(z)) > AT_RAIL ? null : { x: in_(x) / span, z: in_(z) / span }
  }

  /** A place in the pen, as shares of its side, turned to what it is about. */
  const place = (p: FbPen, x: number, z: number, to: { x: number; z: number } | null): NonNullable<Animal['goal']> => {
    const span = sideOf(p) * M, x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M
    const at = { x: x0 + inside(p, x) * span, z: z0 + inside(p, z) * span }
    return { ...at, facing: to ? Math.atan2(x0 + to.x * span - at.x, z0 + to.z * span - at.z) : null }
  }
  /** The middle of its fence on one side of it, from the cell outside. */
  const gateOf = (p: FbPen, cell: number): { x: number; z: number } => {
    const span = sideOf(p) * M, c = cellCentre(cell)
    return { x: Math.min(1, Math.max(0, (c.x - xOf(p.corner) * M) / span)), z: Math.min(1, Math.max(0, (c.z - yOf(p.corner) * M) / span)) }
  }

  /** The middle of a fence the plan is seen from (the south-east) and its board does not stand before: under the board one saw a spark and nobody. */
  const seenSide = (p: FbPen): { x: number; z: number } => (gateOf(p, penEnds(p).front).z > 0.95 ? { x: 1, z: 0.5 } : { x: 0.5, z: 1 })

  /** What the player put in its pen for this, or null: the nearest to the rail where there are several (R300). */
  const set = (park: FbPark, p: FbPen, kind: SceneryKind): { x: number; z: number } | null => {
    const rail = railOf(p), all = furnitureOf(park, p.id).filter((f) => f.kind === kind).map(middleOf)
    return all.sort((a, b) => Math.hypot(a.x - rail.x, a.z - rail.z) - Math.hypot(b.x - rail.x, b.z - rail.z))[0] ?? null
  }
  /** Beside a thing in its pen, on the side of the pen's middle, looking at it. */
  const at = (p: FbPen, thing: { x: number; z: number }, metres: number, facing: boolean, before = false): NonNullable<Animal['goal']> => {
    const span = sideOf(p) * M, x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M
    // `before`: on the side the plan is seen from, the south-east: behind a shade tree one saw a boulder with legs (zoo-3).
    const dx = before ? 1 : x0 + span / 2 - thing.x, dz = before ? 1 : z0 + span / 2 - thing.z, d = Math.hypot(dx, dz) || 1
    const keep = (v: number, from: number): number => Math.min(from + span * (1 - BY_THE_FENCE), Math.max(from + span * BY_THE_FENCE, v))
    const x = keep(thing.x + (dx / d) * metres, x0), z = keep(thing.z + (dz / d) * metres, z0)
    return { x, z, facing: facing ? Math.atan2(thing.x - x, thing.z - z) : null }
  }

  const begin = (a: Animal, park: FbPark, p: FbPen, doing: Doing): void => {
    const r = a.rng, places = habitatPlaces(p.species, p.id)
    a.last = a.doing
    a.doing = doing
    a.there = false
    a.calls = 0
    const ends = penEnds(p)
    const own = OWN[doing], thing = own ? set(park, p, own.kind) : null
    if (own && thing) {
      a.goal = at(p, thing, own.kind === 'shade' ? 8 : own.metres, own.facing, own.kind === 'shade')
      a.left = doing === 'eats' ? MEAL : doing === 'sleeps' ? 12 : 7 + r.next() * 6
      return
    }
    switch (doing) {
      case 'tries': {
        // Straight at the wire, nearer than it ever stands of itself.
        const g = a.tryAt ?? seenSide(p), span = sideOf(p) * M, near = (v: number): number => Math.min(0.9, Math.max(0.1, v)), x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M, at = { x: x0 + near(g.x) * span, z: z0 + near(g.z) * span }
        a.goal = { ...at, facing: Math.atan2(x0 + g.x * span - at.x, z0 + g.z * span - at.z) }
        a.left = 0.35
        break
      }
      // Where it will go for it, and looking the same way.
      case 'gazes': {
        const g = a.tryAt ?? seenSide(p)
        const span = sideOf(p) * M, by = (v: number): number => Math.min(1 - BY_THE_FENCE, Math.max(BY_THE_FENCE, v))
        a.goal = { x: (xOf(p.corner) * M) + by(g.x) * span, z: (yOf(p.corner) * M) + by(g.z) * span, facing: Math.atan2(g.x - by(g.x), g.z - by(g.z)) }
        a.left = 6 + r.next() * 5
        break
      }
      // R389: at the corner nearest to him, who looks from the south-east, its face to him.
      case 'knows': {
        const span = sideOf(p) * M, by = 1 - BY_THE_FENCE
        a.goal = { x: xOf(p.corner) * M + by * span, z: yOf(p.corner) * M + by * span, facing: Math.PI / 4 }
        a.left = STAYS + r.next() * 8
        break
      }
      // By its fence where the line to the other's pen leaves its own.
      case 'hails': {
        const q = penById(park, a.to ?? -1), span = sideOf(p) * M, x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M
        if (!q) { a.goal = null; a.left = 1; break }
        const dx = (xOf(q.corner) + sideOf(q) / 2) * M - x0 - span / 2, dz = (yOf(q.corner) + sideOf(q) / 2) * M - z0 - span / 2, k = (0.5 - BY_THE_FENCE) / Math.max(Math.abs(dx), Math.abs(dz), 1)
        a.goal = { x: x0 + (0.5 + dx * k) * span, z: z0 + (0.5 + dz * k) * span, facing: Math.atan2(dx, dz) }
        a.left = a.answers ? CALLS.answer : CALLS.first
        break
      }
      case 'stung': {
        const g = a.tryAt ?? seenSide(p)
        a.goal = place(p, 1 - g.x, 1 - g.z, g)
        a.left = 6
        break
      }
      case 'drinks': a.goal = place(p, places.water!.x, places.water!.z + 0.24, places.water); a.left = 5 + r.next() * 4; break
      case 'eats': a.goal = place(p, places.food.x, places.food.z + 0.22, places.food); a.left = MEAL; break
      case 'shows': {
        // To him who stands at its fence it comes right up.
        const g = a.him ?? gateOf(p, ends.front), k = lifeSize ? 1 : 0.46
        a.goal = place(p, 0.5 + (g.x - 0.5) * k, 0.5 + (g.z - 0.5) * k, g)
        a.left = 7 + r.next() * 5
        break
      }
      case 'tramps':
      case 'paces': {
        // A hungry one goes where its keepers come from; one that is only fierce, where the people are.
        const g = gateOf(p, doing === 'paces' ? ends.back : ends.front), across = g.z < 0.05 || g.z > 0.95
        const s = (a.goal && a.last === doing ? -1 : 1) * 0.2
        a.goal = place(p, across ? 0.5 + s * (r.next() < 0.5 ? 1 : -1) : 0.5 + (g.x - 0.5) * 0.5, across ? 0.5 + (g.z - 0.5) * 0.5 : 0.5 + s * (r.next() < 0.5 ? 1 : -1), g)
        a.left = 0.6 + r.next()
        break
      }
      case 'hides':
      case 'rests':
      case 'sleeps': a.goal = place(p, places.shade.x, places.shade.z + 0.27, null); a.left = 9 + r.next() * 8; break
      default: a.goal = place(p, EDGE + r.next() * (1 - 2 * EDGE), 0.5 + r.next() * 0.22, null); a.left = 3 + r.next() * 5
    }
  }

  /** What it turns to next, by the hour, its keepers and who is looking. */
  const next = (run: Run, a: Animal, p: FbPen, looking: number, hungry: boolean): Doing => {
    const hour = lightNow(run)
    if (hour < UP || hour > DOWN) return 'sleeps'
    if (time < a.fedTo) return 'eats'
    // Shut because somebody has its rail to himself, it is up and about for him; for any other reason it lies low.
    const theirs = run.fame.get(p.id)
    if (theirs && run.tick < theirs.from && run.shut.has(p.id)) { if (a.doing !== 'shows' || a.rng.next() < 0.5) return 'shows' }
    else if (run.shut.has(p.id) || run.park.broken.includes(p.id)) return 'hides'
    if (hungry && (a.last !== 'paces' || a.rng.next() < 0.7)) return 'paces'
    if (a.over && !hungry && a.doing !== 'gazes' && a.rng.next() < GAZES) return 'gazes'
    if (p.knows && !a.over && !hungry && a.doing !== 'knows' && a.rng.next() < KNOWS) return 'knows'
    if (a.him && a.rng.next() < STAYS_BY) return 'shows'
    if (looking >= CROWD && a.doing !== 'shows' && a.rng.next() < 0.75) return 'shows'
    const kin = a.doing === 'hails' ? undefined : kinOf(run.park).get(p.id)
    if (kin && a.rng.next() < HAILS) { a.to = kin[Math.floor(a.rng.next() * Math.min(2, kin.length))]!; a.answers = false; return 'hails' }
    // As it was born: a fierce one is up and about, along its fence and back; a gentle one goes to whoever is there.
    const temper = along(p.genes, 'temper')
    if (temper > 0 && a.rng.next() < 0.28 * temper) return 'tramps'
    if (temper < 0 && looking > 0 && a.doing !== 'shows' && a.rng.next() < -0.3 * temper) return 'shows'
    // What the player set in its pen it uses more than what the ground came with.
    const dice = a.rng.next(), pool = set(run.park, p, 'pool') !== null, water = pool || habitatPlaces(p.species, p.id).water !== null
    if (dice < (pool ? 0.3 : 0.22) && water && a.doing !== 'drinks') return 'drinks'
    if (dice < (set(run.park, p, 'shade') ? 0.55 : 0.4) && a.doing !== 'rests') return 'rests'
    if (dice < 0.75 && a.doing !== 'scratches' && set(run.park, p, 'post')) return 'scratches'
    return hunts(p) ? 'prowls' : 'grazes'
  }

  const clipOf = (a: Animal, p: FbPen): ClipName => {
    const small = p.species === 'velociraptor' || p.species === 'dilophosaurus'
    switch (a.doing) {
      case 'drinks':
      case 'eats':
      case 'grazes': return 'eat'
      case 'gazes':
      case 'knows': return small ? 'listen' : 'idle'
      case 'hails':
      case 'shows': return a.calls > 0 ? 'warn' : small ? 'listen' : 'idle'
      case 'prowls': return small ? 'sniff' : 'idle'
      case 'sleeps': return small ? 'sleep' : p.species === 'gallimimus' ? 'stunned' : 'stunHold'
      default: return 'idle'
    }
  }
  const tried = new Map<number, Place | undefined>()

  return {
    frame(run, seconds, trains = [], page = seconds, glass = [], over = [], him = null) {
      lifeSize = him !== null
      beside.begin()
      atGlass.begin()
      const through = new Map(glass.map((g) => [g.tunnel.place.id, g] as const))
      atGlass.only(new Set(through.keys()))
      time += seconds
      called = []
      sparks = []
      const { park } = run
      const poses = new Map<string, AnimalPose>()
      const looking = new Map<number, number>()
      for (const q of run.parties) if (q.doing === 'look') looking.set(q.pen, (looking.get(q.pen) ?? 0) + q.size)
      const fed = new Set(run.keepers.filter((k) => run.tick < k.feedUntil).map((k) => k.route[k.i]!.feeds))
      const sights = new Map(sightsIn(run).map((s) => [s.pen, s]))
      for (const p of park.pens) {
        let a = all.get(p.id)
        const x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M, span = sideOf(p) * M
        if (!a || a.x < x0 || a.x > x0 + span || a.z < z0 || a.z > z0 + span) {
          // New here, or its pen was moved from round it.
          a = { rng: createRng(park.mapSeed).fork(`life:${p.id}`), x: x0 + span * 0.5, z: z0 + span * 0.6, facing: lifeSize ? 0.8 : inProfile(0.8), doing: hunts(p) ? 'prowls' : 'grazes', goal: null, left: 1 + p.id % 3, calls: 0, there: true, fedTo: -1, last: null }
          all.set(p.id, a)
        }
        if (fed.has(p.id)) a.fedTo = time + MEAL
        if (tried.has(p.id)) {
          const there = tried.get(p.id)
          if (there) a.tryAt = there
          else delete a.tryAt
          tried.delete(p.id)
          begin(a, park, p, 'tries')
        }
        const crowd = looking.get(p.id) ?? 0, hungry = sights.get(p.id)?.lack === 'bowl', begins = over.includes(p.id) && !a.over
        a.over = over.includes(p.id)
        const stands = him && atFence(p, him), meets = stands !== null && !a.him && time >= a.fedTo && a.doing !== 'hides'
        a.him = stands
        const hour = lightNow(run), night = hour < UP || hour > DOWN
        const fenced = a.doing === 'tries' || a.doing === 'stung', window = through.get(p.id)
        // A ride through its very home calls it to the glass (R351); between two of them it lives on its own side of that.
        if (window) {
          const comes = fenced ? null : atGlass.frame(p, a, window, night ? 'asleep' : time < a.fedTo ? 'fed' : 'up', seconds, page)
          if (comes) {
            a.goal = null
            a.left = 0.4
            if (a.doing !== 'beside') { a.last = a.doing; a.doing = 'beside' }
            a.there = true
            poses.set(`pen:${p.id}:animal`, comes)
            continue
          }
          Object.assign(a, atGlass.keeps(p, window.tunnel, a))
          if (a.goal) Object.assign(a.goal, atGlass.keeps(p, window.tunnel, a.goal))
        }
        // A train by its fence calls it away from anything, its own day besides (R324).
        const by = !fenced && (trains.length || beside.does(p.id)) ? beside.frame(p, a, trains, seconds, page) : null
        if (by) {
          a.goal = null
          a.left = 0.4
          if (a.doing !== 'beside') { a.last = a.doing; a.doing = 'beside' }
          a.there = true
          poses.set(`pen:${p.id}:animal`, by)
          continue
        }
        // Its feed, the night and the morning call it away from anything.
        const want: Doing | null = fenced ? null : night ? 'sleeps' : a.doing === 'sleeps' ? next(run, a, p, crowd, hungry) : time < a.fedTo && a.doing !== 'eats' ? 'eats' : begins && !hungry && a.doing !== 'hides' ? 'gazes' : meets ? 'shows' : null
        if (want && (want !== a.doing || (want === 'shows' && meets))) begin(a, park, p, want)
        const { goal } = a
        const dx = goal ? goal.x - a.x : 0, dz = goal ? goal.z - a.z : 0, d = Math.hypot(dx, dz)
        const step = (a.doing === 'tries' ? CHARGES : a.doing === 'stung' ? CHARGES * 0.7 : a.doing === 'eats' || a.doing === 'paces' || a.doing === 'tramps' || a.doing === 'gazes' || a.doing === 'hails' ? TROTS : WALKS) * (1 + 0.14 * along(p.genes, 'temper')) * seconds
        /** Turns it that way, the larger it is the slower: how far off it was. */
        const turnTo = (to: number): number => {
          const by = Math.atan2(Math.sin(to - a!.facing), Math.cos(to - a!.facing)), most = turnsAt(p.species) * (fenced ? AT_ONCE : 1) * seconds
          a!.facing += Math.max(-most, Math.min(most, by))
          return Math.abs(by)
        }
        let clip: ClipName
        a.there = !goal || d <= 0.6
        if (goal && !a.there) {
          const way = Math.atan2(dx, dz), off = turnTo(lifeSize ? way : inProfile(way)), go = Math.min(d, step * Math.max(0, 1 - off / TURNS_FIRST))
          a.x += (dx / d) * go
          a.z += (dz / d) * go
          clip = a.doing === 'eats' || a.doing === 'tries' || a.doing === 'stung' ? 'run' : 'walk'
        } else {
          const round = goal && goal.facing !== null && turnTo(goal.facing) > STEPS_ROUND
          // What it came for begins when it looks at it.
          if (!round) a.left -= seconds
          if (a.doing === 'shows' && a.calls === 0 && a.left < 4.5) {
            a.calls = 1
            called.push({ pen: p.id, x: a.x, z: a.z })
          } else if (a.doing === 'hails' && a.calls === 0 && a.left < (a.answers ? CALLS.answer : CALLS.first) - 1) {
            a.calls = 1
            called.push({ pen: p.id, x: a.x, z: a.z, ...(a.to === undefined ? {} : { to: a.to }) })
            // And the other comes to its own fence and calls back.
            const q = a.answers ? undefined : penById(park, a.to ?? -1), b = q && all.get(q.id)
            if (q && b && LEAVES.includes(b.doing) && !run.shut.has(q.id)) { b.to = p.id; b.answers = true; begin(b, park, q, 'hails') }
          } else if (a.calls > 0 && a.left < (a.doing === 'hails' ? (a.answers ? CALLS.answer : CALLS.first) - 3.3 : 2.2)) a.calls = -1
          clip = round ? 'walk' : clipOf(a, p)
          // It rubs itself, to and fro.
          if (a.doing === 'scratches') { a.x += Math.sin(time * 5) * 0.9 * seconds; a.facing += Math.cos(time * 5) * 0.25 * seconds }
          if (a.left <= 0 && a.doing === 'tries') {
            sparks.push({ pen: p.id, x: a.x + Math.sin(a.facing) * 4, z: a.z + Math.cos(a.facing) * 4 })
            begin(a, park, p, 'stung')
          } else if (a.left <= 0 && !(a.doing === 'sleeps' && night)) begin(a, park, p, next(run, a, p, crowd, hungry))
        }
        poses.set(`pen:${p.id}:animal`, { x: a.x, z: a.z, facing: a.facing, clip, held: true })
      }
      for (const id of all.keys()) if (!park.pens.some((p) => p.id === id)) all.delete(id)
      return poses
    },
    doing: (pen) => { const a = all.get(pen); return a ? { what: a.doing, there: a.there, ...(a.doing === 'hails' && a.to !== undefined ? { to: a.to } : {}) } : null },
    called: () => called,
    tries: (pen, there) => void tried.set(pen, there),
    sparks: () => sparks,
    cries: beside.cries,
    knocks: atGlass.knocks,
  }
}
