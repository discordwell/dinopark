/**
 * Unit `shell`. The look speed: a slider on the first-person sign (the one Esc brings up), kept in
 * localStorage apart from the run, so a new run and every later visit keep it. A headless page
 * neither reads nor writes it.
 */
import { LOOK_SPEED, type Input } from '../tech/input.ts'

const KEY = 'dinopark.lookSpeed'

function stored(): number | null {
  try {
    const speed = Number(window.localStorage.getItem(KEY))
    return speed >= LOOK_SPEED.min && speed <= LOOK_SPEED.max ? speed : null
  } catch {
    return null
  }
}

/** The slider, set to the stored speed (when `keep`), which it applies to `input` and stores on every move. */
export function lookSpeedControl(input: Input, keep: boolean): HTMLElement {
  const label = document.createElement('label')
  label.className = 'speed'
  const range = document.createElement('input')
  range.type = 'range'
  range.min = String(LOOK_SPEED.min)
  range.max = String(LOOK_SPEED.max)
  range.step = String(LOOK_SPEED.step)
  const shown = document.createElement('span')
  const apply = (speed: number): void => {
    input.setLookSpeed(speed)
    shown.textContent = `${speed.toFixed(2)}x`
  }
  const start = (keep && stored()) || LOOK_SPEED.standard
  range.value = String(start)
  apply(start)
  range.addEventListener('input', () => {
    const speed = Number(range.value)
    apply(speed)
    if (!keep) return
    try {
      window.localStorage.setItem(KEY, String(speed))
    } catch {
      // Unstored, it still holds for this page.
    }
  })
  label.append('Look speed', range, shown)
  return label
}
