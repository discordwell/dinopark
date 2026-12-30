/**
 * A page of the front, over whatever is there: the title, the list of games, the settings. Marked as one, for while the title stands everything else over the ground is hidden
 * (title.ts): the settings were made without the mark, and opened from the title nobody saw them (2026-12-28).
 */
export function frontLayer(over: number): HTMLElement {
  const layer = Object.assign(document.createElement('div'), { className: 'overlay front' })
  layer.style.zIndex = String(over)
  return layer
}
/**
 * A press beside a page that lies over the game shuts it, and on a key of the bar it does what that key does as well: with the handbook open a press on the envelope had only shut the handbook, and the letters
 * wanted a second one (2026-12-29).
 */
export function shutsBeside(e: MouseEvent, shut: () => void): void {
  shut()
  document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.b-bar button')?.click()
}
