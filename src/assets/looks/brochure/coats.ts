import { Mesh } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { tile } from './ink.ts'

// Display inks, in the same order as the six tins in FB_PLAYERS.
export const coatInk = {
  sand: '#ffb98b', rust: '#ff383e', moss: '#a1ef24',
  slate: '#a292ff', ochre: '#ffd211', ash: '#edf7ff',
} as const
export type Coat = keyof typeof coatInk
const tins = Object.keys(coatInk) as Coat[]
const first = 100
const nightPaint = first + tile.pelt
export const nightDye = `coat>=${nightPaint} && coat<${nightPaint + tins.length}`

// On tiny cuts a single block of colour has to survive reduction. Use
// the guest shirt channel so mixed tins can still share one instance batch.
const flat = new WeakMap<AssetInstance, { part: Mesh; original: string }>()
export function flatCoat(asset: AssetInstance, part: Mesh, original: string) {
  flat.set(asset, { part, original })
  part.userData.skin = parseInt(original.slice(1), 16)
  return asset
}

/**
 * Apply on creation or a change of coat, before batching. All exhibit
 * cuts are unlabelled. U is zero by day and pelt by night, even on the
 * one-mesh distant cut. Leave V for the prone finish and RGB for warning
 * displays. The fourth paint component still identifies bone and eyes.
 */
export function setCoat(animal: AssetInstance, coat?: Coat | null) {
  const index = coat == null ? -1 : tins.indexOf(coat)
  const swatch = flat.get(animal)
  if (swatch) {
    const { part, original } = swatch
    const colour = parseInt((index < 0 ? original : coatInk[tins[index]!]).slice(1), 16)
    if (part.userData.skin === colour) return
    part.userData.skin = colour
    // The standalone source must also draw correctly without instancing.
    const paint = part.geometry.getAttribute('paint')
    for (let i = 0; i < paint.count; i++) {
      if (paint.getW(i) === tile.skin) paint.setXYZ(i, (colour >> 16) / 255, ((colour >> 8) & 255) / 255, (colour & 255) / 255)
    }
    paint.needsUpdate = true
    return
  }
  animal.root.traverse(part => {
    if (!(part instanceof Mesh)) return
    const uv = part.geometry.getAttribute('uv')
    if (!uv) return
    const u = uv.getX(0)
    const night = u === tile.pelt || u >= nightPaint
    const code = (night ? tile.pelt : 0) + (index < 0 ? 0 : first + index)
    if (u === code) return
    for (let i = 0; i < uv.count; i++) uv.setX(i, code)
    uv.needsUpdate = true
  })
}

const inks = tins.map(name => {
  const hex = parseInt(coatInk[name].slice(1), 16)
  return 'vec3(' + [16, 8, 0].map(k => (((hex >> k) & 255) / 255).toFixed(4)).join(',') + ')'
})

// Tint per vertex, including the original markings in three values.
// In the dark feed the result back through the normal living ink.
export const paintedHide = `
  #ifdef NIGHT
    float code=uv.x-${nightPaint}.;
  #else
    float code=uv.x-${first}.;
  #endif
  if(code>=0. && code<${inks.length}.) {
    if(ink.w!=${tile.tooth}. && ink.w!=${tile.pin}. && ink.w!=${tile.flushed}.) {
      const vec3 tins[${inks.length}]=vec3[${inks.length}](${inks.join(',')});
      vec3 colour=tins[int(code)];
      float l=dot(ink.rgb, vec3(.29,.59,.12));
      ink.rgb=l<.3 ? colour*(.22+.98*l) : l<.65 ? colour : mix(colour,vec3(1.),.62);
    }
  }
`
