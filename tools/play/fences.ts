/**
 * What an electric fence is worth (R332): how likely an animal is to get out within ten days behind wire and behind an electric
 * fence, in whole zoos and islands of the scripted players as they stand on some day, over many throws of the rules' own dice.
 * Nothing else changes meanwhile; every one that gets out is led home unhurt.
 *
 *   node tools/play/fences.ts [seeds=8] [throws=60] [first=101]
 */
import { RUN_CLOCK, RUN_ESCAPE } from '../../src/core/data/running.ts'
import { nextOut, threatOn } from '../../src/core/areas/escapes.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { DAY_TICKS, tickAt } from '../../src/core/running/clock.ts'
import { caseNow, threatNow } from '../../src/core/running/escapes.ts'
import { playRunning } from '../../src/core/running/play.ts'
import type { Run } from '../../src/core/running/state.ts'
import type { FenceKind } from '../../src/core/data/frontBack.ts'
import { createRng } from '../../src/core/rng.ts'

const [, , n = '8', t = '60', f = '101'] = process.argv
const DAYS = 10, REST = 2
type Pen = { readonly id: number; readonly fence: FenceKind }
const fenced = <P extends Pen>(pens: readonly P[], id: number, fence: FenceKind): P[] => pens.map((p) => (p.id === id ? { ...p, fence } : p))

/** The days on which somebody gets out, by the throw of every half hour. */
function days(seed: number, threat: () => number, out: (tick: number) => void): void {
  let free = 0
  for (let day = 0; day < DAYS; day++) for (let at = tickAt(RUN_ESCAPE.from); at <= tickAt(RUN_ESCAPE.to) && day >= free; at += RUN_CLOCK.hourTicks / 2) {
    const tick = day * DAY_TICKS + at
    if (createRng(seed).fork(`out:${tick}`).next() >= (RUN_ESCAPE.anHour + RUN_ESCAPE.threatAdds * threat()) / 2) continue
    out(tick)
    free = day + REST
  }
}
/** The share of throws in which this pen's animal is out within the ten days, and how many get out in all. */
function zoo(run: Run, pen: number, fence: FenceKind): { own: number; all: number } {
  const park = { ...run.park, pens: fenced(run.park.pens, pen, fence) }
  let own = 0, all = 0
  for (let k = 0; k < Number(t); k++) {
    const now = { ...run, park: { ...park }, seed: 9000 + k, met: [...run.met], stage: 'rounds' as const, shut: new Map(), escape: null, campers: 0 } as unknown as Run
    let hit = false
    days(now.seed, () => threatNow(now, 1e9), () => { const c = caseNow(now); if (!c) return; all++; hit ||= c.pens.includes(pen); now.met.push(c.kind); now.lastOut = c.pens[0]! })
    if (hit) own++
  }
  return { own: own / Number(t), all: all / Number(t) }
}
function isle(was: Isle, area: string, pen: number, fence: FenceKind): { own: number; all: number } {
  const areas = was.areas.map((a) => (a.id === area ? { ...a, site: { ...a.site, pens: fenced(a.site.pens, pen, fence) } } : a))
  let own = 0, all = 0
  for (let k = 0; k < Number(t); k++) {
    let now: Isle = { ...was, areas, seed: 9000 + k, shut: [], outs: Math.max(1, was.outs), day: was.day }, hit = false
    days(now.seed, () => threatOn(now, 1e9), (tick) => { const o = nextOut(now, tick); if (!o) return; all++; hit ||= o.area === area && o.case.pens.includes(pen); now = { ...now, met: [...now.met, o.case.kind], outs: now.outs + 1, lastOut: { area: o.area, pen: o.case.pens[0]! } } })
    if (hit) own++
  }
  return { own: own / Number(t), all: all / Number(t) }
}
const rows: { where: string; species: string; wire: number; electric: number; pens: number; allWire: number; allElectric: number }[] = []
for (let seed = Number(f); seed < Number(f) + Number(n); seed++) {
  const { run } = playRunning(seed, 'careful', { days: 7, leaves: true })
  for (const p of run.park.pens) { const w = zoo(run, p.id, 'wire'), e = zoo(run, p.id, 'electric'); rows.push({ where: 'zoo', species: p.species, wire: w.own, electric: e.own, pens: run.park.pens.length, allWire: w.all, allElectric: e.all }) }
  const { isle: i } = playIsle(seed, landingZoo(seed), 'sensible', 8)
  const pens = i.areas.reduce((k, a) => k + a.site.pens.length, 0)
  for (const a of i.areas) for (const p of a.site.pens) { const w = isle(i, a.id, p.id, 'wire'), e = isle(i, a.id, p.id, 'electric'); rows.push({ where: 'island', species: p.species, wire: w.own, electric: e.own, pens, allWire: w.all, allElectric: e.all }) }
}
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length), pc = (x: number): string => `${Math.round(100 * x)}%`.padStart(4)
for (const where of ['zoo', 'island']) {
  const here = rows.filter((r) => r.where === where)
  console.log(`\n${where}: ${here.length} pens, ${mean(here.map((r) => r.pens)).toFixed(1)} to a ${where}; out within ${DAYS} days in all ${mean(here.map((r) => r.allWire)).toFixed(2)}, with one more fence ${mean(here.map((r) => r.allElectric)).toFixed(2)}`)
  for (const species of [...new Set(here.map((r) => r.species))].sort()) {
    const of = here.filter((r) => r.species === species), w = mean(of.map((r) => r.wire)), e = mean(of.map((r) => r.electric))
    console.log(`  ${species.padEnd(16)} ${String(of.length).padStart(3)} pens  wire ${pc(w)}  electric ${pc(e)}  share left ${w > 0 ? (e / w).toFixed(2) : '-'}`)
  }
  const likely = here.filter((r) => r.wire >= 0.25), w = mean(likely.map((r) => r.wire)), e = mean(likely.map((r) => r.electric))
  console.log(`  those likely to (a quarter or more): ${likely.length}, wire ${pc(w)}, electric ${pc(e)}, share left ${(e / w).toFixed(2)}; no change in ${likely.filter((r) => r.electric > r.wire * 0.9).length}`)
}
