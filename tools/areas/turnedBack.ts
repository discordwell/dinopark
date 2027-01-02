/**
 * Who comes for an animal and turns back before he has seen it, and what the park takes with it (2027-01-02: whoever was given a place at a rail beyond his legs went home, though he could have looked from the front):
 *   node tools/areas/turnedBack.ts make DIR [--zoos=1-12] [--isles=1-12]      plays them to two ages each and keeps them in DIR: the same games for every version of the rules
 *   node tools/areas/turnedBack.ts count DIR OUT.json [--games=boat-in/games]     each goes on for three months with nobody building; the last two are counted. With --games a player's kept games as well
 *   node tools/areas/turnedBack.ts table BEFORE.json AFTER.json               the two side by side, in Markdown
 *   node tools/areas/turnedBack.ts worth DIR OUT.json                         the same games, each once as it is and once with a walk round one more pen, a gondola, an arch more (--only=arch: that alone): guests and takings a month; and
 *   node tools/areas/turnedBack.ts worths BEFORE.json AFTER.json               the means of both, in Markdown
 * Every game is a process of its own, as many at once as there are cores (--jobs=8).
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { areaAct } from '../../src/core/areas/acts.ts'
import { crossingsOn } from '../../src/core/areas/crossings.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { lent } from '../../src/core/areas/site.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { SQUARE_CELLS } from '../../src/core/data/squares.ts'
import { act } from '../../src/core/frontback/actions.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { H, KIND, N, W, isPath, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import { createRng } from '../../src/core/rng.ts'
import { setPark } from '../../src/core/running/rounds.ts'
import { blockOf } from '../../src/core/squares/zones.ts'
import type { IsleRun } from '../../src/core/areas/run.ts'
import { tickIsle } from '../../src/core/areas/run.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { encodeIsle, openIsle } from '../../src/core/keep/isleKeep.ts'
import { keepZoo, openZoo, type ZooKept } from '../../src/core/keep/zooKeep.ts'
import { MONTH_TICKS } from '../../src/core/running/clock.ts'
import { playRunning } from '../../src/core/running/play.ts'
import type { DayTally, Run } from '../../src/core/running/state.ts'
import { tickRun } from '../../src/core/running/step.ts'
import { keptGame, keptNames } from './keptGames.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const [does = 'count', dir = '', to = ''] = args.filter((a) => !a.startsWith('--')), span = (t: string): number[] => { const [a, b = a] = t.split('-').map(Number) as [number, number?]; return Array.from({ length: b! - a! + 1 }, (_, i) => a! + i) }
/** Months: a zoo as it grows and the last months before it moves; an island when its first rails are laid and when it is full. */
const AGES = { zoo: [4, 7], isle: [8, 18] } as const

type Where = keyof typeof AGES
/** Guests a month: who came for something, who saw what he came for or something else, who turned back from it and why; and $M it took. */
interface Count { readonly name: string; readonly where: Where; readonly age: string; readonly guests: number; readonly far: number; readonly full: number; readonly shut: number; readonly looked: number; readonly takenM: number; /** Those too far, pens and rides apart. */ readonly farPens: number }

const sum = (days: readonly DayTally[], isPen: (id: number) => boolean): Pick<Count, 'guests' | 'far' | 'full' | 'shut' | 'looked' | 'farPens'> => {
  const n = { guests: 0, far: 0, full: 0, shut: 0, looked: 0, farPens: 0 }
  for (const d of days) { n.guests += d.guests; for (const [id, p] of d.pens) { n.far += p.gaveUp.far; n.full += p.gaveUp.full; n.shut += p.gaveUp.shut; n.looked += p.looked; if (isPen(id)) n.farPens += p.gaveUp.far } }
  return n
}
function zooGoesOn(run: Run, months = 3): DayTally[] {
  const days: DayTally[] = [], until = run.tick + months * MONTH_TICKS
  let was = run.today
  while (run.tick < until && run.stage !== 'moved') {
    tickRun(run)
    // Nobody sits at the control screen: what gets out is back at once, and the month goes on.
    if (run.escape) run.escape = null
    if (run.today !== was) { days.push(was); was = run.today }
  }
  return days.slice(-2)
}
function isleGoesOn(r: IsleRun, months = 3): { readonly days: DayTally[]; readonly inM: number } {
  const days: DayTally[][] = [], ins: number[] = []
  let was = new Map([...r.walks].map(([id, w]) => [id, w.run.today])), inM = r.inM
  const until = r.tick + months * MONTH_TICKS
  while (r.tick < until) {
    r.escape = null
    tickIsle(r)
    const turned = [...r.walks].some(([id, w]) => was.has(id) && was.get(id) !== w.run.today)
    if (turned) { days.push([...was.values()]); ins.push(inM); was = new Map([...r.walks].map(([id, w]) => [id, w.run.today])) }
    inM = r.inM
  }
  return { days: days.slice(-2).flat(), inM: ins.slice(-2).reduce((n, x) => n + x, 0) }
}
/** `more`: what is built before it goes on. */
function count(name: string, where: Where, age: string, text: string, more: More = 'nothing'): Count | null {
  if (where === 'zoo') {
    const { run } = openZoo(JSON.parse(text) as ZooKept)!
    if (more !== 'nothing') { const with_ = more === 'arch' ? null : builtIn(run.park, more, run.seed); if (!with_) return null; setPark(run, { ...with_, cashM: run.park.cashM }) }
    const days = zooGoesOn(run)
    return halved({ name, where, age, ...sum(days, (id) => run.park.pens.some((p) => p.id === id)), takenM: days.reduce((n, d) => n + d.takenM, 0) }, Math.max(1, days.length))
  }
  const { run } = openIsle(text)!
  if (more !== 'nothing') { const with_ = builtOn(run.isle, more); if (!with_) return null; run.isle = { ...with_, cashM: run.isle.cashM } }
  const { days, inM } = isleGoesOn(run), pens = new Set(run.isle.areas.flatMap((a) => a.site.pens.map((p) => p.id)))
  return halved({ name, where, age, ...sum(days, (id) => pens.has(id)), takenM: inM }, 2)
}
const halved = (c: Count, by: number): Count => ({ ...c, guests: c.guests / by, far: c.far / by, full: c.full / by, shut: c.shut / by, looked: c.looked / by, farPens: c.farPens / by, takenM: c.takenM / by })

// ---------------------------------------------------------------- what a thing more is worth
const THINGS = ['nothing', 'round', 'gondola', 'arch'] as const
type More = (typeof THINGS)[number]
/** A walk all round for the first two pens that have none, or a gondola as a good player lays it, and open; null where there is no room for it. */
function builtIn(park: FbPark, more: 'round' | 'gondola', seed: number): FbPark | null {
  let now: FbPark = { ...park, cashM: 1e4 }, n = 0
  if (more === 'gondola') {
    const a = goodLine(now, createRng(seed).fork('worth'), 40), out = a && act(now, a.type === 'line' && a.do === 'lay' ? { ...a, set: { open: true } } : a)
    return out?.ok ? out.park : null
  }
  for (const p of reading(park).pens) {
    if (n === 2 || p.allRound || !p.seen) continue
    const out = act(now, { type: 'round', id: p.pen.id })
    if (out.ok && reading(out.park).pens.find((q) => q.pen.id === p.pen.id)?.allRound) { now = out.park; n++ }
  }
  return n ? now : null
}
/** The same on the island, in the zone with most pens; or a second arch between two zones that have one. */
function builtOn(isle: Isle, more: Exclude<More, 'nothing'>): Isle | null {
  const rich: Isle = { ...isle, cashM: 1e4 }
  if (more === 'arch') return secondArch(rich)
  for (const a of [...isle.areas].sort((p, q) => q.site.pens.length - p.site.pens.length)) {
    if (more === 'gondola') {
      const g = goodLine({ ...lent(a), cashM: 1e4 }, createRng(isle.seed).fork('worth'), 40), out = g?.type === 'line' && g.do === 'lay' ? areaAct(rich, { do: 'site', area: a.id, action: { ...g, set: { open: true } } }) : null
      if (out?.ok) return out.isle
      continue
    }
    let now = rich, n = 0
    for (const p of reading(lent(a)).pens) { if (n === 2 || p.allRound || !p.seen) continue; const out = areaAct(now, { do: 'site', area: a.id, action: { type: 'round', id: p.pen.id } }); if (out.ok) { now = out.isle; n++ } }
    if (n) return now
  }
  return null
}
function secondArch(isle: Isle): Isle | null {
  // From the walks over free ground: the square before each, and how far.
  const flood = (site: FbPark): { readonly back: Int32Array; readonly far: Int32Array } => {
    const back = new Int32Array(N).fill(-1), far = new Int32Array(N).fill(-1), queue = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(site.kind[c]!))
    for (const c of queue) far[c] = 0
    for (const c of queue) for (const d of [xOf(c) > 0 ? -1 : 0, xOf(c) < W - 1 ? 1 : 0, yOf(c) > 0 ? -W : 0, yOf(c) < H - 1 ? W : 0]) { const n = c + d; if (d && far[n] === -1 && site.kind[n] === KIND.free && site.terrain[n] !== 'water' && site.terrain[n] !== 'ridge') { far[n] = far[c]! + 1; back[n] = c; queue.push(n) } }
    return { back, far }
  }
  const of = new Map(isle.areas.map((a) => [a.id, flood(lent(a))])), way = (id: string, c: number): number[] => { const f = of.get(id as Isle['areas'][number]['id'])!, out: number[] = []; for (let at = c; f.far[at]! > 0; at = f.back[at]!) out.push(at); return out }
  const ways: { readonly acts: readonly (readonly [Isle['areas'][number]['id'], number[]])[]; readonly long: number; readonly off: number }[] = []
  for (const arch of crossingsOn(isle)) {
    const [p, q] = [blockOf(arch.a.id), blockOf(arch.b.id)], [a, b] = [of.get(arch.a.id)!, of.get(arch.b.id)!]
    // Along the same line, and not beside the one there is: walks side by side cross by one arch.
    for (let k = 0; k < (arch.down ? W : H); k++) {
      const here = arch.down ? Math.floor(arch.a.cell / W) * W + k : k * W + (arch.a.cell % W), x = xOf(here) + (arch.down ? 0 : 1) + (p.x - q.x) * SQUARE_CELLS, y = yOf(here) + (arch.down ? 1 : 0) + (p.y - q.y) * SQUARE_CELLS, there = x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x, off = Math.abs(k - (arch.down ? xOf(arch.a.cell) : yOf(arch.a.cell)))
      if (there < 0 || off < 3 || a.far[here]! < 0 || b.far[there]! < 0) continue
      const long = a.far[here]! + b.far[there]!
      if (long > 0 && long <= 14) ways.push({ acts: [[arch.a.id, way(arch.a.id, here)], [arch.b.id, way(arch.b.id, there)]], long, off })
    }
  }
  // The one farthest from the arch there is, that a walk can be laid to.
  for (const w of ways.sort((p, q) => q.off - p.off || p.long - q.long)) {
    let now: Isle | null = isle
    for (const [area, put] of w.acts) if (now && put.length) { const out = areaAct(now, { do: 'site', area, action: { type: 'walk', put, take: [] } }); now = out.ok ? out.isle : null }
    if (now && crossingsOn(now).length > crossingsOn(isle).length) return now
  }
  return null
}

/** Each in a process of its own. */
async function each<T>(what: readonly (readonly string[])[]): Promise<T[]> {
  const out: T[] = [], waiting = what.map((w, i) => ({ w, i }))
  await Promise.all(Array.from({ length: Number(flag('jobs', String(availableParallelism()))) }, async () => {
    for (let n = waiting.shift(); n; n = waiting.shift()) {
      const { w, i } = n
      await new Promise<void>((done) => {
        const p = spawn(process.execPath, [import.meta.filename, 'one', ...w], { stdio: ['ignore', 'pipe', 'inherit'] })
        let got = ''
        p.stdout.on('data', (d) => { got += String(d) })
        p.on('close', (code) => { if (code === 0) out[i] = JSON.parse(got.split('\n').find((l) => l.startsWith('@@'))!.slice(2)) as T; else console.error(`${w.join(' ')}: exit ${code}`); done() })
      })
    }
  }))
  return out.filter((x) => x !== undefined)
}
const says = (x: unknown): void => { process.stdout.write(`\n@@${JSON.stringify(x)}\n`) }
const fileOf = (where: Where, seed: number, age: number): string => join(dir, `${where}-${seed}-${age}.json`)

/** A game that lies there, or one a player has kept; gone on with from where it stands. */
function asked(at: string, name?: string): (more: More) => Count | null {
  const game = name ? keptGame(at, name) : null, [, where, , age] = /(zoo|isle)-(\d+)-(\d+)\.json$/.exec(at) ?? []
  return (more) => (game ? count(game.name, game.where === 'zoos' ? 'zoo' : 'isle', 'kept', game.text, more) : count(at.split('/').at(-1)!.replace('.json', ''), where as Where, age!, readFileSync(at, 'utf8'), more))
}
interface Worth { readonly name: string; readonly where: Where; readonly more: More; readonly guests: number; readonly takenM: number; readonly far: number }

if (does === 'one') {
  const [, what, a, b, c] = args as [string, string, string, string, string]
  if (what === 'make') {
    const [where, seed, age] = [a as Where, Number(b), Number(c)], at = args[5]!, file = join(at, `${where}-${seed}-${age}.json`)
    if (!existsSync(file)) writeFileSync(file, where === 'zoo' ? JSON.stringify(keepZoo({ run: playRunning(seed, 'careful', { days: age, leaves: true, answers: 'closed', keepers: 'tunnel' }).run, entries: null })) : encodeIsle({ run: playIsle(seed, landingZoo(seed), 'squares', age, { keepers: 'tunnel' }).run }, 0))
    says(file)
  } else if (what === 'count') {
    says(asked(a, b)('nothing'))
  } else if (what === 'worth') {
    const it = asked(a, b), was = it('nothing')!
    says(THINGS.slice(1).filter((t) => !c || t === c).flatMap((more) => { const now = it(more); return now ? [{ name: was.name, where: was.where, more, guests: now.guests - was.guests, takenM: now.takenM - was.takenM, far: now.far - was.far }] : [] }))
  }
} else if (does === 'make') {
  mkdirSync(dir, { recursive: true })
  const all = ([['zoo', span(flag('zoos', '1-12'))], ['isle', span(flag('isles', '1-12'))]] as const).flatMap(([where, seeds]) => [...AGES[where]].reverse().flatMap((age) => seeds.map((s) => ['make', where, String(s), String(age), dir])))
  console.log(`${(await each(all)).length} of ${all.length} games lie in ${dir}; ${fileOf('zoo', 1, 6)} is one`)
} else if (does === 'count' || does === 'worth') {
  const games = flag('games', ''), rows = (await each<Count | readonly Worth[]>([...readdirSync(dir).filter((f) => /^(zoo|isle)-\d+-\d+\.json$/.test(f)).map((f) => [does, join(dir, f), '', flag('only', '')]), ...(games ? keptNames(games).map((n) => [does, games, n, flag('only', '')]) : [])])).flat()
  writeFileSync(to, JSON.stringify(rows))
  console.log(`${rows.length} games counted into ${to}`)
} else if (does === 'worths') {
  const [was, now] = [dir, to].map((f) => JSON.parse(readFileSync(f, 'utf8')) as Worth[]) as [Worth[], Worth[]]
  console.log('| what is built more | games | guests a month | $M a month | too far |\n|---|---|---|---|---|')
  for (const where of ['zoo', 'isle'] as const) for (const more of THINGS.slice(1)) {
    const key = (r: Worth): string => `${r.name}|${r.more}`, both = new Set(was.filter((r) => r.where === where && r.more === more && now.some((n) => key(n) === key(r))).map(key)), mean = (all: Worth[], k: 'guests' | 'takenM' | 'far'): number => all.filter((r) => both.has(key(r))).reduce((n, r) => n + r[k], 0) / Math.max(1, both.size), cell = (k: 'guests' | 'takenM' | 'far', d: number): string => `${mean(was, k).toFixed(d)} → ${mean(now, k).toFixed(d)}`
    if (both.size) console.log(`| ${where}: ${{ round: 'a walk all round two pens more', gondola: 'a gondola', arch: 'a second arch', nothing: '' }[more]} | ${both.size} | ${cell('guests', 1)} | ${cell('takenM', 2)} | ${cell('far', 1)} |`)
  }
} else if (does === 'table') {
  const [was, now] = [dir, to].map((f) => JSON.parse(readFileSync(f, 'utf8')) as Count[]) as [Count[], Count[]]
  console.log('| | guests a month | turned back, too far | of them pens | too crowded | shut | looks | $M a month |\n|---|---|---|---|---|---|---|---|')
  for (const [where, age] of [...new Map(was.map((r) => [`${r.where} ${r.age}`, [r.where, r.age] as const])).values()].sort()) {
    const of = (all: Count[], k: keyof Count): number => all.filter((r) => r.where === where && r.age === age && was.some((w) => w.name === r.name) && now.some((w) => w.name === r.name)).reduce((n, r) => n + (r[k] as number), 0), cell = (k: keyof Count, d = 0): string => `${of(was, k).toFixed(d)} → ${of(now, k).toFixed(d)}`
    console.log(`| ${where}, ${age === 'kept' ? 'kept games' : `month ${age}`} (${was.filter((r) => r.where === where && r.age === age).length}) | ${cell('guests')} | ${cell('far')} | ${cell('farPens')} | ${cell('full')} | ${cell('shut')} | ${cell('looked')} | ${cell('takenM', 1)} (${(100 * (of(now, 'takenM') / of(was, 'takenM') - 1)).toFixed(1)} %) |`)
  }
}
