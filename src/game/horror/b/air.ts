/**
 * The night's light and air. Three rules: it is dark; one thing is lit, and it is warm; the fog takes everything else. All
 * of it is today's own light with other numbers (illumination.ts), and one last word on the picture's colours.
 */
import * as T from 'three'
import { lookStock, type Light, type LightControls } from '../../../assets/looks/brochure/index.ts'
import type { HorrorFrame, HorrorLook } from '../look.ts'

export const AIR = {
  outside: {
    ambient: 0.007,
    lambert: 0.013,
    /** The light you carry: a narrow pool that reaches a room's length. */
    eye: { power: 1.25, spread: 11, from: 2.5, by: 18 },
    /** A shape at 15 m, nothing at 25. */
    fog: { near: 7, far: 27, bank: 0.34, sharpness: 2.7, at: 0.05, colour: [0.012, 0.018, 0.021] as [number, number, number] },
    glow: { strength: 0.085, by: 34 },
    wet: { exponent: 40, strength: 0.75, within: 22 },
    mist: { strength: 0.05 },
  },
  /** The control room and the tunnel: the power is going. */
  inside: {
    ambient: 0.006,
    lambert: 0.012,
    eye: { power: 0.3, spread: 5, from: 1, by: 11 },
    fog: { near: 9, far: 30, bank: 0.0, sharpness: 3, at: 0, colour: [0.004, 0.005, 0.005] as [number, number, number] },
    glow: { strength: 0.05, by: 30 },
    wet: { exponent: 40, strength: 0.4, within: 14 },
    mist: { strength: 0 },
  },
  one: { colour: [1, 0.62, 0.27] as [number, number, number], reach: 11.5, peak: 2.3, spread: 0.013, air: 2.6, glow: 0.42 },
  /** The one lamp is whole; every other gives this share of itself. */
  rest: 0.3,
} as const

/** `&lit=1` lights everything evenly, to look a body over (tools/look/horror-moments.ts `--lit`); play never sets it. */
const LIT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lit') === '1'

export const EYESHINE = { metres: 34, spread: 24, least: 0.12, ink: new T.Color(0.66, 0.7, 0.4), big: new T.Color(0.78, 0.52, 0.26) } as const

/** A lamp on a failing line: whole, and every so often a sag and a catch. */
const sag = (now: number, seed: number): number => {
  const c = (now / 19 + seed) % 1
  if (c > 0.035) return 1
  const t = c / 0.035
  return t < 0.25 ? 0.25 : t < 0.4 ? 0.8 : t < 0.7 ? 0.12 : 0.55
}

/** This frame's one lamp, to be given its own colour and reach once the light is set. */
let warm: { x: number; z: number; s: number } | null = null

/** The one lamp is sodium, low and orange, and reaches as far as a white one: today's light has no such fixture. */
export function warmTheOne(): void {
  const { lamps, tint, falloff } = lookStock('breach').lightUniforms
  if (!warm) return
  const i = lamps.value.findIndex((l) => l.x === warm!.x && l.z === warm!.z)
  if (i < 0) return
  const { colour, reach, peak, spread, air, glow } = AIR.one
  tint.value[i]!.set(...colour, glow * warm.s)
  falloff.value[i]!.set(1 / reach ** 2, peak * warm.s, spread, 1 / air ** 2)
}

export function airAt({ interior, seconds, flash, view }: HorrorFrame): { readonly light: LightControls; lamps(lights: readonly Light[], eye: { x: number; y: number; z: number }): readonly Light[] } {
  // From the claw to the door shut, all of it is the one failing place, the doorway too.
  const beat = view.opening?.beat
  const inside_ = interior || beat === 'door'
  const A = inside_ ? AIR.inside : AIR.outside
  const light: LightControls = {
    ...A,
    interior: false,
    // The shot shows the whole place for its instant.
    eye: { ...A.eye, power: A.eye.power + 2 * flash, spread: A.eye.spread + (1.6 - A.eye.spread) * flash, by: A.eye.by + 34 * flash },
    fog: { ...A.fog, near: A.fog.near + 12 * flash },
  }
  if (LIT) Object.assign(light, { ambient: 0.75, lambert: 0.5, fog: { near: 90, far: 100 } })
  return {
    light,
    lamps(lights, eye) {
      const gap = (l: Light) => Math.hypot(l[0] - eye.x, l[2] - eye.z)
      if (inside_) return lights.flatMap((l): Light[] => inside(l, eye, seconds))
      // The banners' own torches are out: a banner is wet cloth till your light finds it.
      lights = lights.filter((l) => !(l[5] === 'torch' && l[4] === undefined))
      const white = lights.filter((l) => l[3] > 0)
      // The kill's own post while it lasts; else the lamp nearest you.
      const mark = view.opening?.bite?.mark
      const from = (l: Light) => (mark ? Math.hypot(l[0] - mark.x, l[2] - mark.z) : gap(l))
      let one: Light | null = null
      for (const l of white) if (l[3] > 2 && (!one || from(l) < from(one))) one = l
      warm = null
      return lights.flatMap((l): Light[] => {
        const [x, y, z, power, kind] = l
        if (power <= 0) return [l]
        const s = sag(seconds, ((x * 0.37 + z * 0.71) % 1 + 1) % 1)
        // One lamp by you, warm; the others only as far as it takes to know they are there.
        if (l !== one) return [[x, y, z, power * AIR.rest * s, kind, l[5]] as Light]
        warm = { x, z, s }
        return [[x, y, z, power, kind] as Light]
      })
    },
  }
}

/**
 * The control room is lit by its own screens; the tunnel by the lamp at its far end, so what comes down it comes out of a
 * light, black, and is in the dark by the time it is near.
 */
function inside(l: Light, eye: { x: number; z: number }, seconds: number): Light[] {
  const [x, y, z, power, kind] = l
  if (power <= 0) return [l]
  const gap = Math.hypot(x - eye.x, z - eye.z)
  if (gap > 10) return [[x, y, z, power * 1.2, kind], [x, y, z, power, kind, 'sodium']] as Light[]
  return [[x, y, z, power * (gap > 6 ? 0.3 * sag(seconds * 3, 0.4) : 0.05), kind, l[5]] as Light]
}

export const grade: NonNullable<HorrorLook['grade']> = {
  uniforms: {},
  glsl: `
    vec3 grade(vec3 c, vec2 uv, vec2 spot, float metres) {
      float l=dot(c,vec3(.30,.56,.14));
      float warm=smoothstep(.02,.22,(c.r-c.b)/max(.02,l+.05));
      // Cold and nearly without colour, but for what a warm lamp is on.
      vec3 cold=mix(vec3(l),c,.38)*vec3(.88,1.02,1.06);
      vec3 lampy=mix(vec3(l),c,.72)*vec3(1.05,.96,.80);
      c=mix(cold,lampy,warm);
      // What stands lit beyond the fog is a long way off.
      c/=1.+2.4*l*smoothstep(28.,33.,metres);
      return c*(1.-.35*smoothstep(.35,1.,length(spot)));
    }`,
}
