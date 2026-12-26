/**
 * How long the picture stands still for the assistant's answer and for the hand's (D217), and whether both say what an older checkout says.
 *
 *   node tools/play/answers.ts [seeds=1-4,7] [--who=follower,full] [--isle=33] [--saves=FILE,FILE] [--old=CHECKOUT] [--hands=200] [--every=5] [--procs=4]
 *
 * Every park of a scripted zoo that the page would ask about (each change, each price the purse passes) is asked for its answer, afresh. The hand is
 * asked, with money for anything, for every kind of thing on every square and every way round, where most stands: in the zoo, and with --isle in every area of
 * the island after so many days. --saves: kept games (what `localStorage` held, or the save alone). `full`: he who builds most, with gondolas and coasters.
 *
 * --old asks the same of another checkout's rules, answer by answer, plays its games beside these, and --hands so many of the hand's a park along the way besides; what differs
 * is printed. --every: only each so many-th of what the hand is asked everywhere.
 * Milliseconds are the middle of five askings on a ground nobody has been asked about; `first` is the longest as it came, with what the machine was busy with.
 */
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Action } from '../../src/core/frontback/actions.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import type { Isle } from '../../src/core/areas/state.ts'

type Rules = Awaited<ReturnType<typeof rulesOf>>
/** The rules of a checkout, each with its own memory of the parks it was asked about. */
async function rulesOf(root: string) {
  const from = <T>(p: string): Promise<T> => import(pathToFileURL(resolve(root, 'src/core', p)).href) as Promise<T>
  const [view, hand, more, gold, play] = await Promise.all([
    from<typeof import('../../src/core/view/fbView.ts')>('view/fbView.ts'), from<typeof import('../../src/core/frontback/hand.ts')>('frontback/hand.ts'),
    from<typeof import('../../src/core/running/advice.ts')>('running/advice.ts'), from<typeof import('../../src/core/view/goodSpot.ts')>('view/goodSpot.ts'),
    from<typeof import('../../src/core/running/play.ts')>('running/play.ts'),
  ])
  return { answer: view.screenAdvice, preview: hand.preview, more: more.moreDraw, gold: gold.goodSpot, play: play.playRunning }
}

const flag = (name: string): string | undefined => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const seeds = (process.argv[2]?.startsWith('--') ? '1-4' : process.argv[2] ?? '1-4').split(',').flatMap((s) => { const [from, to] = s.split('-').map(Number); return Array.from({ length: (to ?? from)! - from! + 1 }, (_, i) => from! + i) })
const who = (flag('who') ?? 'follower').split(',').filter((w) => w)
const isleDays = Number(flag('isle') ?? 0), saves = flag('saves')?.split(',') ?? [], oldRoot = flag('old'), hands = Number(flag('hands') ?? 0), every = Number(flag('every') ?? 1)

/** A park nobody has been asked about yet. */
const fresh = (park: FbPark): FbPark => ({ ...park, kind: park.kind.slice() })
const middle = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0
const timed = (does: () => unknown): number => { const t = performance.now(); does(); return performance.now() - t }
/** All that an answer holds; the ground's arrays as text. */
const told = (x: unknown): string => JSON.stringify(x, (_, v: unknown) => (ArrayBuffer.isView(v) ? String(v) : v instanceof Map || v instanceof Set ? [...v] : v === Infinity ? 'Infinity' : v))

interface Long { ms: number; first: number; what: string }
interface Row { readonly name: string; answers: number; readonly answer: Long; readonly more: Long; readonly gold: Long; previews: number; readonly preview: Long; over16: number; compared: number; differ: string[] }
const none = (): Long => ({ ms: 0, first: 0, what: '' })
const newRow = (name: string): Row => ({ name, answers: 0, answer: none(), more: none(), gold: none(), previews: 0, preview: none(), over16: 0, compared: 0, differ: [] })
/** One asking counted: only what took longer than the longest so far is asked again, to tell the work from the machine's own pauses. */
function counted(long: Long, first: number, what: string, again: () => number): number {
  long.first = Math.max(long.first, first)
  if (first <= long.ms) return first
  const ms = middle(Array.from({ length: 5 }, again))
  if (ms > long.ms) { long.ms = ms; long.what = what }
  return ms
}

async function main(): Promise<Row[]> {
  const { settled } = await import('../../src/core/running/rounds.ts'), { palette } = await import('../../src/core/frontback/view.ts')
  const { LAND, TOWER, ICE_AGE, FB_SPECIES } = await import('../../src/core/data/frontBack.ts'), { TURNS, N, sideOf } = await import('../../src/core/frontback/park.ts')
  const { landingZoo } = await import('../../src/core/areas/zoo.ts'), { playIsle } = await import('../../src/core/areas/play.ts'), { lent } = await import('../../src/core/areas/site.ts'), { openIsle } = await import('../../src/core/keep/isleKeep.ts')
  const { openZoo } = await import('../../src/core/keep/zooKeep.ts'), { createRng } = await import('../../src/core/rng.ts')
  const now = await rulesOf('.'), old = oldRoot ? await rulesOf(oldRoot) : null, rows: Row[] = []

  /** The things a hand can hold there: one kind for each size and reach, each house, and all that stands. */
  const thingsOf = (park: FbPark): ((corner: number, turn: (typeof TURNS)[number]) => Action)[] => {
    const kinds = new Map(palette(park).flatMap((p) => (p.part.type === 'pen' && p.ready ? [[`${sideOf(p.part.species)}:${FB_SPECIES[p.part.species].reach}`, p.part] as const] : [])))
    const houses = palette(park).flatMap((p) => (p.part.type === 'building' && p.ready ? [p.part] : []))
    return [
      ...[...kinds.values()].map((part) => (corner: number, turn: (typeof TURNS)[number]): Action => ({ type: 'pen', species: part.species, corner, turn, fence: part.fence })),
      ...houses.map((part) => (corner: number, turn: (typeof TURNS)[number]): Action => ({ type: 'building', kind: part.kind, corner, turn })),
      ...[...park.pens, ...park.buildings.filter((b) => b.kind !== 'visitorCenter' && b.kind !== 'lab')].map(({ id }) => (corner: number, turn: (typeof TURNS)[number]): Action => ({ type: 'move', id, corner, turn })),
    ]
  }
  const same = (row: Row, what: string, a: unknown, b: unknown): void => {
    row.compared++
    if (row.differ.length < 5 && told(a) !== told(b)) row.differ.push(`${what}\n  now ${told(a).slice(0, 400)}\n  old ${told(b).slice(0, 400)}`)
  }
  const askHand = (row: Row, park: FbPark, a: Action, against: FbPark | null): void => {
    const first = timed(() => now.preview(park, a)), ms = counted(row.preview, first, `${JSON.stringify(a)}, ${park.pens.length} pens, ${park.decor?.length ?? 0} pieces`, () => { const p = fresh(park); now.preview(p, { type: 'land' }); return timed(() => now.preview(p, a)) })
    row.previews++
    if (ms > 16) row.over16++
    if (old && against) same(row, `day ${park.day} ${JSON.stringify(a)}`, now.preview(park, a), old.preview(against, a))
  }
  /** Everything the hand can hold, on every square. */
  const askEverywhere = (row: Row, poor: FbPark): void => {
    const park = fresh({ ...poor, cashM: 1e6 }), against = old && fresh(park)
    now.preview(park, { type: 'land' })
    let n = 0
    for (const thing of thingsOf(park)) for (let corner = 0; corner < N; corner++) for (const turn of TURNS) if (n++ % every === 0) askHand(row, park, thing(corner, turn), against)
  }
  const askPark = (row: Row, park: FbPark, name: string): void => {
    row.answers++
    const says = `${name}, ${park.pens.length} pens, ${park.decor?.length ?? 0} pieces, $${park.cashM.toFixed(1)}M`
    const one = fresh(park), first = timed(() => now.answer(one)), said = now.answer(one)
    counted(row.answer, first, `${says}: ${JSON.stringify(said.need)}`, () => { const p = fresh(park); return timed(() => now.answer(p)) })
    counted(row.more, timed(() => now.more(one)), says, () => { const p = fresh(park); return timed(() => now.more(p)) })
    if (!old) return
    const other = fresh(park)
    same(row, `${says} answer`, said, old.answer(other))
    same(row, `${says} more`, now.more(one), old.more(other))
  }

  for (const seed of seeds) for (const player of who) {
    const row = newRow(`zoo ${seed} ${player}`), dice = createRng(seed).fork('answers')
    let last = '', at: FbPark | null = null, fullest: FbPark | null = null
    const builder = player === 'full' ? 'optimiser' : (player as 'follower'), options = { leaves: true, ...(player === 'full' ? { lines: 'good' as const, coasters: 'good' as const } : {}) }
    const game = now.play(seed, builder, {
      ...options,
      onTick(run) {
        if (run.tick % 15 && run.park === at) return
        const park = settled(run), key = `${[...palette(park).filter((p) => p.ready).map((p) => p.priceM), ...TOWER.priceM, ...LAND.plots.map((p) => p.priceM), ICE_AGE.stakeM].filter((m) => m <= park.cashM).length}`
        if (run.park === at && key === last) return
        at = run.park
        last = key
        askPark(row, park, `day ${park.day} ${run.stage}`)
        if (!fullest || park.pens.length + park.buildings.length >= fullest.pens.length + fullest.buildings.length) fullest = park
        if (!hands) return
        const poor = fresh(park), rich = fresh({ ...park, cashM: 1e6 }), against = old && [fresh(poor), fresh(rich)] as const, things = thingsOf(park)
        for (let i = 0; i < hands; i++) askHand(row, i % 4 ? rich : poor, things[dice.int(things.length)]!(dice.int(N), TURNS[dice.int(4)]!), against && against[i % 4 ? 1 : 0])
      },
    })
    if (old) { const other = old.play(seed, builder, options); same(row, 'the game', [game.entries, game.run.park], [other.entries, other.run.park]) }
    if (fullest) {
      const park: FbPark = fullest
      askEverywhere(row, park)
      for (const p of palette(park)) if (p.part.type === 'pen' && p.ready) {
        const { species } = p.part, one = fresh(park), says = `${species}, ${park.pens.length} pens, ${park.decor?.length ?? 0} pieces`
        counted(row.gold, timed(() => now.gold(one, species)), says, () => { const q = { ...fresh(park), pens: [...park.pens] }; return timed(() => now.gold(q, species)) })
        if (old) same(row, `gold ${says}`, now.gold(one, species), old.gold(fresh(park), species))
      }
    }
    rows.push(row)
  }
  const askIsle = (name: string, isle: Isle): void => {
    for (const area of isle.areas) { const row = newRow(`${name} ${area.id}`); askEverywhere(row, lent(area, isle.day)); rows.push(row) }
  }
  if (isleDays) for (const seed of seeds) askIsle(`island ${seed}`, playIsle(seed, landingZoo(seed), 'sensible', isleDays, { breeds: 'goal', desk: 'first-timer' }).isle)
  for (const file of saves) {
    const text = readFileSync(file, 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, unknown>
    const game = (typeof all['dinopark.game'] === 'string' ? JSON.parse(all['dinopark.game']) : all) as { stands: { at: string; isle?: string; zoo?: Parameters<typeof openZoo>[0] } }
    const isle = game.stands.isle ? openIsle(game.stands.isle) : null, zoo = game.stands.zoo ? openZoo(game.stands.zoo) : null
    if (isle) askIsle(file.split('/').slice(-3).join('/'), isle.run.isle)
    if (zoo) { const row = newRow(file); askPark(row, settled(zoo.run), 'kept'); askEverywhere(row, settled(zoo.run)); rows.push(row) }
    if (!isle && !zoo) throw new Error(`${file} does not open`)
  }
  return rows
}

if (process.argv.includes('--one') || saves.length) {
  const rows = await main()
  if (process.argv.includes('--one')) console.log(JSON.stringify(rows))
  else say(rows)
} else {
  const rest = process.argv.slice(2).filter((a) => a.startsWith('--')), left = [...seeds], all: Row[] = []
  const child = (seed: number): Promise<Row[]> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, `${seed}-${seed}`, ...rest, '--one'], { stdio: ['ignore', 'pipe', 'inherit'] }), out: Buffer[] = []
    p.stdout.on('data', (d: Buffer) => out.push(d))
    p.on('close', (code) => (code === 0 ? done(JSON.parse(Buffer.concat(out).toString()) as Row[]) : fail(new Error(`seed ${seed}: exit ${code}`))))
  })
  await Promise.all(Array.from({ length: Number(flag('procs') ?? 4) }, async () => { for (let s = left.shift(); s !== undefined; s = left.shift()) { const rows = await child(s); all.push(...rows); say(rows) } }))
  const most = (of: (r: Row) => Long): string => { const r = all.reduce((a, b) => (of(b).ms > of(a).ms ? b : a)); return `${of(r).ms.toFixed(1)} ms (${r.name}: ${of(r).what})` }
  console.log(`\n${all.length} games: longest answer ${most((r) => r.answer)}\n  more ${most((r) => r.more)}\n  gold ${most((r) => r.gold)}\n  preview ${most((r) => r.preview)}`)
  console.log(`${all.reduce((n, r) => n + r.answers, 0)} answers, ${all.reduce((n, r) => n + r.previews, 0)} previews; ${all.reduce((n, r) => n + r.compared, 0)} compared, ${all.reduce((n, r) => n + r.differ.length, 0)} differ`)
}
function say(rows: readonly Row[]): void {
  const ms = (l: Long): string => `${l.ms.toFixed(1)} (${l.first.toFixed(1)})`
  for (const r of rows) {
    console.log(`${r.name}: ${r.answers} answers, longest ${ms(r.answer)}, more ${ms(r.more)}, gold ${ms(r.gold)}; ${r.previews} previews, longest ${ms(r.preview)}, ${r.over16} over 16; ${r.compared} compared, ${r.differ.length} differ\n    answer: ${r.answer.what}\n    preview: ${r.preview.what}`)
    for (const d of r.differ) console.log(`  DIFFERS ${d}`)
  }
}
