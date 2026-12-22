import { define, equipment } from '../kit.ts'
import { createRevolver, OPENS } from '../ownhands/revolver.ts'
import { createPieces, cutRound } from '../ownhands/rounds.ts'
import { issue, pistolLengths, wield } from '../pistol.ts'
import { Euler, Group, Matrix4, Quaternion, Vector3 } from 'three'

// lane/no-screen, 2026-12-22 (R238): the .44 as the guard post's scene has it, lying on the shelf and taken off it, on the pistol's own
// clips and the pistol's own places (pistol.ts wield), so the scene's hands close on it as they did. Once it is yours it is ownhands/rig.ts's.
// Variant 1 (R271): on the counter with its cylinder swung out and empty, its six rounds lying beside it.
export default define('fp.revolver', (press, variant) => {
  const gun = new Group()
  const { gun: revolver, show, crane } = createRevolver(press)
  show(Array.from({ length: 6 }, () => (variant === 1 ? 'empty' : 'live')))
  if (variant === 1) {
    crane.rotation.z = OPENS
    const rounds = createPieces(press, 6, cutRound)
    // In a loose row before the grip, where the light falls, no two alike.
    rounds.put(Array.from({ length: 6 }, (_, i) => new Matrix4().compose(new Vector3(0.05 + 0.006 * (i % 2), -0.098, -0.17 + i * 0.026), new Quaternion().setFromEuler(new Euler(0, -1.5 + 0.35 * Math.sin(i * 2.3), 0)), new Vector3(1.2, 1.2, 1.2))))
    gun.add(rounds.mesh)
  }
  // The pistol's grip stands under its frame's middle; the revolver's leans back from it.
  revolver.position.set(0, -0.004, -0.02)
  gun.add(revolver)
  return equipment(gun, { idle: pistolLengths.idle, takePistol: issue.takePistol, takeMap: issue.takeMap }, (clip, t) => wield(gun, clip, t))
})
