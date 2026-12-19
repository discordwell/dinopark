// Sound seven, step 5 (round six's morning tape: "about 5 s of dead silence after the night's card, -67 to -70 LUFS"):
// the ending card and the morning's first seconds on a rendered tape of tools/sound/fb-record.ts: its loudness every half
// second from the 'card' seam to `DAWN.seconds` past the 'morning' seam, into docs/proof/sound/dawn.json, which
// src/soundpage/dawn.test.ts reads.
//
//   node tools/sound/fb-record.ts follower 1 morning <json>; node tools/sound/render.ts timeline <json> --out <dir>
//   node tools/sound/dawn.ts <dir> <json>
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { DAWN } from '../../src/core/data/sound.ts'
import { meter } from './meter.ts'
import { root } from './renderer.ts'

const [dir, file] = process.argv.slice(2)
if (!dir || !file) throw new Error('usage: node tools/sound/dawn.ts <wav dir> <timeline.json>')
const t = JSON.parse(readFileSync(file, 'utf8')) as { seams?: { name: string; second: number }[] }
const card = t.seams?.find((s) => s.name === 'card')
const morning = t.seams?.find((s) => s.name === 'morning')
if (!card || !morning) throw new Error('no card and morning seams on this tape')
const b = readFileSync(join(dir, `${basename(file, '.json').replace(/[^a-z0-9.-]+/gi, '_')}.wav`))
const channelsN = b.readUInt16LE(22)
const rate = b.readUInt32LE(24)
let o = 12
while (b.toString('ascii', o, o + 4) !== 'data') o += 8 + b.readUInt32LE(o + 4)
const n = b.readUInt32LE(o + 4) / 2 / channelsN
const channels = Array.from({ length: channelsN }, () => new Float32Array(n))
for (let i = 0; i < n; i++) for (let c = 0; c < channelsN; c++) channels[c]![i] = b.readInt16LE(o + 8 + (i * channelsN + c) * 2) / 32767
const steps: number[] = []
for (let s = card.second; s < morning.second + DAWN.seconds; s += 0.5) {
  const from = Math.round(s * rate)
  const cut = channels.map((ch) => ch.subarray(from, from + Math.round(0.4 * rate)))
  // Silence as -120, not -Infinity, which JSON would write as null and a test would read as 0.
  steps.push(Math.max(-120, Math.round(meter(cut, rate, 0.4).maxMomentary * 10) / 10))
}
const out = { tape: basename(file), cardSecond: card.second, morningSecond: morning.second, everyHalfSecond: steps }
writeFileSync(join(root, 'docs/proof/sound/dawn.json'), JSON.stringify(out, null, 1) + '\n')
console.log(`the card (${card.second} s) to the morning's first ${DAWN.seconds} s (${morning.second} s on), loudest 400 ms every half second (LUFS): ${steps.join(' ')}`)
