/**
 * R418 (playtest far-10, 2026-12-27, of its third siren: "nothing in the picture moved but the wheel. This one had nothing new. MINDED a little"): what each hall has of its own while he winds. It comes, it goes
 * once he has had it before his eyes or once the note holds, and is there once in a night.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { newArea } from '../areas/site.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { ALL_CLEAR } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SCALE } from '../data/sirens.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { breachView } from '../view/firstPersonView.ts'
import { hallPoint } from './roomPlace.ts'

const laid = new Map<HeartId, BreachAct>()
beforeAll(() => {
  const played = playIsle(8, landingZoo(8), 'sensible', 22, { breeds: 'none' }).isle
  for (const area of ['stables'] as const) {
    const isle = areaOf(played, area) === undefined ? { ...played, areas: [...played.areas, newArea(8, area, 0)] } : played, j = startJourney(isle), seen: HeartId[] = ['landing', area]
    laid.set(area, layLeg(isle, { ...j, areas: seen, seen, done: ['landing'], leg: { kind: 'area', area } }))
  }
}, 600_000)

/** He stands at the siren of `area`, and nothing that hunts is about. */
function atSiren(area: HeartId): BreachAct {
  const act = laid.get(area)!, { lever, hatches } = act.level.rooms![0]!, b = act.breach
  return { ...act, breach: { ...b, opening: null, armed: true, phase: 'crossing', tick: 5000 as Tick, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: lever.at, yaw: lever.facing, pitch: 0, underground: hatches[0]!.pen, inside: null } } }
}
type Behind = Extract<GameEvent, { kind: 'behind' }>
/** So many seconds of `input`, his look turned by `turn` from the siren. */
function goes(from: BreachAct, seconds: number, input: Partial<FirstPersonInput>, turn = 0): { readonly act: BreachAct; readonly heard: readonly Behind[] } {
  let act: BreachAct = { ...from, breach: { ...from.breach, player: { ...from.breach.player, yaw: from.level.rooms![0]!.lever.facing + turn } } }
  const heard: Behind[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
    heard.push(...next.events.filter((e): e is Behind => e.kind === 'behind'))
  }
  return { act, heard }
}
/** How far round the hand of the great face stands, in turns. */
const hand = (act: BreachAct): number => -breachView(act, []).entities.find((e) => e.key.endsWith(':behind:hand'))!.roll! / (2 * Math.PI)

describe("the stables' scale", () => {
  it('goes up as he winds, sinks once he looks round at it, and is not there a second time', () => {
    const begun = goes(atSiren('stables'), 0.5, { use: true }), wound = goes(begun.act, 7, { use: true })
    expect(hand(begun.act)).toBe(0)
    expect(hand(wound.act)).toBeGreaterThan(0.6)
    expect(wound.heard.map((e) => e.step)).toEqual(wound.heard.map((_, i) => i + 1))
    // His hands stay on the crank as he looks over his shoulder: he sees it high, and then it goes.
    const looks = goes(wound.act, 0.4, { use: true }, Math.PI)
    expect(looks.heard.map((e) => e.step)).toEqual(['goes'])
    expect(hand(looks.act)).toBeGreaterThan(0.6)
    const gone = goes(looks.act, 3, { use: true }, Math.PI)
    expect([hand(gone.act), gone.heard.length]).toEqual([0, 0])
    expect(gone.act.breach.rooms!.zones[0]!.thrownAt, 'and the siren holds all the same').toBeDefined()
  })

  it('sinks by itself where he never looked, a moment after the note holds, and one that let go hears nothing step off', () => {
    const held = goes(atSiren('stables'), ALL_CLEAR.seconds + 4, { use: true })
    expect(held.heard.filter((e) => e.step === 'goes')).toHaveLength(1)
    expect(hand(held.act)).toBe(0)
    const dropped = goes(goes(atSiren('stables'), 4, { use: true }).act, 10, {})
    expect([hand(dropped.act), dropped.heard.filter((e) => e.step === 'goes').length]).toEqual([0, 0])
    expect(hand(goes(dropped.act, 7, { use: true }).act), 'wound again it comes again').toBeGreaterThan(0.5)
  })

  it('stands a little round for a man, so that whoever stepped on it before knows what it is', () => {
    const act = atSiren('stables'), room = act.level.rooms![0]!, on = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: hallPoint(room, SCALE.plate) } } }
    expect(hand(act)).toBe(0)
    expect(hand(goes(on, 0.1, {}).act)).toBeCloseTo(SCALE.his * SCALE.turns, 5)
  })
})
