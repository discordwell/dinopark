// The hatchery's pieces (data/areas.ts HEART.hatchery): long thatched houses of nests, a round glasshouse for the eggs,
// the nursery yard, a feed silo like a great speckled egg; the eggs, and the young. Front to +Z, as hearts.ts draws.
import { Group, type Object3D } from 'three'
import type { AssetInstance } from '../../../../contract/assets.ts'
import { assetSpec } from '../../../../contract/asset-names.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { SPECIES } from '../../../../core/data/species.ts'
import { getAsset } from '../../../registry.ts'
import { Cut, blue, cream, glass, gold, green, ink, lime, mint, paper, PI, red, sea, tau, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { flag } from '../island/arrival.ts'
import { natural } from '../island/portraits.ts'

const thatch = '#e9ab3a', thatch2 = '#d9942c', ridge = '#a8622a', post = '#8a4a2b', straw = '#f3c85b', lamp = '#ff8a2a', glow = '#ffd98a', earth = '#dcb878', shell = '#fff1cf', plum = '#ac44b7'

/** A round nest of straw with eggs in it. */
function nest(m: Cut, x: number, z: number, r: number, eggs: readonly string[]) {
  m.lathe((i, j) => (j === 0 ? '#b9792c' : i % 2 ? straw : '#dfa83f'), [[0, r * 1.05, r * 1.05, x, z], [r * 0.42, r * 1.12, r * 1.12, x, z], [r * 0.6, r * 0.82, r * 0.82, x, z]], 10, false)
  m.disc('#b98032', x, r * 0.34, z, r * 0.84, r * 0.84, 10)
  eggs.forEach((c, i) => {
    const a = (tau * i) / eggs.length + 0.5, d = eggs.length > 1 ? r * 0.38 : 0
    shape(m, c, x + d * Math.sin(a), r * 0.3, z + d * Math.cos(a), r * 0.36)
  })
}
/** An egg's own outline, `s` its half width, standing on y. */
function shape(m: Cut, c: string | ((i: number, j: number) => string), x: number, y: number, z: number, s: number, n = 8) {
  m.lathe(c, ([[0, 0.45], [0.35, 0.86], [0.95, 1], [1.65, 0.82], [2.25, 0.48], [2.62, 0.1]] as const).map(([h, w]) => [y + h * s, w * s, w * s, x, z]), n)
}

/** Seven bays under one round thatched back, each open to the front on its nest and its lamp. */
export function nestHouse(m: Cut) {
  flat(m, earth, 0, 0.02, 0, 143, 47)
  flat(m, '#efd6a0', 0, 0.05, 20, 140, 6)
  m.box(cream, 0, 1.2, -1, 136, 2.4, 33)
  // The back: a half barrel, higher than it is deep, from the back wall over the ridge and down to the lintel.
  const arch: V[] = [[0, 2, -18.5], [0, 10, -18.5], [0, 17, -13], [0, 21.4, -5], [0, 21.4, 2], [0, 17.5, 10], [0, 12.6, 14.5]]
  const bays = 7, wide = 19
  for (let b = 0; b < bays; b++) {
    const x0 = (b - bays / 2) * wide, x1 = x0 + wide
    for (let j = 1; j < arch.length; j++) {
      const a = arch[j - 1]!, c = arch[j]!
      const inks = j === 1 ? cream : j === arch.length - 1 ? thatch2 : (b + j) % 2 ? thatch : '#f0b94a'
      m.quad(inks, [x0, a[1], a[2]], [x0, c[1], c[2]], [x1, c[1], c[2]], [x1, a[1], a[2]])
    }
    // Under the lintel: a dark warm room, a nest forward of it, a lamp hung low.
    const x = x0 + wide / 2
    m.quad('#5b2f22', [x0, 2.4, 2], [x1, 2.4, 2], [x1, 12.6, 6], [x0, 12.6, 6])
    m.quad('#8f4f2c', [x0, 2.45, 2], [x0, 2.45, 15.5], [x1, 2.45, 15.5], [x1, 2.45, 2])
    m.at([x, 2.4, 9], 0, () => nest(m, 0, 0, 6.2, b % 3 === 1 ? [shell, '#cfeee6', shell] : b % 3 === 2 ? [shell, '#f6c9b3'] : ['#d9c5f2', shell, shell]))
    m.beam(ink, [x, 12.4, 12.4], [x, 10.6, 12.8], 0.4)
    m.lathe(lamp, [[8.9, 2.7, 2.7, x, 12.8], [10.8, 0.7, 0.7, x, 12.8]], 8)
    m.disc(glow, x, 8.85, 12.8, 2.4, 2.4, 8)
  }
  const end = (bays * wide) / 2
  for (const s of [-1, 1]) {
    // The gables, cream with a round door big enough for a mother.
    for (let j = 1; j < arch.length - 1; j++) { const a = arch[j]!, c = arch[j + 1]!; const o: V = [s * end, 2, 0], p: V = [s * end, a[1], a[2]], q: V = [s * end, c[1], c[2]]; if (s > 0) m.tri(cream, o, q, p); else m.tri(cream, o, p, q) }
    const e = [s * end, 2, 0] as V
    if (s > 0) { m.tri(cream, e, [s * end, 10, -18.5], [s * end, 2, -18.5]); m.tri(cream, e, [s * end, 2, 14.5], [s * end, 12.6, 14.5]) } else { m.tri(cream, e, [s * end, 2, -18.5], [s * end, 10, -18.5]); m.tri(cream, e, [s * end, 12.6, 14.5], [s * end, 2, 14.5]) }
    m.at([s * (end + 0.5), 8, -2], (s * PI) / 2, () => { round(m, plum, 0, 0, 0, 6.4); round(m, '#5b2f22', 0, 0, 0.3, 5.1) })
    m.box(ridge, s * end, 21.8, -1.5, 2.6, 2.2, 10)
  }
  // Ridge cap, bound at each bay, a vent on every other one with the lamps' light in it.
  m.box(ridge, 0, 22.2, -1.5, bays * wide + 5, 1.6, 5)
  for (let b = 0; b <= bays; b++) {
    const x = (b - bays / 2) * wide
    m.post(post, x, 7, 15, 0.9, 14, 0.8, 6)
    for (let j = 2; j < arch.length; j++) { const a = arch[j - 1]!, c = arch[j]!; m.beam(ridge, [x, a[1] + 0.3, a[2]], [x, c[1] + 0.3, c[2]], 1.1) }
  }
  for (const b of [1, 3, 5]) { const x = (b - 3) * wide; m.box(cream, x, 24, -1.5, 9, 3, 6); m.box(glow, x, 24, 1.6, 7, 1.8, 0.3); m.box(plum, x, 26, -1.5, 11, 1.2, 8) }
  m.shadowShape((p) => p.box(ink, 0, 11, -2, bays * wide, 22, 30))
}

/** A flat round of `r` standing up, facing +Z. */
function round(m: Cut, c: string, x: number, y: number, z: number, r: number, n = 12) {
  for (let i = 0; i < n; i++) { const a = (tau * i) / n, b = (tau * (i + 1)) / n; m.tri(c, [x, y, z], [x + r * Math.cos(a), y + r * Math.sin(a), z], [x + r * Math.cos(b), y + r * Math.sin(b), z]) }
}

/** Where the eggs lie in the incubator hall, in its own metres, and how high the straw stands. */
export const EGG_TABLES: readonly (readonly [number, number])[] = [[-17, 11], [0, 11], [17, 11], [-17, -9], [0, -9], [17, -9]]
export const TABLE_HIGH = 7

/** The incubator hall: a twelve-sided glasshouse, its crown open over six tables under six lamps. */
export function incubator(m: Cut) {
  flat(m, earth, 0, 0.02, 0, 71, 71)
  m.disc('#efd6a0', 0, 0.05, 0, 35, 35, 24)
  m.disc('#c98a4f', 0, 0.4, 0, 31, 31, 12)
  const n = 12, r = 32
  const at = (i: number, k: number, y: number): V => [Math.sin((tau * (i + 0.5)) / n) * k, y, Math.cos((tau * (i + 0.5)) / n) * k]
  for (let i = 0; i < n; i++) {
    const front = Math.cos((tau * (i + 1)) / n) > 0.9 || Math.sin((tau * (i + 1)) / n) > 0.9
    // Low cream wall, tall panes behind, low ones before, so the camera looks in over them.
    const back = Math.sin((tau * (i + 1)) / n) + Math.cos((tau * (i + 1)) / n) < -0.2
    m.quad(cream, at(i, r, 0), at(i + 1, r, 0), at(i + 1, r, 3.4), at(i, r, 3.4))
    m.quad('#d9b98a', at(i + 1, r - 1, 0), at(i, r - 1, 0), at(i, r - 1, 3.4), at(i + 1, r - 1, 3.4))
    if (back) { m.quad(mint, at(i + 1, r - 0.5, 3.4), at(i, r - 0.5, 3.4), at(i, r - 0.5, 14), at(i + 1, r - 0.5, 14)); m.quad(i % 2 ? '#7fd9d6' : '#a9efe7', at(i + 1, r - 0.5, 14), at(i, r - 0.5, 14), at(i, 17, 22), at(i + 1, 17, 22)) }
    const a = at(i, r, 0), b = at(i, r, 14), c = at(i, 17, 22)
    m.beam(front ? paper : paper, a, b, 1.3); m.beam(paper, b, c, 1.2)
    m.beam(plum, at(i, r, 14), at(i + 1, r, 14), 1.5); m.beam(plum, at(i, 17, 22), at(i + 1, 17, 22), 1.7)
  }
  for (const [x, z] of EGG_TABLES) {
    m.post('#8a4a2b', x, TABLE_HIGH / 2 - 0.8, z, 1.4, TABLE_HIGH - 1.6, 1.4, 6)
    m.lathe((i, j) => (j === 0 ? '#8a4a2b' : i % 2 ? straw : '#dfa83f'), [[TABLE_HIGH - 1.9, 5.4, 5.4, x, z], [TABLE_HIGH - 0.6, 6.4, 6.4, x, z], [TABLE_HIGH + 0.9, 6, 6, x, z]], 10, false)
    m.disc('#c98f3a', x, TABLE_HIGH, z, 5.6, 5.6, 10)
    // The lamp stands off to the back on its arm: the egg is seen past it.
    const lx = x - 5, lz = z - 5
    m.beam(ink, [lx - 2, 0, lz - 2], [lx - 2, 18, lz - 2], 0.7); m.beam(ink, [lx - 2, 18, lz - 2], [lx + 1, 18, lz + 1], 0.7)
    m.lathe(lamp, [[14.6, 4, 4, lx + 1.6, lz + 1.6], [17.6, 1, 1, lx + 1.6, lz + 1.6]], 8)
    m.disc(glow, lx + 1.6, 14.5, lz + 1.6, 3.6, 3.6, 8)
  }
  // The door, and an egg over it.
  m.box(plum, 0, 6, r - 0.6, 11, 12, 2); m.box('#5b2f22', 0, 5, r + 0.5, 8, 10, 0.6)
  shape(m, shell, 0, 12, r, 3)
  for (const [x, y] of [[-1.2, 15], [1, 17], [0.6, 14]] as const) round(m, plum, x, y, r + 3, 0.7, 6)
  flag(m, -16, 22, -16, plum); flag(m, 16, 22, -16, gold)
  m.shadowShape((p) => p.disc(ink, 0, 13, 0, 32, 32, 12))
}

/** The nursery yard: a low rail with the guests' step all round, a pond, a hut with a round door, a ball, bowls. */
export function nursery(m: Cut) {
  flat(m, '#efd6a0', 0, 0.02, 0, 119, 95)
  flat(m, '#8ed657', 0, 0.05, 0, 110, 86)
  m.disc('#e6c98a', 0, 0.08, 0, 48, 36, 26, 0.12)
  m.disc('#9add62', 0, 0.1, 0, 27, 17, 20, 0.2)
  for (let i = 0; i < 7; i++) m.disc(i % 2 ? '#b9ea74' : '#7cc94c', ((i * 41) % 90) - 45, 0.12, ((i * 29) % 66) - 33, 5 + (i % 3) * 2, 3.4, 8, 0.3)
  // Rail and kerb.
  const w = 56, d = 44
  for (const [ax, az, bx, bz] of [[-w, -d, w, -d], [w, -d, w, d], [w, d, -w, d], [-w, d, -w, -d]] as const) {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 9.4)
    for (let i = 0; i < n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; m.box(paper, x, 1.7, z, 1.3, 3.4, 1.3); shape(m, i % 2 ? plum : gold, x, 3.2, z, 0.95, 6) }
    for (const y of [1.2, 2.6]) m.beam(paper, [ax, y, az], [bx, y, bz], 0.8)
  }
  // The pond, a hand deep.
  m.disc(cream, 24, 0.14, 21, 17, 10.4, 16, 0.1); m.disc(blue, 24, 0.2, 21, 14.6, 8.4, 16, 0.1); m.disc('#7be6e2', 21, 0.26, 20, 8, 3.6, 10, 0.1)
  for (const s of [-1, 1]) m.disc(paper, 26 + s * 4, 0.3, 24 - s * 2, 2.4, 0.6, 6)
  // The sleeping hut: half an egg laid in the ground, a round door to the yard.
  m.at([-38, 0, -27], 0.5, () => {
    m.lathe((i, j) => (j > 1 ? shell : i % 3 ? shell : '#f4d9a8'), [[0, 13, 13], [5, 13.2, 13.2], [9.6, 9.6, 9.6], [12.4, 4.6, 4.6], [13.4, 0.4, 0.4]], 12)
    for (const [a, y, r, q] of [[2.2, 7, 1.8, 12.2], [3.4, 4, 2.2, 13.4], [4.5, 8, 1.5, 11.2], [1.5, 3.6, 1.6, 13.4], [5.3, 4, 1.8, 13.4]] as const) m.at([Math.sin(a) * q, y, Math.cos(a) * q], a, () => round(m, plum, 0, 0, 0, r, 8), 1, 0, -0.35)
    round(m, ridge, 0, 4.2, 13.5, 5.2); round(m, '#5b2f22', 0, 4.2, 13.8, 4.1)
    m.box(straw, 0, 0.4, 17, 9, 0.8, 5)
  })
  // The ball, logs to climb, a row of small bowls.
  m.at([37, 0, -22], 0, () => m.lathe((i) => ([red, paper, blue, paper, gold, paper])[i % 6]!, [[0, 1.5, 1.5], [1.6, 4.6, 4.6], [5, 6.2, 6.2], [8.4, 4.6, 4.6], [10, 1.5, 1.5]], 12))
  m.beam('#a4552d', [-6, 1.6, 4], [10, 1.6, -3], 3.2); m.beam('#c98a4f', [6, 1.4, 5], [14, 4.2, -2], 2.6)
  for (let i = 0; i < 6; i++) { const x = -44 + i * 6.4; m.post(i % 2 ? red : sea, x, 0.7, 37, 2, 1.4, 2.4, 8); m.disc(['#7a4a24', lime][i % 2]!, x, 1.5, 37, 1.9, 1.9, 8) }
  // Bunting along the guests' side from the halt.
  for (const s of [-1, 1]) m.beam(ink, [-w - 0.4, 0, s * 40], [-w - 0.4, 15, s * 40], 0.8)
  for (let i = 0; i < 12; i++) { const z = -38 + i * 6.6, y = 14.4 - Math.sin((PI * (i + 0.5)) / 12) * 4.6; const c = [red, gold, plum, blue][i % 4]!; m.tri(c, [-w - 0.4, y, z - 2.6], [-w - 0.4, y, z + 2.6], [-w - 0.4, y - 4.6, z]); m.tri(c, [-w - 0.4, y, z + 2.6], [-w - 0.4, y, z - 2.6], [-w - 0.4, y - 4.6, z]) }
  m.shadowShape((p) => { p.disc(ink, -38, 6, -27, 13, 13, 10); p.disc(ink, 37, 5, -22, 6, 6, 8); for (const s of [-1, 1]) { p.box(ink, 0, 1.4, s * d, 2 * w, 1.6, 0.8); p.box(ink, s * w, 1.4, 0, 0.8, 1.6, 2 * d) } })
}

/** The feed silo: a great speckled egg in a cradle, a ladder up it and a chute out of its foot. */
export function silo(m: Cut) {
  flat(m, earth, 0, 0.02, 0, 47, 47)
  m.disc('#efd6a0', 0, 0.05, 0, 22, 22, 18)
  for (let i = 0; i < 6; i++) { const [s, c] = [Math.sin((tau * (i + 0.5)) / 6), Math.cos((tau * (i + 0.5)) / 6)]; m.beam(post, [s * 18, 0, c * 18], [s * 12.6, 15, c * 12.6], 2.2) }
  m.lathe(ridge, [[13, 14, 14], [15.4, 15.6, 15.6]], 14, false)
  shape(m, (i, j) => (j === 0 ? '#e8cf9c' : (i + j) % 5 === 0 ? '#fae3b4' : shell), 0, 8, 0, 14.6, 14)
  m.lathe(plum, [[14.8, 15.9, 15.9], [16.6, 16.1, 16.1]], 14, false)
  const speck = (a: number, y: number, r: number) => {
    // On the shell's side at that height.
    const k = (y - 8) / 14.6, w = k < 0.35 ? 0.45 + (0.41 * k) / 0.35 : k < 0.95 ? 0.86 + (0.14 * (k - 0.35)) / 0.6 : k < 1.65 ? 1 - (0.18 * (k - 0.95)) / 0.7 : 0.82 - (0.34 * (k - 1.65)) / 0.6
    m.at([Math.sin(a) * w * 14.8, y, Math.cos(a) * w * 14.8], a, () => round(m, plum, 0, 0, 0, r, 7), 1, 0, -Math.max(0, (k - 0.95) * 0.75))
  }
  for (const [a, y, r] of [[0.35, 22, 2.6], [1.3, 28, 3], [0.8, 36, 2.1], [2, 21, 2], [-0.4, 31, 2.4], [1.9, 36, 2], [-0.7, 21, 1.8], [0.9, 25, 1.4], [2.7, 29, 2.4], [-1.6, 27, 2.6], [3.5, 23, 2.4], [-2.4, 34, 2.2]] as const) speck(a, y, r)
  m.box(ridge, 0, 46.4, 0, 6, 1.4, 6); m.box(ink, 0, 47.6, 0, 1, 2, 1)
  // Ladder up the south-east, chute out to the lane.
  for (const s of [-1, 1]) m.beam(ink, [12 + s * 1.6, 0, 17 - s * 1.6], [10 + s * 1.6, 30, 13 - s * 1.6], 0.6)
  for (let i = 0; i < 9; i++) { const k = i / 9; m.beam(gold, [13.6 - 2 * k, 2 + 27 * k, 15.4 - 4 * k], [10.4 - 2 * k, 2 + 27 * k, 18.6 - 4 * k], 0.6) }
  m.beam(sea, [0, 13, 0], [-15, 3, 13], 4.4); m.box(straw, -17, 1.6, 15, 9, 3.2, 8); m.box('#c98f26', -17, 0.6, 15, 10, 1.2, 9)
  m.shadowShape((p) => { p.lathe(ink, [[8, 7, 7], [22, 14.6, 14.6], [36, 12, 12], [46, 1, 1]], 10); for (const s of [-1, 1]) p.box(ink, s * 13, 7, s * 6, 3, 14, 3) })
}

/** An egg five metres tall, in its kind's hide with cream specks. */
export function egg(m: Cut, species: SpeciesId, coat?: string) {
  const c = coat ?? natural[species]
  shape(m, (i, j) => (j === 2 && i % 2 ? c : j === 3 && i % 3 === 0 ? c : j === 1 && i % 3 === 1 ? c : shell), 0, 0, 0, 1.9, 9)
}

// What a hatchling's body is, next to its parent's: the parent's own cut with the head of a puppy. `head` is on top of the neck's scale.
const small: Readonly<Record<SpeciesId, { readonly head: number; readonly neck: number; readonly tail: number; readonly body: V }>> = {
  gallimimus: { head: 1.9, neck: 0.8, tail: 0.6, body: [1.35, 1.15, 1] },
  stegosaurus: { head: 2, neck: 0.9, tail: 0.65, body: [1.25, 0.95, 0.9] },
  triceratops: { head: 1.45, neck: 0.95, tail: 0.6, body: [1.25, 1.05, 0.9] },
  diplodocus: { head: 2.6, neck: 0.55, tail: 0.5, body: [1.35, 1.1, 0.9] },
  dilophosaurus: { head: 1.5, neck: 1, tail: 0.65, body: [1.3, 1.1, 0.95] },
  velociraptor: { head: 1.5, neck: 1, tail: 0.65, body: [1.3, 1.1, 0.95] },
  tyrannosaurus: { head: 1.35, neck: 1, tail: 0.55, body: [1.25, 1.05, 0.9] },
}

/** A young one, one unit long at full size: its parent's own body with short tail, short neck, round belly and a big head. */
export function hatchling(species: SpeciesId): AssetInstance {
  const name = SPECIES[species].asset, k = small[species]
  const a = getAsset(name, assetSpec(name).size, 0, 'builder')
  const parts: Record<string, Object3D> = {}
  a.root.traverse((o) => { if (o.name) parts[o.name] = o })
  const head = parts.head ?? parts.skull, neck = parts.neck
  neck?.scale.setScalar(k.neck)
  head?.scale.setScalar(k.head / (neck ? k.neck : 1))
  parts.tail?.scale.set(1, 1, k.tail)
  const root = new Group(), long = assetSpec(name).size[2] * (species === 'diplodocus' ? 0.62 : 0.86)
  a.root.scale.set(k.body[0] / long, k.body[1] / long, k.body[2] / long)
  root.add(a.root)
  const as: Readonly<Record<string, string>> = { idle: 'idle', walk: 'walk', call: 'roar', eat: 'eat' }
  const clip = (c: string): string => { const to = as[c] ?? 'idle'; return a.clips.includes(to) ? to : a.clips.includes('warn') ? 'warn' : 'idle' }
  return { root, clips: Object.keys(as), clipLength: (c) => a.clipLength(clip(c)), setPose: (c, t) => a.setPose(clip(c), t), dispose: () => a.dispose() }
}
export { green, glass }
