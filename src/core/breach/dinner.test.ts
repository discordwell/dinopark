/** R435: the dinner nobody had brought her: that he can take it to its lift and send it up by plain inputs, what she does then, what she is like afterwards, and what is said of it in the morning. */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { HallWay } from '../../contract/room.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { dinedLastNight, saidWhy, withDeeds } from '../areas/deeds.ts'
import { BIG_ONE_NIGHT } from '../data/animals.ts'
import { DINNER } from '../data/dinner.ts'
import { TICK_HZ } from '../data/scale.ts'
import { groundAt } from '../ground/world.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { legTo, withKind, withPen } from '../testing/isleWith.ts'
import { nightDeeds } from '../journey/deeds.ts'
import { leftAs } from '../journey/gates.ts'
import { layLeg } from '../journey/legs.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { frameOf } from '../view/firstPersonView.ts'
import { alongOf } from '../view/roomPieces.ts'
import { dinesAt } from './animals/bigOneNight.ts'
import { dinnerHatch, dinnerNow, hasDinner, inItsFrame, leftAt, leverOf, liftAt, standsNow } from './dinnerAt.ts'
import { tunnelMetres } from './tunnelHappens.ts'
import { usableOf } from './usable.ts'
import { withLongWay } from '../testing/longWay.ts'

const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z)), wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** A zoo of a scripted island with a tyrannosaur of its own that is out: the scripted player keeps his, where he has one, in the landing or on the cliffs, so she is given a pen there. */
let night: BreachAct, isle: Isle, h: HallWay
beforeAll(() => {
  for (const seed of [4, 5, 6, 7, 8, 9]) {
    const played = playIsle(seed, landingZoo(seed), 'sensible', 16, { desk: 'good' }).isle
    for (const kind of ['townroad', 'woods', 'high'] as const) {
      const zoo = withKind(played, kind), hers = withPen(zoo.isle, zoo.id, 'tyrannosaurus'), laid = legTo(hers, zoo.id), zone = laid.level.rooms?.findIndex((r) => r.pens.some((p) => p.pen === laid.level.bigOne?.pen)) ?? -1, act = zone < 0 ? laid : withLongWay(laid, 60, zone, laid.level.bigOne!.pen!).act, its = dinnerHatch(act.level)
      if (its === null || dinesAt(act.level) === null) continue
      isle = hers; h = its.h
      night = { ...act, breach: { ...act.breach, tick: (120 * TICK_HZ) as Tick, armed: true, opening: null, phase: 'crossing', actors: act.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })) } }
      return
    }
  }
  throw new Error('on none of these islands is a tyrannosaur out over a hall of its own')
}, 300_000)

/** He stands in her tunnel, so far along the trolley from its middle and so far off it to the open side, looking at it. */
function by(along: number, off = -1.15, a: BreachAct = night): BreachAct {
  const s = standsNow(h, dinnerNow(a.breach, h)), at = add(add(s.at, scale(s.dir, along)), scale({ x: -s.dir.z, z: s.dir.x }, off)), { up: _u, feet: _f, jeep: _j, ...you } = a.breach.player
  return { ...a, breach: { ...a.breach, useHeld: false, player: { ...you, at, yaw: yawTo(at, s.at), pitch: -0.3, underground: h.id, inside: null, stance: 'walk' } } }
}
interface Went { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly seconds: number }
function goes(from: BreachAct, seconds: number, how: (a: BreachAct) => Partial<FirstPersonInput>, till: (a: BreachAct) => boolean = () => false): Went {
  let act = from, t = 0
  const events: GameEvent[] = []
  for (; t < seconds * TICK_HZ && !till(act); t++) {
    const r = advanceBreach(act, { ...IDLE_INPUT, ...how(act) })
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
    act = r.state; events.push(...r.events)
  }
  return { act, events, seconds: t / TICK_HZ }
}
const said = (w: Went): string[] => w.events.flatMap((e) => (e.kind === 'dinner' && e.what !== 'squeaks' ? [e.what] : []))
const its = (a: BreachAct) => a.breach.rooms!.dinner
/** E at its bar, then W till it stands on the lift. */
const pushed = (from: BreachAct): Went => { const took = goes(from, 0.1, () => ({ use: true })), on = goes(took.act, 90, () => ({ moveZ: 1 }), (a) => its(a)!.held === undefined); return { ...on, events: [...took.events, ...on.events] } }
/** The lever, turned to and held. */
const sentUp = (from: BreachAct): Went => goes(from, 12, (a) => { const p = a.breach.player, l = leverOf(h), u = usableOf(a.level, a.breach); return { yawDelta: wrap(yawTo(p.at, l) - p.yaw) * 0.3, moveZ: distance(p.at, l) > 1.1 ? 0.6 : 0, use: u?.kind === 'dinner' } }, (a) => its(a)?.sent !== undefined)

describe('her dinner (R435)', () => {
  it('stands in one passage and in no other, on its own, clear of the corner', () => {
    expect(night.level.rooms!.flatMap((r) => r.ways.filter((x) => hasDinner(night.level, r, x)))).toEqual([h])
    expect(leftAt(h)).toBeGreaterThan(3)
    expect(leftAt(h)).toBeLessThan(tunnelMetres(h) - 3)
    // The picture of it on the wall (keeper.along 12) stands there no more beside it.
    expect([...(alongOf(night.level).get(h) ?? new Map()).values()]).not.toContain(12)
    const below = frameOf(by(0), []).entities.filter((e) => e.asset === 'keeper.dinner')
    expect(below.map((e) => e.variant).sort()).toEqual([0, 3, 4, 5])
  })

  it('is taken hold of from wherever he stands by it, and he is round at its bar by himself; E, or his gun, and it is out of his hands', () => {
    for (const along of [-1.9, -1, 0, 1, 1.9]) {
      const a = by(along, Math.abs(along) > 1.5 ? -0.2 : -1), u = usableOf(a.level, a.breach)
      expect(u, `${along}`).toMatchObject({ kind: 'dinner', part: 'bar' })
      const took = goes(a, 1.4, () => ({ use: true }))
      expect(its(took.act)?.held).toBeDefined()
      const l = inItsFrame(h, its(took.act)!, took.act.breach.player.at)
      expect(l.along).toBeCloseTo(-DINNER.body.bar.back - DINNER.lean.back, 1)
      expect(Math.abs(l.off)).toBeLessThan(0.1)
      expect(its(goes(goes(took.act, 0.1, () => ({})).act, 0.1, () => ({ use: true })).act)?.held).toBeUndefined()
      expect(its(goes(took.act, 0.1, () => ({ fire: true })).act)?.held).toBeUndefined()
    }
    // From farther off than an arm and a step it is not.
    expect(usableOf(night.level, by(-4, 0).breach)?.kind).not.toBe('dinner')
  })

  it('nobody walks through it', () => {
    const a = by(-3, 0), went = goes(a, 4, () => ({ moveZ: 1 })), d = dinnerNow(went.act.breach, h)
    let act = a
    for (let i = 0; i < 4 * TICK_HZ; i++) { act = goes(act, 1 / TICK_HZ, () => ({ moveZ: 1 })).act; const l = inItsFrame(h, d, act.breach.player.at); expect(Math.abs(l.off) < DINNER.body.wide / 2 && Math.abs(l.along) < DINNER.body.long / 2).toBe(false) }
    // And he comes by it.
    expect(inItsFrame(h, d, act.breach.player.at).along).toBeGreaterThan(DINNER.body.long / 2)
  })

  it('rolls slowly, squeaking, to its lift; the lever sends it up; and she comes to it from wherever she is, eats a good minute and a half, and goes', () => {
    const roll = pushed(by(0)), metres = tunnelMetres(h) - leftAt(h)
    expect(its(roll.act)).toMatchObject({ pace: 0 })
    expect(roll.seconds).toBeGreaterThan(metres / 1.4)
    expect(roll.events.filter((e) => e.kind === 'dinner' && e.what === 'squeaks').length).toBeGreaterThan(metres / 1.4)
    const up = sentUp(roll.act)
    expect([...said(roll), ...said(up)]).toEqual(['takes', 'docks', 'up'])
    // Far off, as she is somewhere on the high ground.
    const { trap, stands } = dinesAt(night.level)!, at = goes(up.act, 60, () => ({}), (a) => its(a)!.ate !== undefined)
    expect(said(at)).toEqual(['there', 'eats'])
    expect(distance(at.act.breach.headline.at, stands)).toBeLessThan(2)
    expect(distance(trap, liftAt(h).at)).toBe(0)
    // Every tick of it she is there and nowhere else; her head is down in it.
    let act = at.act
    const eats = goes(act, DINNER.her.eats - 2, () => ({}), (a) => distance(a.breach.headline.at, stands) > 2)
    expect(eats.seconds).toBeGreaterThan(DINNER.her.eats - 3)
    act = eats.act
    expect(act.breach.headline.fed).toBe(true)
    const done = goes(act, 30, () => ({}), (a) => distance(a.breach.headline.at, stands) > 12)
    expect(said(done)).toEqual(['done'])
    expect(done.seconds).toBeLessThan(29)
    // It is there once.
    expect(usableOf(done.act.level, by(0, -1, done.act).breach)?.kind).not.toBe('dinner')
  }, 120_000)

  // Seen on the page, 2026-12-27: on day-6's rise of 0.79 m its height was put to it twice, and it hid all there is to see from under the lid.
  it('comes up out of the ground and not over it, where the hatch lies on a rise', () => {
    const { level } = night, rises = Array.from({ length: 1600 }, (_, k) => ({ x: 60 + (k % 40) * 15, z: 60 + Math.floor(k / 40) * 10 })).find((p) => [0, 3, -3].every((x) => [0, 3, -3].every((z) => groundAt(level, { x: p.x + x, z: p.z + z }) > 0.5)))
    expect(rises, 'ground of some height').toBeDefined()
    const by_ = { x: rises!.x - h.at.x, z: rises!.z - h.at.z }, there: HallWay = { ...h, at: rises!, mouth: add(h.mouth, by_), ...(h.bend === undefined ? {} : { bend: add(h.bend, by_) }) }
    const on: BreachAct = { ...night, level: { ...level, rooms: level.rooms!.map((r) => ({ ...r, ways: r.ways.map((x) => (x === h ? there : x)) })) }, breach: { ...night.breach, rooms: { ...night.breach.rooms!, dinner: { pen: h.id, metres: 999, pace: 0, rolled: 9, sent: 1 as Tick, ate: 5 } }, player: { ...night.breach.player, at: add(rises!, { x: 7, z: 0 }), underground: null, inside: null, feet: groundAt(level, add(rises!, { x: 7, z: 0 })) } } }
    const seen = frameOf(on, []).entities.filter((e) => e.asset === 'keeper.dinner')
    expect(seen.map((e) => e.key).sort()).toEqual(['dinner:platform', 'dinner:trap', 'dinner:trolley'])
    for (const e of seen) expect(Math.abs(e.at.y - groundAt(level, e.at)), e.key).toBeLessThan(0.1)
  })

  it('is where it was left when a night that was put away is opened again', () => {
    const half = goes(goes(by(0), 0.1, () => ({ use: true })).act, 6, () => ({ moveZ: 1 })).act, j = half.journey!
    const again = openNight(encodeNight(half, 0), layLeg(isle, j))!
    expect(its(again)).toEqual(its(half))
    // And she goes on with it who was at it. (Seen on the page, 2026-12-27: where it is not worked out yet how she gets about, as in a night just opened from a state, she went off from it, at him.)
    const at = goes(sentUp(pushed(by(0)).act).act, 60, () => ({}), (a) => (its(a)!.ate ?? 0) > 3).act
    const on = goes({ ...at, level: structuredClone(night.level) }, 4, () => ({}))
    expect(on.act.breach.headline.hunt?.leg).toBe('dines')
    expect(its(on.act)!.ate!).toBeGreaterThan(6.5)
  }, 120_000)

  it('has her look at him a long while before she comes at him, once she has been fed', () => {
    const rears = (fed: boolean): number => {
      const { headline } = night.breach, at = dinesAt(night.level)!.stands, you = add(at, scale({ x: 1, z: 0 }, 0)), a: BreachAct = { ...night, breach: { ...night.breach, tick: (200 * TICK_HZ) as Tick, player: { ...night.breach.player, at: { x: you.x + 5, z: you.z }, underground: null, inside: null, stance: 'walk' }, headline: { ...headline, phase: 'called', at, goal: at, ...(fed ? { fed: true as const } : {}), hunt: { leg: 'about', since: 0 as Tick, sensors: 0, crossed: 0 } } } }
      const met = goes(a, 1, () => ({}), (x) => x.breach.headline.phase === 'striking')
      expect(met.act.breach.headline.phase).toBe('striking')
      return ((met.act.breach.headline.hunt!.rears! as number) - (met.act.breach.tick as number)) / TICK_HZ
    }
    expect(rears(false)).toBeCloseTo(BIG_ONE_NIGHT.rears.seconds, 0)
    expect(rears(true)).toBeCloseTo(BIG_ONE_NIGHT.rears.seconds + DINNER.fed.looks, 0)
  })

  it('is spoken of once in the morning, where she lives and has her pen', () => {
    const area = (night.journey!.leg as { readonly area: Isle['areas'][number]['id'] }).area, sent = { ...night, breach: { ...night.breach, rooms: { ...night.breach.rooms!, dinner: { pen: h.id, metres: 1, pace: 0, rolled: 0, sent: 1 as Tick } } } }
    const left = leftAs(sent, area), card = { fates: [] } as unknown as Parameters<typeof nightDeeds>[2]
    expect(left.dined).toBe(h.id)
    expect(leftAs(night, area).dined).toBeUndefined()
    const told = (more: object): readonly { readonly what: string }[] => nightDeeds(isle, { ...night.journey!, past: [{ ...left, ...more }] }, card, isle.day)
    expect(told({})).toContainEqual({ what: 'dinner', area, day: isle.day, pen: h.id })
    expect(told({ dead: [{ home: h.id, count: 1 }] }).some((d) => d.what === 'dinner')).toBe(false)
    const morning = withDeeds({ ...isle, deeds: [], seenWhy: [] }, [{ what: 'dinner', area, day: isle.day, pen: h.id as number }])
    expect(dinedLastNight(morning)).toMatchObject({ area, pen: h.id })
    expect(dinedLastNight(saidWhy(morning, 'dinner')!)).toBeNull()
    expect(dinedLastNight({ ...morning, day: isle.day + 2 })).toBeNull()
  })
})
