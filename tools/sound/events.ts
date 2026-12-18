// What stands out of a bed over time, without ears: from a render's meter (render.ts with --step 0.2),
// each moment the loudness rises `rise` LU over the median of the ten seconds before it is an event.
//
//   node tools/sound/events.ts <name.meter.json> [rise 4]
//
// Prints how many events, and the gaps between them: how long a listener waits for something new.
import { readFileSync } from 'node:fs'
import type { Meter } from './meter.ts'

export function eventsOf(m: Pick<Meter, 'momentary' | 'stepSeconds'>, rise = 4): number[] {
  const window = Math.round(10 / m.stepSeconds)
  const at: number[] = []
  let last = -Infinity
  m.momentary.forEach((x, i) => {
    if (i < window) return
    const before = m.momentary.slice(i - window, i).toSorted((a, b) => a - b)
    const median = before[Math.floor(before.length / 2)]!
    const t = i * m.stepSeconds
    if (x > median + rise && t - last > 1) at.push(t)
    if (x > median + rise) last = t
  })
  return at
}

if (import.meta.main) {
  const [file, rise = '4'] = process.argv.slice(2)
  if (!file) throw new Error('usage: node tools/sound/events.ts <name.meter.json> [rise]')
  const m = JSON.parse(readFileSync(file, 'utf8')) as Meter
  const at = eventsOf(m, Number(rise))
  const gaps = at.slice(1).map((t, i) => t - at[i]!)
  const sorted = gaps.toSorted((a, b) => a - b)
  const f = (x: number | undefined) => (x ?? NaN).toFixed(1)
  console.log(`${file}: ${at.length} events in ${(m.momentary.length * m.stepSeconds).toFixed(0)} s; gap median ${f(sorted[Math.floor(sorted.length / 2)])} s, mean ${f(gaps.reduce((a, b) => a + b, 0) / gaps.length)} s, longest ${f(sorted[sorted.length - 1])} s`)
}
