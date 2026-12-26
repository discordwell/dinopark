import { Cut, define, instance, tile } from '../kit.ts'
import { K, streak } from '../keeper.ts'

// The dispensary: a white steel cabinet lit from inside, its shelves of glass bottles and vials behind glass, red crosses on its doors;
// under it a bench with a sterile tray, a white cloth, syringes and a few darts with their feathers up. 2026-12-23: it was a cage of
// rifles behind a padlock over a box of cartridges, and four fresh players of four stood before it trying to take them. A night is meant
// to have few rounds, so nothing down here looks like one, or like a gun: what is here puts an animal to sleep.
// The variant says what is left of it (roomDress.ts): which door stands open and what is out. Origin on the wall, front +Z.
const white = '#e4ebe0'
const GLASS = ['#3f8fb0', '#d8eedd', '#58a9a4', '#c9d7e8', '#7fb7a8', '#e9e2c4'] as const

/** A bottle on a shelf behind glass: its glass, its neck, its label. */
function shelved(m: Cut, x: number, y: number, z: number, r: number, h: number, ink: string, label: boolean) {
  // Its front and its two sides are all that is seen of it from the room.
  const [w, t, b] = [r * 0.9, z + r * 0.9, z - r * 0.9]
  m.quad(ink, [x - w, y, t], [x + w, y, t], [x + w, y + h, t], [x - w, y + h, t])
  m.quad(ink, [x - w, y, b], [x - w, y, t], [x - w, y + h, t], [x - w, y + h, b])
  m.quad(ink, [x + w, y, t], [x + w, y, b], [x + w, y + h, b], [x + w, y + h, t])
  m.quad(K.bone, [x - r * 0.45, y + h, z], [x + r * 0.45, y + h, z], [x + r * 0.45, y + h + r, z], [x - r * 0.45, y + h + r, z])
  if (label) m.panel('#f3efdc', x, y + h * 0.46, z + r * 0.9 + 0.004, r * 1.5, h * 0.42)
}

/** One out on the bench. */
function bottle(m: Cut, x: number, y: number, z: number, r: number, h: number, ink: string, label = true) {
  m.post(ink, x, y + h / 2, z, r, h, r, 7)
  m.post(ink, x, y + h + r * 0.35, z, r * 0.55, r * 0.7, r * 0.4, 6)
  m.post(K.bone, x, y + h + r * 0.95, z, r * 0.6, r * 0.6, r * 0.6, 6)
  if (label) m.panel('#f3efdc', x, y + h * 0.46, z + r + 0.004, r * 1.5, h * 0.42)
}

function cross(m: Cut, x: number, y: number, z: number, size: number) {
  m.panel('#c8372a', x, y, z, size, size * 0.32)
  m.panel('#c8372a', x, y, z + 0.001, size * 0.32, size)
}

/** A dart: a glass barrel, a thin needle, and three soft feathers as long as itself; it lies along X. */
function dart(m: Cut, x: number, y: number, z: number, turn: number) {
  m.at([x, y, z], turn, () => {
    m.beam(K.bright, [-0.24, 0, 0], [-0.12, 0, 0], 0.01)
    m.beam('#bfe3ee', [-0.12, 0, 0], [0.04, 0, 0], 0.045)
    for (const [dy, dz, ink] of [[0.05, 0, '#e0508a'], [-0.03, 0.045, '#f3efe2'], [-0.03, -0.045, '#e0508a']] as const) m.quad(ink, [0.04, 0, 0], [0.12, dy * 1.7, dz * 1.7], [0.24, dy * 2.4, dz * 2.4], [0.2, dy * 0.5, dz * 0.5])
  })
}

export default define('keeper.rack', (press, variant) => {
  const kit = Math.max(0, variant % 5)
  const m = new Cut(press)
  // The bench of drawers under it.
  m.box(K.green, 0, 0.44, 0.36, 3.5, 0.88, 0.72)
  m.box(K.steel, 0, 0.91, 0.38, 3.56, 0.07, 0.8)
  for (let i = 0; i < 5; i++) for (const y of [0.24, 0.56]) {
    const out = kit === 1 && i === 3 && y > 0.5 ? 0.09 : 0
    m.box('#5d8371', -1.38 + i * 0.69, y, 0.73 + out / 2, 0.62, 0.27, 0.02 + out)
    m.box(K.bone, -1.38 + i * 0.69, y + 0.02, 0.745 + out, 0.2, 0.05, 0.02)
  }
  // The cabinet: a white case, a lit back, three shelves.
  m.box(white, 0, 2.1, 0.03, 3.4, 1.7, 0.06)
  for (const x of [-1.68, 0, 1.68]) m.box(white, x, 2.1, 0.2, 0.06, 1.7, 0.4)
  for (const y of [1.26, 2.94]) m.box(white, 0, y, 0.2, 3.42, 0.07, 0.42)
  m.surface = tile.interlock
  m.panel('#6f9189', 0, 2.1, 0.066, 3.3, 1.6)
  m.box('#f4fff6', 0, 2.88, 0.2, 3.1, 0.04, 0.1)
  m.surface = tile.enamel
  const shelves = [1.32, 1.86, 2.4]
  for (const y of shelves.slice(1)) m.box('#a9c4bb', 0, y - 0.03, 0.2, 3.3, 0.03, 0.34)
  let n = kit * 7 + 3
  const next = (): number => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648)
  shelves.forEach((y, row) => {
    for (let x = -1.54; x < 1.56; x += row === 0 ? 0.28 : row === 1 ? 0.24 : 0.2) {
      if (Math.abs(x) < 0.1 || next() < (kit === 1 ? 0.55 : 0.2)) continue
      const [r, h] = row === 0 ? [0.075, 0.24 + 0.08 * next()] : row === 1 ? [0.055, 0.2 + 0.06 * next()] : [0.035, 0.12]
      shelved(m, x, y, 0.22, r, h, GLASS[Math.floor(next() * GLASS.length)]!, row < 2)
    }
  })
  // Its glass doors, each in a white frame with a red cross; in some rooms one is slid back over the other.
  for (const s of [-1, 1]) {
    const back = (kit === 1 && s > 0) || (kit === 3 && s < 0)
    m.at([s * (back ? 0.22 : 1.68), 2.1, back ? 0.47 : 0.42], 0, () => {
      const c = -s * 0.82
      for (const y of [-0.8, 0.8]) m.box(white, c, y, 0, 1.64, 0.09, 0.04)
      for (const x of [c - 0.78, c + 0.78]) m.box(white, x, 0, 0, 0.09, 1.68, 0.04)
      m.box(K.bright, c - s * 0.72, -0.1, 0.03, 0.04, 0.26, 0.04)
      cross(m, c, 0.62, 0.024, 0.26)
      for (const x of [-0.3, 0.1]) m.quad('#bfe0d8', [c + x, -0.7, 0.01], [c + x + 0.04, -0.7, 0.01], [c + x + 0.34, 0.4, 0.01], [c + x + 0.3, 0.4, 0.01])
    })
  }
  // On the bench: the sterile tray on its cloth, with its darts and syringes; bandages; what else this room was at.
  const top = 0.95
  m.box('#f2f4ea', -0.35, top + 0.008, 0.46, 1.3, 0.015, 0.6)
  m.box(K.bright, -0.35, top + 0.03, 0.46, 1.0, 0.03, 0.42)
  for (const z of [0.25, 0.67]) m.box(K.bright, -0.35, top + 0.055, z, 1.0, 0.05, 0.02)
  for (const x of [-0.86, 0.16]) m.box(K.bright, x, top + 0.055, 0.46, 0.02, 0.05, 0.42)
  const darts = [4, 1, 3, 2, 0][kit]!
  for (let i = 0; i < darts; i++) dart(m, -0.62 + i * 0.06, top + 0.08, 0.34 + i * 0.09, 0.05 * (i % 2))
  for (let i = 0; i < 2 + (kit % 2); i++) m.at([0.0, top + 0.07, 0.36 + i * 0.09], 0.1 * i, () => {
    m.beam('#d7ecf2', [-0.16, 0, 0], [0.04, 0, 0], 0.04)
    m.beam(K.bone, [0.04, 0, 0], [0.12, 0, 0], 0.02)
    m.box(K.bone, 0.13, 0, 0, 0.012, 0.05, 0.05)
    m.beam(K.bright, [-0.24, 0, 0], [-0.16, 0, 0], 0.008)
  })
  // 2026-12-26: three rolls of bandage lay here for the eye alone, and two players who bled stood before them ("Sour: the one thing I wanted, laid out in lamplight, and only scenery"). The one that lies
  // here now is the night's own and is taken (src/core/breach/keeperChest.ts); a square of cloth is under it.
  m.box('#dfe6dc', 0.71, top + 0.004, 0.44, 0.34, 0.008, 0.3)
  if (kit === 1) {
    // Somebody was in a hurry: bottles down, one broken.
    for (const [x, z, t] of [[0.95, 0.5, 0.4], [1.3, 0.34, 2.1]] as const) m.at([x, top + 0.06, z], t, () => m.beam('#3f8fb0', [-0.12, 0, 0], [0.12, 0, 0], 0.11))
    m.disc('#58a9a4', 1.12, top + 0.006, 0.52, 0.3, 0.16, 9, 0.2)
  } else for (let i = 0; i < 3; i++) bottle(m, 1.12 + i * 0.18, top, 0.34 + (i % 2) * 0.1, 0.07, 0.2, GLASS[(i + kit) % GLASS.length]!)
  // Rubber gloves over the edge.
  for (const x of [-1.42, -1.26]) m.box('#7fb7c4', x, top - 0.08, 0.79, 0.12, 0.26, 0.025)
  streak(m, 1.6, 0.86, 0.722, 0.12, 0.6)
  return instance(m.finish(false))
}, () => [[0, 2.7, 0.9, 1.6]])
