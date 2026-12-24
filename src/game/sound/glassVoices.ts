/**
 * The glass tunnel's sounds by day (R351): something heavy against thick panes, claws running along them overhead, a wet slap. A pane is a
 * dull thump with a few high partials that do not agree.
 */
import { GLASS_SOUND as G } from '../../core/data/glassSound.ts'
import { envelope, filter, noise, osc, strike, type Strike } from './synth.ts'

/** A grain of glass: one crack running, one splinter landing. */
export function tick(s: Strike, t: number, hz: number, peak: number, seconds = 0.018): void {
  const n = noise(s, t, seconds + 0.01), e = envelope(s.ctx)
  strike(e.gain, t, peak, 0.0005, seconds)
  n.connect(filter(s.ctx, 'bandpass', hz, 7)).connect(e).connect(s.out)
}
/** A pane that has been hit and holds: the thump of it, and how it rings, `loose` the more the more broken it is. */
export function pane(s: Strike, t: number, heavy: number, loose = 0): void {
  const low = osc(s, 'sine', G.lowHz * (1.5 - heavy * 0.22), t, 0.34), e = envelope(s.ctx)
  low.frequency.exponentialRampToValueAtTime(G.lowHz * 0.42, t + 0.24)
  strike(e.gain, t, 0.95, 0.002, 0.3)
  low.connect(e).connect(s.out)
  const n = noise(s, t, 0.07), f = envelope(s.ctx)
  strike(f.gain, t, 0.5, 0.001, 0.055)
  n.connect(filter(s.ctx, 'lowpass', 900, 0.7)).connect(f).connect(s.out)
  for (const [i, hz] of G.ringHz.entries()) {
    const o = osc(s, 'sine', hz * (0.985 + s.rng() * 0.03), t, G.ringSeconds), g = envelope(s.ctx)
    strike(g.gain, t, (0.15 / (1 + i * 0.7)) * (1 - loose * 0.75), 0.002, G.ringSeconds * (1 - loose * 0.7) * (1 - i * 0.16))
    o.connect(g).connect(s.out)
  }
  // Loose in its frame it buzzes against it.
  if (loose > 0) for (let i = 0; i < 9; i++) tick(s, t + 0.02 + i * 0.021, 2600 + s.rng() * 900, loose * 0.5 * (1 - i / 10), 0.01)
}

/** Something against the glass by day: `count`, how heavy, 1 to 3. */
export const paneThuds = (s: Strike): void => pane(s, s.t, s.count ?? 2)
/** Claws running along the roof of it. */
export function clawsOver(s: Strike): void {
  for (let i = 0; i < G.claws.steps; i++) {
    const t = s.t + i * G.claws.gap * (0.92 + s.rng() * 0.16), at = Math.sin((Math.PI * (i + 0.5)) / G.claws.steps)
    pane({ ...s, out: soft(s, 0.24 * at) }, t, 1)
    for (const d of [0, 0.017, 0.031]) tick(s, t + d, 3400 + s.rng() * 1600, 0.6 * at, 0.012)
  }
}
/** A mouthful of it on the window, and what runs down. */
export function spitLands(s: Strike): void {
  const n = noise(s, s.t, 0.16), e = envelope(s.ctx), band = filter(s.ctx, 'bandpass', 1500, 0.9)
  band.frequency.exponentialRampToValueAtTime(420, s.t + 0.13)
  strike(e.gain, s.t, 1, 0.002, 0.13)
  n.connect(band).connect(e).connect(s.out)
  for (let i = 0; i < 5; i++) { const t = s.t + 0.16 + i * 0.09 + s.rng() * 0.03, o = osc(s, 'sine', 700 - i * 70, t, 0.05), g = envelope(s.ctx); o.frequency.exponentialRampToValueAtTime(1050 - i * 90, t + 0.04); strike(g.gain, t, 0.11, 0.004, 0.045); o.connect(g).connect(s.out) }
}
function soft(s: Strike, level: number): AudioNode { const g = s.ctx.createGain(); g.gain.value = level; g.connect(s.out); return g }
