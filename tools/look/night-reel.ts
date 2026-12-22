// A whole one night (src/core/breach/oneNight.ts), from the door to the ending card, as the built page draws it: a scripted player plays it
// in the rules here, and the page is given his every input and photographed as he goes. To look a night over from end to end, and to know that it
// ends on the page as it does in the rules.
//
//   node tools/look/night-reel.ts <out dir> [--park compact] [--every 2] [--who firstTimer|sneak] [--cut] [--times] [--minutes 40]
//
// Writes <out>/<seconds>.jpg every so many seconds and at what happens (a hurt, a shot, a lever, a save: <seconds>-<what>.jpg), and prints where the page and the
// rules part, if they do, and how the night ended. --cut: from the control room, not the door.
// --times: no pictures; every tick's own milliseconds in the page (the rules, the view and what the screen makes of it, the drawing itself left out),
// the worst of them with what the page made in them (programs linked, buffers and textures filled) and when.
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { writeFile } from 'node:fs/promises'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { FRESH_SNEAK, nextSneakStep } from '../../src/core/scripted/sneakBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { advanceGame } from '../../src/core/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { referencePark, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { driveBuild, root } from '../drive.ts'
import { playNight } from '../night-measure.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : or)
const out = resolve(args[0] ?? '.audit/reel')
const every = Math.round(Number(opt('--every', '2')) * TICK_HZ)
await mkdir(out, { recursive: true })
const park = opt('--park', 'compact') as ReferenceParkName
const found = referencePark(park)
const act = nightOf(found.park, found.seed as Seed).act
const start: BreachAct = withOneNight(args.includes('--cut') ? act : atTheDoor(act), { built: found.park })

const SEEN: Partial<Record<GameEvent['kind'], string>> = { hurt: 'hurt', shot: 'shot', jobPulled: 'lever', guardSaves: 'save', radio: 'radio', rollCall: 'roll' }
const inputs: FirstPersonInput[] = []
const marks = new Map<number, string>()
const places: { readonly x: number; readonly z: number }[] = []
type Step = Parameters<NonNullable<Parameters<typeof playNight>[2]>>[0]
/** The night of the one who sneaks (sneakBot.ts), told as playNight tells the others'. */
function sneaks(from: BreachAct, told: (s: Pick<Step, 'tick' | 'input' | 'after' | 'events'>) => void): { final: GameState; ticks: number } {
  let state: GameState = from
  let mind = FRESH_SNEAK
  let tick = 0
  while (state.act === 'breach' && tick < Number(opt('--minutes', '40')) * 60 * TICK_HZ) {
    const step = nextSneakStep(state, NIGHT_PLAYERS.firstTimer, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error('the night refused an input')
    state = next.state
    told({ tick: tick++, input: step.input, after: state, events: next.events })
  }
  return { final: state, ticks: tick }
}
const who = opt('--who', 'firstTimer')
const { final, ticks } = (who === 'sneak' ? sneaks : (from: BreachAct, told: Parameters<typeof sneaks>[1]) => playNight(from, who as BreachProfile, told))(start, ({ tick, input, after, events }) => {
  inputs.push(input)
  if (after.act === 'breach') places.push({ ...after.breach.player.at })
  for (const e of events) if (SEEN[e.kind]) marks.set(tick, SEEN[e.kind]!)
})
console.log(`in the rules: ${(ticks / TICK_HZ / 60).toFixed(1)} minutes, ${final.act === 'ending' ? final.card.ending : 'not ended'}; ${marks.size} things to see`)

await driveBuild(7200, async (page, url) => {
  await page.setViewportSize({ width: 960, height: 540 })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: number[]) => void>
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      const draw = gl[name]!
      gl[name] = function (...args) {
        if (!(window as unknown as { __blind?: boolean }).__blind) draw.apply(this, args)
      }
    }
    // What the page makes as it goes.
    const made = ((window as unknown as { __made: Record<string, number> }).__made = { programs: 0, buffers: 0, textures: 0 })
    for (const [name, as] of [['linkProgram', 'programs'], ['createBuffer', 'buffers'], ['texImage2D', 'textures'], ['texStorage2D', 'textures']] as const) {
      const make = gl[name]!
      gl[name] = function (...args) {
        made[as]!++
        return make.apply(this, args)
      }
    }
  })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, `reel-${park}.json`), JSON.stringify(start satisfies GameState))
  await page.goto(url(`index.html?headless=1&seed=1&state=look-states/reel-${park}.json`))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await page.waitForFunction(() => (window as unknown as { __paperLook?: unknown }).__paperLook !== undefined, undefined, { timeout: 0 })
  if (args.includes('--times')) {
    interface Told { readonly tick: number; readonly ms: number; readonly programs: number; readonly buffers: number; readonly textures: number }
    const all: Told[] = []
    for (let from = 0; from < inputs.length; from += 600) {
      all.push(...await page.evaluate(({ given, first }) => {
        const w = window as unknown as { __blind?: boolean; __made: { programs: number; buffers: number; textures: number } }
        w.__blind = true
        return given.map((input, i) => {
          window.__dino!.act({ hold: { aim: false, open: false, ...input, map: input.map === true } } as never)
          const now = window.__dino!.state().game
          if (input.map !== true && now.act === 'breach' && (now.breach.map?.raisedSeconds ?? 0) > 0)
            for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyM' }))
          const was = { ...w.__made }
          const t = performance.now()
          window.__dino!.step(1 / 30)
          return { tick: first + i, ms: performance.now() - t, programs: w.__made.programs - was.programs, buffers: w.__made.buffers - was.buffers, textures: w.__made.textures - was.textures }
        })
      }, { given: inputs.slice(from, from + 600), first: from }))
    }
    const at = (t: Told): string => `${String(Math.floor(t.tick / TICK_HZ / 60)).padStart(2, '0')}:${((t.tick / TICK_HZ) % 60).toFixed(1).padStart(4, '0')}`
    const sorted = [...all].sort((a, b) => a.ms - b.ms)
    const share = (p: number): string => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]!.ms.toFixed(1)
    console.log(`${all.length} ticks: median ${share(0.5)} ms, 95 of 100 under ${share(0.95)}, 99 under ${share(0.99)}, 999 of 1000 under ${share(0.999)}`)
    // The first second is the page's own coming up.
    const late = all.filter((t) => t.tick >= TICK_HZ)
    const mid = (of: readonly Told[], share: number): string => (of.length === 0 ? '-' : [...of].sort((x, y) => x.ms - y.ms)[Math.min(of.length - 1, Math.floor(of.length * share))]!.ms.toFixed(1))
    const [making, idle] = [late.filter((t) => t.buffers > 0), late.filter((t) => t.buffers === 0)]
    console.log(`ticks that fill buffers: ${making.length}, median ${mid(making, 0.5)} ms, 95 of 100 under ${mid(making, 0.95)}; the others' median ${mid(idle, 0.5)}, 95 of 100 under ${mid(idle, 0.95)}`)
    console.log(`after its first second: ${late.reduce((n, t) => n + t.programs, 0)} programs linked, in ${late.filter((t) => t.programs > 0).length} ticks`)
    for (const t of late.filter((x) => x.programs > 0)) console.log(`  ${at(t)}  ${t.ms.toFixed(0)} ms  ${t.programs} programs, ${t.buffers} buffers, ${t.textures} textures`)
    console.log('the slowest:')
    for (const t of [...late].sort((a, b) => b.ms - a.ms).slice(0, 30)) console.log(`  ${at(t)}  ${t.ms.toFixed(0)} ms  ${t.programs} programs, ${t.buffers} buffers, ${t.textures} textures`)
    return
  }
  let parted: number | null = null
  let from = 0
  // Stops a tick after what is to be seen, so that it is.
  const stops = [...new Set([...Array.from({ length: Math.floor(ticks / every) }, (_, i) => (i + 1) * every), ...[...marks.keys()].map((t) => t + 2), ticks])].filter((t) => t <= ticks).sort((a, b) => a - b)
  for (const to of stops) {
    const at = await page.evaluate((given) => {
      const w = window as unknown as { __blind?: boolean }
      given.forEach((input, i) => {
        w.__blind = i < given.length - 1
        // What an input leaves out it is not holding; and a map that is up comes down on its key and nothing else (input.ts breachInput).
        window.__dino!.act({ hold: { aim: false, open: false, ...input, map: input.map === true } } as never)
        const now = window.__dino!.state().game
        if (input.map !== true && now.act === 'breach' && (now.breach.map?.raisedSeconds ?? 0) > 0)
          for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyM' }))
        window.__dino!.step(1 / 30)
      })
      const { game } = window.__dino!.state()
      return game.act === 'breach' ? { x: game.breach.player.at.x, z: game.breach.player.at.z, card: null } : { x: 0, z: 0, card: game.act }
    }, inputs.slice(from, to))
    const want = places[to - 1]
    if (parted === null && at.card === null && want && Math.hypot(want.x - at.x, want.z - at.z) > 0.01) {
      parted = to
      console.log(`the page parted from the rules by ${(to / TICK_HZ).toFixed(1)} s`)
    }
    from = to
    const what = marks.get(to - 2)
    await page.screenshot({ path: join(out, `${String(Math.round((to / TICK_HZ) * 10)).padStart(5, '0')}${what ? `-${what}` : ''}.jpg`), type: 'jpeg', quality: 82, timeout: 300_000 })
  }
  await page.evaluate(() => {
    for (let i = 0; i < 90; i++) window.__dino!.step(1 / 30)
  })
  await page.screenshot({ path: join(out, '99999-end.jpg'), type: 'jpeg', quality: 85, timeout: 300_000 })
  const ended = await page.evaluate(() => window.__dino!.state().game.act)
  console.log(`on the page: ${ended}${parted === null ? ', the same night to the tick' : ''}; ${stops.length} pictures`)
})
