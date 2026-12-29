/**
 * He takes the front seat of a ride of his own (R405), or looks out from under the lid of a pen's hatch (R429): the view goes there, and then he is in it and sees from
 * there what he has made, his head his own. The island goes on round him at a person's pace, nothing breaks out and nobody writes till he is up again; Escape, or the
 * end of the round, sets him down where he was, with the clock as he had it. When it is there at all is core/areas/frontSeat.ts's; the places are perch.ts's.
 */
import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { SoundCue } from '../../contract/view.ts'
import { FEET, SEAT } from '../../core/areas/frontSeat.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import type { Listener } from '../sound/engine.ts'
import { keysAre } from '../front/keys.ts'
import { settings } from '../front/settings.ts'
import type { RideHand } from '../running/rideHand.ts'
import type { IslandView } from './areasScene.ts'
import type { Stand } from '../../core/geom/drawnWorld.ts'
import { PLAN_AHEAD, fly } from './flight.ts'
import { onFoot, type OnFoot, type Underfoot } from './onFoot.ts'
import { eased, type Carries, type Perch } from './perch.ts'
import { rideSeat } from './rideSeat.ts'
import { createSeatSays } from './seatSays.ts'
import type { UnderLid } from './underLid.ts'

export interface SeatHost {
  readonly overlay: HTMLElement
  readonly canvas: HTMLCanvasElement
  readonly headless: boolean
  /** The rides of the area in view. */
  rides(): Pick<RideHand, 'car' | 'next' | 'mine'>
  /** The hatch of a pen of the area in view; null where it has none. */
  lid?(pen: number): UnderLid | null
  /** The ground he walks on in the area in view, in its metres; absent: he cannot. */
  readonly underfoot?: Underfoot
  /** What he can get on from where he stands, now that it is there; asked while he is on his feet. */
  boards?(from: Stand): (() => Carries | null) | null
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
  /** The pen he looks out in, from under its lid. */
  readonly under?: UnderLid
  /** He is on his own feet, or on his way to them or up from them; and how far what is drawn has come from the plan's size to life's, 0 to 1. */
  readonly afoot?: true
  readonly life?: number
  /** Something carries him (R444): he goes by, and is at nobody's fence. */
  readonly carried?: true
}
export interface FrontSeat {
  take(ride: number): void
  /** Under the lid of a pen's hatch. */
  lift(pen: number): void
  /** Down to his feet at a place of the area in view, in its metres, looking that way, or as the plan looked (R444). */
  stand(x: number, z: number, yaw?: number): void
  /** Where he stands on them, or is carried; null while he does not. */
  where(): Stand | null
  /** Something carries him. */
  carried(): boolean
  /** He is in the next zone of his: its corner lies so far from that of the last, and all his places are told from it. He goes on as he went. */
  moved(x: number, z: number): void
  /** A key came up. */
  released(e: KeyboardEvent): void
  /** What somebody beside him says, over that one's head, in the metres of the area in view; null: nobody. */
  hears(said: { readonly text: string; readonly at: { readonly x: number; readonly y: number; readonly z: number } } | null): void
  /** The way he looks, radians: he faces (sin, cos) of it. */
  yaw(): number
  on(): boolean
  /** He sits in it, and is not only waiting. */
  rides(): boolean
  /** He is on his way up from his feet. */
  rises(): boolean
  /** He is on his own feet: what lives goes by his seconds then, and not by the island's clock, which nearly stands. */
  afoot(): boolean
  /** Ticks a second of the island's clock while he has the seat; null at any other time. */
  pace(): number | null
  /** After the rides have been laid for this frame. */
  frame(seconds: number): SeatFrame | null
  key(e: KeyboardEvent): void
  /** Turns his head by so many pixels of the mouse, as it does at night. */
  look(dx: number, dy: number): void
  /** Checks only: his head turned just so, radians from the way the place itself looks. */
  faces(yaw: number, pitch: number): void
  /** He has just taken a picture: true once, in the frame that is it. */
  snaps(): boolean
  end(): void
  /** The night has the page (nightVisit.ts): nothing of him is heard or drawn here, till he is given `back`, standing there and looking that way, and gets up. */
  rests(): void
  back(at: { readonly x: number; readonly z: number; readonly yaw: number; readonly feet?: number }): void
  dispose(): void
}

export const FOV = 64
/** Radians a pixel, as at night (tech/input.ts). */
const TURN = 0.0025
/** Half the view's height at which everything is drawn as large as life. */
const NEAR = 24
/** Seconds the view takes to where he will be. */
const GOES = 1.1
const FADE = 0.38
/** Down to his feet and up from them, seconds; and half the plan's height over the place he went up from, metres. */
const FALLS = 1.5, RISES = 1.2, UP_TO = { least: 60, most: 150 } as const
/** The shares of that way between which an animal comes from the size the plan draws it at to its own. */
const LIFE = { from: 0.15, to: 0.8 } as const
/** The seconds for which he is told how he gets up. */
const HINT = 5
/** A step to get on or off, metres a second, and the least and the most seconds it takes. */
const STEP = { pace: 6, least: 0.6, most: 1.5 } as const

const CSS = `
.overlay.seated>:not(.run-seat){visibility:hidden!important;pointer-events:none!important}
.overlay.seated>:not(.run-seat) *{visibility:hidden!important;pointer-events:none!important}
html.seated .corner{visibility:hidden}
html.seated.rides canvas{cursor:none}
.run-seat{position:absolute;inset:0;pointer-events:none;z-index:9;visibility:visible}
.run-seat .dark,.run-seat .light{position:absolute;inset:0;background:#06141a;opacity:0}
.run-seat .light{background:#fffdf2}
.run-seat q{position:absolute;translate:-50% -100%;width:max-content;max-width:270px;text-align:center;font:italic 600 17px/1.3 Georgia,serif;color:#fffbea;text-shadow:0 1px 2px #0a2027,0 0 10px #0a2027,0 0 3px #0a2027;opacity:0;transition:opacity .3s}
.run-seat q.on{opacity:1}
`

export function createFrontSeat(host: SeatHost): FrontSeat {
  const el = Object.assign(document.createElement('div'), { className: 'run-seat', hidden: true }), style = document.createElement('style')
  el.innerHTML = '<div class="light"></div><div class="dark"></div><q></q>'
  style.textContent = CSS
  host.overlay.append(style, el)
  const dark = el.querySelector<HTMLElement>('.dark')!, light = el.querySelector<HTMLElement>('.light')!, talk = el.querySelector('q')!, says = createSeatSays(el)
  /** What he is told for a while of how he goes and gets up. */
  let told = ''

  interface Now {
    readonly at: Perch
    /** That of a pen's hatch. */
    readonly lid: UnderLid | null
    /** He is in it, and no longer on the way to it. */
    sits: boolean
    /** Seconds of that, or of the way there. */
    t: number
    /** The view he had. */
    readonly from: IslandView
    /** How dark it is, and what it goes to; what is done when it is dark. */
    dark: number; to: number; then: (() => void) | null
    /** On his feet (R444), and the way down to them or up from them: no dark between, one fall (flight.ts). */
    readonly foot: OnFoot | null
    flies: { t: number; readonly up: IslandView | null } | null
    /** What carries him, once he has got on; what he could get on from where he stands; and the step from the one to the other, from where his eyes were. */
    rides: Carries | null
    boards: (() => Carries | null) | null
    steps: { t: number; readonly takes: number; readonly eye: Vector3; readonly turn: Quaternion } | null
  }
  let now: Now | null = null, yaw = 0, pitch = 0, locked = false, resting = false
  const lens = new PerspectiveCamera(FOV, 1, 0.2, 9000), turn = new Quaternion(), eye = new Vector3(), way = new Vector3(), bend = new Quaternion(), level = new Vector3(0, 1, 0), across = new Vector3(1, 0, 0)
  let ears: Listener | null = null, snap = false, flash = 0
  const take = (): void => { if (now?.sits && now.to === 0 && now.t > 0.4 && flash <= 0 && host.hangs()) { snap = true; flash = 1; sound('ui.card', 0.8) } }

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
  const over = (from = now?.from): void => {
    if (!now || !from) return
    const { at } = now
    now.rides?.out()
    // The lid comes down over him.
    if (now.lid && now.sits) sound('hatch.ajar', 0.5)
    now = null
    ears = null
    keysAre('day')
    letGo()
    at.out()
    show(false)
    says.hint(null); talk.classList.remove('on'); says.acts(null)
    dark.style.opacity = '0'
    host.up(from)
  }
  /** Seconds a step takes to get on or off, for so many metres. */
  const stepsTo = (is: Now, x: number, y: number, z: number): void => {
    is.steps = { t: 0, takes: Math.min(STEP.most, Math.max(STEP.least, Math.hypot(x - eye.x, y - eye.y, z - eye.z) / STEP.pace)), eye: lens.position.clone(), turn: lens.quaternion.clone() }
  }
  /** Which way he looks over the ground, whatever he sits in. */
  const faces = (): { yaw: number; pitch: number } => { way.set(0, 0, -1).applyQuaternion(lens.quaternion); return { yaw: Math.atan2(way.x, way.z), pitch: Math.asin(Math.min(1, Math.max(-1, way.y))) } }
  /** E: on, where something stands that carries him, and off, where it stands. */
  const act = (): void => {
    if (!now?.foot || !now.sits || now.flies || now.steps) return
    if (now.rides) {
      const to = now.rides.off()
      if (!to) return
      stepsTo(now, to.x, to.feet + PLAYER.eyeHeight, to.z)
      yaw = faces().yaw; pitch = 0
      now.rides.out()
      now.rides = null
      now.foot.put(to)
    } else {
      const on = now.boards?.()
      if (!on) return
      stepsTo(now, on.at.x, eye.y, on.at.z)
      on.sits()
      now.rides = on
      now.boards = null
      now.t = 0
      ;({ yaw, pitch } = on.ahead)
    }
    sound('line.open', 0.5)
  }
  /** Up he gets, wherever he is. */
  const end = (): void => {
    if (!now) return
    if (!now.foot) { now.to = 1; now.then = () => over(); return }
    if (now.flies?.up) return
    if (now.rides) {
      // Out of what carries him, wherever it is.
      ;({ yaw, pitch } = faces())
      now.foot.put({ x: eye.x, z: eye.z, feet: eye.y - PLAYER.eyeHeight })
      now.rides.out()
      now.rides = null
    }
    now.steps = null
    // Up from where he stands, to the plan over that place, as near as he had it before; from the middle of his fall, back the same way.
    const o = host.origin(), up: IslandView = { x: o.x + eye.x, z: o.z + eye.z, half: Math.min(UP_TO.most, Math.max(UP_TO.least, now.from.half)) }
    now.foot.out()
    now.sits = false
    now.flies = now.flies ? { t: 1 - now.flies.t, up: now.from } : { t: 0, up }
    document.documentElement.classList.remove('rides')
    says.hint(null); says.acts(null)
    letGo()
    sound('ui.click', 0.5)
  }

  const onMove = (e: MouseEvent): void => { if (now?.sits) seat.look(e.movementX, e.movementY) }
  const onLock = (): void => {
    const is = document.pointerLockElement === host.canvas
    // Escape, while the page holds the mouse, is the browser's: it lets go of it, and that is all one hears of the key.
    if (locked && !is && now && !resting && document.hasFocus()) end()
    locked = is
  }
  const onPress = (): void => { if (!now?.sits || resting) return; if (!locked) hold(); else if (!now.foot || now.rides) take() }
  // The window left with a key down never hears that it came up.
  const onBlur = (): void => now?.foot?.out()
  window.addEventListener('blur', onBlur)
  document.addEventListener('mousemove', onMove)
  document.addEventListener('pointerlockchange', onLock)
  host.canvas.addEventListener('pointerdown', onPress)

  /** Puts the lens at his eyes; or, on his way to his feet or up from them, at that share of the way: half the height it shows there. */
  const place = (at: Perch, seconds: number, down = 1, view?: IslandView): number => {
    const shakes = at.eyes(yaw, pitch, seconds, eye, turn), o = host.origin()
    turn.multiply(bend.setFromAxisAngle(level, Math.PI + yaw)).multiply(bend.setFromAxisAngle(across, pitch + shakes))
    let half = NEAR
    if (view && down < 1) half = fly(lens, down, view, o, eye, turn, FOV)
    else {
      const steps = now?.steps
      if (steps) {
        steps.t = Math.min(1, steps.t + seconds / steps.takes)
        const e = eased(steps.t)
        eye.sub(steps.eye).multiplyScalar(e).add(steps.eye)
        turn.copy(steps.turn.clone().slerp(turn, e))
        if (steps.t >= 1) now!.steps = null
      }
      lens.position.copy(eye); lens.quaternion.copy(turn); lens.fov = FOV; lens.near = 0.2
    }
    lens.far = 9000 + lens.position.y * 2
    lens.aspect = innerWidth / Math.max(1, innerHeight)
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    way.set(0, 0, -1).applyQuaternion(lens.quaternion)
    ears = { x: o.x + eye.x, y: eye.y, z: o.z + eye.z, yaw: Math.atan2(-way.x, -way.z) }
    return half
  }
  /** On his feet, or on his way to them or up from them. */
  const onFeet = (is: Now, foot: OnFoot, seconds: number): SeatFrame | null => {
    const o = host.origin(), { flies } = is
    if (flies) {
      flies.t = Math.min(1, flies.t + seconds / (flies.up ? RISES : FALLS))
      const down = eased(flies.up ? 1 - flies.t : flies.t)
      if (!flies.up) foot.comes(flies.t)
      if (flies.up && flies.t >= 1) { over(flies.up); return null }
      if (flies.t < 1) {
        const plan = flies.up ?? is.from, half = place(foot, 0, down, plan)
        // What is drawn changes from the plan's size to life's on the way.
        return { view: { x: plan.x + (o.x + eye.x - plan.x) * down, z: plan.z + (o.z + eye.z - plan.z) * down, half: Math.max(NEAR, half) }, lens, ears, afoot: true, life: eased((down - LIFE.from) / (LIFE.to - LIFE.from)) }
      }
      is.flies = null
      is.sits = true
      is.t = 0
      foot.sits()
      document.documentElement.classList.add('rides')
      told = [SEAT_WORDS.walks, ...(host.hangs() ? [SEAT_WORDS.takes] : []), SEAT_WORDS.back].join(' ')
      sound('step.walk', 0.4)
    }
    says.hint(is.t < HINT && !is.rides ? told : null)
    // It is gone from under him: he stands where he sat.
    const how = is.rides?.now(seconds)
    if (is.rides && how === null) { ;({ yaw, pitch } = faces()); is.rides.out(); is.rides = null; foot.put({ x: eye.x, z: eye.z, feet: host.underfoot!.ground(eye.x, eye.z) }) }
    const at = is.rides ?? foot
    at.hears(sound)
    place(at, seconds)
    is.boards = is.rides || is.steps ? null : host.boards?.(foot.where()) ?? null
    says.acts(is.steps ? null : is.rides ? ((!is.rides.anywhere || is.t < HINT || how === 'over') && is.rides.off() ? SEAT_WORDS.off : null) : is.boards ? SEAT_WORDS.on : null)
    return { view: { x: o.x + eye.x, z: o.z + eye.z, half: NEAR }, lens, ears, afoot: true, life: 1, ...(is.rides ? { carried: true } : {}) }
  }
  const begin = (at: Perch | null, lid: UnderLid | null, foot: OnFoot | null = null): void => {
    if (!at) return
    now = { at, lid, sits: false, t: 0, from: host.view(), dark: 0, to: 0, then: null, foot, flies: foot && { t: 0, up: null }, rides: null, boards: null, steps: null }
    ;({ yaw, pitch } = at.ahead)
    show(true)
    // On his feet he has the keys he has at night, as he has made them ("On foot" in the settings).
    if (foot) keysAre('night')
    host.down()
    sound('ui.click', 0.7)
    hold()
  }

  const seat: FrontSeat = {
    take(ride) { if (!now) begin(rideSeat(host.rides, ride), null) },
    lift(pen) { if (!now) { const lid = host.lid?.(pen) ?? null; begin(lid, lid) } },
    stand(x, z, yaw = PLAN_AHEAD) { if (!now && host.underfoot) { const foot = onFoot({ x, z }, yaw, host.underfoot); begin(foot, null, foot) } },
    where: () => (!now?.foot || now.flies ? null : now.rides ? { x: eye.x, z: eye.z, feet: eye.y - PLAYER.eyeHeight, falls: 0 } : now.foot.where()),
    carried: () => Boolean(now?.rides),
    moved(x, z) {
      if (!now?.foot) return
      now.foot.moved(x, z)
      for (const v of [eye, lens.position, ...(now.steps ? [now.steps.eye] : [])]) { v.x += x; v.z += z }
    },
    released: (e) => void now?.foot?.hold(e.code, false),
    yaw: () => yaw,
    hears(said) {
      const on = said !== null && now?.foot !== null && now?.sits === true
      if (on) way.set(said.at.x, said.at.y, said.at.z).project(lens)
      const shows = on && way.z < 1 && Math.abs(way.x) < 1.05
      talk.classList.toggle('on', shows)
      if (!shows) return
      if (talk.textContent !== said!.text) talk.textContent = said!.text
      // Over the head, and never off the page's edge.
      talk.style.left = `${Math.min(innerWidth - 150, Math.max(150, ((way.x + 1) / 2) * innerWidth))}px`
      talk.style.top = `${Math.min(innerHeight - 90, Math.max(70, ((1 - way.y) / 2) * innerHeight))}px`
    },
    on: () => now !== null,
    rides: () => now?.sits === true,
    rises: () => Boolean(now?.flies?.up),
    afoot: () => now !== null && now.foot !== null,
    pace() {
      if (!now) return null
      const first = RUN_CLOCK.ticksASecond
      if (now.foot) return first * FEET.pace
      return now.sits ? first * (1 + (SEAT.pace - 1) * now.at.slow()) : first * now.at.waits
    },
    frame(seconds) {
      if (!now) return null
      now.t += seconds
      now.dark += Math.sign(now.to - now.dark) * Math.min(Math.abs(now.to - now.dark), seconds / FADE)
      dark.style.opacity = String(eased(now.dark))
      flash = Math.max(0, flash - seconds / 0.45)
      light.style.opacity = String(flash * 0.7 * COMFORT.flash)
      if (now.then && now.dark >= 1) { const { then } = now; now.then = null; now.to = 0; then() }
      if (!now) return null
      if (now.foot) return onFeet(now, now.foot, seconds)
      const { at, lid } = now, is = at.now(seconds), o = host.origin()
      if (is === null) { over(); return null }
      const waits = now.then === null && now.to === 0
      if (!now.sits) {
        const e = eased(now.t / GOES)
        if (is === 'open' && waits && now.t > GOES * 0.6) darken(() => {
          if (!now) return
          now.sits = true; now.t = 0
          document.documentElement.classList.add('rides')
          at.sits()
          if (lid === null) host.first()
          told = [...(host.hangs() ? [SEAT_WORDS.takes] : []), lid ? SEAT_WORDS.shuts : SEAT_WORDS.up].join(' ')
          sound(lid ? 'hatch.ajar' : 'line.open', lid ? 0.8 : 0.5)
        })
        // It comes in to where he waits: the view stands at the station and does not run along with the train.
        const { from } = now, half = from.half * (at.half / from.half) ** e
        return { view: { x: from.x + (o.x + at.at.x - from.x) * e, z: from.z + (o.z + at.at.z - from.z) * e, half }, lens: null, ears: null }
      }
      if (is === 'over' && waits) darken(over)
      says.hint(now.t < HINT ? told : null)
      at.hears(sound)
      place(at, seconds)
      return { view: { x: o.x + eye.x, z: o.z + eye.z, half: NEAR }, lens, ears, ...(lid ? { under: lid } : {}) }
    },
    key(e) {
      if (!now || resting) return
      if (e.code === 'Escape') return end()
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) take(); return }
      if (now.foot) { if (e.code === 'KeyE') { if (!e.repeat) act() } else if (now.foot.hold(e.code, !now.flies?.up)) e.preventDefault(); return }
      // The arrows turn his head too, where there is no mouse to do it.
      const by = 90, to = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.code]
      if (to) { e.preventDefault(); seat.look(to[0]!, to[1]!) }
    },
    look(dx, dy) {
      if (!now || resting) return
      const s = settings(), k = TURN * s.look
      yaw -= dx * k * (s.sideTurned ? -1 : 1)
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
      const { up, down } = now.rides ?? now.at
      pitch = Math.min(up, Math.max(down, pitch - dy * k * (s.upTurned ? -1 : 1)))
    },
    faces(y, p) { yaw = y; pitch = p },
    snaps() { const is = snap; snap = false; return is },
    end,
    rests() {
      if (!now?.foot) return
      resting = true
      now.foot.out()
      says.hint(null); says.acts(null)
    },
    back({ x, z, yaw: to, feet: stood }) {
      resting = false
      if (!now?.foot || !host.underfoot) return
      const feet = stood ?? host.underfoot.ground(x, z)
      now.foot.put({ x, z, feet })
      eye.set(x, feet + PLAYER.eyeHeight, z)
      yaw = to; pitch = 0
      end()
    },
    dispose() {
      if (now) { now.rides?.out(); now.at.out(); now = null; keysAre('day'); letGo(); show(false) }
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('pointerlockchange', onLock)
      host.canvas.removeEventListener('pointerdown', onPress)
      style.remove()
      el.remove()
    },
  }
  return seat
}
