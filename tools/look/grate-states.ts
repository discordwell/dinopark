// Usage: node tools/look/grate-states.ts OUT.json [--seed=5] [--days=14] [--kind=small|large] [--seconds=90] [--before=5] [--beside=2.5] [--turn=0] [--up] [--list] [--keep=DIR]
// A night in which he stands in a tunnel beside an iron grate and an animal on its own round is about to go over it: found by letting the night go by, not set up. `beside`: metres from the grate's middle along the tunnel; `turn`: he looks so many degrees to the right of straight along it, by which what he holds is not before the light.
// --list names every going-over that is found and writes nothing. --up: the animals of the pens that sleep or feed are up and on their round. --keep: a folder the island's nights are kept in, for playing it to its last day takes half a minute.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT, type Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { LandGrate } from '../../src/contract/land.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { LAND } from '../../src/core/data/land.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { floorBelow } from '../../src/core/land/place/below.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k!, v ?? ''] as const })), out = process.argv.slice(2).find((a) => !a.startsWith('--'))
const number = (k: string, or: number): number => Number(flags.get(k) ?? or), seed = number('seed', 5), before = number('before', 5), beside = number('beside', 2.5), kind = flags.get('kind') ?? 'small'
/** Its middle so near the opening, some of it is over that. */
const REACHES = 0.4
/** Looked at along a tunnel, and not at its end. */
const BEYOND = 6
const LARGE = new Set(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus', 'brachiosaurus'])
const days = number('days', 14), keep = flags.get('keep'), kept = keep === undefined ? null : join(keep, `isle-${seed}-${days}.v8`)
const legsOf = (): { readonly area: string; readonly act: BreachAct }[] => {
  if (kept !== null && existsSync(kept)) return deserialize(readFileSync(kept)) as ReturnType<typeof legsOf>
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { keepers: 'tunnel' }).isle, j = startJourney(isle)
  const legs = j.areas.map((area, n) => ({ area: String(area), act: layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }) }))
  if (kept !== null) { mkdirSync(keep!, { recursive: true }); writeFileSync(kept, serialize(legs)) }
  return legs
}

/** Along the tunnel from a grate, on the side from which he looks farthest down it: where he stands, which way he looks, back along the tunnel at it, and so many metres it goes on behind the grate. */
function stands(act: BreachAct, g: LandGrate, metres: number): { readonly at: Vec2; readonly yaw: number; readonly feet: number; readonly beyond: number } | null {
  const along = (m: number): Vec2 => (g.northSouth ? { x: g.at.x, z: g.at.z + m } : { x: g.at.x + m, z: g.at.z }), floor = (m: number): number | undefined => { const p = along(m); return floorBelow(act.level.land!.below, p.x, p.z) }
  return [1, -1].flatMap((s) => {
    const at = along(s * metres), feet = floor(s * metres)
    if (feet === undefined) return []
    let beyond = 0
    while (beyond < 24 && floor(-s * (beyond + 0.5)) !== undefined) beyond += 0.5
    return [{ at, feet, beyond, yaw: Math.atan2(at.x - g.at.x, at.z - g.at.z) }]
  }).sort((p, q) => q.beyond - p.beyond)[0] ?? null
}
const put = (act: BreachAct, { at, yaw, feet }: Omit<NonNullable<ReturnType<typeof stands>>, 'beyond'>): BreachAct => ({ ...act, breach: { ...act.breach, opening: null, map: act.breach.map ?? pickUpMap(act.level, act.breach.tick), phase: 'crossing', armed: true, ...(flags.has('up') && act.breach.rooms !== undefined ? { rooms: { ...act.breach.rooms, zones: act.breach.rooms.zones.map((z) => ({ ...z, stirred: z.stirred.map(() => 1), risen: z.risen.map((r) => r ?? tickOf(0)) })) } } : {}), tick: tickOf(Math.max(act.breach.tick as number, 60 * TICK_HZ)), player: { ...act.breach.player, at, feet, yaw: yaw - (number('turn', 0) * Math.PI) / 180, pitch: -0.24, underground: null, inside: null } } })
const onward = (act: BreachAct): BreachAct | null => { const n = advanceBreach(act, IDLE_INPUT); return n.ok && n.state.act === 'breach' ? n.state : null }
/** How far an animal's middle lies from the opening itself. */
const off = (a: Pick<Actor, 'at'>, g: LandGrate): number => { const T = LAND.tunnel.grate, h = g.northSouth ? { x: T.across, z: T.along } : { x: T.along, z: T.across }; return Math.hypot(Math.max(0, Math.abs(a.at.x - g.at.x) - h.x), Math.max(0, Math.abs(a.at.z - g.at.z) - h.z)) }

for (const [n, { area, act: laid }] of legsOf().entries()) {
  const below = laid.level.land?.below
  if (below === undefined || below.grates.length === 0) continue
  const first = below.grates.map((g) => stands(laid, g, beside)).find((s) => s !== null)
  if (!first) continue
  const over: { readonly g: LandGrate; readonly who: Actor; readonly tick: number }[] = [], within = new Map<string, boolean>()
  let act: BreachAct | null = put(laid, first)
  for (let t = 0; act !== null && t < number('seconds', 90) * TICK_HZ; t++) {
    for (const a of act.breach.actors) if (a.mode !== 'dead') for (const g of below.grates) {
      const key = `${a.id}:${g.cell}`, now = off(a, g) === 0 && Math.abs(groundAt(act.level, a.at) - g.top) < 0.6
      if (now && within.get(key) !== true && t > before * TICK_HZ) over.push({ g, who: a, tick: t })
      within.set(key, now)
    }
    act = onward(act)
  }
  for (const o of over) console.log(`island ${seed}, area ${n} ${area}: ${o.who.kind} ${o.who.id} (${o.who.mode}${o.who.penned === undefined ? '' : ` ${o.who.penned}`}) over the grate of ${o.g.cell} at ${o.g.at.x.toFixed(1)}, ${o.g.at.z.toFixed(1)}, top ${o.g.top.toFixed(1)}, after ${(o.tick / TICK_HZ).toFixed(1)} s; ${stands(laid, o.g, beside)?.beyond ?? 0} m of tunnel behind it`)
  if (flags.has('list') || out === undefined) continue
  for (const o of over) {
    const at = LARGE.has(o.who.kind) === (kind === 'large') ? stands(laid, o.g, beside) : null
    if (at === null || at.beyond < BEYOND) continue
    // From the first again with him where he is to stand; and it does come.
    let go: BreachAct | null = put(laid, at)
    for (let t = 0; go !== null && t < o.tick - before * TICK_HZ; t++) go = onward(go)
    let then = go
    for (let t = 0; then !== null && t < (before + 3) * TICK_HZ && !then.breach.actors.some((a) => a.id === o.who.id && off(a, o.g) < REACHES); t++) then = onward(then)
    if (go === null || then === null || !then.breach.actors.some((a) => a.id === o.who.id && off(a, o.g) < REACHES)) continue
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, JSON.stringify(go))
    console.log(`kept: ${out}, ${before} s before ${o.who.kind} ${o.who.id} goes over ${o.g.cell}; he stands at ${at.at.x.toFixed(2)}, ${at.at.z.toFixed(2)} and looks ${((at.yaw * 180) / Math.PI).toFixed(0)}`)
    process.exit(0)
  }
}
