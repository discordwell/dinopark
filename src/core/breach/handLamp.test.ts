/**
 * R381: the hand lamp of an area's own hall, and the animals over its doors. In every such hall one stands where a person can stand by it and take it; the landing's has none; he carries one all night;
 * its key is told once and puts it out at the press; while it burns he is in light to what is awake.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { atTheDoorAgain } from './hits.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { stocked } from '../testing/stocked.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { HALL_IDS } from '../data/halls.ts'
import { LAMP } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, stepInto } from '../journey/legs.ts'
import { lostRounds } from '../testing/roundsFound.ts'
import { breachView } from '../view/firstPersonView.ts'
import { nameSpots } from '../view/roomPieces.ts'
import { lampBurns, lampIn } from './handLamp.ts'
import { looseNow } from './looseRounds.ts'
import { add, distance } from '../geom/vec2.ts'
import { tunnelWay } from './roomPlace.ts'
import { offLook, usableOf } from './usable.ts'

const laid = new Map<HeartId, BreachAct>()
beforeAll(() => {
  const played = playIsle(8, landingZoo(8), 'sensible', 22, { breeds: 'none' }).isle
  for (const area of ['landing', ...HALL_IDS] as const) {
    const isle = areaOf(played, area) === undefined ? { ...played, areas: [...played.areas, stocked(8, area)] } : played, j = startJourney(isle), seen: HeartId[] = area === 'landing' ? [area] : ['landing', area]
    laid.set(area, layLeg(isle, { ...j, areas: seen, seen, done: seen.slice(0, -1), leg: { kind: 'area', area } }))
  }
}, 600_000)

/** He stands by the lamp of that hall, or by a dressing that lies in it, looking at it. */
function byIt(area: HeartId, what: 'lamp' | 'roll' = 'lamp'): BreachAct {
  const act = laid.get(area)!, { level, breach: b } = act, zone = level.rooms!.length - 1, l = what === 'lamp' ? lampIn(level, zone)! : looseNow(level, b).find((r) => r.what === 'roll' && r.zone === zone)!
  const from = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ x: l.at.x + 0.9 * Math.sin((k * Math.PI) / 4), z: l.at.z + 0.9 * Math.cos((k * Math.PI) / 4) }))
  for (const at of from) {
    const is: BreachAct = { ...act, breach: { ...b, opening: null, armed: true, tick: 5000 as Tick, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, yaw: Math.atan2(-(l.at.x - at.x), -(l.at.z - at.z)), pitch: -0.9, inside: null, underground: level.rooms![zone]!.hatches[0]!.pen } } }
    const u = usableOf(level, is.breach)
    if (u?.kind === 'rounds' && u.rounds.id === l.id) return is
  }
  throw new Error(`the lamp of ${area} comes to nobody's hand`)
}
function step(act: BreachAct, input: Partial<FirstPersonInput>): { readonly act: BreachAct; readonly events: readonly GameEvent[] } {
  const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}

// 430 (playtest far-9, before the nursery's open box: "with a ROLL in it and my hand does not go to it ... I now think: I carry one already. Would be plain if it told me").
describe('a dressing that lies there while he has one', () => {
  it('has his hand go to it, and then to his own in his coat; and it stays where it lies', () => {
    const areas = [...laid].filter(([, a]) => looseNow(a.level, a.breach).some((r) => r.what === 'roll' && r.zone === a.level.rooms!.length - 1)).map(([area]) => area)
    expect(areas.length).toBeGreaterThan(0)
    for (const area of areas) {
      const by = byIt(area, 'roll'), has: BreachAct = { ...by, breach: { ...by.breach, hands: { ...by.breach.hands!, roll: true } } }
      expect(breachView(step(has, {}).act, []).hands!.reach, area).not.toBeNull()
      // One in a shut box: his hand opens the lid first, and takes what rounds lie by it, as with none in his coat.
      let shown = has
      for (let k = 0; k < 8 && shown.breach.hands!.took?.own === undefined; k++) shown = step(step(shown, { use: true }).act, {}).act
      const lies = (a: BreachAct): number => looseNow(a.level, a.breach).filter((r) => r.what === 'roll' && !a.breach.hands!.taken.includes(r.id)).length
      expect(shown.breach.hands!.roll, area).toBe(true)
      expect([shown.breach.hands!.took, lies(shown)], area).toEqual([expect.objectContaining({ what: 'roll', own: true }), lies(has)])
      const without = step(by, { use: true }).act
      expect([without.breach.hands!.roll, without.breach.hands!.took?.own, lies(without)], area).toEqual([true, undefined, lies(by) - 1])
    }
  })
})

describe('the hand lamp', () => {
  // 600 (playtest far-11): "a hand lantern after 36 minutes of dark, by chance". Till 2026-12-27 the landing had none.
  it('hangs under the landing at the foot of every ladder: down it, looking on along the tunnel, his hand goes to it, and whoever has it finds no other', () => {
    const act = laid.get('landing')!, { level, breach: b } = act, room = level.rooms![0]!
    expect(looseNow(level, b).filter((r) => r.what === 'lamp')).toHaveLength(room.hatches.length)
    for (const h of room.hatches) {
      // Where he stands as he is down (rooms.ts), and looks.
      const at = h.at, on = add(at, tunnelWay(h))
      const down: BreachAct = { ...act, breach: { ...b, opening: null, armed: true, tick: 5000 as Tick, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, yaw: Math.atan2(-(on.x - at.x), -(on.z - at.z)), pitch: 0, inside: null, underground: h.pen } } }
      // In the picture from there, and his hand is out to it.
      const l = looseNow(level, b).filter((r) => r.what === 'lamp').reduce((p, q) => (distance(q.at, at) < distance(p.at, at) ? q : p))
      expect(offLook(at, down.breach.player.yaw, l.at), `pen ${h.pen}`).toBeLessThan((40 * Math.PI) / 180)
      expect(usableOf(level, down.breach), `pen ${h.pen}`).toMatchObject({ kind: 'rounds', rounds: { what: 'lamp' } })
      const took = step(down, { use: true })
      expect(lampBurns(took.act.breach), `pen ${h.pen}`).toBe(true)
      expect(looseNow(level, took.act.breach).filter((r) => r.what === 'lamp')).toEqual([])
    }
  })

  it('stands in every hall of an area\'s own, where it is seen and comes to hand', () => {
    for (const area of HALL_IDS) {
      const act = byIt(area), l = looseNow(act.level, act.breach).filter((r) => r.what === 'lamp')
      expect(l, area).toHaveLength(1)
      expect(lostRounds({ ...act, level: { ...act.level, loose: l } }), area).toEqual([])
    }
  })

  it('taken it burns, is his for the night, and no other stands anywhere; its key is told once, puts it out at the press and lights it again', () => {
    const took = step(byIt('aviary'), { use: true })
    expect(took.events.filter((e) => e.kind === 'lamp')).toEqual([{ kind: 'lamp', on: true }])
    expect(lampBurns(took.act.breach)).toBe(true)
    expect(looseNow(took.act.level, took.act.breach).filter((r) => r.what === 'lamp')).toEqual([])
    let act = took.act, asks = 0
    for (let i = 0; i < (LAMP.asks.after + LAMP.asks.seconds + 2) * TICK_HZ; i++) { act = step(act, {}).act; if (breachView(act, []).hands!.lamp!.asks) asks++ }
    expect(asks / TICK_HZ).toBeGreaterThan(LAMP.asks.seconds - 0.2)
    expect(asks / TICK_HZ).toBeLessThan(LAMP.asks.seconds + 0.2)
    // 442: nor again, found once more in a night begun again.
    const lost = atTheDoorAgain(took.act.breach, took.act.level), again = step({ ...took.act, breach: { ...took.act.breach, useHeld: false, useDone: undefined, hands: { ...lost.hands!, lamp: undefined, taken: [] } as typeof took.act.breach.hands } as typeof took.act.breach }, { use: true }).act
    expect(again.breach.hands!.lamp).toMatchObject({ on: true, told: true })
    const out = step(act, { lamp: true })
    expect([lampBurns(out.act.breach), breachView(out.act, []).hands!.lamp!.on]).toEqual([false, false])
    expect(step(out.act, { lamp: true }).act.breach.hands!.lamp).toMatchObject({ on: true, told: true })
    // Into the next leg it goes with him, as it was, and its key is not told again.
    const next = stepInto(took.act, laid.get('stables')!)
    expect(lampBurns(next.breach)).toBe(true)
    expect(looseNow(next.level, next.breach).filter((r) => r.what === 'lamp')).toEqual([])
    expect(breachView({ ...next, breach: { ...next.breach, tick: (40 * TICK_HZ) as Tick } }, []).hands!.lamp!.asks).toBe(false)
  })

  it('without one its key does nothing', () => {
    const { act, events } = step(byIt('aviary'), { lamp: true })
    expect(act.breach.hands!.lamp).toBeUndefined()
    expect(events.filter((e) => e.kind === 'lamp')).toEqual([])
  })

  it('burning, he is seen from farther by whom he shines on, and by nobody behind him', () => {
    const { level, breach: b } = laid.get('stables')!, base = laid.get('stables')!
    /** How sure of him a pair is within a second and a half, he low and still, eight metres from one of them that way, looking at it or away from it. */
    const sure = (pack: number, on: boolean, way: number, away: boolean): number => {
      const a = b.actors.find((x) => x.pack === pack)!, at = { x: a.at.x + Math.sin(way) * 8, z: a.at.z + Math.cos(way) * 8 }
      let act: BreachAct = { ...base, breach: { ...b, opening: null, armed: true, doorSince: null, player: { ...b.player, at, yaw: way + (away ? Math.PI : 0), stance: 'crouch', inside: null, underground: null, feet: groundAt(level, at) }, hands: { ...b.hands!, lamp: { on, at: b.tick, told: true } } } }
      let most = 0
      for (let i = 0; i < 1.5 * TICK_HZ; i++) { act = step(act, { crouch: true }).act; const m = act.breach.prowl!.find((x) => x.pack === pack)!; most = Math.max(most, m.knows === 'coming' ? 1 : m.sure) }
      return most
    }
    const all = b.prowl!.flatMap((m) => [0, 1, 2, 3].map((k) => [false, true].map((away) => [false, true].map((on) => sure(m.pack, on, (k * Math.PI) / 2, away)))))
    // Each: looking at it, the lamp out and burning; looking away from it, out and burning.
    const [at, off] = [all.map((x) => x[0]!), all.map((x) => x[1]!)]
    expect(at.filter((x) => x[1]! > x[0]! + 0.05).length).toBeGreaterThan(0)
    for (const x of at) expect(x[1]!).toBeGreaterThanOrEqual(x[0]! - 1e-9)
    for (const x of off) expect(x[1]!).toBeCloseTo(x[0]!, 6)
  })
})

// Playtest day-3, 239 and 254: "Rook is purple on the map, green on his door"; he took a kind's picture for his raptor's, and was wrong about who was out.
describe('the animals over the doors', () => {
  it('wherever a pen\'s name hangs below there hangs its animal, once, by the pen the map prints it in; a stall has its own', () => {
    for (const area of ['landing', 'hatchery', 'stables', 'aviary'] as const) {
      const { level } = laid.get(area)!, spots = nameSpots(level), beasts = spots.filter((s) => s.animal !== undefined)
      for (const h of level.rooms!.at(-1)!.hatches) {
        // R402: an area's own way down has its own board over its end, and nobody's name.
        if (h.own !== undefined) continue
        const whose = h.whose?.pen ?? h.pen, here = beasts.filter((s) => s.pen === whose)
        // Over its door, on the board, at the ladder, and on both walls of its tunnel.
        expect(here.length, `${area} ${h.pen}`).toBeGreaterThanOrEqual(3)
        expect(here.some((s) => s.animal!.lit === (h.hold !== 'out'))).toBe(true)
      }
      const at = beasts.map((s) => [s.at.x, s.at.y, s.at.z, s.facing].map((n) => n.toFixed(2)).join())
      expect(new Set(at).size, area).toBe(at.length)
    }
  })
})
