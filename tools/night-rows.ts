// Usage: node tools/night-rows.ts <spec>... [--players skilled,firstTimer] [--held 05|published] [--json]
// Round twelve (the gameplay lane, 05's steps 3 to 6): one row a night for the brief's columns, played by
// the scripted night players: ended, minutes, men lost (members dead for good, through lost nights), rounds
// left at the shelter's door, ran dry, nights lost, seconds to the first shot after the map, kills. A spec
// is a reference park (compact, sprawling, exposed, or `ref` for all three) or `fb:<player>:<rounds>:<seed>`,
// a park of the builder's scripted player converted by `nightOf` (`six` for 05's three six-round parks:
// follower 1, optimiser 30, careful 60). The scripted minds decide where they walk; the counts read the rules.
// --held 05 plays 05's four held decisions their way (ALL_05, through `holding05`); the default, as published (HELD_05).
// A comma list sets some: --held rifleAtDoor,everyHitKillsTheMan.
import type { BreachAct, GameState } from '../src/contract/game.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { advanceGame } from '../src/core/game.ts'
import { cellCentreWorld } from '../src/core/ids.ts'
import { findPath } from '../src/core/geom/nav.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { levelNav } from '../src/level/geometry.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import type { Held05 } from '../src/contract/level.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { holding05 } from '../src/core/breach/held.ts'
import { seedOf } from '../src/core/ids.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { buildReferencePark } from './test-door/parks.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'

const args = process.argv.slice(2)
const json = args.includes('--json')
const playersArg = args.includes('--players') ? (args[args.indexOf('--players') + 1] ?? '') : 'skilled,firstTimer'
const profiles = playersArg.split(',') as BreachProfile[]
const heldArg = args.includes('--held') ? (args[args.indexOf('--held') + 1] ?? '') : 'published'
const held: Held05 =
  heldArg === '05' ? ALL_05 : heldArg === 'published' ? HELD_05 : { ...HELD_05, ...Object.fromEntries(heldArg.split(',').map((k) => [k, true])) }
const specs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--players' && args[i - 1] !== '--held')
const NIGHT_TICKS_MAX = 60 * 60 * TICK_HZ

function expand(spec: string): string[] {
  if (spec === 'ref') return ['compact', 'sprawling', 'exposed']
  if (spec === 'six') return ['fb:follower:6:1', 'fb:optimiser:6:30', 'fb:careful:6:60']
  return [spec]
}

function start(spec: string): BreachAct {
  const fb = /^fb:([a-zA-Z]+):(\d+):(\d+)$/.exec(spec)
  if (fb) {
    const [, player, rounds, seed] = fb as unknown as [string, PlayerName, string, string]
    let at: FbPark | null = null
    const game = playGame(Number(seed), player, (_p, _a, after) => {
      if (after.round >= Number(rounds) && at === null) at = after
    })
    const cut = nightOf(at ?? game.park, seedOf(Number(seed)))
    if (cut.act.act !== 'breach') throw new Error(`${spec} gave no night`)
    return holding05(cut.act, held)
  }
  return holding05(cutAt(buildReferencePark(spec as ReferenceParkName)).act, held)
}

interface Row {
  readonly park: string
  readonly profile: BreachProfile
  readonly ended: string
  readonly minutes: number
  readonly menLost: number
  readonly roundsLeft: number | null
  readonly dry: number
  readonly nightsLost: number
  readonly firstShot: number | null
  readonly kills: number
  readonly shots: number
  /** R131 (4): for each lost night, seconds from the door back to where you fell, sprinting while it lasts, then walking. */
  readonly walksBack: readonly number[]
}

/** Seconds to cover `metres` sprinting while the sprint lasts, then walking (R131 (4), round thirteen: "the pace a person keeps"). */
function paceSeconds(metres: number): number {
  const sprinted = Math.min(metres, PLAYER.sprint * PLAYER.sprintSeconds)
  return sprinted / PLAYER.sprint + (metres - sprinted) / PLAYER.walk
}

function play(park: string, act: BreachAct, profile: BreachProfile): Row {
  let state: GameState = act
  let mind: BotMind = FRESH_MIND
  let tick = 0
  let mapAt: number | null = null
  let firstShot: number | null = null
  let menLost = 0
  let nightsLost = 0
  let dry = 0
  let kills = 0
  let shots = 0
  let roundsLeft: number | null = null
  const walksBack: number[] = []
  while (state.act === 'breach' && tick < NIGHT_TICKS_MAX) {
    const b = state.breach
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    for (const e of next.events) {
      if (e.kind === 'shot') {
        shots++
        if (firstShot === null && mapAt !== null) firstShot = (tick - mapAt) / TICK_HZ
      }
      if (e.kind === 'actorDown') kills++
      if (e.kind === 'hit' && e.hit.takenBy !== 'player' && e.hit.died) menLost++
      if (e.kind === 'reloaded' && e.lost !== undefined) menLost++
      if (e.kind === 'reloaded' && e.nightLost === true) {
        nightsLost++
        // R131 (4): the way back from the door to where you fell, on the nav grid, at the pace a person keeps:
        // a sprint while it lasts (PLAYER.sprintSeconds), then a walk.
        const path = findPath(levelNav(state.level), cellCentreWorld(state.level.door, state.level.cellWorldMetres), b.player.at)
        const metres = path === null ? 0 : path.reduce((sum, p, i) => sum + (i === 0 ? 0 : distance(path[i - 1] as Vec2, p)), 0)
        walksBack.push(Math.round(paceSeconds(metres)))
      }
    }
    if (next.state.act !== 'breach' && roundsLeft === null) roundsLeft = b.rounds
    if (next.state.act === 'breach') {
      const nb = next.state.breach
      if (mapAt === null && nb.opening === null) mapAt = tick
      if (nb.armed && nb.rounds === 0 && !(b.armed && b.rounds === 0)) dry++
      if (nb.player.inside === state.level.strongpoint && b.player.inside !== state.level.strongpoint) roundsLeft = b.rounds
    }
    state = next.state
    tick++
  }
  const ended = state.act === 'ending' ? state.card.ending : 'none'
  return { park, profile, ended, minutes: tick / TICK_HZ / 60, menLost, roundsLeft, dry, nightsLost, firstShot, kills, shots, walksBack }
}

const pad = (s: string | number, n: number): string => String(s).padEnd(n)
if (!json) console.log(`${pad('park', 20)}${pad('player', 11)}${pad('ended', 8)}${pad('min', 6)}${pad('men', 4)}${pad('left', 5)}${pad('dry', 4)}${pad('lost', 5)}${pad('1st', 6)}${pad('kills', 6)}${pad('shots', 6)}back s`)
for (const spec of specs.flatMap(expand)) {
  const act = start(spec)
  for (const profile of profiles) {
    const r = play(spec, act, profile)
    if (json) console.log(`JSON ${JSON.stringify(r)}`)
    else console.log(`${pad(r.park, 20)}${pad(r.profile, 11)}${pad(r.ended, 8)}${pad(r.minutes.toFixed(1), 6)}${pad(r.menLost, 4)}${pad(r.roundsLeft ?? '-', 5)}${pad(r.dry, 4)}${pad(r.nightsLost, 5)}${pad(r.firstShot === null ? '-' : r.firstShot.toFixed(0), 6)}${pad(r.kills, 6)}${pad(r.shots, 6)}${r.walksBack.join(',')}`)
  }
}
