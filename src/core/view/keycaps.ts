/**
 * Round fifteen (05 section 6): "Every key prompt becomes a keycap on what it works." Where the help line once said a
 * key in words (help.ts), the night now draws the key: E on the lever of the relay in reach (held), E on the
 * headline's gate in the contain, F in the frame while a flare is to be thrown into its pen, M in the frame while the
 * map has never been raised (BREACH_HUD.mapHintSeconds on, for mapHintShowSeconds), and the opening's own
 * (opening.ts openingKeycaps). The WASD line goes with no keycap: the tunnel's Shift and W teach the walk.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Keycap } from '../../contract/view.ts'
import { relayInReach } from '../breach/power.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { PLAYER } from '../data/breach.ts'
import { BREACH_HUD, KEYCAP_AT, KEYCAP_NEAR } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellX, cellY } from '../ids.ts'
import { openingKeycaps } from './opening.ts'

/**
 * `flareUp`: the flare is up in the left hand (the view's: carried, the hands at the ready with something near, nothing
 * held). Look round twenty-one (stranger P: "a red tube with a drawn face appears in the left hand after the first rack,
 * rises by itself near animals, and nothing says F throws it"): while it is, F's cap stands by the hand.
 */
export function keycapsOf(act: BreachAct, flareUp = false): Keycap[] {
  const caps = keysOf(act)
  return flareUp && act.breach.phase === 'crossing' ? [...caps, { keys: ['F'], at: null, byHand: true }] : caps
}

function keysOf(act: BreachAct): Keycap[] {
  const { breach: b, level } = act
  const m = level.cellWorldMetres
  switch (b.phase) {
    case 'bunker':
      return openingKeycaps(act)
    case 'crossing': {
      const target = b.holding?.target
      const held = target && 'relay' in target ? level.relays.find((r) => r.id === target.relay) : undefined
      const relay = held ?? relayInReach(level, b)
      // Round sixteen: the lever's E is the kit's keycap on its face (firstPersonView.ts leverKey).
      if (relay) return [{ keys: ['E'], at: { x: relay.box.x, y: KEYCAP_AT.lever, z: relay.box.z }, hold: true, onObject: true }]
      // Look round twenty (KEYCAP_NEAR): two steps short of a lever not yet pulled, the empty cap on it.
      const near = level.relays
        .filter((r) => b.relaysOn[r.id] !== true && relayBoxGap(r, b.player.at) <= PLAYER.relayReachMetres + KEYCAP_NEAR.metres)
        .sort((x, y) => relayBoxGap(x, b.player.at) - relayBoxGap(y, b.player.at))[0]
      if (near) return [{ keys: ['E'], at: { x: near.box.x, y: KEYCAP_AT.lever, z: near.box.z }, hold: true, near: true }]
      const since = b.tick / TICK_HZ - BREACH_HUD.mapHintSeconds
      if (b.map !== null && b.map.heldOnce !== true && since >= 0 && since < BREACH_HUD.mapHintShowSeconds) return [{ keys: ['M'], at: null, hold: true }]
      return []
    }
    case 'contain': {
      const gate = level.ending.headlineGate
      const c = { x: (cellX(gate) + 0.5) * m, z: (cellY(gate) + 0.5) * m }
      const gap = Math.hypot(c.x - b.player.at.x, c.z - b.player.at.z)
      if (gap <= PLAYER.useRangeMetres) return [{ keys: ['E'], at: { x: c.x, y: KEYCAP_AT.gate, z: c.z }, hold: true }]
      if (gap <= PLAYER.useRangeMetres + KEYCAP_NEAR.metres && !b.holding) return [{ keys: ['E'], at: { x: c.x, y: KEYCAP_AT.gate, z: c.z }, hold: true, near: true }]
      return b.holding ? [] : [{ keys: ['F'], at: null }]
    }
    case 'atStrongpoint':
    case 'ended':
      return []
  }
}

/** The keycaps as a reader says them ("Hold E", "Press E", "Hold Shift W"), for tests and the word count; '' for none. */
export function keycapLine(act: BreachAct): string {
  return keycapsOf(act).filter((k) => k.near !== true).map((k) => `${k.hold ? 'Hold' : 'Press'} ${k.keys.join(' ')}`).join(' ')
}
