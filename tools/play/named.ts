/**
 * Whether whoever goes for a fence had been named or seen before (R387): of all tries in whole zoos and islands, those a fence held and those
 * that got out, how many were of an animal THREAT had named that day to somebody who looks at it at eight, and again as he buys a fence off it;
 * how many to one who looks once more when he has stood a new pen; and for how long before it went it had stood looking over its fence.
 * day-5 (2026-12-26) had Juniper named, bought her fence, saw it hold, and two hours later Bramble was out: "I had NO warning". It runs under
 * older rules too, whose dial names one and where nobody looks over a fence.
 *
 *   node tools/play/named.ts [seeds=24] [first=101] [person,hurried] [follower,careful] [none,one,each] [isles=0]
 *
 * Fences: `none` buys none; `one` puts an electric fence round one the dial names, one a day; `each` goes on as long as it names one behind wire
 * and the money lasts.
 */
import { FB_FENCE } from '../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { enterIsle } from '../../src/core/areas/run.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { penById } from '../../src/core/frontback/park.ts'
import { ofDay, tickAt } from '../../src/core/running/clock.ts'
import { HURRIED, PERSON, playRunning, type Builder, type Pace } from '../../src/core/running/play.ts'
import { enter } from '../../src/core/running/step.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { threatView } from '../../src/core/view/runView.ts'
import { threatOf } from '../../src/game/areas/isleView.ts'

const [, , n = '24', from = '101', paces = 'person,hurried', players = 'follower,careful', fencing = 'none,one,each', isles = '0'] = process.argv
type Fences = 'none' | 'one' | 'each'

interface Try { readonly held: boolean; /** By the look at eight; and by that after a new pen besides. */ readonly named: boolean; readonly later: boolean; /** Seconds of play it had been looking over its fence; null under older rules. */ readonly seen: number }
const pc = (k: number, of: number): string => `${k} of ${of}${of ? ` (${Math.round((100 * k) / of)}%)` : ''}`
const every: Try[] = []
function told(what: string, tries: readonly Try[]): void {
  every.push(...tries)
  const say = (of: readonly Try[]): string => {
    const s = of.map((t) => t.seen).sort((a, b) => a - b)
    return `${of.length}, not named that day ${pc(of.filter((t) => !t.named).length, of.length)}, nor after his last pen ${pc(of.filter((t) => !t.later).length, of.length)}; seen looking over ${of.length ? `${Math.round(s[0]!)} s at the least, ${Math.round(s[s.length >> 1]!)} in the middle, under 6 s in ${s.filter((x) => x < 6).length}` : '-'}`
  }
  console.log(`${what}\n  got out ${say(tries.filter((t) => !t.held))}\n  held ${say(tries.filter((t) => t.held))}`)
}

/** What he knows of who goes, by one word for each animal. */
function watcher(S: number) {
  let known = new Set<string>(), later = new Set<string>(), pens = -1
  const since = new Map<string, number>(), tries: Try[] = []
  return {
    tries,
    tried(held: boolean, who: readonly string[], tick: number): void {
      tries.push({ held, named: who.every((k) => known.has(k)), later: who.every((k) => known.has(k) || later.has(k)), seen: Math.min(...who.map((k) => (since.has(k) ? (tick - since.get(k)!) / S : 0))) })
    },
    morning(named: readonly string[]): void { known = new Set(named); later = new Set() },
    bought(named: readonly string[]): void { for (const k of named) known.add(k) },
    looks(named: readonly string[], soon: readonly string[], stand: number, tick: number): void {
      if (stand !== pens) for (const k of named) later.add(k)
      pens = stand
      for (const k of [...since.keys()]) if (!soon.includes(k)) since.delete(k)
      for (const k of soon) if (!since.has(k)) since.set(k, tick)
    },
  }
}

for (const pacing of paces.split(',')) for (const player of players.split(',') as Builder[]) for (const fences of fencing.split(',') as Fences[]) {
  const how: Pace = pacing === 'hurried' ? HURRIED : PERSON, S = RUN_CLOCK.ticksASecond * (how.speed ?? 1), tries: Try[] = []
  for (let seed = Number(from); seed < Number(from) + Number(n); seed++) {
    const w = watcher(S)
    let outs = 0, holds = 0
    playRunning(seed, player, { pace: how, leaves: true, onTick(run) {
      if ((run.holds?.length ?? 0) > holds) { holds = run.holds!.length; w.tried(true, [String(run.holds!.at(-1)!.pen)], run.tick) }
      if (run.met.length > outs) { outs = run.met.length; w.tried(false, run.escape!.case.pens.map(String), run.tick) }
      if (run.escape) return
      const look = (): { readonly named: string[]; readonly soon: string[] } => {
        const t = threatView(run, (run.tick - run.lastOver) / S) as { readonly pens: readonly number[]; readonly then?: readonly number[]; readonly soon?: boolean } | null
        return { named: [...(t?.pens ?? []), ...(t?.then ?? [])].map(String), soon: t?.soon ? t.pens.map(String) : [] }
      }
      const now = look()
      if (ofDay(run.tick) === tickAt(8)) {
        w.morning(now.named)
        if (fences !== 'none' && run.park.round >= STAR_ROUND.kept) for (let i = 0; i < (fences === 'one' ? 1 : 9); i++) {
          const wire = look().named.find((p) => penById(run.park, Number(p))?.fence === 'wire')
          if (wire === undefined || cashOf(run) < FB_FENCE.electric.priceM || !enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: Number(wire), fence: 'electric' } })) break
          w.bought(look().named)
        }
      }
      w.looks(now.named, now.soon, run.park.pens.length, run.tick)
    } })
    tries.push(...w.tries)
  }
  told(`zoo, ${pacing}, ${player}, fences ${fences}, ${n} seeds`, tries)
}

for (const fences of Number(isles) ? (fencing.split(',') as Fences[]) : []) {
  const tries: Try[] = [], S = RUN_CLOCK.ticksASecond
  for (let seed = Number(from); seed < Number(from) + Number(isles); seed++) {
    const w = watcher(S), key = (g: { readonly area: string; readonly pen: number }): string => `${g.area}:${g.pen}`
    let outs = 0, holds = 0, lastOver = 0
    playIsle(seed, landingZoo(seed), 'sensible', 14, { desk: 'good', onTick(r) {
      if ((r.isle.holds?.length ?? 0) > holds) { holds = r.isle.holds!.length; lastOver = r.tick; w.tried(true, [key(r.isle.holds!.at(-1)!)], r.tick) }
      if (r.isle.outs > outs) { outs = r.isle.outs; w.tried(false, r.escape!.case.pens.map((pen) => key({ area: r.escape!.area, pen })), r.tick) }
      if (r.escape) { lastOver = r.tick; return }
      // The island is read anew at each look: often enough to tell seconds.
      if (r.tick % 10 && ofDay(r.tick) !== tickAt(8)) return
      const look = (): { readonly named: string[]; readonly soon: string[] } => {
        const t = threatOf(r, (r.tick - lastOver) / S) as { readonly at: Parameters<typeof key>[0] | null; readonly all?: Parameters<typeof key>[0][]; readonly soon?: Parameters<typeof key>[0][] } | null
        return { named: (t?.all ?? (t?.at ? [t.at] : [])).map(key), soon: (t?.soon ?? []).map(key) }
      }
      const now = look(), fence = (k: string): string | undefined => { const [area, pen] = k.split(':'); return penById(areaOf(r.isle, area as never)!.site, Number(pen))?.fence }
      if (ofDay(r.tick) === tickAt(8)) {
        w.morning(now.named)
        if (fences !== 'none') for (let i = 0; i < (fences === 'one' ? 1 : 9); i++) {
          const wire = look().named.find((k) => fence(k) === 'wire'), [area, pen] = wire?.split(':') ?? []
          if (!wire || r.isle.cashM < FB_FENCE.electric.priceM || !enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'site', area: area as never, action: { type: 'fence', id: Number(pen), fence: 'electric' } } })) break
          w.bought(look().named)
        }
      }
      w.looks(now.named, now.soon, r.isle.areas.reduce((k, a) => k + a.site.pens.length, 0), r.tick)
    } })
    tries.push(...w.tries)
  }
  told(`island, sensible, 14 days, fences ${fences}, ${isles} seeds`, tries)
}
const out = every.filter((t) => !t.held)
console.log(`\nall that got out: ${out.length}, not named that day ${pc(out.filter((t) => !t.named).length, out.length)}, nor after his last pen ${pc(out.filter((t) => !t.later).length, out.length)}`)
