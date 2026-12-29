/** The road of a scripted night on which one of his is behind a shut entrance (R381), and he on it some way before that: for tools/look/comes-frames.ts and comes-film.ts. */
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import type { ShutGate } from '../../src/contract/journey.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { metresOf, pointAlong, yawAlong } from '../../src/core/journey/roadLine.ts'
import { inGateFrame } from '../../src/core/journey/shutGates.ts'
import { isleOf } from '../play/journey.ts'

export interface ComesRoad { readonly act: BreachAct; /** The same road without the entrance. */ readonly bare: () => BreachAct; readonly gate: ShutGate; readonly at: number; readonly name: string }
/**
 * `night`: ISLAND/MONTH/ARMS, the arm he takes on each road till one has it behind an entrance. `before`: he stands so many metres before the gate, along it; absent, 75 of the road. `hunters`: lie dead where they were, or are not there.
 */
export function roadOf(night: string, { player: who, keep, before, hunters }: { readonly player?: string | undefined; readonly keep?: string | undefined; readonly before?: number; readonly hunters: 'dead' | 'gone' }): ComesRoad {
  const [seed, month, arms] = night.split('/') as [string, string, string], isle = isleOf(Number(seed), Number(month), keep, (who ?? 'squares') as IslePlayer)
  let j = startJourney(isle)
  for (const k of arms.split('.').map(Number)) {
    j = { ...j, done: j.seen }
    const next = legAfter(isle, j, 'road'), act = layLeg(isle, next), road = act.level.road!, gate = road.shut?.find((g) => g.dear !== undefined), to = road.spec.to[k]
    if (gate !== undefined) {
      const line = road.lines[gate.arm]!, b = act.breach
      let at = Math.max(8, gate.along - 75)
      if (before !== undefined) { at = gate.along; while (at > 8 && inGateFrame(gate, pointAlong(line, at).at).x * gate.from < before) at -= 0.5 }
      const from = pointAlong(line, Math.min(at, metresOf(line))), player = { ...b.player, at: from.at, yaw: yawAlong(from.along), pitch: 0, inside: null, underground: null, feet: groundAt(act.level, from.at) }
      const bare = (): BreachAct => { const { shut: _, ...spec } = road.spec; return layLeg(isle, { ...next, leg: { kind: 'road', road: spec } }) }
      return { gate, at, bare, name: `${seed}-${month}`, act: { ...act, breach: { ...b, tick: (200 * TICK_HZ) as Tick, opening: null, armed: true, actors: b.actors.map((a) => (hunters === 'dead' ? { ...a, mode: 'dead' as const } : { ...a, gone: {} })), headline: { ...b.headline, phase: 'away' }, player } } }
    }
    if (to === undefined || to === 'town') break
    j = { ...j, seen: [...j.seen, to] }
  }
  throw new Error(`${night}: nobody is behind an entrance on those roads`)
}
