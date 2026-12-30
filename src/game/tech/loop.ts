import { TICK_SECONDS } from '../../core/data/scale.ts'
import { evenly } from '../../gfx/even/evenly.ts'

/** The simulation steps at TICK_HZ. */
export const STEP_SECONDS = TICK_SECONDS
/** A frame never simulates more than this, so a stalled tab does not wake to a burst of catch-up steps. */
const MAX_FRAME_SECONDS = 0.25

export interface LoopHandlers {
  /** Advances the simulation by `dt`, which is always STEP_SECONDS. */
  step(dt: number): void
  /**
   * Draws. `alpha` in [0, 1) is how far the clock has run past the last step toward the next, for
   * interpolating between the last two states. `frameSeconds` is the time since the previous draw.
   */
  render(alpha: number, frameSeconds: number): void
}

export interface Loop {
  /** Runs the clock forward by `seconds`: every whole step that is due, then one draw; with `draw` false none, and the next draw has that time too. */
  advance(seconds: number, draw?: boolean): void
}

/**
 * A fixed-step loop. Unless `headless`, the browser's frame callback drives it with real time.
 * A headless loop never reads a clock and moves only when `advance` is called. Once `over`, no frame calls it again.
 */
export function createLoop(handlers: LoopHandlers, { headless, over = () => false }: { headless: boolean; over?: () => boolean }): Loop {
  let due = 0, undrawn = 0
  const advance = (seconds: number, draw = true): void => {
    if (!(seconds >= 0 && seconds < Infinity)) throw new RangeError(`seconds must be finite and not negative, got ${seconds}`)
    due += seconds
    // The tolerance keeps step(0.1) at three steps although 0.1 / (1 / 30) rounds either way.
    const steps = Math.floor(due / STEP_SECONDS + 1e-9)
    due = Math.max(0, due - steps * STEP_SECONDS)
    for (let k = 0; k < steps; k++) handlers.step(STEP_SECONDS)
    undrawn += seconds
    if (!draw) return
    handlers.render(Math.min(due / STEP_SECONDS, 1), undrawn)
    undrawn = 0
  }
  if (!headless) {
    let last: number | undefined
    const frame = (now: number): void => {
      if (over()) return
      if (evenly.due(now)) {
        advance(last === undefined ? 0 : Math.min((now - last) / 1000, MAX_FRAME_SECONDS))
        last = now
        evenly.done()
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  return { advance }
}
