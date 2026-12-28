// The loading of the revolver, drawn in Node with no browser: the night's own rules stepped tick by tick with R held, the hands' own layer (src/game/fp/ownHands.ts)
// posed twice a tick as a screen of 60 frames has it, and the frames asked for on one sheet. What the night's light and grain do to it is not here (tools/film has that).
//
//   node tools/look/loading.ts <out.png> [--from empty|two|one|full|rifle] [--loose 6] [--frames 16] [--columns 4] [--between 0,7.5] [--width 320] [--let 2.4] [--fire 2.4] [--zoom 1] [--pitch -0.3]
//
// `--let`: R let go of after so many seconds; `--fire`: a shot wanted then. Seconds from the press of R.
import { Group, PerspectiveCamera } from 'three'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Chamber } from '../../src/contract/ownHands.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { withNoScreen } from '../../src/core/breach/ownHands.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { referencePark } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { createOwnHandsLayer } from '../../src/game/fp/ownHands.ts'
import { picture, sheet } from './cut-view.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const FROM: Readonly<Record<string, readonly Chamber[]>> = {
  empty: ['spent', 'spent', 'spent', 'spent', 'spent', 'spent'],
  two: ['live', 'live', 'spent', 'spent', 'spent', 'spent'],
  one: ['live', 'spent', 'spent', 'spent', 'spent', 'spent'],
  full: ['live', 'live', 'live', 'live', 'live', 'live'],
}
const from = opt('from', 'empty'), chambers = FROM[from] ?? FROM.empty!
const [a, z] = opt('between', '0,8').split(',').map(Number) as [number, number]
const n = Number(opt('frames', '16')), width = Number(opt('width', '320')), height = Math.round((width * 9) / 16)

const step = (act: BreachAct, input: Partial<FirstPersonInput>) => {
  const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}
const found = referencePark('compact')
let act = withNoScreen(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map'))
while (act.breach.opening !== null) act = step(act, {}).act
for (let i = 0; i < 2 * TICK_HZ; i++) act = step(act, {}).act
const live = chambers.filter((c) => c === 'live').length
act = { ...act, breach: {
  ...act.breach, actors: act.breach.actors.map((x) => ({ ...x, mode: 'dead' as const })), rounds: from === 'rifle' ? 5 : live, player: { ...act.breach.player, pitch: Number(opt('pitch', '0')) },
  ...(from === 'rifle' ? { mapNight: { ...act.breach.mapNight!, gun: 'rifle' as const, holstered: { gun: 'pistol' as const, rounds: live } } } : {}),
  hands: { ...act.breach.hands!, chambers, loose: Number(opt('loose', '6')) },
} }

const camera = new PerspectiveCamera(52 / Number(opt('zoom', '1')), 16 / 9, 0.09, 40), eye = new Group()
camera.add(eye)
const world = new Group(), layer = createOwnHandsLayer(eye, () => {}, (fallen) => world.add(fallen))
const frame = (act: BreachAct, events: Parameters<typeof breachView>[1]): void => {
  const view = breachView(act, events)
  camera.position.set(view.camera.at.x, view.camera.at.y, view.camera.at.z)
  camera.rotation.set(view.camera.pitch, view.camera.yaw, 0, 'YXZ')
  camera.updateMatrixWorld(true)
  for (let k = 0; k < 2; k++) layer.draw(view.hands ?? null, camera, 0.5 / TICK_HZ)
}
for (let i = 0; i < TICK_HZ; i++) { const s = step(act, {}); act = s.act; frame(act, s.events) }

const wanted = Array.from({ length: n }, (_, i) => Math.round((a + ((z - a) * i) / Math.max(1, n - 1)) * TICK_HZ))
const pictures: Uint8Array[] = []
const letGo = Number(opt('let', 'Infinity')), fires = Number(opt('fire', 'Infinity'))
for (let t = 0; t <= Math.max(...wanted); t++) {
  const s = t / TICK_HZ
  const { act: now, events } = step(act, { ...(s < letGo ? { open: true } : {}), ...(Math.round(fires * TICK_HZ) === t ? { fire: true } : {}) })
  act = now
  frame(act, events)
  const did = events.filter((e) => e.kind === 'hands' || e.kind === 'shot' || e.kind === 'dryFire').map((e) => (e.kind === 'hands' ? e.did : e.kind))
  if (did.length > 0) console.log(`${s.toFixed(2)} s  ${did.join(' ')}  ${act.breach.hands!.chambers.map((c) => c[0]).join('')} in it, ${act.breach.hands!.loose} loose`)
  if (!wanted.includes(t)) continue
  // Moved to the origin: the picture is what the eye has.
  const back = new Group()
  back.matrixAutoUpdate = false
  back.add(layer.root)
  const about = new Group()
  about.matrixAutoUpdate = false
  about.matrix.copy(camera.matrixWorldInverse)
  about.add(world)
  pictures.push(picture([back, about], { eye: [0, 0, 0], at: [0, 0, -1], fov: camera.fov, width, height, light: 'night', lamps: [[0.5, 0.6, 0.5, 1.1], [-0.8, 0.5, -0.2, 0.5]] }))
  eye.add(layer.root)
}
sheet(args[0]!, pictures, width, height, Number(opt('columns', '4')))
console.log(wanted.map((t) => (t / TICK_HZ).toFixed(2)).join(' '))
