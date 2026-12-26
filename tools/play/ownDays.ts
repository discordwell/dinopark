// What a day of his own on the island costs and brings (src/core/areas/ownDay.ts, R388): the same island played on with one and without, scripted.
//
//   node tools/play/ownDays.ts [--islands=12] [--days=14]
//
// Three days each: as the card opens (three on foot); a middling one (five, two of them on floats, two places in the sky, the last ride); and as much as there is
// room for. Escapes are left out of both.
import { ownDayAhead, ownDayM, type OwnDayAsked } from '../../src/core/areas/ownDay.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { actOn, isleRuns, startIsle, tickIsle, type IsleRun } from '../../src/core/areas/run.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { OWN_DAY } from '../../src/core/data/areas.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { ownDayView, type OwnDayView } from '../../src/core/view/ownDayView.ts'

const flag = (name: string, d: number): number => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? d)
const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? NaN
const PLANS: Readonly<Record<string, (v: OwnDayView, isle: Isle) => OwnDayAsked>> = {
  'as it opens': (v) => v.asked,
  middling: (v, isle) => filled(v, isle, 5, 2, 2),
  'all there is': (v, isle) => filled(v, isle, OWN_DAY.walkers, OWN_DAY.walkers, OWN_DAY.places),
}
function filled(v: OwnDayView, isle: Isle, goers: number, floats: number, sky: number): OwnDayAsked {
  const more = v.rest.slice(0, Math.max(0, goers - v.asked.walk.length)).map((b) => ({ area: b.area, pen: b.pen, float: false })), { site } = areaOf(isle, v.asked.area)!
  return { ...v.asked, walk: [...more, ...v.asked.walk].map((w, i) => ({ ...w, float: i < floats })), sky: site.pens.slice(0, sky).map((p) => p.id), ride: v.rides[0]?.id ?? null }
}
const on = (r: IsleRun, tick: number): void => { while (r.tick < tick && isleRuns(r)) tickIsle(r) }

const rows = new Map<string, { costM: number; share: number; guests: number; backM: number; wants: number; full: boolean }[]>()
let none = 0
for (let seed = 1; seed <= flag('islands', 12); seed++) {
  const isle: Isle = { ...playIsle(seed, landingZoo(seed), 'sensible', flag('days', 14)).isle, cashM: 900, big: null }
  const view = ownDayView(isle, isle.day * DAY_TICKS, null)
  if (!view || view.refused) { none++; continue }
  const read = readIsle(isle)
  for (const [name, plan] of Object.entries(PLANS)) {
    const asked = { ...plan(view, isle), ahead: 3 }, costM = ownDayM(isle, asked), plain = startIsle(isle), held = startIsle(isle)
    if (!actOn(held, { do: 'ownDay', asked }).ok) continue
    const day = ownDayAhead(held.isle)!.on
    let most = 0, was = 0
    for (const [r, tell] of [[plain, (n: number) => { was = n }], [held, (n: number) => { most = n }]] as const) { on(r, day * DAY_TICKS + 760); tell(r.isle.guests); on(r, (day + 2) * DAY_TICKS) }
    rows.set(name, [...(rows.get(name) ?? []), { costM, share: costM / Math.max(1, read.takesM - read.costsM), guests: most - was, backM: held.isle.cashM - plain.isle.cashM + costM, wants: read.wanted, full: read.wanted >= Math.min(read.rooms, read.seats) - 1 }])
  }
}
console.log(`${flag('islands', 12)} islands at day ${flag('days', 14)}; ${none} of them have no way for one or too few areas`)
for (const [name, all] of rows) console.log(`${name.padEnd(13)} $${mid(all.map((x) => x.costM)).toFixed(0)}M, ${mid(all.map((x) => x.share)).toFixed(2)} of what a day leaves over; ${mid(all.map((x) => x.guests)).toFixed(0)} more guests on it (${Math.min(...all.map((x) => x.guests))} to ${Math.max(...all.map((x) => x.guests))}), $${mid(all.map((x) => x.backM)).toFixed(1)}M comes back (${Math.min(...all.map((x) => x.backM)).toFixed(1)} to ${Math.max(...all.map((x) => x.backM)).toFixed(1)}); ${all.filter((x) => x.full).length} of ${all.length} islands were full before`)
