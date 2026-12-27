/**
 * How the one night begins, by ear (R446; src/core/data/openingNight.ts): the blast shutters coming down, struck, found, bent, peeled and burst; the mug; and outside, a man
 * taken by something large. All of it is steel under more than it was made for, and it never sounds like a machine: each blow and each pull is somebody's.
 */
import { TEARS as T } from '../../core/data/openingNight.ts'
import type { SoundName } from '../../contract/view.ts'
import { between, envelope, filter, gain, noise, osc, shaper, strike, swell, tremolo, type Strike } from './synth.ts'

const into = (s: Strike, level: number): Strike => { const g = gain(s.ctx, level); g.connect(s.out); return { ...s, out: g } }
const later = (s: Strike, seconds: number): Strike => ({ ...s, t: s.t + seconds })

/** Plate steel, struck: its partials lie off any scale, and the high ones go first. */
const PLATE = [[1, 1, 1], [1.59, 0.7, 0.86], [2.14, 0.62, 0.7], [2.92, 0.5, 0.62], [3.6, 0.42, 0.5], [4.9, 0.3, 0.4], [6.45, 0.22, 0.3], [8.7, 0.16, 0.2], [11.3, 0.1, 0.14]] as const
function plate(s: Strike, hz: number, seconds: number, peak: number, bright = 1): void {
  for (const [k, share, lasts] of PLATE) {
    const o = osc(s, 'sine', hz * k * (0.985 + s.rng() * 0.03), s.t, seconds * lasts), e = envelope(s.ctx)
    strike(e.gain, s.t, peak * share * (k > 3 ? bright : 1), 0.002, seconds * lasts)
    o.connect(e).connect(s.out)
  }
}
function thud(s: Strike, hz: number, seconds: number, peak: number): void {
  const o = osc(s, 'sine', hz * 2.4, s.t, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(hz, s.t + seconds * 0.3)
  strike(e.gain, s.t, peak, 0.004, seconds)
  o.connect(e).connect(s.out)
}
function air(s: Strike, type: BiquadFilterType, hz: number, q: number, seconds: number, peak: number, rise = 0.003): void {
  const e = envelope(s.ctx)
  if (rise > 0.02) swell(e.gain, s.t, peak, rise, seconds, seconds - rise)
  else strike(e.gain, s.t, peak, rise, seconds)
  noise(s, s.t, seconds + 0.05).connect(filter(s.ctx, type, hz, q)).connect(e).connect(s.out)
}
/** The slats against one another after a blow, fainter and farther apart. */
function rattles(s: Strike, count: number, over: number, peak: number): void {
  for (let i = 0; i < count; i++) {
    const at = over * (i / count) ** 1.5, k = 1 - i / count, q = later(s, at + 0.012 * s.rng())
    air(q, 'bandpass', 1700 + 1500 * s.rng(), 3, 0.05, peak * k)
    plate(q, 240 + 160 * s.rng(), 0.11, peak * 0.3 * k, 1.4)
  }
}
/** Steel that slips and holds as it is bent: a low groan with a grain in it, `hz` at its beginning to `to` at its end. */
function groans(s: Strike, hz: number, to: number, seconds: number, peak: number): void {
  const e = envelope(s.ctx), grit = shaper(s.ctx, 5), slips = tremolo(s, 17 + 6 * s.rng(), 0.6, seconds, 'sawtooth')
  swell(e.gain, s.t, peak, seconds * 0.18, seconds, seconds * 0.3)
  for (const [k, share] of [[1, 0.8], [1.503, 0.5], [2.71, 0.35]] as const) {
    const o = osc(s, 'sawtooth', hz * k, s.t, seconds)
    o.frequency.linearRampToValueAtTime(hz * k * (0.94 + 0.2 * s.rng()), s.t + seconds * 0.4)
    o.frequency.linearRampToValueAtTime(to * k, s.t + seconds)
    o.connect(gain(s.ctx, share)).connect(grit)
  }
  for (const [f, q, share] of [[310, 9, 1], [720, 12, 0.8], [1340, 14, 0.5]] as const) grit.connect(filter(s.ctx, 'bandpass', f, q)).connect(gain(s.ctx, share)).connect(slips)
  slips.connect(e).connect(s.out)
}
/** Steel torn along its length: a scream that climbs as the strip runs out, a rip under it. */
function screams(s: Strike, hz: number, to: number, seconds: number, peak: number): void {
  const e = envelope(s.ctx), grit = shaper(s.ctx, 3), wow = tremolo(s, 27 + 9 * s.rng(), 0.42, seconds, 'triangle')
  swell(e.gain, s.t, peak, seconds * 0.12, seconds, seconds * 0.26)
  for (const [k, share] of [[1, 1], [1.341, 0.62], [2.09, 0.4], [3.17, 0.2]] as const) {
    const o = osc(s, 'sawtooth', hz * k, s.t, seconds)
    for (let i = 1; i <= 6; i++) o.frequency.linearRampToValueAtTime((hz + ((to - hz) * i) / 6) * k * (0.93 + 0.14 * s.rng()), s.t + (seconds * i) / 6)
    o.connect(gain(s.ctx, share * 0.5)).connect(grit)
  }
  grit.connect(filter(s.ctx, 'bandpass', 1900, 0.9)).connect(wow)
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', 3600, 1.6)).connect(gain(s.ctx, 0.5)).connect(wow)
  wow.connect(e)
  // The rip: many small breaks, so near one another that they are a roar.
  noise(s, s.t, seconds).connect(filter(s.ctx, 'lowpass', 520, 0.8)).connect(tremolo(s, 41, 0.9, seconds, 'square')).connect(gain(s.ctx, 0.9)).connect(e)
  e.connect(s.out)
}
/** Small steel on a hard floor: it strikes, hops, and runs out. */
function hops(s: Strike, hz: number, first: number, count: number, peak: number): void {
  let at = first, gap = 0.24
  for (let i = 0; i < count; i++) {
    const q = later(s, at), k = 0.72 ** i
    for (const [m, share] of [[1, 1], [2.76, 0.6], [5.4, 0.3]] as const) {
      const o = osc(q, 'sine', hz * m * (0.99 + 0.02 * s.rng()), q.t, 0.07), e = envelope(s.ctx)
      strike(e.gain, q.t, peak * share * k, 0.001, 0.07)
      o.connect(e).connect(s.out)
    }
    at += gap
    gap *= 0.62
  }
}
/** Something wet that gives: a grain of noise in a low throat. */
function gives(s: Strike, hz: number, seconds: number, peak: number): void {
  const grit = shaper(s.ctx, 4), e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.004, seconds)
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', hz, 2.2)).connect(grit).connect(filter(s.ctx, 'lowpass', hz * 3.4, 0.7)).connect(e).connect(s.out)
}
const snaps = (s: Strike, peak: number): void => { air(s, 'highpass', 1900, 0.8, 0.02, peak); air(s, 'bandpass', 900, 5, 0.045, peak * 0.9) }

type Cue = Extract<SoundName, `shutter.${string}` | `eat.${string}` | 'mug.breaks' | 'lamp.falls'>
export const SHUTTER_VOICE: Readonly<Record<Cue, (s: Strike) => void>> = {
  // Down out of their box, slat on slat, faster and faster, and home.
  'shutter.falls': (given) => {
    const s = into(given, 0.55)
    for (let i = 0; i < 13; i++) { const q = later(s, T.down * Math.sqrt((i + 0.4) / 13)); air(q, 'bandpass', 2300 + 500 * s.rng(), 2.4, 0.045, 0.5); plate(q, 190 + 9 * i, 0.09, 0.16, 1.5) }
    const home = later(s, T.down)
    thud(home, 41, 0.6, 1.5)
    plate(home, 88, 1.3, 0.5)
    air(home, 'lowpass', 1300, 0.7, 0.14, 1.2)
    rattles(later(home, 0.05), 8, 0.5, 0.28)
  },
  // Some tonnes against it, and the whole wall of it rings.
  'shutter.blow': (given) => {
    const s = into(given, 0.7)
    thud(s, 34, 0.85, 1.9)
    air(s, 'lowpass', 700, 0.8, 0.2, 1.6)
    air(s, 'bandpass', 1900, 0.8, 0.07, 0.8)
    plate(s, between(s.rng, [66, 79]), 2.1, 0.5, 0.8)
    rattles(later(s, 0.06), 14, 0.9, 0.34)
    groans(later(s, 0.1), 92, 70, 0.7, 0.2)
  },
  // One screw let go: it sings past, strikes, and hops away over the floor.
  'shutter.screw': (given) => {
    const s = into(given, 0.34), hz = between(s.rng, [2700, 3900]), o = osc(s, 'sine', hz * 1.12, s.t, 0.34), e = envelope(s.ctx)
    o.frequency.exponentialRampToValueAtTime(hz * 0.74, s.t + 0.32)
    strike(e.gain, s.t, 0.8, 0.002, 0.32)
    o.connect(e).connect(s.out)
    air(s, 'highpass', 4200, 0.7, 0.03, 0.9)
    hops(s, between(s.rng, [3300, 4600]), 0.36 + 0.14 * s.rng(), 5, 0.62)
  },
  // Points on steel, slowly, till one goes in.
  'shutter.finds': (given) => {
    const s = into(given, 0.5), seconds = 0.62, e = envelope(s.ctx), f = filter(s.ctx, 'bandpass', 2100, 7), sticks = tremolo(s, 46, 0.85, seconds, 'sawtooth')
    f.frequency.setValueAtTime(1800, s.t)
    f.frequency.linearRampToValueAtTime(3700, s.t + seconds)
    swell(e.gain, s.t, 0.9, 0.08, seconds, 0.12)
    noise(s, s.t, seconds).connect(f).connect(sticks).connect(e).connect(s.out)
    osc(s, 'triangle', 2440, s.t, seconds).connect(gain(s.ctx, 0.12)).connect(sticks)
    const goes = later(s, 0.1)
    air(goes, 'bandpass', 1300, 2, 0.06, 1.3)
    plate(goes, 205, 0.5, 0.42, 1.3)
    thud(goes, 82, 0.16, 0.9)
  },
  'shutter.bends': (given) => {
    const s = into(given, 0.62)
    groans(s, 61, 88, 1.5, 0.95)
    for (const at of [0.22, 0.5, 0.61, 0.98]) { const q = later(s, at); snaps(q, 0.42); plate(q, 260 + 120 * s.rng(), 0.24, 0.2, 1.3) }
  },
  'shutter.gives': (given) => {
    const s = into(given, 0.68)
    thud(s, 58, 0.4, 1.3)
    air(s, 'bandpass', 1500, 0.9, 0.09, 1.4)
    plate(s, 118, 1.1, 0.48, 1.2)
    groans(later(s, 0.04), 104, 66, 0.9, 0.6)
    rattles(later(s, 0.1), 7, 0.5, 0.3)
  },
  // Three pulls, as it is seen to come (assets/looks/brochure/shutters/tear.ts `peeled`), each higher than the last.
  'shutter.peels': (given) => {
    const s = into(given, 0.85), long = T.peeled - T.peels
    for (const [at, seconds, hz, to] of [[0, 0.26, 640, 860], [0.31, 0.3, 700, 1080], [0.67, 0.33, 820, 1480]] as const) {
      const q = later(s, at * long)
      snaps(q, 0.6)
      screams(q, hz, to, seconds * long, 0.85)
      groans(q, 74, 96, seconds * long, 0.34)
    }
    const off = later(s, long)
    plate(off, 131, 0.9, 0.4, 1.2)
    rattles(off, 6, 0.6, 0.26)
  },
  'shutter.bursts': (given) => {
    const s = into(given, 0.72)
    thud(s, 37, 0.8, 1.8)
    air(s, 'lowpass', 1700, 0.7, 0.34, 1.6)
    for (const [at, hz] of [[0, 71], [0.09, 104], [0.21, 156], [0.3, 88]] as const) plate(later(s, at), hz * (0.95 + 0.1 * s.rng()), 1.3, 0.36, 1.1)
    screams(later(s, 0.04), 900, 560, 0.55, 0.5)
    rattles(later(s, 0.12), 18, 1.3, 0.42)
    hops(s, 2900, 0.7, 5, 0.22)
  },
  'mug.breaks': (given) => {
    const s = into(given, 0.42)
    air(s, 'highpass', 2600, 0.7, 0.035, 1.3)
    for (const [hz, share] of [[2130, 1], [3370, 0.8], [5120, 0.55], [7240, 0.3]] as const) { const o = osc(s, 'sine', hz, s.t, 0.12), e = envelope(s.ctx); strike(e.gain, s.t, 0.6 * share, 0.001, 0.12); o.connect(e).connect(s.out) }
    for (let i = 0; i < 6; i++) hops(s, 3900 + 2400 * s.rng(), 0.05 + 0.07 * i + 0.04 * s.rng(), 2, 0.2)
  },
  // A battery lamp out of a hand: its case, its handle, and it rolls.
  'lamp.falls': (given) => {
    const s = into(given, 1.6)
    for (const [at, k] of [[0, 1], [0.19, 0.55], [0.3, 0.32]] as const) { const q = later(s, at); thud(q, 150, 0.09, 0.9 * k); air(q, 'bandpass', 1150, 2.4, 0.05, 1.1 * k); plate(q, 640, 0.14, 0.18 * k, 1.2) }
    air(later(s, 0.36), 'bandpass', 760, 2, 0.5, 0.2, 0.06)
  },
  // Jaws shut on a man in a coat: the weight of them, cloth, and what is in it.
  'eat.takes': (given) => {
    const s = into(given, 0.8)
    thud(s, 52, 0.3, 1.6)
    gives(s, 620, 0.16, 1.5)
    for (const at of [0.03, 0.07, 0.085, 0.14, 0.23]) snaps(later(s, at + 0.01 * s.rng()), 0.75)
    gives(later(s, 0.1), 380, 0.24, 1)
    air(later(s, 0.06), 'bandpass', 1900, 1, 0.2, 0.3, 0.03)
  },
  'eat.shakes': (given) => {
    const s = into(given, 1.5)
    air(s, 'bandpass', 640, 0.9, 0.26, 0.7, 0.12)
    const hit = later(s, 0.15)
    thud(hit, 70, 0.16, 0.9)
    gives(hit, 460, 0.12, 0.9)
    snaps(later(hit, 0.02), 0.3)
  },
  // Down: the throat opens, takes it, and shuts behind it.
  'eat.swallows': (given) => {
    const s = into(given, 0.75), o = osc(s, 'sine', 96, s.t, 0.62), e = envelope(s.ctx)
    o.frequency.linearRampToValueAtTime(168, s.t + 0.2)
    o.frequency.exponentialRampToValueAtTime(48, s.t + 0.6)
    swell(e.gain, s.t, 1.1, 0.12, 0.62, 0.3)
    o.connect(e).connect(s.out)
    gives(later(s, 0.05), 300, 0.2, 1.1)
    gives(later(s, 0.27), 210, 0.26, 1.2)
    air(later(s, 0.5), 'bandpass', 420, 1.4, 0.6, 0.4, 0.2)
  },
}
