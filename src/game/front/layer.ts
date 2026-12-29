/**
 * A page of the front, over whatever is there: the title, the list of games, the settings. Marked as one, for while the title stands everything else over the ground is hidden
 * (title.ts): the settings were made without the mark, and opened from the title nobody saw them (2026-12-28).
 */
export function frontLayer(over: number): HTMLElement {
  const layer = Object.assign(document.createElement('div'), { className: 'overlay front' })
  layer.style.zIndex = String(over)
  return layer
}
