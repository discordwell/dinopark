import { Vector3 } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import type { Vec3 } from '../../../contract/view.ts'
import { BITE_STAGE } from '../../../core/data/look.ts'
import { CHOMP } from '../../../core/data/opening.ts'
import { ease } from './motion.ts'
import { animalGaze } from './gaze.ts'

/** World-space placement, +Z toward the door. Feed elapsed time continuously
 * across outside/map. The camera, sound, rules and pickup stay with the game. */
export function stageBite(
  kind: SpeciesId,
  large: AssetInstance,
  small: AssetInstance,
  mark: Vec3,
  facing: number,
  seconds: number,
) {
  const t = seconds - CHOMP.biteSeconds
  const apex = kind === 'tyrannosaurus'
  const giant = kind === 'diplodocus'
  const runner = large.clips.includes('leap')
  const bird = !small.clips.includes('leap')
  const reach = {
    tyrannosaurus: 4.42,
    velociraptor: 1.16,
    dilophosaurus: 2.29,
    gallimimus: 1.91,
    stegosaurus: 3.88,
    triceratops: 4.22,
    diplodocus: 7.42,
  }[kind]
  const rush = 1 - ease((seconds - CHOMP.lungeSeconds) / (CHOMP.biteSeconds - CHOMP.lungeSeconds + 0.55))
  const pivot = ease((t - 1) / 0.35) * (1 - ease((t - CHOMP.lookAfterSeconds - CHOMP.lookSeconds) / 0.41))
  const predator = large.root,
    prey = small.root
  const base = new Vector3(mark.x, mark.y, mark.z)
  const right = new Vector3(Math.cos(facing), 0, -Math.sin(facing))
  const toward = new Vector3(Math.sin(facing), 0, Math.cos(facing))
  predator.position.copy(base).addScaledVector(right, reach + CHOMP.largeLungeMetres * rush)
  const sideways = facing - Math.PI / 2
  const yaw = sideways + (apex ? 0 : giant ? 0.61 : 1.49) * pivot
  predator.rotation.set(0, yaw, 0)
  predator.scale.setScalar(1)
  function pose(t: number) {
    if (t < 0) large.setPose('run', seconds)
    else if (apex) {
      const duration = large.clipLength('seize')
      if (t >= duration) large.setPose('eat', t - duration)
      else large.setPose('seize', t)
    } else if (giant) {
      large.setPose('eat', Math.max(0, t - 0.04))
      const head = predator.getObjectByName('head')!
      head.rotation.y += 0.96 * pivot
      head.rotation.x += 0.24 * ease(t / 0.55) * (1 - ease((t - 0.63) / 0.47))
    } else if (t >= 2.5) large.setPose('eat', t - 2.5)
    else if (t >= 1.2) large.setPose('idle', t - 1.2)
    else {
      // The other six possible headliners already have a low feeding
      // pose. Keep the stegosaurus from turning its tail into the bite.
      const dip = ease(t / 0.61) * (1 - ease((t - 0.67) / 0.53))
      if (runner) {
        large.setPose('attack', 0.8 - 0.76 * dip)
        const jaw = predator.getObjectByName('mandible')!
        const bite = ease((t - 0.43) / 0.22) * (1 - ease((t - 1) / 0.2))
        jaw.rotation.x = jaw.rotation.x * (1 - bite) + 0.27 * bite
      } else {
        large.setPose('eat', large.clipLength('eat') * dip * (bird ? 0.045 : 0.25))
        // A beak barely covers the flank. Raise both feet off the ground
        // so the view from the door shows which animal has the other.
        if (kind === 'stegosaurus' || kind === 'triceratops') {
          const lift = ease((t - 0.56) / 0.35) * (1 - ease((t - 0.99) / 0.21))
          predator.getObjectByName('neck')!.rotation.x -= (kind === 'stegosaurus' ? 0.97 : 0.81) * lift
          predator.getObjectByName('head')!.rotation.x += 0.23 * lift
        }
      }
    }
  }
  pose(t)

  // The two paths used to turn about two different centres. Keep the
  // saddle in the bite plane and attach it to the moving teeth on closure.
  const catchAt = 0.6
  const take = ease((t - 0.42) / 0.18),
    drop = ease((t - 0.99) / 0.58)
  const dead = t >= 1.02
  const run = Math.min(0, t - catchAt)
  small.setPose(
    dead ? 'death' : 'run',
    dead ? (bird ? (t - 1.02) * 2.6 : Math.max(0, small.clipLength('death') - (t - 1.02) * 1.6)) : seconds,
  )
  prey.scale.setScalar(1)
  // Where it falls it lies for the rest of the night (core/breach/biteStage.ts).
  const [across, near] = bird ? BITE_STAGE.falls.bird : BITE_STAGE.falls.small
  prey.rotation.set(0, facing - Math.PI / 2 - BITE_STAGE.falls.turn, 0, 'YXZ')
  prey.position
    .copy(base)
    .addScaledVector(right, across - (run * CHOMP.smallRunMetres) / (CHOMP.biteSeconds + catchAt))
    .addScaledVector(toward, near)
  if (take > 0 && drop < 1) {
    const head = predator.getObjectByName('skull') ?? predator.getObjectByName('head')!
    // Let go at the top of the lift. Keep the fall independent of
    // the skull turning toward the door, including on a seek.
    if (t > 0.99) {
      predator.rotation.y = sideways
      pose(0.99)
    }
    const grip = head.localToWorld(
      apex
        ? new Vector3(0, -0.77, 1.83)
        : runner
          ? new Vector3(0, -0.164, 0.441)
          : kind === 'gallimimus'
            ? new Vector3(0, -0.11, 0.544)
            : kind === 'triceratops'
              ? new Vector3(0, -0.57, 1.63)
              : new Vector3(0, -0.29, giant ? 1.16 : 0.93),
    )
    if (t > 0.99) {
      predator.rotation.y = yaw
      pose(t)
    }
    const rear = kind === 'stegosaurus' || kind === 'triceratops'
    const pin = new Vector3(0, bird ? 1.67 : 0.26, rear ? -0.95 : bird ? -0.36 : -0.09).applyQuaternion(prey.quaternion)
    const held = grip.sub(pin)
    held.y = Math.max(held.y, mark.y)
    prey.position.lerp(held, take * (1 - drop))
  }
  if (pivot > 0.96) return animalGaze(apex ? 'animal.apex' : `animal.${kind}`, predator, false)
  return null
}

/** Anchor to the dome, never to the shaking eye. sweep is the existing
 * attack clock. The claws still close at half-sweep and clear at the end. */
export function stageGrab(
  dome: AssetInstance,
  member: AssetInstance,
  claw: AssetInstance | undefined,
  sinceCut: number,
  sweep = 0,
) {
  const yaw = dome.root.rotation.y
  const down = ease(sweep / 0.42)
  const lift = ease((sweep - 0.49) / 0.48)
  const leave = ease((sweep - 0.71) / 0.29)
  const x = 0.52 - 0.47 * lift
  const z = -5.98 - leave * 1.67
  const y = lift * 0.84 + leave * 1.83
  member.setPose('panic', sinceCut)
  member.root.rotation.y = yaw - 0.32 + 0.44 * lift
  member.root.position.copy(dome.root.localToWorld(new Vector3(x, 0.05 + y, z)))
  if (!claw) return
  claw.setPose('attack', sweep)
  claw.root.rotation.y = yaw + 0.08
  claw.root.position.copy(
    dome.root.localToWorld(new Vector3(x * down, 1.34 + 1.95 * (1 - down) + y, z - 0.11 - 1.45 * (1 - down))),
  )
}
