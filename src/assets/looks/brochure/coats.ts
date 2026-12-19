import { Mesh, type Object3D } from 'three'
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

// A sign's coloured inlay is a single run of vertices on the board.
// Keep the ink outline, enamel, letters and separate award flash untouched.
export const signInlays = new WeakMap<Object3D, readonly [start: number, end: number]>()

/**
 * Apply on creation or a change of coat, before batching. All exhibit
 * cuts are unlabelled. U is zero by day and pelt by night, even on the
 * one-mesh distant cut. Leave V for the prone finish and RGB for warning
 * displays. The fourth paint component still identifies bone and eyes.
 */
export function setCoat(animal: AssetInstance, coat?: Coat | null) {
  const index = coat == null ? -1 : tins.indexOf(coat)
  const inlay = signInlays.get(animal.root)
  animal.root.traverse(part => {
    if (inlay && part !== animal.root) return
    if (!(part instanceof Mesh)) return
    const uv = part.geometry.getAttribute('uv')
    if (!uv) return
    const start = inlay?.[0] ?? 0
    const end = inlay?.[1] ?? uv.count
    const u = uv.getX(start)
    const night = u === tile.pelt || u >= nightPaint
    const code = (night ? tile.pelt : 0) + (index < 0 ? 0 : first + index)
    if (u === code) return
    for (let i = start; i < end; i++) uv.setX(i, code)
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
