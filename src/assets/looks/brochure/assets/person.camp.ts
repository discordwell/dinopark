import { bone, brass, oak, petrol, scarlet, sides, tar } from '../still/a-common.ts'
import { type Cut, define, type V } from '../kit.ts'
import { folkHand } from '../folk/index.ts'
import { FOLK_BEATS } from '../folk/seam.ts'
import { staff } from '../staff.ts'

/**
 * R432: those whose things the night finds by the island's roads; by day they are among the ten with something of their own to do (src/game/running/folk.ts), always the same ones, each to be known again by colour and outline. Each has something of what the night finds there: the
 * two at the kettle the colours of their mugs, the two who dance the shapes in the gramophone's lid, the painter the blue of his picture, the child the kite's red.
 */
export const CAMPERS = ['her', 'him', 'leads', 'follows', 'painter', 'child', 'coat'] as const
export type Camper = (typeof CAMPERS)[number]

interface Kit { readonly size: V; readonly skin: string; readonly hair: string; readonly trousers: string; readonly shirt: string; readonly accent: string; readonly beard?: true; hat(m: Cut): void; gear(m: Cut): void }
const brim = (m: Cut, ink: string, y: number, wide: number, crown: string): void => { m.post(ink, 0, y, 0, wide, 0.026, wide * 0.94, 10); m.post(crown, 0, y + 0.066, 0, wide * 0.56, 0.12, wide * 0.52, 8) }
const skirt = (m: Cut, ink: string, hem: string, long: number, wide: number): void => {
  m.lathe((_, j) => (j === 0 ? hem : ink), [[-long, wide, wide * 0.92], [-long + 0.05, wide * 0.97, wide * 0.89], [-0.2, 0.225, 0.18], [0.01, 0.17, 0.13]], 10, false)
}

const KITS: Readonly<Record<Camper, Kit>> = {
  // A small old woman in a scarlet cardigan, her white hair in a knot; the scarlet mug is hers.
  her: {
    size: [1.02, 0.88, 0.92], skin: '#e0a27c', hair: '#f1ede2', trousers: '#4d5f7a', shirt: scarlet, accent: bone,
    hat(m) { m.post('#f1ede2', 0, 0.095, -0.03, 0.15, 0.13, 0.15, 8); m.post('#f1ede2', 0, 0.2, -0.085, 0.082, 0.09, 0.08, 7) },
    gear(m) { skirt(m, '#4d5f7a', '#64799a', 0.5, 0.27); for (const s of sides) m.box(bone, s * 0.03, 0.2, 0.148, 0.018, 0.36, 0.012) },
  },
  // Her husband, long and thin, in a cream jersey and a flat cap, a white moustache; the cream mug is his.
  him: {
    size: [0.94, 1.02, 0.86], skin: '#c97f57', hair: '#e8e2d4', trousers: '#6a5138', shirt: bone, accent: '#c9a66b',
    hat(m) { m.post('#e8e2d4', 0, 0.03, -0.055, 0.128, 0.13, 0.126, 7); m.post('#7a5a3a', 0, 0.128, 0.012, 0.19, 0.05, 0.2, 9); m.post('#6a4c30', 0, 0.162, -0.012, 0.14, 0.036, 0.15, 8); m.box('#e8e2d4', 0, -0.062, 0.144, 0.12, 0.03, 0.03) },
    gear(m) { for (const y of [0.12, 0.27]) m.lathe('#c9a66b', [[y, 0.196, 0.142], [y + 0.045, 0.206, 0.146]], 8, false) },
  },
  // Who leads: tall, all in black but for his shirt, as his shape in the lid.
  leads: {
    size: [0.96, 1.05, 0.88], skin: '#8a4f33', hair: '#1b1720', trousers: '#22303a', shirt: '#2b3c47', accent: bone,
    hat(m) { m.post('#1b1720', 0, 0.1, -0.03, 0.142, 0.12, 0.15, 8) },
    gear(m) { m.box(bone, 0, 0.33, 0.139, 0.1, 0.2, 0.02); m.tri(scarlet, [-0.05, 0.44, 0.153], [0.05, 0.44, 0.153], [0, 0.39, 0.16]) },
  },
  // Who follows: the orange of the sun behind them on the sleeve, and a skirt that stands out.
  follows: {
    size: [0.9, 0.96, 0.84], skin: '#f0b083', hair: '#3a2430', trousers: '#f0b083', shirt: '#ec5c33', accent: '#ffb06a',
    hat(m) { m.post('#3a2430', 0, 0.09, -0.035, 0.15, 0.17, 0.15, 8); m.post('#3a2430', 0, -0.03, -0.1, 0.11, 0.2, 0.07, 7); m.post(brass, 0.1, 0.15, 0.06, 0.04, 0.04, 0.04, 6) },
    gear(m) { skirt(m, '#ec5c33', '#ffb06a', 0.46, 0.4) },
  },
  // The painter: a petrol-blue smock to the knee and a wide hat of straw, a board with colours in the left hand.
  painter: {
    size: [1, 0.98, 0.95], skin: '#dd9a6c', hair: '#5a3a28', trousers: '#8a7a5c', shirt: petrol, accent: '#2aa39a',
    hat(m) { m.post('#5a3a28', 0, 0.03, -0.06, 0.135, 0.17, 0.12, 7); brim(m, '#f0cf7a', 0.135, 0.32, '#e0b95c') },
    gear(m) {
      skirt(m, petrol, '#2aa39a', 0.36, 0.26)
      m.at([-0.2, 0.2, 0.36], -0.3, () => { m.post(oak, 0, 0, 0, 0.13, 0.016, 0.1, 9); for (const [x, z, ink] of [[-0.06, 0.02, scarlet], [0, 0.05, bone], [0.06, 0.01, '#184658']] as const) m.post(ink, x, 0.014, z, 0.026, 0.014, 0.026, 6) })
      for (const [x, y, ink] of [[0.08, -0.12, scarlet], [-0.1, -0.2, bone], [0.02, 0.1, '#f7a13a']] as const) m.panel(ink, x, y, 0.21 - y * 0.2, 0.045, 0.05)
    },
  },
  // The child, in a jersey of the kite's red and white bands, bare-headed.
  child: {
    size: [0.66, 0.62, 0.62], skin: '#f0b586', hair: '#8a4a24', trousers: '#3f6fa8', shirt: '#ff5330', accent: bone,
    hat(m) { m.post('#8a4a24', 0, 0.09, -0.02, 0.168, 0.15, 0.165, 8); m.tri('#8a4a24', [-0.05, 0.16, 0], [0.06, 0.16, 0], [0.05, 0.25, -0.02]) },
    gear(m) { for (const y of [0.06, 0.2, 0.34]) m.lathe(bone, [[y, 0.182 + y * 0.1, 0.136], [y + 0.055, 0.188 + y * 0.1, 0.14]], 8, false) },
  },
  // Whoever has come along with the child, in green, the child's small yellow coat over an arm.
  coat: {
    size: [1.02, 0.98, 0.9], skin: '#b9724c', hair: '#2c2026', trousers: '#37505a', shirt: '#3f9a5c', accent: '#8fd08a',
    hat(m) { m.post('#2c2026', 0, 0.08, -0.045, 0.158, 0.19, 0.15, 8); m.post('#2c2026', 0, -0.06, -0.105, 0.12, 0.2, 0.08, 7) },
    gear(m) { m.at([0.14, 0.02, 0.4], 0.1, () => { m.box('#ffd23c', 0, 0, 0, 0.26, 0.34, 0.075); m.box('#e0a920', 0, 0.16, 0.012, 0.27, 0.05, 0.09); for (const s of sides) m.box('#ffd23c', s * 0.15, -0.06, 0, 0.07, 0.24, 0.07); m.box(tar, 0, -0.02, 0.041, 0.02, 0.24, 0.01) }) },
  },
}

export default define('person.camp', (press, variant) => {
  const who = CAMPERS[Math.max(0, variant) % CAMPERS.length]!, { hat, gear, beard, size, ...inks } = KITS[who]
  return staff(press, { ...inks, size, hat, gear, ...(beard ? { beard } : {}), evening: who === 'leads' || who === 'follows' ? who : 'neither', poses: { strike: { beat: FOLK_BEATS.strike, at: folkHand.poses.strike } } })
})
