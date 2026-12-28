/**
 * The head the front car of his coaster wears at night (R326): the animal he chose by day, in its coat. A hunter's is the night's own (src/game/horror/skull.ts), its jaws open, so that what comes out of
 * the dark over the lamps is what else comes out of it; any other is the day's, its bright paint gone. Whose it is, is a statue's variant (garden/index.ts).
 */
import { Group, Mesh, Vector3, type BufferAttribute } from 'three'
import { getAsset } from '../../assets/registry.ts'
import { setCoat } from '../../assets/looks/brochure/coats.ts'
import { headPiece } from '../../assets/looks/brochure/coaster/head.ts'
import { coaster } from '../../assets/looks/brochure/coaster/index.ts'
import { define } from '../../assets/looks/brochure/definition.ts'
import { readStatue } from '../../assets/looks/brochure/garden/index.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import type { LitDef } from '../../assets/looks/brochure/lights.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { COASTER_STANDS as K } from '../../core/data/ownNight.ts'
import { SEAT_NIGHT } from '../../core/data/seat.ts'
import { SPECIES } from '../../core/data/species.ts'
import { jaws } from '../horror/skull.ts'

const HUNTERS: ReadonlySet<SpeciesId> = new Set(['velociraptor', 'dilophosaurus', 'tyrannosaurus'])
/** How much larger than life a hunter's stands on the bow; how far its jaws hang; where its hinge is over the car; and how much lighter it is than theirs. */
const HEAD = { times: 2.15, gape: 0.5, up: 1.36, ahead: 0.42, nods: 0.1, lighter: 1.75 }

export const nightHead: LitDef = define('coaster.head', (press, variant) => {
  const { species, coat } = readStatue(variant), root = new Group(), neck = new Group()
  if (HUNTERS.has(species)) {
    const { head, jaw } = jaws(press, species === 'tyrannosaurus', species === 'dilophosaurus', press.traits)
    jaw.rotation.x = HEAD.gape
    head.scale.setScalar(HEAD.times)
    head.position.set(0, HEAD.up, HEAD.ahead)
    head.rotation.x = HEAD.nods
    // A cast of it, painted: lighter than the hide it was taken from, or the one lamp under it shows nothing.
    for (const part of [head, jaw]) {
      const paint = part.geometry.getAttribute('paint') as BufferAttribute
      for (let i = 0; i < paint.count; i++) paint.setXYZ(i, Math.min(1, paint.getX(i) * HEAD.lighter), Math.min(1, paint.getY(i) * HEAD.lighter), Math.min(1, paint.getZ(i) * HEAD.lighter))
    }
    setCoat({ root: head }, coat)
    // The neck it is set on, sunk in the bonnet.
    const m = new Cut(press)
    m.lathe((_, j) => (j === 0 ? '#1d2626' : '#33403f'), [[0.62, 0.52, 0.5, 0, 0.1], [0.95, 0.4, 0.42, 0, 0.12], [HEAD.up + 0.1, 0.3, 0.34, 0, HEAD.ahead - 0.18]], 9)
    neck.add(m.finish())
    root.add(head, neck)
  } else {
    const { asset } = SPECIES[species], geometry = headPiece(getAsset(asset, assetSpec(asset).size, 0, 'breach', press.traits), coat)
    if (geometry !== null) {
      const paint = geometry.getAttribute('paint') as BufferAttribute
      for (let i = 0; i < paint.count; i++) {
        const [r, g, b] = [paint.getX(i), paint.getY(i), paint.getZ(i)], grey = 0.3 * r + 0.59 * g + 0.11 * b
        paint.setXYZ(i, (r * 0.55 + grey * 0.45) * 0.6, (g * 0.55 + grey * 0.45) * 0.6, (b * 0.55 + grey * 0.45) * 0.6)
      }
      const worn = new Mesh(geometry, press.stock)
      worn.scale.setScalar(K.art)
      worn.position.set(coaster.nose[0] * K.art, coaster.nose[1] * K.art, coaster.nose[2] * K.art)
      root.add(worn)
    }
  }
  // R438: on his coaster (`lower`) it lies on the low bow, no higher than who sits behind it looks over at the rails, as by day (R405); on the high land's cabin (R402) it stands as it was made.
  const worn = new Group(), laid = laidLow(root, neck, HUNTERS.has(species) ? LOW.hunter : LOW.other)
  worn.add(root)
  return instance(worn, { lower: 1 }, (clip) => {
    const low = clip === 'lower'
    neck.visible = !low
    root.scale.setScalar(low ? laid.scale : 1)
    root.position.set(0, low ? laid.y : 0, low ? laid.z : 0)
  })
})

/** His eyes in the car (SEAT_NIGHT.eye) and how steeply under them all of the head stays, a slope; how much smaller it is there, and where its back lies, metres ahead of the car's middle. */
const LOW = { under: 0.29, back: 0.78, hunter: 0.52, other: 0.5 } as const
/** How a head has to lie for every point of it to be under that slope. */
function laidLow(root: Group, neck: Group, scale: number): { readonly scale: number; readonly y: number; readonly z: number } {
  const at = new Vector3(), points: (readonly [number, number])[] = []
  root.updateMatrixWorld(true)
  for (const part of root.children) if (part !== neck) part.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const p = o.geometry.getAttribute('position') as BufferAttribute
    for (let i = 0; i < p.count; i++) { at.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); points.push([at.y * scale, at.z * scale]) }
  })
  if (points.length === 0) return { scale, y: 0, z: 0 }
  const back = Math.min(...points.map(([, z]) => z)), z = LOW.back - back
  return { scale, z, y: Math.min(...points.map(([y, q]) => SEAT_NIGHT.eye.up - LOW.under * (q + z + SEAT_NIGHT.eye.back) - y)) }
}
