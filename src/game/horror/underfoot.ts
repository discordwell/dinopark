/**
 * What lies under his feet by night (outside look at 336, row 3: "the ground is one stretched smear"): asphalt with its cracks, wheel marks and puddles, gravel, trodden earth with its ruts and stones, and grass that stands. The
 * last pass (storm.ts, dark.ts) reads it once for every point of the ground. By the design model's hand (gpt-6.3-astra), chosen by the picture over two others.
 *
 * The drawings use metres, with a power-of-two wrap at the edges.
 */
import * as T from 'three'
import { random } from '../../assets/looks/brochure/ink.ts'

const N = 1024
const span = 8
const scale = N / span
const f = (n: number): string => n.toFixed(4)
const clamp = (v: number): number => Math.max(0, Math.min(1, v))
const index = (x: number, y: number): number => (y & (N - 1)) * N + (x & (N - 1))

/** Add a band of variation to a repeating field. The last interval goes back to the first knot. */
function grain(next: () => number, field: Float32Array, cells: number, amount: number): void {
  const knots = Float32Array.from({ length: cells * cells }, () => (next() - 0.5) * amount)
  const weight = (x: number): number => x * x * (3 - 2 * x)
  const line = new Float32Array(cells + 1)
  for (let y = 0; y < N; ++y) {
    const v = y * cells / N, j = Math.floor(v), t = weight(v - j)
    for (let i = 0; i < cells; ++i) line[i] = knots[j * cells + i]! * (1 - t) + knots[((j + 1) % cells) * cells + i]! * t
    line[cells] = line[0]!
    for (let x = 0; x < N; ++x) {
      const u = x * cells / N, i = Math.floor(u), s = weight(u - i)
      field[y * N + x]! += line[i]! * (1 - s) + line[i + 1]! * s
    }
  }
}

/** Follow a fracture. The thin branches start at kinks, taper and break up into the aggregate. */
function fractures(next: () => number, tar: Float32Array, chips: Float32Array): void {
  const cut = (x: number, y: number, heading: number, length: number, width: number, forks: number): void => {
    let course = heading
    for (let left = length; left > 0;) {
      const step = 0.025 + 0.091 * next(), angle = course + (next() - 0.5) * 1.35
      const dx = Math.cos(angle) * step * scale, dy = Math.sin(angle) * step * scale
      const r = width * scale * (0.32 + 0.39 * next()) * Math.min(1, left / (0.26 * length))
      const reach = r * 3 + 2
      for (let j = Math.floor(y + Math.min(0, dy) - reach); j <= y + Math.max(0, dy) + reach; j++) {
        for (let i = Math.floor(x + Math.min(0, dx) - reach); i <= x + Math.max(0, dx) + reach; i++) {
          const t = clamp(((i - x) * dx + (j - y) * dy) / (dx * dx + dy * dy))
          const a = i - x - dx * t, b = j - y - dy * t, k = index(i, j)
          const d = Math.sqrt(a * a + b * b) - r + 2.8 * chips[k]!
          if (d < 0.6) tar[k] = Math.min(tar[k]!, 0.025 + Math.max(0, d) * 0.29)
          else if (d < 1.9 && b + a * 0.5 < 0 && tar[k]! > 0.28) tar[k] = Math.max(tar[k]!, 0.77 + chips[k]!)
          else if (d < r + 1.5) tar[k] = Math.min(tar[k]!, 0.26 + 0.08 * d + chips[k]!)
        }
      }
      x += dx
      y += dy
      left -= step
      course += (next() - 0.5) * 0.72 + 0.16 * (heading - course)
      if (forks && next() < 0.092) cut(x, y, angle + (next() < 0.5 ? -1 : 1) * 1.15, 0.12 + next() * length * 0.42, width * 0.65, forks - 1)
    }
  }
  for (let n = 0; n < 39; n++) {
    cut(N * next(), N * next(), next() * 6.28, 0.6 + next() * 2.7, 0.024 + next() * 0.025, 2)
  }
}

/** Chipped pebbles, each with a split face, a pale shoulder and the dark print it makes in the mud. */
function stones(next: () => number, bed: Float32Array, count: number, min: number, max: number): void {
  for (let n = 0; n < count; n++) {
    const x = next() * N, y = next() * N, a = next() * Math.PI, c = Math.cos(a), s = Math.sin(a)
    const r = (min + (max - min) * next() ** 2) * 0.5 * scale, narrow = 1 + next() * 0.9
    const cut = 0.94 + next() * 0.55, face = next() - 0.5, grey = 0.30 + next() * 0.56
    for (let j = Math.floor(y - r * 1.4); j <= y + r * 1.7; j++) {
      for (let i = Math.floor(x - r * 1.4); i <= x + r * 1.6; i++) {
        const dx = (i - x) / r, dy = (j - y) / r, k = index(i, j)
        const u = dx * c + dy * s, v = (dy * c - dx * s) * narrow
        const d = Math.max(Math.abs(u), Math.abs(v), Math.abs(u + v) / cut, Math.abs(u - v) * 0.72)
        const light = -dy * 0.78 - dx * 0.43
        if (d < 0.94) {
          bed[k] = grey * ((light > face + u * 0.35 ? 1.16 : 0.64) + 0.44 * light) + (d > 0.62 && light > 0.36 ? 0.29 : 0)
        } else if (d + 0.28 * light < 1.14) bed[k]! *= 0.26
      }
    }
  }
}

/** A run of rain cuts away one lip and leaves lighter grit on the other. Read vertically on the bank. */
function gullies(next: () => number, cut: Float32Array, chips: Float32Array): void {
  for (let n = 0; n < 178; ++n) {
    const y = Math.floor(next() * N), length = scale * (0.34 + next() * 2.4)
    let x = next() * N, drift = 0
    const width = scale * (0.018 + 0.055 * next()), side = next() < 0.5 ? -1 : 1
    for (let j = 0; j < length; ++j) {
      drift = drift * 0.94 + (next() - 0.5) * 0.14
      x += drift
      const strength = Math.min(1, j * 7 / length, (1 - j / length) * 5)
      for (let i = Math.floor(x - width * 3); i < x + width * 3; ++i) {
        const k = index(i, y + j), d = (side * (i - x) / width + chips[k]!) / (0.5 + strength * 0.5)
        cut[k]! += strength * (0.37 * clamp(1 - Math.abs(d - 1.21) * 1.85) - 0.52 * clamp(1.18 - Math.abs(d)))
      }
    }
  }
}

/**
 * The grass stands in rows, seen from the side: upright sheets of blades, `apart` metres from one to the next both ways of the land, so that whichever way he looks he looks at some of them. `long`: metres of a row its picture
 * holds; `rows`: so many different ones over each other in it; `high`: metres of a row's height, of which the longest blades take the most. Far off only every second row is looked at, then every fourth, each going out slowly.
 * `from`, `by`: metres by which it is only its own colour.
 */
const GRASS = { apart: 0.13, long: 2.6, rows: 8, high: 0.36, most: 14, from: 17, by: 27 } as const
/** A row over a row, each with its foot at its lower edge: short stuff close together, and tufts of long blades that bow over. Blue is a blade's light, 128 the mean; alpha where a blade is. */
function grasses(next: () => number, wild: Uint8Array): void {
  const tall = N / GRASS.rows, texels = N / GRASS.long, size = N / 512
  for (let k = 0; k < N * N; ++k) wild[k * 4 + 2] = 70
  const blade = (row: number, x: number, high: number, lean: number, wide: number, lit: number): void => {
    // Up, and over the more the higher it is.
    for (let i = 0; i < high; ++i) {
      const t = i / high, mid = x + lean * high * t * t, half = Math.max(0.5, (wide / 2) * (1 - t ** 1.6))
      for (let u = Math.ceil(mid - half - 0.5); u <= mid + half; ++u) {
        const k = 4 * index(u, row * tall + i)
        wild[k + 2] = Math.min(255, Math.round(128 * lit * (0.34 + 0.95 * t) * (u > mid ? 1.12 : 0.88)))
        wild[k + 3] = 255
      }
    }
  }
  for (let row = 0; row < GRASS.rows; ++row) {
    for (let n = 0; n < 190; ++n) blade(row, next() * N, tall * (0.1 + 0.2 * next()), (next() - 0.5) * 1.5, 2.2 * size, 0.55 + 0.35 * next())
    for (let n = 0; n < 11; ++n) {
      const cx = next() * N, own = 0.8 + 0.5 * next(), up = 0.42 + 0.46 * next()
      for (let b = 5 + Math.floor(next() * 7); b > 0; --b) {
        const off = (next() - 0.5) * 2
        blade(row, cx + off * 0.028 * texels, tall * up * (1 - 0.4 * Math.abs(off)) * (0.75 + 0.25 * next()), off * 0.62 + (next() - 0.5) * 0.3, (2.6 + next() * 1.6) * size, own * (0.8 + 0.45 * next()))
      }
    }
  }
}

/** RGBA channels of ways hold tar, standing water, gravel and grit.
 * Wild holds stony soil, runoff relief, light on the blades and blade coverage. */
export function painted(): { readonly size: number; readonly ways: Uint8Array; readonly wild: Uint8Array } {
  const next = random(44471)
  const ways = new Uint8Array(N * N * 4), wild = new Uint8Array(N * N * 4)
  const field = (): Float32Array => new Float32Array(N * N)
  const tar = field(), dips = field(), gravel = field(), chips = field(), earth = field(), runs = field()
  grain(next, dips, 7, 0.61)
  grain(next, dips, 15, 0.34)
  grain(next, dips, 36, 0.23)
  grain(next, dips, 86, 0.12)
  grain(next, chips, 53, 0.36)
  grain(next, chips, 118, 0.47)
  grain(next, chips, 248, 0.47)
  grain(next, earth, 17, 0.23)
  grain(next, earth, 65, 0.20)
  for (let i = 0; i < N * N; ++i) {
    const grit = next() - 0.5
    tar[i] = 0.48 + 0.43 * chips[i]! + 0.48 * grit + (next() < 0.082 ? 0.4 : 0)
    gravel[i] = 0.21 + 0.38 * grit
    earth[i]! += 0.44 + 0.39 * chips[i]! + 0.21 * grit
  }
  fractures(next, tar, chips)
  stones(next, gravel, 62000, 0.019, 0.071)
  stones(next, gravel, 2900, 0.068, 0.114)
  stones(next, earth, 3800, 0.014, 0.062)
  stones(next, earth, 745, 0.086, 0.162)
  gullies(next, runs, chips)
  for (let i = 0; i < N * N; ++i) {
    // Bake both sides of the waterline before filtering. A black wet lip is
    // followed by a narrow skip of light where the aggregate just breaks through.
    const level = dips[i]! + 0.09 * chips[i]! - 0.192
    const pool = clamp(0.5 + 34 * level)
    const lip = 0.42 * clamp(1 - Math.abs(level + 0.052) * 36) - 0.34 * clamp(1 - Math.abs(level + 0.014) * 48)
    ways[4 * i] = Math.round(255 * clamp(tar[i]! + lip))
    ways[4 * i + 1] = Math.round(255 * pool)
    ways[4 * i + 2] = Math.round(255 * clamp(gravel[i]!))
    ways[4 * i + 3] = Math.round(255 * clamp(0.5 + chips[i]!))
    wild[4 * i] = Math.round(255 * clamp(earth[i]!))
    wild[4 * i + 1] = Math.round(255 * clamp(0.5 + runs[i]!))
  }
  grasses(random(448), wild)
  return { size: N, ways, wild }
}

/** Painted once for all of a night: every part of it lays its own land and asked for them again, half a second each time. */
let pictures: ReturnType<typeof painted> | null = null

/** The two pictures as the card has them. */
export function underfoot(): { readonly uniforms: { readonly wayMap: { readonly value: T.DataTexture }; readonly wildMap: { readonly value: T.DataTexture } }; dispose(): void } {
  const { ways, wild } = (pictures ??= painted())
  const laid = (data: Uint8Array): T.DataTexture => {
    const t = new T.DataTexture(data, N, N, T.RGBAFormat)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    // Low over the ground a point of the picture is ten times as long as it is wide.
    t.anisotropy = 8
    t.needsUpdate = true
    return t
  }
  const [wayMap, wildMap] = [laid(ways), laid(wild)]
  return { uniforms: { wayMap: { value: wayMap }, wildMap: { value: wildMap } }, dispose: () => (wayMap.dispose(), wildMap.dispose()) }
}

export const underfootGLSL = `/*under:*/
uniform sampler2D wayMap, wildMap;

// Each vertex of a triangular grid supplies a different piece of the drawing.
// Keep the translations out of the gradients, including across the triangle edges.
vec2 groundKey(vec2 cell) {
  vec3 q = fract(cell.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
struct Pieces { vec2 a, b, c; vec3 weight; };
Pieces pieces(vec2 p) {
  vec2 t = mat2(1., 0., -.57735, 1.1547) * p / 3.7;
  vec2 cell = floor(t), f = fract(t);
  float upper = step(1., f.x + f.y);
  vec3 w = vec3(abs(1. - f.x - f.y), mix(f, 1. - f.yx, upper));
  w *= w * w;
  return Pieces(groundKey(cell + upper), groundKey(cell + vec2(1,0)),
                groundKey(cell + vec2(0,1)), w / dot(w, vec3(1)));
}
vec4 tileOf(sampler2D picture, Pieces tile, vec2 p, vec2 dx, vec2 dy) {
  const float unit = 1. / ${span}.;
  return textureGrad(picture, p * unit + tile.a, dx * unit, dy * unit) * tile.weight.x
       + textureGrad(picture, p * unit + tile.b, dx * unit, dy * unit) * tile.weight.y
       + textureGrad(picture, p * unit + tile.c, dx * unit, dy * unit) * tile.weight.z;
}

// Project earth on an inclined plane. U follows the contour, V climbs the bank.
// The two neighbouring bearings share the stone and runoff drawings.
void hillside(vec3 p, vec3 dx, vec3 dy, float angle, bool byWay, inout vec4 way, out vec2 soil) {
  vec2 out_ = vec2(cos(angle), sin(angle));
  vec3 u = vec3(-out_.y, 0., out_.x);
  vec3 v = vec3(-out_.x * .64279, .76604, -out_.y * .64279);
  vec2 st = vec2(dot(p,u), dot(p,v));
  Pieces tile = pieces(st);
  vec2 ds = vec2(dot(dx,u), dot(dx,v)), dt = vec2(dot(dy,u), dot(dy,v));
  if (byWay) way = tileOf(wayMap, tile, st, ds, dt);
  soil = tileOf(wildMap, tile, st, ds, dt).rg;
}

float soft(vec2 p) {
  vec2 i = floor(p), w = fract(p);
  w = w * w * (3. - 2. * w);
  return mix(mix(groundKey(i).x, groundKey(i + vec2(1., 0.)).x, w.x), mix(groundKey(i + vec2(0., 1.)).x, groundKey(i + 1.).x, w.x), w.y);
}
float straysAt(vec2 p) { return .44 * (soft(p * 1.3) - .5) + .56 * (soft(p * .41 + 9.) - .5); }
// Grass: the look comes in over it, through one row after another, till what it has met lets nothing more through. How much light it met, and how much of the look it stopped.
vec2 grassAt(vec3 at, vec3 ray, float r, vec3 up, float pointy, float thin) {
  // So fast the look nears the ground, however that lies.
  float falls = max(.03, -ray.y - dot(up.xz, ray.xz) / max(.3, up.y)), goes = ${f(GRASS.high)} / falls, had = 0., lit = 0.;
  if (thin <= 0. || layAt(at.xz).x < -.6 - goes) return vec2(0.);
  vec3 eye = at - ray * r;
  float x = max(0., log2(goes / ${f(GRASS.apart * 4.5)})), many = floor(x), gone = x - many, every = ${f(GRASS.apart)} * exp2(many), t = max(.35, r - goes);
  vec2 way = abs(ray.xz), turn = mix(vec2(-1.), vec2(1.), step(vec2(0.), ray.xz)), line = (floor((eye.xz + ray.xz * t) / every * turn) + 1.) * turn;
  vec2 dt = every / max(way, vec2(1e-4)), to = (line * every - eye.xz) / (ray.xz + turn * 1e-5);
  for (int i = 0; i < ${GRASS.most}; i++) {
    bool one = to.x < to.y;
    t = one ? to.x : to.y;
    if (t >= r || had > .96) break;
    float index = one ? line.x : line.y, side = one ? way.x : way.y;
    if (one) { to.x += dt.x; line.x += turn.x; } else { to.y += dt.y; line.y += turn.y; }
    vec2 q = eye.xz + ray.xz * t;
    vec3 by = layAt(q);
    float grown = min(by.x > 1.1 ? by.x : by.x + straysAt(q), by.y - .9);
    if (grown < 0. || by.x > 2.2 && lie(q).z < .9) continue;
    float key = groundKey(vec2(index * every * 7.7, one ? 21. : 89.)).x, high = (.50 + .75 * soft(q / 1.7 + 5.)) * smoothstep(-.05, .5, grown), v = (r - t) * falls / ${f(GRASS.high)} / max(.05, high);
    if (v > .97) continue;
    float px = pointy * t;
    vec4 g = textureGrad(wildMap, vec2((one ? q.y : q.x) / ${f(GRASS.long)} + key * 7., (floor(key * ${GRASS.rows}.) + v) / ${GRASS.rows}.), vec2(px / ${f(GRASS.long)} / max(.3, side), 0.), vec2(0., px / ${f(GRASS.high * GRASS.rows)}));
    // Near by a blade has an edge; far off it is a share of a point of the picture.
    float a = mix(g.a, smoothstep(.30, .62, g.a), 1. - smoothstep(.006, .022, px)) * smoothstep(.12, .42, side);
    if (mod(index, 2.) > .5) a *= 1. - gone;
    lit += (1. - had) * a * g.b * 2.;
    had += (1. - had) * a;
  }
  return vec2(lit, had);
}

// Box-filter the two edges of a wheel mark independently so a thin line loses
// contrast, not width, when seen obliquely.
float stripOf(float x, float radius, float pixel) {
  return clamp(.5 + (radius - x) / pixel, 0., 1.) - clamp(.5 + (-radius - x) / pixel, 0., 1.);
}

// At most 30 reads. Six for the path and its cross-section, six per projection
// (one on the flat, three on banks) and one per grass intersection.
Under underAt(vec3 at, vec3 ray, float r, vec3 up, float pointy) {
  vec2 p = at.xz;
  vec4 made = madeOf(p);
  vec3 lay = layAt(p);
  // What no way lays and no grass covers: the floor of a yard or a pen, dug out, gravel or mud by how rough it is (earth.ts ROUGH), and the bed of a stream.
  float rough = lie(p).z, dug = smoothstep(1.6, 2.6, lay.x) * (1. - smoothstep(.84, .95, rough)), wash = 1. - smoothstep(.5, 1.2, lay.y), bare = max(dug, wash);
  if (bare > 0.) {
    made = mix(made, dug > wash && rough < .68 ? vec4(0., 1., 0., 3.) : vec4(0., 0., 1., 3.), bare);
    lay.x = mix(lay.x, -1.5, bare);
  }
  float pixel = pointy * r, facing = max(.03, -dot(up, ray));
  // Principal axes of a pixel projected onto this surface, in metres.
  vec3 crossRay = cross(up, ray);
  vec3 side = normalize(dot(crossRay, crossRay) > 1e-7 ? crossRay : cross(up, vec3(0.,0.,1.)));
  vec3 dx = pixel * side, dy = (pixel / facing) * cross(side, up);
  Pieces tile = pieces(p);
  // The road's marks go over into their mean sooner than their size asks for: sharp to the last dot, all of it glittered as he walked.
  float eased = mix(1., 2., smoothstep(2.5, 9., r));
  // Each picture is read only where what it shows may lie.
  float large = soft(p / 9.7 + 3.) * .6 + soft(p / 23. + 17.) * .4, held = smoothstep(.36, .58, soft(p * .83 + vec2(at.y * .8, 2.)) * .6 + large * .4);
  bool byWay = lay.x < 1.7;
  vec4 way = byWay ? tileOf(wayMap, tile, p, dx.xz * eased, dy.xz * eased) : vec4(.48, .15, .33, .5);
  vec2 soil = made.b > 0. && byWay ? tileOf(wildMap, tile, p, dx.xz, dy.xz).rg : vec2(.43, .5);
  float slope = 1. - smoothstep(.825, .966, up.y);
  if (slope > 0. && held < 1.) {
    const float turn = .78539816;
    float sector = atan(up.z, up.x) / turn;
    float a = floor(sector) * turn;
    vec4 wayA = way, wayB = way;
    vec2 soilA, soilB;
    hillside(at, dx, dy, a, byWay, wayA, soilA);
    hillside(at, dx, dy, a + turn, byWay, wayB, soilB);
    float blend = smoothstep(.08, .92, fract(sector));
    way = mix(way, mix(wayA, wayB, blend), slope);
    soil = mix(soil, mix(soilA, soilB, blend), slope);
  }
  float grit = way.a - .5;
  float low = dot(tile.weight, vec3(tile.a.x, tile.b.x, tile.c.x));
  float basin = .37 * (way.g - .15) + .13 * (low - .5);
  // No way was ever laid with a ruler: its edge wanders by a boot's length, and the grass with it.
  float strays = straysAt(p), edge = lay.x + strays + .47 * grit + .41 * basin;
  float coverage = clamp(made.r + made.g + made.b, 0., 1.);
  float halfWay = made.a;
  // The signed distance field turns both wheel marks around corners.
  // The map is bilinear at metre intervals. Either side of a narrow path is
  // more reliable than the rounded bottom of its distance field.
  vec2 delta = .5 * vec2(layAt(p+vec2(1.45,0)).x - layAt(p-vec2(1.45,0)).x,
                         layAt(p+vec2(0,1.45)).x - layAt(p-vec2(0,1.45)).x);
  vec2 across = delta / max(.38, length(delta));
  vec2 footprints = vec2(dot(dx.xz,across),dot(dy.xz,across));
  float cut = max(pixel, length(footprints));
  // Feet scuff a little loose earth onto the margin of the track.
  float verge = edge - .15 * made.b;
  float road = coverage * (1. - smoothstep(-.04 - cut * .5, .12 + cut * .5, verge));
  float centre = halfWay + lay.x;
  float narrow = 1. - smoothstep(.84, 1.32, halfWay);
  centre = mix(centre, max(abs(delta.x),abs(delta.y)), narrow);
  float offset = centre - min(.86, halfWay * .54) + .117 * basin + .051 * grit;
  float worn = clamp(.85 - .64 * basin + .55 * grit, .41, 1.);
  float wheel = stripOf(offset, .144, cut + .052) * worn;
  float lip = stripOf(offset - .173, .026, cut + .045) + stripOf(offset + .173, .026, cut + .045);
  float streak = stripOf(offset + .045, .019, cut + .02);
  float levelGround = smoothstep(.975, .998, up.y);

  // The edge breaks up into loose chips. Through the polished rubber marks the
  // tar stays dark, with a bright wet line on either side and water in the dips.
  float chip = max(.06, 1.16 + 4.45 * (way.b - .33) + .86 * grit + .46 * basin);
  float rim = smoothstep(-.46, -.13, edge + .45 * (way.r - .47));
  float tar = max(.04, 1.17 + 3.95 * (way.r - .47) + .58 * grit);
  float seal = clamp(.65 + .35 * basin + 2.24 * (way.r - .47) - .58 * wheel + .40 * lip + .44 * streak, 0., 1.);
  float pool = way.g * levelGround;
  vec3 asphalt = vec3(tar * (1. - .54 * wheel + .17 * lip + .29 * streak), seal, pool);
  vec3 gravel = vec3(chip * (1. - .39 * wheel + .13 * lip), clamp(.32 + 1.35 * (way.b - .33) - .14 * wheel, .04, .82), .22 * pool);
  asphalt = mix(asphalt, gravel * vec3(.79,.65,0.), rim);

  // Softer soil has a darker, narrower rut with a broken ridge of wet mud.
  float clod = max(.065, 1.42 + 3.91 * (soil.r - .428));
  float rut = stripOf(offset + .089 * grit, .102, cut + .093) * (.49 + .62 * worn);
  vec3 track = vec3(clod * (.99 - .025 * narrow - .56 * rut + .39 * lip),
                    clamp(.628 - .116 * narrow + 2.02 * (soil.r - .42) - .31 * rut + .50 * lip, .04, .92),
                    rut * (.20 + .80 * way.g) * levelGround);
  vec3 path = (made.r * asphalt + made.g * gravel + made.b * track) / max(.001, coverage);
  // In a jeep's beam the whole of it was a mottle.
  path.xy = mix(vec2(1.05, .5), path.xy, vec2(.78, .75));

  // Where the roots have washed out, expose the runs in the bank.
  float bank = max(.05, clod * (.582 + slope * .95 * (soil.g - .43)));
  // Damp, sheltered hollows under the banks reflect less diffuse light.
  float hollow = smoothstep(.16, .77, lay.z);
  // Under and between the blades the wet mat, dark; from afar the mean of both. A bank shows its earth where no grass holds on.
  float thin = 1. - smoothstep(${f(GRASS.from)}, ${f(GRASS.by)}, r);
  vec2 leaf = grassAt(at, ray, r, up, pointy, thin);
  float mat_ = .50 + .30 * soft(p * 3.1), over = leaf.y * thin;
  float grass = mix(1.12, (leaf.x * 1.16 + (1. - leaf.y) * mat_) * 1.24, thin) * (.80 + .42 * large);
  float lawn = mix(grass, bank, slope * (1. - held) * (1. - over)) * (1. - .25 * hollow);
  float laid_ = road * (1. - over);
  return Under(mix(lawn, path.x, laid_), mix(.16 * slope * (1. - held), path.y, laid_), path.z * laid_, laid_);
}
/*:under*/`
