// Usage: node tools/core-zoo.ts [--seeds 1-20] [--jobs 2] [--json out.json]
// Round eleven's tables (the zoo, R148): the three scripted players of 04 section 9 on each seed, with what the
// zoo's new things did in their games. Prints, per player: the day each round's ask was met and how often at the
// first deadline; towers built (each tier) and the guests a day they add at each round's end. Later sections
// (the threat meter, the plots, the move, attention) print where the core has them. Runs on code without towers
// too (guests from scenes are read as the guests a pen draws beyond its stars, novelty and fence), so the same
// command gives the before table on an older commit.
import { fork } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { FB_FENCE, FB_SPECIES, NOVELTY, ROUNDS, STAR_SHARE } from '../src/core/data/frontBack.ts'
import { reading } from '../src/core/frontback/hand.ts'
import { KIND, groundTakes, inParcel, squareCells, type FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import { PLAYERS, type PlayerName } from '../src/core/frontback/players.ts'

interface Game {
  seed: number
  player: PlayerName
  /** Per round: the day its ask was met (null: never), and whether by the first deadline. */
  metDay: (number | null)[]
  first: boolean[]
  /** Tower clicks to the first tier and to the second. */
  towers3: number
  towers5: number
  /** Per round: guests a day from towers (or the old scenes) at the round's end; and the park's guests then. */
  towerGuests: number[]
  guests: number[]
  /** Towers standing at the end that share animals (their bonus cut). */
  shared: number
  /** The build day of the moment for the owner's tower line (park.nearSpot), and its round; null: never. */
  nearDay: number | null
  nearRound: number | null
  /** Per round: the threat meter on each day the round ran (the park the day ran on). */
  threat: number[][]
  /** R148: each plot bought, as [round, day] of the click (null: never). */
  land: ([number, number] | null)[]
  /** Core round thirteen: the round in which the advisor first named each plot (null: never, or code without it). */
  named: (number | null)[]
  /** The parcel's ground taken at each round's end, 0 to 1 (park.ts parcelFull's measure). */
  full: number[]
  /** The round the cut came in (-1: none). */
  cutRound: number
  extra: Record<string, unknown>
}

// Core round thirteen's plot the advisor names, where the code has it.
const landNamedOf = await import('../src/core/frontback/park.ts').then((m) => (m as { landNamed?: (park: FbPark) => { plot: number } | null }).landNamed ?? null)
/** How full the parcel is (park.ts parcelFull, kept here so an older commit prints it too): its ground where no 3 by 3 free square fits. */
function fullOf(park: FbPark): number {
  const ground = (c: number): boolean => inParcel(park, c) && groundTakes(park.terrain[c]!, true)
  const room = new Uint8Array(park.kind.length)
  for (let c = 0; c < park.kind.length; c++) {
    const sq = squareCells(c, 3)
    if (sq && sq.every((q) => ground(q) && park.kind[q] === KIND.free)) for (const q of sq) room[q] = 1
  }
  let all = 0, full = 0
  for (let c = 0; c < park.kind.length; c++) if (ground(c)) { all++; if (!room[c]) full++ }
  return all ? full / all : 0
}

// The threat meter (R148), where the code has it: an older commit runs without its rows.
const threat = await import('../src/core/frontback/threat.ts').then((m) => m.threatOf as (park: FbPark) => number).catch(() => null)

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
const [lo, hi] = arg('seeds', '1-20').split('-').map(Number) as [number, number]
const jobs = Math.max(1, Math.min(4, Number(arg('jobs', '1'))))

/** Guests a day the park's pens draw beyond their plain share: what towers (or scenes, on older code) add. */
function towerGuests(park: FbPark): number {
  const r = reading(park)
  const count = new Map<string, number>()
  let extra = 0
  for (const p of r.pens) {
    const nth = (count.get(p.pen.species) ?? 0) + 1
    count.set(p.pen.species, nth)
    const plain = FB_SPECIES[p.pen.species].crowd * STAR_SHARE[p.stars] * NOVELTY[Math.min(nth, NOVELTY.length) - 1]! * FB_FENCE[p.pen.fence].view
    extra += p.guests - plain
  }
  return Math.round(extra)
}

function summarise(seed: number, player: PlayerName): Game {
  let towers3 = 0, towers5 = 0
  const threatDays: number[][] = ROUNDS.map(() => [])
  const land: ([number, number] | null)[] = [null, null]
  const named: (number | null)[] = [null, null]
  /** The park as each round ended (its last day run), by round. */
  const ends: FbPark[] = []
  const g = playGame(seed, player, (before, action) => {
    const n = landNamedOf?.(before)
    if (n && named[n.plot] === null) named[n.plot] = before.round
    if (action.type === ('land' as never)) land[(before as { bought?: number }).bought ?? 0] = [before.round, before.day + 1]
    if (action.type === ('tower' as never)) (before.pens.find((p) => p.id === (action as { id: number }).id) as { tower?: number } | undefined)?.tower ? towers5++ : towers3++
  }, {
    night: (park) => ({ ending: 'contain', broken: park.pens.map((p) => p.id), fallen: [] }),
    onDay: (park: FbPark) => { if (threat && !(park.attack && park.attack.ending)) threatDays[park.round]!.push(threat(park)) },
  } as Parameters<typeof playGame>[3])
  const record = g.park.record
  const metDay = ROUNDS.map((_, i) => record.find((r) => r.round === i && r.met)?.day ?? null)
  const first = ROUNDS.map((_, i) => record.find((r) => r.round === i)?.firstDeadline ?? false)
  // The parks at each round's end: replay to each round's opening (parkAtRound) and take the one before.
  const towerG: number[] = [], guests: number[] = []
  for (let i = 0; i < ROUNDS.length; i++) {
    const p = i + 1 < ROUNDS.length ? playGame(seed, player, undefined, { stopAtRound: i + 1 }).park : g.cut ?? g.park
    ends.push(p)
    towerG.push(towerGuests(p))
    guests.push(reading(p).guests)
  }
  const towers = (reading(g.park) as unknown as { towers?: readonly { tag: string | null; shared: boolean }[] }).towers ?? []
  const near = (g.park as { nearSpot?: number | null }).nearSpot ?? null
  const extra: Record<string, unknown> = {}
  return {
    seed, player, metDay, first, towers3, towers5, towerGuests: towerG, guests,
    shared: towers.filter((t) => t.shared).length,
    nearDay: near, nearRound: near === null ? null : roundOnDay(g, near),
    threat: threatDays, land, named, full: ends.map(fullOf), cutRound: g.cut?.attack?.round ?? -1,
    extra,
  }
}

/** The round that was running on a build day. */
function roundOnDay(g: ReturnType<typeof playGame>, day: number): number | null {
  return g.phases.find((p) => p.day === day)?.round ?? null
}

function run(from: number, to: number): Game[] {
  const out: Game[] = []
  for (const player of PLAYERS) for (let s = from; s <= to; s++) out.push(summarise(s, player))
  return out
}

if (process.argv.includes('--worker')) {
  process.send!(run(lo, hi))
} else {
  const t0 = performance.now()
  let all: Game[]
  if (jobs === 1) all = run(lo, hi)
  else {
    const size = Math.ceil((hi - lo + 1) / jobs)
    all = (await Promise.all(Array.from({ length: jobs }, (_, k) => {
      const a = lo + k * size, b = Math.min(hi, a + size - 1)
      if (a > b) return Promise.resolve([] as Game[])
      return new Promise<Game[]>((done, fail) => {
        const child = fork(fileURLToPath(import.meta.url), ['--worker', '--seeds', `${a}-${b}`])
        child.on('message', (m) => done(m as Game[]))
        child.on('error', fail)
      })
    }))).flat()
  }
  const by = (p: PlayerName): Game[] => all.filter((x) => x.player === p)
  const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
  const pct = (n: number, d: number): string => (d ? `${Math.round((100 * n) / d)}%` : 'n/a')
  const lines: string[] = []
  const P = (s: string): void => { lines.push(s) }
  const row = (label: string, f: (xs: Game[]) => string): void => P(label.padEnd(52) + PLAYERS.map((p) => f(by(p)).padEnd(18)).join(''))
  P(`The zoo (R148), seeds ${lo}-${hi}, ${((performance.now() - t0) / 1000).toFixed(1)} s on ${jobs} process(es)`)
  P(''.padEnd(52) + PLAYERS.map((p) => p.padEnd(18)).join(''))
  ROUNDS.forEach((r, i) => row(`${r.name}: met on day (mean) / first deadline`, (xs) => {
    const d = xs.map((x) => x.metDay[i]).filter((x): x is number => x !== null)
    return `${d.length ? mean(d).toFixed(1) : '-'} / ${pct(xs.filter((x) => x.first[i]).length, xs.length)}`
  }))
  row('towers built a game: first tier / second', (xs) => `${mean(xs.map((x) => x.towers3)).toFixed(2)} / ${mean(xs.map((x) => x.towers5)).toFixed(2)}`)
  row('games with a tower', (xs) => pct(xs.filter((x) => x.towers3 > 0).length, xs.length))
  row('towers sharing animals at the end (mean)', (xs) => mean(xs.map((x) => x.shared)).toFixed(2))
  ROUNDS.forEach((r, i) => row(`guests from towers at ${r.name}'s end (of all)`, (xs) => `${mean(xs.map((x) => x.towerGuests[i]!)).toFixed(0)} of ${mean(xs.map((x) => x.guests[i]!)).toFixed(0)}`))
  row("the tower line's moment: round 1..6 / never", (xs) => `${ROUNDS.map((_, i) => xs.filter((x) => x.nearRound === i).length).join('/')} / ${xs.filter((x) => x.nearDay === null).length}`)
  P('')
  P('The two plots (R148): games that bought each, and the round and day of the purchase (means)')
  for (const k of [0, 1]) row(`  plot ${k + 1}: bought / in round / on day`, (xs) => {
    const b = xs.map((x) => x.land?.[k]).filter((v): v is [number, number] => !!v)
    return `${pct(b.length, xs.length)} / ${b.length ? mean(b.map((v) => v[0] + 1)).toFixed(1) : '-'} / ${b.length ? mean(b.map((v) => v[1])).toFixed(1) : '-'}`
  })
  for (const k of [0, 1]) row(`  plot ${k + 1}: the advisor names it / in round`, (xs) => {
    if (!landNamedOf) return 'n/a'
    const r = xs.map((x) => x.named[k]).filter((v): v is number => v !== null)
    return `${pct(r.length, xs.length)} / ${r.length ? mean(r.map((v) => v + 1)).toFixed(1) : '-'}`
  })
  for (const i of [0, 1, 2]) row(`  the parcel full at ${ROUNDS[i]!.name}'s end (mean)`, (xs) => `${Math.round(100 * mean(xs.map((x) => x.full[i]!)))}%`)
  if (threat) {
    P('')
    P('The threat meter (R148): its mean on the days each round ran, 0 to 1')
    ROUNDS.forEach((r, i) => row(`  ${r.name}`, (xs) => { const v = xs.flatMap((x) => x.threat[i]!); return v.length ? mean(v).toFixed(2) : '-' }))
    row('  games whose cut round reads highest of all', (xs) => `${xs.filter((x) => x.cutRound >= 0 && Math.max(...x.threat[x.cutRound]!) > Math.max(...x.threat.filter((_, i) => i !== x.cutRound).flat())).length} of ${xs.length}`)
  }
  console.log(lines.join('\n'))
  const json = arg('json', '')
  if (json) writeFileSync(json, JSON.stringify(all))
}
