import { Vector3 } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import type { Vec3 } from '../../../contract/view.ts'
import { CHOMP } from '../../../core/data/opening.ts'
import { ease } from './motion.ts'
import { animalGaze } from './gaze.ts'

/** World-space placement, +Z toward the door. Feed elapsed time continuously
 * across outside/map. The camera, sound, rules and pickup stay with the game. */
export function stageBite(large: AssetInstance, small: AssetInstance, mark: Vec3, facing: number, seconds: number) {
  const t = seconds - CHOMP.biteSeconds
  const apex = large.clips.includes('seize')
  const runner = large.clips.includes('leap')
  const bird = !small.clips.includes('leap')
  const reach = apex ? 4.42 : runner ? (large.clipLength('run') > .5 ? 2.27 : 1.16) : 3.4
  const rush = 1 - ease((seconds - CHOMP.lungeSeconds) / (CHOMP.biteSeconds - CHOMP.lungeSeconds + .55))
  const pivot = ease((t - 1) / .35) * (1 - ease((t - 2.5) / .41))
  const predator = large.root, prey = small.root
  const base = new Vector3(mark.x,mark.y,mark.z)
  const right = new Vector3(Math.cos(facing),0,-Math.sin(facing))
  const toward = new Vector3(Math.sin(facing),0,Math.cos(facing))
  predator.position.copy(base).addScaledVector(right, reach + CHOMP.largeLungeMetres * rush)
  predator.rotation.set(0,facing-Math.PI/2+(apex?0:1.49*pivot),0)
  predator.scale.setScalar(1)
  if(t<0) large.setPose('run',seconds)
  else if(t>=3.1) large.setPose('eat',t-3.1)
  else if(apex) large.setPose('seize',t)
  else if(t<1.04) large.setPose('attack',runner ? Math.max(0,.8-t) : t)
  else large.setPose('idle',t-1.04)

  // The two paths used to turn about two different centres. Keep the
  // saddle in the bite plane and attach it to the moving teeth on closure.
  const size=bird?1:1.32
  const catchAt=.6
  const take=ease((t-.42)/.18), drop=ease((t-.99)/.63)
  const dead=t>=1.02
  const run=Math.min(0,t-catchAt)
  small.setPose(dead?'death':'run',dead?(bird?(t-1.02)*2.6:Math.max(0,small.clipLength('death')-(t-1.02)*1.6)):seconds)
  prey.scale.setScalar(size)
  prey.rotation.set(0,facing-Math.PI/2-.38,0,'YXZ')
  prey.position.copy(base).addScaledVector(right, -.64-run*CHOMP.smallRunMetres/3.7).addScaledVector(toward,.31)
  if(take>0 && drop<1){
    const head=predator.getObjectByName('skull') ?? predator.getObjectByName('head')!
    const grip=head.localToWorld(apex?new Vector3(0,-.77,1.83):runner?new Vector3(0,-.135,.37):new Vector3(0,-.42,.79))
    const pin=new Vector3(0,bird?1.67:.26,bird?-.36:-.09).multiplyScalar(size).applyQuaternion(prey.quaternion)
    const held=grip.sub(pin)
    held.y=Math.max(held.y,mark.y)
    prey.position.lerp(held,take*(1-drop))
  }
  if(apex && pivot>.96)return animalGaze('animal.apex',predator,false)
  return null
}

/** Anchor to the dome, never to the shaking eye. sweep is the existing
 * attack clock. The claws still close at half-sweep and clear at the end. */
export function stageGrab(dome: AssetInstance, member: AssetInstance, claw: AssetInstance | undefined, sinceCut: number, sweep=0){
  const yaw=dome.root.rotation.y
  const down=ease(sweep/.42)
  const lift=ease((sweep-.49)/.48)
  const leave=ease((sweep-.71)/.29)
  const x=.52-.47*lift
  const z=-5.98-leave*1.67
  const y=lift*.84+leave*1.83
  member.setPose('panic',sinceCut)
  member.root.rotation.y=yaw-.32+.44*lift
  member.root.position.copy(dome.root.localToWorld(new Vector3(x,.05+y,z)))
  if(!claw)return
  claw.setPose('attack',sweep)
  claw.root.rotation.y=yaw+.08
  claw.root.position.copy(dome.root.localToWorld(new Vector3(x*down,1.34+1.95*(1-down)+y,z-.11-1.45*(1-down))))
}
