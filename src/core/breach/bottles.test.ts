/** R433 (playtest far-11, 2026-12-27: "a wall of 16 feeding bottles with teats and a hungry young one crying behind me: E does nothing. The one I minded most"): he takes one, and it comes and drinks. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { BOTTLES as B, SHELF } from '../data/bottles.ts'
import { TUBS } from '../data/halls.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { withGaps } from '../view/bottleView.ts'
import { hallLife, hallMoments } from '../view/hallView.ts'
import { ownHandsOf } from '../view/ownHands.ts'
import { frameOf } from '../view/firstPersonView.ts'
import { roomPieces } from '../view/roomPieces.ts'
import { bottlePlace } from './bottleAt.ts'
import { openFloor } from './hallWay.ts'
import { withOneNight } from './oneNight.ts'
import { furnitureOf } from './roomFurniture.ts'
import { hallPoint, inTheRoom, tunnelLegs } from './roomPlace.ts'
import { usableOf } from './usable.ts'

const found = referencePark('compact'), laid = withOneNight(atTheDoor(nightOf(found.park, found.seed as Seed).act), { how: { halls: 1, hall: 'hatchery', late: 0 } }), { level } = laid
const z = level.rooms!.findIndex((r) => r.hall === 'hatchery'), room = level.rooms![z]!, shelf = furnitureOf(room).find((f) => f.kind === 'own' && f.own === SHELF.own)!
const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
/** Him before the shelves, looking at them. */
const before = add(shelf.at, scale(shelf.front, 1.5)), home = hallPoint(room, TUBS.young.hides)
const stands = (at: Vec2, yaw: number, more: Partial<BreachState> = {}): BreachAct => { const b = laid.breach; return { ...laid, breach: { ...b, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), player: { ...b.player, at, yaw, pitch: -0.1, underground: room.hatches[0]!.pen, inside: null, stance: 'walk' }, ...more } as BreachState } }
const atShelf = (): BreachAct => stands(before, yawTo(before, shelf.at))
interface Went { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly cries: number }
function goes(from: BreachAct, seconds: number, input: Partial<FirstPersonInput> | ((b: BreachState) => Partial<FirstPersonInput>) = {}, till: (b: BreachState) => boolean = () => false): Went {
  let act = from, cries = 0
  const events: GameEvent[] = []
  for (let t = 0; t < seconds * TICK_HZ && !till(act.breach); t++) {
    const next = stepNight(act, { ...IDLE_INPUT, ...(typeof input === 'function' ? input(act.breach) : input) })
    act = next.act
    events.push(...next.events)
    for (const m of hallMoments(level, act.breach, room, act.breach.tick / TICK_HZ, 0)) if (m.key.startsWith('hall:cry')) cries++
  }
  return { act, events, cries }
}
/** He takes one and turns round to the hall, as one does who hears it coming. */
const taken = (): BreachAct => goes(atShelf(), 0.1, { use: true }).act
const turnsTo = (act: BreachAct, yaw: number): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw } } })
const awaits = (): BreachAct => turnsTo(taken(), yawTo(shelf.at, before))
const said = (w: Went): string[] => w.events.flatMap((e) => (e.kind === 'bottle' ? [e.what] : []))

describe('R433: a bottle off the wall', () => {
  it('has sixteen of them on the shelf as it stands in the hall, each before the wall and over the floor', () => {
    for (let i = 0; i < 16; i++) { const p = bottlePlace(room, i)!; expect(inTheRoom(room, p)).toBe(true); expect(distance(p, shelf.at)).toBeLessThan(1.5) }
  })
  it('his hand goes to the one he looks at, E takes it, it is gone from its shelf, and his gun is down', () => {
    const act = atShelf(), u = usableOf(level, act.breach)
    expect(u?.kind).toBe('bottle')
    const w = goes(act, 0.1, { use: true }), { bottles } = w.act.breach, slot = u!.kind === 'bottle' ? u.slot : null
    expect(said(w)).toEqual(['taken'])
    expect(bottles).toMatchObject({ gone: [slot], held: { milk: 1 } })
    const hands = ownHandsOf(w.act, frameOf(w.act, []))!
    expect([hands.drawn, hands.reach, hands.bottle?.parts]).toEqual([0, null, 6])
    const wall = withGaps(w.act.breach, roomPieces(level, room)).find((e) => e.asset === 'keeper.own.piece' && e.variant! % 1000 === SHELF.own)!
    expect(Math.floor(wall.variant! / 1000)).toBe(2 ** slot!)
    // The hand takes one, and not another with it.
    expect(usableOf(level, w.act.breach)?.kind).not.toBe('bottle')
  })
  it('does not fire while he has it: the first press puts it down and the gun comes up, and only then', () => {
    const w = goes(taken(), 0.1, { fire: true })
    expect(said(w)).toEqual(['down'])
    expect(w.events.some((e) => e.kind === 'shot')).toBe(false)
    expect(w.act.breach.bottles).toMatchObject({ stands: [{ milk: 1 }] })
    const shot = goes(goes(w.act, 1).act, 0.6, { fire: true })
    expect(shot.events.some((e) => e.kind === 'shot' || e.kind === 'dryFire')).toBe(true)
  })
})

describe('R433: the young one', () => {
  it('hears the glass and comes from its cold tub, round what stands between, never through a tub, and stands before him', () => {
    let through = 0, act = awaits()
    const began = distance(act.breach.young?.at ?? home, act.breach.player.at)
    for (let t = 0; t < 14 * TICK_HZ && act.breach.bottles?.held?.sucks === undefined; t++) { act = stepNight(act, IDLE_INPUT).act; if (act.breach.young?.out === true && !openFloor(room, act.breach.young.at)) through++ }
    expect(began).toBeGreaterThan(4)
    expect(through).toBe(0)
    expect(act.breach.bottles?.held?.sucks).toBeDefined()
    expect(distance(act.breach.young!.at, act.breach.player.at)).toBeLessThan(2.2)
  })
  it('drinks with no key pressed, in some ten seconds, is quiet from the glass on, and is fed', () => {
    const w = goes(awaits(), 30, {}, (b) => b.young?.fed !== undefined), { held } = w.act.breach.bottles!
    expect(w.act.breach.young!.fed).toBeDefined()
    expect(w.cries).toBe(0)
    expect(((held!.empty as number) - (held!.sucks as number)) / TICK_HZ).toBeCloseTo(B.drinks, 0)
    // It wipes its head, he puts the bottle down by himself, the gun is his again; and it cries no more.
    const after = goes(w.act, 20)
    expect(after.cries).toBe(0)
    expect(said(after)).toEqual(['down'])
    expect(after.act.breach.bottles).toMatchObject({ stands: [{ milk: 0 }] })
    expect(ownHandsOf(after.act, frameOf(after.act, []))!.drawn).toBe(1)
    // No second one: it is full.
    expect(usableOf(level, turnsTo({ ...after.act, breach: { ...after.act.breach, player: { ...after.act.breach.player, at: before } } }, yawTo(before, shelf.at)).breach)?.kind).not.toBe('bottle')
  })
  it('stops as he walks off with it, comes after him, and drinks the rest', () => {
    const drinks = goes(awaits(), 14, {}, (b) => (b.bottles?.held?.milk ?? 1) < 0.7).act, walked = goes(drinks, 1.2, { moveX: 1 })
    const milk = walked.act.breach.bottles!.held!.milk
    expect(milk).toBeGreaterThan(0.5)
    expect(goes(walked.act, 25, {}, (b) => b.young?.fed !== undefined).act.breach.young!.fed).toBeDefined()
  })
  it('stays a step behind him in the hall, not in his way, and does not come out of it: it lies down by a warm tub', () => {
    const fed = goes(goes(awaits(), 30, {}, (b) => b.young?.fed !== undefined).act, 4).act, far = hallPoint(room, { x: 0, z: 5 }), led = goes({ ...fed, breach: { ...fed.breach, player: { ...fed.breach.player, at: far } } }, 9)
    expect(distance(led.act.breach.young!.at, far)).toBeLessThan(B.behind + 0.6)
    const [mouth, on] = tunnelLegs(room.hatches[0]!)[0]!, out = add(mouth, scale(sub(on, mouth), 6 / distance(mouth, on)))
    const gone = goes({ ...led.act, breach: { ...led.act.breach, player: { ...led.act.breach.player, at: out } } }, 25)
    const y = gone.act.breach.young!
    expect(inTheRoom(room, y.at)).toBe(true)
    expect(y.lies).toBeDefined()
    expect(Math.min(...TUBS.zs.flatMap((tz) => TUBS.xs.map((x) => distance(hallPoint(room, { x, z: tz }), y.at))))).toBeLessThan(B.beside + 0.1)
    expect(gone.cries).toBe(0)
  })
  it('comes out of the straw of its warm tub for one too', () => {
    const b = laid.breach.rooms!, lit = stands(before, yawTo(before, shelf.at), { rooms: { ...b, zones: b.zones.map((n, i) => (i === z ? { ...n, own: { share: 1, done: (laid.breach.tick - 900) as never } } : n)) } })
    expect(goes(turnsTo(goes(lit, 0.1, { use: true }).act, yawTo(shelf.at, before)), 30, {}, (n) => n.young?.fed !== undefined).act.breach.young!.fed).toBeDefined()
  })
  it('goes back to its tub and cries there where he puts the bottle down before it has had it; and nobody is told a word', () => {
    const w = goes(goes(awaits(), 3).act, 0.1, { aim: true }), back = goes(w.act, 25), y = back.act.breach.young!
    expect(said(w)).toEqual(['down'])
    expect(distance(y.at, home)).toBeLessThan(1.2)
    expect([y.fed, y.out]).toEqual([undefined, undefined])
    expect(back.cries).toBeGreaterThan(1)
  })
  it('is as it was for one who never goes to the shelf', () => {
    const w = goes(stands(add(home, scale(sub(hallPoint(room, { x: 0, z: 0 }), home), 0.5)), 0), 12)
    expect(w.act.breach.bottles).toBeUndefined()
    expect(w.cries).toBeGreaterThan(0)
    expect(hallLife(level, w.act.breach, room, z, 'k', 0).some((e) => e.asset === 'keeper.bottle')).toBe(false)
  })
})
