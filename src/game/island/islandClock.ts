/**
 * The island's page clock (07: "the month runs on the wall clock with its bar"): a frame's seconds run on in stretches
 * that stop at each month's end, so whatever the end puts up (a letter met, a crash's flash, the guests' change) counts
 * down only from the end, not from the frame's start.
 */

/**
 * Runs the clock on by `seconds` from `inMonth` seconds into a month of `monthSeconds`: each stretch up to a month's end
 * is handed to `passed`, then `monthEnd` plays the end (false: the day is over, the month stands at its end, and the rest
 * of the seconds pass with no month). Returns the seconds into the month after.
 */
export function runClock(inMonth: number, seconds: number, monthSeconds: number, passed: (s: number) => void, monthEnd: () => boolean): number {
  let left = seconds
  let at = inMonth
  while (left > 0) {
    const step = Math.min(left, monthSeconds - at)
    at += step
    left -= step
    passed(step)
    if (at >= monthSeconds - 1e-9) {
      // The day over, the month's bar stands full and the page's own time (its lines, its costs fading) runs on
      // (stranger at the move, 113: the bar looped on "Month 21" at the cut).
      if (!monthEnd()) {
        passed(left)
        return monthSeconds
      }
      at = 0
    }
  }
  return at
}
