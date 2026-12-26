/**
 * What a night gives one who fires at nothing, beside one who shoots (playtest far-7, 266: "Tipping toward a gallery ... Hiding works and is the best of the game"): how it goes, what he meets, what he
 * carries at the end.
 *
 *   node tools/play/hidden.ts <never|sky|skies|sneak|shoot|clever> <seed> [days=16] [minutes=120]     one night: a line of JSON
 *   node tools/play/hidden.ts --sum FILE...                                          the table, a column a way
 *
 * Counted of what has a pack, while he is above ground: `passes`, how often one that knew nothing of him was within NEAR metres and went off again without finding him, `close` those within CLOSE metres,
 * `longest` the longest he had one there; `hears` seconds of such company in all; `hunts`, how often one came for him, `shaken` how many of those gave him up; `alone` the longest he had nobody of any
 * kind within EAR metres, seconds. And of what is given: what lay loose that he took, and what he has at the end.
 */
import { readFileSync } from 'node:fs'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { gunRounds } from '../../src/core/breach/ownHands.ts'
import { playNight } from './ways.ts'

const NEAR = 14, CLOSE = 7, EAR = 45, OFF = 24
interface Row { way: string; seed: string; ended: string | null; minutes: number; hurts: number; again: number; fired: number; kills: number; passes: number; close: number; longest: number; hears: number; hunts: number; shaken: number; alone: number; took: Record<string, number>; left: Record<string, unknown> }
const args = process.argv.slice(2)
if (args[0] === '--sum') {
  const rows = args.slice(1).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{"way"')).map((l) => JSON.parse(l) as Row)), ways = [...new Set(rows.map((r) => r.way))]
  const mean = (x: readonly number[]): string => (x.length === 0 ? '-' : (x.reduce((a, b) => a + b, 0) / x.length).toFixed(1))
  const line = (name: string, of: (r: Row) => number): void => console.log(name.padEnd(34) + ways.map((w) => mean(rows.filter((r) => r.way === w).map(of)).padStart(10)).join(''))
  console.log(''.padEnd(34) + ways.map((w) => `${w} ${rows.filter((r) => r.way === w).length}`.padStart(10)).join(''))
  line('reached the town, of a hundred', (r) => (r.ended === 'town' ? 100 : 0))
  line('minutes', (r) => r.minutes)
  line('bites', (r) => r.hurts)
  line('began again', (r) => r.again)
  line('shots', (r) => r.fired)
  line('animals dead by him', (r) => r.kills)
  line(`went by within ${NEAR} m unknowing`, (r) => r.passes)
  line(`  of those within ${CLOSE} m`, (r) => r.close)
  line('  seconds of that in all', (r) => r.hears)
  line('  the longest, seconds', (r) => r.longest)
  line('came for him', (r) => r.hunts)
  line('  of those gave him up', (r) => r.shaken)
  line('the longest with nobody about, s', (r) => r.alone)
  for (const what of ['rounds', 'box', 'roll', 'lamp']) line(`took: ${what}`, (r) => r.took[what] ?? 0)
  for (const k of ['revolver', 'rifle', 'loose', 'roll']) line(`has at the end: ${k}`, (r) => Number(r.left[k] ?? 0))
  process.exit(0)
}
const [way = 'sneak', seed = '1', days = '16', minutes = '120'] = args
const by = new Map<number, { since: number; least: number }>(), after = new Set<number>(), n = { passes: 0, close: 0, longest: 0, hears: 0, hunts: 0, shaken: 0, alone: 0, kills: 0 }, took: Record<string, number> = {}
let quietFrom = 0, clock = 0, has: Record<string, unknown> = {}
const row = playNight(Number(seed), Number(days), way as Parameters<typeof playNight>[2], Number(minutes), undefined, undefined, undefined, undefined, (act, events, tick) => {
  const b = act.breach
  clock = tick / TICK_HZ
  for (const e of events) {
    if (e.kind === 'roundsTaken') took[e.what === 'box' ? 'box' : 'rounds'] = (took[e.what === 'box' ? 'box' : 'rounds'] ?? 0) + 1
    if (e.kind === 'actorDown' && e.by === 'you') n.kills++
  }
  if (b.hands?.took?.tick === b.tick && (b.hands.took.what === 'roll' || b.hands.took.what === 'lamp')) took[b.hands.took.what] = (took[b.hands.took.what] ?? 0) + 1
  if (tick % 6 !== 0) return
  const g = gunRounds(b)
  has = { revolver: g.revolver, rifle: g.rifle ?? 0, loose: b.hands?.loose ?? 0, roll: b.hands?.roll === true ? 1 : 0, dead: b.dead.length }
  const above = b.player.underground === null, live = b.actors.filter((a) => a.mode !== 'dead')
  if (live.some((a) => distance(a.at, b.player.at) < EAR)) quietFrom = clock
  n.alone = Math.max(n.alone, clock - quietFrom)
  for (const m of b.prowl ?? []) {
    const pack = m.pack as number, near = Math.min(Infinity, ...live.filter((a) => a.pack === m.pack).map((a) => distance(a.at, b.player.at))), comes = m.knows === 'coming', had = by.get(pack)
    if (comes && !after.has(pack)) { after.add(pack); n.hunts++; by.delete(pack); continue }
    if (!comes && after.has(pack)) { after.delete(pack); if (near < Infinity) n.shaken++ }
    if (comes) continue
    if (near <= NEAR && above) { by.set(pack, { since: had?.since ?? clock, least: Math.min(near, had?.least ?? Infinity) }); n.hears += 6 / TICK_HZ; continue }
    if (had !== undefined && near > OFF) { by.delete(pack); n.passes++; if (had.least <= CLOSE) n.close++; n.longest = Math.max(n.longest, clock - had.since) }
  }
}) as Record<string, unknown>
const { ended, hurts, again, fired } = row
console.log(JSON.stringify({ way, seed, ended, minutes: row.minutes, hurts, again, fired, ...Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(v)])), took, left: has }))
