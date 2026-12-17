// A way to hear without ears: renders the game's sounds through an OfflineAudioContext in a headless
// browser, with the game's own engine, to WAV files, and prints what a meter would show.
//
//   node tools/sound/render.ts samples [match]        every single sound (or those whose name has `match`)
//   node tools/sound/render.ts scene <name>...        scripted scenes: day-seed day-open cut night death
//   node tools/sound/render.ts timeline <file.json>   a recording of real play (tools/sound/record.ts)
//   options: --out <dir> (default .audit/sound)  --rate <Hz> (44100)  --seed <n> (1)  --step <s> (loudness every, 1)
//
// Each sound gets <out>/<name>.wav and <out>/<name>.json (the meter, with loudness over time).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import type { Rendered, RenderSpec } from '../../src/soundpage/main.ts'
import { SAMPLES, SCENES } from '../../src/soundpage/scenes.ts'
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
const [what, ...names] = args
mkdirSync(out, { recursive: true })

type Job = { readonly name: string; readonly spec: Omit<RenderSpec, 'sampleRate' | 'seed'> }
let jobs: Job[]
if (what === 'samples') jobs = SAMPLES.filter((s) => !names[0] || s.name.includes(names[0])).map((s) => ({ name: s.name, spec: { sample: s.name } }))
else if (what === 'scene') jobs = (names.length ? names : Object.keys(SCENES)).map((name) => ({ name, spec: { scene: name } }))
else if (what === 'timeline') jobs = names.map((file) => ({ name: basename(file, '.json'), spec: { timeline: JSON.parse(readFileSync(file, 'utf8')) } }))
else throw new Error('usage: node tools/sound/render.ts samples [match] | scene <name>... | timeline <file.json>...')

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
    writeFileSync(`${file}.json`, JSON.stringify(m, null, 1))
    console.log(meterLine(job.name, m))
    if (what !== 'samples') console.log(`  loudness every ${m.stepSeconds}s: ${m.momentary.map((x) => x.toFixed(0)).join(' ')}`)
  }
} finally {
  await browser.close()
  await server.close()
}
