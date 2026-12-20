// One real night screen. Record the HUD separately so that the three prints
// share every pixel of the sight, hands, paper, light and moving bodies.
import { AMMO } from '../../core/data/breach.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { breachScenery, breachView } from '../../core/view/firstPersonView.ts'
import { mountFirstPerson } from '../../game/fp/fpScreen.ts'
import { createStage } from '../../gfx/stage.ts'
import { parkTurn } from '../night/park.ts'
import type { View } from './views.ts'

const act = parkTurn()
const stage = createStage()
const overlay = document.createElement('div')
document.body.replaceChildren(overlay)
const screen = mountFirstPerson({
  stage, overlay, act() { throw Error('Still') }, hold() {}, console() {}, setUi() {},
}, breachScenery(act.level, act.park, act.risk))

// X, Z, yaw, pitch. +Z is south. The raptor stands eight metres
// north of the eye, beside the lamp on the restored circuit.
const cameras: Record<View, [number, number, number, number]> = {
  ground: [170, 380, 1.3, -.1],
  room: [538.55, 277.34, -.42, .03],
  fence: [253.6, 268.8, .13, .06],
  raptor: [255, 386, 0, -.06],
  map: [244, 382, .8, 0],
  flash: [255, 386, 0, -.06],
}

function photograph(id: View) {
  const [x, z, yaw, pitch] = cameras[id]
  const shot = id === 'flash'
  const b = act.breach
  const player = {
    ...b.player, at: { x, z }, pitch, yaw, cooldown: shot ? AMMO.fireSeconds * TICK_HZ : 0,
    inside: id === 'room' ? act.level.stations.find(s => s.cell === 352)!.cell : null,
  }
  const actors = b.actors.map(a => a.id === 40
    ? { ...a, at: { x: 255, z: 378 }, facing: Math.PI - .93, mode: 'stalk' as const }
    : a)
  const map = { raisedSeconds: id === 'map' ? 4 : 0, notes: [], circle: null }
  const frame = breachView({ ...act, breach: { ...b, armed: true, map, actors, player } },
    shot ? [{ kind: 'shot', from: player.at, to: { x, z: z - 20 }, hit: null }] : [])
  // Hold the weather and let the previous view's hands settle.
  screen.draw({ ...frame, rain: false }, 2)
  stage.render()
  return stage.renderer.domElement.toDataURL()
}

declare global {
  interface Window { bloodPhoto: typeof photograph }
}
window.bloodPhoto = photograph
