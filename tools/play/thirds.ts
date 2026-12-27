/**
 * What comes a second and a third time in one night (R418; playtest far-10's list): scripted nights across the island, and of each what he had from under every lid, at every siren and with every car, and
 * how often anything of it was there twice.
 *
 *   node tools/play/thirds.ts <way of ways.ts> <seed> [days=22] [minutes=120]
 *
 * A row of JSON a night: `lids` [leg, seconds under it, the nearest living thing in plain sight within the first eight of them (kind and metres, null: none), the sight the rules put there], `sirens` [area, what
 * the hall had of its own], `cars`; `twice`: what was there more than once. A line for people on stderr.
 */
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import { sirenOwnOf } from '../../src/core/breach/hallAt.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { HATCH_PEEK } from '../../src/core/data/room.ts'
import { playNight } from './ways.ts'

const [, , way = 'sneak', seed = '1', days = '22', minutes = '120'] = process.argv.filter((x) => !x.startsWith('--'))
interface Lid { readonly leg: string; readonly hatch: number; seconds: number; near: readonly [kind: string, metres: number] | null }
const lids: Lid[] = [], sirens: [string, string][] = [], cars: string[] = []
const PLAIN = 16

/** The nearest living thing he has in plain sight from the gap, whichever way he looks. */
function nearest({ level, breach: b }: BreachAct): Lid['near'] {
  const eye = { ...b.player.at, y: groundAt(level, b.player.at) + HATCH_PEEK.eyeMetres }
  const seen = b.actors.filter((a) => a.mode !== 'dead' && distance(a.at, eye) <= PLAIN && clear(level, eye, { ...a.at, y: groundAt(level, a.at) + 0.9 })).map((a) => [a.kind as string, Math.round(distance(a.at, eye) * 10) / 10] as const).sort((p, q) => p[1] - q[1])
  return seen[0] ?? null
}

let under: Lid | null = null, stands: string | null = null
function watch(act: BreachAct, events: readonly GameEvent[]): void {
  const { breach: b, journey: j, level } = act, leg = j!.leg.kind === 'area' ? j!.leg.area : 'road', peek = b.rooms?.peek
  if (peek === undefined) under = null
  else {
    if (under === null || under.hatch !== peek.hatch) lids.push((under = { leg, hatch: peek.hatch, seconds: 0, near: null }))
    under.seconds += 1 / TICK_HZ
    if (under.seconds <= 8 && (b.tick as number) % 5 === 0) { const near = nearest(act); if (near !== null && (under.near === null || near[1] < under.near[1])) under.near = near }
  }
  for (const e of events) if (e.kind === 'allClear') sirens.push([leg, sirenOwnOf(level.rooms![e.zone]!) ?? 'simple'])
  const n = b.player.jeep === undefined ? undefined : b.jeeps![b.player.jeep.id]
  const now = n === undefined ? null : `${leg} ${n.flat !== undefined ? 'flat' : n.runs ? 'runs' : n.dead !== undefined ? 'over' : 'at the key'}`
  if (now !== null && now !== stands) cars.push(now)
  stands = now ?? stands
}

const row: { readonly ended: string | null; readonly minutes?: number } = playNight(Number(seed), Number(days), way as Parameters<typeof playNight>[2], Number(minutes), undefined, undefined, undefined, undefined, watch)
const many = (of: readonly string[]): string[] => [...new Set(of.filter((x, i) => of.indexOf(x) !== i))]
const out = { way, seed: Number(seed), ended: row.ended, minutes: row.minutes, lids: lids.map((l) => [l.leg, Math.round(l.seconds), l.near]), sirens, cars, twice: many(sirens.map(([, own]) => own)) }
console.log(JSON.stringify(out))
console.error(`${way} ${seed}: ${row.ended} after ${row.minutes} min; lids ${lids.length}, with nothing in sight ${lids.filter((l) => l.near === null).length}; sirens ${sirens.map((s) => s.join(' ')).join(', ')}`)
