/**
 * How the game's own walks lie to the staff paths, over scripted zoos and islands:
 *   node tools/areas/overStaff.ts [--zoos=1-12] [--islands=1-12] [--ages=young,old] [--dir=DIR] [--jobs=4] [--every=5] [--list]
 * Each zoo and island young, with room on it (6 months and 4 days), and old, as it is left (a zoo) or after 11 days.
 * `stand`: of the parks as they were played, the squares that are walk and staff path both, how many of them have a bridge (frontback/bridge.ts), and why the others have none: something stands there (a pen's platform, a door's step), a ride goes low
 * over it, the walk goes on along the staff path, or one of the two only ends there; and what all their walks and staff paths cost.
 * `lay`: on the same parks one thing more, tried at every fifth place: a pen served from behind, one served from below with its walk all round, a walk round each pen that stands, a yard, a hotel. How many can be laid, how many pens guests can walk all the way round then, what their ways cost, and
 * the same squares among those that were laid. DIR keeps the parks, and takes them from there the next time: so two versions of the rules are asked of the same ones.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tryAct } from '../../src/core/areas/acts.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { lent } from '../../src/core/areas/site.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { LAY } from '../../src/core/data/frontBack.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { bridgeRoom, bridgesOf, countSides, laneMask, pathMasks } from '../../src/core/frontback/bridge.ts'
import { lowForBridge } from '../../src/core/frontback/overhead.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { KIND, N, TURNS, isLane, isPath, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { readPark } from '../play/readPark.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const dir = arg('dir', ''), every = Number(arg('every', '5')), list = process.argv.includes('--list')

const WHY = ['stands', 'ride', 'along', 'ends'] as const
type Row = Record<'asked' | 'laid' | 'whole' | 'costM' | 'both' | 'bridges' | (typeof WHY)[number], number>
const row = (): Row => ({ asked: 0, laid: 0, whole: 0, costM: 0, both: 0, bridges: 0, stands: 0, ride: 0, along: 0, ends: 0 })
/** The squares of both among `cells`, and what has become of each. */
function count(park: FbPark, cells: readonly number[], into: Row, name = ''): void {
  const over = cells.filter((c) => park.kind[c] === KIND.under)
  if (!over.length) return
  const up = bridgesOf(park), masks = pathMasks(park), room = bridgeRoom(park), low = lowForBridge(park)
  for (const c of over) {
    into.both++
    const why = up.has(c) ? 'bridges' : !room(c) ? (low.has(c) ? 'ride' : 'stands') : countSides(laneMask(park, c)) < 2 || countSides(masks.get(c)!) < 2 ? 'ends' : 'along'
    into[why]++
    if (list && why !== 'bridges') console.log(`LIST ${name} ${xOf(c)},${yOf(c)} ${why}`)
  }
}
const ALL = Array.from({ length: N }, (_, c) => c)
const waysM = (p: FbPark): number => ALL.reduce((m, c) => { const k = p.kind[c]!, of = (l: 'path' | 'lane'): number => LAY[l][p.terrain[c] === 'water' ? 'water' : p.terrain[c] === 'forest' ? 'forest' : 'open']; return m + (k === KIND.under ? LAY.underpass + of('path') : isPath(k) ? of('path') : isLane(k) ? of('lane') : 0) }, 0)

type Rows = Record<string, Row>
const into = (rows: Rows, name: string): Row => (rows[name] ??= row())
function tried(rows: Rows, name: string, was: FbPark, out: { readonly ok: true; readonly park: FbPark; readonly waysM: number; readonly whole?: boolean } | null, where: string): void {
  const r = into(rows, name)
  r.asked++
  if (!out) return
  r.laid++; r.costM += out.waysM; r.whole += out.whole ? 1 : 0
  count(out.park, ALL.filter((c) => was.kind[c] !== KIND.under), r, `${name} ${where}`)
}
function askOf(park: FbPark, rows: Rows, where: string): void {
  const rich = { ...park, cashM: 1e4 }, go = (name: string, a: Action, at: string): void => { const out = act(rich, a); tried(rows, name, rich, out.ok ? { ok: true, park: out.park, waysM: out.laid.pathM + out.laid.laneM + (out.laid.roundM ?? 0) + (out.laid.tunnelM ?? 0), whole: (a.type === 'pen' || a.type === 'round') && reading(out.park).pens.find((p) => p.pen.id === (a.type === 'round' ? a.id : rich.nextId))?.allRound === true } : null, `${where} ${at}`) }
  for (let n = 0; n < N; n += every) for (const turn of TURNS) {
    const at = `${xOf(n)},${yOf(n)} ${turn}`
    go('a pen, served from behind', { type: 'pen', species: 'stegosaurus', corner: n, turn, fence: 'wire', way: 'back' }, at)
    go('a pen, from below, walk all round', { type: 'pen', species: 'stegosaurus', corner: n, turn, fence: 'wire', way: 'tunnel', round: true }, at)
    go('a yard', { type: 'building', kind: 'yard', corner: n, turn }, at)
  }
  for (const p of park.pens) go('a walk round a pen that stands', { type: 'round', id: p.id }, p.name)
}
function one(kind: string, seed: number, young: boolean): Rows {
  const file = `${dir}/${kind}-${seed}${young ? '-young' : ''}.json`, rows: Rows = {}, kept = dir && existsSync(file)
  const made: unknown = kept ? readPark(readFileSync(file, 'utf8')) : kind === 'zoo' ? playRunning(seed, 'follower', young ? { days: 6 } : { leaves: true }).run.park : playIsle(seed, landingZoo(seed), 'squares', young ? 4 : 11, { keepers: seed % 2 ? 'back' : 'tunnel' }).isle
  if (dir && !kept) { mkdirSync(dir, { recursive: true }); writeFileSync(file, JSON.stringify(made, (_, v) => (ArrayBuffer.isView(v) ? [...(v as Int16Array)] : v))) }
  const stand = into(rows, `stand, ${kind}s`), own = (p: FbPark, name: string): void => { stand.asked++; stand.laid++; stand.costM += waysM(p); count(p, ALL, stand, `stand ${name}`); askOf(p, rows, name) }
  if (kind === 'zoo') { own(made as FbPark, `zoo ${seed}`); return rows }
  const isle = { ...(made as Isle), cashM: 1e4 }
  for (const a of isle.areas) {
    own(lent(a, isle.day), `island ${seed} ${a.id}`)
    for (let n = 0; n < N; n += every) for (const turn of TURNS) {
      const out = tryAct(isle, { do: 'resort', area: a.id, corner: n, turn })
      tried(rows, 'a hotel', a.site, out.ok ? { ok: true, park: out.isle.areas.find((x) => x.id === a.id)!.site, waysM: out.laid?.pathM ?? 0 } : null, `island ${seed} ${a.id} ${xOf(n)},${yOf(n)} ${turn}`)
    }
  }
  return rows
}
const single = arg('one', '')
if (single) {
  const [kind, seed, age] = single.split(':') as [string, string, string]
  console.log(`ROWS ${JSON.stringify(one(kind, Number(seed), age === 'young'))}`)
} else {
  const range = (kind: string, text: string): string[] => { const [a = 0, b = a] = text.split('-').map(Number); return a > 0 ? Array.from({ length: b - a + 1 }, (_, i) => arg('ages', 'young,old').split(',').map((age) => `${kind}:${a + i}:${age}`)).flat() : [] }
  const todo = [...range('island', arg('islands', '1-12')), ...range('zoo', arg('zoos', '1-12'))], all: Rows = {}
  await Promise.all(Array.from({ length: Number(arg('jobs', '4')) }, async () => {
    for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
      const child = spawn(process.execPath, [import.meta.filename, `--one=${next}`, `--dir=${dir}`, `--every=${every}`, ...(list ? ['--list'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
      let out = ''
      child.stdout.on('data', (d) => { out += d })
      await new Promise((done) => child.on('close', done))
      const lines = out.split('\n'), said = lines.find((l) => l.startsWith('ROWS '))
      for (const l of lines) if (l.startsWith('LIST ')) console.log(l.slice(5))
      if (!said) { console.log(`${next}: failed`); continue }
      for (const [name, r] of Object.entries(JSON.parse(said.slice(5)) as Rows)) { const sum = into(all, name); for (const k of Object.keys(r) as (keyof Row)[]) sum[k] += r[k] }
    }
  }))
  for (const [name, r] of Object.entries(all).sort(([a], [b]) => a.localeCompare(b))) console.log(`${name.padEnd(36)} laid ${r.laid} of ${r.asked}, all round ${r.whole}, ways $${(r.costM / Math.max(1, r.laid)).toFixed(3)}M each | walk over staff path ${r.both}: bridges ${r.bridges}, something stands there ${r.stands}, low ride ${r.ride}, along ${r.along}, one ends ${r.ends}`)
}
