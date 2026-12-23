import { readFileSync } from 'node:fs'
import { nightLeft } from './src/core/breach/oneNight.ts'
import { netOf, PERSON, wayBetween } from './src/core/ground/ways.ts'
import { groundAt } from './src/core/ground/world.ts'
const s = JSON.parse(JSON.parse(readFileSync('_p2.json', 'utf8')).v)
const L = nightLeft(s.stands.night)!.level
void netOf
const pts = process.argv.slice(2).map((q) => q.split(',').map(Number) as [number, number])
for (let i = 0; i + 1 < pts.length; i++) {
  const [a, b] = [pts[i]!, pts[i + 1]!].map(([x, z]) => ({ x, z, y: groundAt(L, { x, z }) }))
  const w = wayBetween(L, { ...PERSON, ways: true } as any, a!, b!)
  if (!w) { console.log('no way', pts[i], pts[i + 1]); continue }
  // thin the points to one every 14 m or so, corners kept
  const out = [w.at[0]!]
  for (const p of w.at.slice(1)) { const q = out[out.length - 1]!; if (Math.hypot(p.x - q.x, p.z - q.z) >= 6 || p === w.at[w.at.length - 1]) out.push(p) }
  console.log(`${pts[i]} -> ${pts[i + 1]} ${w.metres.toFixed(0)}m there ${w.there}: ` + out.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' '))
}
