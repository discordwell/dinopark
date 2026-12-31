// He flees into one of his tunnels by a way that stands open, a pair of raptors nine metres behind its head: what comes of it, on many islands, by what he does down there.
//
//   node tools/play/followed.ts [--islands=1-36] [--days=14] [--jobs=6] [--ways=2] [--seconds=90] [--how=player,walks,waits,runs,stands] [--keep=DIR]
//
// The scripted players of whole nights (nights.ts) seldom go into a tunnel with something after them, and so their nights say little of breach/animals/comesIn.ts. Here he is just in under an arch whose bars are up, or behind the round door of an empty pen (`--ways` an area at the most), and
//   player: goes on as the careful scripted player of the whole nights does: on to the hall or out, running from what he hears, shooting what he sees near;  walks: on along the tunnel as far as it goes, and stands there;  waits: fourteen metres in, and stands there quiet: round a corner he may not be found;  runs: the same, running while he can;  stands: stays where he is.
// A row for each: in how many of them one came in after him, how soon, how often he was bitten, how long its growl had stood by then (the shortest), how many bites had none, and whether anything was left in the tunnel or he nowhere to go at the end.
// And of the two after that, for whoever comes back to that way meets them: 20 s after they have given up, and not minding him again, in how many is not each of them up on the ground and ten metres from the way in, and in how many had one not been that at any time since (a pair that gives up goes off, and comes by again: animals/ends.ts); in how many did a body's height change by more than 0.4 m in one tick, at any time; and in how
// many did one turn round on the spot for more than 5 s (twice round to one side, within a metre and a half).
import { fork } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT, type Actor, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { inATunnel } from '../../src/core/breach/aloft.ts'
import { openWays, type OpenWay } from '../../src/core/breach/animals/comesIn.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, scale, sub, type Vec2 } from '../../src/core/geom/vec2.ts'
import { onwardInTunnel, tunnelMetres, tunnelNet } from '../../src/core/ground/tunnelNet.ts'
import { openNear } from '../../src/core/ground/ways.ts'
import { feetOf, groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { seedsOf } from './one-night.ts'
import { player } from './ways.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k!, v ?? ''] as const })), number = (k: string, or: number): number => Number(flags.get(k) ?? or), days = number('days', 14), seconds = number('seconds', 90)
const ALL = ['player', 'walks', 'waits', 'runs', 'stands'] as const
type How = (typeof ALL)[number]
/** `player` alone takes longer than the others together. */
const HOW = ALL.filter((h) => (flags.get('how') ?? ALL.join()).split(',').includes(h))
interface Row { readonly where: string; readonly how: How; readonly door: boolean; readonly inAt: number | null; readonly bitAt: number | null; readonly growled: number | null; readonly shot: boolean; /** How he left the tunnel first: into the hall, by a pen's round door, or back by an open way; and whether he was bitten after that. */ readonly by: 'hall' | 'door' | 'open way' | null; readonly bitOut: boolean; readonly gone: boolean; readonly left: boolean; readonly died: boolean; /** When they had given up; what is wrong with them 20 s later; the first jump of a body's height, and the first turning on the spot. */ readonly gaveUp: number | null; readonly stays: string | null; /** Nor had one of them been up and off at any time since. */ readonly never: boolean; /** Nor in 40 s; and it sat still for eight seconds, down there, after it had given up. */ readonly late: string | null; readonly sits: string | null; readonly jumps: string | null; readonly spins: string | null }

function isleOf(seed: number): Isle {
  const dir = flags.get('keep'), file = dir === undefined ? null : join(dir, `grates-${seed}-${days}.v8`)
  if (file !== null && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { keepers: 'tunnel' })
  if (file !== null) { mkdirSync(dir!, { recursive: true }); writeFileSync(file, serialize(isle)) }
  return isle
}
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

function areaOf(seed: number, n: number): Row[] {
  const isle = isleOf(seed), j = startJourney(isle), area = j.areas[n]
  if (area === undefined) return []
  const laid = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }), { level, breach: b } = laid, dug = level.land?.below, free = level.prowl?.rounds.find((r) => r.pen === undefined && b.actors.filter((a) => a.pack === r.pack).length > 1)?.pack
  if (dug === undefined || free === undefined) return []
  const arches = dug.mouths.map(() => 1), all = openWays(level, { arches }), ways = [...all.filter((w) => w.key.includes(':bars:')).slice(0, Math.max(1, number('ways', 2) - 1)), ...all.filter((w) => w.key.includes(':door:')).slice(0, 1)]
  return ways.flatMap((w) => HOW.flatMap((how) => { const r = flees(laid, w, how, free, arches); return r === null ? [] : [{ ...r, where: `${seed} ${n} ${w.key}` }] }))
}
function flees(laid: BreachAct, w: OpenWay, how: How, pack: Actor['pack'], arches: readonly number[]): Omit<Row, 'where'> | null {
  const { level, breach: b } = laid, out = scale(sub(w.outside, w.inside), 1 / Math.max(1e-6, distance(w.outside, w.inside))), by = add(w.head, scale(out, 8)), at = openNear(level, 'small', { ...by, y: groundAt(level, by) }, 7), net = tunnelNet(level)
  if (at === null || net === null) return null
  const deep = net.at.filter((p) => tunnelMetres(level, p, w.inside) < 60).reduce((p, q) => (tunnelMetres(level, q, w.inside) > tunnelMetres(level, p, w.inside) ? q : p)), hand = how === 'player' ? player('sneak') : null
  /** By their numbers: one he has hurt is of no pair any more. */
  const two = new Set(b.actors.filter((a) => a.pack === pack).map((a) => a.id)), below = (now: BreachAct): boolean => now.breach.actors.some((a) => a.mode !== 'dead' && two.has(a.id) && inATunnel(level, a))
  let k = 0, act: BreachAct = { ...laid, breach: { ...b, opening: null, map: b.map ?? pickUpMap(level, b.tick), phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, rooms: { ...b.rooms!, arches },
    actors: b.actors.map((a) => (a.pack === pack ? { ...a, kind: 'velociraptor' as const, at: { x: at.x + k++ * 1.2, z: at.z }, feet: at.y, mode: 'stalk' as const } : { ...a, mode: 'dead' as const })),
    prowl: b.prowl!.map((x) => (x.pack === pack ? { ...x, knows: 'coming' as const, since: tickOf(2900), hadYou: tickOf(2999), sure: 1, sensed: { ...w.at, y: w.inside.y } } : x)), player: { ...b.player, at: { x: w.inside.x, z: w.inside.z }, feet: w.inside.y, yaw: Math.atan2(out.x, out.z), pitch: 0, underground: null, inside: null, sprintLeft: 6 } } }
  let inAt: number | null = null, bitAt: number | null = null, growl: number | null = null, growled: number | null = null, shot = false, died = false, by_: Row['by'] = null, bitOut = false, gaveUp: number | null = null, stays: string | null = null, never = false, late: string | null = null, sits: string | null = null, jumps: string | null = null, spins: string | null = null
  const been = new Set<number>(), trail = new Map<number, { readonly at: Vec2; readonly turned: number }[]>(), said = (a: Actor): string => `${a.id} at ${a.at.x.toFixed(1)}, ${a.at.z.toFixed(1)}, feet ${feetOf(level, a).toFixed(2)}, ${a.prowl?.does ?? a.mode}`
  /** One tick of the two of them: a jump up or down, and round and round on one spot. */
  const looks = (was: BreachAct, is: BreachAct, now: number): void => {
    for (const a of is.breach.actors) {
      const o = was.breach.actors[a.id]
      if (!two.has(a.id) || a.mode === 'dead' || o === undefined || o.mode === 'dead') continue
      const rise = feetOf(level, a) - feetOf(level, o)
      // As they are set down at its beginning the second of them is as high as the first.
      // Nor is one that the last sensor has set down somewhere else, unseen (breach/tide.ts).
      if (Math.abs(rise) > 0.4 && now > 0.5 && distance(a.at, o.at) < 2) jumps ??= `${now.toFixed(1)} s, ${rise.toFixed(2)} m: ${said(a)}`
      const t = trail.get(a.id) ?? [], turned = (t.at(-1)?.turned ?? 0) + turn(a.facing - o.facing), from = t[t.length - 5 * TICK_HZ]
      t.push({ at: a.at, turned })
      trail.set(a.id, t)
      if (from !== undefined && Math.abs(turned - from.turned) > 4 * Math.PI && t.slice(-5 * TICK_HZ).every((x) => distance(x.at, a.at) < 1.5)) spins ??= `${now.toFixed(1)} s: ${said(a)}`
    }
    const mind = (x: BreachAct): NonNullable<BreachAct['breach']['prowl']>[number] | undefined => x.breach.prowl?.find((m) => m.pack === pack), m = mind(is)
    if (mind(was)?.inside !== undefined && m?.inside === undefined) { gaveUp = now; been.clear() }
    const there = (a: Actor): boolean => inATunnel(level, a) || Math.abs(feetOf(level, a) - groundAt(level, a.at)) > 0.6 || distance(a.at, w.at) < 10, live = is.breach.actors.filter((a) => two.has(a.id) && a.mode !== 'dead')
    for (const a of live) if (!there(a)) been.add(a.id)
    if (gaveUp !== null && now - gaveUp > 8) for (const a of live) { const t = trail.get(a.id)!; if (Math.abs(feetOf(level, a) - groundAt(level, a.at)) > 0.6 || inATunnel(level, a) || feetOf(level, a) < w.outside.y + 1 && distance(a.at, w.outside) < 6 && !w.key.includes(':door:')) { if (t.length > 8 * TICK_HZ && t.slice(-8 * TICK_HZ).every((x) => distance(x.at, a.at) < 1)) sits ??= `${now.toFixed(1)} s: ${said(a)}, ${distance(a.at, w.at).toFixed(1)} m from it` } }
    // It minds him again, or hears him: that is another story, and not one of who is left there.
    if (m === undefined || m.inside !== undefined || m.knows === 'coming' || m.knows === 'searching' || m.knows === 'curious') { if (gaveUp !== null && now - gaveUp < 20 && now > gaveUp) gaveUp = null; return }
    if (gaveUp !== null && Math.abs(now - gaveUp - 40) < 0.5 / TICK_HZ) late = live.filter((a) => !been.has(a.id)).map((a) => `${said(a)}, ${distance(a.at, w.at).toFixed(1)} m from it`).join('; ') || null
    if (gaveUp !== null && Math.abs(now - gaveUp - 20) < 0.5 / TICK_HZ) { const at20 = live.filter(there); never = at20.some((a) => !been.has(a.id)); stays = at20.map((a) => `${said(a)}, ${distance(a.at, w.at).toFixed(1)} m from it${been.has(a.id) ? ', it had been off' : ''}`).join('; ') || null }
  }
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const p = act.breach.player, to = inATunnel(level, p) ? onwardInTunnel(level, p.at, deep, 1.5) : deep, moves = distance(p.at, deep) > 1.2 && (how !== 'waits' || tunnelMetres(level, p.at, w.inside) < 14)
    const input: FirstPersonInput = hand !== null ? hand(act) : how === 'stands' || !moves ? IDLE_INPUT : { ...IDLE_INPUT, moveZ: 1, sprint: how === 'runs', yawDelta: turn(Math.atan2(p.at.x - to.x, p.at.z - to.z) - p.yaw) }
    const next = advanceBreach(act, input)
    if (!next.ok || next.state.act !== 'breach') break
    if (next.events.some((e) => e.kind === 'hit' && e.hit.takenBy === 'player')) { died = true; break }
    const now = t / TICK_HZ
    looks(act, next.state, now)
    act = next.state
    if (inAt === null && below(act)) inAt = now
    if (next.events.some((e) => e.kind === 'tell')) growl = now
    if (next.events.some((e) => e.kind === 'shot' && e.hit !== null)) shot = true
    if (by_ === null && !inATunnel(level, act.breach.player)) by_ = act.breach.player.underground !== null ? 'hall' : act.breach.rooms?.move !== undefined ? 'door' : 'open way'
    if (by_ !== null && next.events.some((e) => e.kind === 'hurt')) bitOut = true
    if (bitAt === null && next.events.some((e) => e.kind === 'hurt') && inATunnel(level, p)) { bitAt = now; growled = growl === null ? null : now - growl }
  }
  return { how, door: w.key.includes(':door:'), inAt, bitAt, growled, shot, by: by_, bitOut, gone: !inATunnel(level, act.breach.player), left: below(act), died, gaveUp, stays, never, late, sits, jumps, spins }
}

type Unit = readonly [seed: number, area: number | null]
if (process.send !== undefined) process.on('message', ([seed, area]: Unit) => { let rows: Row[] = [], failed: string | undefined; try { if (area === null) isleOf(seed); else rows = areaOf(seed, area) } catch (e) { failed = String(e) } process.send!({ rows, failed }) })
else {
  const seeds = seedsOf(flags.get('islands') ?? '1-36').filter((s): s is number => s !== undefined), rows: Row[] = [], hands = Array.from({ length: number('jobs', 6) }, () => fork(import.meta.filename, process.argv.slice(2)))
  const all = async (units: readonly Unit[]): Promise<void> => {
    const todo = [...units]
    await Promise.all(hands.map(async (h) => { for (let u = todo.shift(); u !== undefined; u = todo.shift()) { const got = await new Promise<{ rows: Row[]; failed?: string }>((done) => { h.once('message', (m) => done(m as { rows: Row[] })); h.send(u!) }); if (got.failed !== undefined) console.log(`island ${u[0]}, area ${u[1]}: ${got.failed}`); rows.push(...got.rows) } }))
  }
  if (flags.has('keep')) await all(seeds.map((s) => [s, null]))
  await all(seeds.flatMap((s) => [0, 1, 2, 3, 4, 5].map((n): Unit => [s, n])))
  for (const h of hands) h.kill()
  const middle = (of: readonly number[]): string => (of.length === 0 ? '-' : [...of].sort((a, b) => a - b)[of.length >> 1]!.toFixed(1))
  console.log(`${new Set(rows.map((r) => r.where)).size} ways in on ${seeds.length} islands, ${new Set(rows.filter((r) => r.door).map((r) => r.where)).size} of them round doors\n\nhe          of   one came in  after s   bitten  after s   growl before it, shortest   bites without   he shot it   out of the tunnel   one left in it   dead`)
  for (const how of HOW) {
    const of = rows.filter((r) => r.how === how), came = of.filter((r) => r.inAt !== null), bit = of.filter((r) => r.bitAt !== null), told = bit.flatMap((r) => (r.growled === null ? [] : [r.growled]))
    console.log(`${how.padEnd(9)} ${String(of.length).padStart(4)} ${String(came.length).padStart(13)} ${middle(came.map((r) => r.inAt!)).padStart(8)} ${String(bit.length).padStart(8)} ${middle(bit.map((r) => r.bitAt!)).padStart(8)} ${(told.length === 0 ? '-' : Math.min(...told).toFixed(1)).padStart(27)} ${String(bit.length - told.length).padStart(15)} ${String(of.filter((r) => r.shot).length).padStart(12)} ${String(of.filter((r) => r.gone).length).padStart(19)} ${String(of.filter((r) => r.left).length).padStart(16)} ${String(of.filter((r) => r.died).length).padStart(6)}`)
  }
  console.log('\nhow he left the tunnel first, and in how many of those he was bitten after:')
  for (const how of HOW) { const of = rows.filter((r) => r.how === how), said = (['hall', 'door', 'open way'] as const).map((x) => { const its = of.filter((r) => r.by === x); return `${x} ${its.length} (${its.filter((r) => r.bitOut).length} bitten, one came in after him in ${its.filter((r) => r.inAt !== null).length})` }); console.log(`${how.padEnd(9)} ${said.join('; ')}; stayed ${of.filter((r) => r.by === null).length}`) }
  console.log('\nafter it, of the two:\nhe          gave up   not up and off 20 s later   nor at any time in them   nor in 40 s   sat still down there   a jump in height   round and round on the spot')
  for (const how of HOW) { const of = rows.filter((r) => r.how === how), n = (is: (r: Row) => boolean): string => String(of.filter(is).length); console.log(`${how.padEnd(9)} ${n((r) => r.gaveUp !== null).padStart(9)} ${n((r) => r.stays !== null).padStart(27)} ${n((r) => r.never).padStart(26)} ${n((r) => r.late !== null).padStart(13)} ${n((r) => r.sits !== null).padStart(22)} ${n((r) => r.jumps !== null).padStart(18)} ${n((r) => r.spins !== null).padStart(29)}`) }
  const after = rows.flatMap((r) => ([['stays', r.stays], ['late', r.late], ['sits', r.sits], ['jumps', r.jumps], ['turns', r.spins]] as const).flatMap(([what, x]) => (x === null ? [] : [`${r.where} ${r.how} ${what}: ${x}`])))
  if (after.length > 0) console.log(`\nof those:\n${after.slice(0, number('shows', 30)).join('\n')}`)
  const odd = rows.filter((r) => r.died || r.left || (r.bitAt !== null && r.growled === null) || r.inAt === null)
  if (odd.length > 0) console.log(`\nto look at:\n${odd.slice(0, 24).map((r) => `${r.where} ${r.how}: ${r.died ? 'he died' : r.left ? 'one is still in there' : r.inAt === null ? 'nobody came in' : 'a bite without a growl'}`).join('\n')}`)
}
