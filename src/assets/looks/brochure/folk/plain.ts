/** The builder's first drawing of the ten people's things: right in size and place, and no more. */
import { type Cut, ink as dark, paper } from '../ink.ts'
import { bone, brass, oak, scarlet, sides, tin } from '../still/a-common.ts'
import { bicycle } from '../still/a-bicycle.ts'
import { daySheet, easel } from '../still/a-easel.ts'
import { gramophone, record, receiver, telephone, telescope, tripod } from '../still/a-field.ts'
import { kettle, lid, tap, water } from '../still/a-water.ts'
import { STILL_MOTION } from '../still/seam.ts'
import type { FolkHand, FolkKit, FolkMotion } from './seam.ts'

const BOARD = '#cf7c3e', WOOD = '#a4562f', SOIL = '#6b4630', LEAF = '#3f9a5c', STONE = '#b5ae9b'
/** A floor of boards `w` by `d` at height `h`, on posts, with a step before it. */
const deck = (m: Cut, col: string, w: number, d: number, h: number): void => {
  m.box(BOARD, 0, h - 0.08, 0, w, 0.16, d)
  for (const x of sides) for (const z of sides) m.post(col, x * (w / 2 - 0.2), h / 2, z * (d / 2 - 0.2), 0.14, h, 0.14, 6)
  m.box(WOOD, 0, h / 4, d / 2 + 0.3, 1.6, h / 2, 0.6)
}
const roof = (m: Cut, col: string, w: number, d: number, h: number, rise: number): void => {
  for (const x of sides) for (const z of sides) m.post(WOOD, x * (w / 2 - 0.25), h / 2, z * (d / 2 - 0.25), 0.1, h, 0.1, 6)
  m.quad(col, [-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h + rise, 0], [-w / 2, h + rise, 0])
  m.quad(col, [w / 2, h, -d / 2], [-w / 2, h, -d / 2], [-w / 2, h + rise, 0], [w / 2, h + rise, 0])
}
const lifted = (m: FolkMotion, y: number, k = 1): FolkMotion => ({ ...m, pivot: [m.pivot[0] * k, m.pivot[1] * k + y, m.pivot[2] * k] })
const kit = (skin: string, hair: string, trousers: string, shirt: string, accent: string, size: FolkKit['size'] = [1, 1, 0.92]): FolkKit => ({ skin, hair, trousers, shirt, accent, size, hat: (m) => m.post(hair, 0, 0.1, -0.03, 0.15, 0.14, 0.15, 8), gear: () => undefined })

export const plain: FolkHand = {
  stands(m, thing, col) {
    switch (thing) {
      case 'easel': deck(m, col, 4.6, 4.2, 0.8); m.at([0.3, 0.8, -0.6], 0, () => easel(m), 1.2); m.box(col, 0, 1.9, -2.05, 4.6, 2.2, 0.12); break
      case 'telescope': deck(m, col, 4.6, 4.6, 1.4); m.at([0, 1.4, 0], 0, () => tripod(m), 1.5); break
      case 'bandstand':
        m.post(col, 0, 0.5, 0, 5, 1, 4.8, 8)
        for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; m.post(paper, Math.sin(a) * 4.4, 3, Math.cos(a) * 4.4, 0.14, 4, 0.14, 6) }
        m.lathe(col, [[5, 5.2, 5.2], [7.4, 0.3, 0.3]], 8)
        m.at([0, 1, -0.6], 0, () => gramophone(m), 1.6)
        break
      case 'kites': m.disc('#c9cf73', 0, 0.03, 0, 5.8, 5.8, 20); m.post(col, -4.4, 2.6, -4.4, 0.12, 5.2, 0.09, 6); m.box(WOOD, 4, 0.45, -4, 2.4, 0.12, 0.6); break
      case 'phone': m.box(col, 0, 1.4, -0.7, 1.5, 2.8, 0.1); for (const x of sides) m.box(col, x * 0.7, 1.4, 0, 0.1, 2.8, 1.4); m.box(col, 0, 2.85, 0, 1.7, 0.2, 1.7); m.at([0, 0.5, -0.35], 0, () => telephone(m)); break
      case 'tap': m.at([0, 0, 0], 0, () => tap(m), 1.3); for (const x of sides) { m.box(WOOD, x * 1.95, 0.25, 0, 1.6, 0.5, 4.6); m.box(SOIL, x * 1.95, 0.52, 0, 1.4, 0.06, 4.4); for (let i = 0; i < 5; i++) m.post(i % 2 ? LEAF : col, x * 1.95, 0.8, i * 0.85 - 1.7, 0.3, 0.6, 0.1, 6) } break
      case 'shelter': roof(m, col, 5, 3.4, 2.5, 0.9); m.box(BOARD, 0, 1.2, -1.5, 4.5, 2.2, 0.12); m.box(BOARD, 0, 0.45, -0.9, 3.8, 0.1, 0.6); break
      case 'cycles': for (let i = 0; i < 5; i++) for (const z of sides) m.post(col, i * 0.95 - 1.9, 0.45, z * 0.3, 0.05, 0.9, 0.05, 5); m.at([-1.4, 0, 0], Math.PI / 2, () => bicycle(m)); break
      case 'fireplace': for (let i = 0; i < 9; i++) { const a = (i * Math.PI * 2) / 9; m.post(STONE, Math.sin(a) * 0.9, 0.18, Math.cos(a) * 0.9, 0.24, 0.36, 0.18, 6) } for (const [x, z] of [[-2, 0], [2, 0], [0, -2]] as const) m.box(WOOD, x, 0.25, z, x ? 0.5 : 2.4, 0.5, x ? 2.4 : 0.5); m.at([0, 0.1, 0], 0, () => kettle(m, false)); break
    }
  },
  moves(m, thing, col) {
    switch (thing) {
      case 'easel': daySheet(m, 3); break
      case 'telescope': telescope(m); break
      case 'bandstand': record(m); break
      case 'kites': m.lathe((_, j) => (j % 2 ? paper : col), [[0, 0.3, 0.3], [0.5, 0.26, 0.26], [1, 0.22, 0.22], [1.5, 0.16, 0.16]], 7, false); break
      case 'phone': receiver(m); break
      case 'tap': water(m); break
      case 'shelter': m.box(scarlet, 0, -0.2, 0, 0.3, 0.4, 0.03); break
      case 'cycles': m.box(brass, 0, 0, 0, 0.1, 0.1, 0.1); break
      case 'fireplace': lid(m); break
    }
  },
  motion: {
    easel: { ...lifted(STILL_MOTION.easel, 0.8, 1.2), pivot: [0.3, 0.8 + 1.52 * 1.2, -0.52] }, telescope: lifted(STILL_MOTION.telescope, 1.4, 1.5), bandstand: { ...lifted(STILL_MOTION.gramophone, 1, 1.6), pivot: [0, 1.9, -0.6] },
    kites: { pivot: [-4.4, 5, -4.4], how: 'swings', axis: 'y', by: 0.4, beat: 5 }, phone: { ...lifted(STILL_MOTION.telephone, 0.5), pivot: [0.24, 1.28, -0.23] }, tap: lifted(STILL_MOTION.tap, 0, 1.3),
    shelter: { pivot: [1.9, 2.3, 1.4], how: 'swings', axis: 'z', by: 0.2, beat: 2.4 }, cycles: { pivot: [0, 0.9, 0], how: 'shivers', axis: 'y', by: 0.02 }, fireplace: lifted(STILL_MOTION.kettle, 0.1),
  },
  places: {
    easel: [{ x: -0.7, y: 0.8, z: 0.4, facing: 2.6, clip: 'paint' }, { x: 1.5, y: 0.8, z: 1.2, facing: 3.6, clip: 'idle' }, { x: -1.7, y: 0, z: 2.9, facing: 2.7, clip: 'idle' }],
    telescope: [{ x: 0, y: 1.4, z: 1.1, facing: Math.PI, clip: 'peer' }, { x: -1.6, y: 1.4, z: 0.6, facing: 2.6, clip: 'idle' }, { x: 1.7, y: 1.4, z: 1.2, facing: 3.8, clip: 'idle' }],
    bandstand: [{ x: 0, y: 1, z: 2.2, facing: Math.PI, clip: 'conduct' }, { x: -2.4, y: 0, z: 6, facing: Math.PI, clip: 'idle' }, { x: 2.4, y: 0, z: 6.2, facing: Math.PI, clip: 'idle' }],
    kites: [{ x: 0, y: 0, z: 0, facing: 0.6, clip: 'fly' }, { x: 3, y: 0, z: 2.4, facing: 0.4, clip: 'fly' }, { x: 3.6, y: 0, z: -4, facing: 0, clip: 'sit' }],
    phone: [{ x: 0, y: 0, z: 0.35, facing: Math.PI, clip: 'phone' }, { x: 0.5, y: 0, z: 2.2, facing: Math.PI, clip: 'idle' }],
    tap: [{ x: -0.7, y: 0, z: 0.9, facing: -1.2, clip: 'water' }, { x: 0.6, y: 0, z: 1, facing: Math.PI, clip: 'idle' }],
    shelter: [{ x: -0.9, y: 0, z: -0.75, facing: 0, clip: 'sit' }, { x: 0.5, y: 0, z: -0.75, facing: 0, clip: 'sit' }, { x: 1.4, y: 0, z: -0.75, facing: 0, clip: 'sit' }],
    cycles: [{ x: -1.4, y: 0, z: 1.4, facing: Math.PI, clip: 'steady' }, { x: 1.2, y: 0, z: 1.4, facing: Math.PI, clip: 'idle' }],
    fireplace: [{ x: -1.9, y: 0, z: 0, facing: Math.PI / 2, clip: 'sit' }, { x: 1.9, y: 0, z: 0.5, facing: -Math.PI / 2, clip: 'sit' }, { x: 1.9, y: 0, z: -0.5, facing: -Math.PI / 2, clip: 'sit' }],
  },
  prop(m, prop) {
    if (prop === 'stove') { m.post(brass, 0, 0.12, 0, 0.14, 0.24, 0.12, 7); m.post(tin, 0, 0.32, 0, 0.17, 0.12, 0.18, 8) }
    if (prop === 'stand') { m.beam(dark, [0, 0, 0], [0, 1.05, 0], 0.04); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; m.beam(dark, [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], [0, 0.3, 0], 0.03) } }
    if (prop === 'case') m.box(oak, 0, 0.2, 0, 0.5, 0.4, 0.18)
    if (prop === 'patch') { m.disc(SOIL, 0, 0.03, 0, 1, 0.6, 9); for (const x of [-0.5, 0, 0.5]) m.beam(LEAF, [x, 0, 0], [x + 0.18, 0.3, 0.05], 0.05) }
    if (prop === 'pack') { m.box(scarlet, 0, 0.35, 0, 0.45, 0.7, 0.3); m.box(oak, 0.55, 0.1, 0.2, 0.14, 0.2, 0.3) }
    if (prop === 'chart') m.disc(bone, 0, 0.02, 0, 0.32, 0.32, 14)
  },
  propMoves(m, prop) { if (prop === 'stand') m.panel(bone, 0, 0.1, 0, 0.45, 0.32); if (prop === 'stove') m.post(paper, 0, 0.1, 0, 0.05, 0.2, 0.01, 5) },
  propMotion: {
    stove: { pivot: [0, 0.36, 0], how: 'turns', axis: 'y', by: 1 }, stand: { pivot: [0, 1.05, 0], how: 'swings', axis: 'x', by: 0.2, beat: 1.1 }, case: { pivot: [0, 0, 0], how: 'swings', axis: 'x', by: 0 },
    patch: { pivot: [0, 0, 0], how: 'swings', axis: 'x', by: 0 }, pack: { pivot: [0, 0, 0], how: 'swings', axis: 'x', by: 0 }, chart: { pivot: [0, 0, 0], how: 'swings', axis: 'x', by: 0 },
  },
  kits: {
    gazer: kit('#e0a27c', '#c9c4b8', '#2b3350', '#2f3f78', '#ffd36b'), small: kit('#f0b586', '#5a3422', '#ffd23c', '#ff6fa3', bone, [0.6, 0.52, 0.58]), minder: kit('#c97f57', '#2c2026', '#4d5f7a', '#8f63d9', bone),
    bandmaster: kit('#dd9a6c', '#e8e2d4', '#1f2f5a', scarlet, brass, [1.06, 1, 1.05]), reporter: kit('#f0b083', '#7a3a20', '#5b5348', '#c9a66b', bone), gardener: kit('#8a4f33', '#1b1720', '#4a5a3a', LEAF, bone),
    walker: kit('#c97f57', '#5a3a28', '#7a6a4c', '#ffb928', '#ed4034'), postman: kit('#e0a27c', '#3a2a22', '#1f3f6a', '#2a5a9a', '#ed4034'),
  },
  poses: {
    gaze: (a) => ({ body: [-0.1, 0, 0], head: [-0.55, 0.1 * Math.sin(a), 0], right: [0.1, 0.66, 0.2], left: [-0.2, -0.1, 0.05] }),
    peer: (a) => ({ body: [0.42, 0, 0.02 * Math.sin(a)], head: [0.1, 0, 0.08], right: [0.12, 0.36, 0.42], left: [-0.2, 0.05, 0.25] }),
    conduct: (a) => ({ body: [0, 0.08 * Math.sin(a), 0], head: [0.05 * Math.sin(2 * a), 0.2 * Math.sin(a), 0], right: [0.3 + 0.16 * Math.sin(a), 0.5 + 0.2 * Math.sin(2 * a), 0.35], left: [-0.3 - 0.12 * Math.sin(a), 0.45 + 0.12 * Math.sin(2 * a), 0.35] }),
    phone: (a) => ({ body: [0.02, 0, 0], head: [0.05, 0, 0.14], right: [0.12, 0.62, 0.1], left: [-0.25, 0.3 + 0.1 * Math.sin(2 * a), 0.35 + 0.08 * Math.sin(a)] }),
    write: (a) => ({ body: [0.08, 0, 0], head: [0.3, 0, 0], right: [0.06 + 0.04 * Math.sin(3 * a), 0.28, 0.34], left: [-0.1, 0.24, 0.34] }),
    water: (a) => ({ body: [0.2, 0, 0], head: [0.25, 0, 0], right: [0.14, 0.16 + 0.05 * Math.sin(a), 0.46], left: [-0.1, 0.2, 0.4] }),
    strike: (a) => ({ body: [0.3, 0, 0], head: [0.3, 0, 0], right: [0.08 + 0.1 * Math.max(0, Math.sin(a)), 0.16, 0.36], left: [-0.06, 0.16, 0.36], legs: 'kneels' }),
    swung: (a) => ({ body: [-0.35, 0, 0.1 * Math.sin(a)], head: [-0.2, 0, 0], right: [0.1, 0.72, 0.34], left: [-0.1, 0.72, 0.34] }),
    swings: (a) => ({ body: [0.12, 0, 0.1 * Math.sin(a)], head: [0.25, 0, 0], right: [0.12, 0.1, 0.46], left: [-0.12, 0.1, 0.46] }),
    steady: (a) => ({ body: [0.18, 0, 0.03 * Math.sin(a)], head: [0.2, 0, 0], right: [0.24, 0.24, 0.42], left: [-0.24, 0.24, 0.42] }),
  },
}
