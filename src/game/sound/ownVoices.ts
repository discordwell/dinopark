/** What the player built, heard at night (R287, R294; numbers in src/core/data/ownSound.ts): his gondola's motor, horn and cabins, and a fountain that still runs. */
import { OWN_SOUND as O } from '../../core/data/ownSound.ts'
import type { SoundName } from '../../contract/view.ts'
import { GLASS_SOUND } from '../../core/data/glassSound.ts'
import { paneGives, paneGone, paneStruck } from './paneVoices.ts'
import { between, envelope, filter, gain, noise, osc, shaper, strike, swell, tremolo, type Strike } from './synth.ts'

const into = (s: Strike, level: number): Strike => { const g = gain(s.ctx, level); g.connect(s.out); return { ...s, out: g } }
const later = (s: Strike, seconds: number): Strike => ({ ...s, t: s.t + seconds })

/** Struck iron: a short burst through a band, and its ring. */
function clang(s: Strike, hz: number, seconds: number, peak: number): void {
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.004, 0.09)
  noise(s, s.t, 0.1).connect(filter(s.ctx, 'bandpass', hz * 1.6, 1.4)).connect(e).connect(s.out)
  for (const [k, share, lasts] of [[1, 0.6, 1], [1.51, 0.32, 0.7], [2.37, 0.2, 0.45]] as const) {
    const o = osc(s, 'triangle', hz * k * (0.985 + s.rng() * 0.03), s.t, seconds * lasts), r = envelope(s.ctx)
    strike(r.gain, s.t, peak * share, 0.004, seconds * lasts)
    o.connect(r).connect(s.out)
  }
}
function thud(s: Strike, hz: number, toHz: number, seconds: number, peak: number): void {
  const o = osc(s, 'sine', hz, s.t, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(toHz, s.t + seconds)
  strike(e.gain, s.t, peak, 0.005, seconds)
  o.connect(e).connect(s.out)
}
/** A mains motor turning over at `hz`, for so long, its ends laid over the grain before it and after. */
function turning(s: Strike, hz: number, wheelHz: number, seconds: number, low: number, air: number): void {
  const e = envelope(s.ctx), lap = seconds * 0.34
  swell(e.gain, s.t, 1, lap, seconds, lap)
  e.connect(s.out)
  const beat = tremolo(s, wheelHz, 0.4, seconds)
  beat.connect(filter(s.ctx, 'lowpass', low, 0.9)).connect(e)
  for (const [k, share, type] of [[1, 0.9, 'sawtooth'], [2, 0.6, 'triangle'], [3.02, 0.26, 'sawtooth'], [6, 0.1, 'sine']] as const) osc(s, type, hz * k * (0.997 + s.rng() * 0.006), s.t, seconds).connect(gain(s.ctx, share)).connect(beat)
  // The cable over its sheaves.
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', 840, 1.1)).connect(tremolo(s, wheelHz * 0.63, 0.7, seconds)).connect(gain(s.ctx, air)).connect(e)
}
function runUp(s: Strike, from: number, to: number, seconds: number, peak: number): void {
  const o = osc(s, 'sawtooth', from, s.t, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(to, s.t + seconds * 0.9)
  swell(e.gain, s.t, peak, 0.12, seconds, seconds * 0.35)
  o.connect(shaper(s.ctx, 2.2)).connect(filter(s.ctx, 'lowpass', 420, 1)).connect(e).connect(s.out)
}
/** Iron under a weight, that gives a little: a bowed note that catches. */
function creak(s: Strike, [low, high]: readonly [number, number], seconds: number, peak: number): void {
  const a = between(s.rng, [low, high]), b = a * between(s.rng, [0.72, 1.3])
  const o = osc(s, 'sawtooth', a, s.t, seconds), e = envelope(s.ctx)
  o.frequency.linearRampToValueAtTime(b, s.t + seconds * 0.7)
  swell(e.gain, s.t, peak, seconds * 0.25, seconds, seconds * 0.4)
  o.connect(tremolo(s, between(s.rng, [21, 34]), 0.95, seconds, 'square')).connect(filter(s.ctx, 'bandpass', a * 4.2, 5)).connect(e).connect(s.out)
}
function horn(s: Strike): void {
  const v = O.horn, e = envelope(s.ctx)
  swell(e.gain, s.t, 0.5, 0.05, v.seconds, 0.12)
  const grit = shaper(s.ctx, 3)
  grit.connect(filter(s.ctx, 'lowpass', 1500, 0.8)).connect(e).connect(s.out)
  for (const hz of v.hz) for (const off of [0.996, 1.005]) osc(s, 'sawtooth', hz * off, s.t, v.seconds).connect(gain(s.ctx, 0.2)).connect(grit)
}
function water(s: Strike): void {
  const v = O.water, e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.36, v.seconds, v.seconds * 0.36)
  e.connect(s.out)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', between(s.rng, [620, 760]), 0.6)).connect(gain(s.ctx, 0.8)).connect(e)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'highpass', 2600)).connect(tremolo(s, between(s.rng, [5, 9]), 0.6, v.seconds)).connect(gain(s.ctx, 0.22)).connect(e)
}

/** Rain on thin boards close over the head: a low rush, and the drops one hears each. */
function onTheRoof(s: Strike): void {
  const v = O.rain, e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.38, v.seconds, v.seconds * 0.38)
  e.connect(s.out)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', 310, 0.7)).connect(gain(s.ctx, 0.5)).connect(e)
  for (let k = 0; k < v.taps; k++) {
    const t = s.t + s.rng() * (v.seconds - 0.05), tap = envelope(s.ctx)
    strike(tap.gain, t, 0.25 + 0.75 * s.rng() * s.rng(), 0.001, 0.03)
    noise(s, t, 0.04).connect(filter(s.ctx, 'bandpass', between(s.rng, [420, 1300]), 4)).connect(tap).connect(e)
  }
}

// ---------------------------------------------------------------- his coaster (R326)

const T = O.train

/** Air let go through a valve: a hiss that falls. */
function hiss(s: Strike, seconds: number, peak: number, hz: number): void {
  const e = envelope(s.ctx), f = filter(s.ctx, 'bandpass', hz, 0.7)
  f.frequency.exponentialRampToValueAtTime(hz * 0.35, s.t + seconds)
  swell(e.gain, s.t, peak, 0.02, seconds, seconds * 0.8)
  noise(s, s.t, seconds).connect(f).connect(e).connect(s.out)
}
/** The dispatcher's bell, rusted: strokes close together, each over the last one's ring. */
function bell(s: Strike): void {
  for (let k = 0; k < T.bell.strokes; k++) {
    const t = s.t + k * T.bell.gap + s.rng() * 0.012, e = envelope(s.ctx)
    strike(e.gain, t, 0.34 * (0.75 + s.rng() * 0.4), 0.002, k === T.bell.strokes - 1 ? 1.7 : 0.5)
    for (const [k2, share] of [[1, 1], [2.76, 0.5], [5.4, 0.25], [0.5, 0.3]] as const) osc(s, 'sine', T.bell.hz * k2 * (0.994 + s.rng() * 0.012), t, 1.8).connect(gain(s.ctx, share)).connect(e)
    e.connect(s.out)
  }
}
/** The dog of the lift falling from link to link, over the drag of the chain. */
function chain(s: Strike): void {
  const v = T.chain, gap = v.every / v.clacks
  for (let k = 0; k < v.clacks; k++) {
    const i = { ...s, t: s.t + k * gap + s.rng() * 0.008 }
    clang(i, v.hz * (k % 2 ? 0.94 : 1.03), 0.09, 0.55)
    thud(i, v.lowHz * 1.7, v.lowHz, 0.08, 0.7)
  }
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.4, 0.1, v.every * 1.25, 0.15)
  noise(s, s.t, v.every * 1.25).connect(filter(s.ctx, 'bandpass', 260, 1.2)).connect(tremolo(s, 1 / gap, 0.7, v.every * 1.25)).connect(e).connect(s.out)
}
/** Its wheels: a rumble one feels, and seven cars' knocks over a joint. */
function rolls(s: Strike): void {
  const v = T.rolls, e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.3, v.seconds, v.seconds * 0.35)
  e.connect(s.out)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'lowpass', 190, 0.9)).connect(tremolo(s, between(s.rng, [13, 19]), 0.5, v.seconds)).connect(gain(s.ctx, 1.1)).connect(e)
  osc(s, 'sawtooth', v.hz * between(s.rng, [0.94, 1.06]), s.t, v.seconds).connect(filter(s.ctx, 'lowpass', 240, 0.8)).connect(gain(s.ctx, 0.22)).connect(e)
  for (const at of v.knocks) { const i = { ...s, t: s.t + at + s.rng() * 0.02 }; thud(i, 128, 60, 0.09, 0.5); clang(i, 236, 0.08, 0.3) }
}
/** The wind it drags, and iron singing under it. */
function rush(s: Strike): void {
  const v = T.rush, e = envelope(s.ctx), f = filter(s.ctx, 'bandpass', v.hz[0], 0.8)
  f.frequency.linearRampToValueAtTime(v.hz[1], s.t + v.seconds * 0.5)
  f.frequency.linearRampToValueAtTime(v.hz[0], s.t + v.seconds)
  swell(e.gain, s.t, 0.9, v.seconds * 0.35, v.seconds, v.seconds * 0.4)
  noise(s, s.t, v.seconds).connect(f).connect(e).connect(s.out)
  osc(s, 'triangle', between(s.rng, [1720, 1900]), s.t, v.seconds).connect(tremolo(s, between(s.rng, [27, 36]), 0.8, v.seconds)).connect(gain(s.ctx, 0.05)).connect(e)
}
/** Over the crest: the chain lets go, a breath of nothing, and all of its weight. */
function falls(s: Strike): void {
  const v = T.falls
  clang(s, 190, 0.5, 0.7)
  const i = later(s, 0.35), e = envelope(s.ctx), f = filter(s.ctx, 'lowpass', 120, 0.8)
  f.frequency.exponentialRampToValueAtTime(1500, i.t + v.seconds * 0.55)
  swell(e.gain, i.t, 1, v.seconds * 0.5, v.seconds, v.seconds * 0.35)
  noise(i, i.t, v.seconds).connect(f).connect(tremolo(i, 17, 0.35, v.seconds)).connect(e).connect(s.out)
}
/** R438, from the front seat, after the second with nothing in it: all of its weight, going away under him, and the air. */
function down(s: Strike): void {
  const v = T.down, e = envelope(s.ctx), f = filter(s.ctx, 'lowpass', 180, 0.7), air = filter(s.ctx, 'bandpass', 520, 0.6)
  f.frequency.exponentialRampToValueAtTime(2100, s.t + v.seconds * 0.6)
  air.frequency.linearRampToValueAtTime(1500, s.t + v.seconds * 0.7)
  swell(e.gain, s.t, 1, v.seconds * 0.45, v.seconds, v.seconds * 0.4)
  noise(s, s.t, v.seconds).connect(f).connect(tremolo(s, 19, 0.3, v.seconds)).connect(e)
  noise(s, s.t, v.seconds).connect(air).connect(gain(s.ctx, 0.5)).connect(e)
  e.connect(s.out)
}
/** Braked: iron on iron, a high voice that will not hold its note, and seven cars closing up. */
function brakes(s: Strike): void {
  const v = T.brakes, e = envelope(s.ctx)
  swell(e.gain, s.t, 0.5, 0.18, v.seconds, 0.5)
  for (const k of [1, 1.013, 1.49]) {
    const o = osc(s, 'sawtooth', v.hz * k, s.t, v.seconds)
    o.frequency.linearRampToValueAtTime(v.hz * k * 0.86, s.t + v.seconds)
    o.connect(filter(s.ctx, 'bandpass', v.hz * 1.6, 3)).connect(tremolo(s, between(s.rng, [21, 29]), 0.6, v.seconds)).connect(gain(s.ctx, 0.3)).connect(e)
  }
  e.connect(s.out)
  for (let k = 0; k < 6; k++) { const i = later(s, v.seconds - 0.2 + k * 0.07); thud(i, 120, 55, 0.12, 0.7); clang(i, 205 - k * 6, 0.16, 0.4) }
  hiss(later(s, v.seconds + 0.25), 0.9, 0.5, 2600)
}
/** A small compressor, two strokes and a wheeze. */
function fills(s: Strike): void {
  const v = T.fills
  for (const at of [0, v.every * 0.46]) { const i = later(s, at + s.rng() * 0.01); thud(i, v.hz * 2.3, v.hz, 0.11, 0.9); hiss(i, 0.14, 0.5, 1300) }
}
/** The wind at the height of the climb: a low moan and the rain it carries. */
function wind(s: Strike): void {
  const v = T.wind, e = envelope(s.ctx), hz = between(s.rng, v.hz), f = filter(s.ctx, 'bandpass', hz, 5)
  f.frequency.linearRampToValueAtTime(hz * between(s.rng, [0.75, 1.35]), s.t + v.seconds)
  swell(e.gain, s.t, 1, v.seconds * 0.42, v.seconds, v.seconds * 0.45)
  noise(s, s.t, v.seconds).connect(f).connect(gain(s.ctx, 1.5)).connect(e)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'lowpass', 150)).connect(gain(s.ctx, 0.7)).connect(e)
  e.connect(s.out)
}

// ---------------------------------------------------------------- the high land's lift (R402)

const L = O.lift
/** Dry iron on iron, that cries from one note to another and will not hold either. */
function cries(s: Strike, from: number, to: number, seconds: number, peak: number): void {
  const e = envelope(s.ctx)
  swell(e.gain, s.t, peak, seconds * 0.2, seconds, seconds * 0.45)
  e.connect(s.out)
  const shakes = tremolo(s, between(s.rng, [23, 31]), 0.5, seconds)
  shakes.connect(filter(s.ctx, 'bandpass', (from + to) * 1.4, 1.6)).connect(e)
  for (const [k, share] of [[1, 0.5], [2.01, 0.34], [3.03, 0.2]] as const) { const o = osc(s, 'sawtooth', from * k, s.t, seconds); o.frequency.linearRampToValueAtTime(to * k, s.t + seconds * 0.75); o.connect(gain(s.ctx, share)).connect(shakes) }
}
/** Two little wheels on a cable, `count` how fast, 1 to 5. */
function runs(s: Strike, count: number): void {
  const v = L.runs, t = Math.max(0, Math.min(1, (count - 1) / 4)), e = envelope(s.ctx), hz = v.hz[0] + (v.hz[1] - v.hz[0]) * t
  swell(e.gain, s.t, 0.45 + 0.55 * t, v.seconds * 0.32, v.seconds, v.seconds * 0.4)
  e.connect(s.out)
  osc(s, 'triangle', hz * between(s.rng, [0.97, 1.03]), s.t, v.seconds).connect(tremolo(s, 6 + 13 * t, 0.45, v.seconds)).connect(gain(s.ctx, 0.5)).connect(e)
  osc(s, 'sawtooth', hz * 2.02, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', hz * 3, 3)).connect(gain(s.ctx, 0.16)).connect(e)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', v.hissHz[0] + (v.hissHz[1] - v.hissHz[0]) * t, 1.2)).connect(gain(s.ctx, 0.12 + 0.3 * t)).connect(e)
}
/** Thunder close by: the crack of it, and all its weight going away over the ridge. */
function thunder(s: Strike): void {
  const v = L.thunder, e = envelope(s.ctx), f = filter(s.ctx, 'lowpass', 900, 0.6)
  hiss(s, 0.22, 0.7, 2600)
  f.frequency.exponentialRampToValueAtTime(75, s.t + v.seconds * 0.8)
  swell(e.gain, s.t, 1, 0.06, v.seconds, v.seconds * 0.75)
  noise(s, s.t, v.seconds).connect(f).connect(tremolo(s, between(s.rng, [2.6, 3.8]), 0.55, v.seconds)).connect(gain(s.ctx, 1.4)).connect(e).connect(s.out)
  for (const at of [0.1, 0.75, 1.6]) thud(later(s, at + 0.2 * s.rng()), 62, 28, 0.9, 0.7)
}

type OwnCue = Extract<SoundName, `cable.${string}` | `lift.${string}` | `train.${string}` | `pane.${string}` | 'fountain.falls'>
export const OWN_VOICE: Readonly<Record<OwnCue, (s: Strike) => void>> = {
  'cable.horn': (s) => horn(into(s, O.horn.level)),
  'cable.starts': (s) => { const i = into(s, O.starts.level); clang(i, 210, 0.3, 0.8); thud(i, 90, 42, 0.2, 0.9); runUp(later(i, 0.12), O.starts.fromHz, O.starts.hz, O.starts.seconds, 0.8) },
  'cable.stops': (s) => { const i = into(s, O.stops.level); clang(i, 180, 0.26, 0.7); runUp(i, O.hum.hz, O.stops.toHz, O.stops.seconds, 0.7) },
  'cable.dies': (s) => {
    const i = into(s, O.dies.level)
    thud(i, 130, 30, 0.45, 1); clang(i, 145, 0.9, 0.9); clang(later(i, 0.09), 233, 0.6, 0.5)
    runUp(i, O.hum.hz, 9, O.dies.seconds, 0.8)
    creak(later(i, 0.7), O.creak.hz, 1.3, 0.6)
  },
  'cable.hum': (s) => turning(into(s, O.hum.level), O.hum.hz, O.hum.wheelHz, O.hum.seconds, 380, 0.34),
  'cable.idles': (s) => turning(into(s, O.idles.level), O.idles.hz, O.hum.wheelHz * 0.5, O.hum.seconds, 260, 0.06),
  'cable.motor': (s) => turning(into(s, O.motor.level), O.motor.hz, O.hum.wheelHz * 0.8, O.hum.seconds, 300, 0.12),
  'cable.clunk': (s) => { const i = into(s, O.clunk.level); thud(i, 110, 52, 0.22, 0.9); clang(i, 164, 0.5, 0.7); creak(later(i, 0.12), O.creak.hz, 0.6, 0.35) },
  'cable.mast': (s) => {
    const i = into(s, O.mast.level)
    for (let k = 0; k < O.mast.ticks; k++) clang(later(i, k * O.mast.gap), 330 + 30 * (k % 2), 0.12, 0.5)
    creak(later(i, O.mast.ticks * O.mast.gap), O.creak.hz, 1.1, 0.7)
  },
  'cable.creak': (s) => creak(into(s, O.creak.level), O.creak.hz, O.creak.seconds, 1),
  'cable.rung': (s) => clang(into(s, O.rung.level), O.rung.hz * between(s.rng, [0.94, 1.06]), 0.14, 0.7),
  'cable.rain': (s) => onTheRoof(into(s, O.rain.level)),
  'fountain.falls': (s) => water(into(s, O.water.level)),
  'lift.wheel': (s) => {
    const i = into(s, L.wheel.level)
    L.wheel.hz.forEach(([from, to], k) => cries(later(i, L.wheel.at[k]!), from * between(s.rng, [0.96, 1.04]), to, L.wheel.cries[k]!, 1 - 0.3 * k))
    thud(later(i, 2.2), L.wheel.knockHz, 60, 0.3, 0.7); clang(later(i, 2.2), 172, 0.6, 0.35)
  },
  'lift.runs': (s) => runs(into(s, L.runs.level), s.count ?? 3),
  'lift.lets': (s) => { const i = into(s, L.lets.level); clang(i, 205, 0.4, 0.8); thud(i, 105, 46, 0.25, 0.8); creak(later(i, 0.16), O.creak.hz, 0.6, 0.45) },
  'lift.bites': (s) => { const i = into(s, L.bites.level); cries(i, L.bites.hz, L.bites.hz * 0.72, L.bites.seconds, 0.8); thud(later(i, L.bites.seconds * 0.8), 98, 42, 0.3, 0.9); creak(later(i, L.bites.seconds), O.creak.hz, 0.9, 0.5) },
  'lift.hangs': (s) => { const i = into(s, L.hangs.level); runUp(i, 88, 16, L.hangs.seconds, 0.35); cries(i, 262, 148, 1.1, 0.4); creak(later(i, 1.2), O.creak.hz, 1.4, 0.7) },
  'lift.tooth': (s) => { const i = into(s, L.tooth.level); clang(i, L.tooth.hz * between(s.rng, [0.95, 1.05]), 0.1, 0.8); thud(i, 150, 80, 0.07, 0.5) },
  'lift.lowers': (s) => { const i = into(s, L.lowers.level), gap = L.lowers.every / L.lowers.clacks; for (let k = 0; k < L.lowers.clacks; k++) { const c = later(i, k * gap + s.rng() * 0.01); clang(c, L.lowers.hz * (k % 2 ? 0.93 : 1.04), 0.1, 0.5); thud(c, L.lowers.lowHz * 1.7, L.lowers.lowHz, 0.09, 0.6) } },
  'lift.lands': (s) => { const i = into(s, L.lands.level); thud(i, 82, 34, 0.5, 1); clang(i, 118, 0.9, 0.7); creak(later(i, 0.3), O.creak.hz, 0.8, 0.5) },
  'lift.knock': (s) => { const i = into(s, L.knock.level); thud(i, L.knock.hz, 36, L.knock.seconds * 0.6, 1); clang(i, 148, 0.4, 0.5); creak(later(i, 0.12), [90, 150], L.knock.seconds, 0.8) },
  // Points drawn slowly over boards: a tick at each seam, and the wood giving under the weight.
  'lift.leans': (s) => {
    const i = into(s, L.leans.level)
    hiss(i, L.leans.seconds, 0.22, 1400)
    for (let k = 0; k < L.leans.seams; k++) thud(later(i, (L.leans.seconds * (k + 0.5 * s.rng())) / L.leans.seams), between(s.rng, [210, 260]), 150, 0.05, 0.5)
    creak(later(i, L.leans.seconds * 0.55), [80, 126], 1.2, 0.8)
  },
  'lift.thunder': (s) => thunder(into(s, L.thunder.level)),
  'train.off': (s) => { const i = into(s, T.off.level); clang(i, 150, 0.4, 0.9); thud(i, 95, 40, 0.3, 1); hiss(later(i, 0.05), T.off.seconds, 0.8, 3200) },
  'train.bell': (s) => bell(into(s, T.bell.level)),
  'train.chain': (s) => chain(into(s, T.chain.level)),
  'train.rolls': (s) => rolls(into(s, T.rolls.level)),
  'train.rush': (s) => rush(into(s, T.rush.level)),
  'train.falls': (s) => falls(into(s, T.falls.level)),
  'train.brakes': (s) => brakes(into(s, T.brakes.level)),
  'train.fills': (s) => fills(into(s, T.fills.level)),
  'train.ready': (s) => { const i = into(s, T.ready.level); hiss(i, 0.35, 0.8, 2400); clang(later(i, 0.12), 172, 0.35, 0.8) },
  'train.creaks': (s) => creak(into(s, T.creaks.level), T.creaks.hz, T.creaks.seconds, 1),
  'train.wind': (s) => wind(into(s, T.wind.level)),
  // R438. He sits down: cloth on a wet bench, the car gives under him, and the bar comes down over his knees tooth by tooth.
  'train.sits': (s) => { const i = into(s, T.sits.level); hiss(i, 0.2, 0.35, 900); thud(i, 88, 52, 0.18, 0.9); creak(later(i, 0.05), [148, 196], 0.4, 0.3); for (let k = 0; k < T.bar.teeth; k++) clang(later(i, 0.06 + (k * T.bar.over) / T.bar.teeth), T.bar.hz * (1 + k * 0.03), 0.045, 0.45 + k * 0.07) },
  // Its latch, which he feels.
  'train.bar': (s) => { const i = into(s, T.bar.level); clang(i, T.bar.hz * 0.42, 0.24, 1); thud(i, 118, 56, 0.16, 1) },
  // The dog falls off the chain, and then nothing: the engine takes the world away for it (engine.ts).
  'train.still': (s) => { const i = into(s, T.still.level); clang(i, 190, 0.3, 0.7); thud(i, 120, 60, 0.12, 0.8) },
  'train.down': (s) => down(into(s, T.down.level)),
  'train.snaps': (s) => { const i = into(s, T.snaps.level); clang(i, 940, 0.03, 0.8); clang(later(i, 0.014), 1420, 0.025, 0.7); thud(i, 210, 90, 0.07, 0.9); hiss(later(i, 0.05), 0.4, 0.7, 700) },
  'pane.struck': (s) => paneStruck(into(s, GLASS_SOUND.level.struck)),
  'pane.gives': (s) => paneGives(into(s, GLASS_SOUND.level.gives)),
  'pane.gone': (s) => paneGone(into(s, GLASS_SOUND.level.gone)),
}
