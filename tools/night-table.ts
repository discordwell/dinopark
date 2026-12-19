// Usage: node tools/night-table.ts [--seeds 1-20] [--jobs 4] [--order-seeds 1-20] [--no-order]
//                                  [--out table.md] [--json rows.json] [--from rows.json] [--title text]
//                                  [--against before.json] [--held 05|published|<switch,...>] [--pull 0.3] [--grounds]
// 05 section 8's table (docs/design/05-night-core.md), played in the real core: the three reference parks
// and the three six-round parks of the dumps (follower 1, optimiser 30, careful 60), each on `--seeds`
// night seeds by the skilled player and the first-timer (tools/night-measure.ts reads every night), and
// the order and the gap on five six-round parks a builder (tools/night-parks.ts). Beside each cell, the
// design's simulation (docs/design/round-3/synthesis/sim.mjs, 100 seeds a row) on the parks 05 was written
// on (research/parks/) and on today's (research/parks-ipo/). `--against` adds what moved since an earlier `--json`
// (05 section 11: each step's check prints these columns before and after). `--jobs` forks that many processes, a park
// to one process so each is built once. `--json` keeps every night's row; `--from` prints from such a file.
// `--pull` plays the band's pull (R134, BAND_05.pull) at that number for this run, set before any park is built.
import { execFileSync, fork } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BAND_05 } from '../src/core/data/frontBack.ts'
import { NIGHT_MEASURE, NIGHT_TARGETS as T } from '../src/core/data/measure.ts'

const R139 = NIGHT_MEASURE.r139
import { measureNight, NIGHT_PLAYERS_MEASURED, type NightPlayer, type NightRow } from './night-measure.ts'
import { heldOfArg, isReference, PUBLISHED_05, nightOn, orderParks, TABLE_PARKS, type ParkName } from './night-parks.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SYNTHESIS = join(ROOT, 'docs/design/round-3/synthesis')

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? (process.argv[i + 1] ?? fallback) : fallback
}
const range = (spec: string): number[] => {
  const [lo, hi = lo] = spec.split('-').map(Number) as [number, number?]
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
}

interface Job {
  readonly park: ParkName
  readonly nightSeed: number
  readonly player: NightPlayer
}

/** A night's row as the table keeps it: the minutes by minute dropped. `hits` is missing from rows kept before R139's column. */
type Kept = Omit<NightRow, 'perMinute' | 'hits' | 'hurts' | 'mends'> & { readonly hits?: NightRow['hits']; readonly hurts?: number; readonly mends?: number }

/** R134: the band's pull for this run, a tool's patch of BAND_05.pull (a number to tune from 0.3 to 0.5); the data table's own unless given. */
const pullArg = process.argv.includes('--pull') ? Number(process.argv[process.argv.indexOf('--pull') + 1]) : null
if (pullArg !== null) {
  if (!(pullArg >= 0 && pullArg <= 1)) throw new Error(`--pull takes a share from 0 to 1, got ${pullArg}`)
  ;(BAND_05 as { pull: number }).pull = pullArg
}

/** Core nine: the night reads the park's grounds (night-parks.ts `nightOn`), until `parkStateOf` carries them. */
const readGrounds = process.argv.includes('--grounds')

/** 05's held decisions for this run (Addendum 12): as published unless `--held` says otherwise. */
const held = heldOfArg(process.argv.includes('--held') ? process.argv[process.argv.indexOf('--held') + 1] : undefined)

function play(jobs: readonly Job[]): Kept[] {
  return jobs.map(({ park, nightSeed, player }) => {
    const { perMinute: _, ...row } = measureNight(park, nightSeed, nightOn(park, nightSeed, held, readGrounds), player)
    return row
  })
}

// ---------------------------------------------------------------- one row: a park and a night player

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? (s[Math.floor((s.length - 1) / 2)] as number) : NaN
}
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)

interface Row {
  readonly park: string
  readonly player: NightPlayer
  readonly nights: number
  readonly lost: number
  readonly min: number
  readonly left: number
  readonly dry: number
  readonly shots: number
  readonly kills: number
  readonly men: number
  readonly cost: number
  readonly pass: number
  readonly dec: number
  readonly idle: number
  readonly gap: number
  readonly first: number
  readonly strikes: number
  readonly darkWalk: number
  readonly darkShots: number
  /** R139, over the row's nights: hits on you or a man, the bare ones, and the median seconds in the frame before one (NaN in rows from before the column). */
  readonly hits: number
  readonly bare: number
  readonly hitFrame: number
  /** Addendum 15 (3): hits taken by the player (a hurt, or a hit with no man left), and the hurts mended before a second hit (means a night). */
  readonly onYou: number
  readonly mended: number
}

function rowOf(park: string, player: NightPlayer, nights: readonly Kept[]): Row {
  const escaped = nights.filter((n) => n.roundsAtShelter !== null)
  return {
    park,
    player,
    nights: nights.length,
    lost: nights.filter((n) => n.lostFirst).length,
    min: median(nights.map((n) => n.minutes)),
    left: median(escaped.map((n) => n.roundsAtShelter as number)),
    dry: nights.filter((n) => n.dry > 0).length,
    shots: median(nights.map((n) => n.shots)),
    kills: median(nights.map((n) => n.kills)),
    men: median(nights.map((n) => n.menLost)),
    cost: mean(nights.map((n) => n.menLost + (n.lostFirst ? NIGHT_MEASURE.lostNightMen : 0))),
    pass: mean(nights.map((n) => (n.packsMet ? n.packsPassed / n.packsMet : 0))),
    dec: median(nights.map((n) => n.decidedShare)),
    idle: mean(nights.map((n) => n.idleShare)),
    gap: median(nights.map((n) => n.quietSeconds)),
    first: median(nights.map((n) => n.firstShot ?? n.minutes * 60)),
    strikes: median(nights.map((n) => n.strikes)),
    darkWalk: mean(nights.map((n) => n.darkWalkShare)),
    darkShots: mean(nights.map((n) => n.darkShotShare)),
    ...r139Of(nights),
  }
}

function r139Of(nights: readonly Kept[]): Pick<Row, 'hits' | 'bare' | 'hitFrame' | 'onYou' | 'mended'> {
  const mended = nights.some((n) => n.mends === undefined) ? NaN : mean(nights.map((n) => n.mends ?? 0))
  if (nights.some((n) => n.hits === undefined)) return { hits: NaN, bare: NaN, hitFrame: NaN, onYou: NaN, mended }
  const hits = nights.flatMap((n) => n.hits ?? [])
  const onYou = mean(nights.map((n) => (n.hits ?? []).filter((h) => h.on !== 'man').length))
  return { hits: hits.length, bare: hits.filter((h) => h.bare).length, hitFrame: hits.length ? median(hits.map((h) => h.frame)) : NaN, onYou, mended }
}

// ---------------------------------------------------------------- 05 section 8's targets, as sim.mjs checks them

/** A row as either source gives it, in sim.mjs's units: lost and dry are nights of `nights`. */
interface Cells {
  readonly park: string
  readonly key: NightPlayer
  readonly nights: number
  readonly lost: number
  readonly min: number
  readonly left: number
  readonly dry: number
  readonly kills: number
  readonly men: number
  readonly pass: number
  readonly dec: number
  readonly idle: number
  readonly gap: number
  readonly first: number
}

interface Target {
  readonly name: string
  readonly head: string
  readonly cell: (r: Cells) => string
  readonly met: (r: Cells) => boolean
}

const pct = (x: number): string => (Number.isFinite(x) ? `${Math.round(100 * x)}%` : '-')
const num = (x: number, d = 0): string => (Number.isFinite(x) ? x.toFixed(d) : '-')
const sk = (r: Cells): boolean => r.key === 'skilled'
const within = (x: number, [lo, hi]: readonly [number, number] | readonly number[]): boolean => x >= (lo as number) && x <= (hi as number)

const TARGETS: readonly Target[] = [
  { name: 'first shot within 120 s', head: `1st shot s (<=${T.firstShotSeconds})`, cell: (r) => num(r.first), met: (r) => r.first <= T.firstShotSeconds },
  { name: 'a decision in 70% of minutes (skilled), 60% (first-timer)', head: 'decision minutes (sk 70%, ft 60%)', cell: (r) => pct(r.dec), met: (r) => r.dec >= T.decidedShare[r.key] },
  { name: 'nothing at stake in 10% of minutes or fewer', head: `idle minutes (<=${pct(T.idleShare)})`, cell: (r) => pct(r.idle), met: (r) => r.idle <= T.idleShare },
  { name: 'no stretch over 90 s with nothing at stake', head: `longest idle s (<=${T.quietSeconds})`, cell: (r) => num(r.gap), met: (r) => r.gap <= T.quietSeconds },
  { name: 'first nights lost: skilled 5, first-timer 20 of 100 or fewer', head: 'first nights lost (sk 5%, ft 20%)', cell: (r) => `${r.lost}/${r.nights}`, met: (r) => r.lost <= Math.round((T.lostOf100[r.key] * r.nights) / 100) },
  {
    name: 'minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35', head: 'minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35)', cell: (r) => num(r.min, 1),
    met: (r) => within(r.min, T.minutes[isReference(r.park) ? 'reference' : 'six'][r.key]),
  },
  {
    name: 'skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights', head: 'sk rounds left (<=4) / ft nights dry (>=half)', cell: (r) => (sk(r) ? num(r.left) : `${r.dry}/${r.nights}`),
    met: (r) => (sk(r) ? r.left <= T.skilledRoundsLeftMost : r.dry >= r.nights * T.firstTimerDryShare),
  },
  { name: 'men lost: skilled 0-1, first-timer 1-2 (the owner, 2026-12-19)', head: 'men lost (sk 0-1, ft 1-2)', cell: (r) => num(r.men), met: (r) => within(r.men, T.menLost[r.key]) },
  { name: 'skilled passes 25-80% of the packs it meets', head: 'packs passed (sk 25-80%)', cell: (r) => pct(r.pass), met: (r) => !sk(r) || within(r.pass, T.skilledPassed) },
  { name: 'kills: skilled 6 or more, first-timer 3 or more', head: 'kills (sk 6, ft 3)', cell: (r) => num(r.kills), met: (r) => r.kills >= T.kills[r.key] },
]

const cellsOf = (r: Row): Cells => ({ ...r, key: r.player })

// ---------------------------------------------------------------- the simulation's rows

interface SimRun {
  readonly label: string
  readonly rows: readonly Cells[]
  readonly met: string
  readonly missed: readonly string[]
  readonly order: string
  readonly two: string
}

/** sim.mjs's printed table and its lines after, read back (it prints; nothing in it changed but the parks' folder). */
function sim(label: string, parks: string | null): SimRun {
  const out = execFileSync('node', ['sim.mjs', ...(parks === null ? [] : ['--parks', parks])], { cwd: SYNTHESIS, encoding: 'utf8', maxBuffer: 1 << 26 })
  const lines = out.split('\n')
  const head = lines.findIndex((l) => l.startsWith('park ') && l.includes(' player '))
  const rows: Cells[] = []
  for (const l of lines.slice(head + 1)) {
    const c = l.trim().split(/\s+/)
    if (c.length < 19) break
    const [park, a] = c as [string, string]
    const k = c.slice(2)
    const v = (i: number): number => Number(String(k[i]).replace('%', '')) / (String(k[i]).endsWith('%') ? 100 : 1)
    // jobs tour rapt rds lost min left dry shots kills men pass dec idle gap 1st big
    rows.push({ park, key: a === 'skilled' ? 'skilled' : 'firstTimer', nights: 100, lost: v(4), min: v(5), left: v(6), dry: v(7), kills: v(9), men: v(10), pass: v(11), dec: v(12), idle: v(13), gap: v(14), first: v(15) })
  }
  const met = lines.find((l) => l.startsWith('Targets'))?.replace(/^Targets \(05 section 8\): /, '').replace(/ met\.$/, '') ?? '?'
  const at = lines.findIndex((l) => l.startsWith('Missed:'))
  return {
    label,
    rows,
    met,
    missed: at < 0 ? [] : lines.slice(at + 1).filter((l) => l.startsWith('  ')).map((l) => l.trim()),
    order: lines.find((l) => l.startsWith('Order kept'))?.replace(/^Order kept /, '') ?? '?',
    two: lines.find((l) => l.startsWith('Two nights'))?.replace(/^Two nights /, '') ?? '?',
  }
}

// ---------------------------------------------------------------- the table

const playerName = (p: NightPlayer): string => (p === 'skilled' ? 'skilled' : 'first-timer')

function report(nights: readonly Kept[], seeds: readonly number[], sims: readonly SimRun[], title: string, seconds: number | null): string {
  const out: string[] = []
  const rows = TABLE_PARKS.flatMap((park) => NIGHT_PLAYERS_MEASURED.map((player) => rowOf(park, player, nights.filter((n) => n.park === park && n.player === player))))
  out.push(`# ${title}`, '')
  const on = Object.entries(held).filter(([, v]) => v).map(([k]) => k)
  const published = Object.entries(PUBLISHED_05).every(([k, v]) => held[k as keyof typeof held] === v)
  out.push(`05's held decisions (Addendum 12, 14): ${on.length ? `on: ${on.join(', ')}` : 'every switch off'}${published ? ' (as published since the owner\'s ruling of 2026-12-19)' : ''}. The band's pull (R134): ${BAND_05.pull}${pullArg === null ? '' : ' (--pull)'}.${readGrounds ? ' The night reads the park\'s grounds (--grounds).' : ''}`, '')
  out.push(`Printed by \`node tools/night-table.ts\` (${nights.length} nights${seconds === null ? '' : `, ${Math.round(seconds / 60)} min`}): each row is a park played on night seeds ${seeds[0]}-${seeds.at(-1)} by one night player; each cell is`)
  out.push(`the real core's number, \`met\` or \`miss\` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks`)
  out.push('(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).', '')
  const metCount = rows.reduce((s, r) => s + TARGETS.filter((t) => t.met(cellsOf(r))).length, 0)
  out.push(`The core meets **${metCount} of ${rows.length * TARGETS.length}** row targets. ${sims.map((s) => `The sim on ${s.label} meets ${s.met} (its 120 row targets and 7 for the order, the gap and two nights).`).join(' ')}`, '')
  out.push(`| park | player | ${TARGETS.map((t) => t.head).join(' | ')} |`)
  out.push(`|---|---|${TARGETS.map(() => '---').join('|')}|`)
  for (const r of rows) {
    const c = cellsOf(r)
    const simCells = (t: Target): string => sims.map((s) => {
      const x = s.rows.find((y) => y.park === r.park && y.key === r.player)
      return x ? t.cell(x) : '-'
    }).join(' / ')
    out.push(`| ${r.park} | ${playerName(r.player)} | ${TARGETS.map((t) => `${t.cell(c)} ${t.met(c) ? 'met' : '**miss**'} (${simCells(t)})`).join(' | ')} |`)
  }
  out.push('')
  out.push('The core\'s other columns, the same rows (medians; shares are means): shots; the big one\'s strikes (strikeStart: rule 8\'s charge since gameplay fourteen, the strike by cells walked before it);')
  out.push('the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (off every job\'s lamps, which burn all night since 05 step 5: the lit path and dark lane of step 2 are not built);')
  out.push(`R139: the hits on you or a man over the row's nights, the bare ones (in the frame under ${R139.frameSeconds} s of the ${R139.windowSeconds} s before, by tools/actors/frame.ts as strikes.ts reads it, and no \`tell\` ${R139.tellLeadSeconds} s or more before), the median seconds in the frame before a hit; Addendum 15: the hits on you a night (a hurt, or a hit with no man left) and the hurts mended a night (a station or a quiet minute) before a second hit came.`, '')
  out.push('| park | player | shots | strikes | cost | dark walk | dark shots | R139 hits | bare | s in frame | on you a night | mended a night |', '|---|---|---|---|---|---|---|---|---|---|---|---|')
  for (const r of rows) out.push(`| ${r.park} | ${playerName(r.player)} | ${num(r.shots)} | ${num(r.strikes)} | ${num(r.cost, 2)} | ${pct(r.darkWalk)} | ${pct(r.darkShots)} | ${num(r.hits)} | ${num(r.bare)} | ${num(r.hitFrame, 2)} | ${num(r.onYou, 2)} | ${num(r.mended, 2)} |`)
  out.push('')

  // The order and the gap on five six-round parks a builder.
  const six = [...new Set(nights.map((n) => n.park).filter((p) => !isReference(p)))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  if (six.some((p) => !TABLE_PARKS.includes(p as ParkName))) {
    const builders = ['careful', 'follower', 'optimiser'] as const
    const cost = (player: NightPlayer, builder: string): number => mean(six.filter((p) => p.startsWith(`six-${builder}-`)).map((p) => rowOf(p, player, nights.filter((n) => n.park === p && n.player === player)).cost))
    out.push(`**The order and the gap** (five parks a builder: ${builders.map((b) => six.filter((p) => p.startsWith(`six-${b}-`)).map((p) => p.replace('six-', '')).join(', ')).join('; ')}; cost = men lost + 4 a lost first night, mean):`, '')
    for (const player of NIGHT_PLAYERS_MEASURED) {
      const costs = builders.map((b) => cost(player, b))
      const [careful, ...rest] = costs as [number, number, number]
      const order = rest.every((c) => careful <= c + T.orderSlack)
      const span = Math.max(...costs) - Math.min(...costs)
      out.push(`- ${playerName(player)}: careful ${num(careful, 2)}, follower ${num(costs[1] as number, 2)}, optimiser ${num(costs[2] as number, 2)}: the order ${order ? 'met' : '**miss**'}` +
        (player === 'firstTimer' ? `; the gap ${num(span, 2)} ${span <= T.gapMost ? 'met' : '**miss**'} (2.0 or less)` : ''))
    }
    out.push(`- the sim: ${sims.map((s) => `${s.label}: ${s.order}`).join('; ')}`, '')
  }
  const ref = rows.filter((r) => isReference(r.park) && r.player === 'skilled')
  const pairs = ref.flatMap((a, i) => ref.slice(i + 1).map((b) => [a, b] as const))
  out.push(`**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): ${ref.map((r) => `${r.park} walk ${pct(r.darkWalk)}, shots ${pct(r.darkShots)}`).join('; ')}. ` +
    pairs.map(([a, b]) => `${a.park}/${b.park} ${Math.abs(a.darkWalk - b.darkWalk) >= T.twoNights || Math.abs(a.darkShots - b.darkShots) >= T.twoNights ? 'met' : '**miss**'}`).join(', ') + '.')
  out.push(`The sim: ${sims.map((s) => `${s.label}: ${s.two}`).join('; ')}`, '')
  if (sims.length === 2) {
    const [old, now] = sims as [SimRun, SimRun]
    const newly = now.missed.filter((m) => !old.missed.includes(m))
    const healed = old.missed.filter((m) => !now.missed.includes(m))
    out.push(`**The simulation on today's parks** misses ${newly.length} target${newly.length === 1 ? '' : 's'} it met on 05's: ${newly.join('; ') || 'none'}. It now meets ${healed.length} it missed: ${healed.join('; ') || 'none'}.`, '')
  }
  return out.join('\n')
}

/** What moved between two runs of the table: each row target whose cell changed, and each met or missed anew. */
function moved(before: readonly Kept[], after: readonly Kept[]): string {
  const out: string[] = ['## What moved', '']
  for (const park of TABLE_PARKS)
    for (const player of NIGHT_PLAYERS_MEASURED) {
      const a = cellsOf(rowOf(park, player, before.filter((n) => n.park === park && n.player === player)))
      const b = cellsOf(rowOf(park, player, after.filter((n) => n.park === park && n.player === player)))
      const cells = TARGETS.filter((t) => t.cell(a) !== t.cell(b)).map((t) => {
        const turn = t.met(a) === t.met(b) ? '' : t.met(b) ? ', **newly met**' : ', **newly missed**'
        return `${t.head.replace(/ \([^()]*\)/g, '')} ${t.cell(a)} -> ${t.cell(b)}${turn}`
      })
      if (cells.length) out.push(`- ${park} ${playerName(player)}: ${cells.join('; ')}`)
    }
  if (out.length === 2) out.push('Nothing moved.')
  return out.join('\n')
}

// ---------------------------------------------------------------- run

const seeds = range(arg('seeds', `1-${NIGHT_MEASURE.nightSeeds}`))
const orderSeeds = range(arg('order-seeds', `1-${NIGHT_MEASURE.nightSeeds}`))
const jobsN = Math.max(1, Number(arg('jobs', '1')))
const parks: ParkName[] = process.argv.includes('--no-order') ? [...TABLE_PARKS] : [...new Set([...TABLE_PARKS, ...orderParks()])]
const jobs: Job[] = parks.flatMap((park) => (TABLE_PARKS.includes(park) ? seeds : orderSeeds).flatMap((nightSeed) => NIGHT_PLAYERS_MEASURED.map((player) => ({ park, nightSeed, player }))))

if (process.send) {
  process.on('message', (part: Job[]) => {
    // Exit once the rows are handed over: an exit straight after send can drop a large message.
    process.send!(play(part), () => process.exit(0))
  })
} else {
  const started = Date.now()
  let nights: Kept[]
  const from = arg('from', '')
  if (from) nights = JSON.parse(readFileSync(from, 'utf8')) as Kept[]
  else if (jobsN === 1) nights = play(jobs)
  else {
    // A park to one process, the parks dealt largest first to the least loaded, so each park is built once.
    const load = Array.from({ length: jobsN }, () => ({ jobs: [] as Job[] }))
    for (const park of parks) {
      const mine = jobs.filter((j) => j.park === park)
      load.reduce((a, b) => (a.jobs.length <= b.jobs.length ? a : b)).jobs.push(...mine)
    }
    const self = fileURLToPath(import.meta.url)
    const parts = await Promise.all(load.filter((l) => l.jobs.length).map((l) => new Promise<Kept[]>((resolve, reject) => {
      const child = fork(self, process.argv.slice(2))
      child.once('message', (rows) => resolve(rows as Kept[]))
      child.once('error', reject)
      child.once('exit', (code) => reject(new Error(`a table process exited ${code} before its rows came`)))
      child.send(l.jobs)
    })))
    nights = parts.flat()
  }
  /** Writes a file, its folder made first (a git-ignored folder is not on a worker's fresh checkout). */
  const write = (file: string, text: string): void => {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
  const json = arg('json', '')
  if (json) write(json, JSON.stringify(nights))
  const sims = process.argv.includes('--no-sim') ? [] : [sim("05's parks", null), sim("today's parks", '../research/parks-ipo')]
  const against = arg('against', '')
  const text = report(nights, seeds, sims, arg('title', "05 section 8's table in the core"), from ? null : (Date.now() - started) / 1000) +
    (against ? `\n\n${moved(JSON.parse(readFileSync(against, 'utf8')) as Kept[], nights)}` : '')
  const out = arg('out', '')
  if (out) write(out, `${text}\n`)
  console.log(text)
}
