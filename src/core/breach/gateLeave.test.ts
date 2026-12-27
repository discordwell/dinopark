/**
 * The coordinating session's ruling R222 (2026-12-22; night-step-52: "A few steps past the gate, mid stride, a card. No last
 * look back, no chase"): through the town's gate the night is won and closes by itself (GATE_LEAVE).
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, EndingAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { GATE_LEAVE, GATE_WARNS, MAP_LIE } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { decodeSave, encodeSave } from '../save.ts'
import { referenceWayPark } from '../testing/wayParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { fromGateFrame, goesAway } from './gateLeave.ts'
import { gateFrame } from './gateWay.ts'
import { mapNightOn } from './mapNight.ts'
import { huntsBySight } from './sight.ts'

/** The night at the open gate, 4.2 m before it and walking in: the big one (compact's) or a pair of hunters at your back, or nothing. */
function atTheOpenGate(after: 'big' | 'pack' | null): BreachAct {
  const { act } = referenceWayPark('compact')
  const { level } = act
  if (!mapNightOn(level)) throw new Error('no gate')
  const b = act.breach
  const pair = b.actors.filter((a) => a.pack !== null && huntsBySight(a.kind)).slice(0, 2)
  const actors = b.actors.map((a) => {
    const i = after === 'pack' ? pair.findIndex((p) => p.id === a.id) : -1
    return i < 0 ? { ...a, mode: 'dead' as const } : { ...a, mode: 'charge' as const, at: fromGateFrame(level.way, -0.6 + 1.2 * i, 5.4 + i) }
  })
  const attention = b.attention.map((a, id) => (after === 'pack' && pair.some((p) => p.id === id) ? { ...a, state: 'hostile' as const, seconds: 30, by: 'sight' as const } : a))
  const headline = after === 'big' ? { ...b.headline, phase: 'striking' as const, at: fromGateFrame(level.way, 0.5, 9), unseenFor: 0 } : b.headline
  const player = { ...b.player, at: fromGateFrame(level.way, 0.4, 4.2), yaw: level.way.town.gate.yaw + Math.PI, pitch: -0.2, inside: null, underground: null }
  return { ...act, breach: { ...b, opening: null, player, actors, attention, headline, mapNight: { ...b.mapNight!, gateOpens: (b.tick - (MAP_LIE.gateOpenSeconds + 1) * TICK_HZ) as Tick } } }
}

const FORWARD: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }

// 2026-12-25: behind the hatchery's gate (24 islands, seed 5) a ditch's edge held whoever walked straight on 2.4 m past it, `free.away` was never reached and the night stood still.
it('goes on for one who walks on past the gate and is held by something there', () => {
  const { act } = referenceWayPark('compact'), { level } = act
  if (!mapNightOn(level)) throw new Error('no gate')
  const held = { ...act.breach.player, at: fromGateFrame(level.way, 0.4, -2.4), yaw: level.way.town.gate.yaw + Math.PI }
  expect(goesAway(level.way, held, held, FORWARD, GATE_LEAVE.free.away)).toBe(true)
  expect(goesAway(level.way, held, held, IDLE_INPUT, GATE_LEAVE.free.away), 'one who only stands there is left to it').toBe(false)
})


interface Left {
  readonly ended: EndingAct
  readonly events: readonly GameEvent[]
  /** Ticks from the pass to the card. */
  readonly ticks: number
  /** The night at each tick of the closing. */
  readonly closing: readonly BreachAct[]
}

/** Walked in, then `input` each tick until the card; `on` may put something in the state's place. */
function leave(from: BreachAct, input: (tick: number) => FirstPersonInput, on: (s: BreachAct, tick: number) => BreachAct = (s) => s): Left {
  let s = from
  const events: GameEvent[] = []
  const closing: BreachAct[] = []
  for (let i = 0; i < 20 * TICK_HZ; i++) {
    const next = advanceBreach(s, s.breach.leaving === undefined ? FORWARD : input(closing.length))
    if (!next.ok) throw new Error('refused')
    events.push(...next.events)
    if (next.state.act === 'ending') return { ended: next.state, events, ticks: closing.length, closing }
    if (next.state.act !== 'breach') throw new Error(next.state.act)
    s = next.state.breach.leaving === undefined ? next.state : on(next.state, closing.length)
    if (s.breach.leaving !== undefined) closing.push(s)
  }
  throw new Error('the night did not end')
}

const kinds = (l: Left): string[] => l.events.map((e) => e.kind)

describe("out through the town's gate (R222)", () => {
  it.each(['big', 'pack', null] as const)('with %s after you the night closes by itself in two to four seconds, whatever you press, and nothing lands', (after) => {
    const from = atTheOpenGate(after)
    const still = leave(from, () => IDLE_INPUT)
    const frantic = leave(from, (i) => ({ ...FORWARD, moveZ: -1, sprint: i % 2 === 0, fire: true, use: true, map: i % 30 < 15, yawDelta: 0.2 }))
    for (const l of [still, frantic]) {
      expect(l.ended.card).toMatchObject({ ending: 'escape', out: 'town' })
      expect(l.ticks / TICK_HZ).toBeGreaterThanOrEqual(2)
      expect(l.ticks / TICK_HZ).toBeLessThanOrEqual(4)
      expect(l.closing.some((s) => s.breach.hurt !== undefined || s.breach.hits.length > from.breach.hits.length)).toBe(false)
      expect(kinds(l).filter((k) => k === 'shot' || k === 'hurt' || k === 'hit')).toEqual([])
    }
    expect(frantic.ended).toEqual(still.ended)
    expect(kinds(still)).toEqual(expect.arrayContaining(['gatePassed', 'gateCloses', 'gateSlams']))
    // What was after you hits the shut leaves; with nothing after you, nothing does.
    const struck = still.events.filter((e) => e.kind === 'gateStruck')
    expect(struck.map((e) => e.kind === 'gateStruck' && e.heavy)).toEqual(after === null ? [] : [after === 'big'])
  })

  it('you end on the town\'s side, looking back at the shut gate, with no sight and no key on the screen', () => {
    const { closing } = leave(atTheOpenGate('big'), () => IDLE_INPUT)
    const last = closing[closing.length - 1]!
    const { level } = last
    if (!mapNightOn(level)) throw new Error('no gate')
    expect(gateFrame(level.way, last.breach.player.at).out).toBeLessThan(-5)
    const off = last.breach.player.yaw - level.way.town.gate.yaw
    expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(0.01)
    for (const s of closing) {
      const v = breachView(s, [])
      expect(v.hud.crosshair).toBe(false)
      expect(v.hud.prompt).toBe(null)
      expect(v.keycaps ?? []).toEqual([])
    }
    // The big one's head, half its length out from its middle, never stands through the leaves.
    for (const s of closing.slice(1)) expect(gateFrame(level.way, s.breach.headline.at).out).toBeGreaterThan(6)
  })

  // new-1 ran 2 s against nothing he could see: its leaves had parted before him, and their body held him till they stood in the piers (2026-12-23).
  it.each([[0, false], [0, true], [-2.5, true], [4, false], [1.5, true]])('as its leaves part he is through wherever he fits between them, %s m across, and nothing holds him beyond', (across, sprint) => {
    const from = oneNight('compact'), { level, breach: b } = from, way = level.way!
    const { feet: _f, ...you } = b.player, at = fromGateFrame(way, across, 2.2)
    let act: BreachAct = { ...from, breach: { ...b, opening: null, armed: true, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...you, at, yaw: way.town.gate.yaw + Math.PI, pitch: 0, inside: null, underground: null }, mapNight: { ...b.mapNight!, gateFound: b.tick, gateOpens: b.tick } } }
    let passed: number | null = null, between: number | null = null, open = 0
    for (let i = 0; i < 9 * TICK_HZ; i++) {
      const was = act.breach.player.at
      const next = advanceBreach(act, { ...FORWARD, sprint })
      if (!next.ok || next.state.act !== 'breach') break
      act = next.state
      const view = breachView(act, []).way!, now = view.leaving?.open ?? view.gate.open
      // The leaves go on as they were when he is through: no jump in the picture.
      expect(Math.abs(now - open), `tick ${i}`).toBeLessThan(0.08)
      open = now
      if (between === null && gateFrame(way, act.breach.player.at).out < 0) between = i
      if (passed === null && act.breach.leaving !== undefined) passed = i
      if (between !== null && i > between && i < between + 4 * TICK_HZ) expect(distance(was, act.breach.player.at), `${i - between} ticks after, at ${JSON.stringify(gateFrame(way, act.breach.player.at))}`).toBeGreaterThan(0.01)
    }
    // Half their way for whoever is half way across.
    expect(between! / TICK_HZ).toBeLessThan(GATE_WARNS.seconds + MAP_LIE.gateOpenSeconds * (Math.abs(across) / 5.5) + 1.2)
    // And it is his going out that counts, two steps past them.
    expect((passed! - between!) / TICK_HZ).toBeLessThan(1.4)
  }, 60_000)

  it('saved and loaded while it closes, the night ends the same', () => {
    const from = atTheOpenGate('big')
    const whole = leave(from, () => IDLE_INPUT)
    const at = Math.round(GATE_LEAVE.leaves.to * TICK_HZ)
    const loaded = leave(from, () => IDLE_INPUT, (s, i) => {
      if (i !== at) return s
      const back = decodeSave(encodeSave(s, 0))
      if (!back.ok || back.game.act !== 'breach') throw new Error('the save was refused')
      expect(back.game.breach.leaving).toEqual(s.breach.leaving)
      return back.game
    })
    expect(loaded.ticks).toBe(whole.ticks)
    expect(loaded.ended).toEqual(whole.ended)
  })
})
