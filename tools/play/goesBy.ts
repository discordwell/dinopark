/**
 * How the largest animal of an area goes by before him in his own night (R371; src/core/journey/goesBy.ts, src/core/breach/felt.ts), a whole scripted night played through:
 *
 *   node tools/play/goesBy.ts <sneak|run|shoot> <seed> [days=22] [--looks] [--keep=DIR]     one night, a row of JSON
 *   node tools/play/goesBy.ts --table FILE ...                                     those rows as a table, with what tools/look/goes-by.ts found in the pictures (its rows in the same files)
 *
 * --looks: he does what one does who hears a heavy tread by him: half a second later he stands and turns to where it was, and looks till it is gone. Without it the scripted player looks where his way goes and at nothing else.
 * `areas`: each area he came to by road: its largest, whether it is the one where that goes by, how it was felt there, and after how many seconds. `by`: each time it set out over his way: which area, when, how long, how
 * near, and the seconds he had it before him by the rules (in his picture, nothing between, nearer than 45 m). --keep: up to six moments of it as he sees them, for the page.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { nothingAfterHim } from '../../src/core/breach/mapNight.ts'
import { FELT } from '../../src/core/data/felt.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { openBetween } from '../../src/core/ground/sight.ts'
import { playNight } from './ways.ts'

export interface AreaRow { readonly area: string; readonly big: string; readonly here: boolean; felt: string | null; at: number | null; seconds: number }
export interface ByRow { readonly area: string; readonly big: string; readonly at: number; seconds: number; near: number; before: number; readonly kept: string[] }
/** `held`: how often it was heard to set out and did not, for he had turned away. */
export interface NightOfIt { readonly kind: 'night'; readonly way: string; readonly seed: number; readonly ended: string | null; readonly minutes: number; readonly areas: readonly AreaRow[]; readonly by: readonly ByRow[]; readonly held: number }
export interface SeenRow { readonly kind: 'seen'; readonly name: string; readonly metres: number; readonly pixels: number; readonly contrast: number }

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const turned = (act: BreachAct, said: FirstPersonInput): FirstPersonInput => {
  const { headline: h, player: p, tick } = act.breach
  if (act.level.byRoad !== true || h.phase !== 'called' || h.hunt?.leg !== 'crosses' || tick - h.hunt.since < TICK_HZ / 2 || p.underground !== null || p.inside !== null || !nothingAfterHim(act.breach)) return said
  return { ...IDLE_INPUT, crouch: said.crouch, yawDelta: Math.max(-0.07, Math.min(0.07, wrap(Math.atan2(-(h.at.x - p.at.x), -(h.at.z - p.at.z)) - p.yaw))) }
}
function night(way: string, seed: number, days: number, keep: string | undefined): NightOfIt {
  const areas: AreaRow[] = [], by: ByRow[] = []
  let on: ByRow | null = null, moments: BreachAct[] = []
  const over = (): void => {
    if (on === null) return
    if (keep !== undefined && on.seconds > 0 && moments.length > 0) {
      mkdirSync(keep, { recursive: true })
      const n = Math.min(6, moments.length)
      for (let i = 0; i < n; i++) { const name = `${way}-${seed}-${by.length}-${i}`; writeFileSync(`${keep}/${name}.json`, JSON.stringify(moments[Math.floor(((i + 0.5) * moments.length) / n)]!)); on.kept.push(name) }
    }
    on = null
    moments = []
  }
  const watch = (act: BreachAct): void => {
    const { level, breach: b, journey } = act
    if (level.byRoad !== true || journey === undefined) { over(); return }
    const area = journey.seen.at(-1)!, big = level.bigOne?.species ?? '-', h = b.headline, p = b.player, t = b.tick as number
    let row = areas.find((a) => a.area === area)
    if (row === undefined) areas.push((row = { area, big, here: level.goesBy === true, felt: null, at: null, seconds: 0 }))
    row.seconds = Math.round(t / TICK_HZ)
    if (b.felt !== undefined) { row.felt = b.felt.way; row.at ??= Math.round((b.felt.since as number) / TICK_HZ) }
    if (h.phase !== 'called' || h.hunt?.leg !== 'crosses') { over(); return }
    if (on === null) by.push((on = { area, big, at: Math.round(t / TICK_HZ), seconds: 0, near: Infinity, before: 0, kept: [] }))
    if (t < ((h.hunt.sets ?? h.hunt.since) as number)) return
    const off = distance(h.at, p.at)
    on.seconds += 1 / TICK_HZ
    on.near = Math.min(on.near, off)
    if (p.underground === null && p.inside === null && Math.abs(wrap(Math.atan2(-(h.at.x - p.at.x), -(h.at.z - p.at.z)) - p.yaw)) < FELT.shown.picture && off < 45 && openBetween(level, p.at, h.at, 2)) on.before += 1 / TICK_HZ
    if (t % Math.round(TICK_HZ / 2) === 0) moments.push(act)
  }
  const r = playNight(seed, days, way as Parameters<typeof playNight>[2], 120, () => {}, undefined, undefined, undefined, watch, undefined, false, process.argv.includes('--looks') ? turned : undefined) as { readonly ended: string | null; readonly minutes?: number }
  over()
  const tidy = (x: number): number => Math.round(x * 10) / 10
  return { kind: 'night', way, seed, ended: r.ended, minutes: r.minutes ?? 0, areas, held: by.filter((x) => x.seconds === 0).length, by: by.filter((x) => x.seconds > 0).map((x) => ({ ...x, seconds: tidy(x.seconds), near: tidy(x.near), before: tidy(x.before) })) }
}

/** Seen in a picture: so many of its pixels are other for its being there, by so many levels of grey in the middle of them (tools/look/goes-by.ts; 640 x 360). */
export const SEEN = { pixels: 900, contrast: 9 } as const

function table(rows: readonly (NightOfIt | SeenRow)[]): void {
  const nights = rows.filter((r): r is NightOfIt => r.kind === 'night').sort((a, b) => a.seed - b.seed), seen = new Map(rows.flatMap((r) => (r.kind === 'seen' ? [[r.name, r] as const] : [])))
  const drawn = (x: ByRow): readonly SeenRow[] => x.kept.flatMap((n) => seen.get(n) ?? []), plain = (s: SeenRow): boolean => s.pixels >= SEEN.pixels && s.contrast >= SEEN.contrast
  for (const n of nights) {
    console.log(`${String(n.seed).padStart(3)} ${n.way} to ${n.ended} in ${n.minutes} min, held back ${n.held} | ${n.areas.map((a) => `${a.area} ${a.big.slice(0, 5)}${a.here ? ' HERE' : ''} ${a.felt ?? 'not felt'}${a.at === null ? '' : ` ${a.at}`} of ${a.seconds} s`).join('; ')}`)
    for (const x of n.by) console.log(`      goes by in ${x.area}, ${x.big}, at ${x.at} s for ${x.seconds} s, ${x.near} m off at the nearest, ${x.before} s before him${drawn(x).length === 0 ? '' : `; pictures ${drawn(x).filter(plain).length} of ${drawn(x).length} (${drawn(x).map((s) => `${s.pixels}/${s.contrast}`).join(' ')})`}`)
  }
  const it = nights.filter((n) => n.by.length > 0), had = it.filter((n) => n.by.some((x) => x.before >= 1.5)), looked = it.filter((n) => n.by.some((x) => drawn(x).length > 0)), saw = looked.filter((n) => n.by.some((x) => drawn(x).filter(plain).length >= 2))
  console.log(`${nights.length} nights: it was to on ${nights.filter((n) => n.areas.some((a) => a.here)).length}, went by on ${it.length} (more than once on ${it.filter((n) => n.by.length > 1).length}), before him by the rules for 1.5 s and more on ${had.length}; in two and more pictures plainly on ${saw.length} of ${looked.length} looked at`)
  for (const kind of [...new Set(it.flatMap((n) => n.by.map((x) => x.big)))]) console.log(`  ${kind}: went by on ${it.filter((n) => n.by.some((x) => x.big === kind)).length}, plainly on ${saw.filter((n) => n.by.some((x) => x.big === kind)).length}`)
}

if (import.meta.main) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), keep = process.argv.find((a) => a.startsWith('--keep='))?.slice(7)
  if (process.argv.includes('--table')) table(args.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as NightOfIt | SeenRow)))
  else console.log(JSON.stringify(night(args[0]!, Number(args[1]), Number(args[2] ?? 22), keep)))
}
