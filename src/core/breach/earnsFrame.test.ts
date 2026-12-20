/**
 * R154 (2026-12-19): an animal earns the frame before it strikes; a turned back is not safety. R139 stays strict (a hit
 * lands only when its striker stood in your frame the whole last second), and the hunters do the work: one that has come
 * up on a player who is not facing it gets itself seen and strikes from there. Found in round sixteen: in 60 scripted
 * nights nobody was hurt, and a player who never looked back was never caught, because what came up behind waited there.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type AnimalTickInput, type AnimalTickResult, type BreachEvent, type HeadlineState, type PlayerState } from '../../contract/breach.ts'
import { ANIMAL_UNSEEN } from '../data/animals.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { HOSTILE } from '../../testing/attention.ts'
import { advanceBreach } from '../acts/breach.ts'
import { PLAYER } from '../data/breach.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { seedOf, tickOf } from '../ids.ts'
import { add, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { stepAnimals } from './animals/step.ts'
import { GRAB_AT, openingPoint, planPoint } from './opening.ts'
import { startBreach } from './start.ts'

type Hit = AnimalTickResult['hits'][number]

const EAST = -Math.PI / 2
/** Half the width of the frame on a 16:9 screen, degrees: NIGHT_PRINT.fovDegrees is its height. */
const HALF_FRAME = (Math.atan(Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) * (16 / 9)) * 180) / Math.PI

/** Degrees off the look of a player at `eye` facing `yaw`. */
function offLook(eye: Vec2, yaw: number, at: Vec2): number {
  const toward = Math.atan2(-(at.x - eye.x), -(at.z - eye.z))
  return (Math.abs(Math.atan2(Math.sin(toward - yaw), Math.cos(toward - yaw))) * 180) / Math.PI
}

interface Seen {
  readonly eye: Vec2
  readonly yaw: number
  readonly at: Vec2
}

/** Whether, in each of the last second's ticks, the striker stood on the screen. */
const framedLastSecond = (past: readonly Seen[]): boolean =>
  past.length >= TICK_HZ && past.slice(-TICK_HZ).every((p) => offLook(p.eye, p.yaw, p.at) <= HALF_FRAME + 1e-6)

/** A player walking east at a walk for `seconds`, never turning; each tick's animals stepped. Returns the first hit and what was seen before it. */
function walkAway(level: BreachLevel, actors: readonly Actor[], headline: HeadlineState, seconds: number) {
  let player: PlayerState = { ...corridorBreachState(level).player, at: corridorPoint(6, 14), yaw: EAST }
  let i: AnimalTickInput = { tick: tickOf(0), player, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline, walkedCells: 0, doorGrace: false, lit: false }
  const seen = new Map<string, Seen[]>()
  const events: { t: number; e: BreachEvent }[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const from = player.at
    player = { ...player, at: add(player.at, scale(forward(EAST), PLAYER.walk * TICK_SECONDS)) }
    const r = stepAnimals(level, { ...i, tick: tickOf(t), player, from })
    // What the frame showed as this tick ends (the hit's own tick too): where the player stands and where each animal is.
    for (const a of r.actors) seen.set(`a${a.id}`, [...(seen.get(`a${a.id}`) ?? []), { eye: player.at, yaw: player.yaw, at: a.at }].slice(-TICK_HZ))
    seen.set('headline', [...(seen.get('headline') ?? []), { eye: player.at, yaw: player.yaw, at: r.headline.at }].slice(-TICK_HZ))
    for (const e of r.events) events.push({ t, e })
    if (r.hits.length > 0) return { hit: r.hits[0]!, seen, at: t, events }
    i = { ...i, actors: r.actors, attention: r.attention.map(() => HOSTILE), headline: r.headline }
  }
  return { hit: null, seen, at: -1, events }
}

// R182 (1), 08 section 10.1 rule 2 (the owner: "If you are running out in the open and something sees you and you're not
// doing anything to break line of sight ... It's running behind you. You kind of deserve that death."): a turned back is
// still not safety, but what has run you down no longer goes round into your frame first: it growls from behind you and
// bites its growl's unseen seconds later. (R154's version, ANIMAL_UNSEEN.walksIntoView true, came round into the frame.)
describe('R182: a turned back is not safety; what runs you down growls from behind first', () => {
  /** The last growl of `by` in the walk's events before its bite, and its seconds before the bite. */
  const growled = (events: readonly { t: number; e: BreachEvent }[], by: Hit['by'], at: number): { seen: boolean | undefined; before: number } | null => {
    const g = events.filter((x) => x.e.kind === 'tell' && x.e.by === by && x.t <= at).at(-1)
    return g === undefined || g.e.kind !== 'tell' ? null : { seen: g.e.seen, before: (at - g.t) / TICK_HZ }
  }

  it('a raptor pack hunting a player who walks away and never turns overtakes and bites, its growl its full seconds before', () => {
    const base = corridorLevel()
    const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
    const start = corridorPoint(6, 14)
    const actors = spawnActors(level).map((a, k) => ({ ...a, at: { x: start.x - 12, z: start.z + (k - 1) * 1.5 }, mode: 'stalk' as const, timer: 0 }))
    const { hit, at, events } = walkAway(level, actors, startHeadline(level), 30)
    if (hit === null) throw new Error('no hit in 30 s: the pack waited behind a player who never turned')
    expect(hit.by).not.toBe('headline')
    // Rule 6: the one of the pack in your view goes first, so this growl may be in view (its waiting others stand inside
    // your frame's edge); either way the bite waits the growl's own seconds.
    const g = growled(events, hit.by, at)
    if (g === null) throw new Error('a bite with no growl before it')
    expect(g.before).toBeGreaterThanOrEqual((g.seen === true ? ANIMAL_UNSEEN.growlSeenSeconds : ANIMAL_UNSEEN.growlUnseenSeconds) - 1e-9)
  })

  it('the big one charging a player who walks away and never turns bites from behind, its growl out of view the unseen seconds before', () => {
    const plain = corridorLevel()
    const level: BreachLevel = { ...plain, bigOne: { pen: plain.headline.pen, species: 'tyrannosaurus' } }
    const start = corridorPoint(6, 14)
    const charging: HeadlineState = { ...startHeadline(level), phase: 'striking', at: { x: start.x - 8, z: start.z }, facing: EAST, hits: 0, unseenFor: 0 }
    const { hit, at, events } = walkAway(level, [], charging, 30)
    if (hit === null) throw new Error('no hit in 30 s: the big one stood at the back of a player who never turned')
    expect(hit.by).toBe('headline')
    const g = growled(events, 'headline', at)
    expect(g?.seen).toBe(false)
    expect(g?.before).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlUnseenSeconds - 1e-9)
  })
})

describe('R154 in the opening: the raptor comes round into the frame of one who never looks back', () => {
  const park = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  const level = generateBreachLevel(park, risk, seedOf(1))

  /** Walk (or run) for the door from the grab, looking only where you go; the catch, and whether the raptor was framed the second before. */
  function toTheDoor(sprint: boolean): { readonly caught: boolean; readonly seen: boolean; readonly out: boolean } {
    let act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }
    const past: Seen[] = []
    for (let i = 0; i < 40 * TICK_HZ; i++) {
      const b = act.breach
      const o = b.opening
      if (o === null || o.beat === 'outside') return { caught: false, seen: false, out: true }
      if (o.raptor !== null) past.push({ eye: b.player.at, yaw: b.player.yaw, at: o.raptor.at })
      const here = planPoint(level, b.player.at)
      const goal = here.v > OPENING_PLAN.tunnel.lengthMetres - 1 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: OPENING_PLAN.tunnel.lengthMetres }) : level.opening.door
      const yaw = Math.atan2(-(goal.x - b.player.at.x), -(goal.z - b.player.at.z))
      const input = o.beat === 'door' ? { ...IDLE_INPUT, use: true } : o.sinceCut < GRAB_AT ? IDLE_INPUT : { ...IDLE_INPUT, yawDelta: yaw - b.player.yaw, moveZ: 1, sprint }
      const next = advanceBreach(act, input)
      if (!next.ok || next.state.act !== 'breach') throw new Error('the breach ended in the opening')
      if ((next.state.breach.opening?.deaths ?? 0) > o.deaths) return { caught: true, seen: framedLastSecond(past), out: false }
      act = next.state
    }
    return { caught: false, seen: false, out: false }
  }

  it('one who walks for the door and never looks back is caught, by a raptor that stood in the frame the whole second first', () => {
    // Round sixteen it held at his back and he walked out uncaught every time.
    expect(toTheDoor(false)).toEqual({ caught: true, seen: true, out: false })
  })

  it('one who runs for the door gets out', () => {
    expect(toTheDoor(true)).toEqual({ caught: false, seen: false, out: true })
  })
})

// Round eighteen, step 6 (round seventeen's own line: a pack's others hanging at the edge "can read as cowardly rather
// than clever"): while one comes for you, the others waiting at the edge show themselves inside the frame for a moment
// and drop back out of it (FODDER.peek), so a player sees the pack it faces. (With FODDER.peek.forSeconds 0 none comes in:
// the edge, 45 degrees, is outside the frame's half width.)
describe("round eighteen: a pack's waiting others show themselves and drop back", () => {
  it('a waiting raptor comes into the frame while the striker readies, without crouching', () => {
    const base = corridorLevel()
    const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
    const eye = corridorPoint(6, 14)
    const player: PlayerState = { ...corridorBreachState(level).player, at: eye, yaw: EAST }
    // At the frame's edge already, 10 m off, as round seventeen left a pack's others.
    let actors: readonly Actor[] = spawnActors(level).map((a, k) => {
      const yaw = EAST + ((k % 2 === 0 ? 1 : -1) * (50 + 5 * k) * Math.PI) / 180
      return { ...a, at: add(eye, scale(forward(yaw), 10)), mode: 'stalk' as const, timer: 0 }
    })
    let i: AnimalTickInput = { tick: tickOf(0), player, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: startHeadline(level), walkedCells: 0, doorGrace: false, lit: false }
    const inFrame = new Map<number, boolean[]>()
    const crouched = new Set<number>()
    // Until the first of them crouches: from then the pack comes in company (R154), each into the frame.
    for (let t = 0; t < 20 * TICK_HZ && crouched.size === 0; t++) {
      const r = stepAnimals(level, { ...i, tick: tickOf(t), player, from: player.at })
      for (const a of r.actors) {
        if (a.mode === 'crouch' || a.mode === 'leap') crouched.add(a.id as number)
        inFrame.set(a.id as number, [...(inFrame.get(a.id as number) ?? []), a.mode === 'stalk' && offLook(eye, player.yaw, a.at) <= HALF_FRAME])
      }
      actors = r.actors
      i = { ...i, actors, attention: r.attention.map(() => HOSTILE), headline: r.headline }
    }
    const peeked = [...inFrame].filter(([id, seen]) => !crouched.has(id) && seen.includes(true))
    expect(peeked.length, JSON.stringify([...crouched]) + JSON.stringify([...inFrame].map(([id, s]) => [id, s.length, s.indexOf(true), s.filter(Boolean).length]))).toBeGreaterThan(0)
  })
})
