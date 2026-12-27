/** R402: the ways down in plain boxes, true to the seam's measures and to nothing else: what the rules were walked in before they were drawn. */
import { Group } from 'three'
import type { WayBelow } from '../../../../core/data/waysIn.ts'
import { Cut, PI, tile, type Press } from '../ink.ts'
import type { Light } from '../press.ts'
import { WAY_SHAPE, type WayHand } from './seam.ts'

const INKS: Readonly<Record<WayBelow, readonly [floor: string, wall: string, roof: string]>> = { feed: ['#8a6a3c', '#6b4a2c', '#7d5a34'], nest: ['#c79a4b', '#8c5a34', '#7a4a2c'], nets: ['#7d5a34', '#4d5a5c', '#3a4446'] }
const boards = (m: Cut, color: string, y: number, gap: number): void => { for (let k = 0; k < 8; k++) m.box(color, -1.75 + k * 0.5, y, 0, 0.5 - gap, 0.06, 3.2) }
const piece = (press: Press, draw: (m: Cut) => void) => { const m = new Cut(press); draw(m); return m.finish(false) }

export const plain: WayHand = {
  bay(m, way, kind) {
    const [floor, wall, roof] = INKS[way], { high } = WAY_SHAPE[way]
    boards(m, floor, -0.03, way === 'nest' ? 0 : 0.05)
    m.box(wall, 0, high / 2, -1.65, 4, high, 0.1)
    if (way === 'nets') for (let k = 0; k < 8; k++) { m.box('#9a8f72', -1.75 + k * 0.5, high / 2, 1.6, 0.03, high, 0.03); m.box('#9a8f72', 0, 0.3 + k * 0.33, 1.6, 4, 0.03, 0.03) }
    else m.box(wall, 0, high / 2, 1.65, 4, high, 0.1)
    if (way === 'nets') m.box(roof, 0, high, kind === 3 ? 0 : -1.4, kind === 3 ? 0.2 : 4, 0.2, kind === 3 ? 3.2 : 0.2)
    else for (let k = 0; k < 8; k++) if (way !== 'feed' || kind !== 3 || (k !== 3 && k !== 4)) m.box(roof, -1.75 + k * 0.5, high + 0.03, 0, way === 'feed' ? 0.44 : 0.5, 0.06, 3.2)
  },
  corner(m, way, toPlusZ) {
    const [floor, wall, roof] = INKS[way], { high } = WAY_SHAPE[way], out = toPlusZ ? -1 : 1
    m.box(floor, 0, -0.03, 0, 3.2, 0.06, 3.2)
    if (way !== 'nets') { m.box(roof, 0, high + 0.03, 0, 3.2, 0.06, 3.2); m.box(wall, 1.65, high / 2, 0, 0.1, high, 3.2); m.box(wall, 0, high / 2, out * 1.65, 3.2, high, 0.1) }
    else for (let k = 0; k < 8; k++) { m.box('#9a8f72', 1.6, 0.3 + k * 0.33, 0, 0.03, 0.03, 3.2); m.box('#9a8f72', 0, 0.3 + k * 0.33, out * 1.6, 3.2, 0.03, 0.03) }
  },
  foot(m, way) {
    const [floor, wall, roof] = INKS[way], { high } = WAY_SHAPE[way]
    m.box(floor, 0, -0.03, -0.6, 4, 0.06, 4.2)
    for (const s of [-1, 1]) { m.box(wall, s * 2.05, high / 2, -0.6, 0.1, high, 4.2); m.box(roof, s * 1.33, high + 0.03, -0.6, 1.35, 0.06, 4.2); m.box(wall, s * 0.7, (6 + high) / 2, 0, 0.1, 6 - high, 1.4) }
    m.box(wall, 0, high / 2, -2.75, 4, high, 0.1); m.box(roof, 0, high + 0.03, -1.7, 1.3, 0.06, 2); m.box(roof, 0, high + 0.03, 1.1, 1.3, 0.06, 0.8)
    for (const s of [-1, 1]) m.box(wall, 0, (6 + high) / 2, s * 0.7, 1.4, 6 - high, 0.1)
    if (way === 'nets') for (let y = 0.3; y < 6; y += 0.32) m.beam('#a9ad9b', [-0.25, y, -0.62], [0.25, y, -0.62], 0.04)
    else m.box('#c79a4b', 0, 0.45, -1.6, 3.2, 0.9, 2)
  },
  beyond(m) {
    m.box('#26343c', 0, -6, 60, 4, 40, 1); m.box('#31424a', 0, -14, 52, 4, 4, 14)
    m.box('#1f4a58', 0, -26, 34, 4, 0.2, 52)
  },
  lamps(way, at, kind, _seconds, flash): readonly Light[] {
    if (way === 'nets') return flash > 0.02 ? [[0, 6, 14, 9 * flash, undefined, 'torch']] : at === 'foot' ? [[0, 2.4, 0.6, 1.4, undefined, 'ember']] : []
    if (at === 'foot') return [[0, 1.3, 0.8, 1.8, undefined, 'ember']]
    return at === 'bay' && kind !== 0 ? [[0, way === 'nest' ? 0.9 : 2.7, 0, 1.5, undefined, 'ember']] : []
  },
  mouth(press, way) {
    const root = new Group(), [floor, wall] = INKS[way], lid = piece(press, (m) => m.box(floor, 0, 0.05, 0.65, 1.3, 0.1, 1.3))
    root.add(piece(press, (m) => { m.box(wall, 0, 0.7, -1.45, 4, 1.4, 0.7); for (const s of [-1, 1]) m.box(wall, s * 0.75, 0.3, 0.1, 0.2, 0.6, 1.6); m.box(wall, 0, 0.3, 0.8, 1.7, 0.6, 0.2) }), lid)
    lid.position.set(0, 0.55, -0.65)
    return { root, pose: (loose, open) => { lid.rotation.x = -1.7 * open - 0.05 * loose } }
  },
  mouthLamps: (way): readonly Light[] => [[0, 0.8, 0.2, 1.6, undefined, way === 'nets' ? 'torch' : 'ember']],
  door(press, way) {
    const root = new Group(), [floor, wall] = INKS[way], leaves = [-1, 1].map((s) => { const l = piece(press, (m) => m.box(floor, s * 0.58, 1.4, -0.2, 1.14, 2.8, 0.05)); root.add(l); return [s, l] as const })
    root.add(piece(press, (m) => { for (const s of [-1, 1]) m.box(wall, s * 1.39, 2.25, -0.2, 0.46, 4.5, 0.4); m.box(wall, 0, 3.65, -0.2, 3.24, 1.7, 0.4) }))
    return { root, pose: (share) => { for (const [s, l] of leaves) l.position.x = s * 1.05 * share } }
  },
  doorLamps: () => [[0, 3.2, 0.8, 1.6, undefined, 'ember']],
  sign(m, way) {
    const wall = way === 'cable' ? '#3a4446' : INKS[way][1]
    for (const s of [-1, 1]) m.box(wall, s * 1.3, 2.3, 0, 0.14, 4.6, 0.14)
    m.surface = tile.interlock
    m.box('#ffc23d', 0, 3.7, 0, 3, 1.8, 0.1)
    m.surface = tile.enamel
  },
  signLamps: () => [[0, 3, 1.2, 1.8, undefined, 'ember'], [0, 3, -1.2, 1.8, undefined, 'ember']],
  heap(press) {
    const root = new Group(), head = piece(press, (m) => m.box('#c9764a', 0, 0.12, 0, 0.3, 0.24, 0.2))
    root.add(piece(press, (m) => { for (let k = 0; k < 3; k++) m.at([Math.sin(k * 2.1) * 0.3, 0.17, Math.cos(k * 2.1) * 0.3], k * 2.1, () => m.box('#b5653f', 0, 0, 0, 0.7, 0.34, 0.36)) }), head)
    return { root, pose: (share) => head.position.set(0.3, 0.2 + 0.4 * share, 0) }
  },
  left(press) {
    return { root: piece(press, (m) => m.box('#8b8f86', 0, 0.08, 0, 0.3, 0.16, 0.3)), pose: () => {} }
  },
  sleeper(press) {
    const root = new Group(), head = piece(press, (m) => m.box('#7a6a5a', 0, 0, 0.2, 0.16, 0.2, 0.6))
    root.add(piece(press, (m) => m.box('#4a4038', 0, -0.7, 0, 0.5, 1.3, 0.36)), head)
    head.position.set(0, -1.35, 0)
    return { root, pose: (share) => { head.rotation.y = 1.4 * share - PI / 2 * (1 - share) } }
  },
}
