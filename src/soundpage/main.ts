/**
 * Unit `soundpage`. test/sounds.html (behind the test door): every sound of the game to click and hear, and the scripted scenes;
 * linked from nowhere in the game, like the look pages. `window.__render` renders any of them offline
 * for the sound tool (tools/sound/render.ts).
 */
import { DAY_SOUNDS } from './day.ts'
import { NIGHT_SOUNDS } from './night.ts'
import { dayList, nightList } from './nightList.ts'
import { eightStruck, LISTEN_FIRST, MEASURES, NIGHT_FIRST, PARTS, SAMPLES, SCENES, sampleTimeline } from './scenes.ts'
import { type Played, playTimeline, renderTimeline, type Timeline } from './timeline.ts'
import { struckAs, type Struck } from '../game/sound/synth.ts'
import type { Part } from '../game/sound/engine.ts'
import { behindAs, type BehindWay, type EarsMode } from '../game/sound/out.ts'
import { BEHIND } from '../core/data/sound.ts'

export interface RenderSpec {
  readonly sample?: string
  readonly scene?: string
  readonly part?: string
  /** A row of the night's table (night.ts NIGHT_SOUNDS), by its id. */
  readonly night?: string
  /** Round five: a row of the day's table (day.ts DAY_SOUNDS), by its id. */
  readonly day?: string
  readonly timeline?: Timeline
  readonly sampleRate: number
  readonly seed: number
  /** Sound twelve: struck sounds as now (the game's) or as meant (synth.ts struckAs). Absent: now. */
  readonly struck?: Struck
  /** Sound fifteen: heard on speakers or headphones (EARS_OUT), and on speakers behind told which way (BEHIND.way). Absent: the game's. */
  readonly ears?: EarsMode
  readonly behind?: BehindWay
  /** R265: one part of it alone, everything else going on unheard (engine.ts Part). */
  readonly only?: Part
}

export interface Rendered {
  readonly seconds: number
  readonly sampleRate: number
  /** Little-endian 16-bit PCM, base64, one string per channel. */
  readonly channels: readonly string[]
  /** Samples at or past full scale before they were quantised. */
  readonly clipped: number
  /** What the engine played and when (timeline.ts Played). */
  readonly played: Played
}

function timelineOf(spec: Pick<RenderSpec, 'sample' | 'scene' | 'part' | 'night' | 'day' | 'timeline'>): Timeline {
  if (spec.timeline) return spec.timeline
  if (spec.day) {
    const row = DAY_SOUNDS.find((r) => r.id === spec.day)
    if (!row) throw new Error(`no day sound ${spec.day}`)
    return row.make()
  }
  if (spec.night) {
    const row = NIGHT_SOUNDS.find((r) => r.id === spec.night)
    if (!row) throw new Error(`no night sound ${spec.night}`)
    return row.make()
  }
  if (spec.part) {
    const make = PARTS[spec.part]
    if (!make) throw new Error(`no part ${spec.part}: ${Object.keys(PARTS).join(', ')}`)
    return make()
  }
  if (spec.scene) {
    const make = SCENES[spec.scene] ?? MEASURES[spec.scene]
    if (!make) throw new Error(`no scene ${spec.scene}: ${Object.keys(SCENES).join(', ')}`)
    return make()
  }
  const sample = SAMPLES.find((s) => s.name === spec.sample)
  if (!sample) throw new Error(`no sample ${spec.sample}`)
  return sampleTimeline(sample)
}

function pcm16(data: Float32Array): { readonly base64: string; readonly clipped: number } {
  const bytes = new Uint8Array(data.length * 2)
  const view = new DataView(bytes.buffer)
  let clipped = 0
  for (let i = 0; i < data.length; i++) {
    const x = data[i]!
    if (Math.abs(x) >= 1) clipped++
    view.setInt16(i * 2, Math.max(-32768, Math.min(32767, Math.round(x * 32767))), true)
  }
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return { base64: btoa(text), clipped }
}

async function render(spec: RenderSpec): Promise<Rendered> {
  const timeline = timelineOf(spec)
  struckAs(spec.struck ?? 'now')
  behindAs(spec.behind ?? BEHIND.way)
  const { channels, played } = await renderTimeline(timeline, spec.sampleRate, spec.seed, spec.ears, spec.only).finally(() => {
    struckAs(switched)
    behindAs(BEHIND.way)
  })
  const encoded = channels.map(pcm16)
  return { seconds: timeline.seconds, sampleRate: spec.sampleRate, channels: encoded.map((e) => e.base64), clipped: encoded.reduce((n, e) => n + e.clipped, 0), played }
}

declare global {
  interface Window {
    __render?: (spec: RenderSpec) => Promise<Rendered>
    __soundReady?: boolean
  }
}
window.__render = render

// ---------------------------------------------------------------- the page

/** Sound twelve: how the page plays struck sounds, by its switch (a render says its own). */
let switched: Struck = 'now'

let ctx: AudioContext | null = null
let stopPlaying: (() => void) | null = null
let lit: HTMLButtonElement | null = null

function play(button: HTMLButtonElement, timeline: Timeline): void {
  ctx ??= new AudioContext()
  void ctx.resume()
  stopPlaying?.()
  lit?.classList.remove('playing')
  lit = button
  button.classList.add('playing')
  stopPlaying = playTimeline(ctx, timeline, Math.floor(Math.random() * 2 ** 31))
  const done = lit
  setTimeout(() => done.classList.remove('playing'), timeline.seconds * 1000)
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

document.body.append(el('h1', 'Caldera Reserve: the sounds'), el('p', 'Every sound in the game is made here, in the browser, from oscillators, noise and filters. The scenes are scripted minutes of each half; the single sounds are heard alone in the space they belong to. Headphones tell left from right best.'))
const stop = el('button', 'Stop')
stop.id = 'stop'
stop.addEventListener('click', () => {
  stopPlaying?.()
  stopPlaying = null
  lit?.classList.remove('playing')
})
// Sound twelve, step 3 (the owner's to choose by ear, sound eleven's question 8): the same eight struck sounds, as the game
// plays them now or as the synthesiser meant them (synth.ts struckAs), the levels made up (STRUCK_MEANT). The switch holds
// for the whole page, so any row below can be heard either way.
document.body.append(el('h2', 'Struck sounds: as now, or as meant'), el('p', 'Each click plays the same eight (the rifle, a door, a footfall, the empty click, a rack\'s round, a lever, the coin, the day\'s click), the other way from the last. The bold one is what you just heard, and what every button on this page now plays.'))
const struckButton = el('button')
struckButton.className = 'scene'
const label = (): void => {
  struckButton.replaceChildren('struck sounds: ', ...(['now', 'meant'] as const).flatMap((as, i) => [...(i ? [' / '] : []), switched === as ? el('b', `as ${as}`) : `as ${as}`]))
}
label()
struckButton.addEventListener('click', () => {
  switched = switched === 'now' ? 'meant' : 'now'
  struckAs(switched)
  label()
  play(struckButton, eightStruck())
})
document.body.append(struckButton)
document.body.append(el('h2', 'Listen to these first'))
const first = el('div')
first.className = 'row'
for (const item of LISTEN_FIRST) {
  const b = el('button', item.label)
  b.className = 'scene'
  const sample = SAMPLES.find((x) => x.name === item.sample)
  b.addEventListener('click', () => play(b, item.part ? PARTS[item.part]!() : sampleTimeline(sample!)))
  first.append(b)
}
document.body.append(first)
document.body.append(el('h2', 'The night: listen to these first'))
const night = el('div')
night.className = 'row'
for (const item of NIGHT_FIRST) {
  const b = el('button', item.label)
  b.className = 'scene'
  b.addEventListener('click', () => play(b, (SCENES[item.scene] ?? MEASURES[item.scene])!()))
  night.append(b)
}
document.body.append(night)
document.body.append(el('h2', 'Every sound of the first half, measured'), ...dayList(play))
document.body.append(el('h2', 'Every sound of the night, measured'), ...nightList(play))
document.body.append(el('h2', 'Scenes'))
const scenes = el('div')
scenes.className = 'row'
for (const name of Object.keys(SCENES)) {
  const b = el('button', name)
  b.className = 'scene'
  b.addEventListener('click', () => play(b, SCENES[name]!()))
  scenes.append(b)
}
scenes.append(stop)
document.body.append(scenes)
document.body.append(el('h2', 'The beds, part by part'))
const parts = el('div')
parts.className = 'row'
for (const name of Object.keys(PARTS)) {
  const b = el('button', name)
  b.addEventListener('click', () => play(b, PARTS[name]!()))
  parts.append(b)
}
document.body.append(parts)
const groups = new Map<string, HTMLDivElement>()
for (const sample of SAMPLES) {
  const group = sample.name.split(':')[0]!
  let row = groups.get(group)
  if (!row) {
    row = el('div')
    row.className = 'row'
    groups.set(group, row)
    document.body.append(el('h2', group), row)
  }
  const b = el('button', sample.name.split(':')[1] ?? sample.name)
  b.addEventListener('click', () => play(b, sampleTimeline(sample)))
  row.append(b)
}
window.__soundReady = true
