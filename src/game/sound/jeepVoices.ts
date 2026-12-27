/** A jeep on the road, heard at night (R340; numbers in src/core/data/jeepSound.ts): the bell of its open door, the key, the motor, and what is done to it. */
import { JEEP_SOUND as J } from '../../core/data/jeepSound.ts'
import type { SoundName } from '../../contract/view.ts'
import { between, envelope, filter, gain, noise, osc, shaper, strike, swell, tremolo, type Strike } from './synth.ts'

const into = (s: Strike, level: number): Strike => { const g = gain(s.ctx, level); g.connect(s.out); return { ...s, out: g } }
const later = (s: Strike, seconds: number): Strike => ({ ...s, t: s.t + seconds })

/** Sheet metal under a blow: a dull body, its ring and its rattle. */
function sheet(s: Strike, hz: number, seconds: number, peak: number): void {
  const body = envelope(s.ctx), rattle = envelope(s.ctx)
  strike(body.gain, s.t, peak, 0.003, 0.12)
  noise(s, s.t, 0.14).connect(filter(s.ctx, 'lowpass', hz * 5, 0.8)).connect(body).connect(s.out)
  strike(rattle.gain, s.t, peak * 0.35, 0.006, seconds)
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', hz * 11, 2.4)).connect(tremolo(s, 31, 0.8, seconds, 'square')).connect(rattle).connect(s.out)
  for (const [k, share, lasts] of [[1, 0.7, 1], [1.73, 0.4, 0.6], [2.61, 0.26, 0.4], [4.07, 0.12, 0.25]] as const) {
    const o = osc(s, 'triangle', hz * k * (0.98 + s.rng() * 0.04), s.t, seconds * lasts), e = envelope(s.ctx)
    strike(e.gain, s.t, peak * share, 0.003, seconds * lasts)
    o.connect(e).connect(s.out)
  }
}
function thump(s: Strike, hz: number, toHz: number, seconds: number, peak: number): void {
  const o = osc(s, 'sine', hz, s.t, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(toHz, s.t + seconds)
  strike(e.gain, s.t, peak, 0.004, seconds)
  o.connect(e).connect(s.out)
}
/** An old four-cylinder: its firing at `hz`, uneven by one in four, a rough body, valves over it and the road's own rush when it goes. */
function motor(s: Strike, { hz, seconds }: { readonly hz: number; readonly seconds: number }, road: number, peak = 1): void {
  const e = envelope(s.ctx), lap = seconds * 0.36
  swell(e.gain, s.t, peak, lap, seconds, lap)
  e.connect(s.out)
  const grit = shaper(s.ctx, 3.2)
  grit.connect(filter(s.ctx, 'lowpass', 300 + hz * 7, 0.8)).connect(tremolo(s, hz / 4, 0.42, seconds)).connect(e)
  for (const [k, share, type] of [[1, 0.7, 'sawtooth'], [0.5, 0.5, 'square'], [2.01, 0.34, 'sawtooth'], [3.5, 0.12, 'triangle']] as const) osc(s, type, hz * k * (0.992 + s.rng() * 0.016), s.t, seconds).connect(gain(s.ctx, share)).connect(grit)
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', 2600, 3)).connect(tremolo(s, hz / 2, 0.95, seconds, 'square')).connect(gain(s.ctx, 0.08)).connect(e)
  if (road > 0) noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', 520, 0.5)).connect(gain(s.ctx, road)).connect(e)
}
/** The starter turning a cold motor over: a whine that labours, `beats` compressions a second. */
function starter(s: Strike, seconds: number, peak: number): void {
  const v = J.starter, e = envelope(s.ctx)
  swell(e.gain, s.t, peak, 0.05, seconds, 0.09)
  e.connect(s.out)
  const labour = tremolo(s, v.beats, 0.72, seconds)
  labour.connect(e)
  const o = osc(s, 'sawtooth', v.hz, s.t, seconds)
  o.frequency.linearRampToValueAtTime(v.hz * 0.86, s.t + seconds)
  o.connect(shaper(s.ctx, 2)).connect(filter(s.ctx, 'bandpass', 640, 0.7)).connect(labour)
  osc(s, 'triangle', v.hz * 7.1, s.t, seconds).connect(gain(s.ctx, 0.16)).connect(labour)
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', 1500, 1.2)).connect(gain(s.ctx, 0.3)).connect(labour)
}
function pop(s: Strike, peak: number): void {
  thump(s, 120, 40, 0.16, peak)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak * 0.8, 0.002, 0.11)
  noise(s, s.t, 0.12).connect(filter(s.ctx, 'lowpass', 900, 0.9)).connect(e).connect(s.out)
}

/** R430: springs or leather under a weight: a note that slides, stuck and let go of again and again. */
function creak(s: Strike, [from, to]: readonly [number, number] | readonly number[], seconds: number, peak: number): void {
  const e = envelope(s.ctx), o = osc(s, 'sawtooth', from!, s.t, seconds)
  o.frequency.linearRampToValueAtTime(to!, s.t + seconds)
  swell(e.gain, s.t, peak * 0.4, seconds * 0.3, seconds, seconds * 0.4)
  o.connect(filter(s.ctx, 'bandpass', from! * 3.4, 3)).connect(tremolo(s, 23 + 8 * s.rng(), 0.85, seconds, 'triangle')).connect(e).connect(s.out)
}
/** Claws set down on sheet iron, `n` of them within so long. */
function ticks(s: Strike, n: number, within: number, peak: number): void {
  for (let k = 0; k < n; k++) { const at = later(s, (k / n) * within + s.rng() * 0.03), e = envelope(s.ctx); strike(e.gain, at.t, peak * (0.6 + 0.4 * s.rng()), 0.001, 0.045); osc(at, 'triangle', between(s.rng, [1500, 2300]), at.t, 0.05).connect(e).connect(s.out) }
}
/** Small notes of glass. */
function rings(s: Strike, hz: readonly [number, number], n: number, within: number, peak: number): void {
  for (let k = 0; k < n; k++) { const at = later(s, s.rng() * within), e = envelope(s.ctx); strike(e.gain, at.t, peak * (0.5 + 0.5 * s.rng()), 0.001, 0.12); osc(at, 'sine', between(s.rng, hz), at.t, 0.13).connect(e).connect(s.out) }
}

type JeepCue = Extract<SoundName, `jeep.${string}`>
export const JEEP_VOICE: Readonly<Record<JeepCue, (s: Strike) => void>> = {
  'jeep.bell': (s) => {
    const v = J.bell, i = into(s, v.level)
    v.hz.forEach((hz, k) => {
      const at = later(i, k * v.gap), e = envelope(s.ctx)
      strike(e.gain, at.t, 1, 0.004, v.seconds)
      osc(at, 'sine', hz, at.t, v.seconds).connect(e)
      osc(at, 'sine', hz * 2.76, at.t, v.seconds * 0.4).connect(gain(s.ctx, 0.18)).connect(e)
      e.connect(i.out)
    })
  },
  'jeep.door': (s) => { const i = into(s, J.door.level); sheet(i, 150, 0.22, 0.5); thump(later(i, 0.05), 105, 48, 0.2, 0.9); sheet(later(i, 0.09), 420, 0.1, 0.3) },
  'jeep.fits': (s) => { const i = into(s, J.fits.level); thump(i, 130, 60, 0.18, 0.7); sheet(later(i, 0.35), 330, 0.2, 0.5); sheet(later(i, 0.8), 240, 0.34, 0.8); thump(later(i, 0.82), 95, 45, 0.24, 0.9) },
  'jeep.dead': (s) => { const i = into(s, J.dead.level); sheet(i, 900, 0.05, 0.6); sheet(later(i, 0.11), 700, 0.05, 0.4) },
  'jeep.ticks': (s) => sheet(into(s, J.ticks.level), 2300, 0.02, 0.5),
  'jeep.starter': (s) => starter(into(s, J.starter.level), J.starter.seconds, 1),
  'jeep.coughs': (s) => { const i = into(s, J.coughs.level); pop(i, 1); pop(later(i, 0.13), 0.7); pop(later(i, 0.21), 0.4); motor(later(i, 0.02), { hz: 20, seconds: J.coughs.seconds }, 0, 0.5) },
  'jeep.catches': (s) => {
    const i = into(s, J.catches.level)
    pop(i, 0.9); pop(later(i, 0.1), 0.8)
    motor(later(i, 0.08), { hz: 34, seconds: 0.8 }, 0, 0.8); motor(later(i, 0.4), { hz: 56, seconds: 0.8 }, 0, 1); motor(later(i, 0.85), { hz: 36, seconds: J.catches.seconds - 0.4 }, 0, 0.8)
  },
  'jeep.idles': (s) => motor(into(s, J.motor.idles.level), J.motor.idles, 0),
  'jeep.rolls': (s) => motor(into(s, J.motor.rolls.level), J.motor.rolls, 0.16),
  'jeep.drives': (s) => motor(into(s, J.motor.drives.level), J.motor.drives, 0.36),
  'jeep.bites': (s) => {
    const v = J.bites, i = into(s, v.level), e = envelope(s.ctx), f = filter(s.ctx, 'bandpass', v.hz[0]!, 0.9)
    f.frequency.linearRampToValueAtTime(v.hz[1]!, s.t + v.seconds)
    swell(e.gain, s.t, 1, 0.05, v.seconds, 0.3)
    noise(s, s.t, v.seconds + 0.05).connect(f).connect(e).connect(i.out)
    for (let k = 0; k < v.stones; k++) { const t = s.t + v.seconds * s.rng(), g = envelope(s.ctx); strike(g.gain, t, 0.35 * s.rng(), 0.003, 0.03); noise(s, t, 0.05).connect(filter(s.ctx, 'bandpass', v.stoneHz * (0.7 + 0.7 * s.rng()), 7)).connect(g).connect(i.out) }
  },
  'jeep.verge': (s) => {
    const v = J.verge, i = into(s, v.level), e = envelope(s.ctx)
    swell(e.gain, s.t, 0.9, 0.08, v.seconds, 0.4)
    noise(s, s.t, v.seconds + 0.05).connect(filter(s.ctx, 'lowpass', v.hz * 2.4, 0.8)).connect(tremolo(s, 17, 0.7, v.seconds)).connect(e).connect(i.out)
    for (let k = 0; k < v.thuds; k++) { const t = s.t + (v.seconds * (k + 0.5 * s.rng())) / v.thuds, g = envelope(s.ctx), o = osc(s, 'sine', v.thudHz, t, 0.2); strike(g.gain, t, 0.8, 0.005, 0.14); o.connect(g).connect(i.out) }
  },
  'jeep.horn': (s) => {
    const v = J.horn, i = into(s, v.level), e = envelope(s.ctx), grit = shaper(s.ctx, 3)
    swell(e.gain, s.t, 0.8, 0.018, v.seconds, 0.09)
    grit.connect(filter(s.ctx, 'bandpass', 1150, 0.55)).connect(e).connect(i.out)
    for (const [k, hz] of v.hz.entries()) {
      const o = osc(s, 'sawtooth', hz * 0.97, s.t, v.seconds + 0.1)
      o.frequency.linearRampToValueAtTime(hz, s.t + 0.05)
      o.connect(gain(s.ctx, k === 0 ? 0.6 : 0.5)).connect(grit)
      osc(s, 'square', hz * 2.003, s.t, v.seconds + 0.1).connect(gain(s.ctx, 0.12)).connect(grit)
    }
  },
  'jeep.wipes': (s) => {
    const v = J.wipes, i = into(s, v.level), e = envelope(s.ctx), rub = envelope(s.ctx), o = osc(s, 'sawtooth', v.hz[0], s.t, v.seconds)
    o.frequency.linearRampToValueAtTime(v.hz[1], s.t + v.seconds * 0.45)
    o.frequency.linearRampToValueAtTime(v.hz[2], s.t + v.seconds)
    swell(e.gain, s.t + 0.08, 0.28, 0.2, v.seconds - 0.1, 0.35)
    o.connect(filter(s.ctx, 'bandpass', v.hz[1], 5)).connect(tremolo(s, 37, 0.7, v.seconds)).connect(e).connect(i.out)
    swell(rub.gain, s.t, 0.5, 0.15, v.seconds, 0.2)
    noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', v.rubHz, 0.8)).connect(rub).connect(i.out)
    thump(later(i, v.seconds), v.knockHz, v.knockHz * 0.6, 0.07, 0.5)
  },
  'jeep.brakes': (s) => {
    const v = J.brakes, i = into(s, v.level), e = envelope(s.ctx), o = osc(s, 'sawtooth', v.hz[0], s.t, v.seconds)
    o.frequency.linearRampToValueAtTime(v.hz[1], s.t + v.seconds)
    swell(e.gain, s.t, 0.5, 0.08, v.seconds, 0.25)
    o.connect(filter(s.ctx, 'bandpass', 1500, 6)).connect(tremolo(s, 43, 0.6, v.seconds)).connect(e).connect(i.out)
    noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', 900, 0.8)).connect(gain(s.ctx, 0.7)).connect(e)
  },
  'jeep.stops': (s) => {
    const i = into(s, J.stops.level)
    motor(i, { hz: 30, seconds: 0.7 }, 0, 0.8)
    for (const [k, at] of [0.3, 0.48, 0.7, 0.98].entries()) pop(later(i, at), 0.8 - k * 0.15)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + 0.6, 0.35, 0.3, 1.2, 0.8)
    noise(s, s.t + 0.6, 1.2).connect(filter(s.ctx, 'highpass', 3200)).connect(e).connect(i.out)
  },
  'jeep.cools': (s) => {
    const v = J.cools, i = into(s, v.level)
    for (let k = 0; k < 4; k++) { const at = later(i, s.rng() * v.seconds), e = envelope(s.ctx); strike(e.gain, at.t, 0.5 + 0.5 * s.rng(), 0.001, 0.05); osc(at, 'triangle', between(s.rng, [v.hz[0], v.hz[1]]), at.t, 0.06).connect(e).connect(i.out) }
    const h = envelope(s.ctx)
    swell(h.gain, s.t, 0.18, 0.4, v.seconds, 0.5)
    noise(s, s.t, v.seconds).connect(filter(s.ctx, 'highpass', 4200)).connect(h).connect(i.out)
  },
  'jeep.struck': (s) => { const i = into(s, J.struck.level); sheet(i, between(s.rng, [88, 150]), between(s.rng, [0.35, 0.6]), 1); thump(i, 100, 38, 0.3, 1); if (s.rng() < 0.5) sheet(later(i, between(s.rng, [0.1, 0.22])), between(s.rng, [180, 300]), 0.25, 0.5) },
  // R430. What is left in the battery: a turn and a half of the starter, slower and slower.
  'jeep.groans': (s) => { const v = J.groans, i = into(s, v.level); starter(i, v.seconds * 0.6, 0.8); creak(later(i, 0.08), [150, 62], v.seconds, 0.7); thump(later(i, v.seconds), 60, 38, 0.2, 0.4) },
  // A dry hinge, a little to and a little back.
  'jeep.sways': (s) => { const i = into(s, J.sways.level); creak(i, [540, 690], 0.5, 0.6); creak(later(i, 0.72), [610, 480], 0.34, 0.35) },
  // A thin door thrown to: its sheet, its latch, the glass loose in its frame.
  'jeep.shuts': (s) => { const i = into(s, J.shuts.level); thump(i, 130, 42, 0.24, 1); sheet(i, 175, 0.24, 0.75); sheet(later(i, 0.035), 520, 0.1, 0.5); rings(later(i, 0.03), [1900, 3300], 5, 0.16, 0.22) },
  // Drawn to: rubber against rubber, the two teeth of the latch, and the night outside of it.
  'jeep.clicks': (s) => {
    const i = into(s, J.clicks.level), e = envelope(s.ctx)
    swell(e.gain, s.t, 0.2, 0.08, 0.3, 0.12)
    noise(s, s.t, 0.3).connect(filter(s.ctx, 'lowpass', 420, 0.8)).connect(e).connect(i.out)
    sheet(later(i, 0.2), 1250, 0.035, 0.45); thump(later(i, 0.31), 120, 70, 0.1, 0.5); sheet(later(i, 0.31), 880, 0.05, 0.75)
  },
  'jeep.grips': (s) => { const i = into(s, J.grips.level); creak(i, [620, 760], 0.16, 0.5); sheet(later(i, 0.12), 1500, 0.03, 0.25) },
  // Two feet of it on the sheet, one after the other, and the springs going down under the weight.
  'jeep.mounts': (s) => { const v = J.mounts, i = into(s, v.level); sheet(i, 74, 0.5, 1); thump(i, 82, 30, 0.42, 1); sheet(later(i, 0.11), 96, 0.42, 0.7); thump(later(i, 0.11), 70, 30, 0.3, 0.7); ticks(later(i, 0.02), 4, 0.2, 0.4); creak(later(i, 0.16), v.creakHz, v.seconds, 0.6); creak(later(i, 0.62), [v.creakHz[1], v.creakHz[0] * 0.9], v.seconds * 0.6, 0.35) },
  'jeep.treads': (s) => { const i = into(s, J.treads.level); ticks(i, 3, 0.34, 0.6); thump(later(i, 0.1), 190, 120, 0.12, 0.55); sheet(later(i, 0.1), 130, 0.16, 0.3); thump(later(i, 0.42), 150, 105, 0.12, 0.4) },
  'jeep.springs': (s) => { const v = J.springs, i = into(s, v.level); sheet(i, 110, 0.2, 0.55); creak(i, v.creakHz, v.seconds, 0.7); creak(later(i, 0.4), [v.creakHz[1], v.creakHz[0]], v.seconds * 0.7, 0.4); thump(later(i, 0.3), 70, 34, 0.3, 0.55) },
  // Three claws down painted steel, never quite together.
  'jeep.claws': (s) => {
    const v = J.claws, i = into(s, v.level)
    for (let k = 0; k < 3; k++) {
      const at = later(i, k * between(s.rng, [0.03, 0.08])), e = envelope(s.ctx), q = filter(s.ctx, 'bandpass', v.hz[0] * (1 - 0.13 * k), 5)
      swell(e.gain, at.t, 0.75 - 0.15 * k, 0.05, v.seconds, 0.2)
      q.frequency.setValueAtTime(v.hz[0] * (1 - 0.13 * k), at.t); q.frequency.exponentialRampToValueAtTime(v.hz[1] * (1 - 0.13 * k), at.t + v.seconds)
      noise(at, at.t, v.seconds).connect(q).connect(tremolo(at, 46 + 9 * k, 0.7, v.seconds, 'square')).connect(e).connect(i.out)
      const o = osc(at, 'sawtooth', v.hz[0] * 0.31, at.t, v.seconds), g = envelope(s.ctx)
      o.frequency.exponentialRampToValueAtTime(v.hz[1] * 0.3, at.t + v.seconds)
      swell(g.gain, at.t, 0.1, 0.06, v.seconds, 0.2)
      o.connect(filter(s.ctx, 'bandpass', 1700, 4)).connect(g).connect(i.out)
    }
    sheet(later(i, 0.05), 210, 0.4, 0.22)
  },
  // Air out of two nostrils against the pane, and the pane's own small answer.
  'jeep.fogs': (s) => {
    const v = J.fogs, i = into(s, v.level), e = envelope(s.ctx), low = envelope(s.ctx)
    strike(e.gain, s.t, 0.9, 0.035, v.seconds)
    noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', 900, 0.8)).connect(tremolo(s, 27, 0.35, v.seconds)).connect(e).connect(i.out)
    strike(low.gain, s.t, 0.7, 0.03, v.seconds * 0.8)
    noise(s, s.t, v.seconds).connect(filter(s.ctx, 'lowpass', 260, 1.2)).connect(low).connect(i.out)
    rings(later(i, 0.05), [420, 640], 2, 0.05, 0.2)
  },
  'jeep.glass': (s) => {
    const v = J.glass, i = into(s, v.level), e = envelope(s.ctx)
    strike(e.gain, s.t, 0.9, 0.002, 0.16)
    noise(s, s.t, 0.2).connect(filter(s.ctx, 'highpass', 2600)).connect(e).connect(i.out)
    for (let k = 0; k < 12; k++) { const at = later(i, 0.03 + s.rng() * s.rng() * v.seconds), g = envelope(s.ctx); strike(g.gain, at.t, 0.35 * s.rng() + 0.08, 0.001, 0.09); osc(at, 'sine', between(s.rng, [2300, 6100]), at.t, 0.1).connect(g).connect(i.out) }
  },
}
