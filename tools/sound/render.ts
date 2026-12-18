// A way to hear without ears: renders the game's sounds through an OfflineAudioContext in a headless
// browser, with the game's own engine, to WAV files, and prints what a meter would show.
//
//   node tools/sound/render.ts samples [match]        every single sound (or those whose name has `match`)
//   node tools/sound/render.ts scene <name>...        scripted scenes: day-seed day-open cut night sprint death
//   node tools/sound/render.ts parts [match]          the beds part by part: day, day:tune ... night:floor ...
//   node tools/sound/render.ts timeline <file.json>   a recording of real play (tools/sound/record.ts)
//   options: --out <dir> (default .audit/sound)  --rate <Hz> (44100)  --seed <n> (1)  --step <s> (loudness every, 1)
//            --cues (each cue of a timeline: its loudest moment against the second before it, and its side)
//            --played (what the engine played and when: each warning as which, each held sound starting and stopping)
// Every reading is given twice: as it is, and through a laptop's speakers (meter.ts smallSpeaker).
//
// Each sound gets <out>/<name>.wav and <out>/<name>.meter.json (the meter, with loudness over time).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import type { Rendered, RenderSpec } from '../../src/soundpage/main.ts'
import { PARTS, SAMPLES, SCENES } from '../../src/soundpage/scenes.ts'
import { meter, meterLine, wav } from './meter.ts'

const root = resolve(import.meta.dirname, '../..')
const args = process.argv.slice(2)
const option = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`)
  if (i < 0) return fallback
  const value = args[i + 1] ?? fallback
  args.splice(i, 2)
  return value
}
const out = resolve(option('out', join(root, '.audit/sound')))
const rate = Number(option('rate', '44100'))
const seed = Number(option('seed', '1'))
const step = Number(option('step', '1'))
const [what, ...names] = args.filter((a) => !a.startsWith('--'))
mkdirSync(out, { recursive: true })

type Job = { readonly name: string; readonly spec: Omit<RenderSpec, 'sampleRate' | 'seed'> }
let jobs: Job[]
if (what === 'samples') jobs = SAMPLES.filter((s) => !names[0] || s.name.includes(names[0])).map((s) => ({ name: s.name, spec: { sample: s.name } }))
else if (what === 'scene') jobs = (names.length ? names : Object.keys(SCENES)).map((name) => ({ name, spec: { scene: name } }))
else if (what === 'parts') jobs = Object.keys(PARTS).filter((name) => !names[0] || name.includes(names[0])).map((name) => ({ name: `part.${name}`, spec: { part: name } }))
else if (what === 'timeline') jobs = names.map((file) => ({ name: basename(file, '.json'), spec: { timeline: JSON.parse(readFileSync(file, 'utf8')) } }))
else throw new Error('usage: node tools/sound/render.ts samples [match] | scene <name>... | parts [match] | timeline <file.json>...')

const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } })
await server.listen()
const address = server.httpServer?.address()
if (!address || typeof address === 'string') throw new Error('the server has no port')
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.error('page error:', e.message))
  await page.goto(`http://127.0.0.1:${address.port}/sounds.html`)
  await page.waitForFunction(() => window.__soundReady === true)
  for (const job of jobs) {
    const rendered: Rendered = await page.evaluate((spec) => window.__render!(spec), { ...job.spec, sampleRate: rate, seed })
    const ints = rendered.channels.map((b64) => {
      const bytes = Buffer.from(b64, 'base64')
      return new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)
    })
    const floats = ints.map((ch) => Float32Array.from(ch, (x) => x / 32767))
    const m = { ...meter(floats, rate, step), clipped: rendered.clipped }
    const file = join(out, job.name.replace(/[^a-z0-9.-]+/gi, '_'))
    writeFileSync(`${file}.wav`, wav(ints, rate))
    writeFileSync(`${file}.meter.json`, JSON.stringify(m, null, 1))
    console.log(meterLine(job.name, m))
    if (what !== 'samples') {
      console.log(`  loudness every ${m.stepSeconds}s: ${m.momentary.map((x) => x.toFixed(0)).join(' ')}`)
      console.log(`  small speaker every ${m.stepSeconds}s: ${m.small.momentary.map((x) => x.toFixed(0)).join(' ')}`)
    }
    if (args.includes('--played')) console.log(`  played: ${rendered.played.filter((p) => !p.key.startsWith('step.')).map((p) => `${p.t.toFixed(2)} ${p.key}`).join(', ')}`)
    // Each cue in its place: its loudest 400 ms in the second after it starts, and which side, against the second before.
    const timeline = 'timeline' in job.spec && job.spec.timeline ? job.spec.timeline : null
    if (timeline && args.includes('--cues')) {
      const cut = (a: number, b: number) => floats.map((ch) => ch.subarray(Math.max(0, Math.round(a * rate)), Math.min(ch.length, Math.round(b * rate))))
      for (const { t, cue } of timeline.cues) {
        if (cue.sound.startsWith('step.') && cue.at === null) continue
        const after = meter(cut(t, t + 1.2), rate)
        const before = meter(cut(t - 1, t), rate)
        console.log(`  ${t.toFixed(2).padStart(6)}s ${cue.sound.padEnd(15)} vol ${cue.volume.toFixed(2)} ${cue.at ? 'placed' : 'unplaced'}  max ${after.maxMomentary.toFixed(1)} LUFS (before ${before.maxMomentary.toFixed(1)})  small ${after.small.maxMomentary.toFixed(1)} (before ${before.small.maxMomentary.toFixed(1)})  side ${after.sideDb.toFixed(1)} dB`)
      }
    }
  }
} finally {
  await browser.close()
  await server.close()
}
