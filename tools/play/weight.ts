/**
 * What a death costs (R450, R451): scripted zoos as they stand, with nothing done to them for so many months after a break in which one guest, or
 * three, died by each fault, while the animal lives and is a Maneater, or was shot dead; guests and money of each month against the same
 * zoo with no break. The month in which the money lost is all back is the last column.
 *
 *   node tools/play/weight.ts [zoos=6] [months=12] [first=201]
 */
import { WEIGHT, type Fault } from '../../src/core/data/breaks.ts'
import { WILD } from '../../src/core/data/control.ts'
import { afterEscape, type EscapeResult } from '../../src/core/control/result.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { setPark } from '../../src/core/running/rounds.ts'
import { tickRun } from '../../src/core/running/step.ts'
import { talkAfter } from '../../src/core/running/weight.ts'

const [, , zoos = '6', months = '12', from = '201'] = process.argv
interface After { readonly fault: Fault; readonly dead: number; readonly lives: boolean }
/** Guests and $M of each month. */
function year(seed: number, after: After | null): { guests: number[]; m: number[] } {
  const { run } = playRunning(seed, 'optimiser', { days: 9, answers: 'closed' }), hunter = run.park.pens.find((p) => ['hunter', 'tyrant'].includes(WILD[p.species].nature)) ?? run.park.pens[0]!
  if (after) {
    const r: EscapeResult = { pen: hunter.id, billM: 0, rounds: after.lives ? 'stun' : 'lethal', team: -1, killed: after.dead, deaths: Array.from({ length: after.dead }, () => ({ pen: hunter.id, fault: after.fault })), kind: 'hunter', rain: false, seconds: 60, menHurt: 0, animals: [{ pen: hunter.id, name: hunter.name, fate: after.lives ? 'home' : 'dead', hurt: false, killed: after.dead }] }
    setPark(run, { ...afterEscape(run.park, r), broken: [] })
    run.talk = talkAfter(null, run.tick, r)
  }
  const was = run.past.length
  for (let i = 0; i < Number(months) * DAY_TICKS && !run.cut; i++) tickRun(run)
  const past = run.past.slice(was)
  return { guests: past.map((d) => d.guests), m: past.map((d) => d.takenM) }
}
const seeds = Array.from({ length: Number(zoos) }, (_, i) => Number(from) + i), base = seeds.map((s) => year(s, null))
const cases: After[] = (['little', 'moderate', 'hard'] as const).flatMap((fault) => [1, 3].flatMap((dead) => [true, false].map((lives) => ({ fault, dead, lives }))))
console.log(`fault     dead  animal    guests by month, % of the same zoo's with no break${' '.repeat(Math.max(1, Number(months) * 5 - 55))}money, % by month 1 2 4 8, and the month it is all back`)
for (const c of cases) {
  const all = seeds.map((s) => year(s, c)), n = Math.min(...all.map((a) => a.guests.length), ...base.map((b) => b.guests.length))
  const share = (k: 'guests' | 'm', i: number): number => (100 * all.reduce((t, a) => t + a[k][i]!, 0)) / base.reduce((t, b) => t + b[k][i]!, 0)
  let sum = 0, back: number | null = null, worst = 0
  for (let i = 0; i < n; i++) { sum += all.reduce((t, a) => t + a.m[i]!, 0) - base.reduce((t, b) => t + b.m[i]!, 0); worst = Math.min(worst, sum); if (sum < 0) back = null; else back ??= i + 1 }
  console.log(`${c.fault.padEnd(9)} ${String(c.dead).padStart(4)}  ${c.lives ? 'lives   ' : 'shot    '}  ${Array.from({ length: n }, (_, i) => String(Math.round(share('guests', i))).padStart(4)).join(' ')}   ${[0, 1, 3, 7].filter((i) => i < n).map((i) => String(Math.round(share('m', i))).padStart(4)).join(' ')}   ${back ?? 'never'} (worst ${(worst / seeds.length).toFixed(1)} $M a zoo; ${WEIGHT[c.fault].months} months)`)
}
