/**
 * What comes a second and a third time in one night (R418; playtest far-10's list): scripted nights across the island, and of each what he had from under every lid, at every siren and with every car, and
 * how often anything of it was there twice.
 *
 *   node tools/play/thirds.ts <way of ways.ts> <seed> [days=22] [minutes=120]
 *
 * A row of JSON a night: `lids` [leg, seconds under it, the nearest living thing in plain sight within the first ten of them (kind and metres, null: none), the sight the rules put there (null: none)]; `sirens`
 * [area, what the hall had of its own, how often it was heard to come, whether it went]; `cars` [leg, which of the night's it was (0 the first), how often it coughed, whether it died under his hand, what it had];
 * `lone`: how often the one that is alone called; `twice`: what of all this was there more than once; `bare`: lids under which there was nothing at all. A line for people on stderr.
 */
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import type { LidSight } from '../../src/core/data/lids.ts'
import { sirenOwnOf } from '../../src/core/breach/hallAt.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, forward } from '../../src/core/geom/vec2.ts'
import { carOf, hasWiper } from '../../src/core/journey/carScenes.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { isLone } from '../../src/core/breach/animals/lonely.ts'
import { seenFrom } from '../../src/core/breach/underLid.ts'
import { playNight } from './ways.ts'

const [, , way = 'sneak', seed = '1', days = '22', minutes = '120'] = process.argv.filter((x) => !x.startsWith('--'))
interface Lid { readonly leg: string; readonly hatch: number; seconds: number; near: readonly [kind: string, metres: number] | null; sight: LidSight | null }
interface Siren { readonly area: string; own: string; came: number; went: boolean }
interface Car { readonly leg: string; readonly number: number; coughs: number; died: boolean; had: string[] }
const lids: Lid[] = [], sirens = new Map<string, Siren>(), cars = new Map<string, Car>()
const PLAIN = 16
const calls: (readonly [leg: string, second: number, metres: number, knows: string, called: number | null])[] = []
let beside = 0

/** The nearest living thing he has in plain sight from the gap, whichever way he looks. */
function nearest({ level, breach: b }: BreachAct): Lid['near'] {
  const { at } = b.player, lid = b.rooms!.peek!
  const seen = b.actors.filter((a) => a.mode !== 'dead' && distance(a.at, at) <= PLAIN && seenFrom(level, lid, { ...a.at, y: groundAt(level, a.at) + 0.9 })).map((a) => [a.kind as string, Math.round(distance(a.at, at) * 10) / 10] as const).sort((p, q) => p[1] - q[1])
  return seen[0] ?? null
}

let under: Lid | null = null
function watch(act: BreachAct, events: readonly GameEvent[]): void {
  const { breach: b, journey: j, level } = act, nth = j!.seen.length, leg = j!.leg.kind === 'area' ? j!.leg.area : `road ${nth}`, peek = b.rooms?.peek
  if (peek === undefined) under = null
  else {
    if (under === null || under.hatch !== peek.hatch) lids.push((under = { leg, hatch: peek.hatch, seconds: 0, near: null, sight: null }))
    under.seconds += 1 / TICK_HZ
    const now = b.rooms!.lids?.now
    if (now !== undefined && now.since >= peek.since) under.sight = now.what
    if (under.seconds <= 10 && (b.tick as number) % 5 === 0) { const near = nearest(act); if (near !== null && (under.near === null || near[1] < under.near[1])) under.near = near }
  }
  for (const e of events) {
    if (e.kind === 'behind') { const s = sirens.get(leg) ?? { area: leg, own: e.what, came: 0, went: false }; sirens.set(leg, e.step === 'goes' ? { ...s, went: true } : { ...s, came: s.came + 1 }) }
    if (e.kind === 'sensorOut' && !sirens.has(leg)) sirens.set(leg, { area: leg, own: sirenOwnOf(level.rooms![e.zone]!) ?? 'simple', came: 0, went: false })
    if (e.kind === 'prowl' && e.what === 'calls' && isLone(level, e.pack)) { const m = b.prowl?.find((x) => x.pack === e.pack); calls.push([leg, Math.round((b.tick as number) / TICK_HZ), Math.round(distance(e.at, b.player.at)), m?.knows ?? '-', m?.lone?.at ?? null]) }
    if (e.kind === 'jeep') {
      const c = cars.get(leg) ?? { leg, number: carOf(level.road!), coughs: 0, died: false, had: [] }
      cars.set(leg, c)
      if (e.what === 'coughs') c.coughs++
      if (e.what === 'catches' && hasWiper(level.road!)) c.had.push('wiper')
    }
  }
  const c = cars.get(leg), n = b.jeeps?.find((x) => x.road !== undefined || x.flat !== undefined), had = (what: string, is: boolean): void => { if (is && c?.had.includes(what) === false) c.had.push(what) }
  if (c === undefined || n === undefined) return
  if (n.flat !== undefined && n.dead === undefined) c.died = true
  had('window', n.sill !== undefined); had('alone', n.alone !== undefined); had('crosses', n.met?.actor != null); had('feeds', n.feeds !== undefined && n.dead !== undefined); had('struck', n.struck > 0); had('dims', n.dead !== undefined && n.flat !== undefined)
  // Whoever was at him as he got into a later car falls back from it: that is no run. One that keeps level with it for two seconds is.
  const ahead = forward(n.yaw), followers = b.player.jeep === undefined || b.prowl === undefined ? [] : b.prowl.filter((m) => m.knows === 'following').map((m) => m.pack)
  const level_ = b.actors.some((a) => a.mode !== 'dead' && followers.some((p) => p === a.pack) && distance(a.at, n.at) < 9 && (a.at.x - n.at.x) * ahead.x + (a.at.z - n.at.z) * ahead.z > -3)
  beside = level_ && (n.road?.pace ?? 0) > 3 ? beside + 1 : 0
  had('runs with it', beside >= 2 * TICK_HZ)
}

const row: { readonly ended: string | null; readonly minutes?: number } = playNight(Number(seed), Number(days), way as Parameters<typeof playNight>[2], Number(minutes), undefined, undefined, undefined, undefined, watch)
const many = (of: readonly string[]): string[] => [...new Set(of.filter((x, i) => of.indexOf(x) !== i))], all = [...cars.values()]
const twice = [
  ...many([...sirens.values()].map((s) => s.own)).map((x) => `siren ${x}`), ...many(lids.flatMap((l) => (l.sight === null ? [] : [l.sight]))).map((x) => `lid ${x}`), ...many(all.flatMap((c) => c.had)).map((x) => `car ${x}`),
  ...(all.filter((c) => c.coughs > 0).length > 1 ? ['cough'] : []), ...(all.filter((c) => c.died).length > 1 ? ['dead battery'] : []), ...(calls.length > 1 ? ['the lone one\'s call'] : []),
]
const bare = lids.filter((l) => l.near === null && l.sight === null && l.seconds > 4).length
console.log(JSON.stringify({ way, seed: Number(seed), ended: row.ended, minutes: row.minutes, lids: lids.map((l) => [l.leg, Math.round(l.seconds), l.near, l.sight]), sirens: [...sirens.values()].map((s) => [s.area, s.own, s.came, s.went]), cars: all.map((c) => [c.leg, c.number, c.coughs, c.died, c.had]), lone: calls, twice, bare }))
console.error(`${way} ${seed}: ${row.ended} after ${row.minutes} min; twice: ${twice.join(', ') || 'nothing'}; bare lids ${bare} of ${lids.length}; lids ${lids.map((l) => l.sight ?? l.near?.[0] ?? '-').join(' ')}; sirens ${[...sirens.values()].map((s) => `${s.own} ${s.came}${s.went ? '' : '+'}`).join(', ')}; cars ${all.map((c) => `${c.number}(${c.coughs}${c.died ? ' died' : ''}): ${c.had.join(' ')}`).join(' | ')}; lone called ${calls}`)
