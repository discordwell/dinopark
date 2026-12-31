/**
 * What he can know of an alarm, asked of the page: WHO, WHY, WHAT he can do, HOW SOON, and what CAME of it, at each moment (warned, out, on the control screen, home again, a month later) and at each place where he
 * looks (the line in the bar, the shield, the Threat window, the animal's card, the guards' house, the money window, the inbox), and whether what stands there is true. 2026-12-31: two people who had never seen the game
 * got their animals back, and neither could say what it had cost, why it had happened or how to do better.
 *   node tools/areas/alarm.ts make CACHE [--isles=1-24] [--at=6]        makes the islands once, 20 s each, and keeps them: 11 months of a scripted player; what is there already stays
 *   node tools/areas/alarm.ts all CACHE OUT [--isles=1-24] [--zoos=1-12] [--at=6]     plays an escape on each, on the dist/ that is built, and writes OUT/<game>-<seed>.json; every game a process, `at` at once
 *   node tools/areas/alarm.ts table OUT                                  the table, in Markdown; `table OUT texts` what was read, `table OUT seconds` the seconds promised against the seconds it took
 *   node tools/areas/alarm.ts one CACHE isle|zoo SEED [OUT]              one game
 *   ... --alone                                                        only the guards are sent, nobody is cleared: for `table OUT seconds`
 *   ... --shots=DIR                                                      `one` with pictures of each moment, drawn as a player has them (a minute more)
 * An escape of each cause by turns: a storm, wire that gives way, hunger, the first one, a ride too near; where a park has no animal for the cause of its turn, the next cause it has one for.
 * Nothing is drawn (`noCard`): the words of the control screen are read as they are written on its canvas.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { leadsOut } from '../../src/core/control/cases.ts'
import { fieldOf } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { startIsle, type IsleRun } from '../../src/core/areas/run.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { areaSpec, kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { MONTH_TICKS, UNREST } from '../../src/core/data/breaks.ts'
import { STORM } from '../../src/core/data/storm.ts'
import { buildingsOf, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../src/core/frontback/park.ts'
import { encodeIsle, openIsle } from '../../src/core/keep/isleKeep.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { moment, stirsOf, type Stirs } from '../../src/core/running/unrest.ts'
import type { EscapeResult } from '../../src/core/control/result.ts'
import type { Escape } from '../../src/core/control/state.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { ControlHooks } from '../../src/game/control/controlScreen.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { driveBuild } from '../drive.ts'
import { installStepClock } from '../proof/stepClock.ts'

type Hooked = Window & { __areas?: AreasHooks; __run?: RunHooks; __control?: ControlHooks; __inked?: string[]; __ending?: EscapeResult }
type Game = 'isle' | 'zoo'
const CAUSES = ['storm', 'wire', 'hungry', 'first', 'ride'] as const
type Cause = (typeof CAUSES)[number]
const MOMENTS = ['warned', 'out', 'screen', 'home', 'month'] as const
type Moment = (typeof MOMENTS)[number]
const PLACES = ['line', 'shield', 'window', 'card', 'house', 'money', 'inbox', 'screen'] as const
type Place = (typeof PLACES)[number]
interface Read { readonly moment: Moment; readonly place: Place; readonly text: string }
/** One game: what was read, and what is true of it. */
interface Played {
  readonly game: Game; readonly seed: number; readonly cause: Cause; readonly names: readonly string[]; readonly reads: readonly Read[]
  /** Seconds from the warning's first line to "out", from "out" to the control screen's first picture with and without a press, and those the closing card stands by itself (at most 12 are waited). */
  readonly warnedFor: number; readonly toScreen: number; readonly pressed: number; readonly billStands: number
  /** Seconds until guards can fire, as each place promised them before it was out, as the screen did, and as it took from the order. */
  readonly promised: Readonly<Partial<Record<Place, number>>>; readonly screenSaid: number; readonly took: number
  readonly killed: number; readonly menHurt: number; readonly billM: number; readonly trucks: number
  readonly errors: readonly string[]
}

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const range = (t: string): number[] => { if (t === 'none') return []; const [a, b] = t.split('-').map(Number) as [number, number?]; return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i) }

// ---------------------------------------------------------------- the park, and the escape that is on its way

/** So many ticks before it goes: the warning is still to come. */
const AHEAD = 230
const M = 24
interface Set_ { readonly cause: Cause; readonly pen: FbPen; readonly stirs: Stirs }
/** The animal for a cause, that of its turn first. */
function setFor(seed: number, park: FbPark, field: FbPark): Set_ | null {
  const all = stirsOf(park).filter((s) => leadsOut(field, s.pen)), pen = (s: Stirs): FbPen => park.pens.find((p) => p.id === s.pen)!, quiet = (s: Stirs): boolean => s.wireDoes
  const of: Readonly<Record<Cause, (s: Stirs) => boolean>> = { storm: () => true, wire: (s) => s.why === 'wire' && s.rise > 0, hungry: (s) => s.why === 'hungry', first: (s) => s.why === 'wire' && quiet(s), ride: (s) => s.why === 'stirred' || s.why === 'cabins' }
  for (let i = 0; i < CAUSES.length; i++) {
    const cause = CAUSES[(seed + i) % CAUSES.length]!, fits = all.filter(of[cause])
    if (fits.length) { const stirs = fits[seed % fits.length]!; return { cause, pen: pen(stirs), stirs } }
  }
  return null
}
/** Its unrest, so that it goes in `AHEAD` ticks; by the moment that is its own (unrest.ts `ticksTo`). */
const unrestFor = ({ stirs, cause }: Set_, seed: number, nth: number): number => { const rise = cause === 'first' ? Math.max(stirs.rise, stirs.top / UNREST.owed) : stirs.rise; return stirs.top - rise * (AHEAD / MONTH_TICKS - moment(seed, nth)) }
const LONG_AGO = 3 * MONTH_TICKS

function isleSet(isle: Isle, tick: number): { readonly isle: Isle; readonly area: HeartId; readonly set: Set_ } | null {
  // The zone of the escape goes round as well: an area with a station of its own, the landing, one that is helped by the road.
  const all = isle.areas.filter((a) => a.site.pens.length && kindOf(a.id) !== 'aviary'), from = isle.seed % all.length
  const found = [...all.slice(from), ...all.slice(0, from)].flatMap((a) => { const set = setFor(isle.seed, a.site, fieldOf(a)); return set ? [{ a, set }] : [] })
  const at = found.find((f) => f.set.cause === CAUSES[isle.seed % CAUSES.length]) ?? found[0]
  if (!at) return null
  const { a, set } = at, { cause, pen } = set, nth = cause === 'first' ? 0 : 1
  const areas = cause !== 'storm' ? isle.areas : isle.areas.map((x) => (x.id !== a.id ? x : { ...x, site: { ...x.site, pens: x.site.pens.map((p) => ({ ...p, fence: 'electric' as const })) } }))
  return { area: a.id, set, isle: {
    ...isle, areas, big: null, outs: nth, lastOver: tick - LONG_AGO, cashM: 200, first: cause === 'first' ? { area: a.id, pen: pen.id } : undefined,
    unrest: cause === 'storm' ? [] : [{ area: a.id, pen: pen.id, at: unrestFor(set, isle.seed, nth), since: tick - Math.round(0.6 * MONTH_TICKS) }],
    storms: cause === 'storm' ? { n: 0, since: 0, now: { area: a.id, pen: pen.id, on: tick + AHEAD - Math.round(STORM.lasts * STORM.goes * MONTH_TICKS), told: tick - Math.round(0.4 * MONTH_TICKS) } } : { n: 0, since: tick },
  } }
}

function make(cache: string, seed: number): void {
  const { run } = playIsle(seed, landingZoo(seed), 'squares', 11, { keepers: 'back' })
  writeFileSync(join(cache, `${seed}.json`), encodeIsle({ run }, 1))
}

/** Where its pictures go, with `--shots`. */
const shots = flag('shots', '')
if (shots) mkdirSync(shots, { recursive: true })
// ---------------------------------------------------------------- one game on the page

/** Milliseconds a frame: a tick of the control screen, and as much as the page takes for one at the most. */
const FRAME = 100
/**
 * A graphics card that does nothing: only words are read here. With one worked out by the processor, though nothing was drawn, six games at once took 95 s each and one alone 47 (2026-12-31).
 */
function noCard(): void {
  const real = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, o?: unknown) => unknown, made = new WeakMap<HTMLCanvasElement, unknown>(), names = WebGL2RenderingContext as unknown as Record<string, number>
  const answers: Record<string, (...a: number[]) => unknown> = {
    getParameter: (n) => (n === names.VERSION ? 'WebGL 2.0' : n === names.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : n === names.VENDOR || n === names.RENDERER ? 'none' : n === names.SCISSOR_BOX || n === names.VIEWPORT ? new Int32Array([0, 0, 1280, 800]) : n === names.MAX_VIEWPORT_DIMS ? new Int32Array([8192, 8192]) : n === names.MAX_SAMPLES ? 4 : 8192),
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getExtension: () => null, getSupportedExtensions: () => [], getContextAttributes: () => ({ alpha: false, antialias: false, depth: true, stencil: false }),
    getShaderParameter: () => true, getProgramParameter: (_p, n) => (n === names.LINK_STATUS || n === names.VALIDATE_STATUS ? true : 0), getShaderInfoLog: () => '', getProgramInfoLog: () => '', getError: () => 0, checkFramebufferStatus: () => names.FRAMEBUFFER_COMPLETE, isContextLost: () => false,
    getAttribLocation: () => -1, getUniformLocation: () => null, getUniformBlockIndex: () => 0, fenceSync: () => ({}), clientWaitSync: () => names.ALREADY_SIGNALED, getSyncParameter: () => names.SIGNALED,
  }
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, o?: unknown) {
    if (!/^(webgl|experimental)/.test(kind)) return real.call(this, kind, o)
    if (!made.has(this)) made.set(this, new Proxy({} as Record<string, unknown>, { get: (kept, key) => {
      if (typeof key !== 'string') return undefined
      if (key === 'canvas') return this
      if (key === 'drawingBufferWidth') return this.width
      if (key === 'drawingBufferHeight') return this.height
      if (key in kept) return kept[key]
      if (names[key] !== undefined && /^[A-Z0-9_]+$/.test(key)) return names[key]
      return (kept[key] = answers[key] ?? (key.startsWith('create') ? () => ({}) : () => undefined))
    }, set: (kept, key, v) => { if (typeof key === 'string') kept[key] = v; return true } }))
    return made.get(this)
  } as typeof HTMLCanvasElement.prototype.getContext
}
/** Every word that is drawn on a canvas of the page, since it was last asked. */
function inks(): void {
  const w = window as Hooked, fill = CanvasRenderingContext2D.prototype.fillText
  w.__inked = []
  CanvasRenderingContext2D.prototype.fillText = function (text: string, ...at: [number, number, number?]) { if (this.canvas.classList.contains('ctl-map')) w.__inked!.push(text); return fill.call(this, text, ...at) }
}

async function one(cache: string, game: Game, seed: number, out: string | undefined): Promise<void> {
  const reads: Read[] = [], errors: string[] = []
  let kept = '', cause: Cause = 'wire', pen = -1, area: HeartId | null = null, days = 0, names: string[] = [], unrest = 0, at = { x: 0, z: 0 }, house: { x: number; z: number } | null = null
  if (game === 'isle') {
    const opened = openIsle(readFileSync(join(cache, `${seed}.json`), 'utf8'))!, { run } = opened, set = isleSet(run.isle, run.tick)
    if (!set) throw new Error(`isle ${seed}: nobody can get out`)
    ;({ cause } = set.set); pen = set.set.pen.id; area = set.area; names = [set.set.pen.name]
    const r: IsleRun = { ...startIsle(set.isle), tick: run.tick }
    kept = encodeIsle({ run: r }, 1)
    const s = areaSpec(area), p = set.set.pen, k = sideOf(p) / 2, a = set.isle.areas.find((x) => x.id === area)!, b = buildingsOf(a.site, 'station')[0] ?? buildingsOf(a.site, 'control')[0]
    at = { x: s.x + (xOf(p.corner) + k) * M, z: s.z + (yOf(p.corner) + k) * M }
    house = b ? { x: s.x + (xOf(b.corner) + 1) * M, z: s.z + (yOf(b.corner) + 1) * M } : null
  } else {
    days = 5 + (seed % 5)
    const { run } = playRunning(seed, 'careful', { days, leaves: true, coasters: 'good' }), set = setFor(seed, run.park, run.park)
    if (!set) throw new Error(`zoo ${seed}: nobody can get out`)
    ;({ cause } = set); pen = set.pen.id; names = [set.pen.name]; unrest = unrestFor(set, run.seed, cause === 'first' ? 0 : 1)
    const k = sideOf(set.pen) / 2, b = buildingsOf(run.park, 'station')[0] ?? buildingsOf(run.park, 'lab')[0]
    at = { x: (xOf(set.pen.corner) + k) * M, z: (yOf(set.pen.corner) + k) * M }
    house = b ? { x: (xOf(b.corner) + 1) * M, z: (yOf(b.corner) + 1) * M } : null
  }
  let played: Played | null = null, pictures = 0
  const t0 = Date.now(), lap = (what: string): void => { if (process.env.LAPS) console.log(`${game} ${seed} ${what} ${((Date.now() - t0) / 1000).toFixed(1)} s`) }
  await driveBuild(shots ? 600 : 400, async (from, url) => {
    const page = await from.context().browser()!.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: shots ? 1 : 0.2 })
    page.setDefaultTimeout(60_000)
    await page.addInitScript(installStepClock, FRAME)
    if (!shots) await page.addInitScript(noCard)
    await page.addInitScript(inks)
    page.on('pageerror', (e) => errors.push(e.message))
    if (kept) await page.addInitScript((text) => { if (!localStorage.getItem('dinopark.areas')) localStorage.setItem('dinopark.areas', text) }, kept)
    await page.goto(url(game === 'isle' ? 'index.html?areas=1' : `index.html?day=1&played=careful&seed=${seed}&days=${days}&coasters=good`))
    const frames = (n: number): Promise<void> => page.evaluate(([k, unseen]) => window.__handClock!.run(k, unseen), [n, shots ? n : n - 1] as const)
    for (let i = 0; i < 400 && !(await page.evaluate(() => ((window as Hooked).__areas ?? (window as Hooked).__run) !== undefined)); i++) {
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Continue')?.click())
      await frames(2)
      await page.waitForTimeout(20)
    }
    lap('opened')
    played = await alarmOn(page, frames)
    lap('played')
  })
  if (!played) throw new Error(`${game} ${seed}: ${errors.join('; ') || 'not played'}`)
  if (out) writeFileSync(join(out, `${game}-${seed}.json`), JSON.stringify(played, null, 1))
  else console.log(JSON.stringify(played, null, 1))

  async function alarmOn(page: Page, frames: (n: number) => Promise<void>): Promise<Played> {
    const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => [...[...e.querySelectorAll('input')].map((i) => i.value), (e.innerText ?? '').trim(), ...[...e.querySelectorAll<HTMLElement>('[data-tip]')].filter((t) => t.getBoundingClientRect().width > 0).map((t) => `(${t.dataset.tip})`)].join(' ').replace(/\s+/g, ' ')).join(' || ').slice(0, 1200), q)
    const tipOf = (q: string): Promise<string> => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.dataset.tip ?? '', q)
    const click = (q: string): Promise<boolean> => page.evaluate((s) => { const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return false; for (const k of ['pointerdown', 'pointerup'] as const) e.dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true, button: 0 })); e.click(); return true }, q)
    const read = (moment: Moment, place: Place, text: string): void => { reads.push({ moment, place, text }) }
    /** What stands there now, for the sheet. */
    const shot = async (name: string): Promise<void> => { if (shots) { await page.evaluate(() => window.__handClock!.run(1, 0)); await page.screenshot({ path: join(shots, `${game}-${seed}-${String(++pictures).padStart(2, '0')}-${name}.png`) }) } }
    const isOut = (): Promise<boolean> => page.evaluate(() => { const w = window as Hooked; return (w.__areas?.run().escape ?? w.__run?.run().escape ?? null) !== null })
    const isUp = (): Promise<boolean> => page.evaluate(() => (window as Hooked).__control !== undefined)
    const until = async (is: () => Promise<boolean>, most: number, by = 3): Promise<number> => { let n = 0; for (; n < most && !(await is()); n += by) await frames(by); return (n * FRAME) / 1000 }
    /** A place of the ground clicked, as he does it, with the view over it. */
    const onGround = async (p: { x: number; z: number }): Promise<void> => {
      const to = await page.evaluate(({ x, z, zoo }) => {
        const w = window as Hooked
        if (!zoo) { w.__areas!.look({ x, z, half: 130 }); return null }
        w.__run!.look(0, 0, 0)
        return null
      }, { ...p, zoo: game === 'zoo' })
      void to
      await frames(4)
      const on = await page.evaluate(({ x, z, zoo }) => { const w = window as Hooked; return zoo ? w.__run!.screenAt(Math.floor(z / 24) * 30 + Math.floor(x / 24)) : w.__areas!.pageOf(x, z) }, { ...p, zoo: game === 'zoo' })
      if (!on) return
      await page.mouse.move(on.x - 3, on.y); await page.mouse.move(on.x, on.y); await frames(2); await page.mouse.down(); await frames(1); await page.mouse.up(); await frames(4)
    }
    const shuts = async (): Promise<void> => { for (let i = 0; i < 4 && (await words('.b-win,[data-win],.run-animal,.run-threatens,.ar .card')) !== ''; i++) { await page.keyboard.press('Escape'); await frames(2) } }
    /** All the places of the day's page. */
    const readsAll = async (moment: Moment): Promise<void> => {
      read(moment, 'line', await words('.b-news'))
      read(moment, 'shield', await tipOf('.b-shield'))
      await click('.b-shield'); await frames(14)
      read(moment, 'window', await words('.run-threatens'))
      await shot(`${moment}-window`)
      // Its card: by its name in the window, else by a click on its pen.
      const named = await page.evaluate((name) => { const b = [...document.querySelectorAll<HTMLElement>('.run-threatens [data-action="open"]')].find((x) => x.innerText.trim() === name); b?.click(); return b !== undefined }, names[0]!)
      await frames(14)
      if (!named || (await words('.run-animal')) === '') { await shuts(); await onGround(at); await frames(10) }
      read(moment, 'card', await words('.run-animal'))
      await shot(`${moment}-card`)
      await shuts()
      if (house) { await onGround(house); await frames(14); read(moment, 'house', await words('.ar .card,.run-animal,.run-place,[data-win]')); await shot(`${moment}-house`); await shuts() }
      await click('.b-purse'); await frames(3)
      read(moment, 'money', await words('.b-win'))
      await click('.b-key.post'); await frames(3)
      read(moment, 'inbox', await words('.b-win'))
      await shuts()
    }
    // The zoo's animal is set on its way here; the island was kept so.
    await page.evaluate(({ pen, unrest, cause, half }) => {
      const w = window as Hooked, run = w.__run?.run()
      if (!run) return
      Object.assign(run, { unrest: new Map([[pen, unrest]]), named: new Map([[pen, run.tick - half]]), met: cause === 'first' ? [] : ['hunter'], lastOver: run.tick - half * 6, first: cause === 'first' ? pen : undefined, storms: undefined, firstEscapeOn: cause === 'first' ? 0 : run.firstEscapeOn })
      if (cause === 'storm') Object.assign(run, { storms: { n: 0, since: 0, now: { pen, on: run.tick + 185, told: run.tick - half } } })
    }, { pen, unrest, cause, half: Math.round(0.6 * MONTH_TICKS) })
    const skips = (n: number): Promise<void> => page.evaluate((k) => { const w = window as Hooked; (w.__areas ?? w.__run)!.skip(k) }, n), tickNow = (): Promise<number> => page.evaluate(() => { const w = window as Hooked; return (w.__areas ?? w.__run)!.run().tick })
    await skips(AHEAD - 175)
    await until(async () => /out|break/i.test(await words('.b-news.alarm,.b-news.warns')) || (await isOut()), 400, 1)
    lap('warned')
    if (await isOut()) errors.push('it was out before it was warned of')
    // The clock stands while he reads, as a person has it.
    await click('[data-b="clock:0"]'); await frames(2)
    await shot('warned')
    await readsAll('warned')
    lap('read')
    const readAt = await tickNow()
    await click('[data-b="clock:1"]')
    await skips(100)
    await until(isOut, 400, 1)
    const warnedFor = ((await page.evaluate(() => { const w = window as Hooked; return (w.__areas?.run().escape ?? w.__run?.run().escape)?.tick ?? 0 })) - readAt) / 10
    await frames(1)
    read('out', 'line', await words('.b-news'))
    read('out', 'shield', await tipOf('.b-shield'))
    await shot('out')
    // Every second game presses the line, the others wait.
    const presses = seed % 2 === 0
    if (presses) { const b = await page.evaluate(() => { const r = document.querySelector('.b-news')?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }); if (b) { await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.up() } }
    lap('out')
    const wait = await until(isUp, 150, 1)
    // The screen: who goes, and how soon.
    await until(() => page.evaluate(() => (window as Hooked).__control!.beat() === 'fight'), 100, 1)
    await page.evaluate(() => { (window as Hooked).__inked = [] })
    await frames(2)
    const inked = (): Promise<string> => page.evaluate(() => { const w = window as Hooked, all = [...new Set(w.__inked)].join(' '); w.__inked = []; return all })
    let screen = `${await inked()} || ${await words('.ctl-bar')}`
    // Sent at once, whoever is soonest by his own screen; nothing else is done.
    const sent = await page.evaluate(() => {
      const c = (window as Hooked).__control!, e = c.escape(), p = c.pageOf(e.beasts[0]!.at)
      return { x: p.x, y: p.y - 20 }
    })
    await page.mouse.move(sent.x, sent.y); await page.mouse.down(); await page.mouse.up()
    await frames(2)
    const seconds = await page.evaluate(() => { const e = (window as Hooked).__control!.escape() as Escape; return { tick: e.tick, trucks: e.units.filter((u) => u.kind === 'team').length } })
    const card = await words('.ctl-card'), drawn = await inked(), saidIn = /reach \S+ in (\d+(?:\.\d+)?) s/.exec(card) ?? /Guards in (\d+(?:\.\d+)?)/.exec(drawn), screenSaid = saidIn ? Number(saidIn[1]) : Infinity
    screen += ` || ${card} || ${drawn}`
    // Cleared once: what it says of it. With --alone not at all: an order more makes another escape of it than the one the seconds were promised for.
    if (!process.argv.includes('--alone')) await click('.ctl-clear')
    await frames(8)
    screen += ` || cleared: ${await inked()} ${await words('.ctl-clear')}`
    await shot('cleared')
    if (shots) { await frames(35); await shot('won') }
    read('screen', 'screen', screen)
    // Until the closing card, in one go on the page; once nothing is loose he goes back.
    const took = await page.evaluate(async (from) => {
      let at = -1
      for (let i = 0; i < 2200; i += 5) {
        await window.__handClock!.run(5, 5)
        const c = (window as Hooked).__control
        if (!c || c.beat() === 'bill') break
        const e = c.escape(), leave = document.querySelector<HTMLElement>('.ctl-leave')
        if (at < 0 && e.units.some((u) => u.kind === 'team' && u.fired > 0)) at = (e.tick - from) / 10
        if (leave && !leave.hidden) leave.click()
      }
      return at
    }, seconds.tick)
    await frames(2)
    read('home', 'screen', await words('.ctl-bill'))
    await shot('closing')
    lap('fought')
    const billStands = await until(() => page.evaluate(() => (window as Hooked).__control?.beat() !== 'bill'), 120, 2)
    await page.mouse.click(640, 120); await frames(3)
    await until(async () => !(await isOut()) && !(await isUp()), 200)
    await frames(8)
    const result = await page.evaluate((zoo) => { const w = window as Hooked; void zoo; const t = w.__areas?.isle().talk ?? w.__run?.run().talk ?? null; return { hurt: t?.hurt ?? 0 } }, game === 'zoo')
    const line = await words('.b-news')
    const b = /[-−]\$([\d.]+)([KM])(?![^]*[-−]\$)/.exec(reads.find((x) => x.moment === 'home' && x.place === 'screen')?.text ?? ''), billM = b ? Number(b[1]) / (b[2] === 'K' ? 1000 : 1) : 0
    read('home', 'line', line)
    await shot('home')
    // What a press on the line leads to is the line's.
    await click('.b-news button[data-b="news"]'); await frames(20)
    await shot('again')
    const leads = await words('.ending:not([hidden]),.run-animal,.b-win,[data-win]:not([hidden])')
    reads[reads.length - 1] = { moment: 'home', place: 'line', text: `${line} ▸▸ ${leads}` }
    await page.keyboard.press('Escape'); await frames(3)
    lap('home')
    const rest = reads.length
    await readsAll('home')
    // The line was read as it came up, with what it leads to.
    reads.splice(rest, 1)
    await click('[data-b="clock:0"]')
    await skips(MONTH_TICKS)
    await frames(3)
    await readsAll('month')
    const said = (p: Place): number | undefined => { const text = reads.find((x) => x.moment === 'warned' && x.place === p)?.text ?? '', m = /[Gg]uards[^.|]{0,40}?(\d+) s\b/.exec(text) ?? /(\d+) s\b[^.|]{0,20}?guards/.exec(text); return m ? Number(m[1]) : undefined }
    const promised = Object.fromEntries((['line', 'window', 'card', 'house'] as const).flatMap((p) => { const n = said(p); return n === undefined ? [] : [[p, n]] }))
    return { game, seed, cause, names, reads, warnedFor, toScreen: presses ? NaN : wait, pressed: presses ? wait : NaN, billStands, promised, screenSaid, took: took < 0 ? Infinity : took, killed: result.hurt, menHurt: 0, billM, trucks: seconds.trucks, errors }
  }
}

// ---------------------------------------------------------------- the table

const QUESTIONS = ['WHO', 'WHY', 'WHAT', 'SOON', 'CAME'] as const
type Question = (typeof QUESTIONS)[number]
/** What each moment has to say: before it is over nothing can have come of it, and after it there is nothing left to be in time for. */
const ASKED: Readonly<Record<Moment, readonly Question[]>> = { warned: ['WHO', 'WHY', 'WHAT', 'SOON'], out: ['WHO', 'WHY', 'WHAT', 'SOON'], screen: ['WHO', 'WHY', 'WHAT', 'SOON'], home: ['WHO', 'WHY', 'CAME'], month: ['WHO', 'WHY', 'CAME'] }
const WHY_SAYS: Readonly<Record<Cause, RegExp>> = { storm: /storm/i, wire: /wire gave way|only a wire|wire holds .*months/i, hungry: /hungry|not fed/i, first: /first (escape )?always/i, ride: /coaster|gondola/i }
/** Whether a text answers a question; and, of the seconds, whether they are those it took. */
function answers(p: Played, { text }: Read, q: Question): boolean {
  // What every fence button says of itself, whoever it is, is no reason; nor that somebody is not hungry.
  const own = text.replace(/Holds fed animals, but not in a storm\.?|is not hungry|are not hungry|Get eggs|Only a strong fence helps/g, '')
  switch (q) {
    case 'WHO': return p.names.every((n) => own.toLowerCase().includes(n.toLowerCase()))
    case 'WHY': return WHY_SAYS[p.cause].test(own)
    case 'WHAT': return /click|fence .*\$|close it|closed|keeper yard|move the pen|security station|all done|send|clear/i.test(own)
    case 'SOON': return /\d+ s\b/.test(own)
    case 'CAME': return /nobody (was )?hurt|\d+ dead|\d+ guests? died|killed \d+|killed a guest/i.test(own)
  }
}
function table(out: string, how: string | undefined): void {
  const all = readdirSync(out).filter((f) => /^(isle|zoo)-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(out, f), 'utf8'), (_, v) => v) as Played).sort((a, b) => a.game.localeCompare(b.game) || a.seed - b.seed)
  if (how === 'texts') { for (const p of all) for (const r of p.reads) console.log(`${p.game} ${p.seed} ${p.cause} ${p.names.join('+')} [${r.moment}/${r.place}] ${r.text}`); return }
  if (how === 'seconds') {
    console.log('| Game | Cause | Trucks | Promised by day | The screen said | It took | Off by |\n| --- | --- | --- | --- | --- | --- | --- |')
    for (const p of all) { const n = p.promised.window ?? p.promised.card ?? p.promised.house ?? null; console.log(`| ${p.game} ${p.seed} | ${p.cause} | ${p.trucks} | ${n ?? 'nothing'} | ${p.screenSaid ?? '-'} | ${p.took ?? '-'} | ${n === null || p.took === null ? '-' : (p.took - n).toFixed(1)} |`) }
    return
  }
  console.log(`${all.length} games: ${CAUSES.map((c) => `${c} ${all.filter((p) => p.cause === c).length}`).join(', ')}\n`)
  console.log(`| Moment | Place | ${QUESTIONS.join(' | ')} |\n| --- | --- | ${QUESTIONS.map(() => '---').join(' | ')} |`)
  for (const m of MOMENTS) for (const place of PLACES) {
    const of = all.flatMap((p) => p.reads.filter((r) => r.moment === m && r.place === place).map((r) => ({ p, r })))
    if (!of.length) continue
    console.log(`| ${m} | ${place} | ${QUESTIONS.map((q) => (!ASKED[m].includes(q) ? '' : `${of.filter(({ p, r }) => answers(p, r, q)).length} of ${of.length}`)).join(' | ')} |`)
  }
  console.log('\nAnywhere at that moment:\n')
  console.log(`| Moment | ${QUESTIONS.join(' | ')} |\n| --- | ${QUESTIONS.map(() => '---').join(' | ')} |`)
  for (const m of MOMENTS) console.log(`| ${m} | ${QUESTIONS.map((q) => (!ASKED[m].includes(q) ? '' : `${all.filter((p) => p.reads.some((r) => r.moment === m && answers(p, r, q))).length} of ${all.length}`)).join(' | ')} |`)
  const med = (v: readonly (number | null)[]): string => { const s = v.filter((x): x is number => x !== null && Number.isFinite(x)).sort((a, b) => a - b); return s.length ? `${s[s.length >> 1]!.toFixed(1)} (${s[0]!.toFixed(1)} to ${s.at(-1)!.toFixed(1)}, ${s.length} games)` : 'never' }
  console.log(`\nSeconds, median (least to most): from "out" to the screen by itself ${med(all.map((p) => p.toScreen))}; after a press ${med(all.map((p) => p.pressed))}; the closing card stands ${med(all.map((p) => p.billStands))} (12.0: till he goes)`)
  const errors = all.flatMap((p) => p.errors.map((e) => `${p.game} ${p.seed}: ${e}`))
  if (errors.length) console.log(`\nErrors:\n${errors.join('\n')}`)
}

// ---------------------------------------------------------------- all of them

const [first = '', a = '', b = '', c = '', d] = args.filter((x) => !x.startsWith('--'))
const at = Number(flag('at', '6'))
async function each(jobs: readonly (readonly string[])[]): Promise<void> {
  const left = [...jobs]
  await Promise.all(Array.from({ length: Math.min(at, left.length) }, async () => {
    for (let j = left.shift(); j; j = left.shift()) await new Promise<void>((done) => {
      const p = spawn(process.execPath, [import.meta.filename, ...j!, ...args.filter((x) => x === '--alone')], { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, DRIVE_NO_BUILD: '1' } })
      p.on('close', (code) => { if (code) console.log(`${j!.join(' ')}: exit ${code}`); done() })
    })
  }))
}
if (first === 'make') {
  mkdirSync(a, { recursive: true })
  if (b) make(a, Number(b))
  else await each(range(flag('isles', '1-24')).filter((s) => !existsSync(join(a, `${s}.json`))).map((s) => ['make', a, String(s)]))
} else if (first === 'all') {
  mkdirSync(b, { recursive: true })
  await each([...range(flag('isles', '1-24')).map((s) => ['one', a, 'isle', String(s), b]), ...range(flag('zoos', '1-12')).map((s) => ['one', a, 'zoo', String(s), b])])
} else if (first === 'one') await one(a, b as Game, Number(c), d)
else if (first === 'table') table(a, b || undefined)
else console.log('make | all | one | table: see the head of this file')
