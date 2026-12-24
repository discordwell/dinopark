// The floors of a laid area one can walk on under a roof with no burning lamp in sight: node .audit/j/dark.ts [metres]
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { netOf, nodeCentre } from '../../src/core/ground/ways.ts'
import { planOf, placed } from '../../src/level/built.ts'
import { houseLamps } from '../../src/core/view/builtView.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { worldOf } from '../../src/core/ground/world.ts'
const reach = Number(process.argv[2]) || 8
const isles = (process.argv[3] ?? "1,2,3").split(",").map(Number).map((s) => [s, playIsle(s, landingZoo(s), 'sensible', 24, { desk: 'good' }).isle] as const)
const seen = new Set<string>(), done = new Set<string>()
for (const [seed, isle] of isles) for (const a of startJourney(isle).areas) {
  if (seen.has(a)) continue
  seen.add(a)
  const j0 = startJourney(isle), order = j0.areas.filter((x) => x !== a).slice(0, 1)
  const act = layLeg(isle, a === 'landing' ? j0 : { ...j0, seen: [...order, a], done: order, leg: { kind: 'area', area: a } } as never), { level } = act
  const houses = level.houses!.houses, lamps = houseLamps(level, 0).filter((l) => l.on && (l.light?.power ?? 1) > 0)
  console.log(`== ${a} (seed ${seed}): ${houses.length} houses, ${lamps.length} lamps`)
  const net = netOf(level), cells = new Map<string, { x: number; z: number; y: number; d: number; house: string }>()
  const boxes = houses.map((h) => { const slabs = planOf(h).parts.filter((p) => (p.k === 'slab' && p.top > 2.6) || p.k === 'gable'); return { h, slabs: slabs.map((s: any) => { const [p, q] = [placed(h, s.min), placed(h, s.max)]; return { min: { x: Math.min(p.x, q.x), z: Math.min(p.z, q.z) }, max: { x: Math.max(p.x, q.x), z: Math.max(p.z, q.z) }, top: s.top } }) } })
  // What he can come to from the gate, a metre at a time.
  const at = new Map<string, number[]>(); for (let n = 0; n < net.y.length; n++) if ((net.open[n]! & 1) !== 0) { const p = nodeCentre(net, n), k = `${Math.floor(p.x)}:${Math.floor(p.z)}`; at.set(k, [...(at.get(k) ?? []), n]) }
  const set = worldOf(level).set, g = level.way!.town.at, start = [...at.values()].flat().reduce((a, b) => { const [p, q] = [nodeCentre(net, a), nodeCentre(net, b)]; return Math.hypot(q.x - g.x, q.z - g.z) < Math.hypot(p.x - g.x, p.z - g.z) ? b : a })
  const come = new Set<number>([start]), todo = [start]
  while (todo.length > 0) { const n = todo.pop()!, p = nodeCentre(net, n); for (const [i, l] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const m of at.get(`${Math.floor(p.x) + i!}:${Math.floor(p.z) + l!}`) ?? []) {
    if (come.has(m)) continue
    const q = nodeCentre(net, m)
    if (Math.abs(q.y - p.y) > 0.75) continue
    const d = Math.hypot(q.x - p.x, q.z - p.z)
    if (raycast(set, p, { x: (q.x - p.x) / d, z: (q.z - p.z) / d }, d, (c) => c.blocksMove && !c.id.startsWith('edge:') && !c.id.startsWith('pipe:') && (c.band === undefined || (c.band.from < p.y + 0.9 && c.band.to > p.y + 0.6))) !== null) continue
    come.add(m); todo.push(m)
  } }
  for (let n = 0; n < net.y.length; n++) {
    if (!come.has(n)) continue
    const p = nodeCentre(net, n)
    const under = boxes.find((b) => b.slabs.some((s) => p.x > s.min.x && p.x < s.max.x && p.z > s.min.z && p.z < s.max.z && s.top > p.y + 1.6 && s.top < p.y + 14))
    if (under === undefined) continue
    let d = Infinity
    for (const l of lamps) {
      const at = { x: l.at.x, z: l.at.z }, y = l.lightY ?? l.at.y, gap = Math.hypot(at.x - p.x, at.z - p.z)
      if (gap > 24 || Math.abs(y - p.y) > 7 || gap >= d) continue
      const dir = { x: (at.x - p.x) / Math.max(gap, 1e-6), z: (at.z - p.z) / Math.max(gap, 1e-6) }
      if (gap > 0.6 && raycast(worldOf(level).set, p, dir, gap - 0.4, (c) => c.blocksSight && !c.id.includes("gable") && !c.id.includes("roof") && (c.band === undefined || (c.band.from < (p.y + 1.4 + y) / 2 && c.band.to > (p.y + 1.4 + y) / 2))) !== null) continue
      d = gap
    }
    cells.set(`${Math.floor(p.x)}:${Math.floor(p.z)}:${Math.round(p.y / 3)}`, { ...p, d, h: under.h } as any)
  }
  for (const H of houses) {
    if (done.has(H.plan)) continue
    done.add(H.plan)
    const o = placed(H, { x: 0, z: 0 }), ux = placed(H, { x: 1, z: 0 }), uz = placed(H, { x: 0, z: 1 })
    const at2 = (p: any) => { const [dx, dz] = [p.x - o.x, p.z - o.z]; return { x: Math.floor((dx * (ux.x - o.x) + dz * (ux.z - o.z)) / 2), z: Math.floor((dx * (uz.x - o.x) + dz * (uz.z - o.z)) / 2) } }
    const own = [...cells.values()].filter((c: any) => c.h === H)
    for (const [name, on] of [['ground', (y: number) => y < 1.7], ['up', (y: number) => y >= 1.7]] as const) {
      const grid = new Map<string, number>()
      for (const c of own as any[]) if (on(c.y)) { const q = at2(c), k = `${q.x}:${q.z}`; grid.set(k, Math.min(grid.get(k) ?? Infinity, c.d)) }
      const bad = own.filter((c: any) => on(c.y) && c.d > 9).length, all = own.filter((c: any) => on(c.y)).length
      if (all < 12) continue
      for (const l of level.houses!.cartridges ?? []) { const q = at2(l.at), k = `${q.x}:${q.z}`; if (grid.has(k)) grid.set(k, -1 - (grid.get(k)! > 9 ? 1 : 0)) }
      console.log(`== ${a} ${H.plan} ${name}: ${bad} of ${all} m2 dark; one mark is two metres; o rounds in light, X rounds in the dark`)
      const ks = [...grid.keys()].map((k) => k.split(':').map(Number) as [number, number]), [x0, x1, z0, z1] = [Math.min(...ks.map((k) => k[0])), Math.max(...ks.map((k) => k[0])), Math.min(...ks.map((k) => k[1])), Math.max(...ks.map((k) => k[1]))]
      for (let z = z0; z <= z1; z++) console.log(String(z * 2).padStart(4), Array.from({ length: x1 - x0 + 1 }, (_, i) => { const d = grid.get(`${x0 + i}:${z}`); return d === undefined ? ' ' : d === -1 ? 'o' : d === -2 ? 'X' : d > 9 ? '#' : '.' }).join(''), z === z0 ? `x from ${x0 * 2}` : '')
    }
  }
}
