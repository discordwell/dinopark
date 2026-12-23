/** Unit `breach-core`. The breach's first tick (r61 to r67). */
import type { BreachSnapshot, BreachState, Hit, PlayerState } from '../../contract/breach.ts'
import type { Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PublicPark, RiskRecord } from '../../contract/park.ts'
import { seedOf, tickOf } from '../ids.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING } from './animals/step.ts'
import { openingPlayer, startOpening } from './opening.ts'
import { QUIET, detailAtDoor } from './party.ts'
import { readyNight } from './ready.ts'

/**
 * R51: at the cut, in the command center's dome (the opening's plan), facing the console, with
 * level.start's rounds and nobody with you (R52); members waiting at their stations,
 * every relay off, actors from `spawnActors(level)` and the headline from `startHeadline(level)`
 * (unit `breach-animals`). The door save is made when you pick the map up and the opening ends.
 * The generator has already resolved the cull and the scatter (r62 to r65) into the level; the park
 * and the risk record are read by the ending card, not here.
 */
export function startBreach(park: PublicPark, risk: RiskRecord, level: BreachLevel): BreachState {
  const snapshot = startSnapshot(level)
  const breach: BreachState = { ...snapshot, save: { at: 'door', snapshot }, hits: [], reloads: 0, phase: 'bunker', holding: null, ending: null, nextId: 0, noises: [], opening: startOpening(level), party: [], trail: [], companion: QUIET, useHeld: false, map: null }
  // Round twenty-two (the hitch): what the rules build once a level, built here, at the cut, not in a tick.
  readyNight({ version: 1, act: 'breach', seed: seedOf(level.seed), park, risk, level, breach })
  return breach
}

/**
 * R51, R129 (2): the night as it is when the map is taken at the door: the park as at the cut (it waits
 * through the opening), you where you took the map, and the detail as `detailAtDoor` has it. Where the door's save stands and where a lost night begins again.
 */
export function doorSnapshot(level: BreachLevel, player: PlayerState, tick: Tick, hits: readonly Hit[] = []): BreachSnapshot {
  const whole = startSnapshot(level)
  // R334: whom the opening cost is lost before the night at the door begins, and stays so.
  const dead = hits.flatMap((h) => (h.tick < tick && h.died && h.takenBy !== 'player' ? [h.takenBy] : []))
  const start = dead.length === 0 ? whole : { ...whole, dead, waiting: whole.waiting.map((w) => ({ ...w, members: w.members.filter((m) => !dead.includes(m)) })) }
  // 05 rule 1: armed from the door.
  return { ...start, tick, player, armed: true, ...detailAtDoor(level, start.waiting) }
}

function startSnapshot(level: BreachLevel): BreachSnapshot {
  return {
    tick: tickOf(0),
    player: openingPlayer(level),
    // 05 rule 1: unarmed in the opening; the rifle lies by the map (acts/breach.ts startSneak)
    armed: false,
    rounds: level.start.rounds,
    // R52: you leave alone; R116: the detail is with you once the tunnel door shuts (acts/breach.ts startSneak)
    withYou: [],
    // r64
    waiting: level.stations.map((s) => ({ station: s.cell, members: s.waiting })),
    dead: [],
    relaysOn: level.relays.map(() => false),
    relayProgress: level.relays.map(() => 0),
    racksTaken: [],
    racksLeft: [],
    headline: startHeadline(level),
    actors: spawnActors(level),
    // R43: under the truce everything starts ignoring you.
    attention: spawnActors(level).map(() => IGNORING),
  }
}
