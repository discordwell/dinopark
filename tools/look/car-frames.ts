// Usage: node tools/look/car-frames.ts OUT [--cars=1,2,3] [--seed=2] [--size=800x500]
// What the second, the third and the fourth car of a night have for him (R418, src/core/journey/carScenes.ts), driven by the rules and photographed from his seat, by the seconds of each scene:
//   1  one alone at his window (he looks to it), and where it stands its lamps going down; 2  what feeds across the road, as he comes to it, at the horn, and from beside it on foot; 3  the wiper, and the empty road
// Pictures: OUT/CAR-NN-WHAT.jpg
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { CARS, JEEP } from '../../src/core/data/journey.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { aloneAt } from '../../src/core/journey/carScenes.ts'
import { onJeep } from '../../src/core/journey/jeep.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { AT, ZONES } from '../../src/core/testing/zonesThere.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k), a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'car-frames')
const seed = Number(flags.get('seed') ?? 2), [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]

function seated(drove: number): BreachAct {
  const act = roadNight({ seed, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: Math.min(3, drove), bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], cars: { drove } }, oneNight('compact'))
  const b = act.breach, n = b.jeeps![0]!, tick = 6000 as Tick, seat = onJeep(n, JEEP.seat)
  return { ...act, breach: { ...b, tick, opening: null, armed: true, phase: 'crossing', jeeps: [{ ...n, has: true as const }], player: { ...b.player, at: seat, feet: groundAt(act.level, seat), yaw: n.yaw, pitch: 0, underground: null, inside: null, jeep: { id: 0, since: (tick - 60) as Tick, door: onJeep(n, JEEP.door) } } } }
}
const step = (act: BreachAct, input: Partial<FirstPersonInput>): BreachAct => { const r = advanceBreach(act, { ...IDLE_INPUT, ...input }); if (!r.ok || r.state.act !== 'breach') throw new Error('left the breach'); return r.state }
const till = (act: BreachAct, input: Partial<FirstPersonInput>, ok: (a: BreachAct) => boolean, most = 160): BreachAct => { for (let i = 0; i < most * TICK_HZ && !ok(act); i++) act = step(act, input); return act }
const later = (act: BreachAct, seconds: number, input: Partial<FirstPersonInput>): BreachAct => { for (let i = 0; i < seconds * TICK_HZ; i++) act = step(act, input); return act }
/** He turns his head so far from where the car points. */
const looking = (act: BreachAct, turn: number): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw: act.breach.jeeps![0]!.yaw + turn } } })
const jeep = (a: BreachAct) => a.breach.jeeps![0]!

const shots: [string, BreachAct][] = []
for (const car of (flags.get('cars') ?? '1,2,3').split(',').map(Number)) {
  const add = (what: string, act: BreachAct): void => void shots.push([`${car}-${String(shots.length).padStart(2, '0')}-${what}`, act])
  let act = seated(car)
  if (car === 1) {
    act = till(act, { moveZ: 1 }, (a) => jeep(a).alone !== undefined)
    let was = 0
    for (const t of [1.6, 3.2, 5, 6.9, 9.6]) {
      act = later(act, t - was, { moveZ: 1 }); was = t
      const at = aloneAt(jeep(act), act.breach.tick)
      add(`alone-${t}`, looking(act, at === null ? 0 : Math.atan2(-(at.aside + 0.44), at.ahead + CARS.alone.head + 0.2)))
    }
    act = till(act, { moveZ: 1 }, (a) => jeep(a).dead !== undefined)
    for (const [t, name] of [[1, 'stands'], [CARS.dims.after + 2.5, 'dims'], [CARS.dims.after + 6, 'dark']] as const) add(name, later(act, t, {}))
  }
  if (car === 2) {
    act = till(act, { moveZ: 1 }, (a) => jeep(a).road !== undefined && a.level.road!.blocks[jeep(a).road!.arm]!.along - jeep(a).road!.along < 28)
    add('comes', act)
    act = till(act, { moveZ: 1 }, (a) => jeep(a).dead !== undefined)
    add('stands', later(act, 1, {}))
    add('horn', later(step(act, { fire: true }), 1.2, {}))
    const down = later(step(later(act, 1, {}), { use: true }), 1.6, {})
    add('on-foot', { ...down, breach: { ...down.breach, player: { ...down.breach.player, yaw: jeep(down).yaw } } })
    const by = onJeep(jeep(down), { ahead: 7.5, right: -7 })
    add('goes-by', { ...down, breach: { ...down.breach, player: { ...down.breach.player, at: by, feet: groundAt(down.level, by), yaw: jeep(down).yaw - 1.2 } } })
  }
  if (car === 3) {
    act = till(act, { moveZ: 1 }, (a) => jeep(a).caught !== undefined)
    let was = 0
    for (const t of [0.5, 1.4, 1.9, 2.6, 4.2]) { act = later(act, t - was, { moveZ: 1 }); was = t; add(`wiper-${t}`, looking(act, 0)) }
    add('road', looking(later(act, 14, { moveZ: 1 }), 0))
  }
}

const served = join(root, 'dist', 'look-states')
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await mkdir(served, { recursive: true })
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  for (const [name, act] of shots) {
    await writeFile(join(served, `car-${name}.json`), JSON.stringify(act))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/car-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => window.__dino!.step(1 / 30))
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 84, timeout: 300_000 })
    console.log(name)
  }
})
