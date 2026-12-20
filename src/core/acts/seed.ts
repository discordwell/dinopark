/**
 * Unit `park`. The seed act (r2 to r7, R34): the visitor center and the lab stand already; place the
 * demo pen with a starter species and one viewing point, then present the demo.
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { Advance, BuilderInput, DemoDayAct, GameInput, GameRefusal, SeedAct } from '../../contract/game.ts'
import type { Seed, SiteCell } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES_IDS, SPECIES } from '../data/species.ts'
import { createRng } from '../rng.ts'
import { demoDay } from '../ratings/funding.ts'
import { applyCommand, checkCommand } from '../park/commands.ts'
import { neighbours, penCells } from '../park/footprint.ts'
import { newPark, newRisk } from '../park/newPark.ts'

/** The map seed's label under the run seed. */
const MAP_SEED_LABEL = 'map'
const SEED_SPACE = 4294967296 // 2^32

/** A new run: `newPark(mapSeed)` with the map seed drawn from the run seed, an empty risk record. */
export function startSeedAct(seed: Seed): SeedAct {
  const mapSeed = createRng(seed).fork(MAP_SEED_LABEL).int(SEED_SPACE)
  return { version: 1, act: 'seed', seed, park: newPark(mapSeed), risk: newRisk() }
}

const refused = (state: SeedAct, refusal: GameRefusal): Advance => ({ ok: false, state, refusal })

/**
 * Commands go through checkCommand/applyCommand with round 'seed'. `presentDemo` (refused until the
 * demo moment exists) moves to the demoDay act with `demoDay(park, risk)` from unit `ratings`.
 */
export function advanceSeed(act: SeedAct, input: BuilderInput): Advance {
  const { command } = input
  switch (command.kind) {
    case 'presentDemo': {
      const check = checkCommand(act.park, act.risk, command, 'seed')
      if (!check.ok) return refused(act, check.refusals[0])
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

/** Every cell from the south row up, so the demo pen stands near the visitor center. */
const southFirst = (): SiteCell[] => allCells().sort((a, b) => b - a)

/** At least one input that `advanceSeed` accepts, for the legal-input property and the scripted player. */
export function legalSeedInputs(act: SeedAct): GameInput[] {
  const wrap = (command: BuilderCommand): GameInput => ({ act: 'seed', input: { kind: 'command', command } })
  const park = act.park
  const out: BuilderCommand[] = []
  const add = (command: BuilderCommand | null): void => {
    if (command) out.push(command)
  }
  const pen = park.pens[0]
  add({ kind: 'presentDemo' })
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
  const view = park.views[0]
  if (view) add({ kind: 'remove', target: { kind: 'view', view: view.id } })
  if (pen) add({ kind: 'remove', target: { kind: 'pen', pen: pen.id } })
  return out.filter((c) => checkCommand(park, act.risk, c, 'seed').ok).map(wrap)
}
