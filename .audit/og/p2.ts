import { readFileSync } from 'node:fs'
import { nightLeft } from './src/core/breach/oneNight.ts'
const s = JSON.parse(JSON.parse(readFileSync(process.argv[2]!, 'utf8')).v)
const act = nightLeft(s.stands.night)!
const L = act.level
const r = (v: { x: number; z: number }) => `${v.x.toFixed(0)},${v.z.toFixed(0)}`
L.rooms!.forEach((q, i) => console.log('zone', i, 'mast', r(q.mast.at), q.hatches.map((h) => `\n   pen ${h.pen}${h.stall ? 'S' : ''} ${h.hold}/${h.fence} at ${r(h.at)} gate out ${r(h.gate.outside)} in ${r(h.gate.inside)} mouth ${r(h.mouth)}`).join('')))
console.log('pens', L.pens?.map?.((p: any) => JSON.stringify(p).slice(0, 160)))
console.log('stations', JSON.stringify(L.stations?.map((q: any) => q.door ?? q)).slice(0, 700))
console.log('exit', JSON.stringify((L as any).exit ?? (L as any).shelter ?? null)?.slice(0, 300), 'player', JSON.stringify(act.breach.player.at), 'tick', act.breach.tick)
console.log('packs', L.packs.map((p) => `${p.species}x${(p as any).members ?? (p as any).size} ${JSON.stringify(p).slice(0, 120)}`).join('\n'))
console.log('animals', L.animals.map((a) => `${a.pen}:${a.species}:${a.state}`).join(' '))
console.log('prowl', L.prowl?.rounds.map((q) => `${q.pack} ${q.habit} ${q.at?.slice?.(0, 3).map?.(r)}`).join(' | '))
