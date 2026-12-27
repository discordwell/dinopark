/**
 * How the fights of a night end, as one who is in them would tell it (R386; playtest far-7: "The fights that all go the same way. One falls, the others run. They bite once and walk off ... it leaned toward the
 * shooting gallery I leave games for"). Told by what the animals are seen to do in the half minute after, never by what the rules call it.
 *
 *   node tools/play/fights.ts <sneak|shoot|run|clever> <seed> [minutes=120]          one night, a row of JSON
 *   node tools/play/fights.ts --table FILE ...                                       those rows as a table
 *
 * After a bite, the pair that bit; after one has fallen to his gun, whoever of its pair is left:
 *   on him     bites him, or springs at him, again within twelve seconds
 *   comes back goes off, twelve metres and more, and is within nine of him again
 *   goes round is seen from another side: goes half way round him and more, no farther off than twenty-four
 *   waits      stands or lies within twenty-four metres of him, eight seconds and more
 *   by the dead stands within four metres of the one that fell, five seconds and more
 *   goes       goes off and is not near him again
 * `nose`: every sniff he could hear of one that is not at him, [second, pack, metres off, what it knows of him]; the table tells how long one went on sniffing behind him no nearer and no farther (point 300 of
 * far-faults: "the same sniff behind at the same faintness, for minutes. Dread at first, then habit"): from one pair, no more than thirty seconds between, never within twelve metres, all within eight of each other.
 * `same`: how often one ending is the same as the one before it that night. ISLES: the folder the islands are kept in.
 */
import { readFileSync } from 'node:fs'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { playNight } from './ways.ts'

const ENDINGS = ['on him', 'comes back', 'goes round', 'waits', 'by the dead', 'goes'] as const
type Ending = (typeof ENDINGS)[number]
interface Watch { readonly after: 'bite' | 'fall'; readonly pack: number; readonly from: number; readonly fell?: Vec2; readonly leg: string; far: number; turned: number; bearing: number | null; still: number; at: Vec2 | null; byDead: number; back: boolean; again: boolean; sure: boolean }
const LONG = 30 * TICK_HZ

function told(w: Watch): Ending {
  if (w.again) return 'on him'
  if (w.byDead >= 5 * TICK_HZ) return 'by the dead'
  if (w.back) return 'comes back'
  if (Math.abs(w.turned) >= Math.PI) return 'goes round'
  if (w.still >= 8 * TICK_HZ) return 'waits'
  return 'goes'
}

function night(way: string, seed: number, minutes: number): object {
  const open: Watch[] = [], ends: { readonly after: 'bite' | 'fall'; readonly how: Ending; readonly pack: string }[] = []
  const close = (w: Watch): void => { ends.push({ after: w.after, how: told(w), pack: `${w.leg}:${w.pack}` }) }
  let was: BreachAct | null = null
  const nose: [number, string, number, string][] = []
  // R423: rounds in a tail or a foot; those who had one that were one of their pair again; bites of one that had had one; and how long they bled where he could have gone after them.
  // 545: the wheels of the doors below that he turned, the seconds he stood at them, and what came by its bites while he was below at all.
  const hurt = { grazed: 0, back: 0, bit: 0, wheels: 0, wheelSeconds: 0, below: 0 }, belowHow: string[] = []
  let wheelAt = -Infinity
  const watch = (act: BreachAct, events: readonly GameEvent[], tick: number): void => {
    for (const e of events) if (e.kind === 'doorWheel') { wheelAt = tick; hurt.wheelSeconds += 1 / TICK_HZ; if (e.share >= 1) hurt.wheels++ } else if ((e.kind === 'hurt' || e.kind === 'guardSaves') && act.breach.player.underground !== null) {
      const b = act.breach, m = b.rooms?.move, by = typeof e.by === 'number' ? b.actors[e.by]?.kind : e.by
      hurt.below++
      belowHow.push(`${m === undefined ? (b.rooms?.peek !== undefined ? 'under the lid' : 'in the tunnels') : m.kind} by ${by} ${Math.round(distance(e.at, b.player.at))} m, last wheel ${Math.round((tick - wheelAt) / TICK_HZ)} s ago`)
    }
    for (const e of events) if (e.kind === 'grazed') hurt.grazed++; else if ((e.kind === 'hurt' || e.kind === 'guardSaves') && typeof e.by === 'number' && act.breach.actors[e.by]?.grazed !== undefined) hurt.bit++
    if (was !== null && was.level === act.level) for (const a of was.breach.actors) if (a.grazed?.away !== undefined && act.breach.actors[a.id]?.mode !== 'dead' && act.breach.actors[a.id]?.grazed !== undefined && act.breach.actors[a.id]!.grazed!.away === undefined) hurt.back++
    const b = act.breach, leg = act.journey!.leg.kind === 'area' ? act.journey!.leg.area : `road${act.journey!.seen.length}`, you = b.player.at
    if (was !== null && was.level !== act.level) for (const w of open.splice(0)) close(w)
    for (const e of events) if (e.kind === 'prowl' && e.what === 'sniff') { const d = distance(e.at, you); if (d < 60) nose.push([Math.round(tick / TICK_HZ), `${leg}:${e.pack}`, Math.round(d), b.prowl?.find((m) => m.pack === e.pack)?.knows ?? '']) }
    for (const e of events as readonly { readonly kind: string; readonly by?: unknown; readonly actor?: number }[]) {
      const by = e.kind === 'hurt' || e.kind === 'guardSaves' ? e.by : e.kind === 'actorDown' && e.by === 'you' ? e.actor : undefined, a = typeof by === 'number' ? b.actors[by] : undefined
      if (a === undefined || a.pack === null) { if (e.kind === 'reloaded') open.length = 0; continue }
      const pack = a.pack as number, had = open.findIndex((w) => w.pack === pack)
      if (e.kind === 'actorDown' && !b.actors.some((x) => x.pack === a.pack && x.mode !== 'dead')) { if (had >= 0) open.splice(had, 1); continue }
      // Bitten again while it is watched: that is how the last one ended.
      if (had >= 0) { const w = open[had]!; if (e.kind !== 'actorDown' && tick - w.from < 12 * TICK_HZ) w.again = true; if (tick - w.from > TICK_HZ) { close(w); open.splice(had, 1) } else continue }
      open.push({ after: e.kind === 'actorDown' ? 'fall' : 'bite', pack, from: tick, ...(e.kind === 'actorDown' ? { fell: a.at } : {}), leg, far: 0, turned: 0, bearing: null, still: 0, at: null, byDead: 0, back: false, again: false, sure: false })
    }
    for (let i = open.length - 1; i >= 0; i--) {
      const w = open[i]!, near = b.actors.filter((x) => (x.pack as number | null) === w.pack && x.mode !== 'dead').map((x) => ({ x, d: distance(x.at, you) })).sort((p, q) => p.d - q.d)[0]
      if (near === undefined || b.player.underground !== null || b.player.inside !== null) { if (tick - w.from > 6 * TICK_HZ) close(w); open.splice(i, 1); continue }
      if (near.x.mode === 'leap' && tick - w.from > 2 * TICK_HZ && tick - w.from < 12 * TICK_HZ) w.again = true
      w.far = Math.max(w.far, near.d)
      if (w.far >= 12 && near.d <= 9) w.back = true
      if (near.d <= 24) {
        const now = Math.atan2(near.x.at.z - you.z, near.x.at.x - you.x)
        if (w.bearing !== null) w.turned += Math.atan2(Math.sin(now - w.bearing), Math.cos(now - w.bearing))
        w.bearing = now
        w.still = w.at !== null && distance(w.at, near.x.at) < 0.02 ? w.still + 1 : w.still
      } else w.bearing = null
      w.at = near.x.at
      if (w.fell !== undefined && b.actors.some((x) => (x.pack as number | null) === w.pack && x.mode !== 'dead' && distance(x.at, w.fell!) < 4)) w.byDead++
      if (tick - w.from >= LONG) { close(w); open.splice(i, 1) }
    }
    was = act
  }
  const r = playNight(seed, 16, way as Parameters<typeof playNight>[2], minutes, () => {}, undefined, undefined, undefined, watch) as { ended: string | null; hurts: number; again: number; minutes: number; fired: number; hit: number; downAll: number }
  return { way, seed, ended: r.ended, minutes: r.minutes, bites: r.hurts, again: r.again, fired: r.fired, hit: r.hit, down: r.downAll, ...hurt, belowHow, ends, nose }
}

/** The seconds of each stretch in which one pair went on sniffing behind him at the same faintness. */
function sameSniff(nose: readonly (readonly [number, string, number, string])[]): readonly number[] {
  const out: number[] = []
  for (const pack of new Set(nose.map((n) => n[1]))) {
    let from = 0, least = Infinity, most = 0, last = -Infinity, n = 0
    const over = (): void => { if (n >= 3) out.push(last - from) }
    for (const [t, , d] of nose.filter((x) => x[1] === pack)) {
      if (d < 12 || t - last > 30 || Math.max(most, d) - Math.min(least, d) > 8) { over(); from = t; least = Infinity; most = 0; n = 0 }
      last = t; if (d >= 12) { least = Math.min(least, d); most = Math.max(most, d); n++ }
    }
    over()
  }
  return out.filter((s) => s >= 20)
}

const args = process.argv.slice(2)
if (args[0] === '--table') {
  const rows = args.slice(1).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as { way: string; wheels?: number; wheelSeconds?: number; below?: number; belowHow?: string[]; nose?: [number, string, number, string][]; seed: number; bites: number; again: number; fired: number; hit?: number; down?: number; minutes?: number; grazed?: number; back?: number; bit?: number; ended: string | null; ends: { after: string; how: Ending }[] }))
  for (const way of [...new Set(rows.map((r) => r.way))]) {
    const of = rows.filter((r) => r.way === way), n = of.length, sum = (f: (r: (typeof of)[number]) => number): number => of.reduce((s, r) => s + f(r), 0)
    console.log(`${way}, ${n} nights: bites ${(sum((r) => r.bites) / n).toFixed(2)} a night, begins again ${sum((r) => r.again)} times in ${of.filter((r) => r.again > 0).length} nights, shots ${(sum((r) => r.fired) / n).toFixed(1)}, ended other than by the town ${of.filter((r) => r.ended !== 'town' && r.ended !== 'evacuated' && r.ended !== 'escaped').length}`)
    const each = (f: (r: (typeof of)[number]) => number | undefined): string => (sum((r) => f(r) ?? 0) / n).toFixed(2)
    console.log(`  a night: ${each((r) => r.minutes)} minutes, down ${each((r) => r.down)}, a round in a tail or a foot ${each((r) => r.grazed)}, of those one of their pair again ${each((r) => r.back)}, bites by one that had had one ${each((r) => r.bit)}`)
    if (of.some((r) => r.wheels !== undefined)) console.log(`  below: ${each((r) => r.wheels)} wheels turned in ${each((r) => r.wheelSeconds)} seconds, ${each((r) => r.below)} bites`)
    for (const r of of) for (const how of r.belowHow ?? []) console.log(`    island ${r.seed}: ${how}`)
    const same = of.flatMap((r) => (r.nose === undefined ? [] : [...sameSniff(r.nose)])), told = of.filter((r) => r.nose !== undefined).length
    if (told > 0) console.log(`  one sniffs behind him at the same faintness for twenty seconds and more: ${same.length} times in ${told} nights, ${(same.reduce((a, b) => a + b, 0) / told).toFixed(0)} s a night, the longest ${Math.max(0, ...same)} s`)
    for (const after of ['bite', 'fall']) {
      const all = of.flatMap((r) => r.ends.filter((e) => e.after === after)), pairs = of.flatMap((r) => { const l = r.ends.filter((e) => e.after === after); return l.slice(1).map((e, i) => e.how === l[i]!.how) })
      console.log(`  after a ${after} (${all.length}): ${ENDINGS.map((h) => `${h} ${((100 * all.filter((e) => e.how === h).length) / Math.max(1, all.length)).toFixed(0)} %`).join(', ')}; the same as the last one ${((100 * pairs.filter(Boolean).length) / Math.max(1, pairs.length)).toFixed(0)} % of ${pairs.length}`)
    }
  }
} else console.log(JSON.stringify(night(args[0] ?? 'sneak', Number(args[1] ?? 1), Number(args[2] ?? 120))))
