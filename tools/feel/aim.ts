// Usage: node tools/feel/aim.ts [park]
// The feel lane, round one, step 2 ("where the shot goes is where the mark is, and the tracer says so"), measured in
// Node on the rules and the view as the page is given them. For a raptor standing dead centre at 5, 10, 20 and 40 m:
// does the shot hit it, with the sight level, on its middle, its legs, its back and the sky over it (R135 (1)); and for each shot, hit or miss, where on a 1280x800 screen the tracer is drawn (its near and
// far ends, from its entity's place, facing and length) against the screen's centre (the mark), the muzzle and the
// point the shot went to, with the eye level and with it looking at the raptor's middle. The camera is placed as
// src/gfx/rigs/firstPerson.ts places it, with the night's field of view.
import * as T from 'three'
import type { Actor, ActorAttention } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { armedNight } from './night.ts'

const park = (process.argv[2] ?? 'compact') as ReferenceParkName
const W = 1280
const H = 800
/** A raptor's middle, metres above the ground (asset `animal.velociraptor`'s height over two). */
const RAPTOR_MIDDLE = assetSpec('animal.velociraptor').size[1] / 2

function screen(view: FirstPersonView, p: { x: number; y: number; z: number }): string {
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, 1000)
  camera.position.set(view.camera.at.x, view.camera.at.y, view.camera.at.z)
  camera.rotation.set(view.camera.pitch, view.camera.yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  const v = new T.Vector3(p.x, p.y, p.z).project(camera)
  const behind = v.z > 1
  return `(${Math.round(((v.x + 1) / 2) * W)}, ${Math.round(((1 - v.y) / 2) * H)})${behind ? ' behind' : ''}`
}

/** The tracer's two ends in the world: its asset runs from -3 to 3 along its own z, scaled, turned by its facing. */
function tracerEnds(e: EntityView): { near: T.Vector3; far: T.Vector3 } {
  const half = (assetSpec('fx.tracer').size[2] / 2) * e.scale
  const along = new T.Vector3(Math.sin(e.facing), 0, Math.cos(e.facing))
  const mid = new T.Vector3(e.at.x, e.at.y, e.at.z)
  return { near: mid.clone().addScaledVector(along, -half), far: mid.clone().addScaledVector(along, half) }
}

function shoot(act: BreachAct, pitch: number): { hit: boolean; view: FirstPersonView; to: { x: number; z: number } } {
  const aimed: BreachAct = { ...act, breach: { ...act.breach, player: { ...act.breach.player, pitch } } }
  const next = advanceBreach(aimed, { ...IDLE_INPUT, fire: true })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  const shot = next.events.find((e) => e.kind === 'shot')
  if (!shot || shot.kind !== 'shot') throw new Error('no shot')
  // The view of the tick before, as the screen showed it when the press was made, with the shot's events.
  return { hit: shot.hit !== null, view: breachView(next.state, next.events), to: shot.to }
}

console.log(`park ${park}; screen ${W}x${H}, the mark at (${W / 2}, ${H / 2}); a raptor's middle ${RAPTOR_MIDDLE.toFixed(2)} m up`)
// The raptor as placed has not seen you (05 rule 2's sure first shot applies); `hunting`, it hunts you, and only the body counts.
const HUNTING: ActorAttention = { state: 'hostile', seconds: 1e6, by: 'shot', noticed: 0 }
for (const [metres, hunting] of [[5, false], [5, true], [10, false], [10, true], [20, false], [20, true], [40, false], [40, true], [null, false]] as const) {
  const placed = armedNight(park, 10, metres === null ? { alone: true } : { alone: true, target: { kind: 'velociraptor' as Actor['kind'], metres } })
  const act: BreachAct = hunting ? { ...placed, breach: { ...placed.breach, attention: placed.breach.attention.map(() => HUNTING) } } : placed
  const eyeY = shoot(act, 0).view.camera.at.y
  const pitches: [string, number][] = [['level', 0]]
  // R135 (1): where the sight is up and down says whether the round meets the raptor.
  if (metres !== null)
    pitches.push(
      ['on its middle', Math.atan2(RAPTOR_MIDDLE - eyeY, metres)],
      ['on its legs, 0.3 m up', Math.atan2(0.3 - eyeY, metres)],
      ['on its back, 1.4 m up', Math.atan2(1.4 - eyeY, metres)],
      ['at the sky 0.5 m over its back', Math.atan2(2 * RAPTOR_MIDDLE + 0.5 - eyeY, metres)],
    )
  else pitches.push(['2 degrees down', (-2 * Math.PI) / 180], ['2 degrees up', (2 * Math.PI) / 180])
  for (const [how, pitch] of pitches) {
    const { hit, view, to } = shoot(act, pitch)
    const tracer = view.entities.find((e) => e.key.endsWith(':tracer'))
    const muzzle = view.entities.find((e) => e.key.endsWith(':muzzle'))
    const ends = tracer ? tracerEnds(tracer) : null
    const went = { x: to.x, y: metres === null ? eyeY : RAPTOR_MIDDLE, z: to.z }
    console.log(
      `${metres === null ? 'nothing ahead' : `raptor at ${metres} m, ${hunting ? 'hunting you' : 'not seen you'}`}, eye ${how} (${((pitch * 180) / Math.PI).toFixed(1)} deg): ${metres === null ? '' : hit ? 'HIT; ' : 'MISS; '}` +
        `muzzle ${muzzle ? screen(view, muzzle.at) : 'none'}; the shot went to ${screen(view, went)}; ` +
        (ends ? `tracer drawn from ${screen(view, ends.near)} to ${screen(view, ends.far)}, ${ends.near.y.toFixed(2)} m to ${ends.far.y.toFixed(2)} m up (eye ${eyeY.toFixed(2)})` : 'no tracer'),
    )
  }
}
