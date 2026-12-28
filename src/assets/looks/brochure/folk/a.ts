import { bandstand, booth, disc, handset, hook, onHook, spindle } from './a-square.ts'
import { bandmaster, gardener, minder, postman, reporter, small, walker } from './a-clothes.ts'
import { poses } from './a-poses.ts'
import { aloft, fall, lantern, meadow, peg, plots, reel, running, shelter, sock, swivel } from './a-walk.ts'
import { props } from './a-props.ts'
import { hearth, hub, rack, simmer, spinning, steam } from './a-yard.ts'
import { aim, canvas, observatory, painting, pier, studio, tube } from './a-decks.ts'
import { gazer } from './a-gazer.ts'
import type { Cut } from '../ink.ts'
import { FOLK_BEATS, type FolkHand } from './seam.ts'

type Draw = (m: Cut, col: string) => void
const pieces: Record<keyof FolkHand['motion'], { stands: Draw; moves: Draw }> = {
  easel: { stands: studio, moves: painting },
  telescope: { stands: observatory, moves: tube },
  bandstand: { stands: bandstand, moves: disc },
  kites: { stands: meadow, moves: sock },
  phone: { stands: booth, moves: handset },
  tap: { stands: plots, moves: running },
  shelter: { stands: shelter, moves: lantern },
  cycles: { stands: rack, moves: spinning },
  fireplace: { stands: hearth, moves: simmer },
}

export const handA: FolkHand = {
  stands(m, thing, col) { pieces[thing].stands(m, col) },
  moves(m, thing, col) { pieces[thing].moves(m, col) },
  over: { phone: onHook, tap: null },
  also: { kites: { motion: { pivot: reel, how: 'swings', axis: 'z', by: .13, beat: 3.7 }, draw: aloft } },
  motion: {
    cycles: { pivot: hub, how: 'swings', axis: 'x', by: .108, beat: FOLK_BEATS.steady },
    fireplace: { pivot: steam, how: 'shivers', axis: 'z', by: .056 },
    kites: { pivot: swivel, how: 'swings', axis: 'y', by: .39, beat: 5.7 },
    tap: { pivot: fall, how: 'shivers', axis: 'y', by: .046 },
    shelter: { pivot: peg, how: 'swings', axis: 'z', by: .147, beat: 2.94 },
    bandstand: { pivot: spindle, how: 'turns', axis: 'y', by: 4.6 },
    phone: { pivot: hook, how: 'swings', axis: 'z', by: .179, beat: 2.43 },
    easel: { pivot: canvas, how: 'swings', axis: 'x', by: .062, beat: 1.63 },
    telescope: { pivot: pier, how: 'swings', axis: 'y', by: .077, beat: FOLK_BEATS.peer },
  },
  places: {
    cycles: [{ x: -1.406, y: .054, z: .054, facing: -Math.PI / 2, clip: 'steady' },
      { x: 2.32, y: 0, z: -2.02, facing: -.543, clip: 'idle' }],
    fireplace: [{ x: -2.014, y: 0, z: .18, facing: Math.PI / 2, clip: 'sit' },
      { x: .341, y: 0, z: -2.013, facing: 0, clip: 'sit' }, { x: 2.014, y: 0, z: .209, facing: -Math.PI / 2, clip: 'sit' }],
    kites: [{ x: -1.34, y: .036, z: 1.73, facing: 1.343, clip: 'fly' },
      { x: 2.066, y: .036, z: 2.633, facing: .883, clip: 'fly' }, { x: 2.925, y: .036, z: -2.541, facing: -.829, clip: 'sit' }],
    tap: [{ x: -.645, y: 0, z: 1.239, facing: -1.413, clip: 'water' },
      { x: 1.814, y: 0, z: -2.81, facing: -.55, clip: 'idle' }],
    shelter: [{ x: -1.359, y: 0, z: -.54, facing: .116, clip: 'sit' },
      { x: -.052, y: 0, z: -.54, facing: 0, clip: 'sit' }, { x: 1.164, y: 0, z: -.54, facing: -.057, clip: 'sit' }],
    bandstand: [{ x: -.18, y: .83, z: 3.002, facing: 3.001, clip: 'conduct' },
      { x: 2.934, y: .83, z: .372, facing: 4.66, clip: 'idle' }, { x: 4.339, y: 0, z: 3.66, facing: 4.006, clip: 'idle' }],
    phone: [{ x: .035, y: .103, z: .212, facing: Math.PI, clip: 'phone' },
      { x: 2.115, y: 0, z: -.604, facing: 4.61, clip: 'idle' }],
    easel: [{ x: -.22, y: .54, z: .115, facing: 2.56, clip: 'paint' },
      { x: -1.56, y: .54, z: .96, facing: 2.26, clip: 'idle' }, { x: -1.92, y: 0, z: 2.3, facing: 2.7, clip: 'idle' }],
    telescope: [{ x: -1.72 * Math.sin(aim), y: 1.1, z: -.4 - 1.72 * Math.cos(aim), facing: aim, clip: 'peer' },
      { x: 1.56, y: 1.1, z: .22, facing: 4.18, clip: 'idle' }, { x: 1.69, y: 0, z: 2.08, facing: 3.63, clip: 'idle' }],
  },
  ...props,
  kits: { gazer, small, minder, bandmaster, reporter, gardener, walker, postman },
  poses,
}
