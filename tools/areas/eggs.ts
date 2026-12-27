// How often a player is called to the eggs, and what it costs him not to look (R393): scripted islands that breed toward an animal they drew, on the same seeds, one telling the
// nurse nothing and the others, from day 8 on, what they look for.
//   node tools/areas/eggs.ts [seeds 1-20] [days 30] [player sensible] [--at=3]     as many processes at once as `at` says
import { spawn } from 'node:child_process'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { NOTHING, callOf, calls, reasonFor, type LooksFor } from '../../src/core/areas/looksFor.ts'
import type { Clutch, Isle } from '../../src/core/areas/state.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'

const FROM = 8
/** What each of them tells her: nothing; what he drew; that with what the board asks for, a colour and the small ones; none for now. */
const TELLS: Readonly<Record<string, LooksFor | null>> = {
  'every clutch': null,
  'what he drew': { ...NOTHING, drawn: true, homes: true },
  'and the letters, violet, small': { ...NOTHING, drawn: true, letters: true, coats: ['slate'], sizes: ['small'], homes: true },
  'none for now': { ...NOTHING, homes: true },
}
interface Row { readonly laid: number; readonly called: number; readonly days: number; readonly most: number; readonly why: Readonly<Record<string, number>>; readonly wanted: number; readonly lost: number; readonly raised: number; readonly got: readonly number[]; readonly aDay: number; readonly guests: number; readonly orders: number }

const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), at = Number(process.argv.find((x) => x.startsWith('--at='))?.slice(5) ?? 3)
const [a, b] = (args[0] ?? '1-20').split('-').map(Number) as [number, number?], days = Number(args[1] ?? 30), player = (args[2] ?? 'sensible') as IslePlayer

function rowOf(seed: number, tells: string): Row {
  const looks = TELLS[tells]!, seen = new Set<string>(), aDay = new Map<number, number>(), why: Record<string, number> = {}
  let laid = 0, called = 0, wanted = 0, lost = 0, was: { isle: Isle; all: Map<string, Clutch> } | null = null
  const lie = (isle: Isle): Map<string, Clutch> => new Map(isle.areas.flatMap((x) => (x.brood?.clutches ?? []).map((c) => [`${x.id}:${c.key}`, c] as const)))
  const g = playIsle(seed, landingZoo(seed), player, days, { breeds: 'goal', ...(looks ? { tells: { day: FROM, looks } } : {}), onTick(r) {
    if (r.isle.areas === was?.isle.areas) return
    const all = lie(r.isle)
    if (r.isle.day >= FROM) {
      for (const [key, c] of all) if (!seen.has(key)) {
        seen.add(key)
        laid++
        if (!calls(r.isle, c)) continue
        called++
        aDay.set(r.isle.day, (aDay.get(r.isle.day) ?? 0) + 1)
        const w = callOf(r.isle, c)?.why.kind ?? 'every'
        why[w] = (why[w] ?? 0) + 1
      }
      // A clutch that is gone: whether one he had said he wanted went with it, and nobody of it was raised.
      if (was && looks) for (const [key, c] of was.all) if (!all.has(key) && !c.settled) {
        const has = c.eggs.filter((_, i) => reasonFor(was!.isle, c, i)).length
        wanted += has > 0 ? 1 : 0
        if (has > 0 && !r.isle.bred.kin.some((k) => k.of?.[0] === c.of[0] && k.of[1] === c.of[1] && k.born >= r.isle.day)) lost++
      }
    }
    was = { isle: r.isle, all }
  } })
  const last = g.rows.slice(-5)
  return { laid, called, days: days - FROM, most: Math.max(0, ...aDay.values()), why, wanted, lost, raised: g.isle.bred.kin.filter((k) => k.of && k.born > FROM).length, got: g.happened.filter((h) => h.kind === 'got').map((h) => h.tick / DAY_TICKS), aDay: last.reduce((n, r) => n + r.inM - r.outM, 0) / last.length, guests: g.isle.guests, orders: g.isle.bred.filled }
}

if (process.argv.includes('--one')) console.log(JSON.stringify(rowOf(a, args[3]!)))
else {
  const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), jobs = seeds.flatMap((seed) => Object.keys(TELLS).map((tells) => ({ seed, tells }))), rows: { tells: string; r: Row }[] = []
  const one = (seed: number, tells: string): Promise<Row> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, String(seed), String(days), player, tells, '--one'], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    p.stdout.on('data', (d) => { out += d })
    p.on('close', (code) => (code === 0 ? done(JSON.parse(out) as Row) : fail(new Error(`seed ${seed}, ${tells}: exit ${code}`))))
  })
  let next = 0
  await Promise.all(Array.from({ length: at }, async () => { for (let i = next++; i < jobs.length; i = next++) { const j = jobs[i]!; rows.push({ tells: j.tells, r: await one(j.seed, j.tells) }) } }))
  const mean = (v: readonly number[]): number => v.reduce((n, x) => n + x, 0) / Math.max(1, v.length), median = (v: readonly number[]): number => [...v].sort((x, y) => x - y)[v.length >> 1] ?? NaN
  console.log(`${player}, seeds ${seeds[0]} to ${seeds.at(-1)}, day ${FROM} to ${days}\n| told her | clutches a day | called a day (least to most) | most in one day | why | with what he wants, not looked at | of them lost | raised | his own by day | $M a day at the end | guests | orders |\n|---|---|---|---|---|---|---|---|---|---|---|---|`)
  for (const tells of Object.keys(TELLS)) {
    const v = rows.filter((x) => x.tells === tells).map((x) => x.r), per = v.map((r) => r.called / r.days), why: Record<string, number> = {}
    for (const r of v) for (const [k, n] of Object.entries(r.why)) why[k] = (why[k] ?? 0) + n
    const firsts = v.flatMap((r) => r.got.slice(0, 1))
    console.log(`| ${tells} | ${mean(v.map((r) => r.laid / r.days)).toFixed(2)} | ${mean(per).toFixed(2)} (${Math.min(...per).toFixed(2)} to ${Math.max(...per).toFixed(2)}) | ${Math.max(...v.map((r) => r.most))} | ${Object.entries(why).map(([k, n]) => `${k} ${n}`).join(', ')} | ${v.reduce((n, r) => n + r.wanted, 0)} | ${v.reduce((n, r) => n + r.lost, 0)} | ${mean(v.map((r) => r.raised)).toFixed(1)} | ${firsts.length} of ${v.length}, ${median(firsts).toFixed(1)}; ${mean(v.map((r) => r.got.length)).toFixed(1)} each | ${median(v.map((r) => r.aDay)).toFixed(1)} | ${median(v.map((r) => r.guests))} | ${mean(v.map((r) => r.orders)).toFixed(1)} |`)
  }
}
