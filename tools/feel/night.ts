// The feel lane's nights (round one): a reference park's night just after the map is taken, so a tool can open the
// page on it (`?state=`) and judge the player's own body and gun with nothing else in the way.
import type { Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { referencePark, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'

/** A minute of ticks: the map beat never takes longer. */
const MAP_TICKS_MAX = 60 * 30

/** The night on a reference park at the moment the map is taken: the opening over, the park's animals where they are. */
export function afterTheMap(name: ReferenceParkName): BreachAct {
  const { park, seed } = referencePark(name)
  let act = atTheDoor(nightOf(park, seed as Seed).act)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > MAP_TICKS_MAX) throw new Error('the map was never taken')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the map beat left the breach')
    act = next.state
  }
  return act
}

/**
 * The same night armed with `rounds` and, when `alone`, emptied of animals and the headline sent away, so nothing
 * interrupts a measure of the gun. `target` stands one animal `metres` straight ahead of the player.
 */
export function armedNight(name: ReferenceParkName, rounds: number, opts: { alone?: boolean; target?: { kind: Actor['kind']; metres: number } } = {}): BreachAct {
  const act = afterTheMap(name)
  const b = act.breach
  const template = b.actors.find((a) => a.kind === (opts.target?.kind ?? 'velociraptor')) ?? b.actors[0]
  const actors: Actor[] = opts.alone ? [] : [...b.actors]
  const attention = opts.alone ? [] : [...b.attention]
  if (opts.target && template) {
    const { at, yaw } = b.player
    const ahead = { x: at.x - Math.sin(yaw) * opts.target.metres, z: at.z - Math.cos(yaw) * opts.target.metres }
    actors.push({ ...template, id: actors.length as Actor['id'], at: ahead, mode: 'feeding', timer: 1e6 } as Actor)
    attention.push({ state: 'ignoring' } as (typeof attention)[number])
  }
  // Round two: the map put down (it is up in the hands the moment it is taken), so nothing stands before the gun.
  const map = b.map === null ? null : { ...b.map, raisedSeconds: 0, heldOnce: true as const }
  return { ...act, breach: { ...b, armed: true, rounds, actors, attention, map } }
}
