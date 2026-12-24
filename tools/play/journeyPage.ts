// A whole night across the island on the page itself (R339): its screen, its sounds' cues, its legs laid in the worker while he walks, played by the
// scripted player (src/core/scripted/driverBot.ts), whose code is put into the page and reads the page's own state. What the natively played nights
// (tools/play/journey.ts) cannot show: that every leg mounts and draws, how long that holds a frame, and that nothing on the page breaks.
//
//   pnpm vite build && pnpm vite preview --port 4173 &      (HAND_CHANNEL=chromium where only the full browser is installed)
//   node tools/play/journeyPage.ts http://127.0.0.1:4173/ OUT [--query='seed=1&days=22'] [--policy=sneak|driver] [--minutes=90] [--every=20]
//   --profile   what the page does in each leg's first frame, by function (build with --minify=false for names)
//   --every=N   a picture every N seconds of the night; one more at each gate, at the wheel and on the card
//   --gates     and one every eight ticks from where he is through a gate to the dark
//
// A line a leg, its minutes, hurts, how long the page stood still as it came on, and every error the page gave. Exit 1 when it does not come out.
import { mkdirSync } from 'node:fs'
import { chromium, type Page } from 'playwright'
import { build } from 'vite'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const [url, out] = process.argv.slice(2)
if (url === undefined || out === undefined) throw new Error('node tools/play/journeyPage.ts URL OUT')
const flags = new Map(process.argv.slice(4).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const query = flags.get('query') ?? 'seed=1&days=22', policy = flags.get('policy') ?? 'driver', most = Number(flags.get('minutes') ?? 90), every = Number(flags.get('every') ?? 20)
mkdirSync(out, { recursive: true })

/** The scripted player as one script, `window.Bot`. */
async function botScript(): Promise<string> {
  const made = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: new URL('../../src/core/scripted/driverBot.ts', import.meta.url).pathname, formats: ['iife'], name: 'Bot' } } })
  const [first] = (Array.isArray(made) ? made : [made]) as { output: { code?: string }[] }[]
  return first!.output.find((o) => o.code !== undefined)!.code!
}

interface Said { readonly act: string; readonly leg: string; readonly tick: number; readonly hurts: number; readonly again: number; readonly jeep: string; readonly waits: boolean; readonly stood: number; readonly slowest: number; readonly slowAt: number; readonly drew: number; readonly at: readonly [number, number]; readonly ran: number; readonly card: string | null }

/** Plays up to `ticks` ticks in the page, a picture drawn every tenth; stops where a leg ends, begins, or the night does. */
const played = (page: Page, ticks: number, drives: boolean): Promise<Said> => page.evaluate(([ticks, drives]) => {
  const dino = window.__dino!, w = window as unknown as { Bot: { FRESH_DRIVER: unknown; nextDriverStep(act: unknown, skill: number, mind: unknown, drives: boolean): { input: object; mind: unknown } }; __mind?: unknown; __leg?: string; __told?: { hurts: number; again: number } }
  const told = (w.__told ??= { hurts: 0, again: 0 })
  let stood = 0, slowest = 0, slowAt = 0, drew = 0, ran = 0
  const say = (waits: boolean): Said => {
    const game = dino.state().game
    if (game.act !== 'breach') return { act: game.act, leg: w.__leg ?? '', tick: 0, ...told, jeep: '', waits, stood, slowest, slowAt, drew, at: [0, 0], ran, card: game.act === 'ending' ? (game.card.out ?? game.card.ending) : null }
    const { breach: b, journey: j } = game, n = b.jeeps?.[0]
    return { act: 'breach', leg: w.__leg ?? '', tick: b.tick, hurts: told.hurts, again: told.again, jeep: n === undefined ? 'none' : n.dead !== undefined ? 'dead' : n.runs ? 'runs' : 'waits', waits: waits || j?.through !== undefined, stood, slowest, slowAt, drew, at: [Math.round(b.player.at.x), Math.round(b.player.at.z)], ran, card: null }
  }
  for (; ran < ticks; ran++) {
    const game = dino.state().game
    if (game.act !== 'breach') return say(false)
    const j = game.journey, leg = j === undefined ? 'one' : `${j.seen.length}:${j.leg.kind === 'area' ? j.leg.area : `road to ${j.leg.road.to.join('/')}`}`
    if (leg !== w.__leg) {
      w.__leg = leg
      w.__mind = w.Bot.FRESH_DRIVER
      // The leg's first frame: everything of it is made in it.
      const t = performance.now()
      dino.step(1 / 30)
      stood = performance.now() - t
      return say(false)
    }
    const { through } = j ?? {}
    // Between two legs he walks on, a tick at a time, and the page is given real time to be told of the next.
    if (through !== undefined && ran > 0) return say(true)
    const before = game.breach, step = w.Bot.nextDriverStep(game, 0.7, w.__mind, drives)
    w.__mind = step.mind
    // What is held stays held until it is let go: all of it is said each tick.
    dino.act({ hold: { map: false, aim: false, open: false, sprint: false, crouch: false, use: false, moveX: 0, moveZ: 0, ...step.input } } as never)
    const t = performance.now()
    dino.step(1 / 30, false)
    const took = performance.now() - t
    if (took > slowest) { slowest = took; slowAt = game.breach.tick }
    if (ran % 10 === 9) { dino.step(0); drew = Math.max(drew, performance.now() - t - took) }
    const now = dino.state().game
    if (now.act === 'breach') { if (now.breach.hits.length > before.hits.length) told.hurts += now.breach.hits.length - before.hits.length; if (now.breach.reloads > before.reloads) told.again++ }
  }
  return say(false)
}, [ticks, drives] as const)

const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
// The full browser holds the machine's own pointer: whoever sits at it keeps it.
await page.addInitScript(keepPointerInPage)
page.setDefaultTimeout(600_000)
const errors: string[] = []
page.on('pageerror', (e) => { errors.push(e.message); console.log(`PAGE ERROR ${e.message}`) })
page.on('console', (m) => { if (m.type() === 'error') console.log(`console ${m.text()}`) })
const bot = await botScript()
const cdp = flags.has('profile') ? await page.context().newCDPSession(page) : null
if (cdp) await cdp.send('Profiler.enable')
let profiling = false
/** The functions a stretch of time went to, their own time, the most first. */
async function spent(): Promise<string> {
  const { profile } = await cdp!.send('Profiler.stop')
  const self = new Map<string, number>(), names = new Map(profile.nodes.map((n) => [n.id, `${n.callFrame.functionName || '(anonymous)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`]))
  profile.samples?.forEach((id, i) => { const k = names.get(id) ?? '?'; self.set(k, (self.get(k) ?? 0) + (profile.timeDeltas?.[i] ?? 0) / 1000) })
  return [...self].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, ms]) => `      ${ms.toFixed(0)} ms ${k}`).join('\n')
}
await page.goto(`${url}?areas=1&${query}&cut=landing&journey=1&headless=1`)
await page.waitForFunction(() => window.__dino !== undefined, undefined, { timeout: 600_000 })
await page.addScriptTag({ content: bot })
let shots = 0
const shoot = async (name: string): Promise<void> => void (await page.screenshot({ path: `${out}/${String(shots++).padStart(3, '0')}-${name}.jpg`, type: 'jpeg', quality: 70 }))
let ticks = 0, legTicks = 0, leg = '', jeep = '', hurts = 0, waited = 0, last: Said | null = null, dark = 0
const from = Date.now()
for (;;) {
  const s = await played(page, every * 30, policy === 'driver')
  ticks += s.ran
  legTicks += s.ran
  if (s.act !== 'breach') { await page.evaluate(() => window.__dino!.step(1)); await shoot('card'); console.log(`${leg}: ${(legTicks / 1800).toFixed(1)} min, ${s.hurts - hurts} hurts`); last = s; break }
  if (s.leg !== leg) {
    if (leg !== '') console.log(`${leg}: ${(legTicks / 1800).toFixed(1)} min, ${s.hurts - hurts} hurts`)
    ;[leg, legTicks, hurts, jeep] = [s.leg, 0, s.hurts, '']
    console.log(`-- ${leg}: its first frame took ${s.stood.toFixed(0)} ms${waited > 0 ? `; he waited ${(waited / 1000).toFixed(1)} s for it` : ''}; ${((Date.now() - from) / 1000).toFixed(0)} s of ours`)
    ;[waited, dark] = [0, 0]
    if (profiling) { console.log(await spent()); profiling = false }
    // Come in, and look.
    await shoot(leg.replace(/[^a-z]+/g, '-').slice(0, 30))
    continue
  }
  if (s.waits && cdp && !profiling) { await cdp.send('Profiler.start'); profiling = true }
  if (s.waits && flags.has('gates') && dark % 8 === 0) { await page.evaluate(() => window.__dino!.step(0)); await shoot(`gate-${dark}`) }
  if (s.waits) { const t = Date.now(); await page.waitForTimeout(30); if (++dark > 180) waited += Date.now() - t; if (waited > 120_000) { console.log('the next leg never came'); break } continue }
  if (s.jeep !== jeep) { if (jeep !== '') { console.log(`   ${(legTicks / 30).toFixed(0)} s the jeep ${s.jeep}`); await shoot(`jeep-${s.jeep}`) } jeep = s.jeep }
  if (s.slowest > 700) console.log(`   ${(legTicks / 30).toFixed(0)} s a tick of ${s.slowest.toFixed(0)} ms at ${(s.slowAt / 30).toFixed(0)} s`)
  await page.evaluate(() => window.__dino!.step(0))
  await shoot(`${(legTicks / 30).toFixed(0)}s`)
  if (legTicks % (30 * 120) < every * 30) console.log(`   ${(legTicks / 30).toFixed(0)} s at ${s.at.join(',')}, slowest tick ${s.slowest.toFixed(0)} ms at ${(s.slowAt / 30).toFixed(0)} s, a picture ${s.drew.toFixed(0)} ms, ${s.hurts} hurts, ${s.again} begun again`)
  if (ticks > most * 1800) { console.log(`NOT OUT in ${most} min, on ${leg} at ${s.at.join(',')}`); break }
}
const outOf = last !== null && last.act === 'ending'
console.log(outOf ? `OUT by ${last!.card} after ${(ticks / 1800).toFixed(1)} min of the night, ${last!.hurts} hurts, ${last!.again} begun again; ${errors.length} errors on the page` : `it did not come out; ${errors.length} errors`)
await browser.close()
process.exit(outOf && errors.length === 0 ? 0 : 1)
