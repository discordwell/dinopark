// Round five: the first half heard on the built page, played by a scripted player with real clicks and in
// real time (the page's own frames), every cue the page starts logged (`window.__heard`) against the step
// that started it, and the page's output recorded round the cut: the minute before the night and the
// seconds after it, as a wav, measured. Also lists what the plain address fetched before the cut.
//
//   node tools/sound/fb-heard.ts [seed] [player] [outDir]     player: follower | optimiser | careful (default follower)
//
// Writes <outDir>/heard.json (every cue with its step and time), <outDir>/cut.wav and <outDir>/cut.meter.json,
// and prints the cue counts by name, the moments of docs/proof/sound/day.md's list with how many times
// each sounded, the cut's last 400 ms of day against the night's first 400 ms, and the fetches.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Page } from 'playwright'
import { FB_VIEW } from '../../src/core/data/fbLook.ts'
import { PLAYER, newMemo, type PlayerName } from '../../src/core/frontback/players.ts'
import { flowAct, flowAnswer, flowRead, flowRunDay, flowStart, flowTick, type Flow, type Step } from '../../src/core/view/fbFlow.ts'
import { followerMove } from '../../src/core/testing/fbPlay.ts'
import { driveBuild, root } from '../drive.ts'
import { certifyByClick, placeByClick, stakeByClick } from '../fb-drive.ts'
import { meter, wav } from './meter.ts'

const [seedArg = '1', playerArg = 'follower', outArg] = process.argv.slice(2)
const SEED = Number(seedArg)
const PLAYER_NAME = playerArg as PlayerName
const out = resolve(outArg ?? join(root, `.audit/s5/heard-${PLAYER_NAME}-${SEED}`))
mkdirSync(out, { recursive: true })

/** The run the scripted player makes, in Node, to the cut. */
function runOf(seed: number, player: PlayerName): Flow {
  let f = flowStart(seed)
  const memo = newMemo()
  for (let i = 0; i < 50_000 && f.beat.kind !== 'end'; i++) {
    const b = f.beat
    let next: Flow | null
    if (player === 'follower') next = followerMove(f)
    else if (b.kind === 'build') {
      const click = PLAYER[player](f.park, memo)
      next = (click && flowAct(f, click)) ?? flowRunDay(f)
    } else if (b.kind === 'day') next = b.waiting ? flowAnswer(f, b.waiting.answers[0]!) : flowTick(f, 0.25)
    else if (b.kind === 'closing') next = flowTick(f, 0.25)
    else next = flowRead(f)
    if (!next) break
    f = next
  }
  return f
}

/** The moments of the first half the stranger's timeline holds (docs/proof/sound/day.md, step 1), each by the cues that sound it. */
const MOMENTS: readonly (readonly [string, readonly string[]])[] = [
  ['"To work" (a card put away)', ['ui.card']],
  ['a card picked from the palette', ['ui.pick']],
  ['the hand over good ground / refused ground', ['hand.ok', 'hand.no']],
  ['turning the hand', ['ui.turn']],
  ['a pen placed', ['build.pen']],
  ['a keeper yard placed', ['build.yard']],
  ['a station placed', ['build.station']],
  ['the control room placed', ['build.control']],
  ['the shelter placed', ['build.shelter']],
  ['a path or lane laid', ['build.path']],
  ['a star gained', ['park.star']],
  ['the park opening for a day', ['park.chime']],
  ['guests arriving', ['park.crowd']],
  ['the till at the day\'s end', ['ui.cash']],
  ['a breakout: klaxon and gasp', ['park.siren', 'park.gasp']],
  ['a breakout stunned / killed', ['day.stun', 'day.lethal']],
  ['a verdict', ['verdict.met', 'verdict.metLate', 'verdict.late', 'verdict.bridge', 'verdict.missed']],
  ['a new round\'s letter', ['ui.letter']],
  ['the advisor speaking', ['advisor.say']],
  ['the Ice Age\'s part staked', ['build.stake']],
  ['an armoury certified', ['build.armoury']],
]

type Heard = { t: number; key: string; pan: number; gain: number; step?: string }

const run = runOf(SEED, PLAYER_NAME)
if (run.beat.kind !== 'end') throw new Error(`the ${PLAYER_NAME} does not reach the cut on seed ${SEED}`)
console.log(`${PLAYER_NAME} on seed ${SEED}: ${run.steps.length} steps to the cut (${run.park.attack?.by}, day ${run.park.day + 1})`)

const phase = (page: Page): Promise<string> => page.evaluate(() => window.__fb?.phase() ?? 'night')
const label = (page: Page, text: string): Promise<void> => page.evaluate((t) => { (window as unknown as { __step: string }).__step = t }, text)
async function press(page: Page, action: string, nth = 0): Promise<void> {
  await page.locator(`button[data-action="${action}"]:visible`).nth(nth).click()
}
/** Waits real time until `until` holds or `seconds` pass. */
async function wait(page: Page, until: () => Promise<boolean>, seconds: number): Promise<void> {
  const end = Date.now() + seconds * 1000
  while (Date.now() < end && !(await until())) await page.waitForTimeout(100)
}

await driveBuild(3600, async (page, url) => {
  const fetched: string[] = []
  page.on('request', (r) => fetched.push(r.url()))
  // The page's output, tapped where the engine meets the speakers, into a ring of the last 70 s; and the
  // audio clock at the moment the night is put on the page (window.__dino set, its first frame drawn in the same task).
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>
    w.__heard = []
    w.__step = 'first screen'
    const push = Array.prototype.push
    ;(w.__heard as unknown[]).push = function (...items: unknown[]) {
      for (const it of items) (it as Record<string, unknown>).step = w.__step
      return push.apply(this, items)
    }
    const RING = 70
    const tap: { ctx: AudioContext | null; left: Float32Array[]; right: Float32Array[]; at: number[] } = { ctx: null, left: [], right: [], at: [] }
    w.__tap = tap
    const Real = window.AudioContext
    const connect = AudioNode.prototype.connect as (this: AudioNode, ...a: unknown[]) => unknown
    window.AudioContext = class extends Real {
      constructor(options?: AudioContextOptions) {
        super(options)
        const ctx = this as AudioContext
        tap.ctx = ctx
        const into = ctx.createGain()
        connect.call(into, ctx.destination)
        ;(ctx as unknown as { __into: AudioNode }).__into = into
        const code = `registerProcessor('tap', class extends AudioWorkletProcessor { process(i) { const c = i[0]; if (c && c[0]) this.port.postMessage([currentTime, c[0].slice(), (c[1] || c[0]).slice()]); return true } })`
        void ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'application/javascript' }))).then(() => {
          const node = new AudioWorkletNode(ctx, 'tap', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' })
          node.port.onmessage = (e: MessageEvent<[number, Float32Array, Float32Array]>) => {
            tap.at.push(e.data[0]); tap.left.push(e.data[1]); tap.right.push(e.data[2])
            const keep = Math.ceil((RING * ctx.sampleRate) / 128)
            if (tap.at.length > keep * 1.2) { tap.at.splice(0, tap.at.length - keep); tap.left.splice(0, tap.left.length - keep); tap.right.splice(0, tap.right.length - keep) }
          }
          connect.call(into, node)
        })
      }
    } as typeof AudioContext
    AudioNode.prototype.connect = function (this: AudioNode, target: unknown, ...rest: unknown[]) {
      const into = (this.context as unknown as { __into?: AudioNode }).__into
      if (into && target === this.context.destination && this !== into) return connect.call(this, into, ...rest)
      return connect.call(this, target, ...rest)
    } as typeof AudioNode.prototype.connect
    // The cut is the night's first frame: the first draw call after window.__dino is set (the night app
    // set up, its first frame drawn in the same task, its sound given the night just before the draw).
    let dino: unknown
    let pending = false
    Object.defineProperty(window, '__dino', {
      configurable: true,
      get: () => dino,
      set(v) {
        if (v && w.__cutAt === undefined && !pending) {
          pending = true
          w.__madeAt = { audio: tap.ctx?.currentTime ?? null, perf: performance.now() }
        }
        dino = v
      },
    })
    for (const gl of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype] as unknown as Record<string, (...a: unknown[]) => unknown>[]) {
      for (const name of ['drawElements', 'drawArrays']) {
        const real = gl[name]!
        gl[name] = function (this: unknown, ...a: unknown[]) {
          if (pending) {
            pending = false
            w.__cutAt = { audio: tap.ctx?.currentTime ?? null, perf: performance.now() }
          }
          return real.apply(this, a)
        }
      }
    }
  })
  await page.goto(url(`index.html?seed=${SEED}`))
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0 })
  await page.waitForTimeout(1500)

  let clickAt: { audio: number | null; perf: number } | null = null
  for (const [i, s] of run.steps.entries()) {
    const p = await phase(page)
    if (p === 'night' || p === 'end') break
    await label(page, `${i} ${s.kind}${s.kind === 'act' ? ` ${s.action.type}` : ''} (${p})`)
    const last = i === run.steps.length - 1
    if (last) clickAt = await page.evaluate(() => { const t = (window as unknown as { __tap: { ctx: AudioContext | null } }).__tap; return { audio: t.ctx?.currentTime ?? null, perf: performance.now() } })
    await play(page, s)
    await page.waitForTimeout(last ? 0 : 700)
  }
  await label(page, 'the night')
  await page.waitForFunction(() => (window as unknown as { __cutAt?: unknown }).__cutAt !== undefined, undefined, { timeout: 0 })
  await page.waitForTimeout(5000)

  const heard = (await page.evaluate(() => (window as unknown as { __heard: Heard[] }).__heard)) as Heard[]
  const cutAt = await page.evaluate(() => (window as unknown as { __cutAt: { audio: number | null; perf: number } }).__cutAt)
  const madeAt = await page.evaluate(() => (window as unknown as { __madeAt: { audio: number | null; perf: number } }).__madeAt)
  const tape = await page.evaluate(() => {
    const t = (window as unknown as { __tap: { ctx: AudioContext; left: Float32Array[]; right: Float32Array[]; at: number[] } }).__tap
    const join = (parts: Float32Array[]): string => {
      const n = parts.reduce((a, p) => a + p.length, 0)
      const ints = new Int16Array(n)
      let o = 0
      for (const p of parts) for (let i = 0; i < p.length; i++) ints[o++] = Math.max(-32768, Math.min(32767, Math.round(p[i]! * 32767)))
      let s = ''
      const bytes = new Uint8Array(ints.buffer)
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      return btoa(s)
    }
    return { rate: t.ctx.sampleRate, start: t.at[0] ?? 0, left: join(t.left), right: join(t.right) }
  })
  const toInts = (b64: string): Int16Array => {
    const bytes = Buffer.from(b64, 'base64')
    return new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)
  }
  const ints = [toInts(tape.left), toInts(tape.right)]
  const floats = ints.map((ch) => Float32Array.from(ch, (x) => x / 32767))
  writeFileSync(join(out, 'cut.wav'), wav(ints, tape.rate))
  const cutSecond = cutAt.audio === null ? null : cutAt.audio - tape.start
  writeFileSync(join(out, 'heard.json'), JSON.stringify({ seed: SEED, player: PLAYER_NAME, clickAt, madeAt, cutAt, tapeStart: tape.start, cutSecond, heard }, null, 1))

  // The cut: the last 400 ms of the day against the first 400 ms of the night, by the tape round the moment the night went on.
  const span = (from: number, seconds: number) => floats.map((ch) => ch.subarray(Math.max(0, Math.round(from * tape.rate)), Math.max(0, Math.round((from + seconds) * tape.rate))))
  if (cutSecond !== null) {
    const before = meter(span(cutSecond - 0.4, 0.4), tape.rate, 0.1)
    const after = meter(span(cutSecond, 0.4), tape.rate, 0.1)
    // The minute of play before the cutting click: what comes after it is the night being made.
    const clickSecond = clickAt?.audio != null ? clickAt.audio - tape.start : cutSecond
    const minute = meter(span(clickSecond - 60, 60), tape.rate, 1)
    writeFileSync(join(out, 'cut.meter.json'), JSON.stringify({ before, after, minute }, null, 1))
    const lufs = (m: { lufs: number }) => m.lufs.toFixed(1)
    console.log(`\nthe cut at ${cutSecond.toFixed(2)} s of the tape; ${clickAt?.audio != null && cutAt.audio != null ? `${((cutAt.audio - clickAt.audio) * 1000).toFixed(0)} ms after the cutting click, ${madeAt.audio != null ? ((cutAt.audio - madeAt.audio) * 1000).toFixed(0) : '?'} ms after the night app was made` : ''}`)
    console.log(`  last 400 ms of day: ${lufs(before)} LUFS (peak ${before.peakDb.toFixed(1)} dB); first 400 ms of night: ${lufs(after)} LUFS (peak ${after.peakDb.toFixed(1)} dB)`)
    console.log(`  the minute before the click: ${lufs(minute)} LUFS integrated; 1 s loudness ${JSON.stringify(minute.momentary.map((x) => Math.round(x)))}`)
  }

  const builder = heard.filter((h) => h.step !== 'the night')
  const counts = new Map<string, number>()
  for (const h of builder) counts.set(h.key.split(':')[0]!, (counts.get(h.key.split(':')[0]!) ?? 0) + 1)
  console.log(`\n${builder.length} cues from the first screen to the cut, ${heard.length - builder.length} in the night's first seconds`)
  console.log([...counts].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '))
  console.log('\nthe stranger\'s moments:')
  for (const [moment, keys] of MOMENTS) {
    const n = keys.reduce((a, k) => a + (counts.get(k) ?? 0), 0)
    console.log(`  ${n > 0 ? 'heard ' : 'SILENT'} ${String(n).padStart(3)}  ${moment} (${keys.join(', ')})`)
  }
  const firstNight = heard.find((h) => h.step === 'the night')
  console.log(`\nthe night's first cue: ${firstNight ? `${firstNight.key} at +${(firstNight.t - cutAt.perf).toFixed(0)} ms` : 'none'}`)
  const scripts = fetched.filter((u) => /\.js(\?|$)/.test(u)).map((u) => u.replace(/^.*\//, ''))
  console.log(`\nfetched before the cut (scripts): ${[...new Set(scripts)].join(', ')}`)
})

/** One step of the run as a person does it: a tile and a click on the map, the day by its button, a card by its button. */
async function play(page: Page, s: Step): Promise<void> {
  if (s.kind === 'act') {
    const a = s.action
    if (a.type === 'pen' || a.type === 'building') await placeByClick(page, a)
    else if (a.type === 'certify') await certifyByClick(page, a.id)
    else if (a.type === 'stake') await stakeByClick(page, a)
    else await page.evaluate((x) => window.__fb!.act(x as never), a as never)
    return
  }
  if (s.kind === 'read') {
    const p = await phase(page)
    await press(page, p === 'verdict' ? 'verdict' : 'close')
    return
  }
  if (s.kind === 'night') throw new Error('the night is not fed to the builder')
  await press(page, 'run')
  for (let i = 0; i < 2000 && ['day', 'closing'].includes(await phase(page)); i++) {
    const pen = await page.evaluate(() => window.__fb!.waiting())
    if (pen !== null) {
      await page.waitForTimeout(FB_VIEW.glideSeconds * 1000 + 600)
      await press(page, 'answer', s.answers.find(([p]) => p === pen)?.[2] === 'lethal' ? 1 : 0)
    } else await page.waitForTimeout(200)
  }
}
