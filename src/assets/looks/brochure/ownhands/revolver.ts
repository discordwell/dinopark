import { Group, type BufferAttribute, type Mesh } from 'three'
import type { Chamber } from '../../../../contract/ownHands.ts'
import { Cut, loft, PI, tau, tile, type Press, type V } from '../ink.ts'

/**
 * lane/no-screen, 2026-12-22 (R238; the owner: "your pistol is a dirty harry magnum revolver"): a heavy double-action .44 with a six and a
 * half inch barrel. No maker's name on it. Drawn a sixth larger than life, for it must be read at 180 rows.
 *
 * The gun's own frame, metres: the web of the hand at the top of the grip's back is near the origin, the barrel along -z, up +y.
 * The line of the sights is y = `SIGHT_LINE`, x = 0.
 */
export const SIGHT_LINE = 0.0995
export const FRONT_SIGHT = -0.262
export const REAR_SIGHT = 0.004
export const MUZZLE: V = [0, 0.063, -0.276]
/** The cylinder's middle and half its length, shut; the crane it swings out on; the way its six stand round it. */
export const CYLINDER = { at: [0, 0.041, -0.056] as V, half: 0.0295, radius: 0.0295, ring: 0.0178, chamber: 0.0078 } as const
export const CRANE = { x: -0.012, y: 0.0135 } as const
/** How far the crane turns, radians, and the hammer from down to cocked, and the trigger drawn. */
export const OPENS = 2.05
export const HAMMER = { at: [0, 0.028, 0.017] as V, falls: 0.86 } as const
/**
 * Where chamber `k` of `OwnHands.chambers` stands round the cylinder, radians from the top, to the right as the eye has it. The first is the next to come up: one on from the top, where
 * the last is, under the hammer. (Until 2026-12-27 the first stood at the top, and the one after it was seen under the hammer as that one went off.)
 */
export const chamberAt = (k: number): number => (tau * (k + 1)) / 6
/** The rod before the cylinder, as long as that is seen with the crane out, and how far a palm drives it. */
export const ROD = { long: 0.072, stroke: 0.025 } as const
export const TRIGGER = { at: [0, 0.012, -0.045] as V, draws: 0.5 } as const
/** The grip's middle at its top and at its foot, for the hand round it. */
export const GRIP = { top: [0, -0.004, 0.017] as V, foot: [0, -0.104, 0.052] as V, half: 0.0175 } as const

const steel = '#2f3e47', dark = '#17212a', black = '#070b0e', edge = '#7f969f', cold = '#526771', bright = '#a9bec4', faint = '#24323a'
// Dark walnut: in the colour of his skin the grip was taken for the palm of the hand round it (three fresh lookers, 2026-12-31).
const wood = '#41241a', worn = '#5f3826', grain = '#2c170f'
const red = '#e2452c'

/** A barrel-like thing along z from `a` to `b`, eight-sided. */
const tube = (m: Cut, colour: (i: number) => string, a: number, b: number, y: number, r: number, end = r): void =>
  loft(m, [[b, y, end, end], [a, y, r, r]], (_, i) => colour(i), 8)

export interface RevolverParts {
  readonly gun: Group
  readonly cylinder: Group
  readonly crane: Group
  readonly hammer: Mesh
  readonly trigger: Mesh
  readonly rod: Mesh
  show(chambers: readonly Chamber[]): void
}

export function createRevolver(press: Press): RevolverParts {
  const gun = new Group()
  gun.name = 'revolver'
  const m = new Cut(press)
  m.surface = tile.enamel
  // ---- the barrel: round, a rib on it with a step the light runs down, the rod's shroud under it.
  tube(m, (i) => (i === 0 || i === 7 ? cold : i === 3 || i === 4 ? black : steel), -0.09, -0.276, 0.063, 0.0148, 0.0142)
  m.box(steel, 0, 0.0795, -0.18, 0.0155, 0.011, 0.19)
  m.panel(edge, 0, 0.0795, -0.2751, 0.0155, 0.011)
  m.quad(cold, [-0.0072, 0.0852, -0.086], [0.0072, 0.0852, -0.086], [0.0072, 0.0852, -0.274], [-0.0072, 0.0852, -0.274])
  // Two cold edges that show in any dark: the rib's, and the strap's.
  m.surface = tile.lens
  for (const s of [-1, 1]) m.quad(faint, [s * 0.0078 - 0.0011, 0.0854, -0.088], [s * 0.0078 + 0.0011, 0.0854, -0.088], [s * 0.0078 + 0.0011, 0.0854, -0.272], [s * 0.0078 - 0.0011, 0.0854, -0.272])
  for (const s of [-1, 1]) m.at([s * 0.01485, 0.0665, -0.183], (s * PI) / 2, () => m.panel(faint, 0, 0, 0, 0.186, 0.0024))
  for (const s of [-1, 1]) m.at([s * 0.0136, 0.0772, -0.054], (s * PI) / 2, () => m.panel(faint, 0, 0, 0, 0.09, 0.0022))
  m.surface = tile.enamel
  for (let i = 0; i < 9; i++) m.quad(dark, [-0.0058, 0.0856, -0.1 - i * 0.0165], [0.0058, 0.0856, -0.1 - i * 0.0165], [0.0058, 0.0856, -0.1078 - i * 0.0165], [-0.0058, 0.0856, -0.1078 - i * 0.0165])
  // The bore, and the crown's pale ring round it.
  const crown = (r: number, z: number, colour: string) => { for (let i = 0; i < 8; i++) { const p = (k: number): V => [Math.sin((tau * k) / 8) * r, 0.063 + Math.cos((tau * k) / 8) * r, z]; m.tri(colour, [0, 0.063, z], p(i + 1), p(i)) } }
  crown(0.0142, -0.2763, edge)
  crown(0.0088, -0.2767, black)
  loft(m, [[-0.183, 0.0405, 0.0084, 0.0086], [-0.176, 0.0405, 0.0102, 0.0112], [-0.09, 0.0405, 0.0108, 0.0125]], (_, i) => (i === 2 || i === 5 ? cold : i > 2 && i < 5 ? black : dark), 8)
  // ---- the front sight: a ramp and a blade, its insert the one coloured thing on the gun.
  m.box(dark, 0, 0.0868, -0.25, 0.0125, 0.0042, 0.05)
  const b = 0.0052
  const side = (s: number): V[] => [[s * b, 0.088, -0.226], [s * b, 0.088, -0.268], [s * b, SIGHT_LINE, -0.268], [s * b, SIGHT_LINE, -0.259]]
  const [l, r] = [side(-1), side(1)]
  m.quad(black, l[1]!, l[0]!, l[3]!, l[2]!)
  m.quad(black, r[0]!, r[1]!, r[2]!, r[3]!)
  m.quad(dark, l[3]!, r[3]!, r[2]!, l[2]!)
  m.quad(black, r[1]!, l[1]!, l[2]!, r[2]!)
  m.surface = tile.lens
  m.quad(red, l[0]!, r[0]!, r[3]!, l[3]!)
  m.surface = tile.enamel
  // ---- the frame: the window the cylinder stands in, the strap over it, the shield behind it.
  m.box(steel, 0, 0.0795, -0.058, 0.0205, 0.0115, 0.086)
  m.quad(cold, [-0.0098, 0.0856, -0.012], [0.0098, 0.0856, -0.012], [0.0098, 0.0856, -0.1], [-0.0098, 0.0856, -0.1])
  m.box(dark, 0, 0.0085, -0.05, 0.0265, 0.0125, 0.1)
  m.box(steel, 0, 0.044, -0.0945, 0.027, 0.07, 0.013)
  loft(m, [[-0.0245, 0.042, 0.0262, 0.034], [-0.017, 0.041, 0.0285, 0.037], [0.002, 0.036, 0.0215, 0.04], [0.02, 0.018, 0.0155, 0.028], [0.03, 0.006, 0.0125, 0.016]], (row, i) => (i === 0 || i === 7 ? (row === 0 ? edge : cold) : i === 2 || i === 5 ? steel : dark), 8)
  // The side plate's screws and the latch the thumb pushes.
  for (const s of [-1, 1]) for (const [y, z] of [[0.012, -0.03], [0.03, -0.009]] as const) m.at([s * 0.0238, y, z], (s * PI) / 2, () => { m.panel(edge, 0, 0, 0, 0.006, 0.006); m.panel(black, 0, 0, 0.0004, 0.006, 0.0018) })
  m.box(edge, -0.0262, 0.036, -0.004, 0.0065, 0.0105, 0.017)
  // ---- the rear sight: a leaf with a square notch, its two shoulders the light catches.
  m.box(dark, 0, 0.0868, 0.0, 0.026, 0.0045, 0.026)
  for (const s of [-1, 1]) {
    m.box(black, s * 0.0122, 0.0935, REAR_SIGHT, 0.0108, 0.0122, 0.006)
    m.surface = tile.lens
    m.panel('#8d978c', s * 0.0122, 0.0945, REAR_SIGHT + 0.0032, 0.0034, 0.0046)
    m.surface = tile.enamel
  }
  m.box(black, 0, 0.0885, REAR_SIGHT, 0.0352, 0.0032, 0.006)
  // ---- the guard, a flat bow under the trigger.
  const bow: V[] = [[0, 0.004, -0.084], [0, -0.012, -0.0845], [0, -0.0255, -0.073], [0, -0.0295, -0.053], [0, -0.0265, -0.033], [0, -0.0155, -0.0205], [0, 0.002, -0.0155]]
  for (let i = 1; i < bow.length; i++) m.beam(i === 3 || i === 4 ? edge : steel, bow[i - 1]!, bow[i]!, 0.0105, 0.0042)
  // ---- the grip: target grips, swelling at the foot, a hand's years of wear on their edges; the straps of the frame between.
  const at = (k: number): readonly [number, number] => [GRIP.top[1] + (GRIP.foot[1] - GRIP.top[1]) * k, GRIP.top[2] + (GRIP.foot[2] - GRIP.top[2]) * k]
  const sections = [[-0.06, 0.0135, 0.021], [0.16, 0.0162, 0.0205], [0.42, 0.0178, 0.0215], [0.72, 0.0192, 0.025], [0.95, 0.0205, 0.029], [1.02, 0.018, 0.026]] as const
  const rings = sections.map(([k, w, d]) => {
    const [y, z] = at(k)
    return Array.from({ length: 8 }, (_, i): V => {
      const a = (tau * (i + 0.5)) / 8
      return [Math.sin(a) * w * 1.06, y + 0.12 * Math.cos(a) * d, z + Math.cos(a) * d]
    })
  })
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < 8; i++) {
    const [p, q] = [rings[j - 1]!, rings[j]!]
    const n = (i + 1) % 8
    const strap = i === 7 || i === 3
    m.quad(strap ? cold : i === 0 || i === 6 ? worn : i === 2 || i === 4 ? grain : j === 3 ? worn : wood, q[i]!, q[n]!, p[n]!, p[i]!)
  }
  const foot = rings.at(-1)!
  for (let i = 1; i < 7; i++) m.tri(grain, foot[0]!, foot[i + 1]!, foot[i]!)
  const body = m.finish(false)
  body.name = 'frame'

  // ---- the hammer: its spur high at the back, cut for a thumb.
  const h = new Cut(press)
  h.surface = tile.enamel
  h.box(steel, 0, 0.018, 0.001, 0.0095, 0.04, 0.0165)
  h.beam(cold, [0, 0.036, 0.002], [0, 0.0475, 0.021], 0.0135, 0.0095)
  h.beam(edge, [0, 0.0475, 0.021], [0, 0.0465, 0.031], 0.0155, 0.0062)
  for (let i = 0; i < 3; i++) h.box(black, 0, 0.0505 - i * 0.0004, 0.0215 + i * 0.0038, 0.0156, 0.0016, 0.0016)
  const hammer = h.finish(false)
  hammer.name = 'hammer'
  hammer.position.set(...HAMMER.at)

  const t = new Cut(press)
  t.surface = tile.enamel
  t.beam(bright, [0, 0, 0], [0, -0.014, -0.0035], 0.0085, 0.005)
  t.beam(edge, [0, -0.013, -0.0035], [0, -0.0285, -0.0005], 0.0085, 0.0045)
  const trigger = t.finish(false)
  trigger.name = 'trigger'
  trigger.position.set(...TRIGGER.at)

  // ---- the crane, the rod, and the cylinder on it with its six.
  const crane = new Group()
  crane.name = 'crane'
  crane.position.set(CRANE.x, CRANE.y, 0)
  const arm = new Cut(press)
  arm.surface = tile.enamel
  arm.box(cold, 0.002, 0.014, -0.0895, 0.0135, 0.034, 0.0065)
  const yoke = arm.finish(false)
  yoke.name = 'yoke'
  const rodCut = new Cut(press)
  rodCut.surface = tile.enamel
  tube(rodCut, (i) => (i < 2 ? bright : edge), 0.0, 0.006 - ROD.long, 0, 0.0036)
  tube(rodCut, () => bright, 0.012 - ROD.long, -ROD.long, 0, 0.0052)
  const rod = rodCut.finish(false)
  rod.name = 'rod'
  const cylinder = new Group()
  cylinder.name = 'cylinder'
  const c = new Cut(press)
  c.surface = tile.enamel
  const { half, radius, ring, chamber } = CYLINDER
  // Twelve sides, every other one a flute cut in its front half.
  const wall = (z: number, cut: number): V[] => Array.from({ length: 12 }, (_, i) => {
    const a = (tau * (i + 0.5)) / 12
    const flute = i % 2 === 0 ? 1 : 1
    const k = radius * flute * (1 - cut * (Math.floor(i / 2) * 2 === i ? 0 : 0))
    return [Math.sin(a) * k, Math.cos(a) * k, z]
  })
  const loops = [wall(half, 0), wall(half - 0.004, 0), wall(-0.004, 0), wall(-half, 0)]
  for (let j = 1; j < loops.length; j++) for (let i = 0; i < 12; i++) {
    const n = (i + 1) % 12
    const [p, q] = [loops[j]!, loops[j - 1]!]
    // The flat between two chambers' flutes is worn bright; the flute itself is the darkest thing on it.
    const flute = i % 2 === 1
    c.surface = j === 1 ? tile.lens : tile.enamel
    c.quad(j === 1 ? faint : flute && j === 3 ? black : j === 3 ? cold : steel, p[n]!, p[i]!, q[i]!, q[n]!)
    c.surface = tile.enamel
  }
  const disc = (z: number, facing: 1 | -1, r2: number, colour: string, x = 0, y = 0, n = 12): void => {
    for (let i = 0; i < n; i++) {
      const p = (k: number): V => [x + Math.sin((tau * k) / n) * r2, y + Math.cos((tau * k) / n) * r2, z]
      if (facing > 0) c.tri(colour, [x, y, z], p(i + 1), p(i))
      else c.tri(colour, [x, y, z], p(i), p(i + 1))
    }
  }
  disc(half, 1, radius * 0.985, cold)
  disc(-half, -1, radius * 0.97, steel)
  disc(half + 0.0008, 1, 0.0075, bright, 0, 0, 6)
  c.surface = tile.lens
  // Each chamber as the eye finds it: a ring, its face, and the primer in the middle. Painted by what is in it.
  const faces: { rim: [number, number]; face: [number, number]; primer: [number, number] }[] = []
  for (let k = 0; k < 6; k++) {
    const a = chamberAt(k)
    const [cx, cy] = [Math.sin(a) * ring, Math.cos(a) * ring]
    const from = c.vertexCount
    disc(half + 0.0012, 1, chamber * 1.16, black, cx, cy, 8)
    const rim = c.vertexCount
    disc(half + 0.0018, 1, chamber * 0.86, black, cx, cy, 8)
    const face = c.vertexCount
    disc(half + 0.0024, 1, chamber * 0.4, black, cx, cy, 6)
    faces.push({ rim: [from, rim], face: [rim, face], primer: [face, c.vertexCount] })
    c.surface = tile.enamel
    disc(-half - 0.0006, -1, chamber * 0.86, black, cx, cy, 8)
    c.surface = tile.lens
  }
  const drum = c.finish(false)
  drum.name = 'drum'
  const paint = drum.geometry.getAttribute('paint') as BufferAttribute
  const INK = {
    // A live one: a bright brass rim, its face a shade down, and a clean pale primer.
    live: ['#c9953f', '#8f6424', '#e9d3a0'],
    // A fired one: brass gone dull and sooty, a black pit where the hammer struck.
    spent: ['#6b5531', '#3f3422', '#050505'],
    empty: ['#2b363c', '#030405', '#030405'],
  } as const
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  let shown = ''
  const place = new Group()
  place.position.set(CYLINDER.at[0] - CRANE.x, CYLINDER.at[1] - CRANE.y, CYLINDER.at[2])
  rod.position.set(0, 0, -half)
  cylinder.add(drum)
  place.add(cylinder, rod)
  crane.add(yoke, place)
  gun.add(body, hammer, trigger, crane)
  return {
    gun, cylinder, crane, hammer, trigger, rod,
    show(chambers) {
      const key = chambers.join()
      if (key === shown) return
      shown = key
      faces.forEach((f, k) => {
        const [rim, face, primer] = INK[chambers[k] ?? 'empty']
        for (const [[a, z], hex] of [[f.rim, rim], [f.face, face], [f.primer, primer]] as const) {
          const [r2, g, b2] = rgb(hex)
          for (let i = a; i < z; i++) paint.setXYZ(i, r2, g, b2)
        }
      })
      paint.needsUpdate = true
    },
  }
}
