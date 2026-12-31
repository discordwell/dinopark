/**
 * Points of light over the printed frame (print.ts `over`), out to FAR_LIGHTS.reach metres while the
 * geometry ends at NIGHT_PRINT.far: in the game, the helicopter's running lights (HELI_LIGHTS) and the
 * eyes of the animals that look at you (R54, R59), one pixel each. Every other light of the night is
 * drawn by its kind as a mark (marks.ts, R79). `farLights` is the one-point-for-every-light reading
 * of R57 that the marks replaced, kept for the night proof page's archived control
 * (src/lookspage/night/main.ts `?baseline`).
 */
import * as T from 'three'
import type { EntityView, LampView } from '../../contract/view.ts'
import { BRASS_WINKS, EYES, FAR_LIGHTS, HELI_LIGHTS, NIGHT_PRINT } from '../../core/data/look.ts'
import type { Light } from '../../assets/looks/brochure/index.ts'
import type { NightPrint } from './print.ts'

const F = FAR_LIGHTS
const f = (n: number) => n.toFixed(4)
const UP = new T.Vector3(0, 1, 0)

export type FarKind = keyof typeof FAR_LIGHTS.kinds
const KINDS = Object.keys(F.kinds) as FarKind[]

/** A point of light in the world: x, y, z, and its kind. */
export type FarLight = readonly [number, number, number, FarKind]

type Carried = Readonly<Record<string, Readonly<Record<string, readonly (readonly [number, number, number, FarKind])[]>>>>

/** R57's far points before the marks (the night proof page's control): the scenery's own lights by the sign of their power, the lit lamps and the lights of the moving things that carry them. */
export function farLights(carried: readonly Light[], lamps: readonly LampView[], entities: readonly EntityView[]): FarLight[] {
  const out: FarLight[] = carried.map(([x, y, z, power]) => [x, y, z, power < 0 ? 'beacon' : 'lamp'])
  for (const l of lamps) {
    // The opening's stage lights (src/core/view/opening.ts sceneLamps) light the set but have no glass to see.
    if (!l.on || l.key.startsWith('lamp:opening:')) continue
    out.push([l.at.x, NIGHT_PRINT.lampHeight, l.at.z, 'lamp'])
  }
  for (const e of entities) {
    const by = (F.carried as Carried)[e.asset]
    const points = by && e.clip !== null ? by[e.clip] : undefined
    for (const [x, y, z, kind] of points ?? []) {
      const at = new T.Vector3(x, y, z).multiplyScalar(e.scale).applyAxisAngle(UP, e.facing)
      out.push([e.at.x + at.x, e.at.y + at.y, e.at.z + at.z, kind])
    }
  }
  return out
}

/**
 * Look round twenty-three (HELI_LIGHTS): the helicopter's running lights as far points, while it flies in or waits farther
 * than HELI_LIGHTS.beyond from the eye `eye`, where its hull is not drawn.
 */
export function heliPoints(entities: readonly EntityView[], eye: { readonly x: number; readonly y: number; readonly z: number }): FarLight[] {
  const heli = entities.find((e) => e.asset === 'vehicle.helicopter' && e.clip?.startsWith('heli'))
  if (!heli || Math.hypot(heli.at.x - eye.x, heli.at.y - eye.y, heli.at.z - eye.z) <= HELI_LIGHTS.beyond) return []
  const [c, s] = [Math.cos(heli.facing), Math.sin(heli.facing)]
  const at = ([x, y, z]: readonly [number, number, number]) => [heli.at.x + x * c + z * s, heli.at.y + y, heli.at.z - x * s + z * c] as const
  return [[...at(HELI_LIGHTS.red), 'heliRed'], [...at(HELI_LIGHTS.white), 'heliWhite']]
}

/** The rounds that lie by him and wink now (BRASS_WINKS). */
export function brassPoints(entities: readonly EntityView[], eye: { readonly x: number; readonly z: number }, time: number): FarLight[] {
  const W = BRASS_WINKS
  return entities.flatMap((e): FarLight[] => {
    // A roll of dressing lies there white.
    if (e.asset !== 'prop.rounds' || (e.variant ?? 0) >= 8) return []
    const [x, z] = [eye.x - e.at.x, eye.z - e.at.z], metres = Math.hypot(x, z)
    if (metres < W.metres[0] || metres > W.metres[1]) return []
    const at = time / W.seconds + (Math.atan2(x, z) / (2 * Math.PI)) * W.turns + e.facing
    return at - Math.floor(at) < W.share ? [[e.at.x, e.at.y + 0.03, e.at.z, 'brass']] : []
  })
}

/** Nearer than this its own glass is seen, metres: over it the point stood as a hard white cross on the post and on the ground (outside look at 336, row 14). */
const POINT_FROM = 24
/** R294: the lamps that hang over the mist and are in view from beyond the drawn frame. */
export const lampPoints = (lamps: readonly LampView[], eye: { readonly x: number; readonly z: number }): FarLight[] => lamps.flatMap((l): FarLight[] => (l.far === true && l.on && Math.hypot(l.at.x - eye.x, l.at.z - eye.z) > POINT_FROM ? [[l.at.x, l.lightY ?? l.at.y, l.at.z, l.warm === true ? 'warm' : 'lamp']] : []))

export interface FarPoints {
  /** Added to the print's `over` scene. */
  readonly object: T.Points
  /** Shows exactly these lights this frame. */
  set(lights: readonly FarLight[], time: number): void
  dispose(): void
}

/**
 * The points over the printed frame. Each reads the scene's depth (`depth`) at its own centre: it
 * shows whole when nothing drawn stands in front of that centre, and not at all otherwise, so a
 * light is hidden by a trunk in front of it and never by its own lamp; a kind that is `clear` is not asked. R438: that depth is read by the planes of the
 * frame it was drawn with (`clip`): from high up the far one lies farther out, and by the fixed one every lamp of the
 * land below counted as hidden by the ground it stands on (marks.ts had the same fault, R402).
 */
export function createFarPoints({ viewport, depth, clip }: Pick<NightPrint, 'viewport' | 'depth' | 'clip'>, blend: 'add' | 'over' = 'add'): FarPoints {
  const geometry = new T.BufferGeometry()
  let capacity = 0
  const grow = (n: number) => {
    if (n <= capacity) return
    capacity = Math.max(64, n * 2)
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('kind', new T.BufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage))
  }
  grow(64)
  const time = { value: 0 }
  const [[nearSize, nearMetres], [midSize, midMetres]] = F.sizes.map(([metres, size]) => [size, metres] as const) as [readonly [number, number], readonly [number, number]]
  const kinds = KINDS.map((k) => F.kinds[k])
  const vec3s = (list: readonly (readonly number[])[]) => list.map((c) => `vec3(${c.map(f).join(', ')})`).join(', ')
  const floats = (list: readonly number[]) => list.map(f).join(', ')
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    // A light's point only adds light: a dim one fading out near the eye never darkens the lamp it
    // sits on. An eye's is laid over the frame (`over`), so a red eye is red on the asset's pale one.
    transparent: blend === 'add',
    blending: blend === 'add' ? T.AdditiveBlending : T.NoBlending,
    uniforms: { viewport: { value: viewport }, time, depth: { value: depth }, near: clip.near, far: clip.far },
    vertexShader: `
      attribute float kind;
      uniform vec2 viewport;
      uniform float time;
      uniform sampler2D depth;
      uniform float near, far;
      const vec3 colours[${kinds.length}] = vec3[${kinds.length}](${vec3s(kinds.map((k) => ('tint' in k ? k.tint : k.red ? NIGHT_PRINT.signal : F.white)))});
      const float pulses[${kinds.length}] = float[${kinds.length}](${floats(kinds.map((k) => (k.pulse ? 1 : 0)))});
      const float blinks[${kinds.length}] = float[${kinds.length}](${floats(kinds.map((k) => k.blinkHz))});
      const float bigger[${kinds.length}] = float[${kinds.length}](${floats(kinds.map((k) => k.bigger))});
      const float eyes[${kinds.length}] = float[${kinds.length}](${floats(kinds.map((k) => (k.eye ? 1 : 0)))});
      const float clears[${kinds.length}] = float[${kinds.length}](${floats(kinds.map((k) => ('clear' in k ? 1 : 0)))});
      const float skies[${kinds.length}] = float[${kinds.length}](${floats(kinds.map((k) => (k.sky ? 1 : 0)))});
      varying vec3 tint;
      varying float size;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        float d = length(view.xyz);
        int k = int(kind + .5);
        // A lamp's point gives way to the lamp near the eye; an eye stays an eye.
        float close = eyes[k] > 0. ? 1. : smoothstep(${f(F.nearFrom)}, ${f(F.nearBy)}, d);
        float seen = skies[k] > 0. ? close : (1. - smoothstep(${f(F.full)}, ${f(F.reach)}, d) * ${f(1 - F.farShare)}) * close;
        if ((d > ${f(F.reach)} && skies[k] == 0.) || seen <= 0.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vec4 clip = projectionMatrix * view;
        // What the scene drew at the point's centre, in metres from the eye's plane: the far plane where nothing was drawn.
        vec2 at = clip.xy / clip.w * .5 + .5;
        float z = texture2D(depth, at).r;
        float scene = near * far / (far - z * (far - near));
        if (clip.w <= 0. || (clears[k] == 0. && z < 1. && scene < -view.z - ${f(F.pull)})) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        clip.z = 0.;
        size = eyes[k] > 0. ? (d < ${f(EYES.nearMetres)} ? ${f(EYES.nearPixels)} : 1.) : (d < ${f(nearMetres)} ? ${f(nearSize)} : d < ${f(midMetres)} ? ${f(midSize)} : 1.) + bigger[k];
        // On whole frame pixels, so a point is a hard square of them.
        vec2 px = (clip.xy / clip.w * .5 + .5) * viewport;
        px = mod(size, 2.) == 1. ? floor(px) + .5 : floor(px + .5);
        clip.xy = (px / viewport * 2. - 1.) * clip.w;
        gl_Position = clip;
        gl_PointSize = size;
        float breathe = pulses[k] > 0. ? .78 + .22 * cos(4. * time + 1.8) : 1.;
        float blink = blinks[k] > 0. && fract(time * blinks[k]) >= .5 ? 0. : 1.;
        tint = colours[k] * seen * breathe * blink;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float size;
      void main() {
        // A point of three pixels or more has dim corners; smaller ones are whole.
        vec2 off = abs(gl_PointCoord - .5) * size;
        float corner = size > 2.5 && off.x > size * .5 - 1. && off.y > size * .5 - 1. ? .3 : 1.;
        const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p = ivec2(gl_FragCoord.xy) % 4;
        float threshold = (bayer[p.x + 4 * p.y] + .5) / 16.;
        gl_FragColor = vec4(floor(clamp(tint * corner, 0., 1.) * ${f(NIGHT_PRINT.levels)} + threshold) / ${f(NIGHT_PRINT.levels)}, 1.);
      }`,
  })
  const object = new T.Points(geometry, material)
  object.frustumCulled = false
  object.name = blend === 'add' ? 'far lights' : 'eyes'
  return {
    object,
    set(lights, seconds) {
      grow(lights.length)
      const position = geometry.getAttribute('position') as T.BufferAttribute
      const kind = geometry.getAttribute('kind') as T.BufferAttribute
      lights.forEach(([x, y, z, k], i) => {
        position.setXYZ(i, x, y, z)
        kind.setX(i, KINDS.indexOf(k))
      })
      position.needsUpdate = true
      kind.needsUpdate = true
      geometry.setDrawRange(0, lights.length)
      time.value = seconds
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
