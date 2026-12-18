/** Unit `breach-core`. The breach's first tick (r61 to r67). */
import type { BreachSnapshot, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PublicPark, RiskRecord } from '../../contract/park.ts'
import { tickOf } from '../ids.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING } from './animals/step.ts'
import { openingPlayer, startOpening } from './opening.ts'
import { QUIET } from './party.ts'

/**
 * R51: at the cut, in the command center's dome (the opening's plan), facing the console, with
 * level.start's rounds and flares and nobody with you (R52); members waiting at their stations,
 * every relay off, actors from `spawnActors(level)` and the headline from `startHeadline(level)`
 * (unit `breach-animals`). The door save is made when you pick the map up and the opening ends.
 * The generator has already resolved the cull and the scatter (r62 to r65) into the level; the park
 * and the risk record are read by the ending card, not here.
 */
export function startBreach(_park: PublicPark, _risk: RiskRecord, level: BreachLevel): BreachState {
  const snapshot: BreachSnapshot = {
    tick: tickOf(0),
    player: openingPlayer(level),
    // r67, R53: unarmed
    armed: false,
    rounds: level.start.rounds,
    flares: level.start.flares,
    // R52: you leave alone; R116: the detail is with you once the tunnel door shuts (acts/breach.ts startSneak)
    withYou: [],
    // r64
    waiting: level.stations.map((s) => ({ station: s.cell, members: s.waiting })),
    dead: [],
    relaysOn: level.relays.map(() => false),
    relayProgress: level.relays.map(() => 0),
    flaredStations: [],
    racksTaken: [],
    racksLeft: [],
    headline: startHeadline(level),
    actors: spawnActors(level),
    // R43: under the truce everything starts ignoring you.
    attention: spawnActors(level).map(() => IGNORING),
    activeFlares: [],
  }
  return { ...snapshot, save: { at: 'door', snapshot }, hits: [], reloads: 0, phase: 'bunker', holding: null, ending: null, nextId: 0, noises: [], opening: startOpening(level), party: [], trail: [], companion: QUIET, useHeld: false, map: null }
}
