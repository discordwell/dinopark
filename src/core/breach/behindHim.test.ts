/**
 * R418 (playtest far-10, 2026-12-27, of its third siren: "nothing in the picture moved but the wheel. This one had nothing new. MINDED a little"): what each hall has of its own while he is at the wires behind its
 * terminal (R447; until then a siren). It comes, it goes once he has had it before his eyes or once they are out, and is there once in a night.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { stocked } from '../testing/stocked.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { TERMINAL } from '../data/terminal.ts'
import { HALL_IDS } from '../data/halls.ts'
import { TICK_HZ } from '../data/scale.ts'
import { OWN_OF, SCALE, STIRS, stirsAt } from '../data/silences.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { breachView } from '../view/firstPersonView.ts'
import { ownHandsOf } from '../view/ownHands.ts'
import { usableOf } from './usable.ts'
import { furnitureOf } from './roomFurniture.ts'
import { clockIn } from './behindHim.ts'
import { hallPoint } from './roomPlace.ts'
import { standsAt } from './terminal.ts'

// Its wires torn out takes some seconds in every hall, and minutes on a machine that is busy.
vi.setConfig({ testTimeout: 300_000 })
const laid = new Map<HeartId, BreachAct>()
beforeAll(() => {
  const played = playIsle(8, landingZoo(8), 'sensible', 22, { breeds: 'none' }).isle
  laid.set('landing', layLeg(played, startJourney(played)))
  for (const area of HALL_IDS) {
    const isle = areaOf(played, area) === undefined ? { ...played, areas: [...played.areas, stocked(8, area)] } : played, j = startJourney(isle), seen: HeartId[] = ['landing', area]
    // The second of four, over whose hall what lives there gathers as over the first.
    laid.set(area, layLeg(isle, { ...j, areas: [...seen, ...HALL_IDS.filter((h) => h !== area).slice(0, 2)], seen, done: ['landing'], leg: { kind: 'area', area } }))
  }
}, 600_000)

/** He stands at the terminal of `area` with what is done by hand there done (`left`: not), and nothing that hunts is about; `men` of the six live. */
function atSiren(area: HeartId, { left = false, men = 4 } = {}): BreachAct {
  const act = laid.get(area)!, { lever, hatches } = act.level.rooms![0]!, at = standsAt(act.level.rooms![0]!), b = act.breach
  return {
    ...act, breach: {
      ...b, opening: null, armed: true, phase: 'crossing', tick: 5000 as Tick, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), withYou: act.park.detail.slice(0, men).map((m) => m.id),
      rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z) => ({ ...z, ...(left ? {} : { own: { share: 1, done: 2000 as Tick } }) })) },
      player: { ...b.player, at, yaw: lever.facing, pitch: 0, underground: hatches[0]!.pen, inside: null },
    },
  }
}
type Behind = Extract<GameEvent, { kind: 'behind' }>
/** So many seconds of `input`, his look turned by `turn` from the terminal and kept there by his own hand on the mouse, which is never still (`free`: it is, and his head goes its own way). */
function goes(from: BreachAct, seconds: number, input: Partial<FirstPersonInput>, turn = 0, free = false): { readonly act: BreachAct; readonly heard: readonly Behind[] } {
  let act: BreachAct = { ...from, breach: { ...from.breach, player: { ...from.breach.player, yaw: from.level.rooms![0]!.lever.facing + turn } } }
  const heard: Behind[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(act, { ...IDLE_INPUT, ...(free ? {} : { yawDelta: i % 2 === 0 ? 0.02 : -0.02 }), ...input })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
    heard.push(...next.events.filter((e): e is Behind => e.kind === 'behind'))
  }
  return { act, heard }
}
/** How far round the hand of the great face stands, in turns. */
const hand = (act: BreachAct): number => -breachView(act, []).entities.find((e) => e.key.endsWith(':behind:hand'))!.roll! / (2 * Math.PI)

/** The way from the terminal to a place of its hall, as a turn of his look from it. */
const turnTo = (act: BreachAct, p: { readonly x: number; readonly z: number }): number => { const { facing } = act.level.rooms![0]!.lever, at = standsAt(act.level.rooms![0]!); return Math.atan2(-(p.x - at.x), -(p.z - at.z)) - facing }

/** So many seconds from `act` on, a frame for each tick: the clip and second of the landing's bay, and when its monitor beats. */
function bayOver(from: BreachAct, seconds: number): { readonly clips: ReadonlySet<string | null>; readonly beats: readonly number[] } {
  const clips = new Set<string | null>(), beats = new Map<string, number>()
  let act = from
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const v = breachView(act, [])
    clips.add(v.entities.find((e) => e.asset === 'keeper.bay')!.clip)
    for (const m of v.moments ?? []) if (m.cue.sound === 'room.monitor' && !beats.has(m.key)) beats.set(m.key, i / TICK_HZ)
    act = goes(act, 1 / TICK_HZ, {}).act
  }
  return { clips, beats: [...beats.values()] }
}
// 548 (a playtester who mends lifts, 2026-12-27, of the first siren: "I was afraid it would wake it. It did not: hm.").
it('who sleeps in the first hall\'s bay stirs once its terminal is dumb, its heart quicker, and sinks back', () => {
  const act = atSiren('landing'), bay = furnitureOf(act.level.rooms![0]!).find((f) => f.kind === 'bay')
  expect(bay).toBeDefined()
  const asleep = bayOver(act, 12)
  expect([...asleep.clips]).toEqual(['idle'])
  const wound = goes(act, TERMINAL.seconds + 0.1, { use: true }).act
  expect(wound.breach.rooms!.zones[0]!.thrownAt).toBeDefined()
  const stirs = bayOver(wound, 8), after = bayOver(goes(wound, STIRS.over + 0.2, {}).act, 12)
  expect([...stirs.clips]).toEqual(['stir'])
  // At the terminal, that far from it, he hears nothing of it but while it stirs: more than one beat a second.
  expect(stirs.beats.length).toBeGreaterThan(8)
  expect([...after.clips]).toEqual(['idle'])
  // As slow as before it, whichever part of a beat it is looked at in.
  expect(Math.abs(after.beats.length - asleep.beats.length)).toBeLessThanOrEqual(1)
  expect(after.beats.length).toBeLessThan(8)
  expect([stirsAt(0), stirsAt(4), stirsAt(STIRS.over)]).toEqual([{ up: 0, eye: 0 }, { up: 1, eye: 1 }, { up: 0, eye: 0 }])
})

describe('every hall', () => {
  it.each(HALL_IDS.filter((h) => h !== 'aviary' && h !== 'townroad'))('has one thing of its own while he is at the wires, that is over once they are out: %s', (area) => {
    const wound = goes(atSiren(area), TERMINAL.seconds + 0.1, { use: true }), after = goes(wound.act, 20, {})
    const steps = [...wound.heard, ...after.heard].map((e) => e.step)
    expect(wound.act.breach.rooms!.zones[0]!.thrownAt).toBeDefined()
    expect(new Set(wound.heard.map((e) => e.what))).toEqual(new Set([OWN_OF[area]]))
    expect(steps.filter((s) => s === 'goes')).toHaveLength(1)
    expect(steps.at(-1)).toBe('goes')
  })

  // Seen on the page, 2026-12-27: the larder's bundles, hung by a pivot up at their rail, were gone. What has its place over the ground is not drawn while he is below it (fpScreen.ts `roof`).
  it('has every piece of it placed under the ground, where it is drawn', () => {
    for (const area of HALL_IDS) {
      const act = goes(atSiren(area, { left: true }), 6, { use: true }).act, v = breachView(act, []), own = v.entities.filter((e) => e.key.includes(':behind:'))
      if (area === 'safari') expect(own).toHaveLength(12)
      for (const e of own) expect(e.at.y, `${area}: ${e.key}`).toBeLessThan(-1 - v.room!.deeper)
    }
  })

  it('has another than every other',() => expect(new Set(Object.values(OWN_OF)).size).toBe(HALL_IDS.length))

  it('takes the light at the cliffs, whichever of his night it is, and nowhere else', () => {
    for (const area of HALL_IDS) for (const silence of [undefined, 'answered', 'nobody'] as const) {
      const at = atSiren(area), { silence: _s, ...room } = at.level.rooms![0]!, act = goes({ ...at, level: { ...at.level, rooms: [{ ...room, ...(silence === undefined ? {} : { silence }) }] } }, 6, { use: true }).act
      expect(breachView(act, []).room!.current ?? 1, `${area}, ${silence}`).toBe(area === 'aviary' ? 0 : 1)
    }
  })

  it('has no eggs answer while their mother is heard over the roof', () => {
    expect(goes(atSiren('hatchery', { left: true }), 9, { use: true }).heard).toEqual([])
    const last = atSiren('hatchery', { left: true }), nobody = { ...last, level: { ...last.level, rooms: [{ ...last.level.rooms![0]!, silence: 'nobody' as const }] } }
    expect(goes(nobody, 9, { use: true }).heard.length).toBeGreaterThan(5)
  })
})

// The owner, 2026-12-27: "I like the scene with the eggs where the character keeps glancing back over their shoulder."
describe('the eggs', () => {
  it('tap from the first pull on, go on under his eyes as his head goes round, and on into the stillness; then they are still, all at once', () => {
    const at = atSiren('hatchery'), before = goes(at, TERMINAL.pulls[0]! - 0.2, { use: true }, 0, true), on = goes(before.act, TERMINAL.seconds - TERMINAL.pulls[0]! + 0.4, { use: true }, 0, true), after = goes(on.act, 8, {}, 0, true)
    expect(before.heard).toEqual([])
    expect(on.heard.length).toBeGreaterThan(10)
    expect([on.act.breach.rooms!.zones[0]!.thrownAt !== undefined, on.heard.some((e) => e.step === 'goes')]).toEqual([true, false])
    expect(after.heard.filter((e) => e.step === 'goes')).toHaveLength(1)
  })
})

describe("the town road's clock", () => {
  it.each([0, 1, 4, 6])('strikes a card for each who lives, and for each who does not one lies before it: %i of the six', (men) => {
    const at = atSiren('townroad', { men }), wound = goes(at, TERMINAL.seconds + 9, { use: true })
    expect(wound.heard.map((e) => e.step)).toEqual(Array.from({ length: men }, (_, i) => i + 1))
    const cards = (act: BreachAct): number => breachView(act, []).entities.filter((e) => e.key.includes(':behind:card:')).length
    expect([cards(at), cards(wound.act)]).toEqual([6 - men, 6 - men])
  })

  it('does not strike while he looks, and leaves none out for it', () => {
    const begun = goes(atSiren('townroad'), 3, { use: true }), clock = turnTo(begun.act, clockIn(begun.act.level.rooms![0]!)!.at)
    const looks = goes(begun.act, 5, { use: true }, clock), rest = goes(looks.act, 12, { use: true })
    expect(looks.heard).toEqual([])
    expect([...begun.heard, ...rest.heard].map((e) => e.step)).toEqual([1, 2, 3, 4])
  })
})

describe("the stables' scale", () => {
  it('goes up as he works, sinks once he looks round at it, and is not there a second time', () => {
    const begun = goes(atSiren('stables'), 0.5, { use: true }), wound = goes(begun.act, 7.4, { use: true })
    expect(hand(begun.act)).toBe(0)
    expect(hand(wound.act)).toBeGreaterThan(0.6)
    expect(wound.heard.map((e) => e.step)).toEqual(wound.heard.map((_, i) => i + 1))
    // His arm stays behind the casing as he looks over his shoulder: he sees it high, and then it goes.
    const looks = goes(wound.act, 0.4, { use: true }, Math.PI)
    expect(looks.heard.map((e) => e.step)).toEqual(['goes'])
    expect(hand(looks.act)).toBeGreaterThan(0.6)
    const gone = goes(looks.act, 3, { use: true }, Math.PI)
    expect([hand(gone.act), gone.heard.length]).toEqual([0, 0])
    expect(gone.act.breach.rooms!.zones[0]!.thrownAt, 'and the wires come out all the same').toBeDefined()
  })

  it('sinks by itself where he never looked, a moment after they are out, and one that let go hears nothing step off', () => {
    const held = goes(atSiren('stables'), TERMINAL.seconds + 4, { use: true })
    expect(held.heard.filter((e) => e.step === 'goes')).toHaveLength(1)
    expect(hand(held.act)).toBe(0)
    const dropped = goes(goes(goes(atSiren('stables'), 4, { use: true }).act, 0.1, { moveZ: -1 }).act, 10, {})
    expect([hand(dropped.act), dropped.heard.filter((e) => e.step === 'goes').length]).toEqual([0, 0])
    expect(hand(goes(dropped.act, 7, { use: true }).act), 'begun again it comes again').toBeGreaterThan(0.5)
  })

  it('stands a little round for a man, so that whoever stepped on it before knows what it is', () => {
    const act = atSiren('stables'), room = act.level.rooms![0]!, on = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: hallPoint(room, SCALE.plate) } } }
    expect(hand(act)).toBe(0)
    expect(hand(goes(on, 0.1, {}).act)).toBeCloseTo(SCALE.his * SCALE.turns, 5)
  })
})

// R447, in place of the wind that tore the siren's crank out of his hand (R354).
describe('the high land', () => {
  it('has the rain behind its terminal: it bites him at the first pull, and he says what it was; its louvres shut, the wires come out', () => {
    const wet = atSiren('high', { left: true }), told: string[] = []
    let act = wet
    for (let i = 0; i < 6 * TICK_HZ; i++) {
      const next = advanceBreach(act, { ...IDLE_INPUT, use: i < 3 })
      if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
      act = next.state
      told.push(...next.events.flatMap((e) => (e.kind === 'wires' && e.what !== 'feels' ? [e.what] : [])), ...breachView(act, next.events).sounds.flatMap((c) => (c.line === undefined ? [] : [c.line])))
    }
    // (What it is he says as he first comes into a hall.)
    expect(told.filter((x) => x !== 'you.room')).toEqual(['in', 'stings', 'you.wet'])
    expect([act.breach.rooms!.arm, act.breach.rooms!.zones[0]!.thrownAt, act.breach.rooms!.zones[0]!.lever]).toEqual([undefined, undefined, 0])
    expect(goes(atSiren('high'), TERMINAL.seconds + 0.2, { use: true }).act.breach.rooms!.zones[0]!.thrownAt).toBeDefined()
  })
})

// 585 (playtest far-11, 2026-12-27: "WISHED TO PUNCH A CARD").
describe('the time clock under the town road', () => {
  it('takes his card: a stroke, into the rack that points down, and punched again into the one that points up; and nothing else comes of it', () => {
    const from = atSiren('townroad'), room = from.level.rooms![0]!, clock = clockIn(room)!, at = { x: clock.at.x + 1.35 * clock.front.x, z: clock.at.z + 1.35 * clock.front.z }
    const stands: BreachAct = { ...from, breach: { ...from.breach, player: { ...from.breach.player, at, yaw: Math.atan2(clock.front.x, clock.front.z) } } }
    const go = (act: BreachAct, seconds: number, use: boolean): { readonly act: BreachAct; readonly struck: readonly string[] } => {
      let a = act
      const struck: string[] = []
      for (let i = 0; i < seconds * TICK_HZ; i++) {
        const next = advanceBreach(a, { ...IDLE_INPUT, use: use && i < 3 })
        if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
        a = next.state
        struck.push(...next.events.flatMap((e) => (e.kind === 'punched' ? [e.rack] : [])))
      }
      return { act: a, struck }
    }
    const card = (a: BreachAct): { readonly x: number; readonly z: number; readonly y: number } | undefined => breachView(a, []).entities.find((e) => e.key.endsWith(':behind:his'))?.at
    const side = (p: { readonly x: number; readonly z: number }): number => (p.x - clock.at.x) * clock.front.z - (p.z - clock.at.z) * clock.front.x
    expect(usableOf(stands.level, stands.breach)?.kind).toBe('card')
    expect(card(stands)).toBeUndefined()
    const goes_ = go(stands, 0.5, true), hand_ = ownHandsOf(goes_.act, breachView(goes_.act, []))!.reach!
    expect(goes_.struck).toEqual(['down'])
    // It is in his hand on the way.
    expect(Math.hypot(hand_.at.x - card(goes_.act)!.x, hand_.at.z - card(goes_.act)!.z)).toBeLessThan(0.05)
    const inn = go(goes_.act, 2, false).act
    expect(side(card(inn)!)).toBeGreaterThan(0.6)
    const out = go(inn, 2.5, true)
    expect(out.struck).toEqual(['up'])
    expect(side(card(out.act)!)).toBeLessThan(-0.4)
    expect(usableOf(out.act.level, out.act.breach)?.kind).not.toBe('card')
    expect([out.act.breach.rounds, out.act.breach.relaysOn, out.act.breach.withYou]).toEqual([from.breach.rounds, from.breach.relaysOn, from.breach.withYou])
  })
})
