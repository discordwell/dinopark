// Usage: node tools/look/cross-places.ts FROM-TO [DAYS]
// Where he can be filmed going over his island by day (tools/look/cross-film.ts): an arch between two zones, a station not far from it in the zone beyond, and from there a short gondola over land that is
// nobody's into a third zone, on islands FROM to TO as a scripted player has built them in so many days. The shortest first, a line each, as the film tool takes it: SEED/DAYS/ZONE,CELL/POSTS.
import { areaAct } from '../../src/core/areas/acts.ts'
import { ISLAND, postBy } from '../../src/core/areas/farGround.ts'
import { farWays } from '../../src/core/areas/farPlayers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { areaUnder, type FarPost } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import { archWays, pavedWay } from '../../src/core/testing/archWays.ts'

const [from_, to_] = (process.argv[2] ?? '1-10').split('-').map(Number) as [number, number], days = Number(process.argv[3] ?? 22), CELL = 24
/** Metres of the line over nobody's land at the least, and of the whole at the most; and the kinds of zone the first two are of, where guests are. */
const OFF = 48, LONG = Number(process.env.LONG ?? 330), LIVELY = /^(landing|safari|aviary|hatchery|stables)/
const rows: { readonly metres: number; readonly text: string }[] = []
for (let seed = from_; seed <= to_; seed++) {
  const { isle } = playIsle(seed, landingZoo(seed), 'squares', days), rich = { ...isle, cashM: 1e5 }, ids = isle.areas.map((a) => a.id), ways = archWays(isle, 2)
  const at = (p: FarPost): { readonly x: number; readonly z: number } => { const q = postAt(postBy(isle, p.post, p.zone, ISLAND)); return { x: q.x * CELL, z: q.y * CELL } }
  for (const from of ids) for (const to of ids) for (const posts of from === to || !LIVELY.test(from) ? [] : farWays(rich, from, to, 2, 3)) {
    const spots = posts.map(at), first = posts[0]!
    let long = 0, off = 0
    for (let i = 1; i < spots.length; i++) {
      const [p, q] = [spots[i - 1]!, spots[i]!], d = Math.hypot(p.x - q.x, p.z - q.z), n = Math.ceil(d / 4)
      long += d
      for (let k = 0; k < n; k++) if (!areaUnder(isle, { x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n })) off += d / n
    }
    if (off < OFF || long > LONG || first.post.what !== 'station') continue
    const out = areaAct(rich, { do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } })
    if (!out.ok) continue
    for (const { arch } of ways) for (const [p, q] of [[arch.a, arch.b], [arch.b, arch.a]] as const) {
      const way = q.id === from && p.id !== to && LIVELY.test(p.id) ? pavedWay(out.isle, p, { id: from, cell: first.post.door }) : null
      if (!way) continue
      const foot = way.slice(1).reduce((n, r, i) => n + Math.hypot(r.x - way[i]!.x, r.z - way[i]!.z), 0)
      rows.push({ metres: foot + long, text: `${ids.length} zones, ${isle.guests.toFixed(0)} guests; ${foot.toFixed(0)} m on foot from ${p.id} by ${arch.at.x},${arch.at.z}, ${long.toFixed(0)} m by gondola, ${off.toFixed(0)} of them over nobody's land, to ${to}: ${seed}/${days}/${p.id},${p.cell}/${JSON.stringify(posts)}` })
    }
  }
}
for (const r of rows.sort((a, b) => a.metres - b.metres).slice(0, 12)) console.log(String(Math.round(r.metres)).padStart(4), r.text)
