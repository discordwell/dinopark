import { define, equipment } from '../kit.ts'
import { createRevolver } from '../ownhands/revolver.ts'
import { issue, pistolLengths, wield } from '../pistol.ts'
import { Group } from 'three'

// lane/no-screen, 2026-12-22 (R238): the .44 as the guard post's scene has it, lying on the shelf and taken off it, on the pistol's own
// clips and the pistol's own places (pistol.ts wield), so the scene's hands close on it as they did. Once it is yours it is ownhands/rig.ts's.
export default define('fp.revolver', (press) => {
  const gun = new Group()
  const { gun: revolver, show } = createRevolver(press)
  show(['live', 'live', 'live', 'live', 'live', 'live'])
  // The pistol's grip stands under its frame's middle; the revolver's leans back from it.
  revolver.position.set(0, -0.004, -0.02)
  gun.add(revolver)
  return equipment(gun, { idle: pistolLengths.idle, takePistol: issue.takePistol, takeMap: issue.takeMap }, (clip, t) => wield(gun, clip, t))
})
