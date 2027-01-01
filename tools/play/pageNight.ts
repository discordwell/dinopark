/**
 * A whole night played on the built page by its own keys and mouse, from the control room to the town, the card and the way back to the day; and what stops the page on the way.
 * For three days every night stopped at its first road gate, and no check said a word: each of them plays the rules without a page, or one zone, or opens a kept night and looks (2026-12-31).
 *
 *   pnpm vite build
 *   node tools/play/pageNight.ts --short                                        before a version goes out: one island, its two nearest zones, the road between, a death, a reload; under three minutes
 *   node tools/play/pageNight.ts 1225:18:sensible:cut 1225:18:squares:break 5:9:careful:zoo [--jobs=3] [--out=DIR]
 *   node tools/play/pageNight.ts --islands=1225-1240 --days=14,18,24 --players=sensible,squares --by=turns
 *   node tools/play/pageNight.ts again DIR/FAULT.json [--zone] [--shot=FILE.jpg]  a fault's kept night opened on the page and his inputs done again; --zone: from where that zone began, for what hangs on something the page remembers
 *
 * A night is SEED:DAYS:BUILDER:BY. By `cut` it is the night's own address (`?areas=1&seed=..&days=..&player=..&tunnels=1&cut=landing&journey=1`), which keeps no save. By `break` the island lies in the browser as a kept
 * game on the evening its great night is due: the title, the day, the control screen, the night, left twice by a reload (in the middle of its second area and on the road after it), and the next morning. By `zoo` it is the
 * night of a zoo that falls (`?day=run`), one park and no roads. `--by=turns`: cut and break by turns. The short form is three pieces of one night side by side (pageNightFrom.ts): `zones` from the first hall over the road, with a
 * reload on it, to the second's and a death there; `begins` from the day to the first steps on foot; `ends` from the last gate to the next morning.
 *
 * `--gone`: as its night begins a new version goes out, and the scripts of the one he plays are on the server no more; all there is of the night goes on.
 * `--sounds`: how many parts of sound there are, each ten seconds of the night; `--pace`: the night at its own pace.
 * `--trace`: how it goes, each minute of the night. `--shots`: a picture of each leg. `--profile`: what the page's time went to, by function.
 * The scripted player is waysPlayer.ts, his hands and his errands pageNightHands.ts. The page's clock is the tool's (../proof/stepClock.ts); every frame is run and builds its scene, one in `--every` is drawn and looked at.
 * A line a night. A fault has the second, the place, his last twenty inputs and a game file from some seconds before it, which `again` plays on from, or a person by "Load from file" on the page of his saved games.
 * What is a fault: an error or a promise nobody caught, of the page or of a worker; a line in the console as an error; the page's own line that it has stopped; a picture that stays black, or stands still while he walks; a step that
 * holds the page for more than a second by itself, or for three in the dark between two zones, and does so again when it is played again (what it waits for its card is told apart: here that is software); a flood of sounds as he comes
 * back from another tab; a night that does not go on; a reload that comes back to another place; memory, or what lies on the card,
 * that grows from zone to zone.
 */
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { availableParallelism, tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { chromium, type Browser, type Page } from 'playwright'
import { build } from 'vite'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { bigNow } from '../../src/core/areas/bigOne.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../../src/core/areas/run.ts'
import { encodeGame } from '../../src/game/app/gameSave.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { installStepClock } from '../proof/stepClock.ts'
import { seedsOf } from './one-night.ts'
import type * as Hands from './pageNightHands.ts'
import type { Said } from './pageNightHands.ts'
import type { Way } from './waysPlayer.ts'

declare global { interface Window { Night: typeof Hands } }

const args = process.argv.slice(2), flag = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const root = resolve(import.meta.dirname, '../..'), DIST = resolve(flag('dist', join(root, 'dist')))
const SHORT = args.includes('--short'), GONE = args.includes('--gone'), OUT = resolve(flag('out', join(tmpdir(), 'page-night')))
/** One frame in so many is drawn and looked at; ticks played in one go between two words with the page; the night's own minutes and the machine's after which it is given up. */
const EVERY = Number(flag('every', '45')), CHUNK = 300, MOST_MINUTES = Number(flag('minutes', SHORT ? '25' : '240')), MOST_WALL = Number(flag('wall', SHORT ? '10' : '40'))
/** Who plays it, by turns from night to night (ways.ts): one drives, one shoots, one runs, one sneaks. */
const WAYS: readonly Way[] = ['driver', 'clever', 'run', 'sneak']
/** Mesa's own card in software reads a picture back four times as fast as the browser's; a Mac has only that one. */
const GL = flag('gl', process.platform === 'linux' ? 'egl' : 'swiftshader')
/** Seconds the page has for one answer. */
const ANSWERS = 180
/** Milliseconds a step may hold the page where he sees it; and behind a gate in the dark, where the next zone is built a piece at a time, or, with no worker to be had, laid whole. */
const STEP_MS = 1000, DARK_STEP_MS = GONE ? 20_000 : 3000, HOLDS = 'a step holds the page for'
/** Pictures in a row that may be black, or the same while he gets on by so many metres from each to the next; how light the lightest spot of a black one is, of 255. */
const BLACK = 5, STILL = 4, WALKED = 1.5, DARKEST = 5
/** Seconds of the machine's it may be dark between two zones. */
const DARK_SECONDS = 75
/** Seconds he looks at another tab, and how many sounds may begin as he comes back (an ordinary picture has some tens). */
const AWAY = { seconds: 600, sounds: 1000 }
/** So many times faster than the clock on the wall the night goes here, about. */
const QUICKER = args.includes('--pace') ? 1 : 8

// ---------------------------------------------------------------- the page

const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
/** A page of the same site that is not the game, for its storage; it asks for no icon. */
const BLANK = '<!doctype html><link rel="icon" href="data:,">'
/** The built page under an address of its own; `more`: files that lie beside it for this run alone. */
async function serve(more: ReadonlyMap<string, string>): Promise<{ readonly base: string; readonly asked: string[]; gone: boolean; close(): void }> {
  const its = { asked: [] as string[], gone: false }
  const site = createServer(async (q, r) => {
    its.asked.push(q.url ?? '')
    // Another version has gone out: the scripts of this one are no more.
    if (its.gone && /^\/assets\/.*\.js$/.test(q.url ?? '')) return void r.writeHead(404).end()
    const path = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname), file = join(DIST, path === '/' ? 'index.html' : path), extra = more.get(path)
    if (extra !== undefined) return void r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html' }).end(extra)
    if (!file.startsWith(DIST + sep)) return void r.writeHead(404).end()
    try { const body = await readFile(file); r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); r.end(body) } catch { r.writeHead(404).end() }
  })
  await new Promise<void>((done) => site.listen(0, '127.0.0.1', done))
  return Object.assign(its, { base: `http://127.0.0.1:${(site.address() as { port: number }).port}/`, close: () => void site.close() })
}

/** Runs in the page before its scripts: the browser's own clock for the tool, what lies on the card, and how long the page waited for it. */
function counts(): void {
  const w = window as unknown as Record<string, unknown>, now = Performance.prototype.now, wall = (): number => now.call(performance)
  const held: Record<string, number> = { textures: 0, buffers: 0, programs: 0, surfaces: 0 }, own = { waits: 0, sounds: 0 }
  Object.assign(w, { __wall: wall, __gl: held, __own: own })
  let s = 20270101
  Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 2 ** 32)
  const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>, gone = new FinalizationRegistry<string>((kind) => { held[kind]!-- })
  for (const [thing, kind] of [['Texture', 'textures'], ['Buffer', 'buffers'], ['Program', 'programs'], ['Framebuffer', 'surfaces']] as const) {
    const live = new WeakSet<object>(), makes = gl[`create${thing}`]!, drops = gl[`delete${thing}`]!
    gl[`create${thing}`] = function (...a) { const it = makes.apply(this, a) as object | null; if (it) { held[kind]!++; live.add(it); gone.register(it, kind, it) } return it }
    gl[`delete${thing}`] = function (...a) { const it = a[0] as object | null; if (it && live.delete(it)) { held[kind]!--; gone.unregister(it) } return drops.apply(this, a) }
  }
  for (const name of ['getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'readPixels', 'finish', 'flush', 'clientWaitSync', 'getBufferSubData', 'linkProgram', 'compileShader', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap', 'getError', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'bufferData', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']) {
    const was = gl[name]!
    gl[name] = function (...a) { const from = wall(); try { return was.apply(this, a) } finally { own.waits += wall() - from } }
  }
}
/** In a frame nobody will look at the page's own surface is not cleared or copied into: it would be put on the screen again each time, in software (../look/eye/eye.ts). After the clock. */
function sparesCard(): void {
  const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>
  for (const name of ['clear', 'blitFramebuffer', 'invalidateFramebuffer', 'clearBufferfv']) { const was = gl[name]!; gl[name] = function (...a) { return window.__handClock?.unseen ? undefined : was.apply(this, a) } }
}

/**
 * The night goes some times faster here than the loudspeaker does, and what the game gives it by the night's clock would lie there in a heap that only grows, till the browser's sound breaks down ("the AudioContext encountered an
 * error", 30 to 45 s into every night, 2027-01-01). So each sound goes as much faster: all that is made and every time it is given is the game's. Before the clock, for the loudspeaker's own time.
 */
function quickSound(times: number): void {
  const real = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime')!.get!, contexts: BaseAudioContext[] = [], Made = window.AudioContext
  // Nobody hears it, and at a loudspeaker's own rate it takes as much of the machine as the night does.
  window.AudioContext = class extends Made { constructor(how: AudioContextOptions = {}) { super(times === 1 ? how : { ...how, sampleRate: 8000 }); contexts.push(this) } }
  const own = (window as unknown as { __own: { sounds: number } }).__own, makers = window as unknown as Record<string, new (...a: unknown[]) => object>
  for (const name of ['OscillatorNode', 'AudioBufferSourceNode']) { const Was = makers[name]!; makers[name] = class extends Was { constructor(...a: unknown[]) { super(...a); own.sounds++ } } }
  const at = (t: number): number => (contexts.length === 0 ? t : (real.call(contexts[0]) as number) + Math.max(0, t - performance.now() / 1000) / times)
  const turns = (of: object, name: string, how: (a: number[]) => number[]): void => { const it = of as Record<string, (...a: unknown[]) => unknown>, was = it[name]!; it[name] = function (...a) { return was.apply(this, how(a as number[])) } }
  const P = AudioParam.prototype, S = AudioScheduledSourceNode.prototype, B = AudioBufferSourceNode.prototype
  for (const name of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime']) turns(P, name, ([v, t]) => [v!, at(t!)])
  turns(P, 'setTargetAtTime', ([v, t, c]) => [v!, at(t!), c! / times])
  turns(P, 'setValueCurveAtTime', ([v, t, d]) => [v!, at(t!), d! / times])
  for (const name of ['cancelScheduledValues', 'cancelAndHoldAtTime']) turns(P, name, ([t]) => [at(t!)])
  for (const name of ['start', 'stop']) turns(S, name, (a) => (a.length === 0 ? a : [at(a[0]!)]))
  turns(B, 'start', ([t = 0, from = 0, long]) => [at(t), from, ...(long === undefined ? [] : [long / times])])
}

/** The hands as one script, `window.Night`. What of it is Node's is never called there. */
async function handsScript(): Promise<string> {
  const made = await build({
    configFile: false, logLevel: 'error',
    plugins: [{ name: 'no-node', enforce: 'pre', resolveId: (id) => (id.startsWith('node:') ? `\0${id}` : null), load: (id) => (id.startsWith('\0node:') ? 'export default {}' : null) }],
    build: { write: false, minify: false, lib: { entry: join(import.meta.dirname, 'pageNightHands.ts'), formats: ['iife'], name: 'Night' }, rolldownOptions: { shimMissingExports: true } },
  })
  return ((Array.isArray(made) ? made : [made]) as { output: { code?: string }[] }[])[0]!.output.find((o) => o.code !== undefined)!.code!
}

const launch = (): Promise<Browser> => chromium.launch({
  channel: 'chromium',
  args: [...(GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu']), '--js-flags=--expose-gc', '--enable-precise-memory-info', /* A machine with no loudspeaker: the sound is made all the same. */ '--disable-audio-output', '--autoplay-policy=no-user-gesture-required'],
  env: { ...process.env, ...(GL === 'swiftshader' ? {} : { LIBGL_ALWAYS_SOFTWARE: '1', /* Threads of the card's: few pictures are drawn, and several nights go side by side. */ LP_NUM_THREADS: flag('card-threads', '2') }) } as Record<string, string>,
})
const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

/** What the page's time goes to from now on, by function: asked, it says so and begins anew, the most first, their own time and with all they called, and the same of its longest frame (a build with --minify=false has their names). */
async function profiled(page: Page): Promise<(why: string | null) => Promise<void>> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.start')
  return async (why) => {
    const { profile } = await cdp.send('Profiler.stop')
    // Nothing to tell of it: from here on anew.
    if (why === null) return void (await cdp.send('Profiler.start'))
    const byId = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(profile.nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id] as const)))
    const nameIs = (id: number): string => { const { functionName, url, lineNumber } = byId.get(id)!.callFrame; return `${functionName || '(no name)'} ${url.split('/').pop()}:${lineNumber}` }
    const ids = profile.samples ?? [], took = (profile.timeDeltas ?? []).map((us) => us / 1000)
    // One frame of the page is one call of the clock's (../proof/stepClock.ts `callFrame`).
    const inFrame = new Map<number, boolean>(), isIn = (id: number): boolean => { let is = inFrame.get(id); if (is === undefined) { const over = up.get(id); is = byId.get(id)!.callFrame.functionName === 'callFrame' || (over !== undefined && isIn(over)); inFrame.set(id, is) } return is }
    const rests = (id: number): boolean => byId.get(id)!.callFrame.functionName === '(idle)'
    /** The longest stretch of samples that are all so. */
    const longest = (so: (id: number) => boolean): { readonly from: number; readonly to: number; readonly ms: number } => {
      let best = { from: 0, to: 0, ms: 0 }, from = 0, ms = 0
      ids.forEach((id, i) => { if (!so(id)) { from = i + 1; ms = 0 } else { ms += took[i]!; if (ms > best.ms) best = { from, to: i + 1, ms } } })
      return best
    }
    const frame = longest(isIn), between = longest((id) => !isIn(id) && !rests(id))
    const told = (first: number, last: number): string => {
      const self = new Map<string, number>(), whole = new Map<string, number>()
      for (let i = first; i < last; i++) {
        const seen = new Set<string>()
        for (let at: number | undefined = ids[i]!; at !== undefined; at = up.get(at)) seen.add(nameIs(at))
        self.set(nameIs(ids[i]!), (self.get(nameIs(ids[i]!)) ?? 0) + took[i]!)
        for (const k of seen) whole.set(k, (whole.get(k) ?? 0) + took[i]!)
      }
      const top = (of: Map<string, number>, n: number): string => [...of].sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, t]) => `      ${t.toFixed(0).padStart(6)} ms  ${k}`).join('\n')
      return `     their own\n${top(self, 20)}\n     with what they called\n${top(whole, 34)}`
    }
    console.log(`   ${why}\n${told(0, ids.length)}\n   the longest frame, ${frame.ms.toFixed(0)} ms\n${told(frame.from, frame.to)}\n   the longest work between two frames, ${between.ms.toFixed(0)} ms\n${told(between.from, between.to)}`)
    await cdp.send('Profiler.start')
  }
}

/** How many parts of sound the browser holds, by kind, and how much of its time the loudspeaker's thread is at them. */
async function sounding(page: Page): Promise<() => Promise<string>> {
  const cdp = await page.context().newCDPSession(page), live = new Map<string, string>(), contexts = new Set<string>()
  cdp.on('WebAudio.contextCreated', ({ context }) => { if (context.contextType === 'realtime') contexts.add(context.contextId) })
  cdp.on('WebAudio.audioNodeCreated', ({ node }) => live.set(node.nodeId, node.nodeType))
  cdp.on('WebAudio.audioNodeWillBeDestroyed', ({ nodeId }) => live.delete(nodeId))
  await cdp.send('WebAudio.enable')
  return async () => {
    const kinds = new Map<string, number>(), takes = await Promise.all([...contexts].map((contextId) => cdp.send('WebAudio.getRealtimeData', { contextId }).then(({ realtimeData: r }) => r.renderCapacity, () => 0)))
    for (const k of live.values()) kinds.set(k, (kinds.get(k) ?? 0) + 1)
    return `${live.size} parts of sound (${[...kinds].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k} ${n}`).join(', ')}), its thread busy ${takes.map((t) => `${Math.round(t * 100)} %`).join(' ')}`
  }
}

// ---------------------------------------------------------------- the island it is on

type By = 'cut' | 'break' | 'zoo' | 'zones' | 'begins' | 'ends'
/** Those of the short form, each a piece of a night of a kept game. */
const PIECES: ReadonlySet<By> = new Set<By>(['zones', 'begins', 'ends']), DONE: ReadonlySet<string> = new Set(['town', 'two zones', 'begun'])
interface Asked { readonly seed: number; readonly days: number; readonly player: string; readonly by: By }
const nameOf = (a: Asked): string => `${a.seed}:${a.days}:${a.player}:${a.by}`
const askedOf = (text: string): Asked => { const [seed, days, player = 'sensible', by = 'cut'] = text.split(':'); return { seed: Number(seed), days: Number(days), player, by: by as By } }
const addressOf = ({ seed, days, player, by }: Asked): string => (by === 'cut' ? `index.html?areas=1&seed=${seed}&days=${days}&player=${player}&tunnels=1&cut=landing&journey=1` : by === 'zoo' ? `index.html?day=run&seed=${seed}&days=${days}&played=${player}&tunnels=1&cut=room` : 'index.html?tunnels=1')

/** The island as the night's address has it built (src/game/areas/startAreas.ts). Played once, and kept for the next time. */
async function isleOf({ seed, days, player }: Asked): Promise<Isle> {
  const dir = join(OUT, 'isles'), file = join(dir, `${seed}-${days}-${player}.v8`)
  if (existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const [{ playIsle }, { landingZoo }, { eggsForHim }] = await Promise.all([import('../../src/core/areas/play.ts'), import('../../src/core/areas/zoo.ts'), import('../../src/core/areas/hatchery.ts')])
  const isle = eggsForHim(playIsle(seed, landingZoo(seed), player as IslePlayer, days, { keepers: 'tunnel', breeds: 'none' }).isle)
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${file}.${process.pid}`, serialize(isle))
  renameSync(`${file}.${process.pid}`, file)
  return isle
}
/** That island as a kept game: on the day its great night is due, or with a night on it. */
async function gameOf(asked: Asked, night?: string, run?: IsleRun): Promise<string> {
  const { encodeIsle } = await import('../../src/core/keep/isleKeep.ts'), isle = encodeIsle({ run: run ?? (night === undefined ? await dayOf(asked) : startIsle(await isleOf(asked))) }, Date.now())
  return encodeGame(night === undefined ? { at: 'island', isle } : { at: 'night', isle, night }, Date.now(), { where: nameOf(asked) })
}
/** The morning of the day on whose evening its great one comes. */
async function dayOf(asked: Asked): Promise<IsleRun> { const isle = await isleOf(asked); return startIsle({ ...isle, outs: 1, big: { on: isle.day + 1, came: null }, lastOver: isle.day * DAY_TICKS }) }
/** And that evening, as the night is cut from it (isleDay.ts `toNight`). */
async function eveningOf(asked: Asked): Promise<IsleRun> {
  const r = await dayOf(asked)
  while (!(bigNow(r) && enterIsle(r, { tick: r.tick, kind: 'big' }))) tickIsle(r)
  while (isleRuns(r)) tickIsle(r)
  return r
}
/** What lies in the browser as the page is opened. */
async function begins(asked: Asked): Promise<string | null> {
  if (asked.by === 'cut' || asked.by === 'zoo') return null
  if (asked.by === 'break' || asked.by === 'begins') return gameOf(asked)
  const { beforeTheTown, inTheHall } = await import('./pageNightFrom.ts'), run = await eveningOf(asked)
  return gameOf(asked, asked.by === 'ends' ? beforeTheTown(run.isle) : inTheHall(run.isle, 'run'), run)
}
const KEY = 'dinopark.game'

// ---------------------------------------------------------------- one night

interface Fault { readonly what: string; readonly second: number; readonly leg: string; readonly last: string; readonly kept: string | null }
interface Leg { readonly leg: string; minutes: number; heap: number; card: Hands.GlCount; wall: number }
export interface Row { readonly night: string; readonly ended: string; readonly minutes: number; readonly wall: number; readonly legs: readonly Leg[]; readonly faults: readonly Fault[]; readonly hurts: number; readonly deaths: number; readonly terminals: number; readonly maps: number; readonly died: string; readonly reloads: number; readonly longest: number; readonly pictures: number; readonly mind: number; readonly page: number; readonly frames: number; readonly slowCard: number; /** Steps that took long and did not when they were played again: the machine's. */ readonly stood: readonly string[]; /** What it asked the server for once it had begun. */ readonly asked: readonly string[] }

/** Broken off: nothing more can come of this page; `Stopped`: as it says itself. */
class Over extends Error {}
class Stopped extends Over {}

async function playOne(asked: Asked): Promise<Row> {
  const way = flag('way', PIECES.has(asked.by) ? 'run' : WAYS[(asked.seed + Math.floor(asked.days / 2)) % WAYS.length]!) as Way, name = nameOf(asked), dir = join(OUT, name.replaceAll(':', '-')), more = new Map([['/blank', BLANK]])
  mkdirSync(dir, { recursive: true })
  const script = await handsScript(), game = await begins(asked)
  const began = Date.now(), site = await serve(more), browser = await launch(), page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage()
  const faults: Fault[] = [], told = new Set<string>(), legs: Leg[] = [], wall = (): number => (Date.now() - began) / 1000
  let said: Said | null = null, ticks = 0, hurts = 0, deaths = 0, terminals = 0, maps = 0, died = 'not asked', reloads = 0, longest = 0, pictures = 0, mindMs = 0, pageMs = 0, frames = 0, slowCard = 0, black = 0, same = 0, now = 'before the night', lastKept: ReturnType<typeof Hands.kept> = null
  const say = (text: string): void => { if (!args.includes('--quiet')) console.log(`   ${name} ${wall().toFixed(0).padStart(4)} s  ${text}`) }

  /** The night as it stood some seconds ago, as a game file with what his hands did since. */
  async function writes(called: string, what: string): Promise<string | null> {
    if (lastKept === null) return null
    const file = join(dir, `${called}.json`)
    const fault = { what, night: name, tick: lastKept.tick, tape: lastKept.tape }
    // As the page of his games takes one out and puts it back (src/game/app/gameSave.ts `file`). A zoo that falls is no kept game: its night lies by itself.
    const zone = asked.by === 'zoo' ? null : await answer('the zone in words', page.evaluate(() => window.Night.zone()), 10).catch(() => null)
    writeFileSync(file, JSON.stringify(asked.by === 'zoo' ? { night: lastKept.night, fault } : { dinopark: 1, game: await gameOf(asked, lastKept.night), fault, ...(zone === null ? {} : { zone: { game: await gameOf(asked, zone.night), tick: zone.tick, tape: zone.tape } }) }))
    return file
  }
  /** One fault of a kind is told once. */
  async function fault(what: string): Promise<void> {
    const key = what.replace(/\d+(\.\d+)?/g, '#').slice(0, 120)
    if (told.has(key)) return
    told.add(key)
    const kept = lastKept, second = Math.round(ticks / 30), file = await writes(`fault-${faults.length + 1}`, what)
    faults.push({ what, second, leg: now, last: (kept?.last ?? []).map(([t, d]) => `${(t / 30).toFixed(1)}:${d}`).join(' '), kept: file })
    say(`FAULT ${now}, second ${second}: ${what}`)
  }
  let fetched: readonly string[] | null = null
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`error: ${e.message} ${(e.stack ?? '').split('\n').slice(1, 4).map((l) => l.trim()).join(' | ')}`))
  page.on('console', (m) => { if (m.type() === 'error' && !(site.gone && /Failed to load resource.*404/.test(m.text()))) errors.push(`console: ${m.text().slice(0, 300)} ${m.location().url.split('/').pop() ?? ''}`) })
  page.on('crash', () => errors.push('the page has crashed'))
  page.setDefaultTimeout(ANSWERS * 1000)
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript(counts)
  if (!args.includes('--slow-sound')) await page.addInitScript(quickSound, QUICKER)
  await page.addInitScript(installStepClock, 1000 / 30)
  await page.addInitScript(sparesCard)

  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Debugger.enable')
  // A break of the tool's own alone, and it goes on at once.
  const stands = (): Promise<string> => new Promise((done) => {
    const late = setTimeout(() => done('it does not say where'), 15_000)
    cdp.once('Debugger.paused', ({ callFrames }) => { clearTimeout(late); void cdp.send('Debugger.resume').catch(() => {}); done(callFrames.slice(0, 14).map((f) => `${f.functionName || '(no name)'} ${f.url.split('/').pop()}:${f.location.lineNumber + 1}:${f.location.columnNumber ?? 0}`).join(' < ')) })
    void cdp.send('Debugger.pause').catch(() => {})
  })
  /** What the page answers; where it has none in so many seconds, it is asked where it stands. */
  const answer = async <T>(what: string, of: Promise<T>, seconds = ANSWERS): Promise<T> => {
    let t: NodeJS.Timeout | undefined
    const late = new Promise<'late'>((done) => { t = setTimeout(() => done('late'), seconds * 1000) })
    of.catch(() => {})
    const got = await Promise.race([of.then((v) => ({ v })), late]).finally(() => clearTimeout(t))
    if (got !== 'late') return got.v
    throw new Over(`the page gives no answer for ${seconds} s (${what}); it stands at ${await stands()}`)
  }
  /** Frames run with nobody at the keys, so many of them and so far apart, and the page given some real time. */
  const run = (n: number, ms = 1000 / 30, seen = false): Promise<void> => answer('frames', page.evaluate(([n, ms, seen]) => window.__handClock!.run(n, seen ? n - 1 : n, ms), [n, ms, seen] as const))
  const hears = async (): Promise<void> => {
    for (const e of errors.splice(0)) await fault(e)
    const line = await answer('its line', page.evaluate(() => document.getElementById('status')?.textContent ?? null))
    if (line !== null && /reload|error|stopped|cannot/i.test(line)) { await fault(`the page says: ${line}`); throw new Stopped('the page has stopped') }
  }
  /** Till the page is so far, its frames run meanwhile. */
  const until = async (what: string, is: () => boolean, seconds: number, ms = 100): Promise<void> => {
    for (const from = Date.now(); !(await answer(what, page.evaluate(is)));) {
      if (Date.now() - from > seconds * 1000) throw new Over(`${what} never came in ${seconds} s`)
      await run(3, ms)
      await hears()
      await sleep(10)
    }
  }
  /** Drawn afresh: after frames nobody looked at some of the last one stands there yet. */
  const shot = async (what: string): Promise<void> => {
    if (!args.includes('--shots')) return
    await page.evaluate(() => window.__handClock!.redraw())
    await page.screenshot({ path: join(dir, `${String(Math.round(ticks / 30)).padStart(5, '0')}-${what.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}.jpg`), type: 'jpeg', quality: 70 })
  }
  const opened = async (): Promise<void> => {
    await until('the night', () => window.__dino?.ready === true, 300)
    await page.addScriptTag({ content: script })
    // Each thing in the form its size asks for, made in their worker as for a person: with a tool the page makes them at once, or none (src/game/main.ts). Every picture is drawn: what the page leaves out on a slow machine (gfx/even) is off.
    await page.evaluate(() => {
      const w = window as unknown as { readonly __evenly?: { hold(at: object): void }; readonly __forms?: { atOnce: boolean } }
      w.__evenly?.hold({ page: 0, card: 0, form: 1 })
      if (w.__forms) w.__forms.atOnce = false
    })
  }
  /** The title stands before a kept game, and its first button goes on with it. */
  const goesOn = async (): Promise<void> => {
    await until('the title', () => document.querySelector('.plate button.go') !== null, 60)
    const b = await page.evaluate(() => { const r = document.querySelector('.plate button.go')!.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
    await page.mouse.click(b.x, b.y)
  }
  const looksRound = async (): Promise<void> => { await page.mouse.click(320, 120); await page.evaluate(() => window.__handClock!.settle()) }
  const standing = (): Promise<{ tick: number; x: number; z: number; leg: string } | null> => page.evaluate(() => { const { game } = window.__dino!.state(); return game.act === 'breach' ? { tick: game.breach.tick, x: game.breach.player.at.x, z: game.breach.player.at.z, leg: window.Night.legOf(game) } : null })
  /** The page left in the middle of the night, and come back to by its title. */
  async function leaves(): Promise<void> {
    await page.evaluate(() => window.Night.letGo())
    const was = (await standing())!
    // Whoever asks for the page anew has the new version whole.
    site.gone = false
    await page.reload({ waitUntil: 'load' })
    await goesOn()
    await opened()
    site.gone = GONE
    await looksRound()
    await run(2)
    const is = await standing()
    reloads++
    if (is === null || is.leg !== was.leg || Math.abs(is.tick - was.tick) > 10 || Math.hypot(is.x - was.x, is.z - was.z) > 1) await fault(`left at ${JSON.stringify(was)} by a reload, it goes on at ${JSON.stringify(is)}`)
    say(`left by a reload ${was.leg} at ${Math.round(was.tick / 30)} s, and there again`)
  }
  /** What every picture of these steps shows, and every step that took long. */
  async function watches(s: Said): Promise<void> {
    for (const l of s.looks) {
      pictures++
      const dark = l.dark || l.veil > 0
      // What is dark for a reason says nothing, and where he does not get on a picture may be the same: neither ends what was counted.
      if (!dark) black = l.most <= DARKEST ? black + 1 : 0
      if (l.moved > 0) same = 0
      else if (!dark && l.walked > WALKED) same++
      for (const [is, what] of [[black === BLACK, `${BLACK} pictures in a row are black (the lightest spot ${l.most} of 255)`], [same === STILL, `${STILL} pictures in a row are the same while he walks (the lightest spot ${l.most} of 255)`]] as const) {
        if (!is) continue
        await page.evaluate(() => window.__handClock!.redraw())
        await page.screenshot({ path: join(dir, `fault-${faults.length + 1}.jpg`), type: 'jpeg', quality: 80 })
        await fault(what)
      }
    }
    for (const x of s.slow) { if (x.ms - x.card > (x.unseen ? DARK_STEP_MS : STEP_MS)) await fault(`${HOLDS} ${x.ms} ms, ${x.card} of them its card: ${x.what}`); else slowCard++ }
  }
  const spent = args.includes('--profile') ? await profiled(page) : null, sounds = args.includes('--sounds') ? await sounding(page) : null
  const measures = async (): Promise<void> => { const h = await answer('what it holds', page.evaluate(() => window.Night.holds())); legs.push({ leg: now, minutes: 0, heap: h.heap, card: h.card, wall: Math.round(wall()) }); say(`${now}: heap ${h.heap} MB, ${h.card.textures} textures, ${h.card.buffers} buffers, ${h.card.programs} programs, ${h.card.surfaces} surfaces`) }

  let ended = 'not out'
  try {
    if (game === null) await page.goto(`${site.base}${addressOf(asked)}`)
    else {
      await page.goto(`${site.base}blank`)
      await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v) }, [KEY, game] as const)
      await page.goto(`${site.base}${addressOf(asked)}`)
      await goesOn()
      if (asked.by === 'break' || asked.by === 'begins') {
        await until('the island by day', () => '__areas' in window && window.__areas !== undefined, 120)
        await run(20, 33, true)
        await page.keyboard.press('3')
        say('by day, its evening comes')
      }
    }
    await opened()
    await looksRound()
    say(`the night is up (${way})`)
    if (GONE) { site.gone = true; say('a new version is out: the scripts of this one are gone') }
    site.asked.length = 0
    const paceFrom = Date.now()
    let measured = '', legTicks = 0, reloadAt = -1, halted = 0, darkSince: number | null = null, wasAway = false
    for (;;) {
      const s: Said = await answer('steps', page.evaluate((how) => window.Night.play(how), { ticks: CHUNK, way, every: EVERY, diesIn: asked.by === 'zoo' ? 1 : PIECES.has(asked.by) && asked.by !== 'zones' ? 0 : 2, diesLast: asked.by === 'zones', longFrames: !args.includes('--every-tick'), errands: !args.includes('--no-errands') }), 90)
      if (s.leg !== now) { if (legs.length > 0) { legs.at(-1)!.minutes = Math.round((legTicks / 1800) * 10) / 10 } now = s.leg; legTicks = 0; reloadAt = -1 }
      ticks += s.ticks; legTicks += s.ticks
      hurts += s.hurts - (said?.hurts ?? 0); deaths += s.told.deaths - (said?.told.deaths ?? 0); terminals += s.told.terminals - (said?.told.terminals ?? 0); maps += s.told.maps - (said?.told.maps ?? 0)
      if (s.told.died !== 'not asked') died = s.told.died
      longest = Math.max(longest, s.longest); mindMs += s.mind; pageMs += s.page; frames += s.frames
      said = s
      await watches(s)
      if (sounds) say(`${now} ${(legTicks / 30).toFixed(0)} s: ${await sounds()}`)
      // At the night's own pace, as it goes for a person.
      if (args.includes('--pace')) await sleep(Math.max(0, paceFrom + (ticks * 1000) / 30 - Date.now()))
      if (spent) await spent(s.slow.some((x) => x.ms - x.card > STEP_MS / 2) ? `where a step of ${s.slow.map((x) => x.ms).join(', ')} ms was` : null)
      await hears()
      if (s.act !== 'breach') { ended = s.out ?? s.act; fetched = [...site.asked]; break }
      lastKept = (await answer('the night in words', page.evaluate((whole) => window.Night.kept(whole), asked.by === 'zoo'))) ?? lastKept
      if (measured !== now && legTicks > 20 * 30) { measured = now; await measures(); await shot(now) }
      // Through a gate it is dark till the next zone lies there, and his feet go on meanwhile: black is all he sees if it never does.
      darkSince = s.veil >= 1 ? darkSince ?? Date.now() : null
      if (darkSince !== null && Date.now() - darkSince > DARK_SECONDS * 1000) { await fault(`behind the gate it has been dark for ${DARK_SECONDS} s, and nothing comes`); ended = `he stands in the dark, ${now}`; break }
      if (s.waits) {
        // The sign is up: a click takes it away. Else its screen is being made, or the next leg laid.
        if (s.sign !== null) await looksRound()
        if (++halted > 150) { await fault(`the night does not go on (${s.where}${s.sign === null ? '' : `, its sign says "${s.sign}"`})`); break }
        await sleep(100)
      } else halted = 0
      if (args.includes('--trace') && ticks % Number(flag('trace-every', '1800')) < CHUNK) say(`${now} ${(legTicks / 30).toFixed(0)} s at ${s.at.join(',')} ${s.where}, ${s.hurts} hurts; ${(ticks / wall()).toFixed(0)} ticks a second; mind ${(mindMs / ticks).toFixed(2)}, page ${(pageMs / ticks).toFixed(2)} ms a tick, ${(ticks / frames).toFixed(1)} ticks a frame${args.includes('--wants') ? `\n        ${s.wants}` : ''}`)
      if (asked.by === 'begins' && legTicks > 90 * 30 && s.where === 'on foot') { ended = 'begun'; break }
      if (asked.by === 'zones' && /^2:(?!road)/.test(now) && s.told.terminals > 0 && s.told.died !== 'not asked' && s.where === 'on foot') { ended = 'two zones'; break }
      // In the middle of the second area, and on the road after it; in the short form on the road between the two.
      if ((asked.by === 'break' ? /^2:/.test(now) && legTicks > 75 * 30 : asked.by === 'zones' && /^1:road/.test(now) && legTicks > 20 * 30) && reloadAt === -1 && s.where === 'on foot') { reloadAt = ticks; await leaves(); said = null; await hears() }
      // The scripted player's own fault, or a place that holds whoever comes there: his kept night tells which.
      // On his first road he looks at another tab for a while. (What the sound made up for then held the page, and began all at once.)
      if (!wasAway && /^1:road/.test(now) && legTicks > 40 * 30 && s.where === 'on foot') {
        wasAway = true
        const looks = (): Promise<{ readonly ms: number; readonly sounds: number }> => answer('the first picture after another tab', page.evaluate((seconds) => window.Night.away(seconds), AWAY.seconds)), first = await looks()
        // Slow once may be another's work on this machine.
        const back = first.ms > STEP_MS && first.sounds <= AWAY.sounds ? await looks() : first
        if (back.sounds > AWAY.sounds || back.ms > STEP_MS) await fault(`after ${AWAY.seconds / 60} minutes in another tab the first picture begins ${back.sounds} sounds and takes ${back.ms} ms`)
        say(`${AWAY.seconds / 60} minutes in another tab: ${back.sounds} sounds begin and ${back.ms} ms go by as he comes back`)
      }
      if (s.stands > 7 * 60 * 30 || legTicks > 30 * 60 * 30) { ended = `he finds no way on, ${now} at ${s.at.join(',')} (${await writes('stands', 'he finds no way on')}); he wants ${s.wants.slice(0, 200)}`; break }
      if (ticks > MOST_MINUTES * 1800 || wall() > MOST_WALL * 60) { ended = `given up after ${(ticks / 1800).toFixed(0)} minutes of the night and ${(wall() / 60).toFixed(0)} here, on ${now}`; break }
    }
    if (legs.length > 0) legs.at(-1)!.minutes = Math.round((legTicks / 1800) * 10) / 10
    if (spent) await spent('at the end')
    if (said?.act === 'ending') await theEnd()
  } catch (e) {
    for (const x of errors.splice(0)) await fault(x).catch(() => {})
    // What the page has said of itself is told already.
    if (!(e instanceof Stopped)) await fault((e as Error).message.split('\n')[0]!)
    ended = `broken off on ${now}`
  }
  /** The card, its button, and where that leads: the next morning on the island, or a page that begins anew. */
  async function theEnd(): Promise<void> {
    now = 'the card'
    for (let i = 0; i < 400 && !(await page.evaluate(() => document.querySelector('.night-end button.come') !== null)); i++) { await run(3, 33, i % 40 === 0); await hears(); await sleep(50) }
    await run(2, 33, true)
    await shot('the card')
    const button = page.locator('.night-end button.come')
    if ((await button.count()) === 0) return fault('the card has no button')
    const text = await button.innerText()
    say(`out by ${ended}; the card's button says "${text}"`)
    const day = game === null ? null : (await isleOf(asked)).day
    await button.click({ noWaitAfter: true })
    now = 'the way back'
    await sleep(500)
    if (day !== null) {
      await until('the next morning', () => window.__areas !== undefined, 120)
      await run(90, 33)
      await run(2, 33, true)
      const is = await page.evaluate(() => window.__areas!.isle().day)
      if (is !== day + 1) await fault(`the morning after is day ${is}, and the night was on day ${day}`)
      say(`the morning of day ${is}`)
    } else { await page.waitForLoadState('load'); await until('the page after the card', () => document.querySelector('canvas') !== null, 120); await run(30, 33) }
    await shot('the day')
    await hears()
  }
  if (PIECES.has(asked.by) && !DONE.has(ended) && faults.length === 0) await fault(`it did not come to its end: ${ended}`)
  if (asked.by === 'zones' && (terminals < 2 || deaths < 1 || reloads < 1) && faults.length === 0) say(`seen: ${terminals} terminals, ${deaths} deaths, ${reloads} reloads`)
  const grown = growing(legs)
  if (grown !== null) await fault(grown)
  // A step that took long is the page's only if it does again: another's work on this machine holds it up as well.
  const stood: string[] = []
  for (const f of faults.filter((x) => x.what.startsWith(HOLDS) && x.kept !== null)) {
    const went = await answer('the step again', replayed(browser, f.kept!)).catch((e: Error) => { say(`not played again: ${e.message.split('\n')[0]}`); return null })
    if (went === null || went.longest > STEP_MS / 2) { say(`played again that step holds it for ${went?.longest ?? '?'} ms`); continue }
    faults.splice(faults.indexOf(f), 1)
    stood.push(`second ${f.second}, ${f.leg}: ${f.what}; ${went.longest} ms at the most when played again`)
    say(`not the page's: ${stood.at(-1)}`)
  }
  await Promise.race([browser.close(), sleep(10_000)])
  site.close()
  const row: Row = { night: name, ended, minutes: Math.round(ticks / 180) / 10, wall: Math.round(wall()), legs, faults, hurts, deaths, terminals, maps, died, reloads, longest: Math.round(longest), pictures, mind: Math.round(mindMs / 1000), page: Math.round(pageMs / 1000), frames, slowCard, stood, asked: [...new Set((fetched ?? site.asked).map((q) => q.split('/').pop()!.split('?')[0]!))] }
  writeFileSync(join(dir, 'row.json'), `${JSON.stringify(row)}\n`)
  return row
}

/** What grows from zone to zone: more in each third of the night than in the one before, and a good deal more at its end than after its first zones. */
function growing(legs: readonly Leg[]): string | null {
  const after = legs.slice(2)
  if (after.length < 6) return null
  const third = Math.floor(after.length / 3), mean = (of: readonly number[]): number => of.reduce((s, v) => s + v, 0) / of.length
  for (const [what, of, least] of [['the heap, MB', (l: Leg) => l.heap, 60], ['textures', (l: Leg) => l.card.textures, 40], ['buffers', (l: Leg) => l.card.buffers, 400], ['programs', (l: Leg) => l.card.programs, 25], ['surfaces', (l: Leg) => l.card.surfaces, 8]] as const) {
    const [a, b, c] = [after.slice(0, third), after.slice(third, 2 * third), after.slice(-third)].map((part) => mean(part.map(of))) as [number, number, number]
    if (b > a * 1.1 && c > b * 1.1 && c - a > least) return `grows from zone to zone: ${what} ${legs.map(of).join(' ')}`
  }
  return null
}

// ---------------------------------------------------------------- what is said of it

const lineOf = (r: Row): string => `${r.faults.length === 0 ? 'ok   ' : 'FAULT'} ${r.night.padEnd(24)} ${r.ended}; ${r.minutes} min of the night, ${r.legs.length} legs, ${r.wall} s here; ${r.terminals} terminals, ${r.maps} maps, ${r.hurts} hurts, ${r.deaths} deaths (his errand: ${r.died}), ${r.reloads} reloads; longest step ${r.longest} ms; heap ${r.legs[0]?.heap ?? '-'} to ${r.legs.at(-1)?.heap ?? '-'} MB, textures ${r.legs[0]?.card.textures ?? '-'} to ${r.legs.at(-1)?.card.textures ?? '-'}`
const faultLines = (r: Row): string => r.faults.map((f) => `        second ${f.second}, ${f.leg}: ${f.what}\n          last: ${f.last || 'nothing'}${f.kept === null ? '' : `\n          again: node tools/play/pageNight.ts again ${f.kept} [--zone]`}`).join('\n')

type Tape = readonly (readonly [number, string])[]
/** `game`: what lies in the browser, as the page of his games has it; a zoo that falls is none, and has its `night` whole. */
interface Kept { readonly fault: { readonly what: string; readonly night: string; readonly tick: number; readonly tape: Tape }; readonly game?: string; readonly night?: string; /** The same from where its zone began. */ readonly zone?: { readonly game: string; readonly tick: number; readonly tape: Tape } }
/** A fault's kept night on a page of its own, and his hands from there on: what the page says then, and how long its longest step held it. */
async function replayed(browser: Browser, file: string, { shot, whole = false, profile = false, says = () => {} }: { readonly shot?: string; /** From where its zone began. */ readonly whole?: boolean; readonly profile?: boolean; readonly says?: (text: string) => void } = {}): Promise<Awaited<ReturnType<typeof Hands.again>>> {
  const all = JSON.parse(readFileSync(file, 'utf8')) as Kept, { night } = all, { game, tick, tape } = whole && all.zone !== undefined ? all.zone : { game: all.game, ...all.fault }
  const site = await serve(new Map([['/blank', BLANK], ...(night === undefined ? [] : [['/kept.json', night] as const])])), context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage()
  page.setDefaultTimeout(ANSWERS * 1000)
  page.on('pageerror', (e) => says(`PAGE ERROR ${e.stack ?? e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') says(`console ${m.text()}`) })
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript(counts)
  await page.addInitScript(quickSound, QUICKER)
  await page.addInitScript(installStepClock, 1000 / 30)
  const until = async (is: () => boolean): Promise<void> => { for (const from = Date.now(); !(await page.evaluate(is));) { if (Date.now() - from > ANSWERS * 1000) throw new Error('the kept night is not opened'); await page.evaluate(() => window.__handClock!.run(2, 2)); await sleep(20) } }
  if (game === undefined) await page.goto(`${site.base}index.html?state=kept.json`)
  else {
    await page.goto(`${site.base}blank`)
    await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v) }, [KEY, game] as const)
    await page.goto(`${site.base}index.html?tunnels=1`)
    await until(() => document.querySelector('.plate button.go') !== null)
    await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  }
  await until(() => window.__dino?.ready === true)
  await page.addScriptTag({ content: await handsScript() })
  await page.mouse.click(640, 200)
  // Its first pictures make all that stands there, which the night itself had made long before.
  await page.evaluate(() => window.__handClock!.redraw())
  const spent = profile ? await profiled(page) : null, went = await page.evaluate(([tape, ticks]) => window.Night.again(tape, ticks), [tape, (tape.at(-1)?.[0] ?? tick) - tick + 120] as const)
  if (spent) await spent('what it all went to')
  if (shot !== undefined) await page.screenshot({ path: shot, type: 'jpeg', quality: 80 })
  await context.close()
  site.close()
  return went
}
async function again(file: string): Promise<void> {
  const { fault, zone } = JSON.parse(readFileSync(file, 'utf8')) as Kept, browser = await launch(), shot = flag('shot', ''), whole = args.includes('--zone') && zone !== undefined, from = whole ? zone : fault
  console.log(`${fault.night}: ${fault.what}\n  from ${whole ? 'where its zone began' : `tick ${from.tick}`}, ${from.tape.length} inputs`)
  const went = await replayed(browser, file, { ...(shot === '' ? {} : { shot }), whole, profile: args.includes('--profile'), says: (text) => console.log(text) })
  console.log(`  ${went.status === null ? 'the page says nothing' : `the page says: ${went.status}`}; its longest step took ${went.longest} ms, at tick ${went.at}`)
  await browser.close()
}

// ---------------------------------------------------------------- which nights

const named = args.filter((a) => !a.startsWith('--'))
if (!existsSync(join(DIST, 'index.html'))) throw new Error('no built page: pnpm vite build')
if (named[0] === 'again') { await again(named[1]!); process.exit(0) }
if (flag('one', '') !== '') {
  const row = await playOne(askedOf(flag('one', '')))
  console.log(`ROW ${JSON.stringify(row)}`)
  process.exit(row.faults.length === 0 ? 0 : 1)
}
mkdirSync(OUT, { recursive: true })
// The build as it stands now: one made while a night is played would take the files from under it. Without the proof pages and their pictures.
const own = join(OUT, `site-${process.pid}`)
mkdirSync(own)
for (const f of readdirSync(DIST)) if (!/^look/.test(f)) cpSync(join(DIST, f), join(own, f), { recursive: true, filter: (from) => !/\/assets\/.*\.(png|jpg)$/.test(from) })
const BYS: readonly By[] = ['cut', 'break'], by = flag('by', 'turns'), players = flag('players', 'sensible').split(','), days = flag('days', SHORT ? '14' : '18').split(',').map(Number)
/** Every island once, each on another of its days and by another builder, then once more on the next: whatever has been played when it is broken off has been everywhere. */
function rounds(seeds: readonly number[], of: readonly { readonly days: number; readonly player: string }[]): Asked[] {
  return of.flatMap((_, r) => seeds.map((seed, i) => ({ seed, ...of[(i + r) % of.length]!, by: by === 'turns' ? BYS[(r + Math.floor(i / of.length)) % 2]! : (by as By) })))
}
const nights: Asked[] = named.length > 0 ? named.map(askedOf)
  : SHORT ? (['zones', 'begins', 'ends'] as const).map((by): Asked => ({ seed: Number(flag('islands', '1232')), days: days[0]!, player: players[0]!, by }))
  : rounds(seedsOf(flag('islands', '1225')).filter((x) => x !== undefined), days.flatMap((d) => players.map((player) => ({ days: d, player }))))
const rows: Row[] = [], passed = [...args.filter((a) => a.startsWith('--') && !/^--(jobs|islands|days|players|by|dist)=/.test(a)), `--dist=${own}`], todo = [...nights], from = Date.now()
await Promise.all(Array.from({ length: Math.min(todo.length, Number(flag('jobs', String(Math.max(1, Math.floor(availableParallelism() / 2))))) ) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const name = nameOf(next), child = spawn(process.execPath, [import.meta.filename, `--one=${name}`, ...passed], { stdio: ['ignore', 'pipe', 'pipe'] })
    let all = '', err = ''
    child.stdout.on('data', (d: Buffer) => { all += d; if (nights.length === 1 || args.includes('--trace')) process.stdout.write(String(d).replace(/^ROW .*\n?/m, '')) })
    child.stderr.on('data', (d: Buffer) => { err += d })
    await new Promise((done) => child.on('close', done))
    const text = /^ROW (.*)$/m.exec(all)?.[1]
    if (text === undefined) { console.log(`FAULT ${name} the tool itself broke: ${err.slice(-600)}`); process.exitCode = 1; continue }
    const row = JSON.parse(text) as Row
    rows.push(row)
    console.log(`${lineOf(row)}${row.faults.length === 0 ? '' : `\n${faultLines(row)}`}`)
    writeFileSync(join(OUT, 'rows.jsonl'), rows.map((r) => `${JSON.stringify(r)}\n`).join(''))
    if (row.faults.length > 0) process.exitCode = 1
  }
}))
rmSync(own, { recursive: true })
console.log(`${rows.length} nights, ${rows.filter((r) => r.faults.length > 0).length} with a fault, ${rows.filter((r) => r.ended === 'town').length} out by the town, ${rows.filter((r) => !DONE.has(r.ended)).length} not to their end, ${Math.round((Date.now() - from) / 1000)} s`)
