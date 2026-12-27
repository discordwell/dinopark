/**
 * The dark between the lamps (R416): what the last pass lays over what no lamp lights, so that ground, bank and water are told apart and whatever stands
 * there is a black shape before something less black. storm.ts asks it for each point of the picture out of doors.
 */
import * as T from 'three'
import type { FirstPersonView, SceneryView } from '../../contract/view.ts'
import { alongWay, groundOf, surfaceAt } from '../../core/land/ground.ts'

/** Bearings the glow of far lights is told by, a turn. */
export const BEARINGS = 24
/** How far a distance to a way or to water is told, metres. */
const AWAY = 12

/** Red: metres out of the nearest way (inside it below 0). Green: metres out of the nearest water. Blue: how high what stands there stands over the ground. Alpha: how far the ground lies under its surroundings. */
export function layOf({ land, roofs = [] }: Pick<SceneryView, 'land' | 'roofs'>): T.DataTexture {
  const box = land?.bounds ?? { min: { x: 0, z: 0 }, max: { x: 1, z: 1 } }
  const cols = Math.round(box.max.x - box.min.x) + 1, rows = Math.round(box.max.z - box.min.z) + 1
  const way = new Float32Array(cols * rows).fill(AWAY), water = new Float32Array(cols * rows).fill(AWAY), top = new Float32Array(cols * rows), low = new Float32Array(cols * rows)
  const within = (x0: number, z0: number, x1: number, z1: number, each: (k: number, x: number, z: number) => void): void => {
    for (let j = Math.max(0, Math.ceil(z0 - box.min.z)); j <= Math.min(rows - 1, z1 - box.min.z); j++)
      for (let i = Math.max(0, Math.ceil(x0 - box.min.x)); i <= Math.min(cols - 1, x1 - box.min.x); i++) each(j * cols + i, box.min.x + i, box.min.z + j)
  }
  if (land !== undefined) {
    const g = groundOf(land), high = new Float32Array(cols * rows)
    for (const w of land.ways) for (let s = 1; s < w.at.length; s++) {
      const [a, b] = [w.at[s - 1]!, w.at[s]!], reach = w.half + AWAY, field = w.kind === 'stream' ? water : way, one = { at: [a, b] }
      within(Math.min(a[0], b[0]) - reach, Math.min(a[1], b[1]) - reach, Math.max(a[0], b[0]) + reach, Math.max(a[1], b[1]) + reach, (k, x, z) => { field[k] = Math.min(field[k]!, alongWay(one, x, z).d - w.half) })
    }
    const stands = (x: number, z: number, r: number, h: number): void => within(x - r, z - r, x + r, z + r, (k, px, pz) => { if ((px - x) ** 2 + (pz - z) ** 2 <= r * r) top[k] = Math.max(top[k]!, h) })
    for (const s of land.stands) if (s.kind === 'tree') stands(s.at.x, s.at.z, 2.3, 6.5); else stands(s.at.x, s.at.z, Math.max(0.8, s.half ?? s.radius), s.top)
    for (const r of land.runs) if (r.kind === 'hedge' || r.kind === 'crag') for (let l = Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z), t = 0; t <= l; t += 0.7) stands(r.a.x + ((r.b.x - r.a.x) * t) / l, r.a.z + ((r.b.z - r.a.z) * t) / l, Math.max(0.8, r.half), r.top)
    for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) high[k] = surfaceAt(g, box.min.x + i, box.min.z + j)
    for (const r of roofs) within(r.min.x, r.min.z, r.max.x, r.max.z, (k) => { top[k] = Math.max(top[k]!, r.top - high[k]!) })
    // Its surroundings: the mean of eight places three metres off.
    for (let j = 3; j < rows - 3; j++) for (let i = 3; i < cols - 3; i++) {
      const k = j * cols + i
      low[k] = (high[k - 3]! + high[k + 3]! + high[k - 3 * cols]! + high[k + 3 * cols]! + high[k - 2 - 2 * cols]! + high[k + 2 - 2 * cols]! + high[k - 2 + 2 * cols]! + high[k + 2 + 2 * cols]!) / 8 - high[k]!
    }
  }
  const data = new Uint16Array(cols * rows * 4), half = T.DataUtils.toHalfFloat
  for (let k = 0; k < cols * rows; k++) {
    data[k * 4] = half(way[k]!)
    data[k * 4 + 1] = half(water[k]!)
    data[k * 4 + 2] = half(top[k]!)
    data[k * 4 + 3] = half(low[k]!)
  }
  const map = new T.DataTexture(data, cols, rows, T.RGBAFormat, T.HalfFloatType)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

/** What burns out of doors, by its bearing from the eye: how far the air over the ground there is lit by it, 0 to about 1. A lamp by its nearness, a fire by how bad it is, the town by its street. */
export function glowsAt(into: Float32Array, eye: { readonly x: number; readonly z: number }, view: Pick<FirstPersonView, 'lamps'>, { land, smoke = [], town }: Pick<SceneryView, 'land' | 'smoke' | 'town'>): void {
  into.fill(0)
  const add = (x: number, z: number, strength: number, wide: number): void => {
    const [dx, dz] = [x - eye.x, z - eye.z], d = Math.hypot(dx, dz)
    // What stands within the fog lights things itself.
    if (d < 14) return
    const at = ((Math.atan2(dx, dz) / (2 * Math.PI)) * BEARINGS + BEARINGS) % BEARINGS
    for (let i = 0; i < BEARINGS; i++) {
      const off = Math.abs(((i - at + BEARINGS * 1.5) % BEARINGS) - BEARINGS / 2) / wide
      into[i] = into[i]! + strength * Math.exp(-off * off)
    }
  }
  for (const l of view.lamps) if (l.on) add(l.at.x, l.at.z, 0.5 / (1 + Math.hypot(l.at.x - eye.x, l.at.z - eye.z) / 40), 0.9)
  for (const l of land?.lamps ?? []) if (l.on) add(l.at.x, l.at.z, 0.35 / (1 + Math.hypot(l.at.x - eye.x, l.at.z - eye.z) / 40), 0.9)
  for (const s of smoke) add(s.at.x, s.at.z, 0.28 * s.strength, 1.4)
  if (town !== undefined) add(town.gate.at.x + town.gate.out.x * 60, town.gate.at.z + town.gate.out.z * 60, 0.7, 1.6)
  for (let i = 0; i < BEARINGS; i++) into[i] = 1 - Math.exp(-into[i]!)
}

/** What each way of lighting the dark may read; `Here`: a point of the picture. */
export const darkHeadGLSL = `
      uniform sampler2D layMap;
      uniform float glows[${BEARINGS}];
      struct Here {
        vec3 at;      // where it is, metres
        vec3 ray;     // the way there, of length 1
        float r;      // how far
        bool sky;     // nothing is drawn there: the air
        bool ground;  // the ground itself, and not what stands on it
        vec3 up;      // which way the ground there faces
        vec3 lie;     // the ground's height there, the roof over it (or -99), how rough it is
        vec4 lay;     // metres out of the nearest way, out of the nearest water, how high what stands there is, how far it lies under its surroundings
        vec3 face;    // which way what is drawn there faces
        vec2 uv, spot;
        float lamp;   // how far a lamp or the light he carries has it, 0 to 1
        float clock;  // seconds
      };
      vec4 layAt(vec2 xz){ return texture2D(layMap,(xz-earthFrame.xy)*earthFrame.zw); }
      float glowAt(vec3 dir){
        float a=fract(atan(dir.x,dir.z)/6.2831853)*${BEARINGS}.;
        int i=int(floor(a)); float t=a-floor(a); t=t*t*(3.-2.*t);
        return mix(glows[i%${BEARINGS}],glows[(i+1)%${BEARINGS}],t);
      }
      float metresAt(vec2 uv){ float d=texture2D(depth,uv).r; return near*far/(far-d*(far-near)); }
      vec3 placeAt(vec2 uv){ return origin+metresAt(uv)*(basis*vec3(span*(uv-.5)*vec2(size.x/size.y,1.),-1.)); }
      // Of the two neighbours to each side the nearer in depth, or an edge has the face of neither.
      vec3 faceAt(vec2 uv, vec3 at){
        vec2 p=1./size;
        vec3 l=at-placeAt(uv-vec2(p.x,0.)), r=placeAt(uv+vec2(p.x,0.))-at, d=at-placeAt(uv-vec2(0.,p.y)), u=placeAt(uv+vec2(0.,p.y))-at;
        return normalize(cross(dot(l,l)<dot(r,r)?l:r,dot(d,d)<dot(u,u)?d:u));
      }`

/** Which of the ways is drawn (the trial of R416): the night as it was. */
export const darkGLSL = `
      /*dark:*/
      vec3 dark(vec3 c, Here h){ return c; }
      /*:dark*/`
