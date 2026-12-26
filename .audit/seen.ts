// the view and who is in it, by its numbers, off a tape with `see` (take.ts): node .audit/seen.ts TAPE FROM-TO   (ticks of the film, thirty a second)
import { readFileSync } from 'node:fs'

const [, , file = '', range = '0-99999', W = '1280', H = '720'] = process.argv
interface See { tick: number; c?: number; a: [number, number] | null; b: [number, number] | null; walkers: [number, string, number, number][]; aside: boolean; kept: boolean }
const tape = JSON.parse(readFileSync(file, 'utf8')) as { t: number; see?: See; cues: { sound: string; volume: number; at: unknown; count?: number; by?: string }[] }[]
const [from, to] = range.split('-').map(Number) as [number, number]
const rows = tape.filter((x) => x.see?.a && x.see.b && x.t * 30 >= from && x.t * 30 <= to).map((x) => {
  const { a, b, c = 0, walkers, tick, aside } = x.see!, cx = (c % 30) * 24 + 12, cz = Math.floor(c / 30) * 24 + 12, ppm = (b![0] - a![0]) / (24 * Math.SQRT1_2), half = Number(H) / 2 / ppm
  // Where a place of the ground is on the page: cell 0's middle is at 12, 12; right is +x -z, down is +x +z at half its depth.
  const at = (px: number, pz: number): [number, number] => [a![0] + (px - cx - pz + cz) * Math.SQRT1_2 * ppm, a![1] + (px + pz - cx - cz) * Math.SQRT1_2 * 0.5 * ppm]
  // The middle of the page in metres across and down the picture.
  return { f: Math.round(x.t * 30), tick, half, mx: (Number(W) / 2 - a![0]) / ppm + (cx - cz) * Math.SQRT1_2, my: (Number(H) / 2 - a![1]) / ppm + (cx + cz) * Math.SQRT1_2 * 0.5, ppm, aside, walkers: walkers.map(([pen, is, px, pz]) => { const [sx, sy] = at(px, pz); return { pen, is, px, pz, sx, sy, on: sx > 40 && sx < Number(W) - 40 && sy > 30 && sy < Number(H) - 30 } }) }
})
console.log(`${rows.length} frames`)
// The view: how fast it goes in heights of the picture a second, each second, and its sharpest changes.
const v = rows.map((r, i) => { const p = rows[i - 1]; return p && r.f - p.f === 1 ? { vx: ((r.mx - p.mx) * 30) / (2 * r.half), vy: ((r.my - p.my) * 30) / (2 * r.half), z: (Math.log(r.half / p.half) * 30) } : { vx: 0, vy: 0, z: 0 } })
const jerks = rows.map((r, i) => ({ f: r.f, tick: r.tick, a: i > 1 ? Math.hypot(v[i]!.vx - v[i - 1]!.vx, v[i]!.vy - v[i - 1]!.vy) * 30 : 0, z: i > 1 ? Math.abs(v[i]!.z - v[i - 1]!.z) * 30 : 0 }))
console.log('second: tick, half the height in metres, speed of the view (heights a second), zoom a second, who is in the picture')
for (let i = 0; i < rows.length; i += 30) {
  const r = rows[i]!, part = v.slice(i, i + 30), sp = part.map((x) => Math.hypot(x.vx, x.vy)), z = part.map((x) => x.z)
  console.log(`${((r.f - from) / 30).toFixed(0)}: t${r.tick} half ${r.half.toFixed(1)} v ${Math.min(...sp).toFixed(3)}-${Math.max(...sp).toFixed(3)} z ${(z.reduce((a, b) => a + b, 0) / z.length).toFixed(3)} ${r.aside ? '' : 'PANELS '}| ${r.walkers.filter((w) => w.on && w.is !== 'waits' && w.is !== 'in').map((w) => `${w.pen}@${Math.round((w.sx / Number(W)) * 100)},${Math.round((w.sy / Number(H)) * 100)}`).join(' ')}`)
}
console.log('sharpest turns of the view (heights/s2):', jerks.filter((j) => j.a > 0.8).sort((a, b) => b.a - a.a).slice(0, 14).map((j) => `f${j.f} t${j.tick} ${j.a.toFixed(1)}`).join('; '))
console.log('sharpest turns of the zoom:', jerks.filter((j) => j.z > 0.8).sort((a, b) => b.z - a.z).slice(0, 10).map((j) => `f${j.f} t${j.tick} ${j.z.toFixed(1)}`).join('; '))
// Each of them: from when to when it is out of the tents, how long it is in the picture, and how fast it goes over the ground.
for (const pen of [...new Set(rows.flatMap((r) => r.walkers.map((w) => w.pen)))]) {
  const of = rows.flatMap((r) => { const w = r.walkers.find((x) => x.pen === pen); return w && (w.is === 'goes' || w.is === 'stands') ? [{ f: r.f, ...w }] : [] }), going = of.filter((w) => w.is === 'goes')
  if (!of.length) continue
  const speeds = going.flatMap((w, i) => { const p = going[i - 1]; return p && w.f - p.f === 1 ? [Math.hypot(w.px - p.px, w.pz - p.pz) * 30] : [] }).sort((a, b) => a - b), on = going.filter((w) => w.on)
  console.log(`pen ${pen}: out ${((of[0]!.f - from) / 30).toFixed(1)} to ${((going.at(-1)!.f - from) / 30).toFixed(1)} s, in the picture ${(on.length / 30).toFixed(1)} of ${(going.length / 30).toFixed(1)} s, ${(speeds[speeds.length >> 1] ?? 0).toFixed(1)} m/s (${(speeds[Math.floor(speeds.length * 0.05)] ?? 0).toFixed(1)} to ${(speeds[Math.floor(speeds.length * 0.95)] ?? 0).toFixed(1)}), stands ${(of.filter((w) => w.is === 'stands').length / 30).toFixed(1)} s`)
}
console.log('heard:', tape.filter((x) => x.t * 30 >= from && x.t * 30 <= to).flatMap((x) => x.cues.map((c) => `${(x.t - from / 30).toFixed(1)} ${c.sound}${c.by ? `(${c.by})` : ''}${c.count === undefined ? '' : `#${c.count}`} ${c.volume}`)).join('; '))
