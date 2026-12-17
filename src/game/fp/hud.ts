/**
 * Unit `fp-view`. The first-person HUD as plain DOM in the overlay, drawn at the window's resolution
 * over the low-resolution night in the look's night palette (the copier's grey and signal red) and
 * its type. Almost no words (R35; the owner: "There's way too much text."): what the world can say,
 * the world says. Each element is small and separate, built from the view model's facts:
 *
 * - the ammunition, as a few marks, when it changes or a dry trigger is pulled, then it fades;
 * - the detail, a mark each, only when something happens to one of them, then it fades;
 * - the hold at a relay or a gate, as a bar that fills;
 * - the headline's tell (R13), a red pulse at the frame's edge;
 * - the strongpoint's choice, two buttons;
 * - the map while M or Tab is held.
 *
 * The one instruction a player may need is the help line (src/core/view/help.ts), set in the same
 * type here. The objective, the relays' count, the roll call and the captions are not drawn: a
 * relay is found by its light and the lamps say when one comes on.
 */
import type { FirstPersonView, HudView } from '../../contract/view.ts'
import { BREACH_HUD } from '../../core/data/look.ts'
import { drawMap } from './map.ts'
import { createOpeningHud } from './opening/hud.ts'
import type { ScreenHost } from '../screens.ts'

const MAP_KEYS = ['KeyM', 'Tab']

/** The look's night palette (NIGHT_PRINT.paper at full and dim value, and signal red) and its type. */
const CSS = `
.fp-hud{--copy:#dce4e2;--dim:rgba(220,228,226,.28);--red:#ff1506;position:absolute;inset:0;pointer-events:none;font:700 13px/1.3 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--copy);text-shadow:0 0 2px #000,0 1px 0 #000}
body:has(.fp-hud) .help{background:none;border-radius:0;color:var(--copy,#dce4e2);font:700 13px/1.3 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 0 2px #000,0 1px 0 #000;bottom:18px}
.fp-hud .fade{transition:opacity ${BREACH_HUD.fadeSeconds}s linear;opacity:0}
.fp-hud .fade.shown{transition:none;opacity:1}
.fp-hud .members{position:absolute;top:16px;left:16px;display:flex;gap:6px}
.fp-hud .members i{display:block;width:9px;height:9px;box-sizing:border-box;border:2px solid var(--copy);box-shadow:0 0 0 1px #000}
.fp-hud .members .withYou{background:var(--copy)}
.fp-hud .members .waiting{background:none}
.fp-hud .members .injured{background:linear-gradient(135deg,var(--copy) 50%,transparent 50%)}
.fp-hud .members .culled{border-color:var(--dim);background:none}
.fp-hud .members .dead{border-color:var(--red);background:var(--red)}
.fp-hud .members .changed{outline:1px solid var(--copy);outline-offset:2px}
.fp-hud .ammo{position:absolute;left:16px;bottom:16px;display:flex;align-items:flex-end;gap:10px}
.fp-hud .rounds{display:flex;gap:2px}
.fp-hud .rounds i{display:block;width:3px;height:12px;background:var(--copy);box-shadow:0 0 0 1px #000}
.fp-hud .rounds i.spent{background:var(--dim);box-shadow:none}
.fp-hud .flares{display:flex;gap:4px}
.fp-hud .flares i{display:block;width:6px;height:6px;background:var(--red);transform:rotate(45deg);box-shadow:0 0 0 1px #000}
.fp-hud .cross{position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1px 0 0 -1px;background:var(--copy);opacity:.55;box-shadow:0 0 0 1px #000}
.fp-hud .hold{position:absolute;left:50%;top:calc(50% + 26px);width:96px;height:3px;margin-left:-48px;background:var(--dim);box-shadow:0 0 0 1px #000}
.fp-hud .hold i{display:block;height:100%;background:var(--copy)}
.fp-hud .choose{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);display:flex;gap:14px;pointer-events:auto}
.fp-hud .choose button{font:inherit;letter-spacing:inherit;text-transform:inherit;color:var(--copy);background:rgba(0,0,0,.55);border:2px solid var(--copy);padding:8px 14px;cursor:pointer}
.fp-hud .choose button:focus-visible,.fp-hud .choose button:hover{border-color:var(--red)}
.fp-hud .choose kbd{font:inherit;margin-right:8px;opacity:.6}
.fp-hud .near{position:absolute;inset:0;box-shadow:inset 0 0 140px 30px rgba(255,21,6,.42);animation:fp-pulse 1.1s ease-in-out infinite}
@keyframes fp-pulse{50%{opacity:.5}}
.fp-hud .map{position:absolute;left:50%;top:12px;transform:translateX(-50%);line-height:0}
.fp-hud .map canvas{display:block;max-width:calc(100vw - 44px);max-height:calc(100vh - 130px);width:auto;height:auto}
.fp-hud.opening>.members,.fp-hud.opening>.ammo,.fp-hud.opening>.hold{display:none!important}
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
    <div class="near" hidden></div>
    <div class="members fade"></div>
    <div class="ammo fade"><div class="rounds"></div><div class="flares"></div></div>
    <div class="cross"></div>
    <div class="hold" hidden><i></i></div>
    <div class="choose" hidden></div>
    <div class="map" hidden><canvas></canvas></div>`
  overlay.append(root)
  const q = <E extends HTMLElement>(sel: string) => root.querySelector(sel) as E
  const el = {
    near: q('.near'), members: q('.members'), ammo: q('.ammo'), rounds: q('.rounds'), flares: q('.flares'),
    cross: q('.cross'), hold: q('.hold'), holdBar: q('.hold i'), choose: q('.choose'), map: q('.map'), canvas: q<HTMLCanvasElement>('.map canvas'),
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
  const shown = (node: HTMLElement, on: boolean) => {
    if (node.classList.contains('shown') !== on) node.classList.toggle('shown', on)
  }

  const opening = createOpeningHud(root)
  const marks = createMarks()
  let chooseKey = ''

  return {
    draw(view, frameSeconds) {
      const hud = view.hud
      const raised = opening.draw(view)
      const now = marks.frame(view, frameSeconds)
      show(el.near, hud.headlineNear)
      show(el.cross, hud.crosshair)

      shown(el.members, now.members)
      set(el.members, hud.detail.map((d) => `<i class="${d.state}${now.changed.has(d.member) ? ' changed' : ''}"></i>`).join(''))

      shown(el.ammo, now.ammo && (hud.roundsMax > 0 || hud.flares > 0))
      set(el.rounds, Array.from({ length: hud.roundsMax }, (_, i) => `<i${i < hud.rounds ? '' : ' class="spent"'}></i>`).join(''))
      set(el.flares, '<i></i>'.repeat(hud.flares))

      show(el.hold, hud.hold !== null)
      const width = `${Math.round((hud.hold ?? 0) * 100)}%`
      if (el.holdBar.style.width !== width) el.holdBar.style.width = width

      drawChoose(hud)
      show(el.map, (mapHeld || raised) && hud.map !== null)
      if ((mapHeld || raised) && hud.map) drawMap(el.canvas, hud.map)
    },
    dispose() {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', lose)
      root.remove()
    },
  }

  function drawChoose(hud: HudView) {
    const p = hud.prompt?.key === 'choose' ? hud.prompt : null
    show(el.choose, p !== null)
    const key = p ? p.options.join() : ''
    if (key === chooseKey) return
    chooseKey = key
    if (!p) return set(el.choose, '')
    set(el.choose, p.options.map((o) => `<button data-choose="${o}"><kbd>${o === 'contain' ? 1 : 2}</kbd>${o === 'contain' ? 'Contain' : 'Escape'}</button>`).join(''))
    for (const button of el.choose.querySelectorAll<HTMLButtonElement>('button[data-choose]')) {
      const choose = button.dataset.choose === 'contain' ? 'contain' : 'escape'
      button.onclick = () => host.hold({ choose })
    }
  }
}

/** What the fading marks show this frame. */
export interface MarksNow {
  readonly ammo: boolean
  readonly members: boolean
  /** The members whose state just changed, outlined while the marks show. */
  readonly changed: ReadonlySet<number>
}

/**
 * When the marks show: the ammunition for BREACH_HUD.ammoSeconds after the rounds or flares change
 * or a dry trigger, the detail for BREACH_HUD.detailSeconds after any member's state changes or one
 * takes a hit. Presentation state only, kept from the frames; the first frame raises nothing.
 */
export function createMarks(): { frame(view: FirstPersonView, frameSeconds: number): MarksNow } {
  let ammoLeft = 0
  let membersLeft = 0
  let lastAmmo: string | null = null
  let lastStates: Map<number, string> | null = null
  let lastHitAgo: number | null = null
  let changed = new Set<number>()
  let first = true
  return {
    frame(view, frameSeconds) {
      const hud = view.hud
      ammoLeft -= frameSeconds
      membersLeft -= frameSeconds
      const ammo = `${hud.rounds}/${hud.flares}`
      if ((lastAmmo !== null && ammo !== lastAmmo) || view.sounds.some((s) => s.sound === 'rifle.dry')) ammoLeft = BREACH_HUD.ammoSeconds
      lastAmmo = ammo
      const states = new Map(hud.detail.map((d) => [d.member as number, d.state]))
      if (lastStates !== null) {
        const now = new Set([...states].filter(([m, s]) => lastStates!.get(m) !== s).map(([m]) => m))
        if (now.size > 0) {
          changed = now
          membersLeft = BREACH_HUD.detailSeconds
        }
      }
      lastStates = states
      const ago = view.camera.hitSecondsAgo
      if (!first && ago !== null && (lastHitAgo === null || ago < lastHitAgo)) membersLeft = BREACH_HUD.detailSeconds
      lastHitAgo = ago
      first = false
      if (membersLeft <= 0) changed = new Set()
      return { ammo: ammoLeft > 0, members: membersLeft > 0 && hud.detail.length > 0, changed }
    },
  }
}
