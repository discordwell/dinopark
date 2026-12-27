// Usage: node tools/look/dead-car.ts OUT [--seed=1] [--hunters=velociraptor] [--size=800x500] [--only=door,nose] [--film=FPS]
// R430 on the page: he sits in a car that does not go, a pair comes down the road, he draws the door to and sits still (src/core/journey/atTheGlass.ts), photographed from his seat at the moments of the scene; and what
// comes of it where he turns his head too quickly. --film: every so many frames a second of the whole of it, his head slowly going where something is, as OUT/f-0001.jpg and on.
// Pictures: OUT/NN-WHAT.jpg; on stdout what is heard, second by second.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { PackSpecies } from '../../src/contract/park.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { HEARD_WORDS } from '../../src/core/data/heardWords.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { sceneAt } from '../../src/core/journey/atTheGlass.ts'
import { inDeadCar } from '../../src/core/testing/deadCar.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return k < 0 ? [a.slice(2), ''] : [a.slice(2, k), a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'dead-car')
const seed = Number(flags.get('seed') ?? 1), [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number], only = flags.get('only')?.split(','), hunters = (flags.get('hunters') ?? 'velociraptor') as PackSpecies

const jeep = (a: BreachAct) => a.breach.jeeps![0]!
const u = (a: BreachAct): number => { const l = jeep(a).looks; return l?.gone === undefined ? -1 : sceneAt(l) }
let clock = 0, quiet = false
/** A tick; what is new to his ears is told in words. */
const step = (act: BreachAct, input: Partial<FirstPersonInput>): BreachAct => {
  const r = advanceBreach(act, { ...IDLE_INPUT, ...input })
  if (!r.ok || r.state.act !== 'breach') throw new Error('left the breach')
  clock++
  if (!quiet) for (const c of breachView(r.state, r.events).sounds) if (!/^(step|ui)/.test(c.sound)) console.log(`${(clock / TICK_HZ).toFixed(1).padStart(5)} s  ${HEARD_WORDS[c.sound] ?? c.sound}`)
  return r.state
}
const till = (act: BreachAct, input: Partial<FirstPersonInput>, ok: (a: BreachAct) => boolean, most = 60): BreachAct => { for (let i = 0; i < most * TICK_HZ && !ok(act); i++) act = step(act, input); return act }
const later = (act: BreachAct, seconds: number, input: Partial<FirstPersonInput> = {}): BreachAct => till(act, input, () => false, seconds)
/** His head so far to the left of where the car points, and up. */
const looking = (act: BreachAct, turn: number, pitch = 0): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw: jeep(act).yaw + turn, pitch } } })

const shots: [string, BreachAct][] = []
const add = (what: string, act: BreachAct): void => { if (only === undefined || only.includes(what)) shots.push([`${String(shots.length + 1).padStart(2, '0')}-${what}`, act]) }

const begun = inDeadCar({ seed, hunters, pair: { knows: 'coming', metres: 30 } })
if (flags.has('film')) {
  // Where he looks: to the door as he takes it, ahead, up at what is on the bonnet, to the window, and after the last of them; never quicker than his neck goes.
  const every = Math.round(TICK_HZ / Number(flags.get('film') || 10)), looks = (a: BreachAct): readonly [number, number] => { const s = u(a); return clock < 60 ? [0.75, -0.12] : s < 0 ? [0.05, 0] : s < 5 ? [0.02, 0.12] : s < 7.4 ? [0.95, -0.12] : s < 9.4 ? [0.05, 0.02] : s < 13 ? [1.25, -0.02] : s < 16 ? [1.5, -0.2] : [2.1, 0] }
  let act = begun
  for (let t = 0; t < 46 * TICK_HZ; t++) {
    const [turn, pitch] = looks(act), p = act.breach.player, most = 0.75 / TICK_HZ, go = (d: number): number => Math.max(-most, Math.min(most, d))
    act = step(act, { ...(t > 9 && t < 60 ? { use: true } : {}), yawDelta: go(jeep(act).yaw + turn - p.yaw), pitchDelta: go(pitch - p.pitch) })
    if (t % every === 0) shots.push([`f-${String(shots.length + 1).padStart(4, '0')}`, act])
  }
} else {
  let act = later(begun, 1.3)
  add('comes', looking(act, 0.62, -0.06)); add('straight', looking(act, 0, 0))
  act = later(act, 0.75, { use: true })
  add('door', looking(act, 0.75, -0.1))
  act = later(act, 1.2, { use: true })
  act = till(act, {}, (a) => jeep(a).looks !== undefined && a.breach.actors.some((x) => jeep(a).looks!.who.includes(x.id) && Math.hypot(x.at.x - jeep(a).at.x, x.at.z - jeep(a).at.z) < 6.5))
  add('walks-up', looking(act, 0.05, 0))
  const scene: readonly (readonly [string, number, number, number])[] = [['mounts', 3.4, 0, 0.14], ['nose', 5.9, 0.95, -0.14], ['bonnet', 8.4, 0.06, 0.02], ['eye', 11.2, 1.3, -0.02], ['claws', 14.9, 1.75, -0.35], ['both', 7, 0.55, -0.02]]
  for (const [what, at, turn, pitch] of [...scene].sort((a, b) => a[1] - b[1])) { act = till(act, {}, (a) => u(a) >= at); add(what, looking(act, turn, pitch)) }
  add('looks-back', looking(till(act, {}, (a) => jeep(a).looks?.turns !== undefined, 40), 2.35, 0.02))
  quiet = true
  // He stirs, once: they stop and look at him.
  let stirred = till(begun, { use: true }, (a) => (jeep(a).door?.shut ?? 0) >= 1)
  stirred = later(step(till(stirred, {}, (a) => u(a) >= 7.4), { yawDelta: 0.45 }), 0.6)
  add('stares', looking(stirred, 0.55, -0.02)); add('stares-left', looking(stirred, 1.05, -0.08))
  // And found: he turns his head too quickly as they are at it.
  let found = till(begun, { use: true }, (a) => (jeep(a).door?.shut ?? 0) >= 1)
  found = step(till(found, {}, (a) => u(a) >= 9), { yawDelta: 1.3 })
  found = later(found, 0.75); add('cracks', looking(found, 1.25, 0))
  found = later(found, 0.75); add('gone', looking(found, 1.2, 0))
  found = later(found, 1.1); add('head', looking(found, 1.1, 0))
}

const served = join(root, 'dist', 'look-states')
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await mkdir(served, { recursive: true })
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  for (const [name, act] of shots) {
    await writeFile(join(served, `dead-${name}.json`), JSON.stringify(act))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/dead-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // So long that his hand is out where it goes and their heads have come to rest.
    await page.evaluate((s) => { for (let i = 0; i < s; i++) window.__dino!.step(1 / 30) }, flags.has('film') ? 2 : 8)
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 84, timeout: 300_000 })
    console.log(name)
  }
})
