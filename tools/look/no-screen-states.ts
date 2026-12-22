// Usage: node tools/look/no-screen-states.ts <out dir> [--park compact] [--only lever,rack] [--size 1280x800]
// lane/no-screen (R237, R238): the night with no screen from the built game, at the places where a hand is all that says a thing can be
// used: before a lever (waiting, half way, home), a locker, the radio, rounds on the ground, a man's save, a hurt, a dry gun. Each is a state
// of the rules with the player stood there, the page stepped by hand; frames named <state>-<n>.png.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { leverStand } from '../../src/core/scripted/ownHandsBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { doorRelaysOf, rackPoint } from '../../src/core/breach/power.ts'
import * as exact from '../../src/core/geom/exactMath.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const out = resolve(args[0] ?? '.audit/no-screen')
const park = opt('--park') ?? 'compact'
const only = opt('--only')?.split(',')
const [w, h] = (opt('--size') ?? '1280x800').split('x').map(Number) as [number, number]
await mkdir(out, { recursive: true })

const yawTo = (a: Vec2, b: Vec2): number => exact.atan2(-(b.x - a.x), -(b.z - a.z))

/** The night at the guard post's end, then a few seconds on. */
function outside(): BreachAct {
  let state: GameState = nightAtTheDoor(park, undefined, { way: 'map', screen: 'none' }).act
  let mind: BotMind = FRESH_MIND
  while (state.act === 'breach' && state.breach.opening !== null) {
    const step = nextBreachStep(state, NIGHT_PLAYERS.skilled, 'escape', 'skilled', mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error('the opening refused an input')
    state = next.state
  }
  for (let i = 0; i < 2 * TICK_HZ; i++) {
    const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (next.ok) state = next.state
  }
  if (state.act !== 'breach') throw new Error('left the breach')
  return state
}

const base = outside()
const { level } = base
/** The player stood at `at` looking at `to`, `pitch` down, nothing awake near. */
const stood = (at: Vec2, to: Vec2, pitch: number, more: Partial<BreachAct['breach']> = {}): BreachAct => ({
  ...base,
  breach: { ...base.breach, player: { ...base.breach.player, at, yaw: yawTo(at, to), pitch }, actors: base.breach.actors.map((a) => (Math.hypot(a.at.x - at.x, a.at.z - at.z) < 40 ? { ...a, mode: 'dead' as const, at: { x: 1, z: 1 } } : a)), map: base.breach.map && { ...base.breach.map, raisedSeconds: 0 }, mapNight: { ...base.breach.mapNight!, lessonAt: base.breach.tick, readAt: base.breach.tick }, ...more },
})
const hands = base.breach.hands!
const relay = level.relays.find((r) => r.id === doorRelaysOf(level)[0])!
const rack = level.stations.filter((s) => s.rounds > 0)[0]!
const locker = rackPoint(level, rack.cell)
const bareLocker = rackPoint(level, level.stations.filter((s) => s.rounds === 0)[0]!.cell)
const radio = level.way!.airfield.radio
const loose = level.loose!
const box = loose.find((r) => r.what === 'box')!
const few = loose.find((r) => r.what === 'rounds')!
const by = (p: Vec2, dx: number, dz: number): Vec2 => ({ x: p.x + dx, z: p.z + dz })
/** Alone and hurt, six shots fired to call them, and then nothing done: a second before the bite that ends it. */
function beforeDeath(): BreachAct {
  let act: BreachAct = { ...base, breach: { ...base.breach, withYou: [], hurt: { at: base.breach.tick, by: 0 as never }, map: base.breach.map && { ...base.breach.map, raisedSeconds: 0 } } }
  const past: BreachAct[] = []
  for (let i = 0; i < 300 * TICK_HZ; i++) {
    past.push(act)
    const next = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, fire: i < 6 * TICK_HZ && i % TICK_HZ === 0 } })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    if (next.events.some((e) => e.kind === 'reloaded')) return past[Math.max(0, past.length - TICK_HZ)]!
    act = next.state
  }
  throw new Error('nothing came in five minutes')
}
type Shot = readonly [seconds: number, hold: Partial<FirstPersonInput> & { fire?: boolean }]
const states: Record<string, readonly [BreachAct, readonly Shot[]]> = {
  lever: [stood(leverStand(relay), relay.box, -0.14), [[0.7, {}], [0.5, { use: true }], [0.6, { use: true }], [0.5, { use: true }], [0.8, { use: true }], [0.8, { use: true }], [0.6, { use: true }], [0.5, {}]]],
  leverstep: [stood({ x: leverStand(relay).x + 0.95 * Math.sin(relay.facing ?? 0) + 0.3, z: leverStand(relay).z + 0.95 * Math.cos(relay.facing ?? 0) }, relay.box, -0.05), [[0.6, {}], [0.4, { use: true }], [1.2, { use: true }], [1.4, { use: true }], [0.6, {}]]],
  leverfar: [stood({ x: leverStand(relay).x + 3 * Math.sin(relay.facing ?? 0), z: leverStand(relay).z + 3 * Math.cos(relay.facing ?? 0) }, relay.box, -0.05), [[0.6, {}]]],
  rack: [stood(by(locker, 0.1, 1.45), by(locker, 0, 0.4), -0.35), [[0.7, {}], [0.3, { use: true }], [0.4, {}], [0.6, {}]]],
  bare: [stood(by(bareLocker, 0.1, 1.45), by(bareLocker, 0, 0.4), -0.35), [[0.7, {}], [0.3, { use: true }]]],
  barefar: [stood(by(bareLocker, 0.6, 3), bareLocker, -0.2), [[0.6, {}]]],
  rackon: [stood(by(locker, 0.1, 0.5), by(locker, 0, -1), -0.5), [[0.7, {}], [0.3, { use: true }], [0.4, {}]]],
  rackfar: [stood(by(locker, 1, 6), locker, -0.05), [[0.6, {}]]],
  radio: [stood(by(radio, 0.2, 1.4), radio, -0.3), [[0.7, {}], [0.3, { use: true }]]],
  rounds: [stood(by(few.at, 0.3, 1.3), few.at, -0.75), [[0.7, {}], [0.3, { use: true }], [0.3, {}], [0.4, {}]]],
  roundsfar: [stood(by(few.at, 0.6, 5), few.at, -0.15), [[0.6, {}]]],
  box: [stood(by(box.at, 0.3, 1.3), box.at, -0.75), [[0.7, {}], [0.3, { use: true }], [0.3, {}], [0.4, {}]]],
  load: [stood(by(few.at, 0.6, 5), few.at, -0.1, { rounds: 2, hands: { ...hands, loose: 5, chambers: ['live', 'live', 'spent', 'spent', 'spent', 'spent'] } }), [[0.4, { open: true }], [0.6, { open: true }], [0.7, { open: true }], [0.4, { open: true }], [0.5, { open: true }], [0.6, { open: true }], [1.2, { open: true }], [0.3, {}]]],
  death: [beforeDeath(), Array.from({ length: 12 }, () => [0.4, {}] as Shot)],
  hurt: [stood(by(few.at, 0.6, 5), few.at, -0.1, { hurt: { at: base.breach.tick, by: 0 as never } }), [[1.2, {}], [0.8, { aim: true }]]],
}

await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: w, height: h })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, [state, shots]] of Object.entries(states)) {
    if (only && !only.includes(name)) continue
    await writeFile(join(served, `ns-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/ns-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    let n = 0
    for (const [seconds, hold] of shots) {
      await page.evaluate((given) => window.__dino!.act({ hold: { use: false, aim: false, open: false, ...given } }), hold)
      for (let i = 0; i < Math.round(seconds / 0.1); i++) await page.evaluate(() => window.__dino!.step(0.1))
      await writeFile(join(out, `${name}-${++n}.png`), await page.screenshot())
    }
    console.log(name, n)
  }
})
