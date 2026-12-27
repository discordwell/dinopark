/**
 * What an electric fence is worth (R332): how often each animal gets out in thirty days behind wire and behind an electric fence, in
 * whole zoos and islands of the scripted players as they stand on some day, by the rules' own throws; every one that gets out is led
 * home unhurt, and nothing else changes. Then the scripted players' own days: when the first is out, and how many before the move.
 * It runs under older rules too (before 2026-12-24 a fence held nothing), to set the two side by side.
 *
 *   node tools/play/fences.ts [seeds=24] [throws=12] [first=101] [plays=24]
 */
import type { Case } from '../../src/core/control/state.ts'
import { WILD } from '../../src/core/data/control.ts'
import { dueOut } from '../../src/core/areas/escapes.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IsleRun } from '../../src/core/areas/run.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { FenceKind } from '../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import type { FbPen } from '../../src/core/frontback/park.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { dueEscape } from '../../src/core/running/escapes.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import type { Run } from '../../src/core/running/state.ts'

const [, , n = '24', t = '12', f = '101', plays = '24'] = process.argv
const DAYS = 30, HALF = RUN_CLOCK.monthTicks / RUN_CLOCK.steps
/** What the rules say of a try, under these rules and those before. */
type Said = { readonly case: Case; readonly held?: number | null; readonly area?: string } | Case | null
const read = (x: Said): { readonly pens: readonly number[]; readonly kind: Case['kind']; readonly held: number | null; readonly area: string } | null =>
  (!x ? null : 'case' in x ? { pens: x.case.pens, kind: x.case.kind, held: x.held ?? null, area: x.area ?? '' } : { pens: x.pens, kind: x.kind, held: null, area: '' })
const fenced = (pens: readonly FbPen[], id: number, fence: FenceKind): FbPen[] => pens.map((p) => (p.id === id ? { ...p, fence } : p))
interface Rate { own: number; all: number }

function zoo(was: Run, pen: number, fence: FenceKind): Rate {
  const park = { ...was.park, pens: fenced(was.park.pens, pen, fence) }, out: Rate = { own: 0, all: 0 }
  for (let k = 0; k < Number(t); k++) {
    // Past its first ones, which nothing holds.
    const run = { ...was, park: { ...park }, seed: 9000 + k, met: [...was.met, 'first', 'hunter'].slice(0, Math.max(2, was.met.length)), holds: undefined, stage: 'rounds', shut: new Map(), escape: null, campers: -1, parties: [{}], lastOver: 0 } as unknown as Run
    let quietFrom = -1e6
    for (run.tick = 0; run.tick < DAYS * DAY_TICKS; run.tick += HALF) {
      const c = read(dueEscape(run, (run.tick - quietFrom) / RUN_CLOCK.ticksASecond) as Said)
      if (!c) continue
      quietFrom = run.lastOver = run.tick
      run.lastOut = c.held ?? c.pens[0]!
      if (c.held !== null) run.holds = [...(run.holds ?? []), { pen: c.held, tick: run.tick, kind: c.kind, met: run.met.length }]
      else { run.met.push(c.kind); out.all++; if (c.pens.includes(pen)) out.own++ }
    }
  }
  return { own: out.own / Number(t), all: out.all / Number(t) }
}
function island(was: IsleRun['isle'], area: string, pen: number, fence: FenceKind): Rate {
  const areas = was.areas.map((a) => (a.id === area ? { ...a, site: { ...a.site, pens: fenced(a.site.pens, pen, fence) } } : a)), out: Rate = { own: 0, all: 0 }
  for (let k = 0; k < Number(t); k++) {
    const r = { isle: { ...was, areas, seed: 9000 + k, shut: [], outs: Math.max(1, was.outs), holds: undefined }, tick: 0, escape: null, cut: false } as unknown as IsleRun
    let quietFrom = -1e6
    for (r.tick = 0; r.tick < DAYS * DAY_TICKS; r.tick += HALF) {
      const c = read(dueOut(r, (r.tick - quietFrom) / RUN_CLOCK.ticksASecond) as Said)
      if (!c) continue
      quietFrom = r.tick
      const last = { area: c.area as never, pen: c.held ?? c.pens[0]! }
      if (c.held !== null) r.isle = { ...r.isle, lastOut: last, holds: [...(r.isle.holds ?? []), { ...last, tick: r.tick, kind: c.kind, met: r.isle.met.length }] }
      else { r.isle = { ...r.isle, lastOut: last, met: [...r.isle.met, c.kind], outs: r.isle.outs + 1 }; out.all++; if (c.area === area && c.pens.includes(pen)) out.own++ }
    }
  }
  return { own: out.own / Number(t), all: out.all / Number(t) }
}

const hunts = (p: FbPen): boolean => WILD[p.species].nature === 'hunter' || WILD[p.species].nature === 'tyrant'
const rows: { readonly where: string; readonly who: string; readonly wire: number; readonly electric: number }[] = []
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length), mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? NaN
for (let seed = Number(f); seed < Number(f) + Number(n); seed++) {
  const { run } = playRunning(seed, 'careful', { days: 7, leaves: true }), hunters = run.park.pens.filter(hunts)
  const who = (p: FbPen, all: number): string => (!hunts(p) ? 'does not hunt' : all === 1 ? 'the only one that hunts' : 'one of several that hunt')
  for (const p of run.park.pens) rows.push({ where: 'zoo', who: who(p, hunters.length), wire: zoo(run, p.id, 'wire').own, electric: zoo(run, p.id, 'electric').own })
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', 7), all = isle.areas.reduce((k, a) => k + a.site.pens.filter(hunts).length, 0)
  for (const a of isle.areas) for (const p of a.site.pens) if (hunts(p)) rows.push({ where: 'island', who: who(p, all), wire: island(isle, a.id, p.id, 'wire').own, electric: island(isle, a.id, p.id, 'electric').own })
}
for (const where of ['zoo', 'island']) for (const who of [...new Set(rows.filter((r) => r.where === where).map((r) => r.who))].sort()) {
  const of = rows.filter((r) => r.where === where && r.who === who), w = mean(of.map((r) => r.wire)), e = mean(of.map((r) => r.electric))
  console.log(`${where.padEnd(7)} ${who.padEnd(26)} ${String(of.length).padStart(3)} pens: out ${w.toFixed(2)} times in ${DAYS} days behind wire, ${e.toFixed(2)} behind electric: ${w > 0 ? Math.round((100 * e) / w) : 0}%`)
}
for (const player of ['follower', 'careful'] as Builder[]) {
  const first: number[] = [], many: number[] = []
  for (let seed = Number(f); seed < Number(f) + Number(plays); seed++) {
    const { entries } = playRunning(seed, player, { leaves: true }), outs = entries.filter((e) => e.kind === 'out')
    many.push(outs.length)
    if (outs[0]) first.push(Math.floor(outs[0].tick / DAY_TICKS) + 1)
  }
  console.log(`${player}: the first is out on day ${mid(first)} in the middle (${Math.min(...first)} to ${Math.max(...first)}), in ${first.length} of ${plays} zoos; ${mean(many).toFixed(1)} get out before the move`)
}
