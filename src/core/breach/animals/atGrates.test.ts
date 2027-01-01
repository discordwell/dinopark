/** By an iron grate over his tunnel: who sees him down there, who hears him, and what comes of it (animals/atGrates.ts); and that the rounds of the pens go over the grates in them (../overGrates.ts). */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import type { LandGrate } from '../../../contract/land.ts'
import { playIsle } from '../../areas/play.ts'
import { landingZoo } from '../../areas/zoo.ts'
import { BREAKS_IN } from '../../data/breaksIn.ts'
import { LAND_LOOK } from '../../data/land.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { animalSeesYou, youSee } from '../../ground/sight.ts'
import { groundAt } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { startJourney } from '../../journey/areas.ts'
import { layLeg } from '../../journey/legs.ts'
import { floorBelow } from '../../land/place/below.ts'
import { firstWith } from '../../testing/isleWith.ts'
import { stepNight } from '../../testing/oneNight.ts'
import { inATunnel, underGrate } from '../aloft.ts'
import { penGround, pensIn, within, type PenAt } from '../roomPlace.ts'
import { frameOf } from '../../view/firstPersonView.ts'
import { gratesIn } from './atGrates.ts'

interface Under { readonly act: BreachAct; readonly g: LandGrate; readonly x: PenAt }
/** Of an island's areas the pens with a grate their own animals come round over, and lie asleep or eat till they are woken. */
const overIn = (acts: readonly BreachAct[], pair: boolean): Under | null => acts.flatMap((act) => pensIn(act.level).flatMap((x) => {
  const { keeps } = x.h, k = keeps?.over?.[0], g = k === undefined ? undefined : act.level.land!.below!.grates.find((q) => distance(q.at, keeps!.ring[k]!) < 0.01)
  return g === undefined || x.h.hold === 'held' || (keeps!.pack !== null) !== pair || beside(act, g, 3) === null ? [] : [{ act, g, x }]
}))[0] ?? null
/** So far along the tunnel from under a grate, in the middle of where its light falls at 0. */
function beside({ level }: BreachAct, g: LandGrate, metres: number): { readonly at: Vec2; readonly feet: number } | null {
  const [x, , z] = LAND_LOOK.grate.to
  for (const s of [metres, -metres]) {
    const at = { x: g.at.x - x * 2 + (g.northSouth ? 0 : s), z: g.at.z - z * 2 + (g.northSouth ? s : 0) }, feet = floorBelow(level.land!.below, at.x, at.z)
    if (feet !== undefined) return { at, feet }
  }
  return null
}
// Where a large one comes over the middle of a grate with him beside it: not on every island (6 had none before 2027-01-01, 5 has none since).
const { pair, large } = firstWith(6, (n) => {
  const isle = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }).isle, j = startJourney(isle), acts = j.areas.map((area, k) => layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }))
  const [p, l] = [overIn(acts, true), overIn(acts, false)]
  return p === null || l === null ? null : { pair: p, large: l }
}, 24, 'a grate that a pair of a pen goes over on its round, and one that a large animal does')
/** He stands there, all that is kept in a pen up and on its round, and `to` nothing else that lives about. */
const put = ({ act, x }: Under, { at, feet }: { readonly at: Vec2; readonly feet: number }): BreachAct => {
  const b = act.breach, own = (a: Actor): boolean => (x.h.keeps!.pack === null ? a.pack === null && a.pen === x.h.pen : a.pack === x.h.keeps!.pack)
  return { ...act, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(3000), actors: b.actors.map((a) => (own(a) ? a : { ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' }, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z) => ({ ...z, risen: z.risen.map(() => tickOf(1)) })) }, player: { ...b.player, at, feet, yaw: 0, pitch: 0, underground: null, inside: null, sprintLeft: 6 } } }
}
const mine = (u: Under, act: BreachAct): readonly Actor[] => act.breach.actors.filter((a) => a.mode !== 'dead' && (u.x.h.keeps!.pack === null ? a.pack === null && a.pen === u.x.h.pen : a.pack === u.x.h.keeps!.pack))
/** So many seconds, and whether one of its own stood over the grate and growled down; `input` by the tick. */
function goes(u: Under, from: BreachAct, seconds: number, input: (t: number) => FirstPersonInput = () => IDLE_INPUT): { readonly act: BreachAct; readonly growled: readonly { readonly at: Vec2 }[]; readonly over: number } {
  let act = from, over = 0
  const events: GameEvent[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const next = stepNight(act, input(t))
    act = next.act
    events.push(...next.events)
    if (mine(u, act).some((a) => distance(a.at, u.g.at) < 1)) over++
  }
  return { act, growled: events.flatMap((e) => (e.kind === 'growlsDown' ? [{ at: e.at }] : [])), over: over / TICK_HZ }
}
/** Two rounds of the pen: a slow one that lay goes most of the first to come up with it. */
const ROUND = (u: Under): number => 2 * u.x.h.keeps!.roundSeconds

describe.each([['a pair', pair], ['a large one', large]] as const)('%s of a pen, and he under the grate in it', (_, u) => {
  const { act, g, x } = u, { level } = act

  it('comes round over the middle of the grate, and goes on over it', () => {
    const { keeps } = x.h, k = keeps!.over![0]!
    expect(keeps!.ring[k]).toEqual(g.at)
    // He is by it in the dark, still: nobody stops there, and some of it passes.
    const dark = goes(u, put(u, beside(act, g, 3)!), ROUND(u))
    expect(dark.over).toBeGreaterThan(0.2)
    expect(dark.growled).toEqual([])
    // A heavy one that lets a grate alone (../breaksIn.ts) has left it as it came by it.
    expect(mine(u, dark.act).every((a) => a.above === undefined || a.above.left === a.above.since)).toBe(true)
    expect(dark.act.breach.prowl!.find((m) => m.pack === keeps!.pack)?.above).toBeUndefined()
  }, 120_000)

  it('sees him in its light, stands on the bars and growls down at him, and goes on; it does not get at him', () => {
    const lit = goes(u, put(u, beside(act, g, 0)!), ROUND(u) + 12), dark = goes(u, put(u, beside(act, g, 3)!), ROUND(u) + 12)
    expect(lit.growled.length).toBeGreaterThan(0)
    // Who stands there as long as this has it break in (../breaksIn.test.ts): after that it steps back, and growls on its way and from the edge of the hole (island 6: once from 4.2 m, 2027-01-01).
    const broke = lit.act.breach.rooms!.grates?.some((q) => q.cell === g.cell && q.is === 'broken') === true, edge = broke ? BREAKS_IN.back.metres + 0.5 : 0
    expect(lit.growled.every((e) => within(e.at, penGround(level, x.h)) && distance(e.at, g.at) < Math.max(1.6, edge))).toBe(true)
    // It darkens it for some seconds more than one that only goes over, or for so long that the iron gives way.
    expect(broke || lit.over > dark.over + 2, `${lit.over} s over it, ${dark.over} s with him in the dark`).toBe(true)
    expect(lit.over).toBeLessThan(40)
    expect(lit.act.breach.hits).toEqual(act.breach.hits)
    expect(inATunnel(level, lit.act.breach.player)).toBe(true)
  }, 120_000)
})

// 2026-12-31, two who played a night by hand: "what kept ringing on the iron grates all night, I never found out". One of a flock stood on the bars, was drawn walking there, and they rang at every step of it.
it('what wanders in its pen and has come to a grate stands on it, and does not walk on the spot', () => {
  const { act, id, g } = firstWith(4, (n) => {
    const isle = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }).isle, there = layLeg(isle, startJourney(isle))
    return there.breach.actors.flatMap((a) => { const iron = a.pen === null || a.pack !== null || a.kind !== 'gallimimus' ? undefined : gratesIn(there.level, a.pen)[0]; return iron === undefined ? [] : [{ act: there, id: a.id, g: iron }] })[0] ?? null
  }, 24, 'a flock on its landing with a grate in its pen')
  // He stands under it, in the dark beside its light.
  const { at, feet } = beside(act, g, 4)!
  let now: BreachAct = { ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...act.breach.headline, phase: 'away' }, actors: act.breach.actors.map((a) => (a.id === id ? a : { ...a, mode: 'dead' as const })), player: { ...act.breach.player, at, feet, yaw: 0, pitch: 0, underground: null, inside: null } } }
  let stood = 0, trod = 0
  for (let t = 0; t < 420 * TICK_HZ; t++) {
    const was = now.breach.actors[id]!.at
    now = stepNight(now, IDLE_INPUT).act
    const a = now.breach.actors[id]!
    if (distance(a.at, was) > 1e-3 || !gratesIn(act.level, a.pen!).some((q) => distance(q.at, a.at) < 1)) continue
    stood++
    if (stood % TICK_HZ === 0 && frameOf(now, []).entities.find((e) => e.key === `actor:${id}`)?.clip === 'walk') trod++
  }
  expect(stood).toBeGreaterThan(3 * TICK_HZ)
  expect(trod).toBe(0)
}, 240_000)

describe('a look through an iron grate', () => {
  const { act, g, x } = large, { level } = act, kind = act.breach.actors.find((a) => a.pack === null && a.pen === x.h.pen)!.kind
  const him = (metres: number): BreachAct['breach']['player'] => ({ ...act.breach.player, ...beside(act, g, metres)!, yaw: 0, underground: null, inside: null }), over = (off: number): Pick<Actor, 'at' | 'feet' | 'kind'> => { const at = { x: g.at.x + off, z: g.at.z }; return { at, feet: groundAt(level, at), kind } }

  it('goes down to who stands in its light, and up from there', () => {
    expect(underGrate(level, him(0))).toBe(g)
    expect(animalSeesYou(level, over(0.4), him(0))).toBe(true)
    expect(youSee(level, him(0), over(0.4))).toBe(true)
  })
  it('goes to nobody through the ceiling, and he beside the light is in the dark', () => {
    expect(underGrate(level, him(3))).toBeNull()
    // A hunter's eyes; the tallest look down by it from across their pen.
    expect(animalSeesYou(level, { ...over(14), kind: 'velociraptor' }, him(0))).toBe(false)
    expect(youSee(level, him(3), over(14))).toBe(false)
  })
})

it('a large one that hears him go by under its grate comes to it, and quiet feet it does not hear', () => {
  const { act, g } = large, from = put(large, beside(act, g, 4.6)!), toAndFro = (crouch: boolean) => (t: number): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, crouch, yawDelta: t === 0 ? (g.northSouth ? 0 : Math.PI / 2) : t % 20 === 0 ? Math.PI : 0 })
  // Wherever it is on its round, brought to within its hearing.
  const near = { ...from, breach: { ...from.breach, actors: from.breach.actors.map((a) => (mine(large, from).includes(a) ? { ...a, at: { x: g.at.x + 9, z: g.at.z }, feet: groundAt(act.level, { x: g.at.x + 9, z: g.at.z }) } : a)) } }
  const loud = goes(large, near, 12, toAndFro(false)), quiet = goes(large, near, 12, toAndFro(true))
  expect(mine(large, loud.act)[0]!.above).toBeDefined()
  expect(loud.over).toBeGreaterThan(2)
  expect(mine(large, quiet.act)[0]!.above).toBeUndefined()
}, 120_000)

it('a sleeper of a pair hears him go by upright under its grate, sighs, and is up; in a crouch he goes by', () => {
  const { act, g, x } = pair, at = beside(act, g, 4.6)!, from = put(pair, at), b = from.breach, zone = act.level.rooms!.findIndex((r) => r.pens.includes(x.h)), n = act.level.rooms![zone]!.pens.indexOf(x.h)
  // Asleep, and one of them no farther from the grate than ten metres.
  const asleep: BreachAct = { ...from, breach: { ...b, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z) => ({ ...z, risen: z.risen.map(() => null) })) }, actors: b.actors.map((a) => (a.pack === x.h.keeps!.pack ? { ...a, at: { x: g.at.x + 8, z: g.at.z }, feet: groundAt(act.level, { x: g.at.x + 8, z: g.at.z }) } : a)) } }
  const paces = (crouch: boolean) => (t: number): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, crouch, yawDelta: t === 0 ? (g.northSouth ? 0 : Math.PI / 2) : t % 20 === 0 ? Math.PI : 0 })
  const up = (a: BreachAct): boolean => a.breach.rooms!.zones[zone]!.risen[n] !== null
  expect(up(goes(pair, asleep, 6, paces(false)).act)).toBe(true)
  expect(up(goes(pair, asleep, 6, paces(true)).act)).toBe(false)
}, 120_000)
