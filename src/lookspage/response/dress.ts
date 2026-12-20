import {
  unitCard,
  units,
  switchPlate,
  evacuation,
  plate,
  type Setting,
  type Status,
} from '../../assets/looks/brochure/response/paper.ts'
import { coolGrade } from '../../assets/looks/brochure/response/transfer.ts'

export function frame() {
  const f = document.createElement('section')
  f.className = 'frame'
  return f
}
export function box(parent: HTMLElement, x: number, y: number, w: number, h: number, art = '', css = '') {
  const el = document.createElement('div')
  el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;` + css
  if (art) el.innerHTML = art
  parent.append(el)
  return el
}
export function type(
  parent: HTMLElement,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  size = 18,
  colour = '#123849',
  css = '',
) {
  const el = box(parent, x, y, w, h, '', `font:bold ${size}px/${h}px Arial;color:${colour};text-align:center;` + css)
  el.textContent = text
  return el
}
export function grade(parent: HTMLElement, photo: HTMLCanvasElement, cool = true) {
  const field = box(parent, 0, 0, 1280, 800)
  if (cool) photo.style.filter = coolGrade
  field.append(photo)
  return field
}
export function name(parent: HTMLElement, text: string, x: number, y: number, state: Status = 'loose') {
  const w = Math.max(82, Math.min(224, text.length * 10 + 33))
  const el = box(parent, x - w / 2, y - 38, w, 38, plate(w, state), 'filter:drop-shadow(0 2px 1px #12384955)')
  type(el, text, 21, 2, w - 26, 26, 16, state === 'dead' ? '#414a4f' : '#123849')
}
export function bar(
  parent: HTMLElement,
  top: number,
  mode: Setting = 'stun',
  pressed = false,
  storm = false,
  warning = false,
  count: 2 | 4 = 4,
) {
  const panel = box(
    parent,
    22,
    top,
    1236,
    124,
    '',
    'background:#0c3345f7;border-radius:22px;box-shadow:0 3px 6px #08283988,inset 0 2px #477481',
  )
  for (const [i, u] of units.entries()) {
    const grey = i === 2 && storm
    const tile = box(panel, 14 + i * 202, 15, 196, 68, unitCard(u, count, false, grey))
    type(tile, u[0]!.toUpperCase() + u.slice(1), 72, 0, 118, 65, 19, grey ? '#667780' : '#123849')
  }
  const toggle = box(panel, 649, 15, 246, 68, switchPlate(mode))
  type(toggle, 'Stun', 20, 0, 100, 64, 19, mode === 'stun' ? '#123849' : '#ccdce5')
  type(toggle, 'Lethal', 124, 0, 100, 64, 19, mode === 'lethal' ? 'white' : '#ccdce5')
  const ev = box(panel, 950, 15, 248, 68, evacuation(pressed))
  type(ev, 'Evacuate', 62, pressed ? 5 : 0, 142, 65, 22, pressed ? 'white' : '#123849')
  if (warning) {
    type(panel, 'Warning: this will close the main gates', 906, 84, 330, 17, 15, '#fff5d5')
    type(panel, 'until disabled', 906, 101, 330, 17, 15, '#fff5d5')
  }
}

const labelStyle = 'background:#fff5d5;border:2px solid #123849;border-radius:8px;box-shadow:0 3px #12384944'
export function cash(f: HTMLElement, done = false) {
  type(f, done ? '$61.4M' : '$63M', 1148, 22, 104, 43, 22, undefined, labelStyle)
}
export function shut(f: HTMLElement, x: number, y: number) {
  type(f, 'Main gates shut', x, y, 154, 32, 16, undefined, labelStyle)
}
