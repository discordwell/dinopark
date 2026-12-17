/**
 * Unit `fp-view`. The first-person HUD as plain DOM in the overlay: the detail, ammunition and
 * flares, relays, the objective, the prompt, the headline's tell (R13), captions, the roll call
 * (R5) and the map while M or Tab is held.
 */
import type { FirstPersonView, HudView, MapMarker } from '../../contract/view.ts'
import { SITE } from '../../core/data/scale.ts'
import type { ScreenHost } from '../screens.ts'

/** Seconds a caption stays after the frame that raised it. */
const CAPTION_SECONDS = 2.5
const MAP_KEYS = ['KeyM', 'Tab']
const MAP_CELL_PX = 22

const CSS = `
.fp-hud{position:absolute;inset:0;pointer-events:none;font:15px/1.35 ui-sans-serif,system-ui,sans-serif;color:#e8eef0;text-shadow:0 1px 2px #000}
.fp-hud .panel{position:absolute;background:rgba(8,14,18,.55);border:1px solid rgba(200,220,230,.18);border-radius:4px;padding:8px 10px}
.fp-hud .detail{top:12px;left:12px;min-width:170px}
.fp-hud .detail div{display:flex;justify-content:space-between;gap:12px}
.fp-hud .withYou{color:#9fe6a0}.fp-hud .waiting{color:#ffd27a}.fp-hud .dead,.fp-hud .culled{color:#8b8b8b;text-decoration:line-through}.fp-hud .injured{color:#9ab}
.fp-hud .goal{top:12px;right:12px;max-width:340px;text-align:right}
.fp-hud .relays{font-size:20px;font-weight:600}
.fp-hud .ammo{bottom:14px;left:12px}
.fp-hud .rounds{font-size:30px;font-weight:700}
.fp-hud .rounds small{font-size:16px;opacity:.7}
.fp-hud .cross{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;opacity:.8}
.fp-hud .cross:before,.fp-hud .cross:after{content:'';position:absolute;background:#fff}
.fp-hud .cross:before{left:6px;top:0;width:2px;height:14px}.fp-hud .cross:after{top:6px;left:0;height:2px;width:14px}
.fp-hud .prompt{left:50%;bottom:90px;transform:translateX(-50%);text-align:center;pointer-events:auto}
.fp-hud .prompt kbd{display:inline-block;border:1px solid #cde;border-radius:3px;padding:0 6px;margin-right:6px;font:inherit}
.fp-hud .prompt button{font:inherit;margin:6px 6px 0;padding:6px 14px;background:#1d3440;color:#fff;border:1px solid #9cc;border-radius:3px;cursor:pointer}
.fp-hud .caption{left:50%;top:22%;transform:translateX(-50%);font-size:22px;text-align:center;max-width:70%}
.fp-hud .rollcall{left:12px;top:40%;max-width:420px}
.fp-hud .rollcall h4{margin:0 0 4px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.7}
.fp-hud .near{position:absolute;inset:0;box-shadow:inset 0 0 160px 40px rgba(170,0,0,.55);animation:fp-pulse 1.1s ease-in-out infinite}
.fp-hud .near span{position:absolute;top:14%;width:100%;text-align:center;font-size:18px;letter-spacing:.2em;text-transform:uppercase;color:#ffb3a8}
@keyframes fp-pulse{50%{opacity:.55}}
.fp-hud .map{left:50%;top:50%;transform:translate(-50%,-50%);padding:10px}
.fp-hud [hidden]{display:none!important}
`

export interface Hud {
  draw(view: FirstPersonView, frameSeconds: number): void
  dispose(): void
}

export function createHud(overlay: HTMLElement, host: Pick<ScreenHost, 'hold'>): Hud {
  const root = document.createElement('div')
  root.className = 'fp-hud'
  root.innerHTML = `<style>${CSS}</style>
    <div class="near" hidden><span>You hear it</span></div>
    <div class="panel detail"></div>
    <div class="panel goal"><div class="relays"></div><div class="objective"></div></div>
    <div class="panel ammo"><div class="rounds"></div><div class="flares"></div><div class="reloads"></div></div>
    <div class="cross"></div>
    <div class="panel prompt" hidden></div>
    <div class="panel caption" hidden></div>
    <div class="panel rollcall" hidden><h4>Radio</h4><div class="lines"></div></div>
    <div class="panel map" hidden><canvas></canvas></div>`
  overlay.append(root)
  const q = <E extends HTMLElement>(sel: string) => root.querySelector(sel) as E
  const el = {
    near: q('.near'), detail: q('.detail'), goal: q('.goal'), relays: q('.relays'), objective: q('.objective'),
    ammo: q('.ammo'), rounds: q('.rounds'), flares: q('.flares'), reloads: q('.reloads'), cross: q('.cross'),
    prompt: q('.prompt'), caption: q('.caption'), rollcall: q('.rollcall'), lines: q('.rollcall .lines'),
    map: q('.map'), canvas: q<HTMLCanvasElement>('.map canvas'),
  }

  // Display-only: holding the map key shows the map; it sends no game input.
  let mapHeld = false
  const down = (e: KeyboardEvent) => {
    if (!MAP_KEYS.includes(e.code)) return
    e.preventDefault()
    mapHeld = true
  }
  const up = (e: KeyboardEvent) => {
    if (MAP_KEYS.includes(e.code)) mapHeld = false
  }
  // Leaving the window while the key is down sends no keyup.
  const lose = () => {
    mapHeld = false
  }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', lose)

  const last = new Map<HTMLElement, string>()
  const set = (node: HTMLElement, html: string) => {
    if (last.get(node) === html) return
    last.set(node, html)
    node.innerHTML = html
  }
  const show = (node: HTMLElement, visible: boolean) => {
    if (node.hidden === !visible) return
    node.hidden = !visible
  }

  let caption: string | null = null
  let captionLeft = 0
  let promptKey = ''

  return {
    draw(view, frameSeconds) {
      const hud = view.hud
      const breach = view.mode === 'breach'
      show(el.near, hud.headlineNear)
      show(el.detail, hud.detail.length > 0)
      set(el.detail, hud.detail.map((d) => `<div class="${d.state}"><span>${esc(d.name)}</span><span>${STATE_WORDS[d.state]}</span></div>`).join(''))
      show(el.relays, breach)
      set(el.relays, `Relays ${hud.relaysOn} / ${hud.relaysTotal}`)
      set(el.objective, esc(hud.objective))
      show(el.ammo, breach)
      set(el.rounds, `${hud.rounds} <small>/ ${hud.roundsMax}</small>`)
      set(el.flares, `Flares ${hud.flares}`)
      set(el.reloads, hud.reloads > 0 ? `Deaths ${hud.reloads}` : '')
      show(el.cross, hud.crosshair)
      drawPrompt(hud)

      if (hud.caption !== null) {
        caption = hud.caption
        captionLeft = CAPTION_SECONDS
      } else captionLeft -= frameSeconds
      show(el.caption, caption !== null && captionLeft > 0)
      set(el.caption, esc(caption ?? ''))

      show(el.rollcall, hud.rollCall !== null)
      set(el.lines, (hud.rollCall ?? []).map((l) => `<div>${esc(l)}</div>`).join(''))

      show(el.map, mapHeld && hud.map !== null)
      if (mapHeld && hud.map) drawMap(el.canvas, hud.map)
    },
    dispose() {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', lose)
      root.remove()
    },
  }

  function drawPrompt(hud: HudView) {
    const p = hud.prompt
    show(el.prompt, p !== null)
    const key = p ? `${p.key}|${p.text}|${p.options.join()}` : ''
    if (key === promptKey) return
    promptKey = key
    if (!p) return set(el.prompt, '')
    if (p.key === 'choose') {
      set(el.prompt, `<div>${esc(p.text)}</div>${p.options.map((o) => `<button data-choose="${o}">${o === 'contain' ? 'Contain' : 'Escape'}</button>`).join('')}`)
      for (const button of el.prompt.querySelectorAll<HTMLButtonElement>('button[data-choose]')) {
        const choose = button.dataset.choose === 'contain' ? 'contain' : 'escape'
        button.onclick = () => host.hold({ choose })
      }
    } else set(el.prompt, `<kbd>${p.key === 'interact' ? 'E' : 'Any key'}</kbd>${esc(p.text)}`)
  }
}

const STATE_WORDS: Readonly<Record<HudView['detail'][number]['state'], string>> = {
  withYou: 'with you',
  waiting: 'waiting',
  dead: 'dead',
  culled: 'no answer',
  injured: 'injured',
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

const MARKER_STYLE: Readonly<Record<MapMarker['kind'], { colour: string; size: number }>> = {
  territory: { colour: 'rgba(255,170,40,.28)', size: 1 },
  tunnel: { colour: '#8fd0ff', size: 0.35 },
  pack: { colour: '#ff6a5a', size: 0.3 },
  relay: { colour: '#9aa3a8', size: 0.4 },
  relayOn: { colour: '#ffe27a', size: 0.4 },
  station: { colour: '#5fc8ff', size: 0.5 },
  member: { colour: '#ffd27a', size: 0.2 },
  strongpoint: { colour: '#b6ff8a', size: 0.6 },
  player: { colour: '#ffffff', size: 0.3 },
}

function drawMap(canvas: HTMLCanvasElement, markers: readonly MapMarker[]) {
  const w = SITE.width * MAP_CELL_PX
  const h = SITE.height * MAP_CELL_PX
  if (canvas.width !== w) [canvas.width, canvas.height] = [w, h]
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#0c171c'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(255,255,255,.05)'
  for (let x = 0; x <= SITE.width; x++) ctx.strokeRect(x * MAP_CELL_PX, 0, 0, h)
  for (let y = 0; y <= SITE.height; y++) ctx.strokeRect(0, y * MAP_CELL_PX, w, 0)
  ctx.font = '11px sans-serif'
  for (const m of markers) {
    const style = MARKER_STYLE[m.kind]
    const s = style.size * MAP_CELL_PX
    ctx.fillStyle = style.colour
    if (m.kind === 'territory') ctx.fillRect((m.x - 0.5) * MAP_CELL_PX, (m.y - 0.5) * MAP_CELL_PX, s, s)
    else {
      ctx.beginPath()
      ctx.arc(m.x * MAP_CELL_PX, m.y * MAP_CELL_PX, s / 2, 0, Math.PI * 2)
      ctx.fill()
    }
    if (m.label && m.kind !== 'member' && m.kind !== 'territory') {
      ctx.fillStyle = '#dde'
      ctx.fillText(m.label, m.x * MAP_CELL_PX + s / 2 + 3, m.y * MAP_CELL_PX + 4)
    }
  }
}
