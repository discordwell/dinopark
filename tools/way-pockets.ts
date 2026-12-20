// Usage: node tools/way-pockets.ts [built parks, default 0] [--step <metres>]
// lane/way, 2026-12-20 (the coordinator's 04:47Z, stranger B on sprawling: eleven minutes outside the park's outer fence,
// penned between water and rails): is there a place a player can walk to from the post with no way back to every ring?
// Walked as the player walks (movePlayer: the colliders, the corner and post rounding, the site's edge), not by the
// nav grid: from the post, every point a grid of `step` metres reaches by a step in any of 8 ways is a node, and a node
// that cannot reach the cell of each ring (the airstrip's radio, the town's gate, each ringed job) by such steps is in
// a pocket. One line a park: the nodes reached, the pocket nodes and where the largest pocket lies.
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { doorRelaysOf } from '../src/core/breach/power.ts'
import { groundSpeedAt, movePlayer } from '../src/core/breach/player.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'
import type { BreachAct } from '../src/contract/game.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: number): number => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : or)
const STEP = flag('--step', 2)
const count = Number(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--step') ?? 0)

export function pockets(act: BreachAct, step = STEP): { reached: number; pocket: Vec2[] } {
  const { level } = act
  const back = level.way?.checkpoint.back
  if (back === undefined || back === null) return { reached: 0, pocket: [] }
  const key = (p: Vec2): string => `${Math.round(p.x / step)},${Math.round(p.z / step)}`
  const base = { ...act.breach.player, underground: null, inside: null }
  const at = new Map<string, Vec2>()
  const edges = new Map<string, Set<string>>()
  const queue: Vec2[] = [back.at]
  at.set(key(back.at), back.at)
  while (queue.length > 0) {
    const p = queue.pop()!
    const k = key(p)
    // A step of one and a half grid spaces on the ground it starts from (slow ground, forest, is slower).
    const dt = (1.5 * step) / (PLAYER.walk * Math.max(0.1, groundSpeedAt(level, p)))
    const out = new Set<string>()
    for (let d = 0; d < 8; d++) {
      const moved = movePlayer(level, { ...base, at: p, yaw: (d * Math.PI) / 4 }, { ...IDLE_INPUT, moveZ: 1 }, dt).player.at
      if (distance(moved, p) < step * 0.25) continue
      const mk = key(moved)
      if (mk === k) continue
      out.add(mk)
      if (!at.has(mk)) {
        at.set(mk, moved)
        queue.push(moved)
      }
    }
    edges.set(k, out)
  }
  // Back from each ring: the nodes from which every ring is reached.
  const way = level.way!
  const rings = [way.airfield.radio, way.town.gate.at, ...doorRelaysOf(level).map((id) => level.relays.find((r) => r.id === id)!.box)]
  const into = new Map<string, string[]>()
  for (const [from, outs] of edges) for (const to of outs) (into.get(to) ?? into.set(to, []).get(to)!).push(from)
  const reach: Set<string>[] = []
  for (const r of rings) {
    // The nodes within reach of the ring (a lever's reach, a gate's width).
    const seeds = [...at].filter(([, p]) => distance(p, r) <= Math.max(5, step * 1.5)).map(([k]) => k)
    const seen = new Set(seeds)
    const stack = [...seeds]
    while (stack.length > 0) for (const f of into.get(stack.pop()!) ?? []) if (!seen.has(f)) (seen.add(f), stack.push(f))
    reach.push(seen)
  }
  const pocket = [...at].filter(([k]) => reach.some((seen) => !seen.has(k))).map(([, p]) => p)
  return { reached: at.size, pocket }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0
  for (const p of wayParks(count)) {
    const { reached, pocket } = pockets(p.act)
    if (pocket.length > 0) bad++
    const mid = pocket.length === 0 ? '' : ` around ${Math.round(pocket.reduce((s, q) => s + q.x, 0) / pocket.length)},${Math.round(pocket.reduce((s, q) => s + q.z, 0) / pocket.length)}`
    console.log(`${p.name.padEnd(13)} reached ${reached} pocket ${pocket.length}${mid}`)
  }
  console.log(`\nparks with a pocket: ${bad}`)
}
