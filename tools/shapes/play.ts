/**
 * `pnpm proof:shapes`, the Node half: plays one park plan from the seed act to the ending with
 * scripted inputs only (the scripted builder, the standing orders, the breach bot of
 * src/core/scripted), and keeps the states at the named beats that tools/proof-shapes.ts
 * photographs. Pure: the same plan and seed give the same states.
 */
import type { BreachAct, BuildAct, GameInput, GameState } from '../../src/contract/game.ts'
import type { Seed, SiteCell } from '../../src/contract/ids.ts'
import { advanceGame, newGame } from '../../src/core/game.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY, memberId } from '../../src/core/ids.ts'
import { ordersToCommand } from '../../src/core/ops/orders.ts'
import { penWalkAutopilot } from '../../src/core/park/penWalk.ts'
import { nextBreachInput } from '../../src/core/scripted/breachBot.ts'
import { nextBuilderInput } from '../../src/core/scripted/builderBot.ts'
import type { PersonaPlan } from '../../src/core/scripted/personas.ts'
import type { ParkPlan } from '../../src/testing/parks.ts'

/** The first-person beats photographed in both parks, in the order a run reaches them. */
export const BEATS = ['door', 'firstRelay', 'midRoute', 'strongpoint'] as const
export type Beat = (typeof BEATS)[number]

export interface ShapeRun {
  readonly plan: ParkPlan
  /** The build act as the builder left it, one command before it opened the park. */
  readonly built: BuildAct
  /** The breach as it starts (the roll call at the bunker door). */
  readonly start: BreachAct
  readonly beats: Readonly<Record<Beat, BreachAct>>
  readonly final: GameState
  readonly inputs: number
}

/** The careful first-timer's habits (stun rounds, escape, the weakest aim) on another park. */
export function shapePlayer(park: ParkPlan): PersonaPlan {
  return {
    persona: 'careful',
    park,
    // No fallback: if the plan does not fit the site, the run says so instead of building another park.
    fallbackParks: [],
    demo: park.pens[0]?.species ?? 'stegosaurus',
    orders: { rounds: 'stun', station: 'nearest', rebuild: [], testRide: null },
    riskyMembers: park.risk.map((a) => memberId(a.member)),
    skill: 0.5,
    atStrongpoint: 'escape',
    keeperTunnels: [],
  }
}

function inputFor(state: GameState, player: PersonaPlan): GameInput | null {
  switch (state.act) {
    case 'seed':
    case 'build': {
      const input = nextBuilderInput(state, player)
      return input && ({ act: state.act, input } as GameInput)
    }
    case 'demoDay':
      return { act: 'demoDay', input: { kind: 'continue' } }
    case 'operations': {
      const command = ordersToCommand(state, player.orders)
      if (command === null && state.walk !== null) return { act: 'operations', input: { kind: 'walk', input: penWalkAutopilot(state.walk) } }
      return { act: 'operations', input: { kind: 'tick', input: { command } } }
    }
    case 'ipo':
      return { act: 'ipo', input: { kind: 'continue' } }
    case 'breach':
      return { act: 'breach', input: nextBreachInput(state, player.skill, player.atStrongpoint).input }
    case 'ending':
      return null
  }
}

const cellOf = (act: BreachAct): SiteCell | null => cellOfWorld(act.breach.player.at, act.level.cellWorldMetres)

/** Chebyshev distance in cells between two site cells. */
export const cellGap = (a: SiteCell, b: SiteCell): number => Math.max(Math.abs(cellX(a) - cellX(b)), Math.abs(cellY(a) - cellY(b)))

/** Ticks kept between a beat's trigger and its frame (30 a second). */
const SETTLE_TICKS = { door: 15, midRoute: 90 } as const
/** The first relay is photographed this many ticks before the player starts holding use at it: walking up to it. */
const RELAY_LEAD_TICKS = 120

/** The strongpoint approach: the first moment within this many cells (Chebyshev) of it. */
const APPROACH_CELLS = 2

/** Radians to add to the player's yaw to face a cell's centre, in (-PI, PI]. */
function turnTo(act: BreachAct, cell: SiteCell): number {
  const { at, yaw } = act.breach.player
  const goal = cellCentreWorld(cell, act.level.cellWorldMetres)
  // forward(yaw) is (-sin yaw, -cos yaw) (src/core/geom/vec2.ts).
  const want = Math.atan2(-(goal.x - at.x), -(goal.z - at.z))
  const d = want - yaw
  return Math.atan2(Math.sin(d), Math.cos(d))
}

/** Plays `plan` on `seed` to the ending (or `maxInputs`), keeping the build and the beats. */
export function playShape(plan: ParkPlan, seed: Seed, maxInputs = 200_000): ShapeRun {
  const player = shapePlayer(plan)
  let state: GameState = newGame(seed)
  let built: BuildAct | null = null
  let start: BreachAct | null = null
  const beats: Partial<Record<Beat, BreachAct>> = {}
  // A beat's trigger, then the tick it is photographed at.
  const due: Partial<Record<Beat, number>> = {}
  // The last RELAY_LEAD_TICKS breach states, oldest first.
  const recent: BreachAct[] = []
  let ticks = 0
  let inputs = 0
  while (state.act !== 'ending' && inputs < maxInputs) {
    const input = inputFor(state, player)
    if (input === null) throw new Error(`${plan.name}: the scripted builder has no step the ${state.act} act accepts (the plan does not fit seed ${seed})`)
    if (state.act === 'build' && input.act === 'build' && input.input.kind === 'command' && input.input.command.kind === 'openPark') built = state
    const next = advanceGame(state, input)
    if (!next.ok) throw new Error(`${plan.name}: ${state.act} refused ${JSON.stringify(input).slice(0, 200)}: ${JSON.stringify(next.refusal)}`)
    state = next.state
    inputs++
    if (state.act !== 'breach') continue
    if (start === null) start = state
    ticks++
    recent.push(state)
    if (recent.length > RELAY_LEAD_TICKS) recent.shift()
    const { breach: b, level } = state
    const relaysOn = b.relaysOn.filter(Boolean).length
    // Out of the bunker: a cell from the door, where the roll call leaves the screen.
    const door = cellCentreWorld(level.door, level.cellWorldMetres)
    if (due.door === undefined && b.phase === 'crossing' && Math.hypot(b.player.at.x - door.x, b.player.at.z - door.z) > level.cellWorldMetres) due.door = ticks + SETTLE_TICKS.door
    if (!beats.firstRelay && b.holding && 'relay' in b.holding.target) beats.firstRelay = recent[0]
    // Mid-route: walking on from the relay that turns on the first half of them.
    if (due.midRoute === undefined && relaysOn >= Math.ceil(level.relays.length / 2) && !b.holding) due.midRoute = ticks + SETTLE_TICKS.midRoute
    // The approach: every relay on, so the door is open, and the player two cells out. The bot
    // looks where it walks, which near the end can be anywhere, so the frame turns it to face the
    // strongpoint's centre: the only state this tool changes.
    const here = cellOf(state)
    if (!beats.strongpoint && relaysOn === level.relays.length && here !== null && cellGap(here, level.strongpoint) <= APPROACH_CELLS) {
      const p = b.player
      beats.strongpoint = { ...state, breach: { ...b, player: { ...p, yaw: p.yaw + turnTo(state, level.strongpoint), pitch: 0 } } }
    }
    for (const beat of ['door', 'midRoute'] as const) if (!beats[beat] && due[beat] !== undefined && ticks >= due[beat]) beats[beat] = state
  }
  if (!built) throw new Error(`${plan.name}: the park never opened`)
  if (!start) throw new Error(`${plan.name}: the run never reached the breach (stopped in ${state.act})`)
  const missing = BEATS.filter((b) => !beats[b])
  if (missing.length) throw new Error(`${plan.name}: the breach never reached ${missing.join(', ')} (stopped in ${state.act})`)
  return { plan, built, start, beats: beats as Record<Beat, BreachAct>, final: state, inputs }
}
