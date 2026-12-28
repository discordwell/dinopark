/**
 * Touch controls for the first-person half on a phone or tablet: a stick under the left thumb to
 * walk (push it far to sprint), a drag on the right half to look, and buttons to fire, use and
 * hold up the map. They feed the same `Input` as the keyboard and mouse, and come up
 * on the first-person screen when the main pointer is a finger, or once a finger touches that screen.
 */
import type { Input } from './input.ts'

/** A thumb this many CSS pixels from where it landed walks at full speed. */
const STICK_PX = 56
/** Past this many stick lengths the walk is a sprint. */
const SPRINT_REACH = 1.6
/** A finger sweeps less than a mouse: each pixel of drag turns as far as this many mouse pixels. */
const LOOK_GAIN = 2
/** Fire is the mouse's main button; the rest are keys, sent as the keyboard sends them, so the map's key works too. */
const BUTTONS = [
  ['Mouse0', 'Fire'],
  ['KeyE', 'Use'],
  ['KeyM', 'Map'],
] as const

const CSS = `
.touch{position:fixed;inset:0;z-index:4;pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font:600 14px system-ui,sans-serif;color:#fff}
.touch .tip{position:absolute;left:50%;top:30%;transform:translateX(-50%);transform-origin:0 0;scale:var(--words,1);width:max-content;max-width:80vw;text-align:center;background:rgb(20 32 28 / .88);color:#fff6c8;padding:8px 14px;border-radius:6px}
.touch .stick{position:absolute;width:${STICK_PX * 2}px;height:${STICK_PX * 2}px;margin:-${STICK_PX}px 0 0 -${STICK_PX}px;border:2px solid rgb(255 255 255 / .35);border-radius:50%}
.touch .stick div{position:absolute;left:${STICK_PX - 20}px;top:${STICK_PX - 20}px;width:40px;height:40px;border-radius:50%;background:rgb(255 255 255 / .45)}
.touch button{position:absolute;pointer-events:auto;touch-action:none;width:68px;height:68px;border-radius:50%;border:2px solid rgb(255 255 255 / .5);background:rgb(8 14 18 / .55);color:inherit;font:inherit}
.touch button:active{background:rgb(255 210 63 / .55)}
.touch [data-code=Mouse0]{right:20px;bottom:70px;width:88px;height:88px}
.touch [data-code=KeyE]{right:120px;bottom:56px}
.touch [data-code=KeyM]{right:120px;bottom:146px}
.touch [hidden]{display:none}
`

export interface TouchControls {
  /** Shows the controls on the first-person screen of a touch device and hides them elsewhere; true while they are up. */
  sync(firstPerson: boolean): boolean
}

interface Finger {
  readonly stick: boolean
  readonly x0: number
  readonly y0: number
  x: number
  y: number
}

/** With `signal` given up they are gone from the page. */
export function bindTouch(canvas: HTMLCanvasElement, input: Input, signal: AbortSignal = new AbortController().signal): TouchControls {
  let touched = matchMedia('(pointer: coarse)').matches
  let firstPerson = false
  let up = false
  const root = document.createElement('div')
  root.className = 'touch'
  root.hidden = true
  root.innerHTML =
    `<style>${CSS}</style><div class="tip">Left thumb walks (push far to run); drag on the right to look. A keyboard and mouse play best.</div>` +
    `<div class="stick" hidden><div></div></div>${BUTTONS.map(([code, label]) => `<button data-code="${code}">${label}</button>`).join('')}`
  document.body.append(root)
  signal.addEventListener('abort', () => root.remove())
  const tip = root.querySelector<HTMLElement>('.tip')!
  const stick = root.querySelector<HTMLElement>('.stick')!
  const knob = stick.firstElementChild as HTMLElement
  const fingers = new Map<number, Finger>()
  // A finger anywhere (the card's button that cuts to the breach) brings the controls up with the first-person screen.
  window.addEventListener('pointerdown', (e) => void (touched ||= e.pointerType === 'touch'), { capture: true, signal })

  const walk = (f: Finger | null): void => {
    const dx = f ? (f.x - f.x0) / STICK_PX : 0
    const dz = f ? (f.y0 - f.y) / STICK_PX : 0
    const reach = Math.hypot(dx, dz)
    const scale = Math.max(1, reach)
    input.act({ moveX: dx / scale, moveZ: dz / scale, sprint: reach > SPRINT_REACH })
    knob.style.transform = `translate(${(dx / scale) * STICK_PX}px, ${(-dz / scale) * STICK_PX}px)`
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !firstPerson) return
    // No mouse events after this touch: they would ask for pointer lock.
    e.preventDefault()
    touched = true
    tip.hidden = true
    canvas.setPointerCapture(e.pointerId)
    const isStick = e.clientX < window.innerWidth / 2 && ![...fingers.values()].some((f) => f.stick)
    const finger = { stick: isStick, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }
    fingers.set(e.pointerId, finger)
    if (!isStick) return
    stick.hidden = false
    stick.style.left = `${e.clientX}px`
    stick.style.top = `${e.clientY}px`
    walk(finger)
  }, { signal })
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    if (!f.stick) input.look((e.clientX - f.x) * LOOK_GAIN, (e.clientY - f.y) * LOOK_GAIN)
    f.x = e.clientX
    f.y = e.clientY
    if (f.stick) walk(f)
  }, { signal })
  const lift = (e: PointerEvent): void => {
    const f = fingers.get(e.pointerId)
    fingers.delete(e.pointerId)
    if (!f?.stick) return
    walk(null)
    stick.hidden = true
  }
  canvas.addEventListener('pointerup', lift, { signal })
  canvas.addEventListener('pointercancel', lift, { signal })

  for (const button of root.querySelectorAll<HTMLButtonElement>('button')) {
    const code = button.dataset.code ?? ''
    const send = (down: boolean): void => {
      if (code !== 'Mouse0') window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
      else if (down) input.press(code, false)
      else input.release(code)
    }
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      send(true)
    })
    button.addEventListener('pointerup', () => send(false))
    button.addEventListener('pointercancel', () => send(false))
  }

  return {
    sync(isFirstPerson) {
      firstPerson = isFirstPerson
      const show = isFirstPerson && touched
      if (show === up) return up
      up = show
      root.hidden = !show
      if (!show) {
        fingers.clear()
        stick.hidden = true
        tip.hidden = false
        walk(null)
      }
      return up
    },
  }
}
