/**
 * Round fifteen (05 section 6): "Every key prompt becomes a keycap on what it works." Where the help line once said a
 * key in words (help.ts), the night now draws the key: E at the lever of the relay in reach (held), E on the
 * headline's gate in the contain, and the opening's own (opening.ts openingKeycaps). The WASD line goes with no keycap: the
 * tunnel's Shift and W teach the walk.
 *
 * Look round thirty, step 1 (a cold player's three nights, docs/play/nights-a: "no verb is ever shown on screen"; the
 * owner, "tutorials should only be as intrusive as necessary"): each thing done with a key shows its key at the thing the
 * first time it is possible, and never again once the player has done it (`taught`). A held key says it is held and how far
 * it has gone (Keycap.hold, drawn with its word and its fill), only from where the hold works. The map's key is the folded
 * map's, in the corner (FirstPersonView.foldedMap), not a keycap. Every verb of the night and where it is taught:
 * docs/design/words.md, "The night's verbs".
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { Keycap } from '../../contract/view.ts'
import { rackAt, rackInReach, rackPoint, relayInReach } from '../breach/power.ts'
import { AMMO, PLAYER } from '../data/breach.ts'
import { KEYCAP_AT } from '../data/look.ts'
import { distance } from '../geom/vec2.ts'
import { cellX, cellY } from '../ids.ts'
import { mapRaisedFor, openingKeycaps } from './opening.ts'
import * as exact from '../geom/exactMath.ts'
import { roomKeycaps } from './roomView.ts'
import { wayViewOf } from './wayView.ts'

/** The things done with a key after the opening, each taught once at the thing (`keycapsOf`). */
export type Verb = 'pull' | 'rack' | 'radio'

/**
 * Whether the player has done `verb` on this night, from what the rules keep through a lost night and a save: a job pulled
 * stays pulled (relaysOn); a rack taken from is in racksTaken or racksLeft (both begin again at the door after a lost night,
 * so a rack's key can show once more then); the radio answered once (MapNight.radioAt).
 */
export function taught(b: Pick<BreachState, 'relaysOn' | 'racksTaken' | 'racksLeft' | 'mapNight'>, verb: Verb): boolean {
  switch (verb) {
    case 'pull':
      return b.relaysOn.some(Boolean)
    case 'rack':
      return b.racksTaken.length > 0 || b.racksLeft.length > 0
    case 'radio':
      return b.mapNight?.radioAt !== undefined
  }
}

export function keycapsOf(act: BreachAct): Keycap[] {
  const { breach: b, level } = act
  const m = level.cellWorldMetres
  // R222: out through the town's gate no key does anything.
  if (b.leaving !== undefined) return []
  switch (b.phase) {
    case 'bunker':
      return openingKeycaps(act)
    case 'crossing': {
      // E at a keepers' gate, a hatch's wheel and the room's all-clear (roomView.ts roomKeycaps); none but on the one night.
      const room = roomKeycaps(level, b)
      if (room !== null) return room
      const target = b.holding?.target
      const held = target && 'relay' in target ? level.relays.find((r) => r.id === target.relay) : undefined
      const relay = held ?? relayInReach(level, b)
      // Look round thirty (stranger A, n3-029: "Holding E from 1.5 m did nothing"; local-8: "the E only showed from one
      // side"): the lever's E stands over the lever in the frame, seen from every side, where the kit's key on its face was
      // edge-on from the side. Shown until the first job is pulled; after that the hold's bar alone says how far it has gone.
      if (relay) return taught(b, 'pull') ? [] : [{ keys: ['E'], at: { x: relay.box.x, y: KEYCAP_AT.lever, z: relay.box.z }, hold: true }]
      // Look round twenty-eight (gameplay's round twenty, Prompt.rack): at a rack with rounds the rifle has room for, E at
      // its locker with the rounds it gives; with the rifle full E is refused there, and no key shows.
      const rack = rackInReach(level, b)
      const takes = rack === null ? 0 : Math.min(rackAt(level, b, rack), AMMO.doorRifle.holds - b.rounds)
      if (rack !== null && takes > 0 && !taught(b, 'rack')) {
        const p = rackPoint(level, rack)
        return [{ keys: ['E'], at: { x: p.x, y: KEYCAP_AT.rack, z: p.z }, count: takes }]
      }
      // Look round thirty: the map's night's radio at the airstrip (R178), pressed once; E at it until it has answered.
      const radio = level.way?.airfield.radio
      if (radio !== undefined && b.player.underground === null && distance(b.player.at, radio) <= PLAYER.useRangeMetres && !taught(b, 'radio')) {
        return [{ keys: ['E'], at: { x: radio.x, y: KEYCAP_AT.radio, z: radio.z } }]
      }
      return []
    }
    case 'contain': {
      const gate = level.ending.headlineGate
      const c = { x: (cellX(gate) + 0.5) * m, z: (cellY(gate) + 0.5) * m }
      const gap = exact.hypot2(c.x - b.player.at.x, c.z - b.player.at.z)
      if (gap <= PLAYER.useRangeMetres) return [{ keys: ['E'], at: { x: c.x, y: KEYCAP_AT.gate, z: c.z }, hold: true }]
      return []
    }
    case 'atStrongpoint':
    case 'ended':
      return []
  }
}

/**
 * FirstPersonView.foldedMap: the folded map with its key in the corner. Under the map's night while the paper has news (the
 * way lane's prompt, 08 section 2.1). Look round thirty, on today's night: from the opening's end until the map is first
 * raised, where M once stood in the middle from two minutes in for ten seconds (stranger local-8: "Tab opened a paper map,
 * which I found by guessing"; stranger A raised it only by chance).
 */
export function foldedMapOf(act: BreachAct): boolean {
  const { breach: b } = act
  // Never while the paper is up, on either night: raised (raisedSeconds), or still held up from the opening's pickup
  // (mapRaisedFor). Look round thirty's frames (pistol-before/compact-aim.png): under the map's night the fold sat in the
  // corner over the raised paper while way's prompt held.
  if (b.map === null || b.map.raisedSeconds > 0 || mapRaisedFor(b) !== null) return false
  if (act.level.way !== undefined) return wayViewOf(act)?.prompt === true
  return b.phase === 'crossing' && b.opening === null && b.map.heldOnce !== true
}

/** The keycaps as a reader says them ("Hold E", "Press E", "Hold Shift W"), for tests and the word count; '' for none. */
export function keycapLine(act: BreachAct): string {
  return keycapsOf(act).map((k) => `${k.hold ? 'Hold' : 'Press'} ${k.keys.join(' ')}`).join(' ')
}
