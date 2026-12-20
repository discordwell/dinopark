import { Group, InstancedMesh, Matrix4, Mesh } from 'three'
import { getAsset } from '../../../registry.ts'
import { assetSpec, type AssetName } from '../../../../contract/asset-names.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { FB_SPECIES } from '../../../../core/data/frontBack.ts'
import { coatInk, flatCoat, type Coat } from '../coats.ts'
import { natural } from './portraits.ts'
import { exhibitPieces } from '../exhibits.ts'
import { penDisplay } from '../day-pen.ts'
import { Cut, ink, instance, loft, paper, PI, red, sea, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { patch, type Terrain } from './land.ts'

export function kit(name: AssetName, variant = 0) {
  return getAsset(name, assetSpec(name).size, variant, 'builder')
}
export function resident(species: SpeciesId) {
  const name = species === 'tyrannosaurus' ? 'animal.apex' : (`animal.${species}` as const)
  const a = kit(name)
  a.root.scale.setScalar(penDisplay(species, { x: -100, z: -100, span: 200 }, { x: 0, z: 0, facing: 0 }, 200).scale)
  return a
}

// Give the hide the sky-facing facets. The tail and belly hold a dark edge even on lime grass.
// The moving origin is at the feet. Walks have separate footfalls.
export function mark(m: Cut, species: SpeciesId) {
  const runner = species === 'gallimimus',
    hunter = species === 'velociraptor' || species === 'dilophosaurus'
  const bull = species === 'triceratops',
    long = species === 'diplodocus',
    rex = species === 'tyrannosaurus'
  const w = runner || hunter ? 6 : 7.5
  const c = natural[species]
  const head = runner ? 12 : long ? 17 : hunter ? 7 : 9
  const neck = long ? 15 : 7
  loft(
    m,
    [
      [-(long ? 19 : 13), 6, 0.7, 0.7],
      [-5, 6, w * 0.86, 4],
      [1, 6, w, 5.8],
      [5, 6, w * 0.75, 3],
      [neck, head, w * 0.42, 1.6],
      [neck + 3, head, w * 0.55, 1.5],
    ],
    (row, i) => {
      const underside = row === 0 || (i !== 0 && i !== 5)
      m.surface = underside ? tile.enamel : tile.skin
      return underside ? ink : c
    },
    6,
  )
  m.surface = tile.skin
  m.box(c, 0, head, neck + 1, w * 1.5, runner ? 6 : 7, 7)
  if (bull) m.box(c, 0, 7, 5, 12, 8, 2)
  m.surface = tile.enamel
  if (bull) {
    m.box(red, 0, 11, 5, 11, 2, 2)
    for (const s of [-1, 1]) m.beam(paper, [s * 2, 9, 5], [s * 3, 11, 11], 1.8)
  }
  if (species === 'stegosaurus') for (let i = -2; i < 3; i++) m.post(red, 0, 11, i * 2, 1.8, 5, 0.5, 4)
  m.shadowShape((p) => p.disc(ink, 0, 3, 0, w, 7, 6))
  const body = m.finish(),
    root = new Group()
  root.add(body)
  const feet = [-1, 1].map((s) => {
    const f = new Cut(m.press)
    for (const z of hunter || runner || rex ? [0] : [-2.6, 2.6]) f.box(ink, w * s * 0.56, -2, z, 1.7, 4, 2)
    const foot = f.finish(false)
    root.add(foot)
    return foot
  })
  const a = instance(root, { idle: 1, walk: 1 }, (clip, t) => {
    const step = clip === 'walk' ? Math.sin(t * 2 * PI) : 0
    body.position.y = Math.abs(step) * 0.56
    feet.forEach((f, i) => f.position.set(0, 4, (i ? 1 : -1) * step * 2))
  })
  return flatCoat(a, body, c)
}

export const penSide = (species: SpeciesId) => FB_SPECIES[species].side * 24
const paddock = { grass: '#bce958', forest: '#6ebd62', scrub: '#e8b459', beach: '#ffdf99', high: '#bbdbb7' }
export function enclosure(m: Cut, terrain: Terrain, species: SpeciesId, far: boolean, coat: Coat | null, replacement?: Group) {
  const root = new Group(),
    span = penSide(species),
    half = span / 2,
    bays = span / 8
  const gateX = bays % 2 ? 0 : -4
  // The kit's 8 m bays with a single gap, closed gate and viewing arcade.
  const rail = kit('fence.wire', 81).root as Mesh
  const fence = new InstancedMesh(rail.geometry, rail.material, 4 * bays - 1)
  let next = 0
  for (let i = 0; i < bays; i++) {
    const d = i * 8 + 4 - half
    for (const s of [-1, 1]) {
      if (s < 0 || d !== gateX) fence.setMatrixAt(next++, new Matrix4().makeTranslation(d, 0, s * half))
      fence.setMatrixAt(next++, new Matrix4().makeRotationY(PI / 2).setPosition(s * half, 0, d))
    }
  }
  const gate = replacement ?? (() => {
    const a = kit('gate.pen', 1801)
    a.setPose('closed', 0)
    return a.root
  })()
  gate.position.set(gateX, 0, half)
  const platform = kit('platform.viewing')
  platform.root.position.set(gateX + 18, 0, half + 5)
  platform.root.rotation.y = PI
  platform.root.scale.setScalar(1.46)
  root.add(fence, gate, platform.root)
  if (!far) {
    const e = exhibitPieces(species, { x: -half, z: -half, span }, 0)[0]!
    const floor = kit(e.asset, e.variant).root as Mesh
    floor.scale.setScalar(e.scale)
    // Reprint turf and low cover with the zone's soil showing through.
    // Leave the individual's wear, pools and raised furniture intact.
    const paint = floor.geometry.getAttribute('paint')
    const color = parseInt(paddock[terrain].slice(1), 16)
    for (let i = 0; i < paint.count; i++) {
      if (paint.getW(i) !== tile.paddock && paint.getW(i) !== tile.brush) continue
      const w = i < 6 ? 1 : terrain === 'beach' ? 0.78 : 0.52
      paint.setXYZ(
        i,
        paint.getX(i) * (1 - w) + (w * (color >> 16)) / 255,
        paint.getY(i) * (1 - w) + (w * ((color >> 8) & 255)) / 255,
        paint.getZ(i) * (1 - w) + (w * (color & 255)) / 255,
      )
    }
    root.add(floor)
  } else {
    flat(m, paddock[terrain], 0, 0, 0, span, span)
    for (const s of [-1, 1]) m.box(sea, 0, 3, s * half, span, 2, 2)
    for (const s of [-1, 1]) m.box(sea, s * half, 3, 0, 2, 2, span)
  }
  for (let i = 0; i < 5; i++) {
    m.at(
      [(i - 2) * span * 0.176, 0.02, -half + 11 + 6 * (i % 2)],
      i * 2,
      () => patch(m, terrain, i, far),
      terrain === 'forest' ? 0.69 : 0.51,
    )
  }
  if (terrain === 'forest' || terrain === 'high') {
    for (const x of [-half + 9, half - 9]) m.at([x, 0, -3], x, () => patch(m, terrain, 3, far), 0.54)
  }
  if (far && !coat) {
    for (let i = -2; i <= 2; i++) m.box(i % 2 ? paper : red, gateX + 18 + i * 5, 10, half + 5, 5, 1.5, 9)
  }
  if (far && coat) {
    // Keep the front canopy. Raise the swatch above the back rail,
    // facing the fixed camera, so a passing resident stays in view.
    for (let i = -1; i <= 1; i++) m.box(i ? red : paper, gateX + 18 + i * 8, 10, half + 5, 8, 1.5, 9)
    m.at([-half * 0.53, 36, -half * 0.53], PI / 4, () => {
      m.panel(ink, 0, 0, 0, 76, 51)
      m.tri(ink, [-15, -24, 0], [0, -39, 0], [15, -24, 0])
      m.surface = tile.skin
      m.panel(coatInk[coat], 4, 0, 1, 52, 34)
      m.surface = tile.enamel
      // Repeat the light glint on the painted head.
      m.quad(paper, [-34, 0, 2], [-24, -15, 2], [-14, 0, 2], [-24, 15, 2])
    })
  }
  m.shadowShape((p) => p.disc(ink, 0, 7, -half + 10, half * 0.84, 7, 8))
  const dress = m.finish()
  root.add(dress)
  if (far && coat) dress.userData.skin = parseInt(coatInk[coat].slice(1), 16)
  return instance(root)
}
