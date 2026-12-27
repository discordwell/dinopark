import type { EntityView } from '../../../contract/view.ts'
import { random } from './ink.ts'

const n = 256
export const apron = 12
export const soil = { meadow: 0, seed: 1, scrub: 2, shell: 3, ochre: 4 }

// Three small engravings occupying the same square, one per colour channel.
// A pair of opposed blades, the split leaf of the scrub and a broken shell.
// The light and dark halves meet along a fold. A mip can average a whole
// stamp without averaging two neighbouring soil colours together.
function stamps() {
  const pixels = new Uint8Array(n * n * 4).fill(128)
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = soil.shell
  if (typeof document === 'undefined') return pixels
  const c = document.createElement('canvas')
  c.width = c.height = n
  const pen = c.getContext('2d')!
  const cuts = [
    ['M-10 2L-6 0L0 0L-5 -8L2 -4L3 -12L6 -3L11 -5L6 2L1 4Z', 'M0 0L3 -12L4 -1L11 -5L5 2Z'],
    ['M-14 2L-4 -3L2 0L-3 -11L3 -9L6 -2L14 -3L10 3L3 5Z', 'M-12 1L-4 -3L2 0L-3 -11L4 -3L3 2L14 -3L7 3Z'],
    ['M-10 1L-6 -3L1 -5L7 -2L8 1L3 4L-4 4ZM11 5L15 4L14 7Z', 'M-9 1L-4 -3L2 -4L5 -1L1 2ZM11 4L15 3L14 5Z'],
  ]
  for (const [k, paths] of cuts.entries()) {
    const r = random(212)
    pen.fillStyle = '#808080'
    pen.fillRect(0, 0, n, n)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        pen.save()
        pen.translate(64 * i + 18 + 28 * r(), 64 * j + 15 + 31 * r())
        const s = 0.57 + 0.53 * r()
        pen.scale(r() > 0.5 ? s : -s, s)
        pen.rotate(0.91 * (r() - 0.5))
        for (let h = 0; h < 2; h++) {
          pen.fillStyle = h ? '#eeeeee' : '#222222'
          const dash = h ? 'M-10 0L2 -3L9 0L-1 1Z' : 'M-9 0L7 -1L4 2L-2 3Z'
          pen.fill(new Path2D((i + j * 3) % 3 === 1 ? dash : paths[h]!))
        }
        pen.restore()
      }
    const channel = pen.getImageData(0, 0, n, n).data
    for (let i = 0; i < pixels.length; i += 4) pixels[i + k] = channel[i]!
  }
  return pixels
}
const marks = stamps()

// A material index at each half-cell corner. Paint the strongest territory
// first by distance, independently of entity order. No influence value gets
// printed. Twelve spare nodes on each side continue the tiles onto the beach.
export function groundFields(width: number, depth: number, entities: readonly EntityView[]) {
  const w = 24 * width,
    d = 24 * depth
  const data = marks.slice()
  const priority = new Uint8Array(n * n)
  for (let j = 0; j <= Math.min(n - 1, 2 * (depth + apron)); j++)
    for (let i = 0; i <= Math.min(n - 1, 2 * (width + apron)); i++) {
      const x = i - apron,
        z = j - apron
      const bank = Math.min(x, z, width * 2 - x, depth * 2 - z)
      const rain =
        Math.sin(0.29 * x + 0.42 * z) + 0.67 * Math.cos(0.49 * x - 0.28 * z) + 0.36 * Math.sin(0.67 * z + 0.83 * x)
      const heat = Math.cos(0.46 * x - 0.24 * z) + 0.78 * Math.sin(0.31 * z + 0.25 * x) + 0.26 * Math.sin(0.82 * z)
      const tide = 0.56 + 0.69 * Math.sin(0.48 * x + 0.31 * z) + 0.74 * Math.cos(0.34 * x - 0.59 * z)
      const green = rain > 0.42 ? soil.seed : heat < -0.55 ? soil.scrub : soil.meadow
      const kind = bank < Math.min(1.35, 3.4 * tide) - 2.4 ? soil.shell : green
      data[(i + n * j) * 4 + 3] = kind
    }
  for (const { asset, at } of entities) {
    const rank = asset === 'ground.forest' ? 3 : asset === 'ground.water' ? 2 : asset === 'ground.ridge' ? 1 : 0
    if (!rank) continue
    const i = Math.round(at.x / 12) + apron,
      j = Math.round(at.z / 12) + apron
    for (let u = -3; u <= 3; u++)
      for (let v = -3; v <= 3; v++) {
        const k = i + u + n * (j + v)
        const reach = rank === 3 ? 2.47 : rank === 2 ? 1.72 : 1.82
        const edge = 0.34 * Math.sin(0.76 * (i + u) + 1.29 * (j + v))
        if (priority[k]! >= rank || u * u + v * v > (reach + edge) ** 2) continue
        priority[k] = rank
        data[k * 4 + 3] = rank === 3 ? soil.scrub : rank === 2 ? soil.shell : soil.ochre
      }
  }
  return { data, width: n, height: n, w, d }
}

/** What a cell of the island is: its square's own ground, and what lies on it. */
export type IsleCell = 'shore' | 'meadow' | 'plain' | 'high' | 'forest'
/**
 * The same for the whole island in one sheet (R449): `wide` by `deep` cells of 24 m, each with the ground of its square and what lies on it, so that wild land and every zone are printed
 * on one ground. A plain is dry grass; rock and wood have the darker one, with the green showing through on the rock; the shore has the shell of the beach. 120 by 80 cells fill the sheet.
 */
export function isleFields(wide: number, deep: number, groundAt: (x: number, y: number) => IsleCell | null, lies: (x: number, y: number) => 'open' | 'forest' | 'water' | 'ridge') {
  const plain = groundFields(wide, deep, []), { data } = plain
  const at = (i: number, j: number): number => (i + apron + n * (j + apron)) * 4 + 3
  const inside = (i: number, j: number): boolean => i + apron >= 0 && i + apron < n && j + apron >= 0 && j + apron < n
  for (let j = 0; j <= 2 * deep; j++) for (let i = 0; i <= 2 * wide; i++) {
    if (!inside(i, j)) continue
    // The edge between two squares' grounds wanders as a field's does.
    const x = Math.floor(i / 2 + 1.1 * Math.sin(0.31 * i + 0.47 * j)), y = Math.floor(j / 2 + 1.1 * Math.cos(0.43 * i - 0.29 * j))
    const g = groundAt(Math.max(0, Math.min(wide - 1, x)), Math.max(0, Math.min(deep - 1, y))), k = at(i, j), was = data[k]!
    data[k] = g === null || was === soil.shell ? soil.shell
      : g === 'plain' ? (was === soil.meadow ? soil.ochre : was === soil.seed ? soil.scrub : soil.ochre)
      : g === 'high' ? (was === soil.meadow ? soil.scrub : was === soil.seed ? soil.meadow : was)
      : g === 'forest' ? (was === soil.seed ? soil.meadow : soil.scrub)
      : g === 'shore' ? (was === soil.scrub ? soil.shell : was) : was
  }
  const rank = { open: 0, ridge: 1, water: 2, forest: 3 } as const, over = new Uint8Array(n * n)
  for (let y = 0; y < deep; y++) for (let x = 0; x < wide; x++) {
    const what = lies(x, y), r = rank[what]
    if (r === 0 || groundAt(x, y) === null) continue
    const i = 2 * x + 1, j = 2 * y + 1
    for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) {
      if (!inside(i + u, j + v)) continue
      const k = at(i + u, j + v), reach = r === 3 ? 2.47 : r === 2 ? 1.72 : 1.82, edge = 0.34 * Math.sin(0.76 * (i + u + apron) + 1.29 * (j + v + apron))
      if (over[(k - 3) / 4]! >= r || u * u + v * v > (reach + edge) ** 2) continue
      over[(k - 3) / 4] = r
      data[k] = r === 3 ? soil.scrub : r === 2 ? soil.shell : soil.ochre
    }
  }
  return plain
}

// Compare the four corners by coverage, gathering equal colours together.
// A straight edge spans like neighbours, an isolated corner gets a bevel.
// Sharp cuts and a narrow sunlit hem survive down to the map. No filtering
// of categorical indices, including when this is the held print.
export const fieldsGLSL = `
  uniform vec2 site;
  #ifndef NIGHT
    uniform vec2 origin;
  #endif
  float plot(ivec2 p) {
    #ifdef NIGHT
      p=clamp(p,ivec2(0),ivec2(127));
    #else
      p=clamp(p+${apron},ivec2(0),ivec2(255));
    #endif
    return floor(texelFetch(lawn,p,0).a*255.+.5);
  }
  vec3 ground(vec2 p) {
    #ifndef NIGHT
      p+=origin;
    #endif
    // Shallow bends break long straight boundaries, retaining the same
    // cut and the same unfaded colour on either side at every distance.
    vec2 q=(p+1.58*sin(p.yx*.21+.065*p.xy)+.73*sin(p.xy*.38-.29*p.yx))/12.;
    ivec2 cell=ivec2(floor(q));
    vec2 f=fract(q);
    vec4 plots=vec4(plot(cell),plot(cell+ivec2(1,0)),plot(cell+ivec2(0,1)),plot(cell+1));
    vec4 w=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(1.-f.yy,f.yy);
    vec4 cover=vec4(
      dot(w,vec4(equal(plots,plots.xxxx))),dot(w,vec4(equal(plots,plots.yyyy))),
      dot(w,vec4(equal(plots,plots.zzzz))),dot(w,vec4(equal(plots,plots.wwww))));
    float best=max(max(cover.x,cover.y),max(cover.z,cover.w));
    float kind=cover.x==best?plots.x:cover.y==best?plots.y:cover.z==best?plots.z:plots.w;
    vec3 c=kind==0.?vec3(.49,.80,.45):kind==1.?vec3(.65,.846,.397):
           kind==2.?vec3(.321,.754,.519):kind==3.?vec3(.99,.868,.583):vec3(.904,.681,.345);
    #ifdef NIGHT
      return c;
    #else
      vec2 uv=p/24.;
      vec3 detail=texture2D(lawn,uv).rgb-.502;
      float stamp=kind<2.?detail.r:kind==2.?detail.g:detail.b;
      vec2 t=floor(uv);
      float tile=fract(.351*t.x+.723*t.y+.173*t.x*t.y)-.5;
      float rim=best<.556?.056:best<.60?-.028:0.;
      return c+vec3(.27,.21,.165)*stamp+tile*.043+rim*vec3(1.,.93,.51);
    #endif
  }
`
