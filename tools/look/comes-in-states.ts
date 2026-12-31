// Usage: node tools/look/comes-in-states.ts OUTDIR [--seed=5] [--area=0] [--days=14] [--keep=DIR] [--only=film,head,ramp,tunnel,light,beside,large,eyes]
// Nights for the page (`?state=`) of what comes to him in his keepers' tunnels, each found by letting the night go by from a beginning that is set up. film: he stands well in, his back to the ramp, a pair is after him, and one of it is about to come down
// by the arch whose bars he wound up. head, ramp, tunnel: the same from where he sees it, at the head of the ramp, on it, in the tunnel. light: a pen's animal on the grate, looking down at him who stands in its light. large: a pen's large one over a grate.
// beside: he is by that grate in the dark. eyes: from the ground beside a grate, down through it at one who stands where he stood.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT, type Actor, type BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { LandGrate } from '../../src/contract/land.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { inATunnel, underGrate } from '../../src/core/breach/aloft.ts'
import { openWays } from '../../src/core/breach/animals/comesIn.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { pensIn } from '../../src/core/breach/roomPlace.ts'
import { LAND_LOOK } from '../../src/core/data/land.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { onwardInTunnel, tunnelMetres, tunnelNet } from '../../src/core/ground/tunnelNet.ts'
import { openNear } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { floorBelow } from '../../src/core/land/place/below.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k!, v ?? ''] as const })), out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '.audit/comes-in'
const seed = Number(flags.get('seed') ?? 5), days = Number(flags.get('days') ?? 14), n = Number(flags.get('area') ?? 0), only = (flags.get('only') ?? 'film,head,ramp,tunnel,light,beside,large,eyes').split(','), keep = flags.get('keep'), kept = keep === undefined ? null : join(keep, `grates-${seed}-${days}.v8`)
const isle: Isle = kept !== null && existsSync(kept) ? (deserialize(readFileSync(kept)) as Isle) : playIsle(seed, landingZoo(seed), 'sensible', days, { keepers: 'tunnel' }).isle
if (kept !== null && !existsSync(kept)) { mkdirSync(keep!, { recursive: true }); writeFileSync(kept, serialize(isle)) }
const j = startJourney(isle), laid = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: j.areas[n]! } }), { level, breach: b } = laid, dug = level.land!.below!
mkdirSync(out, { recursive: true })
const keeps = (name: string, act: BreachAct, said: string): void => { writeFileSync(join(out, `${name}.json`), JSON.stringify(act)); console.log(`${name}: ${said}`) }
const step = (act: BreachAct): BreachAct => { const next = advanceBreach(act, IDLE_INPUT); if (!next.ok || next.state.act !== 'breach') throw new Error('the night has ended'); return next.state }
const yawTo = (p: Vec2, q: Vec2): number => Math.atan2(p.x - q.x, p.z - q.z)
const night = (more: Partial<BreachState>, at: Vec2, feet: number, yaw: number, pitch = 0): BreachAct => ({ ...laid, breach: { ...b, opening: null, map: b.map ?? pickUpMap(level, b.tick), phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, ...more, player: { ...b.player, at, feet, yaw, pitch, underground: null, inside: null, sprintLeft: 6 } } })

// ---- down the ramp after him
const m = dug.mouths[0], free = level.prowl?.rounds.find((r) => r.pen === undefined && b.actors.some((a) => a.pack === r.pack && a.kind === 'velociraptor'))?.pack
if (m !== undefined && free !== undefined && only.some((k) => ['film', 'head', 'ramp', 'tunnel'].includes(k))) {
  const foot = add(m.at, scale(m.out, -1.6)), net = tunnelNet(level)!, far = net.at.filter((p) => tunnelMetres(level, p, foot) < 60).reduce((a, c) => (tunnelMetres(level, c, foot) > tunnelMetres(level, a, foot) ? c : a))
  // Straight in from the arch as far as one sees from there, and no farther than twelve metres.
  let at: Vec2 = foot
  while (tunnelMetres(level, at, foot) < 12) { const to = onwardInTunnel(level, at, far, 1); if (distance(to, at) < 0.1 || Math.abs((to.x - m.at.x) * m.out.z - (to.z - m.at.z) * m.out.x) > 0.6) break; at = to }
  const by = add(m.at, scale(m.out, m.long + 7)), start = openNear(level, 'small', { ...by, y: groundAt(level, by) }, 6)!, feet = floorBelow(dug, at.x, at.z)!, back = yawTo(at, m.at)
  let k = 0
  const chased = (yaw: number): BreachAct => { k = 0; return night({ rooms: { ...b.rooms!, arches: dug.mouths.map(() => 1) }, actors: b.actors.map((a) => (a.pack === free ? { ...a, at: { x: start.x + k++ * 1.2, z: start.z }, feet: start.y, mode: 'stalk' as const } : { ...a, mode: 'dead' as const, gone: tickOf(1) } as Actor)), prowl: b.prowl!.map((x) => (x.pack === free ? { ...x, knows: 'coming' as const, since: tickOf(2900), hadYou: tickOf(2999), sure: 1, sensed: { ...m.at, y: m.y } } : x)) }, at, feet, yaw) }
  if (only.includes('film')) keeps('film', chased(back + Math.PI), `he stands ${tunnelMetres(level, at, foot).toFixed(1)} m in; the ramp is behind him (yaw ${((back * 180) / Math.PI).toFixed(0)} looks up it)`)
  const way = openWays(level, chased(0).breach.rooms).find((w) => w.key === `below:bars:${m.cell}`)!, one = (act: BreachAct): Actor | undefined => act.breach.actors.find((a) => a.id === act.breach.prowl!.find((x) => x.pack === free)?.inside?.who)
  const nearer = (act: BreachAct, by: number): BreachAct => { const p = add(m.at, scale(m.out, -by)); return { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: p, feet: floorBelow(dug, p.x, p.z)!, pitch: 0.2 } } } }
  const till: readonly (readonly [string, (a: Actor) => boolean])[] = [['head', (a) => distance(a.at, way.head) < 0.9], ['ramp', (a) => distance(a.at, m.at) < m.long * 0.55 && !inATunnel(level, a)], ['tunnel', (a) => inATunnel(level, a) && distance(a.at, at) < 7]]
  for (const [name, is] of till) {
    if (!only.includes(name)) continue
    // Up the ramp he sees from near its arch alone, and its head from under that.
    let act = name === 'tunnel' ? chased(back) : nearer(chased(back), name === 'head' ? 0.6 : 3)
    for (let t = 0; t < 14 * TICK_HZ; t++) { const a = one(act); if (a !== undefined && is(a)) { keeps(name, act, `after ${(t / TICK_HZ).toFixed(1)} s, ${distance(a.at, act.breach.player.at).toFixed(1)} m from him`); break } act = step(act) }
  }
}

// ---- at a grate
const [lx, , lz] = LAND_LOOK.grate.to
/** Under a grate where its light falls, or so far along the tunnel from there. */
const under = (g: LandGrate, metres: number): { readonly at: Vec2; readonly feet: number } | null => { for (const s of [metres, -metres]) { const at = { x: g.at.x - lx * 2 + (g.northSouth ? 0 : s), z: g.at.z - lz * 2 + (g.northSouth ? s : 0) }, feet = floorBelow(dug, at.x, at.z); if (feet !== undefined) return { at, feet } } return null }
/** The same moment from the dark beside the grate: the light that falls through it is gone. */
function fromBeside(act: BreachAct, g: LandGrate): void {
  const d = under(g, 3.4)
  if (d !== null) keeps('largeBeside', { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: d.at, feet: d.feet, yaw: yawTo(d.at, g.at), pitch: 0.05 } } }, 'the same, from the dark beside it')
}
for (const pair of [true, false]) {
  const name = pair ? 'light' : 'large'
  if (!only.includes(name) && !(pair && (only.includes('beside') || only.includes('eyes')))) continue
  const found = pensIn(level).flatMap((x) => { const k = x.h.keeps?.over?.[0], g = k === undefined ? undefined : dug.grates.find((q) => distance(q.at, x.h.keeps!.ring[k]!) < 0.1); return g === undefined || (x.h.keeps!.pack !== null) !== pair ? [] : [{ x, g }] })[0]
  if (found === undefined) { console.log(`${name}: no such pen in this area`); continue }
  const { x, g } = found, s = under(g, 0)!, up = { rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z) => ({ ...z, risen: z.risen.map(() => tickOf(1)) })) } }, off = g.northSouth ? { x: 0, z: 1.1 } : { x: 1.1, z: 0 }, at = { x: s.at.x + off.x * 0.8, z: s.at.z + off.z * 0.8 }
  let act = night(up, at, s.feet, yawTo(at, g.at), 0.95)
  if (underGrate(level, act.breach.player) === null) console.log(`${name}: he is not in the light there`)
  const mine = (a: Actor): boolean => a.mode !== 'dead' && (pair ? a.pack === x.h.keeps!.pack : a.pack === null && a.pen === x.h.pen)
  for (let t = 0; t < 260 * TICK_HZ && only.includes(name); t++) {
    act = step(act)
    if (act.breach.actors.some((a) => mine(a) && distance(a.at, g.at) < 0.7 && (pair ? a.prowl?.does === 'sniffs' : a.above?.until !== undefined))) { for (let k = 0; k < 20; k++) act = step(act); keeps(name, act, `after ${(t / TICK_HZ).toFixed(0)} s the pen's ${act.breach.actors.find(mine)!.kind} stands on the grate of ${g.cell}`); if (!pair) fromBeside(act, g); break }
  }
  if (!pair) continue
  const d = under(g, 3.4)
  if (d !== null && only.includes('beside')) keeps('beside', night(up, d.at, d.feet, yawTo(d.at, g.at), 0.05), 'he stands in the dark beside it')
  if (only.includes('eyes')) {
    // From its place, down through the grate, at a man who lies in the light, and at one who lies as far off as `beside`: he himself is not to be seen in his own picture.
    const p = { x: g.at.x + off.x * 1.9, z: g.at.z + off.z * 1.9 }, away = b.actors.map((a) => ({ ...a, mode: 'dead' as const, gone: tickOf(1) }) as Actor)
    for (const [name, metres] of [['eyes', 0.3], ['eyesBeside', 2.6]] as const) {
      const lies = under(g, metres)
      if (lies === null) continue
      const man = { tick: tickOf(2000), cause: null, takenBy: 1, died: true, by: 0, feet: lies.feet, fell: { at: lies.at, yaw: g.northSouth ? Math.PI / 2 : 0 }, downAt: tickOf(2010), seenAt: tickOf(2011) } as unknown as BreachState['hits'][number]
      keeps(name, night({ actors: away, hits: [man] }, p, groundAt(level, p), yawTo(p, g.at), -0.75), `a man lies ${metres} m along the tunnel from where the light falls`)
    }
  }
}
