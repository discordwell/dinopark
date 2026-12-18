/**
 * Unit `scripted`: section 9's paper playtest as an executable script, a whole run from a seed to
 * the ending card in Node within a tick budget, and the properties every run must keep (JSON round
 * trip, determinism, a legal input in every act until the end).
 */
import { describe, expect, it } from 'vitest'
import type { GameInput, GameState } from '../../contract/game.ts'
import { advanceGame, legalInputs, newGame } from '../game.ts'
import { memberId, relayId, seedOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { TICK_HZ } from '../data/scale.ts'
import { HEADLINE } from '../data/animals.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { generateWithDraws } from '../../level/generate.ts'
import { startBreach } from '../breach/start.ts'
import { playScript } from './playtest.ts'
import { runOnFrom, runToBreach, scriptedInput, type RunOptions, type RunResult } from './run.ts'
import { PERSONAS, type Persona } from './personas.ts'
import { seatSeesHeadline } from '../ratings/funding.ts'
import { watchedPens } from '../park/facts.ts'
import { nextBreachInput } from './breachBot.ts'
import { playOpening } from '../../testing/opening.ts'
import { cellCentreWorld } from '../ids.ts'
import { levelNav } from '../../level/geometry.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec2 } from '../geom/vec2.ts'

/**
 * Each first half (seed to the IPO bell) and each night after it is played once and shared by every
 * test that needs it: a whole run is runOnFrom(runToBreach), and the first half is the same for every
 * breach profile. Each test's limit is about twice its time on a machine at load 28 (2026-12-17),
 * counting the shared runs it plays itself when it runs alone.
 */
const halves = new Map<string, RunResult>()
const nights = new Map<string, RunResult>()
const optionsOf = (persona: Persona, seed: number): RunOptions => ({ seed: seedOf(seed), persona, maxInputs: 400_000 })
function firstHalf(persona: Persona, seed: number): RunResult {
  const key = `${persona} ${seed}`
  let run = halves.get(key)
  if (!run) {
    run = runToBreach(optionsOf(persona, seed))
    halves.set(key, run)
  }
  return run
}
function wholeRun(persona: Persona, seed: number, profile: NonNullable<RunOptions['profile']>): RunResult {
  const key = `${persona} ${seed} ${profile}`
  let run = nights.get(key)
  if (!run) {
    run = runOnFrom(firstHalf(persona, seed), { ...optionsOf(persona, seed), profile })
    nights.set(key, run)
  }
  return run
}
/**
 * The reloads at which a night is a loop, not a hard night (the coordinator's decision, 2026-12-17T20:54Z:
 * a loop was 54 and 88 reloads, a hard night is 10 to 15; under 20).
 */
const LOOP_RELOADS = 20
/** The seed every persona plays to the ending; R27 and R39 read the same runs. */
const WHOLE_RUN_SEED = 20261217

/** The nearest open nav cell's centre to a point. */
function levelNavNear(level: BreachLevel, p: Vec2): Vec2 {
  const nav = levelNav(level)
  let best: { at: Vec2; d: number } | null = null
  for (let k = 0; k < nav.blocked.length; k++) {
    if (nav.blocked[k]) continue
    const at = { x: nav.origin.x + ((k % nav.cols) + 0.5) * nav.cellSize, z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * nav.cellSize }
    const d = Math.hypot(at.x - p.x, at.z - p.z)
    if (best === null || d < best.d) best = { at, d }
  }
  return best?.at ?? p
}

/**
 * Section 9's beats as a script on the real rules: the document prints what this script gives,
 * with R18's strike distances injected as [12, 15, 17, 11, ...].
 */
const SECTION_NINE_STRIKES = [12, 15, 17, 11, 16, 14, 10, 18, 13, 15, 10, 18]

function sectionNine() {
  const park = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  const seed = seedOf(941131843)
  const level = generateWithDraws(park, risk, seed, {
    cull: [memberId(3), memberId(4), memberId(5)],
    strikeDistances: SECTION_NINE_STRIKES,
    memberRolls: [0.81, 0.12],
  })
  const relayAt = (x: number, y: number) => {
    const r = level.relays.find((relay) => relay.cell === cell(x, y))
    if (!r) throw new Error(`no relay at (${x}, ${y})`)
    return r.id
  }
  const act = { version: 1, seed, act: 'breach', park, risk, level, breach: startBreach(park, risk, level) } as const
  const result = playScript(
    act,
    [
      { kind: 'enterStation', cell: cell(14, 10) }, // beat 2: the east station, dark (R60): it saves, says so (R95 d) and gives nothing
      { kind: 'restore', relay: relayAt(14, 9) }, // beat 2, R95(a): the lead relay at the door cell's far corner, ahead of the map (round seven), 10 s, wakes the west station
      { kind: 'goTo', cell: cell(12, 9) }, // north through the empty pen
      { kind: 'goTo', cell: cell(11, 9) }, // past the dilophosaurus pack at (9,9), the sentry three steps short of the rifle (rule 141): it looks and lets you pass (R89)
      { kind: 'goTo', cell: cell(10, 8) },
      { kind: 'enterStation', cell: cell(9, 8) }, // beat 3: the rifle; Dana and Lindqvist join
      { kind: 'enterStation', cell: cell(14, 10) }, // beat 5: back to the dark station (rule 141: the moments at (9,10) and (12,11) fall outside the band's walk and hold no relay)
      // beat 6 is gone (round nine, R122): the exhibit at (13,11) is beside the walk to the rifle and holds no relay
      { kind: 'restore', relay: relayAt(21, 12) }, // beat 7: the glass tunnel's, at its mouth (R29); the strike at 12 loses you
      { kind: 'restore', relay: relayAt(15, 12) }, // beat 8
      { kind: 'enterStation', cell: cell(14, 10) }, // beat 9: back to the dark station
    ],
    15 * 60 * TICK_HZ,
  )
  return { level, result }
}

describe("section 9's paper playtest", () => {
  // R29 and R30 moved this level's packs: none waits within 4 cells of the door, and the glass
  // relay's stand is at the tunnel's mouth. The three leaps of one tick (R23) and the reload that
  // keeps Dana dead (R22) the script used to meet are tested on the corridor in rulings.test.ts.
  // R60: the rifle and the detail wait at the west station, past a dilophosaurus pack on the walk; the
  // station by the door is dark. R95(a) (round six): the west station's power is the lead relay at
  // (14,9), beside the door, a 10 s hold (round seven: its far corner, ahead of the map's spot; for a
  // while it stood in the dark station's cell (14,10), held from inside the refuge); the pack on the way is R89's that looks and lets you pass.
  // (It was: relay (12,11) held unarmed, then round the pack in the dark as R59 allows.) Round eight
  // (rule 141): the band's walk leaves the moments at (9,10) and (12,11) without relays, and the sentry
  // stands at (9,9), three steps short of the rifle, so the script walks past it there.
  // R72, R73: the relays' compies scatter from the script's shots and holds and never come, and one
  // act wakes one pack, so neither strike finds it fighting in the open: both lose the script and
  // nobody dies. R62: it walks off the companion clock as the skilled player does. R87: a relay's hold
  // is quiet, so no hold starts a fight. Round six: the walked count starts with the rifle, so the call
  // comes at 9 on the way back to the dark station and the strike at 12 at the glass relay; the script
  // ends before a second (it was: strikes at 12, 15 and 17 on the old route). R125 (2026-12-18): the
  // strike begins where you look, so the script that walks on and holds at the glass relay is found:
  // it lost you while section 5 began it behind you; now Lindqvist steps in and the T. rex goes.
  it('the call at walked 9; the strike at 12 comes from where you look and costs Lindqvist; you live', () => {
    const { level, result } = sectionNine()
    const events = result.events
    expect(events.filter((e) => e.event.kind === 'rollCall').map((e) => e.event)).toEqual([{ kind: 'rollCall', lines: level.rollCall }])
    // Unarmed past the pack: nothing notices you on the way to the rifle.
    const armedAt = events.findIndex((e) => e.event.kind === 'refilled')
    expect(events.slice(0, armedAt).some((e) => e.event.kind === 'packAlerted' || e.event.kind === 'hit')).toBe(false)
    // R95(d): the dark station says so as it saves; round eleven: naming the relay to throw (the lead, which wakes the first rifle's).
    expect(events.find((e) => e.event.kind === 'stationDead')?.event).toEqual({ kind: 'stationDead', station: cell(14, 10), relay: relayId(0) })
    // R89: the pack on the way looks.
    expect(events.some((e) => e.event.kind === 'animalLooks')).toBe(true)
    expect(events.find((e) => e.event.kind === 'headlineCall')?.walkedCells).toBeCloseTo(9, 0)
    expect(events.filter((e) => e.event.kind === 'strikeStart').map((e) => Math.round(e.walkedCells))).toEqual([12])
    const start = events.find((e) => e.event.kind === 'strikeStart')
    if (start?.event.kind !== 'strikeStart') throw new Error('no strike')
    const you = start.player
    const bearing = Math.atan2(-(start.event.from.x - you.at.x), -(start.event.from.z - you.at.z)) - you.yaw
    expect(Math.abs(Math.atan2(Math.sin(bearing), Math.cos(bearing)))).toBeLessThanOrEqual((HEADLINE.strikeConeDegrees * Math.PI) / 180 + 1e-9)
    expect(events.filter((e) => e.event.kind === 'strikeEnd').map((e) => e.event)).toEqual([{ kind: 'strikeEnd', why: 'member' }])
    const b = result.act.breach
    expect(b.hits.map((h) => ({ by: h.by, takenBy: h.takenBy, died: h.died }))).toEqual([{ by: 'headline', takenBy: memberId(2), died: true }])
    expect(b.reloads).toBe(0)
    // R52, R116: the claw took Okafor; Lindqvist and Dana are with you from the door; Lindqvist took the strike.
    expect(b.withYou).toEqual([memberId(5)])
    // The script never restores the T. rex deck at (15,14).
    const off = level.relays.filter((r) => !b.relaysOn[r.id]).map((r) => r.cell)
    expect(off).toEqual([cell(15, 14)])
  }, 90_000)
})

describe('a whole run in Node', () => {
  it('each persona plays from the seed to the ending card within the tick budget', () => {
    for (const persona of ['careful', 'thrillSeeker', 'twistAware'] as const) {
      const run = wholeRun(persona, WHOLE_RUN_SEED, 'skilled')
      expect(run.ended, `${persona}: ${run.log.slice(-5).join(' / ')}`).toBe(true)
      expect(run.final.act).toBe('ending')
      // Six operations days of 30 s, three more after a bridge; a breach under an hour.
      expect(run.ticks.operations).toBeLessThanOrEqual(9 * 30 * TICK_HZ + 9 * 60)
      expect(run.ticks.breach).toBeLessThanOrEqual(60 * 60 * TICK_HZ)
    }
  }, 990_000)
})

describe('R27: the breach profiles', () => {
  it('the first-timer does worse than the skilled profile from the same starts: longer on most', () => {
    // One seed's two nights compared by a strict inequality is luck (the coordinator, 2026-12-17T20:54Z:
    // compare deaths and time together). The seeds are those whose skilled nights the file already plays
    // (the whole run's, and the thrill-seeker's 13 and 59 below), so only two first-timer nights are new.
    // Time alone is not the test: a first-timer who loses its detail early walks the rest faster alone
    // (seed 20261217: 13.4 minutes against the skilled player's 21.2, one death each).
    const seeds = [WHOLE_RUN_SEED, 13, 59]
    const nightsOf = (profile: 'skilled' | 'firstTimer') => seeds.map((seed) => wholeRun('thrillSeeker', seed, profile))
    const skilled = nightsOf('skilled')
    const firstTimer = nightsOf('firstTimer')
    expect([...skilled, ...firstTimer].every((r) => r.ended)).toBe(true)
    const deaths = (runs: RunResult[]): number => runs.reduce((n, r) => n + (r.counts.reloaded ?? 0), 0)
    const said = `first-timer ${firstTimer.map((r) => `${r.counts.arrivedTick}/${r.ticks.breach}/${r.counts.reloaded ?? 0}`)}, skilled ${skilled.map((r) => `${r.counts.arrivedTick}/${r.ticks.breach}/${r.counts.reloaded ?? 0}`)} (arrived/ticks/deaths)`
    // R108 (2026-12-18) retired the companion clock, the first-timer's main death on these three nights:
    // after it, first-timer 0 deaths against the skilled player's 1 (seed 13's). Deaths a run by profile
    // are R110's band to set and play:node's to report over 30 seeds, not three nights' to compare.
    // Round eight (rule 141): the band spends the detail and asks for deaths (first-timer 1 to 3 a night,
    // skilled 1 to 2), so the cap of two a night together is gone; what stays is the order: the
    // first-timer dies at least as often, and the skilled player stays within the band's two a night.
    expect(deaths(firstTimer), said).toBeGreaterThanOrEqual(deaths(skilled))
    expect(skilled.every((r) => (r.counts.reloaded ?? 0) <= 2), said).toBe(true)
    // The crossing, door to strongpoint: a contain is a choice only a player who kept the detail has, and
    // its walk is time the first-timer who lost them does not spend (round seven: thrill-seeker seed 59's
    // skilled player contained at 14:03, the first-timer escaped at 12:37 having lost all three).
    const crossing = (r: RunResult): number => r.counts.arrivedTick ?? r.ticks.breach
    const longer = seeds.filter((_, i) => crossing(firstTimer[i] as RunResult) > crossing(skilled[i] as RunResult)).length
    expect(longer, said).toBeGreaterThan(seeds.length / 2)
    // R75: Series B makes the thrill-seeker's park, and so its night, larger: three breaches take longer to play.
  }, 1_500_000)

  it('the twist-aware park builds a keeper tunnel to the T. rex pen, and its player takes it out of a strike', () => {
    // R34 put the lab beside the visitor center and R53, R54 send the player to a station for the
    // rifle first and keep it quiet: in 40 seeds no whole run goes under any more (seed 4 and 47
    // did). So the strike is set up: struck a cell from the tunnel's lab door, with no flare.
    const before = firstHalf('twistAware', 47)
    if (before.final.act !== 'breach') throw new Error('no breach')
    expect(before.final.park.keeperTunnels.length).toBe(1)
    let act: GameState = playOpening(before.final).act
    if (act.act !== 'breach') throw new Error('no breach')
    const tunnel = act.level.tunnels.find((t) => t.open)
    if (!tunnel) throw new Error('the T. rex is held: no open tunnel')
    const m = act.level.cellWorldMetres
    const door = cellCentreWorld(tunnel.labDoor, m)
    const at = levelNavNear(act.level, { x: door.x + m, z: door.z })
    const b = act.breach
    act = { ...act, breach: { ...b, armed: true, rounds: 24, flares: 0, player: { ...b.player, at }, headline: { ...b.headline, phase: 'striking', at: { x: at.x + 3 * m, z: at.z }, unseenFor: 0, lure: null } } }
    let under = false
    for (let i = 0; i < 20 * TICK_HZ && !under && act.act === 'breach'; i++) {
      const next = advanceGame(act, { act: 'breach', input: nextBreachInput(act, 0.7) })
      if (!next.ok) throw new Error('refused')
      act = next.state
      under = act.act === 'breach' && act.breach.player.underground !== null
    }
    expect(under).toBe(true)
    // Regression (the save test on economy's twist-aware park, seed 20261217): the stateless player
    // took the cell it stood in for where it went down and turned round at a cell edge every tick, so
    // it never came up. Without a memory it waits out the strike under ground, then comes up at the
    // end nearer its goal, turning round at most once.
    let turns = 0
    for (let i = 0; i < 90 * TICK_HZ && act.act === 'breach' && act.breach.player.underground !== null; i++) {
      const input = nextBreachInput(act, 0.7)
      if (Math.abs(input.yawDelta) > Math.PI / 2) turns += 1
      const next = advanceGame(act, { act: 'breach', input })
      if (!next.ok) throw new Error('refused')
      act = next.state
    }
    expect(act.act === 'breach' && act.breach.player.underground).toBeNull()
    expect(turns).toBeLessThanOrEqual(1)
  }, 270_000)
})

// Found by play after R29 and R30 moved packs (no counted reload loop since any of these fixes):
// twist-aware seed 10, alone in a lured strike, ran for the keeper hatch past nine stalking compys and
// died there on every reload; thrill-seeker seed 13 walked through a loose stegosaurus's swing on
// every reload. The bot now shoots fodder coming at it while the flare holds the headline, walks
// round a loose large animal near it, and steps off a triceratops's charge when it has no flare.
describe('R39: where the personas sit', () => {
  it('the thrill seeker sits by its headline and takes the risk each day; the careful one sits where no pen is seen and takes none', () => {
    // The whole run's first halves, already played.
    const at = (persona: Persona) => {
      const run = firstHalf(persona, WHOLE_RUN_SEED)
      if (run.final.act !== 'breach') throw new Error(`${persona} stopped in ${run.final.act}`)
      return run.final
    }
    const thrill = at('thrillSeeker')
    expect(seatSeesHeadline(thrill.park)).toBe(true)
    expect(thrill.risk.acts.length).toBeGreaterThan(0)
    expect(thrill.risk.acts.every((a) => a.kind === 'seat')).toBe(true)
    const careful = at('careful')
    expect(watchedPens(careful.park)).toEqual([])
    expect(careful.risk.acts).toEqual([])
  }, 360_000)
})

describe('runs that once never ended', () => {
  it('twist-aware seed 10 and thrill-seeker seed 13 end for the skilled profile', () => {
    for (const [persona, seed] of [['twistAware', 10], ['thrillSeeker', 13]] as const) {
      const run = wholeRun(persona, seed, 'skilled')
      expect(run.ended, `${persona} ${seed}: ${run.log.slice(-3).join(' / ')}`).toBe(true)
      expect(run.counts.reloaded ?? 0, `${persona} ${seed}`).toBeLessThan(LOOP_RELOADS)
    }
  }, 810_000)
})

// Found by play under the truce (R54): twist-aware seed 58's first-timer never ended. A relay's hold
// wakes every pack within 6 cells, so the relays near the east station woke their neighbours' packs
// too, and a profile landing half its rounds went to the relay with the rounds for its own packs
// only and was out of them among three packs on every reload. The bot now counts the rounds of every
// pack a fight there wakes before it goes. The skilled player also walked into a relay's sleeping
// packs and died on every reload (seed 20261217): it opened fire on them from range first (R87 made the
// hold quiet, so it now holds use without clearing them).
describe('runs that once never ended under the truce', () => {
  it('twist-aware seed 58 ends for the first-timer', () => {
    const run = wholeRun('twistAware', 58, 'firstTimer')
    expect(run.ended, run.log.slice(-3).join(' / ')).toBe(true)
    expect(run.counts.reloaded ?? 0).toBeLessThan(LOOP_RELOADS)
  }, 720_000)
})

// Found by play under R59 to R64: twist-aware seeds 16 and 42's first-timers never ended. In a
// strike with no flare the bot ran for a refuge past a dilophosaurus pack its sprint had woken, and
// was taken there on every reload (120 times in 216 minutes). It now shoots fodder coming at it that
// is nearer than the headline, flare or no flare.
describe('runs that once never ended under sneaking by sight', () => {
  it('twist-aware seeds 16 and 42 end for the first-timer', () => {
    for (const seed of [16, 42]) {
      const run = wholeRun('twistAware', seed, 'firstTimer')
      expect(run.ended, `${seed}: ${run.log.slice(-3).join(' / ')}`).toBe(true)
      expect(run.counts.reloaded ?? 0, `${seed}`).toBeLessThan(LOOP_RELOADS)
    }
  }, 990_000)
})

// Found by play in round five (batch all 1 60 4, 595353a): followerLinear and followerSprawling
// seed 22's first-timers never ended (216 minutes). The only station lay farther from the door than the
// headline's next strike, and every reload put the unarmed player back at the door with a strike due
// on the way. R74 (a reading): walking before the first rifle brings no strike nearer.
describe('runs that once never ended before the first rifle', () => {
  it('the followers\' seed 22 ends for the first-timer', () => {
    for (const persona of ['followerLinear', 'followerSprawling'] as const) {
      const run = wholeRun(persona, 22, 'firstTimer')
      expect(run.ended, `${persona}: ${run.log.slice(-3).join(' / ')}`).toBe(true)
      expect(run.counts.reloaded ?? 0, persona).toBeLessThan(LOOP_RELOADS)
    }
  }, 810_000)
})

// Found by play in round five after R74: twist-aware seed 15's first-timer went down a keeper tunnel
// and up again at one hatch for 200 minutes (on the first tick under it forgot where it went down and
// took the end it faced); thrill-seeker seed 59's skilled player lost its last member on the contain
// walk, went for a flare to a dark station that has none, and was taken by the gate on every reload.
describe('runs that once never ended after R74', () => {
  it('twist-aware seed 15 (first-timer) and thrill-seeker seed 59 (skilled) end', () => {
    for (const [persona, seed, profile] of [['twistAware', 15, 'firstTimer'], ['thrillSeeker', 59, 'skilled']] as const) {
      const run = wholeRun(persona, seed, profile)
      expect(run.ended, `${persona} ${seed}: ${run.log.slice(-3).join(' / ')}`).toBe(true)
      expect(run.counts.reloaded ?? 0, `${persona} ${seed}`).toBeLessThan(LOOP_RELOADS)
    }
  }, 990_000)
})

// Found by economy in round three (R83 to R86 changed the parks, lane/economy e472023): the skilled
// follower on seed 7 met the same strike at the same second after every reload at the door, 88 times;
// twist-aware seed 2 never ended either. R91: no death twice the same way (src/core/breach/secondDeath.test.ts).
describe('runs that once never ended on economy\'s parks', () => {
  it('follower-linear seed 7 and twist-aware seed 2 end for the skilled profile', () => {
    for (const [persona, seed] of [['followerLinear', 7], ['twistAware', 2]] as const) {
      const run = wholeRun(persona, seed, 'skilled')
      expect(run.ended, `${persona} ${seed}: ${run.log.slice(-3).join(' / ')}`).toBe(true)
      expect(run.counts.reloaded ?? 0, `${persona} ${seed}`).toBeLessThan(LOOP_RELOADS)
    }
  }, 990_000)
})

describe('properties of any run', () => {
  /**
   * A whole run on a seed: mostly the persona's inputs, with a createRng-chosen legal input instead
   * at RANDOM_SHARE's rate (never a removal, so the plan can still be built). Keeps every state at
   * an act change and every 97th.
   */
  // A relay needs 300 ticks of held use in a row (r77), so the breach takes random ticks rarely.
  const RANDOM_SHARE: Readonly<Record<GameState['act'], number>> = { seed: 0.05, demoDay: 0.05, build: 0.05, operations: 0.2, ipo: 0.05, breach: 0.002, ending: 0 }

  function wander(seed: number): { states: GameState[]; inputs: GameInput[]; ended: boolean } {
    const rng = createRng(seed).fork('wander')
    const persona = PERSONAS[seed % PERSONAS.length] as Persona
    let state = newGame(seedOf(seed))
    const states = [state]
    const inputs: GameInput[] = []
    for (let i = 0; i < 400_000 && state.act !== 'ending'; i++) {
      let input = scriptedInput(state, persona)
      if (rng.next() < RANDOM_SHARE[state.act]) {
        const legal = legalInputs(state)
        const safe = legal.ended ? [] : legal.inputs.filter((g) => !((g.act === 'seed' || g.act === 'build') && g.input.kind === 'command' && (g.input.command.kind === 'remove' || g.input.command.kind === 'trimWalk')))
        const [first, ...rest] = safe
        if (first) input = rng.pick([first, ...rest])
      }
      const next = advanceGame(state, input)
      // A legal input is never refused, nor is the persona's.
      expect(next.ok, `${state.act}: ${JSON.stringify(input)}`).toBe(true)
      if (next.state.act !== state.act || i % 97 === 0) states.push(next.state)
      state = next.state
      inputs.push(input)
    }
    states.push(state)
    return { states, inputs, ended: state.act === 'ending' }
  }

  const runs = new Map<number, ReturnType<typeof wander>>()
  const runOf = (seed: number) => {
    let run = runs.get(seed)
    if (!run) {
      run = wander(seed)
      runs.set(seed, run)
    }
    return run
  }
  const SEEDS = [0, 1, 2, 3, 4, 5, 6, 7]

  it('a legal input in every act until the ending, and none after', () => {
    for (const seed of SEEDS) {
      const run = runOf(seed)
      expect(run.ended, `seed ${seed}`).toBe(true)
      for (const state of run.states) {
        const legal = legalInputs(state)
        expect(legal.ended || legal.inputs.length > 0).toBe(true)
        expect(legal.ended).toBe(state.act === 'ending')
      }
    }
  }, 990_000)

  it('every state survives a JSON round trip', () => {
    for (const seed of SEEDS) for (const state of runOf(seed).states) expect(JSON.parse(JSON.stringify(state))).toEqual(state)
  }, 990_000)

  it('the same seed and inputs give the same run', () => {
    for (const seed of SEEDS) {
      const { states, inputs } = runOf(seed)
      // Replays through a JSON copy of each state, as a save would, so nothing hides in object identity.
      let replay = newGame(seedOf(seed))
      for (const input of inputs) {
        const next = advanceGame(replay, input)
        replay = next.state
      }
      expect(JSON.stringify(replay)).toBe(JSON.stringify(states[states.length - 1]))
    }
  }, 990_000)
})

// Found by play (rounds one to four): on seeds 19 and 54 no scripted player ever built, and both
// seeds dropped out of every batch ("plan has nothing the act accepts"). The river runs at rows 5
// and 6 there, the lowest rule 2 allows, and every plan puts a pen in row 7, beside the water; the
// builder only shifted its plan east or west. It now also shifts it a row or two south, ending the
// walk's legs where they meet the visitor center.
describe('a river as low as rule 2 allows', () => {
  it('seeds 19 and 54 give every persona a park and a breach', () => {
    for (const seed of [19, 54]) {
      for (const persona of ['careful', 'thrillSeeker', 'twistAware'] as const) {
        const run = firstHalf(persona, seed)
        expect(run.final.act, `${persona} ${seed}: ${run.log.slice(-2).join(' / ')}`).toBe('breach')
      }
    }
  }, 720_000)
})
