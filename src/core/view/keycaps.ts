/**
 * Round fifteen (05 section 6): "Every key prompt becomes a keycap on what it works." Where the help line once said a
 * key in words (help.ts), the night now draws the key: E on the lever of the relay in reach (held), E on the
 * headline's gate in the contain, M in the frame while the map has never been raised (BREACH_HUD.mapHintSeconds on, for mapHintShowSeconds), and the opening's own
 * (opening.ts openingKeycaps). The WASD line goes with no keycap: the tunnel's Shift and W teach the walk.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Keycap } from '../../contract/view.ts'
import { rackAt, rackInReach, rackPoint, relayInReach } from '../breach/power.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { AMMO, PLAYER } from '../data/breach.ts'
import { BREACH_HUD, KEYCAP_AT } from '../data/look.ts'
import { RADIO } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellX, cellY } from '../ids.ts'
import { openingKeycaps } from './opening.ts'
import { roomKeycaps } from './roomView.ts'

export function keycapsOf(act: BreachAct): Keycap[] {
  const { breach: b, level } = act
  const m = level.cellWorldMetres
  switch (b.phase) {
    case 'bunker':
      return openingKeycaps(act)
    case 'crossing': {
      // lane/room: E at the hatch's wheel and at the room's lever (roomView.ts roomKeycaps); none without &room=1.
      const room = roomKeycaps(level, b)
      if (room !== null) return room
      const target = b.holding?.target
      const held = target && 'relay' in target ? level.relays.find((r) => r.id === target.relay) : undefined
      const relay = held ?? relayInReach(level, b)
      // Round sixteen: the lever's E is the kit's keycap on its face (firstPersonView.ts leverKey).
      if (relay) return [{ keys: ['E'], at: { x: relay.box.x, y: KEYCAP_AT.lever, z: relay.box.z }, hold: true, onObject: true }]
      // Look round twenty-eight (gameplay's round twenty, Prompt.rack): at a rack with rounds the rifle has room for, E at
      // its locker with the rounds it gives; with the rifle full E is refused there, and no key shows.
      const rack = rackInReach(level, b)
      const takes = rack === null ? 0 : Math.min(rackAt(level, b, rack), AMMO.doorRifle.holds - b.rounds)
      if (rack !== null && takes > 0) {
        const p = rackPoint(level, rack)
        return [{ keys: ['E'], at: { x: p.x, y: KEYCAP_AT.rack, z: p.z }, count: takes }]
      }
      // R191 (2): under the map's night the airstrip's radio in reach is a thing in reach: E on it, pressed, while it
      // would take a press (not while its answer plays).
      const radio = level.way?.airfield.radio
      const night = b.mapNight
      if (radio !== undefined && night !== undefined && b.player.underground === null && Math.hypot(radio.x - b.player.at.x, radio.z - b.player.at.z) <= PLAYER.useRangeMetres
        && (night.radioAt === undefined || b.tick - night.radioAt >= Math.round(RADIO.answerSeconds * TICK_HZ))) {
        return [{ keys: ['E'], at: { x: radio.x, y: RADIO.keyAtMetres, z: radio.z } }]
      }
      const since = b.tick / TICK_HZ - BREACH_HUD.mapHintSeconds
      if (b.map !== null && b.map.heldOnce !== true && since >= 0 && since < BREACH_HUD.mapHintShowSeconds) return [{ keys: ['M'], at: null, hold: true }]
      return []
    }
    case 'contain': {
      const gate = level.ending.headlineGate
      const c = { x: (cellX(gate) + 0.5) * m, z: (cellY(gate) + 0.5) * m }
      const gap = Math.hypot(c.x - b.player.at.x, c.z - b.player.at.z)
      if (gap <= PLAYER.useRangeMetres) return [{ keys: ['E'], at: { x: c.x, y: KEYCAP_AT.gate, z: c.z }, hold: true }]
      return []
    }
    case 'atStrongpoint':
    case 'ended':
      return []
  }
}

/** The keycaps as a reader says them ("Hold E", "Press E", "Hold Shift W"), for tests and the word count; '' for none. */
export function keycapLine(act: BreachAct): string {
  return keycapsOf(act).map((k) => `${k.hold ? 'Hold' : 'Press'} ${k.keys.join(' ')}`).join(' ')
}
