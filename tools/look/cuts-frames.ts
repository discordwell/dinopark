// The cuts of the night's first two minutes on the built page, played through by one hand: whatever stands in one picture is to stand in the next (446).
//   node tools/look/cuts-frames.ts OUT [--seed=47] [--days=20] [--size=800x450] [--only=door,shut]
//   node tools/look/cuts-frames.ts OUT --park=sprawling --sits=30 --only=window          a falling zoo's night, and he sits at the desk till the thirtieth second: the one at the shutters, in the coat it was painted
// He runs for the door and holds nothing there, so that his own hand is seen to try the wheel (445) till his own arm pulls it to; he sees what is out there (R446),
// is armed at the guard post, turns to where he saw it, walks up to it, and looks back in at the door's window. The rules are played in Node first; the page is then given the same input tick by tick.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { openingPoint, planPoint } from '../../src/core/breach/opening.ts'
import { wrapAngle } from '../../src/core/breach/player.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { stepNight } from '../../src/core/testing/oneNight.ts'
import { referencePark, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { doorTry } from '../../src/core/view/opening.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'cuts-frames')
const seed = Number(flags.get('seed') ?? 47), only = flags.get('only')?.split(',')
const park = flags.get('park') as ReferenceParkName | undefined, sits = Number(flags.get('sits') ?? 6)
const laid = (): BreachAct => {
  if (park !== undefined) { const of = referencePark(park); return withOneNight(nightOf(of.park, of.seed as Seed).act as BreachAct) }
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', Number(flags.get('days') ?? 20), { desk: 'good' })
  return layLeg(isle, startJourney(isle)) as BreachAct
}
const cut = JSON.parse(JSON.stringify(laid())) as BreachAct, { level } = cut
const { mark } = level.opening.out!

const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const turn = (act: BreachAct, to: Vec2, most = 0.12): number => Math.max(-most, Math.min(most, wrapAngle(yawTo(act.breach.player.at, to) - act.breach.player.yaw)))

/** What his hand does this tick, `since` he was given the night. */
function hand(act: BreachAct, since: number): FirstPersonInput {
  const b = act.breach, o = b.opening
  if (o !== null) {
    if (o.beat !== 'dome' && o.beat !== 'tunnel') return IDLE_INPUT
    const here = planPoint(level, b.player.at)
    return o.sinceCut < sits ? IDLE_INPUT : { ...IDLE_INPUT, yawDelta: turn(act, here.v > 23 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: 24 }) : level.opening.door, 9), moveZ: 1, sprint: true }
  }
  if (since < 0.4) return IDLE_INPUT
  if (since < 2.5) return { ...IDLE_INPUT, yawDelta: turn(act, mark) }
  if (since < 7) return distance(b.player.at, mark) > 4.4 ? { ...IDLE_INPUT, yawDelta: turn(act, mark), moveZ: 1 } : { ...IDLE_INPUT, yawDelta: turn(act, mark) }
  const before = openingPoint(level, { u: 0, v: -1.3 })
  if (since < 13 && distance(b.player.at, before) > 0.4) return { ...IDLE_INPUT, yawDelta: turn(act, before), moveZ: 1 }
  return { ...IDLE_INPUT, yawDelta: turn(act, openingPoint(level, { u: 0, v: 4 })) }
}

/** The pictures: each the first tick it holds at. */
const WANTED: readonly (readonly [string, (act: BreachAct, since: number) => boolean])[] = [
  ...[20, 24, 27, 29].map((s) => [`window-${s}`, (a: BreachAct) => (a.breach.opening?.shutters !== undefined && a.breach.opening.sinceCut >= s)] as const),
  ...[0.45, 0.95, 1.22, 1.5].map((s) => [`try-${s}`, (a: BreachAct) => { const o = a.breach.opening, t = o === null ? null : doorTry(o); return t !== null && t.nth >= 1 && o!.sinceCut - t.from >= s }] as const),
  ...[0.4, 0.9].map((s) => [`shut-${s}`, (a: BreachAct) => (a.breach.opening?.beat === 'door' && a.breach.opening.doorShut >= s)] as const),
  ...[0.05, 0.5, 1, 1.6, 3.2].map((s) => [`turn-${s}`, (a: BreachAct) => a.breach.opening?.beat === 'outside' && a.breach.opening.beatSeconds >= s] as const),
  ...[-1.4, 0.7, 1.7, 4, 6].map((s) => [`eats${s}`, (a: BreachAct) => { const n = a.breach.opening?.out; return n !== undefined && n.seconds - n.has >= s }] as const),
  ...[0.03, 1.2, 2.4, 4.5, 6.8, 13.5].map((s) => [`after-${s}`, (a: BreachAct, since: number) => a.breach.opening === null && since >= s] as const),
]

const inputs: FirstPersonInput[] = [], shots = new Map<number, string[]>()
let act = cut, free = 0
const left = WANTED.filter(([name]) => only === undefined || only.some((o) => name.startsWith(o)))
const last = left.at(-1)![0]
for (let i = 0; i < 90 * TICK_HZ && left.length > 0; i++) {
  const input = hand(act, free / TICK_HZ)
  inputs.push(input)
  act = stepNight(act, input).act
  if (act.breach.opening === null) free++
  for (const w of [...left]) if (w[1](act, free / TICK_HZ)) { shots.set(inputs.length, [...(shots.get(inputs.length) ?? []), w[0]]); left.splice(left.indexOf(w), 1) }
}
console.log(`island ${seed}: ${JSON.stringify(level.opening.pair)}, ${inputs.length} ticks, ${shots.size} pictures up to ${last}${left.length > 0 ? `; never came: ${left.map(([n]) => n).join(' ')}` : ''}`)

await mkdir(out, { recursive: true })
const [width, height] = (flags.get('size') ?? '800x450').split('x').map(Number) as [number, number]
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, `cuts-${seed}.json`), JSON.stringify(cut))
  await page.setViewportSize({ width, height })
  await page.goto(url(`index.html?headless=1&seed=1&state=look-states/cuts-${seed}.json`))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  // Ticks with the same keys and no turn of the look are one step of up to a tenth of a second; what eases from frame to frame has its frames before each picture.
  for (let i = 0; i < inputs.length;) {
    const { yawDelta, pitchDelta: _p, choose: _c, fire: _f, ...held } = inputs[i]!, key = JSON.stringify(held)
    const next = [...shots.keys()].find((k) => k > i)
    if (next === undefined) break
    let n = 1
    if (yawDelta === 0) while (n < (next - i > 20 ? 6 : 1) && i + n < next && inputs[i + n]!.yawDelta === 0 && JSON.stringify((({ yawDelta: _y, pitchDelta: _q, choose: _d, fire: _g, ...rest }) => rest)(inputs[i + n]!)) === key) n++
    await page.evaluate(([hold, yaw, seconds]) => { window.__dino!.act({ hold: { ...hold, ...(yaw === 0 ? {} : { yawDelta: yaw }) } }); window.__dino!.step(seconds) }, [held as object, yawDelta, n / TICK_HZ] as const)
    i += n
    for (const name of shots.get(i) ?? []) await page.screenshot({ path: join(out, `${seed}-${name}.jpg`), type: 'jpeg', quality: 84, timeout: 300_000 })
  }
})
