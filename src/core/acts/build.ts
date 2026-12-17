/**
 * Unit `park`. Series A and the bridge round: the builder proper (r9 to r45). `inspect` resolves at
 * once: it records the risky act with its cover and finds and fixes the pen's defect, if it has one
 * (r42, R33). `openPark` moves to operations with `startOperations` from unit `ops`.
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { Advance, BuildAct, BuilderInput, GameInput, GameRefusal } from '../../contract/game.ts'
import type { Seed, SiteCell } from '../../contract/ids.ts'
import type { ParkState, RiskAct, RiskRecord } from '../../contract/park.ts'
import { OPERATIONS } from '../data/operations.ts'
import { RISK } from '../data/risk.ts'
import { applyCommand, asOpenPark, checkCommand } from '../park/commands.ts'
import { penFacts } from '../park/facts.ts'
import { buildingCells, neighbours } from '../park/footprint.ts'
import { startOperations } from './operations.ts'

export function startBuildAct(seed: Seed, park: ParkState, risk: RiskRecord, round: 'seriesA' | 'bridge'): BuildAct {
  return { version: 1, act: 'build', seed, park, risk, round }
}

const refused = (state: BuildAct, refusal: GameRefusal): Advance => ({ ok: false, state, refusal })

export function advanceBuild(act: BuildAct, input: BuilderInput): Advance {
  const { command } = input
  switch (command.kind) {
    case 'inspect': {
      const check = checkCommand(act.park, act.risk, command, act.round)
      if (!check.ok) return refused(act, check.refusals[0])
      const pen = act.park.pens.find((p) => p.id === command.pen)
      // Read before the inspection is recorded, while the defect is still hidden.
      const defectFixed = pen !== undefined && penFacts(act.park, act.risk, pen).defect
      const risky: RiskAct = { kind: 'inspect', pen: command.pen, member: command.cover, points: RISK.inspect.points }
      return {
        ok: true,
        state: { ...act, risk: { acts: [...act.risk.acts, risky] } },
        events: [
          { kind: 'inspected', pen: command.pen, defectFixed },
          { kind: 'riskTaken', risk: 'inspect', points: risky.points, member: risky.member },
        ],
      }
    }
    case 'openPark': {
      const check = checkCommand(act.park, act.risk, command, act.round)
      if (!check.ok) return refused(act, check.refusals[0])
      const open = asOpenPark(act.park)
      if (!open) return refused(act, { code: 'missing', what: 'walk' })
      // r46, r59: a bridge round reopens for the days after the first six.
      const firstDay = act.round === 'bridge' ? OPERATIONS.days + 1 : 1
      return { ok: true, state: startOperations(act.seed, open, act.risk, firstDay), events: [{ kind: 'actChanged', from: 'build', to: 'operations' }] }
    }
    default: {
      const applied = applyCommand(act.park, act.risk, command, act.round)
      if ('refusals' in applied) return refused(act, applied.refusals[0])
      return { ok: true, state: { ...act, park: applied.park, risk: applied.risk }, events: applied.events }
    }
  }
}

/** At least one input that `advanceBuild` accepts; there is always one (a removal, a walk cell, opening). */
export function legalBuildInputs(act: BuildAct): GameInput[] {
  const park = act.park
  const candidates: BuilderCommand[] = [{ kind: 'openPark' }]
  const end = park.walk[park.walk.length - 1]
  const from: readonly SiteCell[] = end !== undefined ? neighbours(end) : buildingCells('visitorCenter', park.visitorCenter).flatMap(neighbours)
  const step = from.find((cell) => checkCommand(park, act.risk, { kind: 'extendWalk', cells: [cell] }, act.round).ok)
  if (step !== undefined) candidates.push({ kind: 'extendWalk', cells: [step] })
  if (park.walk.length > 0) candidates.push({ kind: 'trimWalk', count: 1 })
  const view = park.views[0]
  if (view) candidates.push({ kind: 'remove', target: { kind: 'view', view: view.id } })
  const station = park.stations[0]
  if (station !== undefined) candidates.push({ kind: 'remove', target: { kind: 'station', cell: station } })
  const pen = park.pens[0]
  if (pen) candidates.push({ kind: 'remove', target: { kind: 'pen', pen: pen.id } })
  return candidates
    .filter((command) => checkCommand(park, act.risk, command, act.round).ok)
    .map((command) => ({ act: 'build', input: { kind: 'command', command } }) as const)
}
