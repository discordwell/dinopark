/** How often sending everybody out was needed, and what it costs now: every escape of scripted zoos, played by a good hand that also sends everybody out at once. node .audit/evac.ts [zoos] */
import { BILL } from '../src/core/data/control.ts'
import { commander } from '../src/core/control/commanders.ts'
import { playEscape } from '../src/core/control/escape.ts'
import { evacuationOf } from '../src/core/control/evacuated.ts'
import { playRunning } from '../src/core/running/play.ts'

const rows: { kind: string; spared: number; paid: number; all: number; hurt: number; ms: number }[] = []
for (let seed = 101; seed < 101 + Number(process.argv[2] ?? 12); seed++) {
  let outs = 0
  playRunning(seed, 'careful', { leaves: true, onTick(run) {
    if (run.met.length === outs) return
    outs = run.met.length
    const good = commander('good')
    const e = playEscape(run.park, run.escape!.case, (x) => [...(x.evacuated || x.tick < 20 ? [] : [{ kind: 'evacuate' as const }]), ...good(x).filter((o) => o.kind !== 'evacuate')]), t = performance.now(), v = evacuationOf(e)!
    rows.push({ kind: run.escape!.case.kind, spared: v.spared, paid: v.billM, all: e.sentHome * BILL.sentHome, hurt: e.guestsHurt, ms: performance.now() - t })
  } })
}
const mid = (xs: number[]): number => xs.sort((a, b) => a - b)[xs.length >> 1]!
for (const kind of ['', ...new Set(rows.map((r) => r.kind))]) {
  const of = rows.filter((r) => !kind || r.kind === kind)
  console.log(`${(kind || 'all').padEnd(8)} ${of.length} escapes: needed in ${of.filter((r) => r.spared > 0).length}, somebody hurt all the same in ${of.filter((r) => r.hurt > 0).length}; paid $${mid(of.map((r) => r.paid)).toFixed(2)}M in the middle, before it was $${mid(of.map((r) => r.all)).toFixed(2)}M; worked out in ${Math.round(mid(of.map((r) => r.ms)))} ms, ${Math.round(Math.max(...of.map((r) => r.ms)))} at the most`)
}
