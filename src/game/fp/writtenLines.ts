/**
 * lane/no-screen, 2026-12-22 (R239): a setting in the pause box, off by default and kept in this browser: the words of what is spoken in the
 * night with no screen, written at the foot of the picture while they are said (bareHud.ts). For a player who cannot hear them.
 */
const KEY = 'dinopark.writtenLines'
let on = false

function stored(): boolean {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const writtenLinesOn = (): boolean => on

/** The box on the pause sign, set to what this browser chose (when `keep`), off otherwise. */
export function writtenLinesControl(keep: boolean): HTMLElement {
  const label = document.createElement('label')
  label.className = 'sounds'
  const box = document.createElement('input')
  box.type = 'checkbox'
  on = keep && stored()
  box.checked = on
  box.addEventListener('change', () => {
    on = box.checked
    if (!keep) return
    try {
      window.localStorage.setItem(KEY, on ? '1' : '0')
    } catch {
      // Unstored, it still holds for this page.
    }
  })
  label.append(box, 'Written lines')
  return label
}
