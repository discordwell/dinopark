/** What becomes of an escape by who is sent: the keepers alone, the men with darts alone, or both at once. By what is out. node .audit/gentle.ts [zoos] */
import { WILD, ticks } from '../src/core/data/control.ts'
import { playEscape } from '../src/core/control/escape.ts'
import { cleanEnd, resultOf } from '../src/core/control/result.ts'
import { loose, type Escape, type Order } from '../src/core/control/state.ts'
import { playRunning } from '../src/core/running/play.ts'
import { penById } from '../src/core/frontback/park.ts'

const only = (kinds: readonly string[]) => {
  const at = new Map<number, number>()
  return (e: Escape): readonly Order[] => (e.tick < ticks(3) || e.tick % 10 ? [] : e.units.flatMap((u): Order[] => {
    if (!kinds.includes(u.kind) || u.grounded || u.mode === 'load' || u.mode === 'lead' || e.tick - (at.get(u.id) ?? -1e9) < ticks(10)) return []
    const b = e.beasts.find((x) => loose(x) && x.downAt < 0)
    if (!b) return []
    at.set(u.id, e.tick)
    return [{ kind: 'send', unit: u.id, aim: { beast: b.id } }]
  }))
}
const rows: { nature: string; how: string; clean: boolean; hurt: number; men: number; m: number; s: number; darted: boolean }[] = []
for (let seed = 101; seed < 101 + Number(process.argv[2] ?? 16); seed++) {
  let outs = 0
  playRunning(seed, 'careful', { leaves: true, onTick(run) {
    if (run.met.length === outs) return
    outs = run.met.length
    const c = run.escape!.case, nature = c.pens.map((id) => WILD[penById(run.park, id)!.species].nature).join('+')
    for (const [how, kinds] of [['keepers alone', ['keepers']], ['men with darts alone', ['team']], ['both at once', ['keepers', 'team']]] as const) {
      const e = playEscape(run.park, c, only(kinds)), r = resultOf(e)
      rows.push({ nature, how, clean: cleanEnd(r), hurt: r.hurt, men: r.menHurt, m: r.billM, s: r.seconds, darted: r.animals.some((a) => a.fate === 'carried') })
    }
  } })
}
const mean = (xs: number[]): string => (xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)).toFixed(2)
for (const nature of [...new Set(rows.map((r) => r.nature))].sort()) for (const how of ['keepers alone', 'men with darts alone', 'both at once']) {
  const of = rows.filter((r) => r.nature === nature && r.how === how)
  console.log(`${nature.padEnd(16)} ${how.padEnd(21)} ${of.length} escapes: nobody hurt in ${of.filter((r) => r.clean).length}, guests hurt ${mean(of.map((r) => r.hurt))}, of ours ${mean(of.map((r) => r.men))}, put to sleep ${of.filter((r) => r.darted).length}, $${mean(of.map((r) => r.m))}M, ${mean(of.map((r) => r.s))} s`)
}
