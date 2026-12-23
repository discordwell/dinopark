/**
 * What an animal of its own wears on its hide (docs/design/11 section 4; docs/design/round-13/bodies.md): stripes, spots, a
 * dark back or a mask, a red throat, a belly that shines. Each is worked out for every printed point from where that point
 * lies on the animal with its spine pulled straight, so a pattern runs on over neck, trunk and tail, never swims as it
 * walks, and is the same one in the plan's one-piece cut and on the night's body.
 *
 * `pelt`, per corner: xyz across, up and along the straightened body, in half-widths of its trunk with 0 at the middle of
 * its back; w what is printed there (`WEAR`), 0 for nothing. One facet wears one thing.
 */
import { BufferAttribute, type Mesh } from 'three'
import type { Look as Traits } from '../../../../core/data/genes.ts'
import type { Press } from '../ink.ts'

export const WEAR = { none: 0, stripes: 1, spots: 2, back: 3, dark: 4, throat: 5, shines: 6, crown: 7 } as const
export type Wear = (typeof WEAR)[keyof typeof WEAR]

export interface Piece {
  readonly mesh: Mesh
  readonly where: 'trunk' | 'neck' | 'tail' | 'head' | 'leg' | 'foot'
  /** Metres along the spine at which its own zero is. */
  readonly from: number
  /** Cut lying along the spine; upright, as a bird's neck; or a leg, which is as a thin tail to a pattern: bars close round it. */
  readonly cut?: 'along' | 'upright' | 'limb'
  /** Metres to one of its own units, where it is drawn stretched. */
  readonly metres?: number
}
/** Metres along the spine: its trunk's half-width, where its tail begins, its shoulders, and the eyes on its head. */
export interface Span { readonly unit: number; readonly rump: number; readonly withers: number; readonly eyes: number }

/** The marking an animal wears all over, if it does. */
export const allOver = (t: Traits | undefined): Traits['markings'][number]['what'] | null => t?.markings.find((m) => m.n === 2)?.what ?? null

/**
 * An ink of a kind's own cut, or the plain one an animal of its own wears there instead: a kind's bands would be read as
 * a marking. The tail is always plain, for that is where one copy shows; the rest is where a marking lies all over it.
 */
export const plain = (press: Press, at: 'tail' | 'all', natural: string, instead: string): string =>
  press.traits && (at === 'tail' || allOver(press.traits) !== null) ? instead : natural

/** What a facet wears, by where its middle is: `c` how far up its side (1 the spine, -1 the belly), `s` how far along in metres. */
function wears(t: Traits, { where }: Piece, span: Span, c: number, s: number): Wear {
  const { unit, rump, withers, eyes } = span
  if (t.throat && (where === 'neck' || where === 'trunk' || where === 'head') && c < (t.throat === 2 ? -0.3 : -0.62) && s > withers - (t.throat === 2 ? 0.55 : -0.1) * unit && s < eyes) return WEAR.throat
  const limb = where === 'leg' || where === 'foot'
  if (t.glow && !limb && where !== 'head' && c < (t.glow === 2 ? -0.42 : -0.72)) return WEAR.shines
  for (const [i, { what, n }] of t.markings.entries()) {
    if (what === 'mask') {
      if (where === 'head' && (n === 2 || Math.abs(s - eyes) < 0.42 * unit)) return WEAR.dark
      if (n === 2 && (where === 'foot' || (where === 'tail' && s < rump - 2.2 * unit))) return WEAR.dark
      continue
    }
    const all = n === 2 && where !== 'foot'
    // One copy is on the tail; of two different ones the second is over the shoulders.
    const little = i === 0 ? where === 'tail' || (what === 'back' && where === 'trunk' && s < rump + 0.9 * unit) : (where === 'trunk' || where === 'neck') && Math.abs(s - withers) < 0.75 * unit
    if (!all && !little) continue
    if (limb && what === 'back') continue
    return WEAR[what]
  }
  return WEAR.none
}

/** Lays an animal's markings on its pieces, once, as it is made. */
export function dress(traits: Traits, span: Span, pieces: readonly Piece[]): void {
  for (const piece of pieces) {
    const { geometry } = piece.mesh, { from, cut = 'along', metres = 1 } = piece
    const raw = geometry.userData.pelt as number[] | undefined
    if (!raw) continue
    delete geometry.userData.pelt
    const n = raw.length / 3, out = new Float32Array(n * 4)
    // What has been grown on it is all of its second colour, whichever way its facets face (coats.ts).
    const [first, last] = (geometry.userData.crowned as readonly [number, number] | undefined) ?? [0, 0]
    for (let i = first; i < last; i++) out[4 * i + 3] = WEAR.crown
    const onHide = (i: number): boolean => i < n && (raw[3 * i] !== 0 || raw[3 * i + 1] !== 0 || raw[3 * i + 2] !== 0)
    // Two facets at a time: hide is cut in squares, and what is worn changes at a square's edge and not across it.
    for (let f = 0; f < n; f += onHide(f) ? 6 : 3) {
      if (!onHide(f)) continue
      let c = 0, s = 0
      const at = [0, 1, 2, 3, 4, 5].map((j) => {
        const [x, y, along] = [raw[3 * (f + j)]!, raw[3 * (f + j) + 1]!, raw[3 * (f + j) + 2]!]
        const up = cut === 'along' ? y : -y, r = Math.hypot(x, up)
        c += up / (r || 1) / 6
        s += (along + from) / 6
        const thin = cut === 'limb' ? (0.3 * span.unit) / (r || 1) : 1
        return [x * thin, up * thin, along * metres + from] as const
      })
      const w = wears(traits, piece, span, c, s)
      at.forEach((p, j) => { for (let k = 0; k < 3; k++) out[4 * (f + j) + k] = p[k]! / span.unit; out[4 * (f + j) + 3] = w })
    }
    geometry.setAttribute('pelt', new BufferAttribute(out, 4))
  }
}

/**
 * GLSL: how much of the wear `kind` covers a point `h` of the straightened body, 0 to 1, its edge as sharp as the picture
 * allows. `worn` puts it on a colour. Shared by the day's press (press.ts) and the night's hide (src/game/horror/hide.ts).
 */
export const markGLSL = `
float peltHash(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float peltMark(vec3 h, int kind){
  float r=length(h.xy), c=h.y/max(r,.001), side=h.x<0.?1.:0.;
  float d, soft;
  if(kind==${WEAR.stripes}) {
    // Bars that lean back as they come down, no two of a length; where the body is thin they close into rings.
    float ring=smoothstep(.62,.34,r);
    float u=h.z*1.15+.19*sin(h.z*1.9)-.17*(1.-c)*(1.-ring)+.06*sin(7.*c+4.*side);
    float bar=floor(u), reach=mix(mix(-.8,.12,peltHash(bar+.31*side)),-3.,ring);
    d=.29*smoothstep(reach,reach+.95,c)-abs(fract(u)-.5);
    if(d<-.45) d=-.45;
    soft=fwidth(u);
  } else if(kind==${WEAR.spots}) {
    vec3 q=h*2.15;
    q.z+=.5*mod(floor(q.x)+floor(q.y),2.);
    vec3 cell=floor(q), at=q-cell-.5;
    float k=dot(cell,vec3(1.,57.,113.));
    at-=.24*(vec3(peltHash(k),peltHash(k+17.),peltHash(k+41.))-.5);
    d=(.37+.05*peltHash(k+5.))*smoothstep(-.75,-.35,c)-length(at);
    soft=max(max(fwidth(h.x),fwidth(h.y)),fwidth(h.z))*2.15;
  } else if(kind==${WEAR.back}) {
    // A saddle with a scalloped hem.
    d=c-(.3+.2*abs(2.*fract(h.z*.95+.2)-1.));
    soft=fwidth(c);
  } else return kind==${WEAR.dark} ? 1. : 0.;
  soft=clamp(soft,.002,.5);
  return smoothstep(-soft*.6,soft*.6,d);
}
// The dark a marking is printed in: the coat's own, gone deep.
vec3 peltDark(vec3 coat){ return mix(vec3(.105,.085,.175),coat,.17); }
`
