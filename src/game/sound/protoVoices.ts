/**
 * Unit `shell`. Sound sixteen (R188 (2), 09 section 12): the voices of the two prototypes, the zone's room behind the map's
 * night (ROOM_SOUND) and the second screen (DESK_SOUND), from the numbers in src/core/data/sound.ts. The animals' own (a
 * darted animal's stumble and slurred call, its feet overhead) are in voices.ts, beside the calls and feet they bend.
 */
import type { SoundName } from '../../contract/view.ts'
import { GATE_WARNS } from '../../core/data/mapNight.ts'
import { CLEAR_SOUND as C, DESK_SOUND as D, HOUSE_SOUND as H, KEEPER_SOUND as KS, ROOM_SOUND as R, TOWN_GATE_SOUND as G } from '../../core/data/sound.ts'
import { envelope, filter, gain, noise, osc, strike, swell, tremolo, vibrato, type Strike } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}
const later = (s: Strike, seconds: number): Strike => ({ ...s, t: s.t + seconds })

/** A noise burst through a band: a click, a knock, a ring. */
function burst(s: Strike, hz: number, q: number, seconds: number, peak: number, attack = 0.0005): void {
  const n = noise(s, s.t, seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, attack, seconds)
  n.connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}

/** A falling sine knock: a heavy thing set down. */
function thud(s: Strike, hz: number, toHz: number, seconds: number, peak: number): void {
  const o = osc(s, 'sine', hz, s.t, seconds)
  o.frequency.setValueAtTime(hz, s.t)
  o.frequency.exponentialRampToValueAtTime(toHz, s.t + seconds * 0.7)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.003, seconds)
  o.connect(e).connect(s.out)
}

/** A big steel hinge turning: a low saw through a narrow band, wavering, over `seconds`, from `hz` to `toHz`. */
function groan(s: Strike, hz: number, toHz: number, bandHz: number, seconds: number, peak: number): void {
  const o = osc(s, 'sawtooth', hz, s.t, seconds)
  o.frequency.setValueAtTime(hz, s.t)
  o.frequency.linearRampToValueAtTime(toHz, s.t + seconds)
  vibrato(s, o, 7 + s.rng() * 3, 40, seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, peak, seconds * 0.2, seconds, seconds * 0.3)
  o.connect(filter(s.ctx, 'bandpass', bandHz, 8)).connect(e).connect(s.out)
}

// ---------------------------------------------------------------- the room

/** The keeper's gate swung: hinge, latch, mesh, post. */
const gateClack = (s: Strike): void => {
  const v = R.gate
  const sq = noise(s, s.t, v.squealSeconds)
  const bp = filter(s.ctx, 'bandpass', v.squealHz[0], 14)
  bp.frequency.setValueAtTime(v.squealHz[0], s.t)
  bp.frequency.linearRampToValueAtTime(v.squealHz[1], s.t + v.squealSeconds)
  const se = envelope(s.ctx)
  swell(se.gain, s.t, v.squeal, 0.03, v.squealSeconds, 0.05)
  sq.connect(bp).connect(gain(s.ctx, 4)).connect(se).connect(s.out)
  v.latchHz.forEach((hz, i) => burst(later(s, v.latchAt + i * 0.012), hz, 6, 0.012, v.latch * (1 - i * 0.3)))
  const t = s.t + v.latchAt
  const r = noise(s, t, v.rattleSeconds)
  const re = envelope(s.ctx)
  strike(re.gain, t, v.rattle, 0.002, v.rattleSeconds)
  r.connect(filter(s.ctx, 'bandpass', v.rattleHz, 3)).connect(tremolo({ ...s, t }, v.rattleRateHz, 0.9, v.rattleSeconds)).connect(re).connect(s.out)
  thud(later(s, v.latchAt), v.postHz, v.postHz * 0.7, v.postSeconds, v.post)
}

/** One pawl of the hatch's wheel; `near` carries the share turned (the engine's), so the click tightens as it turns. */
const ratchet = (s: Strike): void => {
  const v = R.ratchet
  const share = s.near ?? 0
  burst(s, v.pawlHz * (1 + v.pawlRise * share), 7, 0.006, 1)
  burst(s, v.bodyHz * (1 + 0.2 * share), 4, v.bodySeconds, v.body * (0.7 + 0.3 * share))
  const ring = osc(s, 'sine', v.ringHz, s.t, v.ringSeconds)
  const re = envelope(s.ctx)
  strike(re.gain, s.t, v.ring, 0.001, v.ringSeconds)
  ring.connect(re).connect(s.out)
  if (share > v.groanFrom) groan(s, v.groanHz, v.groanHz * 0.9, v.groanHz * 5, v.groanSeconds, v.groan * (share - v.groanFrom) / (1 - v.groanFrom))
}

/** The seal giving and the lid on its stay, a hand's width open. */
const ajar = (s: Strike): void => {
  const v = R.ajar
  const n = noise(s, s.t, v.suckSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.suck, 0.02, v.suckSeconds, 0.08)
  n.connect(filter(s.ctx, 'highpass', v.suckHz)).connect(e).connect(s.out)
  groan(later(s, 0.05), v.groanHz, v.groanHz * 1.1, v.groanBandHz, v.groanSeconds, v.groan)
  burst(later(s, v.stayAt), v.stayHz, 5, v.staySeconds, v.stay, 0.002)
}

/** The lid swung right back and laid on its stop. */
const open = (s: Strike): void => {
  const v = R.open
  groan(s, v.groanHz[0], v.groanHz[1], v.groanBandHz, v.groanSeconds, v.groan)
  const c = later(s, v.clangAt)
  burst(c, v.clangHz, 10, v.clangSeconds, v.clang, 0.001)
  burst(c, v.clangHz * 2.76, 14, v.clangSeconds * 0.6, v.clang * 0.4, 0.001)
  thud(c, v.thudHz, v.thudHz * 0.6, v.thudSeconds, v.thud)
}

/** A boot on each rung, a hand on the rail: `count` rungs (the cue's), else ROOM_SOUND.ladder.rungs. */
const ladder = (s: Strike): void => {
  const v = R.ladder
  const rungs = s.count ?? v.rungs
  for (let i = 0; i < rungs; i++) {
    const at = later(s, i * v.everySeconds * (0.92 + s.rng() * 0.16))
    burst(at, v.bootHz, 3, 0.02, 0.8)
    burst(at, v.rungHz * (0.95 + s.rng() * 0.1), 6, v.rungSeconds, v.rung, 0.001)
    burst(later(at, v.handAt), v.handHz, 4, 0.008, v.hand)
  }
}

/** The room's hum for `seconds`: mains and its harmonics, and the air moving. Its sources, so a held one can be cut short. */
export function roomHumOf(s: Strike, seconds: number): AudioScheduledSourceNode[] {
  const v = R.hum
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.inSeconds, seconds, v.outSeconds)
  e.connect(s.out)
  const sources: AudioScheduledSourceNode[] = v.harmonics.map((k) => {
    const o = osc(s, k === 1 ? 'sine' : 'triangle', v.hz * k, s.t, seconds)
    o.connect(gain(s.ctx, 1 / k)).connect(e)
    return o
  })
  const air = noise(s, s.t, seconds)
  air.connect(filter(s.ctx, 'lowpass', v.airHz)).connect(gain(s.ctx, v.air)).connect(e)
  return [...sources, air]
}

/** A tunnel's pressure door started open: its dogs, then the hinge under its weight. */
const bulkheadOpen = (s: Strike): void => {
  const v = KS.open
  for (const at of v.dogsAt) burst(later(s, at), v.dogHz * (0.94 + s.rng() * 0.12), 7, 0.03, v.dog, 0.001)
  groan(later(s, v.groanAt), v.groanHz[0], v.groanHz[1], v.groanBandHz, v.groanSeconds, v.groan)
}

/** And come home behind you: the hinge, the steel on its seat with the tunnel ringing after it, the dogs falling in. */
const bulkheadShut = (s: Strike): void => {
  const v = KS.shut
  groan(s, v.groanHz[0], v.groanHz[1], v.groanBandHz, v.groanSeconds, v.groan)
  const c = later(s, v.clangAt)
  thud(c, v.thudHz, v.thudHz * 0.55, v.thudSeconds, v.thud)
  burst(c, v.clangHz, 9, v.clangSeconds, v.clang, 0.001)
  burst(c, v.clangHz * 2.31, 16, v.clangSeconds * 0.7, v.clang * 0.45, 0.001)
  burst(c, v.clangHz * 3.9, 18, v.clangSeconds * 0.4, v.clang * 0.2, 0.001)
  for (const at of v.dogsAt) burst(later(s, at), v.dogHz * (0.94 + s.rng() * 0.12), 6, 0.04, v.dog, 0.001)
}

/** A drop into standing water, and its echoes down the tunnel. */
const drip = (s: Strike): void => {
  const v = KS.drip
  const hz = 0.85 + s.rng() * 0.35
  for (const [at, share] of [[0, 1], ...v.echoes] as const) {
    const t = s.t + at
    const o = osc(s, 'sine', v.hz[0] * hz, t, v.seconds)
    o.frequency.setValueAtTime(v.hz[0] * hz, t)
    o.frequency.exponentialRampToValueAtTime(v.hz[1] * hz, t + v.seconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, share, 0.004, v.seconds)
    o.connect(e).connect(s.out)
  }
}

/** 2026-12-23: rain on a hatch's lid: a row of drops, each a small ring of the hollow steel. */
const lidRain = (s: Strike): void => {
  const v = KS.rain
  for (let i = 0; i < v.drops; i++) {
    const at = later(s, s.rng() * v.everySeconds * 0.92)
    const loud = 0.35 + 0.65 * s.rng()
    v.hz.forEach((hz, k) => burst(at, hz * (0.97 + 0.06 * s.rng()), 26, v.ringSeconds / (1 + k * 0.6), loud * (1 - k * 0.28)))
    thud(at, v.bodyHz, v.bodyHz * 0.8, 0.06, v.body * loud)
  }
}

/** 2026-12-23: grit rolling under a boot at an edge, and the stones that go over it, landing. */
const looseStones = (s: Strike): void => {
  const v = KS.stones
  burst(s, v.gritHz, 0.9, v.gritSeconds, v.grit, 0.02)
  v.landsAt.forEach((after, i) => {
    if (s.rng() < 0.3 && i > 0) return
    const at = later(s, after * (0.9 + 0.2 * s.rng()))
    burst(at, v.landsHz[i]! * (0.9 + 0.2 * s.rng()), 7, 0.03, v.lands * (1 - i * 0.22))
    burst(later(at, 0.07 + 0.05 * s.rng()), v.landsHz[i]! * 1.2, 8, 0.02, v.lands * 0.35)
  })
}

/** The bay's monitor, one beat. */
const monitor = (s: Strike): void => {
  const v = KS.monitor
  const o = osc(s, 'sine', v.hz, s.t, v.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, 0.008, v.seconds, 0.04)
  o.connect(e).connect(s.out)
}

/** The lever thrown home. */
const lever = (s: Strike): void => {
  const v = R.lever
  const n = noise(s, s.t, v.creakSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.creak, v.creakSeconds * 0.6, v.creakSeconds, 0.03)
  n.connect(filter(s.ctx, 'bandpass', v.creakHz, 9)).connect(gain(s.ctx, 3)).connect(e).connect(s.out)
  const c = later(s, v.creakSeconds)
  thud(c, v.clunkHz, v.clunkToHz, v.clunkSeconds, v.clunk)
  burst(c, v.bodyHz, 4, v.bodySeconds, v.body, 0.001)
  burst(later(c, v.snapAt), v.snapHz, 6, 0.01, v.snap)
}

/** The alarm's hum dying: a relay's click, then its tones sagging and gone. */
const alarmDies = (s: Strike): void => {
  const v = R.alarmDies
  const t = s.t + v.at
  burst(later(s, v.at), 2800, 6, 0.008, 0.6)
  const e = envelope(s.ctx)
  e.gain.setValueAtTime(1, t)
  e.gain.exponentialRampToValueAtTime(0.001, t + v.seconds)
  e.connect(s.out)
  for (const [i, hz] of v.hz.entries()) {
    const o = osc(s, i === 0 ? 'sawtooth' : 'square', hz, t, v.seconds)
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * v.sag, t + v.seconds)
    o.connect(filter(s.ctx, 'lowpass', 900)).connect(gain(s.ctx, 0.5 / (i + 1))).connect(e)
  }
  noise(s, t, v.seconds).connect(filter(s.ctx, 'bandpass', v.buzzHz, 3)).connect(tremolo({ ...s, t }, v.hz[0], 0.9, v.seconds)).connect(gain(s.ctx, v.buzz)).connect(e)
}

/** The dart gun's pop: air, not powder. */
const dartPop = (s: Strike): void => {
  const v = R.dart
  burst(s, v.popHz, 1, v.popSeconds, v.pop)
  const h = noise(s, s.t, v.hissSeconds)
  const he = envelope(s.ctx)
  swell(he.gain, s.t, v.hiss, 0.005, v.hissSeconds, v.hissSeconds * 0.7)
  h.connect(filter(s.ctx, 'highpass', v.hissHz)).connect(he).connect(s.out)
  const r = osc(s, 'sine', v.ringHz, s.t, v.ringSeconds)
  const re = envelope(s.ctx)
  strike(re.gain, s.t, v.ring, 0.001, v.ringSeconds)
  r.connect(re).connect(s.out)
}

/** The second screen, as somebody dies on it: one low tone and its fifth, let go. */
const deskTone = (s: Strike): void => {
  const v = D.tone
  v.hz.forEach((hz, i) => {
    const e = envelope(s.ctx)
    swell(e.gain, s.t, i ? 0.3 : 0.8, 0.03, v.seconds, v.seconds * 0.85)
    osc(s, 'sine', hz, s.t, v.seconds + 0.1).connect(e).connect(s.out)
  })
}
/** And a second gone of those that somebody has left. */
const deskTick = (s: Strike): void => {
  const e = envelope(s.ctx)
  strike(e.gain, s.t, 0.8, 0.001, D.tick.seconds)
  osc(s, 'square', D.tick.hz, s.t, D.tick.seconds + 0.02).connect(e).connect(s.out)
}

/** The dart gun's slow reload: the breech opened, a dart slid in and seated, the breech shut, the gas charged. */
const dartReload = (s: Strike): void => {
  const v = R.dart
  burst(s, v.breechHz, 6, 0.012, v.breech)
  const slide = noise(s, s.t + 0.02, v.slideSeconds)
  const se = envelope(s.ctx)
  swell(se.gain, s.t + 0.02, v.slide, 0.04, v.slideSeconds, 0.05)
  slide.connect(filter(s.ctx, 'bandpass', v.slideHz, 2)).connect(se).connect(s.out)
  const seat = noise(s, s.t + v.seatAt, v.seatSeconds)
  const ee = envelope(s.ctx)
  swell(ee.gain, s.t + v.seatAt, v.seat, 0.1, v.seatSeconds, 0.08)
  seat.connect(filter(s.ctx, 'bandpass', v.seatHz, 3)).connect(ee).connect(s.out)
  burst(later(s, v.shutAt), v.shutHz, 5, 0.015, v.shut)
  burst(later(s, v.shutAt + 0.02), v.shutHz * 0.45, 4, 0.06, v.shut * 0.6, 0.001)
  const c = noise(s, s.t + v.chargeAt, v.chargeSeconds)
  const ce = envelope(s.ctx)
  swell(ce.gain, s.t + v.chargeAt, v.charge, 0.02, v.chargeSeconds, v.chargeSeconds * 0.6)
  c.connect(filter(s.ctx, 'highpass', v.chargeHz)).connect(ce).connect(s.out)
}

// ---------------------------------------------------------------- the all-clear, and a pen's sleeper (home/rooms)

/** The siren's note for `seconds`, `share` of the way to its steady one: a rotor's two rows of ports chopping air. Its gain is the caller's. */
function sirenNote(s: Strike, share: number, seconds: number, into_: AudioNode, toShare = share): void {
  const v = C.siren
  const hz = (k: number): number => v.hz[0] + (v.hz[1] - v.hz[0]) * k
  const soft = filter(s.ctx, 'lowpass', v.lowpassHz * (0.45 + 0.55 * share))
  soft.connect(into_)
  ;[1, v.ports].forEach((k, i) => {
    const o = osc(s, 'sawtooth', hz(share) * k, s.t, seconds)
    o.frequency.setValueAtTime(hz(share) * k, s.t)
    o.frequency.linearRampToValueAtTime(hz(toShare) * k, s.t + seconds)
    o.connect(gain(s.ctx, i === 0 ? 0.6 : 0.45)).connect(soft)
  })
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', hz(share) * 3, 2)).connect(gain(s.ctx, v.rough)).connect(soft)
}

/** One grain of the siren as it is wound (`near` carries the share, the engine's): each fades into the next. */
const clearSiren = (s: Strike): void => {
  const v = C.siren
  const share = Math.max(0, Math.min(1, s.near ?? 0))
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.from + (1 - v.from) * share, v.grainSeconds * 0.5, v.grainSeconds, v.grainSeconds * 0.5)
  e.connect(s.out)
  sirenNote(s, share, v.grainSeconds, e)
}

/** Signalled: the steady note, then the rotor running down. */
const clearSteady = (s: Strike): void => {
  const v = C.steady
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, 0.1, v.holdSeconds, 0.05)
  e.connect(s.out)
  sirenNote(s, 1, v.holdSeconds, e)
  const down = later(s, v.holdSeconds - 0.05)
  const d = envelope(s.ctx)
  swell(d.gain, down.t, 0.95, 0.05, v.fallSeconds, v.fallSeconds * 0.9)
  d.connect(s.out)
  sirenNote(down, 1, v.fallSeconds, d, 0)
}

/** A breath through a big throat, let out over `seconds`. */
function breathOut(s: Strike, v: { readonly breathHz: readonly [number, number]; readonly breath: number; readonly throatHz: number; readonly throat: number }, seconds: number, inShare: number): void {
  const n = noise(s, s.t, seconds)
  const band = filter(s.ctx, 'bandpass', v.breathHz[0], 1.1)
  band.frequency.setValueAtTime(v.breathHz[0], s.t)
  band.frequency.linearRampToValueAtTime(v.breathHz[1], s.t + seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.breath, seconds * inShare, seconds, seconds * (1 - inShare) * 0.8)
  n.connect(band).connect(gain(s.ctx, 3)).connect(e).connect(s.out)
  const o = osc(s, 'sawtooth', v.throatHz, s.t, seconds)
  const oe = envelope(s.ctx)
  swell(oe.gain, s.t, v.throat, seconds * inShare, seconds, seconds * 0.4)
  o.connect(filter(s.ctx, 'lowpass', v.throatHz * 4)).connect(tremolo(s, 21, 0.8, seconds)).connect(oe).connect(s.out)
}
const sleeping = (s: Strike): void => breathOut(s, C.sleep, C.sleep.seconds, 0.45)
const sigh = (s: Strike): void => {
  breathOut(s, C.sigh, C.sigh.seconds, 0.15)
  burst(later(s, C.sigh.shiftAt), C.sigh.shiftHz, 1.5, 0.35, C.sigh.shift, 0.05)
}

// ---------------------------------------------------------------- the second screen

/** The chair's move one way: a castor's roll and a creak. Nothing of a body. */
const chairRoll = (s: Strike): void => {
  const v = D.chair
  const n = noise(s, s.t, v.rollSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.roll, v.rollSeconds * 0.25, v.rollSeconds, v.rollSeconds * 0.3)
  n.connect(filter(s.ctx, 'bandpass', v.rollHz, v.rollQ)).connect(tremolo(s, v.rumbleHz, 0.6, v.rollSeconds)).connect(e).connect(s.out)
  groan(s, v.creakHz, v.creakHz * 1.15, v.creakBandHz, v.creakSeconds, v.creak)
}

/** The station's truck arriving and stopping. */
const truck = (s: Strike): void => {
  const v = D.truck
  const o = osc(s, 'sawtooth', v.firingHz[0], s.t, v.seconds)
  o.frequency.setValueAtTime(v.firingHz[0], s.t)
  o.frequency.linearRampToValueAtTime(v.firingHz[1], s.t + v.brakeAt)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.3, v.seconds, v.seconds * 0.25)
  o.connect(filter(s.ctx, 'lowpass', v.lowpassHz, 2)).connect(e).connect(s.out)
  const tyres = noise(s, s.t, v.brakeAt)
  const te = envelope(s.ctx)
  swell(te.gain, s.t, v.tyre, v.brakeAt * 0.3, v.brakeAt, 0.4)
  tyres.connect(filter(s.ctx, 'bandpass', v.tyreHz, 0.8)).connect(te).connect(s.out)
  const b = noise(s, s.t + v.brakeAt, v.brakeSeconds)
  const be = envelope(s.ctx)
  swell(be.gain, s.t + v.brakeAt, v.brake, 0.02, v.brakeSeconds, v.brakeSeconds * 0.8)
  b.connect(filter(s.ctx, 'highpass', v.brakeHz)).connect(be).connect(s.out)
}

/** The helicopter passing over: blade slap and turbine. */
const rotor = (s: Strike): void => {
  const v = D.rotor
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.45, v.seconds, v.seconds * 0.45)
  e.connect(s.out)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', v.bladeHz, v.bladeQ)).connect(tremolo(s, v.slapHz, 0.95, v.seconds, 'sawtooth')).connect(gain(s.ctx, 2)).connect(e)
  osc(s, 'sine', v.whineHz, s.t, v.seconds).connect(gain(s.ctx, v.whine)).connect(e)
}

/** The main gates rolling on their rail: shut, with a clang and the chain, or open, unlatched first and stopped soft. */
function gatesOf(s: Strike, shut: boolean): void {
  const v = D.gates
  const t = s.t + (shut ? 0 : 0.2)
  if (!shut) {
    burst(s, v.latchHz, 6, 0.015, v.latch)
    burst(s, v.latchHz * 0.3, 4, 0.12, v.latch * 0.6, 0.001)
  }
  const m = osc(s, 'sawtooth', v.motorHz[shut ? 0 : 1], t, v.rollSeconds)
  m.frequency.setValueAtTime(v.motorHz[shut ? 0 : 1], t)
  m.frequency.linearRampToValueAtTime(v.motorHz[shut ? 1 : 0], t + v.rollSeconds)
  const me = envelope(s.ctx)
  swell(me.gain, t, v.motor, 0.3, v.rollSeconds, 0.2)
  m.connect(filter(s.ctx, 'bandpass', v.motorBandHz, 3)).connect(me).connect(s.out)
  const r = noise(s, t, v.rollSeconds)
  const re = envelope(s.ctx)
  swell(re.gain, t, v.roll, 0.3, v.rollSeconds, 0.15)
  r.connect(filter(s.ctx, 'lowpass', v.rollHz, 1.2)).connect(tremolo({ ...s, t }, 9, 0.4, v.rollSeconds)).connect(re).connect(s.out)
  const end = later(s, (t - s.t) + v.rollSeconds)
  if (shut) {
    burst(end, v.clangHz, v.clangQ, v.clangSeconds, v.clang, 0.001)
    burst(end, v.clangHz * 2.3, v.clangQ, v.clangSeconds * 0.5, v.clang * 0.4, 0.001)
    thud(end, v.thudHz, v.thudHz * 0.7, v.thudSeconds, v.thud)
    const c = noise(s, end.t + 0.05, v.chainSeconds)
    const ce = envelope(s.ctx)
    strike(ce.gain, end.t + 0.05, v.chain, 0.002, v.chainSeconds)
    c.connect(filter(s.ctx, 'bandpass', v.chainHz, 4)).connect(tremolo({ ...end, t: end.t + 0.05 }, 30, 0.9, v.chainSeconds)).connect(ce).connect(s.out)
  } else burst(end, v.stopHz, 3, 0.2, v.stop, 0.01)
}

// ---------------------------------------------------------------- the town's gate shutting behind you (R222)

/** One struck plate: partials of `hz` at [ratio, seconds, gain], each dying away. */
function plate(s: Strike, hz: number, partials: readonly (readonly [number, number, number])[]): void {
  for (const [ratio, seconds, peak] of partials) {
    burst(s, hz * ratio, 22, seconds, peak * 4, 0.004)
    const o = osc(s, 'triangle', hz * ratio, s.t, seconds)
    const e = envelope(s.ctx)
    strike(e.gain, s.t, peak * 0.35, 0.004, seconds)
    o.connect(e).connect(s.out)
  }
}

/** The leaves rolling together, louder as they come. */
const townRoll = (s: Strike): void => {
  const v = G.roll
  const come = envelope(s.ctx)
  come.gain.setValueAtTime(0.0001, s.t)
  come.gain.exponentialRampToValueAtTime(1, s.t + v.seconds * 0.9)
  come.gain.linearRampToValueAtTime(0, s.t + v.seconds)
  come.connect(s.out)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'lowpass', v.rumbleHz, 1.1)).connect(tremolo(s, v.wheelHz, 0.55, v.seconds)).connect(gain(s.ctx, v.rumble)).connect(come)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', v.clatterHz, 1.6)).connect(tremolo(s, v.wheelHz * 2, 0.95, v.seconds, 'square')).connect(gain(s.ctx, v.clatter)).connect(come)
  groan({ ...s, out: come }, v.groanHz[0], v.groanHz[1], v.groanBandHz, v.seconds, v.groan)
}

/** 558: the bell on its pier. */
const gateBell = (s: Strike): void => {
  for (const at of GATE_WARNS.strikes) { burst(later(s, at), G.bell.click.hz, G.bell.click.q, G.bell.click.seconds, G.bell.click.gain); plate(later(s, at), G.bell.hz, G.bell.ring) }
}

/** They meet, and the bolts fall. */
const townSlam = (s: Strike): void => {
  const v = G.slam
  thud(s, v.thudHz[0], v.thudHz[1], v.thudSeconds, v.thud)
  burst(s, v.crack.hz, v.crack.q, v.crack.seconds, v.crack.gain, 0.004)
  plate(s, v.ringHz, v.ring)
  for (const at of v.bolts) burst(later(s, at), v.boltHz, 5, 0.05, v.bolt, 0.001)
}

/** A large animal's weight against them. */
const townHit = (s: Strike): void => {
  const v = G.hit
  thud(s, v.thudHz[0], v.thudHz[1], v.thudSeconds, v.thud)
  burst(s, v.crack.hz, v.crack.q, v.crack.seconds, v.crack.gain, 0.004)
  plate(s, v.ringHz, v.plate)
  const at = later(s, v.shake.at)
  const e = envelope(s.ctx)
  strike(e.gain, at.t, v.shake.gain, 0.01, v.shake.seconds)
  noise(s, at.t, v.shake.seconds).connect(filter(s.ctx, 'bandpass', v.shake.hz, v.shake.q)).connect(tremolo(at, v.shake.rattleHz, 0.95, v.shake.seconds, 'square')).connect(e).connect(s.out)
}

/** A pack's bodies against them, and claws down the steel. */
const townClaws = (s: Strike): void => {
  const v = G.claws
  for (const after of v.bodies) {
    const at = later(s, after)
    thud(at, v.thudHz[0], v.thudHz[1], v.thudSeconds, v.thud)
    burst(at, v.ringHz * (0.95 + s.rng() * 0.1), 14, v.ringSeconds, v.ring * 3, 0.004)
  }
  const r = later(s, v.rake.at)
  const band = filter(s.ctx, 'bandpass', v.rake.hz[0], v.rake.q)
  band.frequency.setValueAtTime(v.rake.hz[0], r.t)
  band.frequency.exponentialRampToValueAtTime(v.rake.hz[1], r.t + v.rake.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, r.t, v.rake.gain, 0.05, v.rake.seconds, 0.2)
  noise(s, r.t, v.rake.seconds).connect(band).connect(tremolo(r, v.rake.tinesHz, 0.8, v.rake.seconds, 'sawtooth')).connect(e).connect(s.out)
}

// ---------------------------------------------------------------- the hearts' houses (R279)

/** A lift's doors: their motor and their rollers, and a soft bell as they part; as they meet, the case between them: a dull knock, and its lid's rattle. */
const lift = (s: Strike, opens: boolean): void => {
  const v = H.lift
  const m = osc(s, 'sawtooth', v.motorHz, s.t, v.rollSeconds)
  const me = envelope(s.ctx)
  swell(me.gain, s.t, v.motor, 0.12, v.rollSeconds, 0.2)
  m.connect(filter(s.ctx, 'bandpass', v.motorBandHz, 2.5)).connect(me).connect(s.out)
  const r = noise(s, s.t, v.rollSeconds)
  const re = envelope(s.ctx)
  swell(re.gain, s.t, v.roll, 0.1, v.rollSeconds, 0.15)
  r.connect(filter(s.ctx, 'lowpass', v.rollHz, 1)).connect(tremolo(s, 13, 0.4, v.rollSeconds)).connect(re).connect(s.out)
  if (opens) return plate(later(s, 0.08), v.bellHz, [[1, 1.1, v.bell], [2.76, 0.5, v.bell * 0.3]])
  const end = later(s, v.rollSeconds)
  thud(end, v.knockHz, v.knockHz * 0.7, 0.16, v.knock)
  burst(end, v.lidHz, 5, 0.05, v.lid, 0.001)
  burst(later(end, 0.07), v.lidHz * 1.2, 5, 0.04, v.lid * 0.6, 0.001)
}
/** A belt's slats going over its end, and the one that squeals. */
const belt = (s: Strike): void => {
  const v = H.belt
  for (let i = 0; i < 7; i++) burst(later(s, i * v.slatSeconds), v.slatHz * (0.92 + s.rng() * 0.16), 4, 0.05, v.slat * (i % 3 === 0 ? 1 : 0.6), 0.002)
  groan(later(s, 1.1), v.squealHz[0], v.squealHz[1], v.squealHz[1], 0.5, v.squeal)
}
/** A chain with a weight on it, turning. */
const creaks = (s: Strike): void => {
  const v = H.creaks
  groan(s, v.hz[0], v.hz[1], v.bandHz, v.seconds, v.groan)
  groan(later(s, v.seconds + 0.5), v.hz[1], v.hz[0], v.bandHz * 0.9, v.seconds * 0.8, v.groan * 0.7)
  burst(later(s, 0.2), v.linkHz, 8, 0.05, v.link, 0.001)
}

function underLintel(s: Strike): void {
  const v = G.under
  v.boots.forEach((at, i) => {
    const t = s.t + at, k = 1 - i * 0.18
    const d = envelope(s.ctx)
    strike(d.gain, t, 0.8 * k, 0.003, 0.16)
    const o = osc(s, 'sine', v.thudHz[0], t, 0.24)
    o.frequency.exponentialRampToValueAtTime(v.thudHz[1], t + 0.15)
    o.connect(d).connect(s.out)
    for (const [times, share] of v.ring) {
      const e = envelope(s.ctx)
      strike(e.gain, t, 0.34 * share * k, 0.004, 1.3 / Math.sqrt(times))
      osc(s, 'triangle', v.ringHz * times * (1 + 0.012 * i), t, 1.5).connect(e).connect(s.out)
    }
  })
  const r = envelope(s.ctx)
  swell(r.gain, s.t, v.rain.gain, 0.06, v.rain.seconds, 0.22)
  noise(s, s.t, v.rain.seconds + 0.3).connect(filter(s.ctx, 'bandpass', v.rain.hz, 0.6)).connect(r).connect(s.out)
}

export type ProtoCue = Extract<SoundName, 'gate.bell' | 'desk.tone' | 'desk.tick' | 'gate.falls' | 'house.lift.opens' | 'house.lift.shuts' | 'house.belt' | 'house.creaks' | 'gate.roll' | 'gate.under' | 'gate.slam' | 'gate.hit' | 'gate.claws' | 'gate.clack' | 'hatch.ratchet' | 'hatch.ajar' | 'hatch.open' | 'ladder.climb' | 'room.hum' | 'lever.clunk' | 'alarm.dies' | 'dart.pop' | 'dart.reload' | 'chair.roll' | 'truck.arrive' | 'rotor.pass' | 'gates.shut' | 'gates.open' | 'clear.siren' | 'clear.steady' | 'animal.sleep' | 'animal.sigh' | 'bulkhead.open' | 'bulkhead.shut' | 'room.drip' | 'room.monitor' | 'hatch.rain' | 'edge.stones'>

/** The prototypes' voices that are no animal's. */
export const PROTO_VOICE: Readonly<Record<ProtoCue, (s: Strike) => void>> = {
  'gate.clack': (s) => gateClack(into(s, R.gate.level)),
  'gate.falls': (s) => { gateClack(into(s, R.gate.level * 0.6)); gateClack(into({ ...s, t: s.t + 0.09 }, R.gate.level)) },
  'hatch.ratchet': (s) => ratchet(into(s, R.ratchet.level)),
  'hatch.ajar': (s) => ajar(into(s, R.ajar.level)),
  'hatch.open': (s) => open(into(s, R.open.level)),
  'ladder.climb': (s) => ladder(into(s, R.ladder.level)),
  'room.hum': (s) => void roomHumOf(into(s, R.hum.level), R.hum.rowSeconds),
  'lever.clunk': (s) => lever(into(s, R.lever.level)),
  'alarm.dies': (s) => alarmDies(into(s, R.alarmDies.level)),
  'dart.pop': (s) => dartPop(into(s, R.dart.level)),
  'dart.reload': (s) => dartReload(into(s, R.dart.reloadLevel)),
  'bulkhead.open': (s) => bulkheadOpen(into(s, KS.open.level)),
  'bulkhead.shut': (s) => bulkheadShut(into(s, KS.shut.level)),
  'room.drip': (s) => drip(into(s, KS.drip.level)),
  'house.lift.opens': (s) => lift(into(s, H.lift.level), true),
  'house.lift.shuts': (s) => lift(into(s, H.lift.level), false),
  'house.belt': (s) => belt(into(s, H.belt.level)),
  'house.creaks': (s) => creaks(into(s, H.creaks.level)),
  'hatch.rain': (s) => lidRain(into(s, KS.rain.level)),
  'edge.stones': (s) => looseStones(into(s, KS.stones.level)),
  'room.monitor': (s) => monitor(into(s, KS.monitor.level)),
  'clear.siren': (s) => clearSiren(into(s, C.siren.level)),
  'clear.steady': (s) => clearSteady(into(s, C.steady.level)),
  'animal.sleep': (s) => sleeping(into(s, C.sleep.level)),
  'animal.sigh': (s) => sigh(into(s, C.sigh.level)),
  'chair.roll': (s) => chairRoll(into(s, D.chair.level)),
  'desk.tone': (s) => deskTone(into(s, D.tone.level)),
  'desk.tick': (s) => deskTick(into(s, D.tick.level)),
  'truck.arrive': (s) => truck(into(s, D.truck.level)),
  'rotor.pass': (s) => rotor(into(s, D.rotor.level)),
  'gates.shut': (s) => gatesOf(into(s, D.gates.level), true),
  'gate.bell': (s) => gateBell(into(s, G.bell.level)),
  'gate.roll': (s) => townRoll(into(s, G.roll.level)),
  'gate.under': (s) => underLintel(into(s, G.under.level)),
  'gate.slam': (s) => townSlam(into(s, G.slam.level)),
  'gate.hit': (s) => townHit(into(s, G.hit.level)),
  'gate.claws': (s) => townClaws(into(s, G.claws.level)),
  'gates.open': (s) => gatesOf(into(s, D.gates.level), false),
}
