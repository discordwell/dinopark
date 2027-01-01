import { Cut, PI, clamp, define, instance, tile, type V } from '../kit.ts'
import type { Light } from '../press.ts'
import { K, keepersOnly, plateOf, streak } from '../keeper.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { Press } from '../ink.ts'
import { LAND } from '../../../../core/data/land.ts'
import { LOW_DOOR, OUTER_DOOR, ROOM_ART } from '../../../../core/data/roomArt.ts'

// The pressure door between a tunnel and the room, +Z to the room: a steel bulkhead with a round-cornered way through,
// its coaming, the leaf behind it with its six dogs and a push plate on either side (R447; till then a wheel), which goes up into the wall over the way once the plate is full of light (`hold` 0 to 1; till 2026-12-23 it swung back along the tunnel, into you). Over it, on the
// room's wall, the pen it leads to: the animal's plate, and room for the pen's name (nameSpots). `open` 0 shut, 1 up.
// R371: he chooses one, so it says what he needs (roomPieces.ts roomDoors; the variant's last digit): the board's lamp burns while they are at home and is dark when they are
// out (1, 3); the strip on the lintel is pale while the door opens, and red (2, 3) with two bolts shot across the leaf once the terminal has taken its current.
const WIDE = 1.16
const HIGH = 2.36
const CUT = 0.34
/** Where his hand has its plate, how far in it goes, and how far up the leaf goes (roomView.ts doorHand). */
const { hub: [HUB, DEEP], off: OFF, sinks: SINKS, rises: RISES } = ROOM_ART.door.plate
/** The plate's lit face, wide and high; and a hand printed on it, the fingers up: a left one's back, for his left is free. */
const [ACROSS, TALL] = [0.34, 0.5]
function handOn(m: Cut, z: number): void {
  m.surface = tile.enamel
  m.panel(K.soot, -0.005, -0.045, z, 0.1, 0.11)
  for (const [x, top] of [[0.036, 0.09], [0.009, 0.115], [-0.018, 0.105], [-0.045, 0.07]] as const) m.panel(K.soot, x, (top + 0.01) / 2, z, 0.02, top - 0.01)
  m.quad(K.soot, [0.104, -0.008, z], [0.092, 0.012, z], [0.045, -0.045, z], [0.045, -0.085, z])
}
/** The way through, from its foot on the left round to its foot on the right; `by` grows it. */
const way = (by: number, z: number): V[] => {
  const [w, h, c] = [WIDE + by, HIGH + by, CUT + by * 0.4]
  return [[-w, 0, z], [-w, h - c, z], [-w + c, h, z], [w - c, h, z], [w, h - c, z], [w, 0, z]]
}
/**
 * 2027-01-01, the one in the wall of a tunnel (variant LOW_DOOR), +Z to the tunnel: as low as that is, in an opening LAND.tunnel.hall to either side (land/place/below.ts withHalls), its rim, its leaf and the plate for a hand all under that ceiling. Till then the tall one stood
 * there behind the wall, its board and its lamp over the ceiling, and one saw concrete.
 */
function low(press: Press): AssetInstance {
  const m = new Cut(press), [w, h, c, half] = [1.02, 1.92, 0.24, LAND.tunnel.hall + 0.06], HAND = LOW_DOOR.plate
  const round = (by: number, z: number): V[] => [[-w - by, 0, z], [-w - by, h + by - c, z], [-w - by + c, h + by, z], [w + by - c, h + by, z], [w + by, h + by - c, z], [w + by, 0, z]]
  const face: V[] = [[-half, 0, 0.05], [-half, h - c, 0.05], [-half, LAND.tunnel.high, 0.05], [half, LAND.tunnel.high, 0.05], [half, h - c, 0.05], [half, 0, 0.05]]
  for (let i = 1; i < 6; i++) {
    const [a, b, d, e] = [round(0.11, 0.05), round(0, 0.16), round(0.11, 0.16), round(0, -0.34)]
    m.surface = tile.armour
    m.quad(K.green, a[i - 1]!, a[i]!, face[i]!, face[i - 1]!)
    m.quad(K.steel, b[i - 1]!, b[i]!, e[i]!, e[i - 1]!)
    // The coaming, proud of the wall, in the ochre of the tall one's.
    m.surface = tile.enamel
    m.quad(K.ochre, b[i - 1]!, b[i]!, d[i]!, d[i - 1]!)
    m.quad(K.iron, d[i - 1]!, d[i]!, a[i]!, a[i - 1]!)
  }
  for (const s of [-1, 1]) m.box(K.iron, s * (half - 0.04), LAND.tunnel.high / 2, 0.07, 0.08, LAND.tunnel.high, 0.08)
  m.box(K.steel, 0, 0.035, 0, 2 * w, 0.07, 0.4)
  const root = m.finish(false), l = new Cut(press), slab = round(-0.02, 0)
  l.surface = tile.armour
  for (let i = 1; i < 5; i++) l.tri(K.steel, slab[0]!, slab[i]!, slab[i + 1]!)
  l.surface = tile.enamel
  for (const y of [0.24, 1.08]) l.box(K.iron, 0, y, 0.02, 2 * w - 0.12, 0.08, 0.04)
  for (const s of [-1, 1]) for (const y of [0.24, 1.08]) l.box(K.ochre, s * (w - 0.2), y, 0.04, 0.2, 0.08, 0.05)
  // The board of the tall one's has no room over this: it is on the leaf, before whoever comes.
  keepersOnly(l, 0, 1.5, 0.03, 1.84, 0.74)
  l.surface = tile.armour
  l.box(K.bright, 0, HAND, 0.02, ACROSS + 0.05, TALL + 0.05, 0.05)
  l.surface = tile.interlock
  l.panel('#5fae94', 0, HAND, 0.05, ACROSS, TALL)
  l.at([0, HAND, 0], 0, () => handOn(l, 0.058))
  const leaf = l.finish(false)
  leaf.position.set(0, 0, -0.12)
  root.add(leaf)
  const a = instance(root, { open: 1, hold: 1 }, (clip, t) => { const k = clip === 'open' ? clamp(t) : 0; leaf.position.y = h * k * k * (3 - 2 * k); leaf.visible = k < 0.99 })
  a.setPose('open', 0)
  return a
}

export default define('keeper.door', (press, variant) => {
  if (variant === LOW_DOOR.variant) return low(press)
  // One over the ground, which leads in to all of it, has the keepers' words on its board, and the small lamp under that (keeper.down) in the place of the strip over it.
  const above = variant === OUTER_DOOR
  const plate = Math.floor(variant / 10) % 10, out = variant % 2 === 1, bolted = variant % 10 >= 2
  const m = new Cut(press)
  const inner = way(0, -0.2)
  const outer: V[] = [[-1.62, 0, -0.2], [-1.62, 2.3, -0.2], [-1.0, 3.02, -0.2], [1.0, 3.02, -0.2], [1.62, 2.3, -0.2], [1.62, 0, -0.2]]
  for (let i = 1; i < 6; i++) {
    m.quad(K.green, inner[i - 1]!, inner[i]!, outer[i]!, outer[i - 1]!)
    // The coaming, proud of the plate both ways, worn bright where shoulders go.
    const [a, b] = [way(0, 0.02), way(0, -0.42)]
    m.quad(i === 1 || i === 5 ? K.bright : K.steel, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
    const [c, d] = [way(0, 0.02), way(0.14, 0.02)]
    m.quad(K.ochre, c[i - 1]!, c[i]!, d[i]!, d[i - 1]!)
    const e = way(0.14, -0.2)
    m.quad(K.iron, d[i - 1]!, d[i]!, e[i]!, e[i - 1]!)
  }
  m.box(K.steel, 0, 0.035, -0.2, 2.4, 0.07, 0.46)
  m.box(K.ochre, 0, 0.073, -0.02, 2.3, 0.006, 0.08)
  // The wall over the bulkhead up to the room's ceiling, and the corners the bulkhead's plate leaves.
  m.surface = tile.cladding
  m.quad(K.concrete, [-1.62, 2.98, -0.02], [1.62, 2.98, -0.02], [1.62, 5, -0.02], [-1.62, 5, -0.02])
  for (const s of [-1, 1]) m.quad(K.concrete, [s * 1.62, 2.2, -0.02], [s * 1.62, 3.0, -0.02], [s * 0.9, 3.0, -0.02], [s * 1.62, 2.2, -0.02])
  m.surface = tile.enamel
  m.box(K.iron, 0, 2.98, 0.02, 3.24, 0.12, 0.1)
  for (const s of [-1, 1]) m.box(K.iron, s * 1.56, 1.5, -0.04, 0.12, 3, 0.2)
  // The pen's board, its own lamp over it.
  m.box(K.soot, 0, 3.8, 0.06, 3.22, 1.16, 0.1)
  m.box(K.green, 0, 3.8, 0.085, 3.12, 1.06, 0.07)
  if (above) keepersOnly(m, 0, 3.8, 0.125, 3, 1.02)
  else {
    plateOf(m, plate, -1.08, 3.8, 0.14, 0.88, out)
    m.box(K.iron, 0, 4.5, 0.2, 2.6, 0.09, 0.3)
    if (!out) m.surface = tile.interlock
    m.box(out ? K.soot : K.amber, 0, 4.43, 0.24, 2.4, 0.06, 0.16)
  }
  m.surface = tile.enamel
  m.box(K.iron, 0, 2.77, 0.03, 1.72, 0.26, 0.12)
  m.surface = bolted ? tile.stop : tile.interlock
  m.box(bolted ? '#ff3a1e' : '#bff5d8', 0, 2.77, 0.075, 1.56, 0.13, 0.05)
  m.surface = tile.armour
  if (bolted) for (const y of [0.82, 1.68]) {
    m.box(K.bright, 0, y, 0.07, 2.9, 0.15, 0.11)
    for (const s of [-1, 1]) m.box(K.iron, s * 1.36, y, 0.06, 0.26, 0.34, 0.2)
  }
  m.surface = tile.enamel
  streak(m, 1.2, 3.2, -0.014, 0.2, 0.9)
  const root = m.finish(false)

  const l = new Cut(press)
  l.surface = tile.armour
  // The leaf in its own frame: its hinge edge at X 0, its face to the room at +Z.
  const slab = way(-0.02, 0).map(([x, y]): [number, number] => [x + WIDE, y + 0.08])
  for (let i = 1; i < 5; i++) {
    l.tri(K.steel, [slab[0]![0], slab[0]![1], 0.06], [slab[i]![0], slab[i]![1], 0.06], [slab[i + 1]![0], slab[i + 1]![1], 0.06])
    l.tri('#5f726e', [slab[0]![0], slab[0]![1], -0.06], [slab[i]![0], slab[i]![1], -0.06], [slab[i + 1]![0], slab[i + 1]![1], -0.06])
  }
  for (let i = 0; i < 6; i++) {
    const [a, b] = [slab[i]!, slab[(i + 1) % 6]!]
    l.quad(K.bright, [a[0], a[1], -0.06], [b[0], b[1], -0.06], [b[0], b[1], 0.06], [a[0], a[1], 0.06])
  }
  l.surface = tile.enamel
  for (const z of [0.085, -0.085]) {
    for (const y of [0.62, 1.86]) l.box(K.iron, 1.1, y, z, 2.0, 0.1, 0.05)
    for (const [x, y] of [[0.24, 1.24], [2.06, 1.24], [2.06, 0.4], [2.06, 2.0], [0.24, 0.4], [0.24, 2.0]] as const) l.box(K.ochre, x, y, z * 1.25, 0.24, 0.09, 0.06)
    for (const s of [-1, 1]) { l.box(K.iron, WIDE + s * 0.23, HUB, z, 0.05, 0.64, 0.06); l.box(K.iron, WIDE, HUB + s * 0.305, z, 0.51, 0.05, 0.06) }
  }
  const leaf = l.finish(false)
  leaf.position.set(-WIDE, 0, -DEEP)
  root.add(leaf)
  // R447: its plate, on the room's side and the tunnel's, in a frame of its own; as he has it in it fills with light from the foot. Red, and it does not fill, once the bolts are home.
  const f = new Cut(press), g = new Cut(press), dim = bolted ? '#8a2a1a' : '#5fae94'
  for (const yaw of [0, PI]) {
    f.at([0, 0, 0], yaw, () => {
      f.surface = tile.armour
      f.box(K.bright, 0, 0, OFF - 0.02, ACROSS + 0.05, TALL + 0.05, 0.04)
      f.surface = bolted ? tile.stop : tile.interlock
      f.panel(dim, 0, 0, OFF + 0.002, ACROSS, TALL)
      handOn(f, OFF + 0.009)
    })
    g.at([0, 0, 0], yaw, () => { g.surface = tile.interlock; g.panel('#d5ffe6', 0, TALL / 2, OFF + 0.005, ACROSS, TALL) })
  }
  const plates = f.finish(false), full = g.finish(false)
  plates.position.set(WIDE, HUB, 0)
  full.position.set(WIDE, HUB - TALL / 2, 0)
  leaf.add(plates, full)
  const a = instance(root, { open: 1, hold: 1 }, (clip, t) => {
    // Slow off its sill, then up, and a hand's breadth of it stays in sight under the lintel: not its plates.
    const k = clip === 'open' ? clamp(t) : 0, light = clip === 'hold' ? clamp(t) : k > 0 ? 1 : 0
    leaf.position.y = RISES * k * k * (3 - 2 * k)
    plates.visible = k < 0.98
    full.visible = plates.visible && light > 0 && !bolted
    // In by `SINKS` within the first sixth of it.
    plates.scale.z = full.scale.z = 1 - (SINKS / OFF) * Math.min(1, 6 * light)
    full.scale.y = Math.max(0.001, light)
  })
  a.setPose('open', 0)
  return a
}, (_clip, _t, variant) => variant === LOW_DOOR.variant || variant === OUTER_DOOR ? [] : [...(variant % 2 === 1 ? [] : [[0, 4.2, 0.9, 3, undefined, 'sodium'] as Light]), ...(variant % 10 >= 2 ? [[0, 2.77, 0.5, -1.4] as Light] : [])])
