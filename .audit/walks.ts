// He walks through all of day-7's areas, along every path and straight across, and another eye says when he was held by nothing and when he went through something:
//   node .audit/run.mjs .audit/walks.ts [area ...]      (AREAS=landing,safari)
import { MAN, floorAt, goes, roomAt, standNear, wetAt, worldMaker, type DrawnWorld, type Stand } from '../src/core/geom/drawnWorld.ts'
import { isPath, xOf, yOf } from '../src/core/frontback/park.ts'
import { footing } from '../src/game/areas/footing.ts'
import { seenIn, type Seen } from './seen.ts'
import { left, stageOf } from './stageOf.ts'

const DT = 1 / 60, PACE = 3
interface Told { readonly what: string; readonly x: number; readonly z: number; readonly name: string }
interface Sum { metres: number; pictures: number; stops: number; told: Told[]; jolts: number; walks: number; came: number }

/** What is in sight in his way within 0.7 m of his middle, at any height a man would bump into it. */
function before(seen: Seen, s: Stand, dx: number, dz: number): string | null {
  // A face that lies flat at his waist is met by looking down on it and up at it.
  for (const d of Array.from({ length: 24 }, (_, i) => 0.05 + i * 0.025)) for (const [y, up] of [[1.72, -1], [0.45, 1]] as const) for (const a of [0, 0.7, -0.7]) { const c = Math.cos(a), n = Math.sin(a), hit = seen.ray(s.x + (dx * c - dz * n) * d, s.feet + y, s.z + (dx * n + dz * c) * d, 0, up, 0, 1.27); if (hit) return hit.name }
  for (const h of [0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.68]) for (const a of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1, 1.25, -1.25]) {
    const c = Math.cos(a), n = Math.sin(a), hit = seen.ray(s.x, s.feet + h, s.z, dx * c - dz * n, 0, dx * n + dz * c, 0.6)
    if (hit) return hit.name
  }
  return null
}
const walk = (w: DrawnWorld, seen: Seen, sum: Sum, from: Stand, to: { x: number; z: number }, seconds: number, aim: boolean): { s: Stand; came: boolean; by: string | null } => {
  let s = from, slow = 0, dx = to.x - s.x, dz = to.z - s.z
  let l = Math.hypot(dx, dz) || 1
  dx /= l; dz /= l
  for (let t = 0; t < seconds; t += DT) {
    if (aim) { dx = to.x - s.x; dz = to.z - s.z; l = Math.hypot(dx, dz); if (l < 0.6) return { s, came: true, by: null }; dx /= l; dz /= l }
    const n = goes(w, s, dx * PACE * DT, dz * PACE * DT, DT), gone = Math.hypot(n.x - s.x, n.z - s.z)
    sum.pictures++; sum.metres += gone
    if (Math.abs(n.feet - s.feet) > 0.25 && n.falls === 0 && s.falls === 0) sum.jolts++
    if (gone > 1e-4) for (const h of [0.6, 0.9, 1.2, 1.6]) {
      const hit = seen.ray(s.x, s.feet + h, s.z, (n.x - s.x) / gone, 0, (n.z - s.z) / gone, gone + 0.02, false)
      if (hit) { if (!sum.told.some((q) => q.what === 'THROUGH' && Math.hypot(q.x - s.x, q.z - s.z) < 1.5)) sum.told.push({ what: 'THROUGH', x: s.x, z: s.z, name: `${hit.name} at ${h}` }); break }
    }
    slow = gone < PACE * DT * 0.25 ? slow + DT : 0
    s = n
    // Slid along something so far that it is another line he is on.
    if (!aim && Math.abs((s.x - from.x) * dz - (s.z - from.z) * dx) > 5) return { s, came: false, by: 'slid' }
    if (slow > 0.4) {
      sum.stops++
      const by = before(seen, s, dx, dz) ?? ([0.2, 0.4, 0.6].some((d) => [0, 0.6, -0.6].some((a) => { const c = Math.cos(a), q = Math.sin(a); return wetAt(w, s.x + (dx * c - dz * q) * d, s.z + (dx * q + dz * c) * d, s.feet) })) ? 'water' : null)
      if (by === null && !(s.x < 1 || s.z < 1 || s.x > 719 || s.z > 479)) sum.told.push({ what: 'HELD BY NOTHING', x: s.x, z: s.z, name: `going ${dx.toFixed(2)},${dz.toFixed(2)} feet ${s.feet.toFixed(2)} falls ${s.falls.toFixed(1)} ${wetAt(w, s.x + dx * 0.1, s.z + dz * 0.1, s.feet) ? 'WET' : ''} ${roomAt(w, s.x + dx * 0.1, s.z + dz * 0.1, s.feet) ? 'room ahead' : ''}` })
      return { s, came: false, by }
    }
  }
  return { s, came: false, by: null }
}

const want = process.env.AREAS?.split(',')
const fresh = (): Sum => ({ metres: 0, pictures: 0, stops: 0, told: [], jolts: 0, walks: 0, came: 0 })
const line = (what: string, s: Sum): string => `${what}: ${(s.metres / 1000).toFixed(1)} km, ${s.walks} walks${s.came ? `, ${s.came} came where they went` : ''}, stopped ${s.stops} times, HELD BY NOTHING ${s.told.filter((t) => t.what[0] === 'H').length}, THROUGH ${s.told.filter((t) => t.what[0] === 'T').length}, jolts ${s.jolts}`
const all = [fresh(), fresh()] as const
for (const { id } of left.run.isle.areas) {
  if (want && !want.includes(id)) continue
  const { stage, ground, reading } = stageOf(id), it = footing(stage.root, { x0: 0, z0: 0, x1: 720, z1: 480 })
  let r = it.next()
  while (!r.done) r = it.next()
  // BLIND=1: with nothing to stop him, to see that the other eye sees.
  const w = process.env.BLIND ? worldMaker({ x0: 0, z0: 0, x1: 720, z1: 480 }).done() : r.value, seen = seenIn(stage.root), up = (x: number, z: number): number => ground?.up(x, z) ?? 0, { site } = reading.area, on = fresh(), across = fresh(), notOn: string[] = []
  let last = ''
  // Along every path: from the middle of each of its squares to that of each beside it, down its middle and by each edge.
  for (let c = 0; c < site.kind.length; c++) if (isPath(site.kind[c]!)) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const x = xOf(c) + ox, y = yOf(c) + oy
    if (x < 0 || y < 0 || x > 29 || y > 19 || !isPath(site.kind[y * 30 + x]!)) continue
    let any = false
    for (const side of [0, 3.5, -3.5, 1.8, -1.8, 5, -5]) {
      if (any && Math.abs(side) !== 3.5 && side !== 0) continue
      const from = standNear(w, (xOf(c) + 0.5) * 24 - oy * side, (yOf(c) + 0.5) * 24 + ox * side, up, undefined, 4)
      if (!from) continue
      on.walks++
      const e = walk(w, seen, on, from, { x: (x + 0.5) * 24 - oy * side, z: (y + 0.5) * 24 + ox * side }, 14, true)
      if (e.came) { on.came++; any = true }
      last = `${xOf(c)},${yOf(c)} to ${x},${y}: ${e.by ?? 'late'} at ${e.s.x.toFixed(1)},${e.s.z.toFixed(1)}`
    }
    if (!any) notOn.push(last)
  }
  // Straight across: every twelve metres from edge to edge, both ways; where something stops him he goes on behind it.
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (let k = 6; k < (dx ? 480 : 720); k += 12) {
    let p = { x: dx > 0 ? 2 : dx < 0 ? 718 : k + 0.37, z: dz > 0 ? 2 : dz < 0 ? 478 : k + 0.37 }
    for (let tries = 0; tries < 400 && p.x > 1 && p.x < 719 && p.z > 1 && p.z < 479; tries++) {
      const feet = floorAt(w, p.x, p.z, up(p.x, p.z)), s = standNear(w, p.x, p.z, up, undefined, 0.01)
      if (!s) { p = { x: p.x + dx * 0.5, z: p.z + dz * 0.5 }; continue }
      across.walks++
      const e = walk(w, seen, across, { ...s, feet }, { x: p.x + dx * 900, z: p.z + dz * 900 }, 260, false)
      p = { x: dx ? e.s.x + dx * 0.8 : p.x, z: dz ? e.s.z + dz * 0.8 : p.z }
    }
  }
  console.log(`== ${id} (${seen.n} triangles seen)\n${line('  along the paths', on)}\n${line('  straight across', across)}`)
  const by = new Map<string, Told[]>()
  for (const t of [...on.told, ...across.told]) { const k = `${t.what} ${t.what[0] === 'T' ? t.name.replace(/ at .*/, '') : ''}`; by.set(k, [...(by.get(k) ?? []), t]) }
  for (const [k, l] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${l.length} ${k}: ${l.slice(0, 5).map((t) => `${t.x.toFixed(1)},${t.z.toFixed(1)}${t.what[0] === 'H' || process.env.LONG ? ` (${t.name})` : ''}`).join('  ')}`)
  if (notOn.length) console.log(`  no way at all along: ${notOn.length}: ${notOn.slice(0, 8).join('; ')}`)
  for (const [to, s] of [[all[0], on], [all[1], across]] as const) { to.metres += s.metres; to.pictures += s.pictures; to.stops += s.stops; to.told.push(...s.told); to.jolts += s.jolts; to.walks += s.walks; to.came += s.came }
}
console.log(`== ALL\n${line('  along the paths', all[0])}\n${line('  straight across', all[1])}`)
