/**
 * The chair's move as a pure function of one clock (09 section 7.4; data/chair.ts): what each monitor shows and
 * where, how far out of focus the view is, and how dark the room. The page reads it every frame and draws it; the
 * move back is the move there with its clock run backwards (09: "Back, mirrored").
 */
import { CHAIR } from '../data/chair.ts'

/** One monitor in the room: its centre's offset from the window's, a share of the window's width; its size; its glow and picture. */
export interface Monitor {
  readonly x: number
  readonly scale: number
  /** 0 to 1: how much of the monitor is a glow in the dark. */
  readonly glow: number
  /** 0 to 1: how much of its picture shows (0 between the screens: the room is out of focus). */
  readonly picture: number
}

export interface ChairFrame {
  readonly builder: Monitor
  readonly response: Monitor
  /** The view's blur, CSS pixels. */
  readonly blurPx: number
  /** 0 to 1: the dark room round the monitors. */
  readonly room: number
  /** Which monitor holds the page's one picture (the canvas) this frame. */
  readonly picture: 'builder' | 'response'
  /** True on the last frame: the move is over. */
  readonly done: boolean
}

const clamp = (v: number): number => Math.max(0, Math.min(1, v))
const ease = (p: number): number => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p))
const share = (t: number, from: number, to: number): number => clamp((t - from) / (to - from))

/** The move from the builder to the response screen, `t` seconds in. */
function there(t: number): Omit<ChairFrame, 'done'> {
  const shrink = ease(share(t, CHAIR.fuzzEnd, CHAIR.shrinkEnd))
  const slide = ease(share(t, CHAIR.shrinkEnd, CHAIR.slideEnd))
  const push = ease(share(t, CHAIR.slideEnd, CHAIR.pushEnd))
  const fuzz = share(t, 0, CHAIR.fuzzEnd) * (1 - push)
  const small = 1 - (1 - CHAIR.monitorScale) * shrink
  const pan = slide * CHAIR.apart
  // Between the screens (the slide) no picture shows: two glows in a dark room, out of focus.
  const builderPicture = 1 - share(t, CHAIR.shrinkEnd, CHAIR.shrinkEnd + CHAIR.pictureFade)
  return {
    builder: { x: -pan + 0, scale: small, glow: shrink, picture: builderPicture },
    response: { x: CHAIR.apart - pan, scale: t < CHAIR.slideEnd ? CHAIR.monitorScale : CHAIR.monitorScale + (1 - CHAIR.monitorScale) * push, glow: shrink * (1 - push), picture: t < CHAIR.slideEnd ? 0 : push },
    blurPx: CHAIR.fuzzPx * fuzz,
    room: CHAIR.room * shrink * (1 - push),
    picture: t < CHAIR.slideEnd ? 'builder' : 'response',
  }
}

/** The move `t` seconds in, there (the builder to the response screen) or back. */
export function chairFrame(t: number, way: 'there' | 'back'): ChairFrame {
  const at = way === 'there' ? t : CHAIR.pushEnd - t
  return { ...there(Math.max(0, Math.min(CHAIR.pushEnd, at))), done: t >= CHAIR.pushEnd }
}

export const CHAIR_SECONDS = CHAIR.pushEnd
