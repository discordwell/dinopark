/**
 * The one night, 2026-12-22 (R266): the keys, on the pause sign of the night that draws nothing over the picture, and only there: whoever
 * does not find one by trying it stops the night and reads. Two columns, what the hand does in the fewest words, each with the key the player
 * has for it (R338).
 */
import { keyFor, type KeyId } from '../front/keys.ts'
import { hasLamp } from '../front/settings.ts'

const KEYS: readonly (readonly [readonly [KeyId, ...KeyId[]], string])[] = [
  [['night.forward', 'night.left', 'night.back', 'night.right'], 'Walk'],
  [['night.run'], 'Run'],
  [['night.low'], 'Crouch'],
  [['night.use'], 'Use (hold)'],
  // R404 (playtest far-8: a bandage carried for three hours, and its key "found by guessing"): it is the same key, held.
  [['night.use'], 'Bandage yourself (hold, when safe)'],
  [['night.map'], 'Map'],
  [['night.fire'], 'Fire'],
  [['night.aim'], 'Aim'],
  [['night.open'], 'Reload'],
  [['night.other'], 'Switch gun'],
  [['night.lamp'], 'Flashlight'],
]

export function pauseKeys(): HTMLElement {
  const list = document.createElement('dl')
  list.className = 'keys'
  for (const [ids, does] of KEYS) {
    // R381: whoever has found none does not learn here that there is one.
    if (ids[0] === 'night.lamp' && !hasLamp()) continue
    const [dt, dd] = [document.createElement('dt'), document.createElement('dd')]
    dt.textContent = ids.map(keyFor).join(' ')
    dd.textContent = does
    list.append(dt, dd)
  }
  return list
}
