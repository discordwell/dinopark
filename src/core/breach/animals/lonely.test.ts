/**
 * R418 (playtest far-10, 2026-12-27, 478 and 498: "the 7th pair ... still mind that it is always two"): once in a night, on one road, one that is alone. It calls the other, waits, and nobody comes; and it does not
 * hunt well by itself.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import type { Tick } from '../../../contract/ids.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance } from '../../geom/vec2.ts'
import { openNear } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { playIsle } from '../../areas/play.ts'
import { landingZoo } from '../../areas/zoo.ts'
import { roadFrom, startJourney } from '../../journey/areas.ts'
import { roadNight } from '../../journey/road.ts'
import { oneNight } from '../../testing/oneNight.ts'
import { AT, ZONES } from '../../testing/zonesThere.ts'

const from = oneNight('compact')
const night = roadNight({ seed: 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], cars: { drove: 0 }, lone: true }, from)
const pack = night.level.packs.find((p) => p.lone === true)!.id, mind = (a: BreachAct) => a.breach.prowl!.find((m) => m.pack === pack)!, it_ = (a: BreachAct) => a.breach.actors.find((x) => x.pack === pack)!

/** He stands so far from it, on open ground, and looks at it; only it is alive of what hunts, unless `all`. */
function by(metres: number, all = false): BreachAct {
  const b = night.breach, one = it_(night)
  for (let k = 0; k < 24; k++) {
    const p = { x: one.at.x + metres * Math.cos((k * Math.PI) / 12), z: one.at.z + metres * Math.sin((k * Math.PI) / 12) }, at = openNear(night.level, 'person', { ...p, y: groundAt(night.level, p) }, 1.5)
    if (at === null) continue
    return { ...night, breach: { ...b, tick: 6000 as Tick, opening: null, armed: true, phase: 'crossing', actors: b.actors.map((a) => (all || a.pack === pack ? a : { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), player: { ...b.player, at: { x: at.x, z: at.z }, feet: at.y, yaw: Math.atan2(-(one.at.x - at.x), -(one.at.z - at.z)), pitch: 0, underground: null, inside: null } } }
  }
  throw new Error('no open ground by it')
}
function goes(start: BreachAct, seconds: number, input: Partial<FirstPersonInput> = {}): { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly near: number } {
  let act = start, near = Infinity
  const events: GameEvent[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const n = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!n.ok || n.state.act !== 'breach') throw new Error('left the breach')
    act = n.state
    events.push(...n.events)
    near = Math.min(near, distance(it_(act).at, act.breach.player.at))
  }
  return { act, events, near }
}
const said = (events: readonly GameEvent[], what: string): number => events.filter((e) => e.kind === 'prowl' && e.pack === pack && e.what === what).length

describe('one alone', () => {
  it('is one, on the one road of the night that has it', () => {
    expect(night.breach.actors.filter((a) => a.pack === pack)).toHaveLength(1)
    const begun = playIsle(8, landingZoo(8), 'sensible', 16, { breeds: 'none' }).isle, j = startJourney(begun)
    expect(j.areas.length).toBeGreaterThan(1)
    for (const seed of [1, 2, 3, 4, 47]) {
      const roads = j.areas.map((_, n) => roadFrom({ ...begun, seed }, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n + 1) }))
      expect(roads.filter((r) => r.lone === true), `island ${seed}`).toHaveLength(1)
      expect(roads.at(-1), 'not on the road to the town').toMatchObject({ to: ['town'] })
      expect(roads.at(-1)!.lone).toBeUndefined()
    }
  }, 240_000)

  it('calls the other as he comes into its hearing, stands and waits, and nobody comes', () => {
    const { act, events } = goes(by(30, true), PROWLERS.lone.waits - 1, { crouch: true })
    expect(said(events, 'calls')).toBe(1)
    expect(mind(act).knows).toBe('guarding')
    const others = (a: BreachAct): number => Math.min(...a.breach.actors.filter((x) => x.pack !== null && x.pack !== pack && x.mode !== 'dead').map((x) => distance(x.at, it_(a).at)))
    const later = goes(act, 25, { crouch: true })
    expect(others(later.act), 'metres to the nearest of the others').toBeGreaterThan(20)
    expect(mind(later.act).knows).not.toBe('guarding')
  })

  // A scripted night, 2026-12-27 (the driving player, island 5): it left off as one of a pair does that has lost its other, called once more, and a pair came over to it.
  it('calls nobody over as it leaves off, however the last one did, with a calm pair near', () => {
    const start = by(34, true), one = it_(start), near = start.breach.actors.find((a) => a.pack !== null && a.pack !== pack && a.mode !== 'dead')!.pack!
    const heard = Array.from({ length: 24 }, (_, i) => {
      const how = (['rounds', 'returns', 'lies', 'trails'] as const)[i % 4]!
      const b = start.breach, beside = openNear(night.level, 'big', { x: one.at.x + 22, z: one.at.z, y: groundAt(night.level, { x: one.at.x + 22, z: one.at.z }) }, 9)!
      const act: BreachAct = {
        ...start, breach: {
          ...b, actors: b.actors.map((a) => (a.pack === pack ? a : a.pack === near ? { ...a, at: beside, feet: beside.y } : a.pack === null ? a : { ...a, mode: 'dead' as const })),
          // On a search another's bark put it on, that is just over.
          tick: (b.tick + i) as Tick, prowl: b.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'searching' as const, since: (b.tick - 20 * TICK_HZ) as Tick, until: b.tick, sure: 0, sensed: { ...one.at, x: one.at.x + 5, y: groundAt(night.level, one.at) }, lone: { at: (b.tick - 40 * TICK_HZ) as Tick, from: { ...one.at, y: groundAt(night.level, one.at) } }, ended: { how, at: (b.tick - 1) as Tick } } : m)),
          player: { ...b.player, underground: null, stance: 'crouch' },
        },
      }
      return said(goes(act, 1, { crouch: true }).events, 'calls')
    })
    expect(heard.reduce((a, n) => a + n, 0)).toBe(0)
  }, 240_000)

  it('does not come at him who stands in its sight: it calls, once in the night, waits, and lets him be', () => {
    const first = goes(by(14), 40)
    // Beside it again a minute later (a scripted night, 2026-12-27: it called a second time).
    const one = it_(first.act).at, again = goes({ ...first.act, breach: { ...first.act.breach, player: { ...first.act.breach.player, at: { x: one.x + 9, z: one.z } } } }, 30)
    const events = [...first.events, ...again.events], near = first.near
    expect(said(events, 'calls')).toBe(1)
    expect([said(events, 'bark'), events.filter((e) => e.kind === 'hurt').length]).toEqual([0, 0])
    expect(near).toBeGreaterThan(PROWLERS.lone.upon)
  })
})
