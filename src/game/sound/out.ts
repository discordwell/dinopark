/**
 * Unit `shell`. Sound fifteen, step 2 (EARS_OUT): what the sound is played into, speakers or headphones, and how a placed
 * sound is put round you for each: on speakers the engine's two ears (engine.ts place, held.ts), on headphones Web Audio's
 * head-related panner at the sound's place round your head. Remembered in this browser; `?ears=` in the address wins.
 */
import { BEHIND, EARS_OUT, PLACE } from '../../core/data/sound.ts'

export type EarsMode = (typeof EARS_OUT.modes)[number]

/** Sound fifteen, step 3: how a sound behind you is told on speakers (BEHIND.way); the sounds page renders each to compare. */
export type BehindWay = 'dull' | 'pinna' | 'echo'
let behindWay: BehindWay = BEHIND.way
/** The way used from now (the sounds page's renders); the game keeps BEHIND.way. */
export function behindAs(way: BehindWay): void {
  behindWay = way
}

/**
 * On speakers, a sound `back` behind you (0 ahead or beside to 1 straight behind) from `input` into `out`: dull, and by
 * BEHIND.way its front band dipped and its echo share cut, or a short echo after it. Returns the share of the space's echo kept.
 */
export function behindOf(ctx: BaseAudioContext, input: AudioNode, out: AudioNode, back: number): Behind {
  const dull = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: PLACE.openHz + (PLACE.behindHz - PLACE.openHz) * back, Q: 0.5 })
  const dip = new BiquadFilterNode(ctx, { type: 'peaking', frequency: BEHIND.pinnaHz, Q: BEHIND.pinnaQ, gain: behindWay === 'pinna' ? BEHIND.pinnaDb * back : 0 })
  const makeup = new GainNode(ctx, { gain: behindWay === 'pinna' ? 10 ** ((BEHIND.pinnaMakeupDb * back) / 20) : 1 })
  input.connect(dull).connect(dip).connect(makeup).connect(out)
  let echo: GainNode | null = null
  if (behindWay === 'echo') {
    echo = new GainNode(ctx, { gain: BEHIND.echoGain * back })
    dip.connect(new DelayNode(ctx, { delayTime: BEHIND.echoSeconds, maxDelayTime: 0.1 })).connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: BEHIND.echoHz, Q: 0.5 })).connect(echo).connect(out)
  }
  return { wet: behindWay === 'pinna' ? 1 - (1 - BEHIND.dryShare) * back : 1, dull, dip, makeup, echo }
}

export interface Behind {
  /** The share of the space's echo kept. */
  readonly wet: number
  readonly dull: BiquadFilterNode
  readonly dip: BiquadFilterNode
  readonly makeup: GainNode
  readonly echo: GainNode | null
}

/** Moves a held sound's behind (behindOf) to `back` within a frame. */
export function moveBehind(b: Behind, back: number, now: number, glide: number): number {
  b.dull.frequency.setTargetAtTime(PLACE.openHz + (PLACE.behindHz - PLACE.openHz) * back, now, glide)
  b.dip.gain.setTargetAtTime(behindWay === 'pinna' ? BEHIND.pinnaDb * back : 0, now, glide)
  b.makeup.gain.setTargetAtTime(behindWay === 'pinna' ? 10 ** ((BEHIND.pinnaMakeupDb * back) / 20) : 1, now, glide)
  b.echo?.gain.setTargetAtTime(BEHIND.echoGain * back, now, glide)
  return behindWay === 'pinna' ? 1 - (1 - BEHIND.dryShare) * back : 1
}

const KEY = 'dinopark.ears'

/** The mode this browser chose last, or the address's, or the default. */
export function rememberedEars(): EarsMode {
  try {
    const asked = new URLSearchParams(location.search).get('ears')
    if (asked === 'speakers' || asked === 'headphones') return asked
    const kept = localStorage.getItem(KEY)
    if (kept === 'speakers' || kept === 'headphones') return kept
  } catch {
    // No address or no storage (a tool, a browser that keeps nothing): the default.
  }
  return EARS_OUT.defaultMode
}

export function keepEars(mode: EarsMode): void {
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    // A browser that keeps nothing still plays this visit so.
  }
}

/**
 * A head-related panner for a sound `pan` right, `ahead` in front and `up` metres above your ears, `metres` off; its own
 * fall with distance off (the engine's law has it).
 */
export function headPanner(ctx: BaseAudioContext, pan: number, ahead: number, up: number, metres: number): PannerNode {
  const r = Math.max(metres, 0.5)
  return new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'linear', refDistance: 1, maxDistance: 1e5, rolloffFactor: 0, positionX: pan * r, positionY: up, positionZ: -ahead * r })
}

/** Moves a head-related panner to a new place round you within a frame. */
export function moveHead(p: PannerNode, pan: number, ahead: number, up: number, metres: number, now: number, glide: number): void {
  const r = Math.max(metres, 0.5)
  p.positionX.setTargetAtTime(pan * r, now, glide)
  p.positionY.setTargetAtTime(up, now, glide)
  p.positionZ.setTargetAtTime(-ahead * r, now, glide)
}
