// Usage: node tools/look/dinner.ts <out dir> --kept <file> [--only found,takes,...] [--size 480x270]
// R435, her dinner, in a player's own kept night (`SAVE{...}END`, a night in an area whose tyrannosaur is out), by plain inputs, through his own eyes on the built page:
//   found   as he comes on it down the tunnel; hand: beside it, his hand out to it; takes, rolls: his hands on its bar, and on the way; room: the ladder's room and the lift as he comes to it; lever; rises
//   eats    from under the lid of the hatch beside it, she at it; pen: in her pen from twelve metres, she at it; trap: the trap by itself, before
// DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { dinesAt } from '../../src/core/breach/animals/bigOneNight.ts'
import { dinnerHatch, dinnerNow, leverOf, liftAt, standsNow } from '../../src/core/breach/dinnerAt.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or = ''): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const out = args[0] ?? 'shots/dinner', [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]
const text = readFileSync(flag('--kept'), 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>, { stands } = JSON.parse(all['dinopark.game']!) as { stands: { isle: string; night: string } }
const { isle } = openIsle(stands.isle)!.run, act: BreachAct = openNight(stands.night, layLeg(isle, journeyIn(stands.night, isle)!))!, { level } = act, its = dinnerHatch(level)
if (its === null) throw new Error('nobody of his is out over a hall here')
const { h } = its, yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z)), wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const { up: _u, jeep: _j, feet: _f, ...you } = act.breach.player, { hurt: _h, ...whole } = act.breach
const calm: BreachAct = { ...act, breach: { ...whole, opening: null, phase: 'crossing', armed: true, useHeld: false, actors: whole.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), player: { ...you, inside: null, stance: 'walk', stoop: 0 } } }
const left = dinnerNow(calm.breach, h), s = standsNow(h, left), side = { x: -s.dir.z, z: s.dir.x }
const below = (along: number, off: number, pitch: number, to?: Vec2): BreachAct => { const at = add(add(s.at, scale(s.dir, along)), scale(side, off)); return { ...calm, breach: { ...calm.breach, player: { ...calm.breach.player, at, yaw: yawTo(at, to ?? s.at), pitch, underground: h.pen } } } }
const goes = (from: BreachAct, seconds: number, how: (a: BreachAct) => Partial<FirstPersonInput>, till: (a: BreachAct) => boolean = () => false): BreachAct => {
  let a = from
  for (let i = 0; i < seconds * TICK_HZ && !till(a); i++) { const r = advanceBreach(a, { ...IDLE_INPUT, ...how(a) }); if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over'); a = r.state }
  return a
}
const d = (a: BreachAct) => a.breach.rooms!.dinner, looks = (a: BreachAct, to: Vec2, pitch: number): BreachAct => ({ ...a, breach: { ...a.breach, player: { ...a.breach.player, yaw: yawTo(a.breach.player.at, to), pitch } } })

/** Each moment: the night as it begins, how long the page goes on with it, and with what held. */
const moments = new Map<string, readonly [BreachAct, seconds: number, hold?: Partial<FirstPersonInput>]>(), lift = liftAt(h).at, lever = leverOf(h)
moments.set('found', [below(-7, -0.75, -0.1), 0.3])
moments.set('hand', [below(-0.4, -1.15, -0.45), 0.7])
const took = goes(goes(below(-0.4, -1.15, -0.45), 0.1, () => ({ use: true })), 1.2, () => ({}))
moments.set('takes', [looks(took, s.at, -0.42), 0.5])
const onWay = goes(took, 8, () => ({ moveZ: 1 }))
moments.set('rolls', [{ ...onWay, breach: { ...onWay.breach, player: { ...onWay.breach.player, pitch: -0.2 } } }, 0.5, { moveZ: 1 }])
const near = goes(took, 90, () => ({ moveZ: 1 }), (a) => distance(standsNow(h, d(a)!).at, lift) < 3.4)
moments.set('room', [{ ...near, breach: { ...near.breach, player: { ...near.breach.player, pitch: -0.05 } } }, 0.3, { moveZ: 1 }])
const docks = goes(near, 20, () => ({ moveZ: 1 }), (a) => d(a)!.held === undefined), atLever = goes(docks, 6, (a) => { const p = a.breach.player; return { yawDelta: wrap(yawTo(p.at, lever) - p.yaw) * 0.3, moveZ: distance(p.at, lever) > 1.1 ? 0.6 : 0 } }, (a) => { const u = usableOf(level, a.breach); return u?.kind === 'dinner' && Math.abs(wrap(yawTo(a.breach.player.at, lever) - a.breach.player.yaw)) < 0.06 })
moments.set('lever', [{ ...atLever, breach: { ...atLever.breach, useHeld: false, player: { ...atLever.breach.player, pitch: -0.25 } } }, 0.7, { use: true }])
const sent = goes(atLever, 3, () => ({ use: true }), (a) => d(a)?.sent !== undefined)
moments.set('rises', [looks(sent, lift, 0.1), 3.1])
const eats = goes(sent, 80, () => ({}), (a) => (d(a)?.ate ?? 0) > 2)
console.log(`it stood ${left.metres.toFixed(0)} m down the tunnel; she is at it ${((eats.breach.tick - sent.breach.tick) / TICK_HZ).toFixed(0)} s after the lever, ${distance(eats.breach.headline.at, lift).toFixed(1)} m off`)
const zone = level.rooms!.indexOf(its.room), hatch = its.room.hatches.indexOf(h), over = (a: BreachAct, at: Vec2, to: Vec2, pitch: number): BreachAct => ({ ...a, breach: { ...a.breach, player: { ...a.breach.player, at, yaw: yawTo(at, to), pitch, underground: null, feet: groundAt(level, at) } } })
moments.set('eats', [{ ...eats, breach: { ...eats.breach, rooms: { ...eats.breach.rooms!, peek: { zone, hatch, since: (eats.breach.tick - 30) as Tick } }, player: { ...eats.breach.player, at: h.at, yaw: yawTo(h.at, eats.breach.headline.at), pitch: 0.12, underground: h.pen } } }, 4])
/** On a page that has just been opened she stands as she was modelled and turns to her place from there. */
const TURNS = 4
// From either side of her, square to the way she stands, to between her and it; and nearer, to it.
const her = dinesAt(level)!, aside = { x: -(her.stands.z - her.trap.z), z: her.stands.x - her.trap.x }, long = Math.hypot(aside.x, aside.z), middle = scale(add(her.trap, her.stands), 0.5), far = (k: number): Vec2 => add(middle, scale(aside, k / long))
for (const [name, k, to] of [['pen', 12, middle], ['pen2', -12, middle], ['near', 6.5, her.trap], ['near2', -6.5, her.trap]] as const) moments.set(name, [over(eats, far(k), to, name.startsWith('near') ? -0.12 : 0.03), TURNS])
const off = Math.hypot(her.trap.x - h.at.x, her.trap.z - h.at.z)
moments.set('trap', [over(calm, add(her.trap, scale({ x: her.trap.x - h.at.x, z: her.trap.z - h.at.z }, 2.6 / off)), her.trap, -0.5), 0.4])

mkdirSync(out, { recursive: true })
const only = flag('--only') === '' ? null : flag('--only').split(',')
await driveBuild(3720, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  for (const [name, [state, seconds, hold]] of moments) {
    if (only !== null && !only.includes(name)) continue
    writeFileSync(join(root, 'dist', 'look-states', 'dinner.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/dinner.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    await page.evaluate(([n, keys]) => { for (let i = 0; i < (n as number); i++) { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, ...(keys as object) } } as never); window.__dino!.step(1 / 30) } }, [Math.max(2, Math.round(seconds * 30)), hold ?? {}] as const)
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86, timeout: 300_000 })
    console.log(name)
  }
})
