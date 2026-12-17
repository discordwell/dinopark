/**
 * Unit `park-screens`. The advisor on screen (R36): a small portrait drawn in code and one line beside
 * it, always in the same place at the bottom of the window. It says the round's one instruction
 * (the view's `advice`) and, for a few seconds at a time, its reactions to what the player just did.
 */
import type { AdvisorLine } from '../../contract/view.ts'
import { esc } from './panels.ts'

/** The advisor's face: lab coat, round glasses, a pencil behind the ear. Inline SVG, no image files. */
const PORTRAIT = `<svg viewBox="0 0 48 48" aria-hidden="true">
<circle cx="24" cy="24" r="23" fill="#ffe9a8"/>
<path d="M7 46c2-9 9-13 17-13s15 4 17 13z" fill="#f7f7f2"/>
<path d="M20 33l4 6 4-6" fill="#3aa39b"/>
<path d="M17 34l3 12M31 34l-3 12" stroke="#c9d3cf" stroke-width="1.4"/>
<circle cx="24" cy="20" r="9.5" fill="#d9a37a"/>
<path d="M14.5 18c0-7 4.5-10 9.5-10s9.5 3 9.5 9c-3-3-7-4-10-4s-6 2-9 5z" fill="#4a3a2e"/>
<circle cx="20" cy="21" r="3.2" fill="#fff" fill-opacity=".35" stroke="#1d2b28" stroke-width="1.4"/>
<circle cx="28.5" cy="21" r="3.2" fill="#fff" fill-opacity=".35" stroke="#1d2b28" stroke-width="1.4"/>
<path d="M23.2 21h2.1" stroke="#1d2b28" stroke-width="1.4"/>
<path d="M21 26.5c2 1.3 4.5 1.3 6.5 0" stroke="#6b3d2a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
<path d="M33 11l6-5" stroke="#f2c14e" stroke-width="2.2" stroke-linecap="round"/>
</svg>`

export const ADVISOR_CSS = `
.dp-advisor{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);display:flex;align-items:flex-end;gap:8px;pointer-events:auto;max-width:min(620px,calc(100% - 24px));z-index:4}
.dp-advisor .face{width:52px;height:52px;flex:none;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,.3);background:#ffe9a8}
.dp-advisor .face svg{width:100%;height:100%;display:block}
.dp-advisor .say{position:relative;background:#fffdf4;color:#1d2b28;font:15px/1.35 system-ui,sans-serif;padding:9px 14px;border-radius:14px;box-shadow:0 3px 12px rgba(0,0,0,.25);margin-bottom:6px;transition:opacity .25s}
.dp-advisor .say::before{content:"";position:absolute;left:-7px;bottom:12px;border:7px solid transparent;border-right-color:#fffdf4;border-left:0}
.dp-advisor .say.react{background:#fff3c4}
.dp-advisor .say.react::before{border-right-color:#fff3c4}
.dp-advisor .say.long{font-size:14px}
@media (max-width:1100px),(max-height:620px){
  .dp-advisor .face{width:40px;height:40px}
  .dp-advisor .say{font-size:13px;padding:6px 10px}
  .dp-advisor .say.long{font-size:12.5px}
}
`

export interface Advisor {
  /** The round's instruction: shown whenever no reaction is. */
  instruct(line: AdvisorLine): void
  /** A reaction shown for `seconds`, after `delay` seconds of silence (a beat). A later reaction replaces it. */
  react(text: string, seconds: number, delay?: number): void
  /** Moves the reactions' clocks on. */
  frame(seconds: number): void
  dispose(): void
}

export function createAdvisor(overlay: HTMLElement): Advisor {
  const el = document.createElement('div')
  el.className = 'dp-advisor'
  el.setAttribute('role', 'status')
  el.innerHTML = `<div class="face" title="Your advisor from the lab">${PORTRAIT}</div><div class="say"></div>`
  overlay.append(el)
  const say = el.querySelector('.say') as HTMLDivElement
  let instruction = ''
  let reaction: { text: string; from: number; until: number } | null = null
  let time = 0
  let shown: string | null = null

  // A click on the line puts a reaction away, so the instruction comes back at once.
  say.addEventListener('click', () => {
    if (reaction && time >= reaction.from) reaction = null
  })

  const show = () => {
    const live = reaction && time < reaction.until ? reaction : null
    if (reaction && !live) reaction = null
    // During a beat the advisor says nothing.
    const silent = live !== null && time < live.from
    const text = silent ? '' : live ? live.text : instruction
    const key = `${silent}:${live !== null}:${text}`
    if (key === shown) return
    shown = key
    say.innerHTML = esc(text)
    say.hidden = text === ''
    say.classList.toggle('react', live !== null)
    say.classList.toggle('long', text.length > 90)
  }

  return {
    instruct(line) {
      instruction = line.text
      show()
    },
    react(text, seconds, delay = 0) {
      reaction = { text, from: time + delay, until: time + delay + seconds }
      show()
    },
    frame(seconds) {
      time += seconds
      show()
    },
    dispose: () => el.remove(),
  }
}
