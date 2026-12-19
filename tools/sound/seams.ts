// Round six, step 3: the first half's seams heard on a tape. For each rendered timeline of tools/sound/fb-record.ts
// (its `cutSecond`, and the morning window's `seams`), at each seam: the last 400 ms before against the first 400 ms
// after (LUFS and peak), samples at full scale near it, and a click: the loudest 5 ms above 4 kHz within 20 ms of
// the join against the median 5 ms of the two seconds before it. Over the whole tape: its peak, its clipped samples,
// and the advisor's bloop: how many, and the shortest gap between two.
//
//   node tools/sound/seams.ts <wav dir> <timeline.json>...
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { bandPass, meter } from './meter.ts'

const [dir, ...timelines] = process.argv.slice(2)
if (!dir || !timelines.length) throw new Error('usage: node tools/sound/seams.ts <wav dir> <timeline.json>...')

function readWav(file: string): { rate: number; channels: Float32Array[] } {
  const b = readFileSync(file)
  const channelsN = b.readUInt16LE(22)
  const rate = b.readUInt32LE(24)
  let o = 12
  while (b.toString('ascii', o, o + 4) !== 'data') o += 8 + b.readUInt32LE(o + 4)
  const n = b.readUInt32LE(o + 4) / 2 / channelsN
  const channels = Array.from({ length: channelsN }, () => new Float32Array(n))
  for (let i = 0; i < n; i++) for (let c = 0; c < channelsN; c++) channels[c]![i] = b.readInt16LE(o + 8 + (i * channelsN + c) * 2) / 32767
  return { rate, channels }
}

const f1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : '-inf')
const db = (x: number): number => 10 * Math.log10(x + 1e-12)

console.log('| tape | seam | at s | 400 ms before: LUFS / peak | 400 ms after: LUFS / peak | step LU | full-scale samples within 1 s | click: loudest 5 ms over 4 kHz at the join, dB over the 2 s before |')
console.log('|---|---|---|---|---|---|---|---|')
for (const file of timelines) {
  const name = basename(file, '.json')
  const t = JSON.parse(readFileSync(file, 'utf8')) as { cutSecond: number; seams?: { name: string; second: number }[]; cues: { t: number; cue: { sound: string } }[]; seconds: number }
  const { rate, channels } = readWav(join(dir, `${name.replace(/[^a-z0-9.-]+/gi, '_')}.wav`))
  const span = (from: number, seconds: number) => channels.map((ch) => ch.subarray(Math.max(0, Math.round(from * rate)), Math.max(0, Math.round((from + seconds) * rate))))
  const high = channels.map((ch) => bandPass(ch, rate, 8000, 0.5))
  const win = Math.round(0.005 * rate)
  const energyAt = (i: number): number => high.reduce((s, h) => { let e = 0; for (let j = i; j < i + win && j < h.length; j++) e += h[j]! * h[j]!; return s + e / win }, 0)
  const seams = t.seams?.length ? t.seams : [{ name: 'cut', second: t.cutSecond }]
  for (const s of seams) {
    const before = meter(span(s.second - 0.4, 0.4), rate, 0.4)
    const after = meter(span(s.second, 0.4), rate, 0.4)
    const near = span(s.second - 1, 2).reduce((n, ch) => n + ch.filter((x) => Math.abs(x) >= 0.999).length, 0)
    const at = Math.round(s.second * rate)
    let join = 0
    for (let i = at - Math.round(0.02 * rate); i <= at + Math.round(0.02 * rate); i += win) join = Math.max(join, energyAt(i))
    const ground: number[] = []
    for (let i = at - 2 * rate; i < at - Math.round(0.02 * rate); i += win) if (i >= 0) ground.push(energyAt(i))
    ground.sort((a, b) => a - b)
    const median = ground[Math.floor(ground.length / 2)] ?? 0
    console.log(`| ${name} | ${s.name} | ${f1(s.second)} | ${f1(before.lufs)} / ${f1(before.peakDb)} | ${f1(after.lufs)} / ${f1(after.peakDb)} | ${f1(after.lufs - before.lufs)} | ${near} | ${f1(db(join) - db(median))} |`)
  }
  const whole = meter(channels, rate, 1)
  const clipped = channels.reduce((n, ch) => n + ch.filter((x) => Math.abs(x) >= 0.999).length, 0)
  const bloops = t.cues.filter((c) => c.cue.sound === 'advisor.say').map((c) => c.t).sort((a, b) => a - b)
  const gaps = bloops.slice(1).map((x, i) => x - bloops[i]!)
  console.log(`\n${name}: ${f1(t.seconds)} s, peak ${f1(whole.peakDb)} dBFS, ${clipped} samples at full scale; advisor.say ${bloops.length} times${gaps.length ? `, gaps ${gaps.map((g) => g.toFixed(1)).join(', ')} s (shortest ${f1(Math.min(...gaps))})` : ''}\n`)
}
