/**
 * Unit `proof`. The proof's own player: what it sends to the game, act by act, until the
 * scripted player (unit `scripted`) lands. It speaks in `DinoAct` moves, the same calls a page
 * makes through window.__dino, so one player drives both the browser and the Node replay.
 *
 * - Seed and Series A: section 9's thrill-seeker park as commands (plan.ts).
 * - Operations: the standing orders (R9: stun, or lethal at strength 3).
 * - IPO and demo day: continue.
 * - The breach: follows the level's tour on the nav grid, holds use at each relay, shoots fodder
 *   that comes for it, then walks into the strongpoint and escapes.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BuilderCommand } from '../../src/contract/builder.ts'
import type { BreachAct, GameInput, GameState } from '../../src/contract/game.ts'
import type { DinoAct } from '../../src/contract/hooks.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import type { StandingOrders } from '../../src/contract/operations.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { findPath, type NavGrid } from '../../src/core/geom/nav.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import { ordersToCommand } from '../../src/core/ops/orders.ts'
import { describeRefusal } from '../../src/core/park/commands.ts'
import { levelNav } from '../../src/level/geometry.ts'
import { scriptedInput } from '../../src/core/scripted/run.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import type { Persona } from '../../src/core/scripted/personas.ts'
import { THRILL_SEEKER, type ParkPlan } from '../../src/testing/parks.ts'
import { idsOf, seedSteps, seriesASteps } from './plan.ts'
import { refugeDark } from '../../src/core/breach/power.ts'

/** One move: an input through `act`, then `step` seconds of clock (either may be absent). */
export interface Move {
  readonly act?: DinoAct
  readonly step?: number
  /** Why, for the log. */
  readonly note?: string
}

const TICK = 1 / 30
/** Seconds of clock between the player's looks during a day and the breach. */
export const DAY_STEP = 1
export const BREACH_STEP = 0.5
/** The proof's breach player fires at fodder this close, and walks on past fodder farther off. */
const ENGAGE_METRES = 20
/** How near a loose large animal may come, in cells, before the player backs away from it with no flare. */
const LARGE_BACK_OFF_CELLS = 2.5

/** A large animal (not fodder) out of its pen and not drawn off by a flare. */
const isLooseLarge = (level: BreachAct['level'], a: BreachAct['breach']['actors'][number]): boolean =>
  a.pack === null && a.mode !== 'dead' && a.mode !== 'lured' && a.kind in SPECIES &&
  SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind === 'large' &&
  level.animals.some((x) => x.pen === a.pen && x.state === 'loose')

const wrap = (state: GameState, command: BuilderCommand): GameInput => {
  if (state.act === 'seed') return { act: 'seed', input: { kind: 'command', command } }
  if (state.act === 'build') return { act: 'build', input: { kind: 'command', command } }
  throw new Error(`no builder command in the ${state.act} act`)
}

const orders: StandingOrders = { rounds: 'stunUnlessStrength3', station: 'nearest', rebuild: [] }

/** Angle in (-PI, PI]. */
/**
 * A held first-person move for `seconds`. The session treats yawDelta and pitchDelta as presses
 * (the first tick only), so a turn and a walk go in one move; fire, flare and choose take one tick.
 */
export const hold = (input: FirstPersonInput, seconds: number, note: string): Move => ({
  act: { hold: input },
  step: input.fire || input.flare || input.choose !== null ? TICK : seconds,
  note,
})

const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** The yaw that faces from `a` to `b` (forward(yaw) points at b). */
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))

export interface Player {
  /** The next move for this state. */
  next(state: GameState): Move
  /** Called with a discrete input's refusal; the player decides whether to go on. */
  refused(state: GameState, input: GameInput, why: string): void
}

/** The proof's player for the thrill-seeker plan. */
export function proofPlayer(plan: ParkPlan = THRILL_SEEKER): Player {
  const seed = seedSteps(plan)
  const seriesA = seriesASteps(plan)
  let seedAt = 0
  let buildAt = 0
  let breach: BreachBot | null = null

  const builderMove = (state: Extract<GameState, { act: 'seed' | 'build' }>): Move => {
    if (state.act === 'seed') {
      const step = seed[seedAt]
      if (step) {
        seedAt++
        const command = step(idsOf(state.park, plan))
        return { act: wrap(state, command), note: command.kind }
      }
      return { act: wrap(state, { kind: 'presentDemo' }), note: 'present the demo' }
    }
    const step = seriesA[buildAt]
    if (step) {
      buildAt++
      const command = step(idsOf(state.park, plan))
      return { act: wrap(state, command), note: command.kind }
    }
    return { act: wrap(state, { kind: 'openPark' }), note: 'open the park' }
  }

  return {
    next(state) {
      switch (state.act) {
        case 'seed':
        case 'build':
          return builderMove(state)
        case 'demoDay':
          return { act: { act: 'demoDay', input: { kind: 'continue' } }, note: 'continue' }
        case 'ipo':
          return { act: { act: 'ipo', input: { kind: 'continue' } }, note: 'continue' }
        case 'operations': {
          const command = ordersToCommand(state, orders)
          if (command) return { act: { act: 'operations', input: { kind: 'tick', input: { command } } }, step: TICK, note: command.kind }
          return { step: DAY_STEP }
        }
        case 'breach':
          breach ??= breachBot(state)
          return breach.next(state)
        case 'ending':
          throw new Error('the run has ended')
      }
    },
    refused(state, input, why) {
      throw new Error(`refused in ${state.act}: ${JSON.stringify(input).slice(0, 200)}: ${why}`)
    },
  }
}

export function describe(refusal: unknown): string {
  try {
    return describeRefusal(refusal as Parameters<typeof describeRefusal>[0])
  } catch {
    return JSON.stringify(refusal)
  }
}

// ---------------------------------------------------------------- the breach

interface BreachBot {
  next(state: BreachAct): Move
}

type Goal = { readonly kind: 'relay'; readonly id: number; readonly at: Vec2 } | { readonly kind: 'station' | 'strongpoint'; readonly cell: SiteCell; readonly at: Vec2 }

function breachBot(start: BreachAct): BreachBot {
  const level = start.level
  const nav: NavGrid = levelNav(level)
  const centre = (cell: SiteCell): Vec2 => cellCentreWorld(cell, level.cellWorldMetres)
  // R95(a): a relay is held at its box, on its pad in a corner of its cell, not at the cell's middle
  // (edited by the gameplay lane, which moved the box, 2026-12-18; told proof in asks/proof.md).
  const goals: Goal[] = level.tour.waypoints.map((w) =>
    'relay' in w
      ? { kind: 'relay', id: w.relay, at: (level.relays.find((r) => r.id === w.relay) ?? level.relays[0])!.box }
      : { kind: 'station', cell: w.station, at: centre(w.station) },
  )
  goals.push({ kind: 'strongpoint', cell: level.strongpoint, at: centre(level.strongpoint) })
  let path: Vec2[] = []
  let pathFor = -1
  let lastReloads = start.breach.reloads
  let visited = new Set<number>()

  const goalIndex = (s: BreachAct): number => {
    const b = s.breach
    return goals.findIndex((g, i) => {
      if (g.kind === 'relay') return !b.relaysOn[g.id]
      if (g.kind === 'station') return !visited.has(i)
      return true
    })
  }

  let me: Vec2 = start.breach.player.at
  let yaw = start.breach.player.yaw
  /** Walks the nav path to `at`; `key` names the goal so the path is planned once per goal. */
  const steer = (key: number, at: Vec2, note: string, sprint: boolean): Move => {
    if (pathFor !== key || path.length === 0) {
      path = findPath(nav, me, at) ?? [at]
      pathFor = key
    }
    while (path.length > 1 && distance(me, path[0]!) < 1.5) path.shift()
    // Edited by the gameplay lane, 2026-12-19 (told proof in asks/proof.md): at the path's last node, on to the goal itself.
    // A path ends at the nav node nearest the goal; held on that node, seed 3 stepped over it and back for 4,400 moves.
    if (path.length === 1 && path[0] !== at && distance(me, path[0]!) < 1.5) path = [at]
    const target = path[0] ?? at
    const turn = wrapAngle(yawTo(me, target) - yaw)
    const near = distance(me, target) < 3 * BREACH_STEP * 3
    return hold({ ...IDLE_INPUT, yawDelta: turn, moveZ: 1, sprint }, near ? TICK * 3 : BREACH_STEP, note)
  }

  return {
    next(state) {
      const b = state.breach
      me = b.player.at
      yaw = b.player.yaw
      if (b.reloads !== lastReloads) {
        // A reload puts the player back at the save: replan, and forget stations walked since.
        lastReloads = b.reloads
        pathFor = -1
        visited = new Set([...visited].filter((i) => goals[i]?.kind === 'station' && b.save.at === (goals[i] as { cell: SiteCell }).cell))
      }
      // R51: the opening scene, played tick by tick as the scripted player plays it.
      if (b.opening !== null) return hold(nextOpeningInput(state), TICK, 'opening')
      if (b.phase === 'atStrongpoint') return hold({ ...IDLE_INPUT, choose: 'escape' }, TICK, 'escape')
      // A large animal swinging or charging close by: a flare ends its attack (r82). Without it a
      // stegosaurus beside the path swings on every pass, and every reload walks into it again.
      const attacking = b.actors.some((a) => (a.mode === 'swing' || a.mode === 'charge') && distance(me, a.at) < 1.5 * level.cellWorldMetres)
      if (attacking && b.flares > 0) return hold({ ...IDLE_INPUT, flare: true }, TICK, 'flare')
      // With no flare left, a loose large animal close by is backed away from until it wanders off
      // (found in play: after the one flare, every reload walked into the same stegosaurus's swing).
      // Edited by the gameplay lane, 2026-12-18 (told proof in asks/proof.md): a large animal only
      // wandering is backed off from within one cell, not 2.5; on seed 1's R99 route a stegosaurus
      // wandering 60 m off held the player stepping back and forth at that line for six minutes.
      const backOff = (a: (typeof b.actors)[number]): number => (a.mode === 'swing' || a.mode === 'charge' ? LARGE_BACK_OFF_CELLS : 1) * level.cellWorldMetres
      const large = b.flares === 0 ? b.actors.find((a) => isLooseLarge(level, a) && distance(me, a.at) < backOff(a)) : undefined
      if (large && b.player.inside === null) {
        const away = wrapAngle(yawTo(me, large.at) + Math.PI - yaw)
        pathFor = -1
        return hold({ ...IDLE_INPUT, yawDelta: away, moveZ: 1 }, BREACH_STEP, 'back off')
      }
      // Fodder coming for us: run for a station close by, or face the nearest and fire.
      const threats = b.actors
        .filter((a) => a.rounds > 0 && ['alert', 'stalk', 'crouch', 'leap'].includes(a.mode))
        .map((a) => ({ a, d: distance(me, a.at) }))
        .sort((x, y) => x.d - y.d)
      const threat = threats[0]
      if (threat && b.player.inside === null) {
        const refuge = level.stations
          .map((st) => ({ cell: st.cell, d: distance(me, centre(st.cell)) }))
          .filter((st) => st.d < 2 * level.cellWorldMetres)
          .sort((x, y) => x.d - y.d)[0]
        // Only more threats than rounds send the player into a station. Fodder farther off than it
        // fires is walked past: running in from it lost the pack's sight, the player walked out on its
        // goal, the pack saw it again, about 18 times in a row on seed 1 (gameplay's note, 01:46Z).
        if (refuge && threats.length > b.rounds) return steer(1000 + refuge.cell, centre(refuge.cell), 'run for the station', true)
        if (threat.d <= ENGAGE_METRES) {
          const turn = wrapAngle(yawTo(me, threat.a.at) - b.player.yaw)
          const aimed = Math.abs(turn) < 0.05
          return hold({ ...IDLE_INPUT, yawDelta: aimed ? 0 : turn, fire: aimed && b.rounds > 0 && b.player.cooldown <= 0 }, TICK * 3, 'fire')
        }
      }
      // R53, R60: no rifle until the first staffed station (the radio names it): make for the nearest one.
      // R74: one with no power yet gives nothing; with none lit, the tour's first goals are the relays
      // that power them (edited by the gameplay lane with the proof lane's go-ahead, 2026-12-17 14:48Z).
      if (!b.armed) {
        const station = level.stations.filter((st) => !refugeDark(level, b.relaysOn, st.cell)).map((st) => st.cell).sort((x, y) => distance(me, centre(x)) - distance(me, centre(y)))[0]
        if (station !== undefined) return steer(2000 + station, centre(station), 'to the rifle', false)
      }
      const i = goalIndex(state)
      const goal = goals[i]
      if (!goal) return hold(IDLE_INPUT, BREACH_STEP, 'wait')
      // R54: a relay's packs wake when it comes on (R19): fire on them while they still feed, from
      // range, rather than hold use among them.
      if (goal.kind === 'relay' && b.rounds > 0) {
        const guard = b.actors
          .filter((a) => a.mode === 'feeding' && a.rounds > 0 && distance(a.at, goal.at) < level.cellWorldMetres && distance(me, a.at) <= ENGAGE_METRES)
          .sort((x, y) => distance(me, x.at) - distance(me, y.at))[0]
        if (guard) {
          const turn = wrapAngle(yawTo(me, guard.at) - b.player.yaw)
          const aimed = Math.abs(turn) < 0.05
          return hold({ ...IDLE_INPUT, yawDelta: aimed ? 0 : turn, fire: aimed && b.player.cooldown <= 0 }, TICK * 3, 'fire on the relay')
        }
      }
      if (goal.kind === 'station' && b.player.inside === goal.cell) {
        visited.add(i)
        pathFor = -1
        return hold(IDLE_INPUT, TICK, 'station')
      }
      // R95(b): use reaches what you look roughly at: face the box while holding. The hold starts
      // within the game's own reach: the relay's solid case keeps the body 2 m off the box, so the
      // 2 m this used before was never met on seed 3's second relay and the player pushed on it.
      if (goal.kind === 'relay' && distance(me, goal.at) < PLAYER.useRangeMetres) return hold({ ...IDLE_INPUT, use: true, yawDelta: wrapAngle(yawTo(me, goal.at) - yaw) }, 1, 'hold relay')
      return steer(i, goal.at, `to ${goal.kind}`, false)
    },
  }
}


/**
 * The scripted player (unit `scripted`) behind the same moves: `scriptedInput` picks each input from
 * the state the page reports. A discrete input goes through `act`; a tick input is held for a short
 * batch of ticks (one tick while it turns, fires or chooses), so the page draws a frame a batch.
 */
export function scriptedPlayer(persona: Persona): Player {
  return {
    next(state) {
      const input = scriptedInput(state, persona)
      switch (input.act) {
        case 'seed':
        case 'build':
          return { act: input, note: input.input.command.kind }
        case 'operations':
          return input.input.input.command
            ? { act: input, step: TICK, note: input.input.input.command.kind }
            : { step: DAY_STEP }
        case 'breach':
          return hold(input.input, BREACH_STEP, 'breach')
        case 'demoDay':
        case 'ipo':
          return { act: input, note: 'continue' }
      }
    },
    refused(state, input, why) {
      throw new Error(`refused in ${state.act}: ${JSON.stringify(input).slice(0, 200)}: ${why}`)
    },
  }
}
