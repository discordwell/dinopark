/**
 * Unit `park-screens`. The advisor's one instruction (R35, R36): what the round still needs, said as a
 * line from src/core/data/advisor.ts. A pure function of the state, so the Node runner reads the same
 * line a person sees. The screens add the advisor's reactions to what the player just did.
 */
import type { Refusal } from '../../contract/builder.ts'
import type { BuildAct, OperationsAct, SeedAct } from '../../contract/game.ts'
import type { ParkState, SpeciesId } from '../../contract/park.ts'
import type { AdvisorLine, BuilderView, PaletteEntry } from '../../contract/view.ts'
import { ADVICE, CONSOLE_LINES, EXPECT_NEEDS_SPECIES, REACTION_LINES, STEP_LINES } from '../data/advisor.ts'
import { PLACEMENT, REGULATION } from '../data/regulation.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { walkCheck } from '../park/facts.ts'

const line = (key: string, text: string): AdvisorLine => ({ key, text })

/** The step for the first thing the main button still needs. */
function stepFor(refusal: Refusal, park: ParkState): AdvisorLine {
  switch (refusal.code) {
    case 'missing':
      switch (refusal.what) {
        case 'demoPen':
          return line('demoPen', STEP_LINES.demoPen)
        case 'demoMoment':
          return line('demoView', STEP_LINES.demoView)
        case 'bunker':
          return line('bunker', STEP_LINES.bunker)
        case 'strongpoint':
          return line('strongpoint', STEP_LINES.strongpoint.replace('{n}', String(PLACEMENT.strongpointMinCellsFromBunker)))
        case 'walk':
          return line('walk', STEP_LINES.walk)
        case 'view':
          return line('view', STEP_LINES.view)
        default:
          return line('demoOther', STEP_LINES.demoOther)
      }
    case 'walkNotClosed':
    case 'walkNotJoined':
      return line('walkLoop', STEP_LINES.walkLoop)
    case 'stopNotReached': {
      // Out of order is a reroute; not on the walk at all is a walk still being laid.
      const view = park.views.find((v) => v.id === refusal.view)
      const onWalk = view !== undefined && view.cells.some((c) => park.walk.includes(c))
      return onWalk ? line('walkOrder', STEP_LINES.walkOrder) : line('walkOn', STEP_LINES.walkOn)
    }
    case 'regulation':
      // Owner's wording, 2026-12-16 (O21, ruling R10): the regulation is quoted as written.
      return line('regulation', REGULATION.sentence)
    default:
      return line('other', STEP_LINES.other)
  }
}

/**
 * The order the advisor asks for what is missing: what a later part depends on comes first (the
 * strongpoint must stand near the walk, so the walk comes before it), whatever order the rules check in.
 */
const ASK_ORDER: readonly string[] = ['visitorCenter', 'lab', 'demoPen', 'demoMoment', 'bunker', 'walk', 'view', 'walkNotJoined', 'walkNotClosed', 'stopNotReached', 'strongpoint', 'regulation']
const askRank = (r: Refusal): number => {
  const i = ASK_ORDER.indexOf(r.code === 'missing' ? r.what : r.code)
  return i < 0 ? ASK_ORDER.length : i
}

/** The builder's instruction: the first thing the main button needs, or, when it is ready, what to weigh. */
export function builderAdvice(state: SeedAct | BuildAct | OperationsAct, refusals: readonly Refusal[], demo: { thrill: number; needed: number } | null, gate?: { valuationM: number; targetM: number }): AdvisorLine {
  if (state.act === 'operations') return line('rebuild', STEP_LINES.rebuild)
  const first = [...refusals].sort((a, b) => askRank(a) - askRank(b))[0]
  if (first) return stepFor(first, state.park)
  if (demo) return demo.thrill < demo.needed ? line('demoLow', STEP_LINES.demoLow) : line('demoReady', STEP_LINES.demoReady)
  if (gate && gate.valuationM < gate.targetM * ADVICE.shortShare) return line('short', STEP_LINES.short)
  return line('open', STEP_LINES.open)
}

/** The console's instruction: a loose animal first, then the day, then what comes after it. */
export function consoleAdvice(act: OperationsAct): AdvisorLine {
  const { ops, park } = act
  const loose = ops.alarms.find((a) => a.state.phase === 'loose')
  if (loose) {
    const pen = park.pens.find((p) => p.id === loose.pen)
    const name = pen ? SPECIES[pen.species].name : 'Something'
    return line(`loose:${loose.id}`, CONSOLE_LINES.loose.replace('{species}', name))
  }
  if (ops.alarms.some((a) => a.state.phase === 'responding')) return line('responding', CONSOLE_LINES.responding)
  if (ops.phase.phase === 'day') return line('running', CONSOLE_LINES.running)
  if (ops.day >= ops.lastDay) return line('lastDay', CONSOLE_LINES.lastDay)
  return ops.day === 0 ? line('firstDay', CONSOLE_LINES.firstDay) : line(`nextDay:${ops.day}`, CONSOLE_LINES.nextDay.replace('{day}', String(ops.day)))
}

/** The owner's `expect` line names an animal the park may not have yet (R50): it is said only once one exists. */
export const expectLineOn = (): boolean => (SPECIES_IDS as readonly string[]).includes(EXPECT_NEEDS_SPECIES)

/** How many different pens the guest walk takes guests past (its stops' pens), when the walk is whole. */
export function pensOnWalk(park: ParkState): number {
  const check = walkCheck(park)
  if (!check.ok) return 0
  return new Set(check.stops.map((s) => park.views.find((v) => v.id === s.view)?.pen).filter((p) => p !== undefined)).size
}

/**
 * R35: a part shows in the palette once the round has introduced it, never greyed out before. A
 * part the round refuses is not shown; within a round, the walk, its viewing points, fences and the
 * keeper tunnel come once there is a pen to serve, and glass and stations once there is a walk.
 */
export function introduced(entry: PaletteEntry, park: ParkState, seed: boolean): boolean {
  if (!entry.allowed) return false
  const pens = park.pens.length > 0
  switch (entry.tool.tool) {
    case 'tier':
    case 'walk':
    case 'view':
    case 'tunnel':
      return pens
    case 'glass':
    case 'station':
      return park.walk.length > 0
    case 'remove':
      return pens || park.walk.length > 0 || park.stations.length > 0
    case 'pen':
      // The seed round pays for one demo pen: once it stands, the lab's list waits for Series A.
      return !(seed && pens)
    default:
      return true
  }
}

/** A large predator (the tyrannosaurus): its first arrival gets a beat and the owner's `underwhelmed` line. */
export function isLargePredator(species: SpeciesId): boolean {
  const s = SPECIES[species]
  return s.builder.diet === 'pred' && 'role' in s.breach && s.breach.role.kind === 'large'
}

/**
 * R39: what the advisor says when the seat changes between two views: a seat that watches a pen is
 * called risky in one line naming the nearest animal it watches, and each pen it newly watches that
 * hid a defect is reported found (`defect:<pen>`, said once a session by the screen). Moving into a
 * seat that watches nothing, or no move at all, says nothing.
 */
export function seatLines(previous: Pick<BuilderView, 'commandCenters' | 'pens'>, next: Pick<BuilderView, 'commandCenters' | 'pens'>): AdvisorLine[] {
  const was = previous.commandCenters.find((c) => c.occupied)
  const seat = next.commandCenters.find((c) => c.occupied)
  if (!seat || (was && was.corner === seat.corner)) return []
  const watched = next.pens.filter((p) => p.watched).sort((a, b) => Math.hypot(a.x - seat.x, a.z - seat.z) - Math.hypot(b.x - seat.x, b.z - seat.z))
  const nearest = watched[0]
  if (!nearest) return []
  const before = new Set(previous.pens.filter((p) => p.watched).map((p) => p.pen))
  return [
    line(`seat:${seat.corner}`, REACTION_LINES.seatNear.replace('{species}', SPECIES[nearest.species].name.toLowerCase())),
    ...watched.filter((p) => p.defectFound && !before.has(p.pen)).map((p) => line(`defect:${p.pen}`, REACTION_LINES.defectFound.replace('{species}', SPECIES[p.species].name.toLowerCase()))),
  ]
}
