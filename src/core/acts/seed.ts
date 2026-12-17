/**
 * Unit `park`. The seed act (r2 to r7): place the visitor center, the lab and the demo pen with a
 * starter species and one viewing point; walk into the demo pen once; present the demo.
 */
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { Advance, BuilderInput, DemoDayAct, GameInput, GameRefusal, SeedAct } from '../../contract/game.ts'
import type { Seed, SiteCell } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES_IDS, SPECIES } from '../data/species.ts'
import { cellAt } from '../ids.ts'
import { createRng } from '../rng.ts'
import { demoDay } from '../ratings/funding.ts'
import { applyCommand, checkCommand } from '../park/commands.ts'
import { neighbours, penCells } from '../park/footprint.ts'
import { newPark, newRisk } from '../park/newPark.ts'
import { penWalkAutopilot, startPenWalk, stepPenWalk } from '../park/penWalk.ts'

/** The map seed's label under the run seed. */
const MAP_SEED_LABEL = 'map'
const SEED_SPACE = 2 ** 32

/** A new run: `newPark(mapSeed)` with the map seed drawn from the run seed, an empty risk record. */
export function startSeedAct(seed: Seed): SeedAct {
  const mapSeed = createRng(seed).fork(MAP_SEED_LABEL).int(SEED_SPACE)
  return { version: 1, act: 'seed', seed, park: newPark(mapSeed), risk: newRisk(), walk: null, demoWalked: false, demoAttempts: 0 }
}

const refused = (state: SeedAct, refusal: GameRefusal): Advance => ({ ok: false, state, refusal })

/**
 * Commands go through checkCommand/applyCommand with round 'seed'. `demoWalk` starts the pen walk
 * (refused a second time); walk ticks go to stepPenWalk and refuse commands while it runs.
 * `presentDemo` (refused until the demo walk is done and the demo moment exists) moves to the
 * demoDay act with `demoDay(park, risk)` from unit `ratings`.
 */
export function advanceSeed(act: SeedAct, input: BuilderInput): Advance {
  if (input.kind === 'walk') {
    if (!act.walk) return refused(act, { code: 'noWalk' })
    const step = stepPenWalk(act.walk, act.park, input.input)
    // r5: the demo walk records no risk.
    const state: SeedAct = { ...act, walk: step.done ? null : step.walk, demoWalked: act.demoWalked || step.done }
    return { ok: true, state, events: step.events }
  }
  if (act.walk) return refused(act, { code: 'walkActive' })
  const { command } = input
  switch (command.kind) {
    case 'demoWalk': {
      if (act.demoWalked) return refused(act, { code: 'demoWalkTaken' })
      const check = checkCommand(act.park, act.risk, command, 'seed')
      const pen = act.park.pens[0]
      if (!check.ok) return refused(act, check.refusals[0])
      if (!pen) return refused(act, { code: 'missing', what: 'demoPen' })
      const walk = startPenWalk(act.park, act.risk, pen.id, 'demo', act.seed)
      return { ok: true, state: { ...act, walk }, events: [{ kind: 'walkStarted', pen: pen.id, purpose: 'demo' }] }
    }
    case 'presentDemo': {
      const check = checkCommand(act.park, act.risk, command, 'seed')
      if (!check.ok) return refused(act, check.refusals[0])
      if (!act.demoWalked) return refused(act, { code: 'missing', what: 'demoWalk' })
      const state: DemoDayAct = { version: 1, act: 'demoDay', seed: act.seed, park: act.park, risk: act.risk, result: demoDay(act.park, act.risk) }
      return { ok: true, state, events: [{ kind: 'actChanged', from: 'seed', to: 'demoDay' }] }
    }
    default: {
      const applied = applyCommand(act.park, act.risk, command, 'seed')
      if ('refusals' in applied) return refused(act, applied.refusals[0])
      return { ok: true, state: { ...act, park: applied.park, risk: applied.risk }, events: applied.events }
    }
  }
}

const allCells = (): SiteCell[] => Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell)

/** The first command of `candidates` that checks, or none. */
function firstLegal(park: ParkState, act: SeedAct, candidates: Iterable<BuilderCommand>): BuilderCommand | null {
  for (const command of candidates) if (checkCommand(park, act.risk, command, 'seed').ok) return command
  return null
}

function* southEdgeCorners(): Generator<SiteCell> {
  for (let x = 0; x < SITE.width; x++) {
    const c = cellAt(x, SITE.height - 2)
    if (c !== null) yield c
  }
}

/** Every cell from the south row up, so seed buildings cluster near the visitor center. */
const southFirst = (): SiteCell[] => allCells().sort((a, b) => b - a)

/** At least one input that `advanceSeed` accepts, for the legal-input property and the scripted player. */
export function legalSeedInputs(act: SeedAct): GameInput[] {
  const wrap = (command: BuilderCommand): GameInput => ({ act: 'seed', input: { kind: 'command', command } })
  if (act.walk) return [penWalkAutopilot(act.walk), IDLE_INPUT].map((input) => ({ act: 'seed', input: { kind: 'walk', input } }) as const)
  const park = act.park
  const out: BuilderCommand[] = []
  const add = (command: BuilderCommand | null): void => {
    if (command) out.push(command)
  }
  const pen = park.pens[0]
  if (act.demoWalked && checkCommand(park, act.risk, { kind: 'presentDemo' }, 'seed').ok) add({ kind: 'presentDemo' })
  if (park.visitorCenter === null) {
    add(firstLegal(park, act, [...southEdgeCorners()].map((corner) => ({ kind: 'placeBuilding', building: 'visitorCenter', corner }) as const)))
  }
  if (park.lab === null) add(firstLegal(park, act, southFirst().map((corner) => ({ kind: 'placeBuilding', building: 'lab', corner }) as const)))
  if (!pen) {
    const starters = SPECIES_IDS.filter((s) => SPECIES[s].builder.starter)
    for (const species of starters) {
      const command = firstLegal(park, act, southFirst().map((corner) => ({ kind: 'placePen', species, corner, errand: null }) as const))
      if (command) {
        add(command)
        break
      }
    }
  }
  if (pen && park.views.length === 0) {
    const ring = [...new Set(penCells(pen).flatMap(neighbours))]
    add(firstLegal(park, act, ring.map((cell) => ({ kind: 'placeView', view: 'platform', pen: pen.id, cell }) as const)))
  }
  if (!act.demoWalked && pen) add({ kind: 'demoWalk' })
  const view = park.views[0]
  if (view) add({ kind: 'remove', target: { kind: 'view', view: view.id } })
  if (pen) add({ kind: 'remove', target: { kind: 'pen', pen: pen.id } })
  return out.filter((c) => c.kind === 'demoWalk' || c.kind === 'presentDemo' || checkCommand(park, act.risk, c, 'seed').ok).map(wrap)
}
