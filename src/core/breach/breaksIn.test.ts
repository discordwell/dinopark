/** A heavy one breaks in through an iron grate over his tunnel (breaksIn.ts), and the hole that is there from then on (holes.ts): told before it comes, survived, climbed by, come in by, and there again in a night that was kept. And he shuts the open door of an empty pen behind him (rooms.ts). */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { LandGrate } from '../../contract/land.ts'
import type { GrateNight } from '../../contract/room.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { BREAKS_IN } from '../data/breaksIn.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { onwardInTunnel, tunnelMetres } from '../ground/tunnelNet.ts'
import { HUNTER, openNear, wayBetween } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { floorBelow, halfOfGrate } from '../land/place/below.ts'
import { firstWith } from '../testing/isleWith.ts'
import { stepNight } from '../testing/oneNight.ts'
import { inATunnel } from './aloft.ts'
import { holesIn, rimOf } from './holes.ts'
import { penGround, pensIn, within, type PenAt } from './roomPlace.ts'

/** Some metres before the rim of a hole at that grate, by which one comes to it. */
const before = ({ level }: BreachAct, q: LandGrate): Spot | null => { const rim = rimOf(level, q)[0]; return rim === undefined ? null : openNear(level, 'small', { ...add(rim, scale(add(rim, scale(q.at, -1)), 3)), y: rim.y }, 8) }
/** The landing of the first island with a heavy one whose round goes over a grate of its pen, an empty pen by whose open door one comes in, a pair of raptors that walks free, and a grate outside the pens. */
const { laid, x, g, empty, pack, open } = firstWith(5, (n) => {
  const isle = playIsle(n, landingZoo(n), 'sensible', 14, { keepers: 'tunnel' }).isle, act = layLeg(isle, startJourney(isle)), { level, breach: b } = act, dug = level.land?.below
  if (dug === undefined) return null
  const heavy = pensIn(level).flatMap((p): { readonly x: PenAt; readonly g: LandGrate }[] => {
    const kind = level.animals.find((a) => a.pen === p.h.pen)?.species, k = p.h.keeps?.over?.[0], on = k === undefined ? undefined : dug.grates.find((q) => distance(q.at, p.h.keeps!.ring[k]!) < 0.1)
    return on === undefined || kind === undefined || p.h.keeps!.pack !== null || BREAKS_IN.tonnes[kind] < BREAKS_IN.from ? [] : [{ x: p, g: on }]
  })[0]
  const out = pensIn(level).find((p) => p.h.hold === 'out' && p.h.comesUp === true && dug.doors.some((d) => d.pen === p.h.pen && d.open === true)), free = level.prowl?.rounds.find((r) => r.pen === undefined && b.actors.some((a) => a.pack === r.pack && a.kind === 'velociraptor'))?.pack
  const lies = dug.grates.find((q) => { const near = before(act, q); return near !== null && !pensIn(level).some((p) => within(q.at, penGround(level, p.h))) && wayBetween(level, HUNTER('velociraptor'), near, rimOf(level, q)[0]!, 60)?.there === true })
  return heavy === undefined || out === undefined || free === undefined || free === null || lies === undefined ? null : { laid: act, ...heavy, empty: out, pack: free, open: lies }
})
const { level } = laid, dug = level.land!.below!, along = (q: LandGrate, m: number): Vec2 => add(q.at, q.northSouth ? { x: 0, z: m } : { x: m, z: 0 }), floor = (p: Vec2): number => floorBelow(dug, p.x, p.z)!
/** The way along its tunnel from under a grate that goes on for so many metres. */
const on = (q: LandGrate, metres: number): Vec2 => [1, -1].map((s) => along(q, s * metres)).find((p) => tunnelMetres(level, q.at, p) < metres + 2)!
function night(at: Vec2, more: Partial<BreachState>, yaw = 0): BreachAct {
  const b = laid.breach
  return { ...laid, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, ...more, player: { ...b.player, at, feet: floor(at), yaw, pitch: 0, underground: null, inside: null, sprintLeft: 6 } } }
}
const mine = (a: Actor): boolean => a.pack === null && a.pen === x.h.pen, gone = (a: Actor): Actor => ({ ...a, mode: 'dead' })
/** Its large one on the bars, and nothing else about; the grate has borne so much. */
const under = (borne: number): Partial<BreachState> => ({ actors: laid.breach.actors.map((a) => (mine(a) ? { ...a, at: { x: g.at.x + 0.3, z: g.at.z + 0.2 }, feet: g.top, mode: 'home', timer: 0 } : gone(a))), rooms: { ...laid.breach.rooms!, zones: laid.breach.rooms!.zones.map((z) => ({ ...z, risen: z.risen.map(() => tickOf(1)) })), ...(borne > 0 ? { grates: [{ cell: g.cell, is: 'bears', borne }] } : {}) } })
const broken = (q: LandGrate): readonly GrateNight[] => [{ cell: q.cell, is: 'broken', at: tickOf(0) }]
interface Told { readonly act: BreachAct; readonly events: readonly { readonly t: number; readonly e: GameEvent }[]; readonly all: readonly BreachAct[] }
function goes(from: BreachAct, seconds: number, input: (act: BreachAct, t: number) => FirstPersonInput = () => IDLE_INPUT, till: (act: BreachAct) => boolean = () => false): Told {
  let act = from
  const events: { t: number; e: GameEvent }[] = [], all: BreachAct[] = []
  for (let k = 0; k < seconds * TICK_HZ && !till(act); k++) { const next = stepNight(act, input(act, k)); act = next.act; all.push(act); for (const e of next.events) events.push({ t: k / TICK_HZ, e }) }
  return { act, events, all }
}
/** One of them has set foot in his tunnel. */
const comesIn = (told: Told): boolean => told.all.some((a) => a.breach.prowl!.some((m) => m.inside?.went !== undefined))
const at = (told: Told, kind: GameEvent['kind']): readonly number[] => told.events.filter(({ e }) => e.kind === kind).map(({ t }) => t)
const walks = (act: BreachAct, to: Vec2): FirstPersonInput => { const p = act.breach.player, yaw = Math.atan2(p.at.x - to.x, p.at.z - to.z), by = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)); return { ...IDLE_INPUT, yawDelta: by, moveZ: distance(p.at, to) > 0.3 && Math.abs(by) < 0.5 ? 1 : 0 } }
const inHole = (q: LandGrate, p: Vec2): boolean => { const h = halfOfGrate(q); return Math.abs(p.x - q.at.x) < h.x && Math.abs(p.z - q.at.z) < h.z }

/** He stands under it till it has come down and what did it has drawn back. */
const stays = goes(night(g.at, under(0.9)), 40, () => IDLE_INPUT, (a) => a.breach.rooms?.grates?.some((q) => q.is === 'broken' && q.by === undefined) === true)

describe('something heavy breaks in through an iron grate over his tunnel', () => {
  it('trickles, groans once, and gives him three seconds and more; who stays under it is hurt once', () => {
    const [earth, groan, down] = [at(stays, 'grateGives'), at(stays, 'grateGroans'), at(stays, 'breaksIn')]
    expect([earth.length, groan.length, down.length]).toEqual([1, 1, 1])
    expect(groan[0]).toBeGreaterThan(earth[0]!)
    expect(down[0]! - earth[0]!).toBeGreaterThanOrEqual(3)
    expect(at(stays, 'hurt')).toEqual(down)
  })
  it('kills nobody: one who is hurt already is no worse for it', () => {
    const hurt = goes(night(g.at, { ...under(1), hurt: { at: tickOf(2000), by: 'headline' } }), 8)
    expect(at(hurt, 'breaksIn')).toHaveLength(1)
    expect([...at(hurt, 'hit'), ...at(hurt, 'reloaded'), ...at(hurt, 'hurt')]).toEqual([])
  })
  it('does nothing to one who goes on when the earth trickles', () => {
    const to = on(g, 6), away = goes(night(g.at, under(1)), 12, (act) => (act.breach.rooms!.grates![0]!.is === 'bears' ? IDLE_INPUT : walks(act, to)))
    expect(at(away, 'breaksIn')).toHaveLength(1)
    expect(at(away, 'hurt')).toEqual([])
  })
  it('gives under one that has borne little only where he stands long under it', () => {
    const soon = goes(night(g.at, under(0)), 4)
    expect(at(soon, 'grateGives')).toEqual([])
  })
  it('does not come down itself, and goes round the hole from then on', () => {
    const later = goes(stays.act, 150)
    expect(later.all.some((a) => a.breach.actors.some((q) => mine(q) && inHole(g, q.at)))).toBe(false)
    expect(later.all.some((a) => a.breach.actors.some((q) => mine(q) && distance(q.at, g.at) > 12))).toBe(true)
  })
})

describe('the hole', () => {
  it('leaves him a way by it, and he climbs out over the earth and down again', () => {
    const [from, to] = [on(g, 5), add(g.at, scale(add(on(g, 5), scale(g.at, -1)), -1))], start = night(from, { ...under(0), actors: laid.breach.actors.map(gone), rooms: { ...laid.breach.rooms!, grates: broken(g) } })
    if (tunnelMetres(level, g.at, to) < 8) expect(distance(goes(start, 12, (act) => walks(act, onwardInTunnel(level, act.breach.player.at, to))).act.breach.player.at, to)).toBeLessThan(1)
    const hole = holesIn(level, { grates: broken(g) })[0]!, foot = night(hole.earth.foot, { actors: laid.breach.actors.map(gone), rooms: { ...laid.breach.rooms!, grates: broken(g) } }, Math.atan2(hole.earth.foot.x - hole.earth.at.x, hole.earth.foot.z - hole.earth.at.z))
    const out = goes(foot, 3, (_a, t) => ({ ...IDLE_INPUT, use: t < 5 }))
    expect(inATunnel(level, out.act.breach.player)).toBe(false)
    expect(out.act.breach.player.feet).toBeCloseTo(groundAt(level, out.act.breach.player.at), 1)
    // He does not walk into it, however he goes at it; and goes down by it.
    const at_ = goes(out.act, 3, (act) => walks(act, g.at)), down = goes(at_.act, 4, (act, t) => ({ ...walks(act, g.at), moveZ: 0, use: t > 10 && t < 16 }))
    expect(at_.all.some((a) => inHole(g, a.breach.player.at))).toBe(false)
    expect(inATunnel(level, down.act.breach.player)).toBe(true)
  })
  it('is there again in a night that was kept, on its own ground and on another', () => {
    const { rooms } = stays.act.breach
    for (const ground of [stays.act.ground, 'another']) {
      const again = openNight(encodeNight({ ...stays.act, ...(ground === undefined ? {} : { ground }) }, 0), { ...laid, breach: laid.breach })!
      expect(again.breach.rooms!.grates).toEqual(rooms!.grates)
    }
  })
  it('lets small ones in after him', () => {
    const b = laid.breach, near = before(laid, open)!, stands = on(open, 9)
    let k = 0
    const start = night(stands, { rooms: { ...b.rooms!, grates: broken(open) }, actors: b.actors.map((a) => (a.pack === pack ? { ...a, at: { x: near.x + 0.8 * k++, z: near.z }, feet: near.y, mode: 'stalk' as const } : gone(a))), prowl: b.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'coming' as const, since: tickOf(2900), hadYou: tickOf(2999), sure: 1, sensed: { ...open.at, y: open.floor } } : m)) })
    const told = goes(start, 25)
    expect(comesIn(told)).toBe(true)
    expect(told.all.some((a) => a.breach.actors.some((q) => q.mode !== 'dead' && inATunnel(level, q)))).toBe(true)
    // What bites him in there has growled.
    if (at(told, 'hurt').length > 0) expect(Math.min(...at(told, 'strikeStart'), ...at(told, 'tell'))).toBeLessThan(at(told, 'hurt')[0]!)
  })
})

describe('the open door of an empty pen', () => {
  const d = dug.doors.find((q) => q.pen === empty.h.pen)!, inside = add(d.at, scale(d.out, -1)), b = laid.breach, out = add(d.at, scale(d.out, 5)), look = Math.atan2(-d.out.x, -d.out.z)
  let k = 0
  const chased = night(inside, { actors: b.actors.map((a) => (a.pack === pack ? { ...a, at: add(out, { x: 0.9 * k++, z: 0 }), feet: groundAt(level, out), mode: 'stalk' as const } : gone(a))), prowl: b.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'coming' as const, since: tickOf(2900), hadYou: tickOf(2999), sure: 1, sensed: { ...d.at, y: d.y } } : m)) }, look)
  it('lets them in after him while it stands open, and not once he has shut it', () => {
    expect(comesIn(goes(chased, 14))).toBe(true)
    expect(comesIn(goes(chased, 14, (_a, t) => ({ ...IDLE_INPUT, use: t < 4 })))).toBe(false)
  })
  it('is one like any other then: it stops him, and E takes him through', () => {
    const shut = goes(night(inside, { actors: b.actors.map(gone) }, look), 1, (_a, t) => ({ ...IDLE_INPUT, use: t < 4 })), stopped = goes(shut.act, 2, () => ({ ...IDLE_INPUT, moveZ: 1 })), side = (a: BreachAct): number => (a.breach.player.at.x - d.at.x) * d.out.x + (a.breach.player.at.z - d.at.z) * d.out.z
    expect(side(stopped.act)).toBeLessThan(0)
    expect(side(goes(stopped.act, 2, (_a, t) => ({ ...IDLE_INPUT, use: t < 4 })).act)).toBeGreaterThan(0)
  })
})
