/**
 * He takes the front seat of a ride of his own (R405): the view goes to its station, the island's clock hurries till a train or a cabin is in, and then he
 * sits in it and sees from there what he has made, his head his own. The island goes on round him at a person's pace, nothing breaks out and nobody writes
 * till he is up again; Escape, or the end of the round, sets him down where he was, with the clock as he had it. When it is there at all is
 * core/areas/frontSeat.ts's.
 */
import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { SoundCue } from '../../contract/view.ts'
import { SEAT } from '../../core/areas/frontSeat.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import type { Listener } from '../sound/engine.ts'
import { settings } from '../front/settings.ts'
import type { CarNow, RideHand } from '../running/rideHand.ts'
import type { IslandView } from './areasScene.ts'

export interface SeatHost {
  readonly overlay: HTMLElement
  readonly canvas: HTMLCanvasElement
  readonly headless: boolean
  /** The rides of the area in view. */
  rides(): Pick<RideHand, 'car' | 'next' | 'mine' | 'waits'>
  /** The corner of the area in view, in the island's metres. */
  origin(): { readonly x: number; readonly z: number }
  view(): IslandView
  cue(c: SoundCue): void
  /** He sits for the first time on this island; true when it was. */
  first(): boolean
  /** There is a frame for a picture he takes from there. */
  hangs(): boolean
  /** Sat down, and up again: the clock as he had it is the host's to put away and to give back. */
  down(): void
  up(view: IslandView): void
}
export interface SeatFrame {
  /** What the island is drawn for. */
  readonly view: IslandView
  /** The lens at his eyes; null while he waits for the train. */
  readonly lens: PerspectiveCamera | null
  readonly ears: Listener | null
}
export interface FrontSeat {
  take(ride: number): void
  on(): boolean
  /** He sits in it, and is not only waiting. */
  rides(): boolean
  /** Ticks a second of the island's clock while he has the seat; null at any other time. */
  pace(): number | null
  /** After the rides have been laid for this frame. */
  frame(seconds: number): SeatFrame | null
  key(e: KeyboardEvent): void
  /** Turns his head by so many pixels of the mouse, as it does at night. */
  look(dx: number, dy: number): void
  /** He has just taken a picture: true once, in the frame that is it. */
  snaps(): boolean
  end(): void
  dispose(): void
}

/** Metres his eyes are at in the car: a little higher than sitting, so that he sees the rails before the bow. */
const EYES = { train: [0, 2.45, -0.25], closed: [0, -2.02, 0], glass: [0, -2.02, 0], chair: [0, -2.2, -0.2] } as const
/** How far he leans to the window he looks out of, across and along; in a train he sits. */
const LEANS = { train: [0, 0], closed: [0.95, 1.75], glass: [0.95, 1.75], chair: [0, 0] } as const
const FOV = 64
/** Radians a pixel, as at night (tech/input.ts), and how far he can turn his head, up and down. */
const TURN = 0.0025, UP = 1.25, DOWN = -0.95
/** Where he looks as he sits down. */
const AHEAD = { yaw: 0, pitch: -0.1 }
/** How much of the track's lean his head goes along with, and how much of its climb and fall a cabin's; seconds in which his head follows the car. */
const ROLLS = 0.5, FOLLOWS = 0.085
/** Half the view's height at which everything is drawn as large as life. */
const NEAR = 24
/** Half the view's height on the station he waits at, and the seconds the view takes to it. */
const WAITS = { half: 58, seconds: 1.1 }
const FADE = 0.38
/** The seconds after which the first words come, how long they stand, and how long he is told how he gets up. */
const SAYS = { first: 1.6, lasts: 5.2, hint: 5 }
/** The rattle of the rails: metres and radians at this many metres a second. */
const RATTLE = { m: 0.016, turn: 0.0028, v: 24 }
/** Seconds from one pull of the chain to the next, one rush of the wheels to the next, and one tick of a cabin's grip to the next. */
const HEARS = { chain: 0.95, rush: 1.1, grip: 2.6 }
/** How much louder the ride is to one who sits in it than to one who looks at it from above, for whom its voices were made. */
const IN_IT = 2.5

const CSS = `
.overlay.seated>:not(.run-seat){visibility:hidden!important;pointer-events:none!important}
.overlay.seated>:not(.run-seat) *{visibility:hidden!important;pointer-events:none!important}
html.seated .corner{visibility:hidden}
html.seated.rides canvas{cursor:none}
.run-seat{position:absolute;inset:0;pointer-events:none;z-index:9;visibility:visible}
.run-seat .dark,.run-seat .light{position:absolute;inset:0;background:#06141a;opacity:0}
.run-seat .light{background:#fffdf2}
.run-seat p{position:absolute;left:50%;bottom:19%;translate:-50% 0;margin:0;max-width:min(680px,80vw);text-align:center;font:italic 600 21px/1.35 Georgia,serif;color:#fffbea;text-shadow:0 1px 2px #0a2027,0 0 12px #0a2027cc;opacity:0;transition:opacity .6s}
.run-seat p.on{opacity:1}
.run-seat small{position:absolute;right:18px;bottom:14px;font:600 14px/1.3 system-ui,sans-serif;color:#fffbea;text-shadow:0 1px 2px #0a2027,0 0 8px #0a2027;opacity:0;transition:opacity .6s}
.run-seat small.on{opacity:.92}
`
const eased = (x: number): number => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }

export function createFrontSeat(host: SeatHost): FrontSeat {
  const el = Object.assign(document.createElement('div'), { className: 'run-seat', hidden: true }), style = document.createElement('style')
  el.innerHTML = '<div class="light"></div><div class="dark"></div><p></p><small></small>'
  style.textContent = CSS
  host.overlay.append(style, el)
  const dark = el.querySelector<HTMLElement>('.dark')!, light = el.querySelector<HTMLElement>('.light')!, words = el.querySelector('p')!, hint = el.querySelector('small')!

  interface Now {
    readonly ride: number; readonly k: number
    /** Where the station he waits at stands, in the area's metres. */
    readonly at: { readonly x: number; readonly z: number }
    /** 'comes': the train is not in yet. 'sits': he is in it. 'ends': it has come home. */
    phase: 'comes' | 'sits' | 'ends'
    /** Seconds of this phase. */
    t: number
    /** The view he had. */
    readonly from: IslandView
    left: boolean
    /** Since it left, or since it came to a stand, seconds. */
    since: number
    /** How dark it is, and what it goes to; what is done when it is dark. */
    dark: number; to: number; then: (() => void) | null
    first: boolean
  }
  let now: Now | null = null, yaw = AHEAD.yaw, pitch = AHEAD.pitch, clock = 0, locked = false
  const lens = new PerspectiveCamera(FOV, 1, 0.2, 9000), turn = new Quaternion(), eye = new Vector3(), ahead = new Vector3(), up = new Vector3(), right = new Vector3(), top = new Vector3(), basis = new Matrix4(), aim = new Quaternion(), level = new Vector3(0, 1, 0)
  let settled = false
  let ears: Listener | null = null, snap = false, flash = 0
  const take = (): void => { if (now && now.phase === 'sits' && now.to === 0 && now.t > 0.4 && flash <= 0 && host.hangs()) { snap = true; flash = 1; sound('ui.card', 0.8) } }
  const heard = { chainAt: -9, rushAt: -9, fell: false, glass: false, clack: -9 }

  const sound = (name: SoundCue['sound'], volume = 1, more: Partial<SoundCue> = {}): void => host.cue({ sound: name, at: null, volume, ...more })
  const hold = (): void => { if (!host.headless) void Promise.resolve(host.canvas.requestPointerLock()).catch(() => {}) }
  const letGo = (): void => { if (document.pointerLockElement === host.canvas) document.exitPointerLock() }
  const show = (on: boolean): void => {
    el.hidden = !on
    host.overlay.classList.toggle('seated', on)
    document.documentElement.classList.toggle('seated', on)
    if (!on) document.documentElement.classList.remove('rides')
  }
  const darken = (then: () => void): void => { if (now) { now.to = 1; now.then = then } }
  const over = (): void => {
    if (!now) return
    const { from } = now
    now = null
    ears = null
    letGo()
    host.rides().mine(null)
    host.rides().waits(null)
    show(false)
    words.classList.remove('on'); hint.classList.remove('on')
    dark.style.opacity = '0'
    host.up(from)
  }
  /** Up he gets, wherever he is. */
  const end = (): void => { if (now && now.then === null) darken(over); else if (now) { now.then = over; now.to = 1 } }

  const onMove = (e: MouseEvent): void => { if (now && now.phase !== 'comes') seat.look(e.movementX, e.movementY) }
  const onLock = (): void => {
    const is = document.pointerLockElement === host.canvas
    // Escape, while the page holds the mouse, is the browser's: it lets go of it, and that is all one hears of the key.
    if (locked && !is && now && document.hasFocus()) end()
    locked = is
  }
  const onPress = (): void => { if (!now || now.phase === 'comes') return; if (locked) take(); else hold() }
  document.addEventListener('mousemove', onMove)
  document.addEventListener('pointerlockchange', onLock)
  host.canvas.addEventListener('pointerdown', onPress)

  /** Puts the lens at his eyes. */
  const place = (c: CarNow, seconds: number): void => {
    c.car.updateWorldMatrix(true, false)
    const m = c.car.matrixWorld, train = c.kind === 'train', calm = COMFORT.shake
    // The way the car looks, its lean taken as far as he likes.
    ahead.set(0, 0, 1).transformDirection(m)
    up.set(0, 1, 0).transformDirection(m).lerp(level, 1 - (train ? ROLLS * calm : 0)).normalize()
    if (!train) { ahead.y = 0; ahead.normalize() }
    right.crossVectors(ahead, up).normalize()
    top.crossVectors(right, ahead)
    aim.setFromRotationMatrix(basis.makeBasis(right.clone().negate(), top, ahead))
    if (settled) turn.slerp(aim, 1 - Math.exp(-seconds / FOLLOWS)); else turn.copy(aim)
    settled = true
    const [x, y, z] = EYES[c.kind], [dx, dz] = LEANS[c.kind]
    eye.set(x + Math.sin(yaw) * dx, y, z + Math.cos(yaw) * dz).applyMatrix4(m)
    const shakes = train ? RATTLE.m * calm * Math.min(1.2, c.v / RATTLE.v) ** 2 : 0
    if (shakes > 0) { eye.y += shakes * (Math.sin(clock * 71) + 0.6 * Math.sin(clock * 113 + 1)); eye.addScaledVector(right, shakes * 0.5 * Math.sin(clock * 53 + 2)) }
    lens.position.copy(eye)
    lens.quaternion.copy(turn).multiply(aim.setFromAxisAngle(level, Math.PI + yaw)).multiply(aim.setFromAxisAngle(right.set(1, 0, 0), pitch + (shakes ? RATTLE.turn * calm * Math.min(1, c.v / RATTLE.v) * Math.sin(clock * 61) : 0)))
    lens.aspect = innerWidth / Math.max(1, innerHeight)
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    const o = host.origin()
    ahead.set(0, 0, -1).applyQuaternion(lens.quaternion)
    ears = { x: o.x + eye.x, y: eye.y, z: o.z + eye.z, yaw: Math.atan2(-ahead.x, -ahead.z) }
  }
  /** The ride as it sounds from in it: at him, and not somewhere. */
  const hear = (c: CarNow): void => {
    const sound = (name: SoundCue['sound'], volume: number, more: Partial<SoundCue> = {}): void => host.cue({ sound: name, at: null, volume: volume * IN_IT, ...more })
    if (c.stands) { heard.fell = false; return }
    if (c.kind === 'train') {
      if (c.chain && clock - heard.chainAt > HEARS.chain) { heard.chainAt = clock; sound('coaster.chain', 0.85) }
      const falls = c.slope < -0.25 && c.v > 6
      if (falls && !heard.fell && c.falls >= 6) {
        heard.rushAt = clock
        sound('ride.dive', Math.min(1, 0.45 + c.falls / 40), { count: Math.round(1 + Math.min(4, (c.falls / 24) * 4)) })
        if (c.riders > 0) sound('coaster.scream', 0.6)
      }
      heard.fell = falls || (heard.fell && c.slope < -0.05)
      if (!c.chain && c.v > 5 && clock - heard.rushAt > HEARS.rush) { heard.rushAt = clock; sound('coaster.rush', 0.35 + 0.5 * Math.min(1, c.v / 24), { count: Math.max(1, Math.round((c.v - 4) / 4)) }) }
    } else {
      const falls = c.slope < -0.16
      if (falls && !heard.fell && c.falls >= 8) sound('ride.dive', 0.4, { count: 1 })
      heard.fell = falls
      if (clock - heard.clack > HEARS.grip) { heard.clack = clock; sound('coaster.chain', 0.1) }
    }
  }

  const seat: FrontSeat = {
    take(ride) {
      if (now) return
      host.rides().waits(ride)
      const next = host.rides().next(ride)
      if (!next) return host.rides().waits(null)
      now = { ride, k: next.k, at: next.at, phase: 'comes', t: 0, from: host.view(), left: false, since: 0, dark: 0, to: 0, then: null, first: false }
      yaw = AHEAD.yaw; pitch = AHEAD.pitch
      settled = false
      Object.assign(heard, { chainAt: -9, rushAt: -9, fell: false, glass: false, clack: -9 })
      show(true)
      host.down()
      sound('ui.click', 0.7)
      hold()
    },
    on: () => now !== null,
    rides: () => now !== null && now.phase !== 'comes',
    pace() {
      if (!now) return null
      const first = RUN_CLOCK.ticksASecond
      if (now.phase === 'comes') return first * SEAT.waits
      // While it stands the clock is the first speed's; eased from there as it leaves, and back as it comes to a stand.
      const slow = now.phase === 'ends' ? 1 - eased(now.since / SEAT.eases) : now.left ? eased(now.since / SEAT.eases) : 0
      return first * (1 + (SEAT.pace - 1) * slow)
    },
    frame(seconds) {
      if (!now) return null
      clock += seconds
      now.t += seconds
      now.since += seconds
      now.dark += Math.sign(now.to - now.dark) * Math.min(Math.abs(now.to - now.dark), seconds / FADE)
      dark.style.opacity = String(eased(now.dark))
      flash = Math.max(0, flash - seconds / 0.45)
      light.style.opacity = String(flash * 0.7 * COMFORT.flash)
      if (now.then && now.dark >= 1) { const { then } = now; now.then = null; now.to = 0; then() }
      if (!now) return null
      const c = host.rides().car(now.ride, now.k)
      // Gone from under him: it cannot be, and he is set down all the same.
      if (!c) { over(); return null }
      const o = host.origin()
      if (now.phase === 'comes') {
        const e = eased(now.t / WAITS.seconds)
        if (c.stands && now.then === null && now.to === 0 && now.t > WAITS.seconds * 0.6) darken(() => {
          if (!now) return
          now.phase = 'sits'; now.t = 0
          document.documentElement.classList.add('rides')
          host.rides().mine({ ride: now.ride, k: now.k })
          now.first = host.first()
          hint.textContent = host.hangs() ? `${SEAT_WORDS.takes} ${SEAT_WORDS.up}` : SEAT_WORDS.up
          sound('line.open', 0.5)
        })
        // It comes in to where he waits: the view stands at the station and does not run along with the train.
        const { from, at } = now, half = from.half * (WAITS.half / from.half) ** e
        return { view: { x: from.x + (o.x + at.x - from.x) * e, z: from.z + (o.z + at.z - from.z) * e, half }, lens: null, ears: null }
      }
      if (now.phase === 'sits') {
        if (!c.stands && !now.left) { now.left = true; now.since = 0; sound(c.kind === 'train' ? 'coaster.piece' : 'line.tower', 0.7) }
        else if (now.left && c.stands) { now.phase = 'ends'; now.since = 0; now.t = 0 }
      } else if (now.t > SEAT.stays && now.then === null && now.to === 0) darken(over)
      const sat = now.phase === 'sits' ? now.t : 99
      hint.classList.toggle('on', sat < SAYS.hint)
      const speaks = now.first && sat > SAYS.first && sat < SAYS.first + SAYS.lasts
      if (speaks && !words.classList.contains('on')) { words.textContent = SEAT_WORDS.since; sound('advisor.say', 0.7) }
      words.classList.toggle('on', speaks)
      hear(c)
      place(c, seconds)
      return { view: { x: o.x + eye.x, z: o.z + eye.z, half: NEAR }, lens, ears }
    },
    key(e) {
      if (!now) return
      if (e.code === 'Escape') return end()
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) take(); return }
      // The arrows turn his head too, where there is no mouse to do it.
      const by = 90, to = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.code]
      if (to) { e.preventDefault(); seat.look(to[0]!, to[1]!) }
    },
    look(dx, dy) {
      const s = settings(), k = TURN * s.look
      yaw -= dx * k * (s.sideTurned ? -1 : 1)
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
      pitch = Math.min(UP, Math.max(DOWN, pitch - dy * k * (s.upTurned ? -1 : 1)))
    },
    snaps() { const is = snap; snap = false; return is },
    end,
    dispose() {
      if (now) { now = null; letGo(); show(false) }
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('pointerlockchange', onLock)
      host.canvas.removeEventListener('pointerdown', onPress)
      style.remove()
      el.remove()
    },
  }
  return seat
}
