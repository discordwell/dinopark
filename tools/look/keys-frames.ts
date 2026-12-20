// Usage: node tools/look/keys-frames.ts <out dir> [--today] [--parks compact] [--size 1280x800]
// Look round thirty, step 1 ("no verb is ever shown on screen"): each thing a player does with a key, at the first moment it
// is possible, from the built game at the night's print size: the door's wheel in the opening (and half shut), just out of
// the tunnel (the map's key), a lit station's rack from its front at 4 m and at its locker at 2 m, the first job's lever from
// its front, side and back within reach and from 6 m (out of reach), held half way, the second job once the first is pulled
// (taught: no key), and under the map's night the airstrip's radio (round thirty-one: and from 6 m, and the shelter from 30 m). Under the map's night unless --today. The player is
// placed by hand (BreachState.player), as the rules would have them stand.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { rackAt, rackPoint } from '../../src/core/breach/power.ts'
import { stationLit } from '../../src/core/view/firstPersonView.ts'
import { keycapLine } from '../../src/core/view/keycaps.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const today = args.includes('--today')
const parks = (opt('--parks') ?? 'compact').split(',')
const [w, h] = (opt('--size') ?? '1280x800').split('x').map(Number) as [number, number]
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/keys-frames.ts <out dir> [--today]')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

type V = { x: number; z: number }
/** PlayerState.yaw from `from` looking at `to` (0 faces -z, positive turns left). */
const yawTo = (from: V, to: V): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function step(act: BreachAct, input = IDLE_INPUT): BreachAct {
  const next = advanceGame(act, { act: 'breach', input })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return next.state
}

/** The opening from the cut, played by the opening's bot until `until` holds. */
function opening(name: string, until: (a: BreachAct) => boolean): BreachAct {
  let state: GameState = cutAt(buildReferencePark(name as never)).act
  if (!today) state = withWay(state as BreachAct, 'map')
  for (let i = 0; state.act === 'breach' && !until(state); i++) {
    if (i > 6000) throw new Error(`${name}: never reached the moment`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: left the breach`)
  return state
}

/** The player stood at `at` looking at `look` (pitch a little down), nothing else changed. */
const standAt = (act: BreachAct, at: V, look: V, pitch = -0.12): BreachAct => ({
  ...act,
  breach: { ...act.breach, player: { ...act.breach.player, at: { x: at.x, z: at.z }, yaw: yawTo(at, look), pitch, inside: null, underground: null } },
})

/** [name, state, what the page holds, seconds stepped in the page]. */
const shots: [string, BreachAct, { use?: boolean }, number][] = []
for (const park of parks) {
  const door = opening(park, (a) => a.breach.opening?.beat === 'door')
  shots.push([`${park}-door`, door, {}, 0.2], [`${park}-door-held`, door, { use: true }, 0.8])
  let outside = opening(park, (a) => a.breach.opening === null)
  for (let i = 0; i < 2 * TICK_HZ; i++) outside = step(outside)
  outside = { ...outside, breach: { ...outside.breach, armed: true, rounds: 3, map: outside.breach.map && { ...outside.breach.map, raisedSeconds: 0 } } }
  shots.push([`${park}-out`, outside, {}, 0.2])
  // The same, the map raised once (MapState.heldOnce): the folded map's key is gone.
  shots.push([`${park}-out-held-once`, { ...outside, breach: { ...outside.breach, map: outside.breach.map && { ...outside.breach.map, heldOnce: true } } }, {}, 0.2])
  const { level } = outside
  const lit = level.stations.find((s) => s.cell !== level.strongpoint && stationLit(level, outside.breach, s.cell) && rackAt(level, outside.breach, s.cell) > 0)
  if (lit) {
    const c = cellCentreWorld(lit.cell, level.cellWorldMetres)
    const p = rackPoint(level, lit.cell)
    // The rack stands out from the station's left side (-x): at its locker from 2 m out, and from 4 m before the station's
    // middle on the same side as the locker (stranger A's n1-048 stood at the counter).
    shots.push([`${park}-rack-2`, standAt(outside, { x: p.x - 2, z: p.z + 0.5 }, { x: p.x, z: p.z }), {}, 0.2])
    shots.push([`${park}-rack-front4`, standAt(outside, { x: c.x - 1.5, z: c.z + 4 }, c), {}, 0.2])
    const taken = { ...outside, breach: { ...outside.breach, racksLeft: [{ station: lit.cell, rounds: 2 }] } }
    shots.push([`${park}-rack-2-taken`, standAt(taken, { x: p.x - 2, z: p.z + 0.5 }, { x: p.x, z: p.z }), {}, 0.2])
  }
  // The first job: the lead (job 1). Front, side and back within reach (2.4 m from the box's middle), and 6 m off its front.
  const first = level.relays.find((r) => r.kind === 'lead') ?? level.relays[0]!
  const f = first.facing ?? 0
  const around = (turn: number, d: number): V => ({ x: first.box.x + Math.sin(f + turn) * d, z: first.box.z + Math.cos(f + turn) * d })
  for (const [label, turn, d] of [['front', 0, 2.4], ['side', Math.PI / 2, 2.4], ['back', Math.PI, 2.4], ['front6', 0, 6]] as const) {
    shots.push([`${park}-job-${label}`, standAt(outside, around(turn, d), first.box, -0.2), {}, 0.2])
  }
  shots.push([`${park}-job-held`, standAt(outside, around(0, 2.4), first.box, -0.2), { use: true }, 1.5])
  const second = level.relays.find((r) => r.id !== first.id)
  if (second) {
    const on = outside.breach.relaysOn.map((v, i) => (i === first.id ? true : v))
    const pulled = { ...outside, breach: { ...outside.breach, relaysOn: on } }
    const g = second.facing ?? 0
    const at = { x: second.box.x + Math.sin(g) * 2.4, z: second.box.z + Math.cos(g) * 2.4 }
    shots.push([`${park}-job2-front`, standAt(pulled, at, second.box, -0.2), {}, 0.2], [`${park}-job2-held`, standAt(pulled, at, second.box, -0.2), { use: true }, 1.5])
  }
  const radio = outside.level.way?.airfield.radio
  if (radio) {
    const pad = outside.level.way!.airfield.at
    const dx = radio.x - pad.x
    const dz = radio.z - pad.z
    const n = Math.hypot(dx, dz) || 1
    const at = { x: radio.x + (dx / n) * 2, z: radio.z + (dz / n) * 2 }
    shots.push([`${park}-radio`, standAt(outside, at, radio, -0.3), {}, 0.2])
    shots.push([`${park}-radio-answered`, standAt({ ...outside, breach: { ...outside.breach, mapNight: { ...outside.breach.mapNight!, radioAt: 0 as never } } }, at, radio, -0.3), {}, 0.2])
    // Round thirty-one (Addendum 33 item 2): the radio answering, a second into his line (the lesson's plate writes it).
    shots.push([`${park}-radio-saying`, standAt({ ...outside, breach: { ...outside.breach, mapNight: { ...outside.breach.mapNight!, radioAt: (outside.breach.tick - TICK_HZ) as never } } }, at, radio, -0.3), {}, 0.2])
    // Look round thirty-one, step 5: the radio from 6 m, and the shelter (the strongpoint) from 30 m in front of its door.
    shots.push([`${park}-radio-6`, standAt(outside, { x: radio.x + (dx / n) * 6, z: radio.z + (dz / n) * 6 }, radio, -0.1), {}, 0.2])
    const sp = cellCentreWorld(level.strongpoint, level.cellWorldMetres)
    const away = (d: number): V => ({ x: sp.x + (radio.x - sp.x) / (Math.hypot(radio.x - sp.x, radio.z - sp.z) || 1) * d, z: sp.z + (radio.z - sp.z) / (Math.hypot(radio.x - sp.x, radio.z - sp.z) || 1) * d })
    shots.push([`${park}-shelter-30`, standAt(outside, away(30), sp, 0.05), {}, 0.2])
  }
}

const lines: string[] = []
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: w, height: h })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state, hold, seconds] of shots) {
    await writeFile(join(served, `keys-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/keys-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    if (hold.use) await page.evaluate(() => window.__dino!.act({ hold: { use: true } }))
    for (let i = 0; i < Math.round(seconds / 0.1); i++) await page.evaluate(() => window.__dino!.step(0.1))
    await writeFile(join(out, `${name}.png`), await page.screenshot())
    const line = `${name}: "${keycapLine(state)}" at the state's tick${hold.use ? `, E held ${seconds} s in the page` : ''}`
    lines.push(line)
    console.log(line)
  }
})
await writeFile(join(out, 'frames.txt'), lines.join('\n') + '\n')
