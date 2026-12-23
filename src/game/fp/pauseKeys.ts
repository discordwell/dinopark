/**
 * The one night, 2026-12-22 (R266): the keys, on the pause sign of the night that draws nothing over the picture, and only there: whoever
 * does not find one by trying it stops the night and reads. Two columns, what the hand does in the fewest words.
 */
const KEYS: readonly (readonly [string, string])[] = [
  ['W A S D', 'walk'],
  ['Shift', 'run'],
  ['C', 'get down; again, up'],
  ['E', 'use what your hand goes to'],
  ['M', 'the map'],
  ['Left button', 'fire'],
  ['Right button', 'raise the gun'],
  ['R', 'open the gun; hold to load it'],
  ['Q', 'the other gun'],
]

export function pauseKeys(): HTMLElement {
  const list = document.createElement('dl')
  list.className = 'keys'
  for (const [key, does] of KEYS) {
    const [dt, dd] = [document.createElement('dt'), document.createElement('dd')]
    dt.textContent = key
    dd.textContent = does
    list.append(dt, dd)
  }
  return list
}
