import { plain } from './plain.ts'
import { aim, canvas, observatory, painting, pier, studio, tube } from './a-decks.ts'
import { gaze, gazer, peer, rug } from './a-gazer.ts'
import type { FolkHand } from './seam.ts'

export const handA: FolkHand = {
  ...plain,
  stands(m, thing, col) {
    if (thing === 'easel') studio(m, col)
    else if (thing === 'telescope') observatory(m, col)
    else plain.stands(m, thing, col)
  },
  moves(m, thing, col) {
    if (thing === 'easel') painting(m)
    else if (thing === 'telescope') tube(m)
    else plain.moves(m, thing, col)
  },
  motion: {
    ...plain.motion,
    easel: { pivot: canvas, how: 'swings', axis: 'x', by: .062, beat: 1.63 },
    telescope: { pivot: pier, how: 'swings', axis: 'y', by: .077, beat: 6.4 },
  },
  places: {
    ...plain.places,
    easel: [{ x: -.22, y: .54, z: .115, facing: 2.56, clip: 'paint' },
      { x: -1.56, y: .54, z: .96, facing: 2.26, clip: 'idle' }, { x: -1.92, y: 0, z: 2.3, facing: 2.7, clip: 'idle' }],
    telescope: [{ x: -1.72 * Math.sin(aim), y: 1.1, z: -.4 - 1.72 * Math.cos(aim), facing: aim, clip: 'peer' },
      { x: 1.56, y: 1.1, z: .22, facing: 4.18, clip: 'idle' }, { x: 1.69, y: 0, z: 2.08, facing: 3.63, clip: 'idle' }],
  },
  prop(m, prop) {
    if (prop === 'chart') rug(m)
    else plain.prop(m, prop)
  },
  kits: { ...plain.kits, gazer },
  poses: { ...plain.poses, gaze, peer },
}
