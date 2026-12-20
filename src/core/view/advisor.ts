/**
 * Unit `park-screens`. The advisor's one instruction (R35, R36): what the round still needs, said as a
 * line from src/core/data/advisor.ts. A pure function of the state, so the Node runner reads the same
 * line a person sees. The screens add the advisor's reactions to what the player just did.
 */
import type { Refusal } from '../../contract/builder.ts'
import type { BuildAct, OperationsAct, SeedAct } from '../../contract/game.ts'
import type { ParkState, SpeciesId } from '../../contract/park.ts'
import type { AdvisorLine, BuilderView, PaletteEntry } from '../../contract/view.ts'
import { ASK_ANIMAL_LINES, ASK_ORDER, CONSOLE_LINES, EXPECT_NEEDS_SPECIES, LOOSE_RISK, REACTION_LINES, STEP_LINES, VIEW_PLACES } from '../data/advisor.ts'
import { atRisk } from '../ops/response.ts'
import { PLACEMENT, REGULATION } from '../data/regulation.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { walkCheck } from '../park/facts.ts'
import { aimM, bestMove, moveSpecies, nextAnimal, plannedValueM, type Move } from '../ratings/advice.ts'
import { FUNDING } from '../data/economy.ts'
import { ipoValueM, seriesBToSpend } from '../ratings/funding.ts'
import * as exact from '../geom/exactMath.ts'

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
        case 'view': {
          // The first pen no viewing point looks at.
          const pen = park.pens.find((p) => !park.views.some((v) => v.pen === p.id)) ?? park.pens[0]
          return line(`view${pen ? `:${pen.id}` : ''}`, STEP_LINES.view.replace('{species}', pen ? SPECIES[pen.species].name.toLowerCase() : 'animals’'))
        }
        default:
          return line('demoOther', STEP_LINES.demoOther)
      }
    case 'walkNotClosed':
    case 'walkNotJoined':
      return line('walkLoop', STEP_LINES.walkLoop)
    case 'stopNotReached': {
      // Out of order is a reroute; not on the walk at all is a walk still being laid (first-timer, 2026-12-17).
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

const askRank = (r: Refusal): number => {
  const i = ASK_ORDER.indexOf(r.code === 'missing' ? r.what : r.code)
  return i < 0 ? ASK_ORDER.length : i
}

const lowerName = (species: SpeciesId): string => SPECIES[species].name.toLowerCase()

/** R67: the line that asks for one move, naming its animal. */
function moveLine(park: ParkState, move: Move): AdvisorLine {
  const species = moveSpecies(park, move)
  if (move.kind === 'animal') return line(`animal:${move.species}`, ASK_ANIMAL_LINES[move.species])
  // A lighter fence is asked for by the fence it goes to, so two steps down one pen read differently.
  const tier = park.pens.find((p) => p.id === move.pen)?.tier ?? 3
  const said = move.kind === 'lighter' && tier <= 2 ? STEP_LINES.lighterWire : STEP_LINES[move.kind]
  const text = said.replace('{species}', species ? lowerName(species) : 'animals’')
  return line(`${move.kind}:${move.pen}${move.kind === 'lighter' ? `:${tier}` : ''}`, text)
}

/**
 * The builder's instruction (R35, R67). In Series A the advisor asks for animals before the walk,
 * by name, while the park as planned is short of the IPO; then for the first thing the main button
 * needs; and once the park can open, for the one thing worth the most toward the gate, until the
 * park is there.
 */
export function builderAdvice(state: SeedAct | BuildAct | OperationsAct, refusals: readonly Refusal[], demo: { thrill: number; needed: number } | null): AdvisorLine {
  // R75: Series B is the player's to spend.
  if (state.act === 'operations') return seriesBToSpend(state) ? line('yours', STEP_LINES.yours) : line('rebuild', STEP_LINES.rebuild)
  const { park, risk } = state
  const round = state.act === 'seed' ? 'seed' : state.round
  const first = [...refusals].sort((a, b) => askRank(a) - askRank(b))[0]
  if (first) {
    // Before the player's first viewing point: the demo platform's path is laid as Series A opens (R78).
    if (round !== 'seed' && park.views.length <= 1 && askRank(first) >= ASK_ORDER.indexOf('bunker') && plannedValueM(park, risk) < aimM(round)) {
      const animal = nextAnimal(park, risk, round)
      if (animal) return moveLine(park, animal.move)
    }
    // The walk is whole: the pens it does not pass yet come before the strongpoint and the stations.
    const unseen = park.pens.find((p) => !park.views.some((v) => v.pen === p.id))
    if (unseen && askRank(first) >= ASK_ORDER.indexOf('strongpoint') && walkCheck(park).ok) return stepFor({ code: 'missing', what: 'view' }, park)
    // R78: the walk lays itself: with no walk yet, the view at a pen's fence brings it.
    if (round !== 'seed' && first.code === 'missing' && first.what === 'walk' && park.pens.length > 0) return stepFor({ code: 'missing', what: 'view' }, park)
    return stepFor(first, park)
  }
  if (demo) return demo.thrill < demo.needed ? line('demoLow', STEP_LINES.demoLow) : line('demoReady', STEP_LINES.demoReady)
  // A pen nobody sees earns nothing: the walk has to come by it first.
  const unseen = park.pens.find((p) => !park.views.some((v) => v.pen === p.id))
  if (unseen) return stepFor({ code: 'missing', what: 'view' }, park)
  // The bridge round keeps the week's incidents, kills and drill: the IPO number is what the bell would say, not the rating.
  const valueM = ipoValueM(park, risk)
  if (valueM >= aimM(round)) return line('open', valueM >= FUNDING.ipoGateM ? STEP_LINES.open : STEP_LINES.openEarly)
  const move = bestMove(park, risk, round)
  if (move) return moveLine(park, move.move)
  const wish = nextAnimal(park, risk, round, 0, false)
  return wish && wish.move.kind === 'animal' ? line(`short:${wish.move.species}`, STEP_LINES.short.replace('{species}', lowerName(wish.move.species))) : line('open', STEP_LINES.open)
}

/** The console's instruction: a loose animal first, then the day, then what comes after it. */
export function consoleAdvice(act: OperationsAct): AdvisorLine {
  const { ops, park } = act
  const loose = ops.alarms.find((a) => a.state.phase === 'loose')
  if (loose) {
    const pen = park.pens.find((p) => p.id === loose.pen)
    const name = pen ? SPECIES[pen.species].name : 'Something'
    // R70: the siren says who is at risk.
    const who = pen ? atRisk(park, pen.id) : { guests: null, member: null }
    const view = park.views.find((v) => v.id === who.guests)
    const risk = view ? (who.member !== null ? LOOSE_RISK.both : LOOSE_RISK.guests) : who.member !== null ? LOOSE_RISK.team : LOOSE_RISK.animal
    return line(`loose:${loose.id}`, CONSOLE_LINES.loose.replace('{species}', name).replace('{risk}', risk.replace('{place}', view ? VIEW_PLACES[view.kind] : '')))
  }
  if (ops.alarms.some((a) => a.state.phase === 'responding')) return line('responding', CONSOLE_LINES.responding)
  // A line the player has read is not said again on the next quiet day (the builder's 03:10Z ask).
  if (ops.phase.phase === 'day') return ops.day === 1 ? line('running', CONSOLE_LINES.running) : line('quiet', CONSOLE_LINES.quiet)
  if (ops.day >= ops.lastDay) return line('lastDay', CONSOLE_LINES.lastDay)
  if (seriesBToSpend(act)) {
    const paid = park.rounds.find((r) => r.kind === 'seriesB')?.amountM ?? 0
    // R93: one number for the round, written as the screens write money, the same as its move of the value.
    return line('seriesB', CONSOLE_LINES.seriesB.replace('{day}', String(ops.day)).replace('{amount}', `$${paid.toFixed(1)}M`))
  }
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
 * called risky in one line naming the nearest animal it watches (said the first time only, by the
 * screen). A defect the seat finds is drawn on its fence, not said. Moving into a seat that watches
 * nothing, or no move at all, says nothing.
 */
export function seatLines(previous: Pick<BuilderView, 'commandCenters' | 'pens'>, next: Pick<BuilderView, 'commandCenters' | 'pens'>): AdvisorLine[] {
  const was = previous.commandCenters.find((c) => c.occupied)
  const seat = next.commandCenters.find((c) => c.occupied)
  if (!seat || (was && was.corner === seat.corner)) return []
  const watched = next.pens.filter((p) => p.watched).sort((a, b) => exact.hypot2(a.x - seat.x, a.z - seat.z) - exact.hypot2(b.x - seat.x, b.z - seat.z))
  const nearest = watched[0]
  if (!nearest) return []
  return [line(`seat:${seat.corner}`, REACTION_LINES.seatNear.replace('{species}', SPECIES[nearest.species].name.toLowerCase()))]
}
