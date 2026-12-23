import { nightAtTheDoor } from '../../tools/play/night.ts'
import { onwardTo, reached, netOf, PERSON, isReached } from '../../src/core/ground/ways.ts'
import { groundAt, floorAt, worldOf } from '../../src/core/ground/world.ts'
const { act } = nightAtTheDoor('landing@22', 3, { way: 'map', night: 'one' })
const L = act.level, w = worldOf(L)
for (const h of L.rooms![0]!.hatches) console.log('hatch', h.pen, JSON.stringify(h.gate), 'at', JSON.stringify(h.at), 'stall', JSON.stringify(h.stall)?.slice(0, 200), 'bed', JSON.stringify((h as any).bed))
const g = L.rooms![0]!.hatches[0]!.gate
const at = (p: { x: number; z: number }) => ({ ...p, y: groundAt(L, p) })
import { reachOf } from '../../src/core/testing/landReach.ts'
const door = at({ x: 328, z: 56 })
for (const [name, gait] of [['ways', { ...PERSON, ways: true }], ['plain', PERSON], ['drops', { ...PERSON, drops: true }]] as const) {
  const seen = reached(L, gait as never, door)
  console.log(name, 'from the door: gate', isReached(L, seen, at(g.outside), 1.5), 'stall', isReached(L, seen, at({ x: 113.6, z: 180.4 }), 1.5), 'n', seen.reduce((a, b) => a + b, 0))
}
void reachOf
const seen = reached(L, { ...PERSON, ways: true }, at(g.outside)), all = reached(L, { ...PERSON, ways: true }, door)
for (let z = 116; z <= 150; z += 1) { let row = ''; for (let x = 172; x <= 200; x += 0.5) { const f = floorAt(w, { x, z }, groundAt(L, { x, z })); const q = { x, z, y: f }; row += isReached(L, seen, q, 0.3) ? '.' : isReached(L, all, q, 0.3) ? 'o' : '#' } console.log(z, row, groundAt(L, { x: 188, z }).toFixed(1)) }
console.log('ramps', L.land!.ramps.map((r) => r.id).join(' '), 'crossings', L.land!.crossings.map((c) => `${c.id}:${c.a.x.toFixed(0)},${c.a.z.toFixed(0)}`).join(' '))
console.log('pits', JSON.stringify(L.land!.pits.filter((p) => p.box.max.x > 170 && p.box.min.x < 200 && p.box.min.z < 150 && p.box.max.z > 116)))
console.log('ways', L.land!.ways.filter((q) => q.at.some(([x, z]) => x > 172 && x < 196 && z > 116 && z < 150)).map((q) => `${q.id} ${q.kind} ${q.half} ${q.at.filter(([x, z]) => x > 168 && x < 200 && z > 112 && z < 154).map((t) => t.map((v) => v.toFixed(1)).join(',')).join(' ')}`).join('\n'))
void netOf; void onwardTo
