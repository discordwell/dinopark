// Usage: node tools/look/hub-frames.ts OUT [--halls=hatchery,landing,...] [--at=0,1.2,2.4,4.2,5.9,7.4,10,10.4] [--back=1.4] [--press=0.3] [--turn=0] [--left] [--seed=3] [--days=14] [--size=800x450] [--variant=N]
// The halls' terminals on the built page by his own eyes (R447, R448; core/breach/terminal.ts): he stands `back` metres from where one stands to it, presses E once after `press` seconds (never: --press=-1), and is photographed so many seconds in:
// his arm behind the casing, his head going round by itself, the wires in his fist, the dark tube. `--left`: with the thing of the hall not done (the high land's louvres open: it is wet behind there). `--variant` puts another corner beside it
// (core/data/hubs.ts hubVariant), one or some with commas. The area is laid as he comes to it second. DRIVE_NO_BUILD=1 skips the build; ISLES: a folder islands are kept in.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { standsAt } from '../../src/core/breach/terminal.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { besideOf } from '../../src/core/view/hubView.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'hub-frames'), num = (k: string, or: number): number => Number(flags.get(k) ?? or)
const halls = (flags.get('halls') ?? 'hatchery').split(',') as HeartId[], at = (flags.get('at') ?? '0,1.2,2.4,4.2,5.9,7.4,10,10.4').split(',').map(Number), seed = num('seed', 3), days = num('days', 14), press = num('press', 0.3)
const variants = flags.has('variant') ? flags.get('variant')!.split(',').map(Number) : [null], [width, height] = (flags.get('size') ?? '800x450').split('x').map(Number) as [number, number]
const kept = `${process.env.ISLES}/${seed}-${days}.v8`, isle = process.env.ISLES && existsSync(kept) ? (deserialize(readFileSync(kept)) as Isle) : playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
if (process.env.ISLES && !existsSync(kept)) { mkdirSync(process.env.ISLES, { recursive: true }); writeFileSync(kept, serialize(isle)) }

function laid(hall: HeartId): BreachAct {
  const owned = areaOf(isle, hall) === undefined ? { ...isle, areas: [...isle.areas, newArea(seed, hall, 0)] } : isle, j = startJourney(owned), others = (['landing', 'stables', 'hatchery', 'high', 'safari'] as const).filter((a) => a !== hall)
  // Four on the little gate, whichever they are; the first is done, if this is not it.
  const areas = [others[0]!, hall, ...others.slice(1, 3)] as HeartId[], first = hall === 'landing'
  return layLeg(owned, { ...j, areas: first ? [hall, ...others.slice(0, 3)] : areas, seen: first ? [hall] : areas.slice(0, 2), done: first ? [] : areas.slice(0, 1), leg: { kind: 'area', area: hall } })
}
/** The same night with another seed for what goes by it as he stands there: one that puts that corner beside its terminal. */
function beside(act: BreachAct, variant: number): BreachAct {
  const seen = act.journey!.seen
  for (let s = 0; s < 4000; s++) { const level = { ...act.level, seed: s }; if (besideOf(level, 0, seen) === variant) return { ...act, level } }
  throw new Error(`no seed has corner ${variant} here`)
}
function stood(act: BreachAct): object {
  const room = act.level.rooms![0]!, b = act.breach, tick = 120 * TICK_HZ, { facing } = room.lever, s = standsAt(room), back = num('back', 1.4)
  const own = flags.has('left') ? {} : { own: { share: 1, done: tick - 60 * TICK_HZ } }
  return { ...act, breach: { ...b, tick, opening: null, doorSince: null, armed: true, rounds: 6, phase: 'crossing', actors: b.actors.map((a) => ({ ...a, mode: 'dead' })), withYou: act.park.detail.slice(1, 5).map((m) => m.id),
    mapNight: { ...b.mapNight!, holstered: undefined }, rooms: { ...b.rooms!, first: ['low', 'hatch', 'room', 'eye', 'roll'], zones: b.rooms!.zones.map((z, i) => (i === 0 ? { ...z, ...own } : z)) },
    player: { ...b.player, at: { x: s.x + Math.sin(facing) * back, z: s.z + Math.cos(facing) * back }, underground: room.hatches[0]!.pen, inside: null, pitch: num('pitch', -0.06), yaw: facing + num('turn', 0) } } }
}

mkdirSync(out, { recursive: true })
await driveBuild(3830, async (page, url) => {
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  const step = (keys: object, seconds: number): Promise<void> => page.evaluate(([k, s]) => { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, yawDelta: 0, ...(k as object) } } as never); for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, [keys, seconds] as const)
  for (const hall of halls) {
    const act = laid(hall)
    for (const variant of variants) {
      writeFileSync(join(root, 'dist', 'look-states', `hub-${hall}.json`), JSON.stringify(stood(variant === null ? act : beside(act, variant))))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/hub-${hall}.json&n=${variant ?? ''}`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
      await step({}, 0.2)
      let t = 0
      for (const until of at) {
        while (t < until - 1e-6) { const down = press >= 0 && t >= press - 1e-6 && t < press + 0.1 - 1e-6, next = Math.min(until, press < 0 || t >= press + 0.1 - 1e-6 ? until : down ? press + 0.1 : press); await step(down ? { use: true } : {}, next - t); t = next }
        await page.screenshot({ path: join(out, `${hall}${variant === null ? '' : `-${variant}`}-${String(Math.round(until * 100)).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
      }
      console.log(`${hall} ${variant ?? ''}: done`)
    }
  }
})
