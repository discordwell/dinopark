// Round five: the cut measured on rendered timelines (tools/sound/fb-record.ts, then render.ts timeline):
// the last 400 ms of the day against the first 400 ms of the night, and the minute before the cut second by
// second, so a swell or a sting that gives the cut away would show.
//
//   node tools/sound/cut-table.ts <dir with the wavs> <timeline.json>...
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { bandPass, meter } from './meter.ts'

const [dir, ...timelines] = process.argv.slice(2)
if (!dir || !timelines.length) throw new Error('usage: node tools/sound/cut-table.ts <wav dir> <timeline.json>...')

/** A 16-bit PCM wav, as written by meter.ts `wav`, back to floats. */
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

/** dB RMS in the octave round `hz` over `seconds` from `from` (the filter settled on the 100 ms before). */
function octave(channels: Float32Array[], rate: number, hz: number, from: number, seconds: number): number {
  const lead = Math.round(0.1 * rate)
  const a = Math.max(0, Math.round(from * rate) - lead)
  const b = Math.round((from + seconds) * rate)
  let sum = 0
  let n = 0
  for (const ch of channels) {
    const x = bandPass(ch.subarray(a, b), rate, hz, 1.41)
    for (let i = Math.min(lead, x.length); i < x.length; i++) (sum += x[i]! * x[i]!), n++
  }
  return 10 * Math.log10(sum / Math.max(1, n) + 1e-12)
}
const OCTAVES = [250, 1000, 4000] as const

const f1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : '-inf')
console.log('| cut | last 400 ms of day, LUFS / peak dB | first 400 ms of night, LUFS / peak dB | step | octaves 250 Hz, 1 kHz, 4 kHz: day / night, dB | the minute before: each 10 s, loudest 400 ms, LUFS |')
console.log('|---|---|---|---|---|---|')
for (const file of timelines) {
  const name = basename(file, '.json')
  const { cutSecond } = JSON.parse(readFileSync(file, 'utf8')) as { cutSecond: number }
  const { rate, channels } = readWav(join(dir, `${name.replace(/[^a-z0-9.-]+/gi, '_')}.wav`))
  const span = (from: number, seconds: number) => channels.map((ch) => ch.subarray(Math.max(0, Math.round(from * rate)), Math.max(0, Math.round((from + seconds) * rate))))
  const before = meter(span(cutSecond - 0.4, 0.4), rate, 0.4)
  const after = meter(span(cutSecond, 0.4), rate, 0.4)
  const tens: string[] = []
  for (let s = Math.max(0, cutSecond - 60); s < cutSecond - 1e-6; s += 10) tens.push(f1(meter(span(s, Math.min(10, cutSecond - s)), rate, 1).maxMomentary))
  const bands = OCTAVES.map((hz) => `${f1(octave(channels, rate, hz, cutSecond - 0.4, 0.4))} / ${f1(octave(channels, rate, hz, cutSecond, 0.4))}`).join(', ')
  console.log(`| ${name} | ${f1(before.lufs)} / ${f1(before.peakDb)} | ${f1(after.lufs)} / ${f1(after.peakDb)} | ${f1(after.lufs - before.lufs)} LU | ${bands} | ${tens.join(', ')} |`)
}
