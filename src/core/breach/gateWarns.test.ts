/** 558 (playtest far-11, 2026-12-27, who mends lifts, of an area's great gate): "rolls shut 2 m behind me by itself. A gate that size would crush a man: no lamp, no bell before it moves. A lift door has more manners." */
import { expect, it } from 'vitest'
import { type FirstPersonInput, IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { advanceBreach } from '../acts/breach.ts'
import { GATE_WARNS, TOWN_GATE } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'
import { soundsFor } from '../view/sounds.ts'
import { fromGateFrame } from './gateLeave.ts'

interface Seen { readonly events: readonly GameEvent['kind'][]; readonly open: number; readonly turns: number | undefined; readonly bright: readonly number[]; readonly off: number }

it.each([['walks', false], ['runs from something', true]] as const)('an area\'s great gate turns its lamp and strikes its bell twice before its leaves move, to open and to shut, and is no later for it to one who %s', (_how, sprint) => {
  const from = oneNight('compact'), { level, breach: b } = from, way = level.way!, { feet: _f, ...you } = b.player
  let act: BreachAct = { ...from, breach: { ...b, opening: null, phase: 'crossing', doorSince: null, armed: true, map: { raisedSeconds: 0, circle: null, notes: [] }, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), relaysOn: b.relaysOn.map(() => true),
    player: { ...you, at: fromGateFrame(way, 0.4, 30), yaw: way.town.gate.yaw + Math.PI, pitch: 0, inside: null, underground: null }, mapNight: { ...b.mapNight!, armedAt: b.tick, gateUnlocked: b.tick } } }
  const seen: Seen[] = []
  const forward: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1, sprint }
  for (let i = 0; i < 26 * TICK_HZ; i++) {
    const next = advanceBreach(act, forward)
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
    const view = breachView(act, next.events), w = view.way
    seen.push({
      events: next.events.map((e) => e.kind), open: w?.leaving?.open ?? w?.shutting?.open ?? w?.gate.open ?? 0, turns: w?.warns, off: distance(act.breach.player.at, way.town.gate.at),
      bright: view.lamps.filter((l) => l.key.startsWith('way:gate:beacon')).map((l) => l.light!.power),
    })
  }
  const at = (kind: GameEvent['kind'], after = 0): number => seen.findIndex((s, i) => i >= after && s.events.includes(kind))
  const opens = at('gateWarns'), closes = at('gateWarns', opens + 1)
  expect(opens).toBeGreaterThanOrEqual(0)
  expect(closes).toBeGreaterThan(opens)
  for (const [first, still, moves] of [[opens, 0, GATE_WARNS.seconds], [closes, seen[closes]!.open, GATE_WARNS.shuts]] as const) {
    const stands = seen.slice(first, first + Math.floor(moves * TICK_HZ) - 1)
    // The lamp burns and turns, and nothing else moves.
    for (const s of stands) { expect(s.turns).toBeGreaterThanOrEqual(0); expect(s.bright).toHaveLength(2) }
    if (first === opens) for (const s of stands) expect(s.open).toBe(still)
    expect(Math.max(...stands.map((s) => s.bright[0]!)) / Math.min(...stands.map((s) => s.bright[0]!))).toBeGreaterThan(2)
  }
  expect(seen[opens - 1]?.turns).toBeUndefined()
  // One who walks up to it finds his way open: he does not stand before it for a moment.
  for (let i = opens + 1; seen[i]!.off > 0.5; i++) expect(seen[i - 1]!.off - seen[i]!.off, `${seen[i]!.off.toFixed(1)} m off`).toBeGreaterThan(0.05)
  expect(TOWN_GATE.comes.metres).toBeGreaterThanOrEqual(36 + 3 * GATE_WARNS.seconds)
})

it('the bell is a stroke and another, and the leaves are heard after it', () => {
  const at = { x: 0, z: 0 }, cues = soundsFor([{ kind: 'gateWarns', at }, { kind: 'gateOpens', at }] as never)
  expect(GATE_WARNS.strikes).toHaveLength(2)
  expect(cues.find((c) => c.sound === 'gate.bell')!.after ?? 0).toBe(0)
  const roll = cues.find((c) => c.sound === 'gate.roll')
  if (roll !== undefined) expect(roll.after).toBeGreaterThan(GATE_WARNS.strikes[1])
})
