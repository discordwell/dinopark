/**
 * Whether whoever goes for a fence had been named before (R387): of all tries in whole zoos and islands, those a fence held and those that
 * got out, how many were of an animal THREAT had named to somebody who looks at it once a day, at eight, and again as he buys a fence off
 * it; and how long before. day-5 (2026-12-26) had Juniper named, bought her fence, saw it hold, and two hours later Bramble was out: "I had
 * NO warning". It runs under older rules too.
 *
 *   node tools/play/named.ts [seeds=24] [first=101] [person,hurried] [follower,careful] [none,one,each] [isles=0]
 *
 * Fences: `none` buys none; `one` puts an electric fence round the one the dial names, one a day; `each` goes on as long as it names one
 * behind wire and the money lasts.
 */
import { FB_FENCE } from '../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { enterIsle } from '../../src/core/areas/run.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { penById } from '../../src/core/frontback/park.ts'
import { DAY_TICKS, ofDay, tickAt } from '../../src/core/running/clock.ts'
import { HURRIED, PERSON, playRunning, type Builder, type Pace } from '../../src/core/running/play.ts'
import { enter } from '../../src/core/running/step.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { threatView } from '../../src/core/view/runView.ts'
import { threatOf } from '../../src/game/areas/isleView.ts'

const [, , n = '24', from = '101', paces = 'person,hurried', players = 'follower,careful', fencing = 'none,one,each', isles = '0'] = process.argv
type Fences = 'none' | 'one' | 'each'
/** A dial's answer under these rules and those before: whom it names, and who it says would go after them. */
type Said = { readonly pens: readonly number[]; readonly then?: readonly number[] } | null
const everybody = (t: Said): readonly number[] => (t ? [...t.pens, ...(t.then ?? [])] : [])

interface Try { readonly held: boolean; /** Every one of those that went had been named to him that day. */ readonly named: boolean; /** Seconds of play from the last fence that held to this. */ readonly since: number | null }
const sum = { tries: 0, held: 0, out: 0, heldUnnamed: 0, outUnnamed: 0, sinceHeld: [] as number[] }
const pc = (k: number, of: number): string => `${k} of ${of}${of ? ` (${Math.round((100 * k) / of)}%)` : ''}`
function told(what: string, tries: readonly Try[]): void {
  const out = tries.filter((t) => !t.held), held = tries.filter((t) => t.held), soon = out.filter((t) => !t.named && t.since !== null).map((t) => t.since!).sort((a, b) => a - b)
  sum.tries += tries.length
  sum.out += out.length
  sum.held += held.length
  sum.outUnnamed += out.filter((t) => !t.named).length
  sum.heldUnnamed += held.filter((t) => !t.named).length
  console.log(`${what}: got out ${out.length}, never named that day ${pc(out.filter((t) => !t.named).length, out.length)}; held by a fence ${held.length}, never named that day ${pc(held.filter((t) => !t.named).length, held.length)}${soon.length ? `; those unnamed came ${Math.round(soon[0]!)} to ${Math.round(soon.at(-1)!)} s of play after a fence had held` : ''}`)
}

for (const pacing of paces.split(',')) for (const player of players.split(',') as Builder[]) for (const fences of fencing.split(',') as Fences[]) {
  const how: Pace = pacing === 'hurried' ? HURRIED : PERSON, S = RUN_CLOCK.ticksASecond * (how.speed ?? 1), tries: Try[] = []
  for (let seed = Number(from); seed < Number(from) + Number(n); seed++) {
    let known: readonly number[] = [], outs = 0, holds = 0, heldAt: number | null = null
    playRunning(seed, player, { pace: how, leaves: true, onTick(run) {
      if (run.met.length > outs) {
        outs = run.met.length
        const pens = run.escape!.case.pens
        tries.push({ held: false, named: pens.every((p) => known.includes(p)), since: heldAt === null ? null : (run.tick - heldAt) / S })
      }
      if ((run.holds?.length ?? 0) > holds) {
        holds = run.holds!.length
        heldAt = run.tick
        tries.push({ held: true, named: known.includes(run.holds!.at(-1)!.pen), since: null })
      }
      if (run.escape || ofDay(run.tick) !== tickAt(8)) return
      const look = (): Said => threatView(run, (run.tick - run.lastOver) / S) as Said
      known = everybody(look())
      if (fences === 'none' || run.park.round < STAR_ROUND.kept) return
      for (let i = 0; i < (fences === 'one' ? 1 : 9); i++) {
        const wire = everybody(look()).find((p) => penById(run.park, p)?.fence === 'wire')
        if (wire === undefined || cashOf(run) < FB_FENCE.electric.priceM || !enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: wire, fence: 'electric' } })) break
        known = [...known, ...everybody(look())]
      }
    } })
  }
  told(`zoo, ${pacing}, ${player}, fences ${fences}, ${n} seeds`, tries)
}

for (const fences of Number(isles) ? (fencing.split(',') as Fences[]) : []) {
  const tries: Try[] = [], S = RUN_CLOCK.ticksASecond
  for (let seed = Number(from); seed < Number(from) + Number(isles); seed++) {
    let known: readonly string[] = [], outs = 0, holds = 0, heldAt: number | null = null, lastOver = 0
    const key = (area: string, pen: number): string => `${area}:${pen}`
    playIsle(seed, landingZoo(seed), 'sensible', 14, { desk: 'good', onTick(r) {
      const { isle } = r
      if (isle.outs > outs) {
        outs = isle.outs
        tries.push({ held: false, named: r.escape!.case.pens.every((p) => known.includes(key(r.escape!.area, p))), since: heldAt === null ? null : (r.tick - heldAt) / S })
      }
      if ((isle.holds?.length ?? 0) > holds) {
        const h = isle.holds!.at(-1)!
        holds = isle.holds!.length
        heldAt = lastOver = r.tick
        tries.push({ held: true, named: known.includes(key(h.area, h.pen)), since: null })
      }
      if (r.escape) { lastOver = r.tick; return }
      if (ofDay(r.tick) !== tickAt(8)) return
      const look = (): readonly { readonly area: string; readonly pen: number }[] => {
        const t = threatOf(r, (r.tick - lastOver) / S) as { readonly at: { readonly area: string; readonly pen: number } | null; readonly all?: readonly { readonly area: string; readonly pen: number }[] } | null
        return t?.all ?? (t?.at ? [t.at] : [])
      }
      known = look().map((x) => key(x.area, x.pen))
      if (fences === 'none') return
      for (let i = 0; i < (fences === 'one' ? 1 : 9); i++) {
        const wire = look().find((x) => penById(areaOf(isle, x.area as never)!.site, x.pen)?.fence === 'wire' && penById(areaOf(r.isle, x.area as never)!.site, x.pen)?.fence === 'wire')
        if (!wire || r.isle.cashM < FB_FENCE.electric.priceM || !enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'site', area: wire.area as never, action: { type: 'fence', id: wire.pen, fence: 'electric' } } })) break
        known = [...known, ...look().map((x) => key(x.area, x.pen))]
      }
    } })
  }
  told(`island, sensible, 14 days, fences ${fences}, ${isles} seeds`, tries)
}
console.log(`\nall: got out ${sum.out}, never named that day ${pc(sum.outUnnamed, sum.out)}; held ${sum.held}, never named that day ${pc(sum.heldUnnamed, sum.held)}; a day is ${DAY_TICKS} ticks`)
