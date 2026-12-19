import { Box3, Group, MathUtils, type Object3D, Vector3 } from 'three'
import { flinchHeld, flinchSeconds } from './hurt.ts'
import { Cut, instance, tile, PI } from './ink.ts'

// The catalogue displays loose equipment on the floor. Installing it on the
// camera removes the display transform. Preserve the caller's placement and
// the authored eye-space pose, including when setPose precedes mounting.
export function equipment(
  part: Object3D,
  lengths: Record<string, number>,
  pose: (clip: string, t: number) => void,
  flinch = false,
) {
  const root = new Group(),
    stand = new Group()
  root.add(stand)
  const mount = flinch ? new Group() : stand
  if (flinch) stand.add(mount)
  mount.add(part)
  const model = flinch ? instance(root, { ...lengths, flinch: flinchSeconds, armAtDoor: 1.5 }, (clip, t) => {
    const hit = clip === 'flinch'
    pose(hit ? 'idle' : clip, hit ? 0 : t)
    flinchHeld(mount, hit ? t : 0)
  }) : instance(root, lengths, pose)
  pose('idle', 0)
  stand.quaternion.copy(part.quaternion).invert()
  const box = new Box3().setFromObject(root, true)
  const center = box.getCenter(new Vector3())
  stand.position.set(-center.x, -box.min.y, -center.z)
  root.addEventListener('added', () => {
    stand.position.set(0, 0, 0)
    stand.quaternion.identity()
  })
  return model
}

export const flesh = '#eba679',
  skinLight = '#ffd1a0',
  joint = '#b56b51',
  nail = '#ffdfbd'

// Short, broad thumbnail and the translucent crescent at its root.
export function thumb(m: Cut, side: number) {
  m.surface = tile.leaflet
  m.lathe(
    (i, j) => (i === 3 || i === 4 ? joint : j === 2 ? skinLight : flesh),
    [
      [-0.046, 0.025, 0.021],
      [-0.012, 0.022, 0.019, 0.006 * side],
      [0.012, 0.017, 0.016, 0.003 * side],
      [0.035, 0.015, 0.013, -0.004 * side],
      [0.041, 0.01, 0.009, -0.005 * side],
    ],
    8,
  )
  m.at(
    [-0.002 * side, 0.025, 0.014],
    0,
    () => {
      m.panel(nail, 0, 0, 0, 0.019, 0.019)
      m.panel(skinLight, 0, -0.009, 0.0005, 0.014, 0.004)
    },
    1,
    0.24 * side,
    -0.12,
  )
  m.panel(joint, 0.004 * side, 0.006, 0.017, 0.018, 0.002)
}

// The rules can ask for both tools at once, and use walk at time zero
// while standing still. The left grip stays available even while aiming.
export function flareGrip(node: Object3D, t: number) {
  node.position.set(
    -0.224 + 0.006 * Math.sin(6 * t),
    -0.185 + 0.006 * Math.sin(12 * t) + 0.0016 * Math.cos(t * 47),
    -0.503 + 0.005 * Math.sin(5 * t),
  )
}
/**
 * Round sixteen (look): the left hand closed on a job lever's handle through a pull, `share` 0 to 1, in camera space:
 * out at the handle and down with it as it goes (the handle drops .78 m; the hand follows a seventh of that, in frame over the brass row).
 */
export function leverHand(out: Vector3, share: number) {
  const s = Math.min(1, Math.max(0, share))
  return out.set(-0.05, -0.08 - 0.11 * s, -0.6 + 0.04 * s)
}

export function carry(node: Object3D, clip: string, t: number) {
  if (clip === 'armAtDoor') {
    // The sling pivots up from the right hip. Let the player see the
    // receiver broadside, roll it upright, then settle exactly at idle(0).
    const lift = MathUtils.smoothstep(t, .095, .78)
    const settle = MathUtils.smoothstep(t, .92, 1.5)
    node.position.set(.26 - .14*lift + .124*settle, -.53 + .413*lift - .086*settle, -.52 - .075*lift + .087*settle)
    node.rotation.set(-.21 + .31*lift - .165*settle, .64 + .46*lift - .697*settle,
      -.37 + .5*lift - .209*settle, 'YXZ')
    return
  }
  const run = clip === 'run',
    speed = run ? 9.52 : clip === 'idle' ? 1.85 : 5.818
  const sway = Math.cos(speed * t),
    bob = Math.sin(speed * 2 * t)
  const tremor = 0.002 * Math.cos(t * 43) + 0.0012 * Math.sin(t * 31)
  node.position.set(
    0.233 + (run ? 0.038 : 0.011) * sway,
    (run ? -0.225 : -0.205) + bob * (run ? 0.024 : 0.008) + tremor,
    -0.522 + 0.014 * sway,
  )
  node.rotation.set(
    -0.065 + 0.023 * bob,
    run ? 0.612 + 0.134 * sway : 0.376 + 0.027 * sway,
    -0.115 + 0.036 * sway,
    'YXZ',
  )
  if (clip === 'aim' || clip === 'fire') {
    // Look, round thirteen (lane/actors round five, stranger H's "a raptor lit red right in front of me was gone
    // in the next frame"): fired from the shoulder low and right, the muzzle along the line, the kick back, down and
    // out to the right. It stood on the line at x 0 and kicked up into it, so for the 0.3 s after a shot (all of
    // it at 4 frames a second) the receiver and rear sight covered the animal shot (firePose.test.ts).
    const kick = clip === 'fire' ? Math.sin(PI * Math.min(1, t / 0.37)) ** 4 : 0
    node.position.set(0.2 + 0.03 * kick, -0.22 - 0.035 * kick, -0.53 + 0.11 * kick)
    node.rotation.set(0.03 - 0.05 * kick, 0.02 - 0.1 * kick, -0.12 * kick, 'YXZ')
  }
  if (clip === 'hold') {
    // Round sixteen (look; stranger local-3 put four rounds into a relay box, taking the hands on it for claws): through
    // a pull the rifle is lowered out of the firing pose, down at the right hip, the muzzle at the ground ahead.
    node.position.set(0.3, -0.33, -0.55)
    node.rotation.set(-0.4, 0.55, -0.3, 'YXZ')
  }
  if (clip === 'reload') {
    const pull = Math.sin(PI * Math.min(1, t / 1.64)) ** 2
    node.rotation.set(-0.13 + 0.31 * pull, 0.3 + 0.68 * pull, -0.11 - 0.61 * pull)
    node.position.set(0.186, -0.184 + 0.128 * pull, -0.525 - 0.065 * pull)
  }
}
