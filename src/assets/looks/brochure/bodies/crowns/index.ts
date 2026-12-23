/**
 * What an animal of its own has that its kind has not: a crown grown where the kind has none, and a mother's red throat. What
 * a kind has by nature (a triceratops's shield and horns, a stegosaurus's plates, a dilophosaurus's sails, a raptor's quills,
 * a tyrannosaur's brow) its own file makes larger, by `taller`.
 */
import type { SpeciesId } from '../../../../../contract/park.ts'
import type { Crown, Look as Traits } from '../../../../../core/data/genes.ts'
import { gold, paper, red, type Cut } from '../../ink.ts'
import { throat } from '../throat.ts'
import { crest, frill, horns, plates, ruff, type Back, type Skull, type Throat } from './shapes.ts'

const OWN: Partial<Record<SpeciesId, readonly Crown[]>> = {
  triceratops: ['frill', 'horns'], stegosaurus: ['plates'], dilophosaurus: ['crest', 'frill'], velociraptor: ['crest'], tyrannosaurus: ['horns'],
}
/** It has this crown by nature, so it is never grown on it a second time. */
export const ownCrown = (kind: SpeciesId, what: Crown): boolean => OWN[kind]?.includes(what) ?? false
/** How many copies it has of a crown its kind has by nature: 0 the usual size. */
export const taller = (t: Traits | undefined, what: Crown): 0 | 1 | 2 => t?.crowns.find((c) => c.what === what)?.n ?? 0

/** Each kind's skull in the space of its head piece (assets/animal.*.ts; the hunters' in runners.ts `face`). */
export const SKULLS: Record<SpeciesId, Skull> = {
  gallimimus: { w: 0.19, top: 0.235, brow: 0.12, nape: -0.13, back: 0.17, dark: '#39233c', main: '#ff5323', light: paper, horns: 'back' },
  stegosaurus: { w: 0.36, top: 0.39, brow: 0.36, nape: -0.16, back: 0.29, dark: '#663569', main: red, light: gold, great: 1.15, horns: 'forward' },
  triceratops: { w: 0.62, top: 0.67, brow: 0.62, nape: -0.05, back: 0.72, dark: '#17575c', main: '#fa5334', light: gold, great: 0.86, horns: 'forward' },
  diplodocus: { w: 0.48, top: 0.5, brow: 0.56, nape: -0.18, back: 0.42, dark: '#29428a', main: '#ff8a1f', light: gold, great: 1.45, horns: 'back' },
  dilophosaurus: { w: 0.19, top: 0.2, brow: 0.12, nape: -0.1, back: 0.16, dark: '#231e37', main: '#14bdc4', light: gold, horns: 'back' },
  velociraptor: { w: 0.19, top: 0.205, brow: 0.12, nape: -0.1, back: 0.16, dark: '#231e37', main: '#ff793a', light: gold, horns: 'back' },
  tyrannosaurus: { w: 0.78, top: 0.85, brow: 0.62, nape: -0.32, back: 0.56, dark: '#3f293d', main: red, light: gold, horns: 'back' },
}

/** Its back, in the space of its trunk and tail pieces. */
const BACKS: Record<SpeciesId, Back> = {
  gallimimus: { trunk: [[0.56, 0.42], [0.2, 0.46], [-0.16, 0.45], [-0.52, 0.34]], tail: [[-0.32, 0.2], [-0.78, 0.13]], size: 0.4, wide: 0.78 },
  stegosaurus: { trunk: [], tail: [], size: 0, wide: 1 },
  triceratops: { trunk: [[1.0, 0.94], [0.5, 1.05], [-0.02, 1.12], [-0.56, 1.14], [-1.1, 1.02], [-1.6, 0.76]], tail: [[-0.3, 0.42], [-0.84, 0.16], [-1.36, -0.16]], size: 0.72, wide: 0.86 },
  diplodocus: { trunk: [[2.5, 0.84], [1.7, 1.02], [0.9, 1.32], [0.05, 1.58], [-0.8, 1.76], [-1.65, 1.82], [-2.5, 1.62], [-3.3, 1.14]], tail: [[-0.7, 0.98], [-1.55, 0.82], [-2.4, 0.67], [-3.2, 0.54], [-4.0, 0.42]], size: 0.8, wide: 0.62 },
  dilophosaurus: { trunk: [[0.56, 0.32], [0.3, 0.3], [0.04, 0.29], [-0.22, 0.26]], tail: [[-0.14, 0.17], [-0.44, 0.16]], size: 0.32, wide: 0.72 },
  velociraptor: { trunk: [[0.5, 0.25], [0.25, 0.25], [0, 0.25], [-0.25, 0.24]], tail: [[-0.1, 0.13], [-0.4, 0.12]], size: 0.31, wide: 0.72 },
  tyrannosaurus: { trunk: [[1.9, 4.65], [1.4, 4.52], [0.85, 4.6], [0.25, 4.66], [-0.35, 4.62], [-0.95, 4.48], [-1.5, 4.24]], tail: [[-0.25, 0.7], [-0.85, 0.52], [-1.45, 0.34], [-2.05, 0.16]], size: 0.86, wide: 0.76 },
}

/** Its neck, in the space of the piece the neck is part of: its own of a plant-eater, the trunk of a hunter. */
const NECKS: Record<SpeciesId, Throat> = {
  gallimimus: { rings: [{ at: [0, 0.98, 0.37], w: 0.14, h: 0.15 }, { at: [0, 0.78, 0.33], w: 0.14, h: 0.14 }, { at: [0, 0.56, 0.33], w: 0.15, h: 0.16 }], back: [0, -1, -0.28], up: [0, 0, -1], long: 0.42 },
  stegosaurus: { rings: [{ at: [0, -0.24, 1.14], w: 0.31, h: 0.31 }, { at: [0, -0.18, 0.78], w: 0.37, h: 0.38 }, { at: [0, -0.1, 0.42], w: 0.43, h: 0.44 }], back: [0, 0.18, -1], up: [0, 1, 0], long: 0.86 },
  triceratops: { rings: [{ at: [0, 0.04, 0.44], w: 0.78, h: 0.74 }, { at: [0, 0.03, 0.16], w: 0.93, h: 0.93 }, { at: [0, 0.02, -0.14], w: 1.0, h: 1.05 }], back: [0, 0.1, -1], up: [0, 1, 0], long: 1.15 },
  diplodocus: { rings: [{ at: [0, 0, 8.74], w: 0.32, h: 0.34 }, { at: [0, 0, 8.1], w: 0.34, h: 0.36 }, { at: [0, 0, 7.4], w: 0.37, h: 0.39 }], back: [0, 0, -1], up: [0, 1, 0], long: 1.25 },
  dilophosaurus: { rings: [{ at: [0, 0.32, 0.86], w: 0.155, h: 0.18 }, { at: [0, 0.23, 0.76], w: 0.165, h: 0.21 }, { at: [0, 0.1, 0.62], w: 0.2, h: 0.24 }], back: [0, -0.2, -1], up: [0, 0.94, -0.34], long: 0.36 },
  velociraptor: { rings: [{ at: [0, 0.37, 0.9], w: 0.128, h: 0.15 }, { at: [0, 0.29, 0.78], w: 0.132, h: 0.18 }, { at: [0, 0.16, 0.67], w: 0.16, h: 0.19 }], back: [0, -0.2, -1], up: [0, 0.94, -0.34], long: 0.36 },
  tyrannosaurus: { rings: [{ at: [0, 4.42, 2.78], w: 0.62, h: 0.76 }, { at: [0, 4.2, 2.4], w: 0.75, h: 0.92 }, { at: [0, 3.86, 2.0], w: 0.78, h: 0.98 }], back: [0, -0.3, -1], up: [0, 0.94, -0.34], long: 1.35 },
}

interface Pieces { readonly head: Cut; readonly neck: Cut; readonly trunk: Cut; readonly tail: Cut }
export function grown(press: Cut['press'], kind: SpeciesId, on: Pieces): void {
  const t = press.traits
  if (!t) return
  const cuts = new Set([on.head, on.neck, on.trunk, on.tail]), first = new Map([...cuts].map((m) => [m, m.vertexCount])), k = SKULLS[kind]
  for (const { what, n } of t.crowns) {
    if (ownCrown(kind, what)) continue
    if (what === 'crest') crest(on.head, k, n)
    else if (what === 'horns') horns(on.head, k, n)
    else if (what === 'frill') frill(on.head, k, n)
    else if (what === 'plates') plates(on.trunk, on.tail, BACKS[kind], k, n)
    else ruff(on.neck, NECKS[kind], k, n)
  }
  for (const m of cuts) m.crowned = [first.get(m)!, m.vertexCount]
  throat(on.neck, t, kind)
}

/**
 * A young one's (areas/hatchery.ts): the same crowns, small, on the one small body all kinds have in the nursery. What its
 * kind has by nature it has already; bred for more of it, the young one shows that too.
 */
export function little(t: Traits | undefined, kind: SpeciesId, on: { readonly head: Cut; readonly trunk: Cut; readonly tail: Cut }, poll: number, reach: number, necked: boolean): void {
  const k: Skull = { ...SKULLS[kind], w: 0.15, top: 0.18, brow: 0.08, nape: -0.09, back: 0.1, great: 1 }
  for (const { what, n } of t?.crowns ?? []) {
    if (what === 'crest') crest(on.head, { ...k, great: 0.6 }, n)
    else if (what === 'horns') horns(on.head, { ...k, great: 0.5 }, n)
    else if (what === 'frill') frill(on.head, { ...k, great: 0.68 }, n)
    else if (what === 'plates') plates(on.trunk, on.tail, { trunk: [[0.1, 0.18], [-0.02, 0.21], [-0.14, 0.22], [-0.25, 0.19]], tail: [[-0.1, 0.1], [-0.2, 0.09]], size: kind === 'stegosaurus' ? 0.24 : 0.17, wide: 0.8 }, k, n)
    // On a neck of its own it lies down the neck; on the rest, whose head sits on the shoulders, it stands round those.
    else if (necked) ruff(on.trunk, { rings: [{ at: [0, poll * 0.76, reach - 0.058], w: 0.112, h: 0.11 }, { at: [0, poll * 0.54, reach - 0.068], w: 0.102, h: 0.118 }, { at: [0, poll * 0.3, reach - 0.085], w: 0.128, h: 0.134 }], back: [0, -1, -0.35], up: [0, 0, -1], long: 0.2 }, k, n)
    else ruff(on.trunk, { rings: [{ at: [0, 0.04, 0.17], w: 0.17, h: 0.17 }, { at: [0, 0.03, 0.12], w: 0.2, h: 0.2 }, { at: [0, 0.02, 0.06], w: 0.225, h: 0.225 }], back: [0, 0, -1], up: [0, 1, 0], long: 0.2 }, k, n)
  }
}
