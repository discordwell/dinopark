/**
 * Unit `park-screens`. The advisor on screen (R36): Astra's portrait, whose face follows the line, and one line beside
 * it, always in the same place at the bottom of the window. It says the round's one instruction
 * (the view's `advice`) and, for a few seconds at a time, its reactions to what the player just did.
 */
import type { AdvisorLine } from '../../contract/view.ts'
import { advisor } from '../../assets/looks/brochure/ui/advisor.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { esc } from './panels.ts'
import { createSpeaker } from './speaksBeside.ts'

/** The advisor's four faces, Astra's (src/assets/looks/brochure/ui/README.md): neutral with instructions, the others with reactions. */
export type Face = keyof typeof advisor

export const ADVISOR_CSS = `
.dp-advisor{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);display:flex;align-items:flex-end;gap:8px;pointer-events:auto;max-width:min(620px,calc(100% - 24px));z-index:4}
.dp-advisor .face{width:52px;height:52px;flex:none}
.dp-advisor .face svg{width:100%;height:100%;display:block}
.dp-advisor .say{position:relative;background:#fff5d5;color:#123849;font:600 15px/1.35 system-ui,sans-serif;padding:9px 14px;border-radius:14px;border:2px solid #123849;box-shadow:2px 3px 0 rgba(6,60,68,.34);margin-bottom:6px;transition:opacity .25s;text-wrap:balance}
.dp-advisor .say::before{content:"";position:absolute;left:-9px;bottom:12px;border:7px solid transparent;border-right-color:#123849;border-left:0}
.dp-advisor .say.react{background:#ffe467}
.dp-advisor .say.long{font-size:14px}
.dp-advisor .say .pic{display:inline-block;width:1.5em;height:1.5em;vertical-align:-.4em;margin-right:6px}
.dp-advisor .say .pic svg{width:100%;height:100%;display:block}
/* An instruction that is also its own button (R75: Series B's line opens the rebuild). */
.dp-advisor .say.act{cursor:pointer;background:#136372;color:#fff5d5}
.dp-advisor .say.act::after{content:" \\25B8"}
.dp-advisor .say.act:hover{border-color:#ffb928}
/* A line a click sends away for good: the owner's long ones (two players of 2026-12-22 could not get rid of the towers'). */
.dp-advisor .say.closes{cursor:pointer;padding-right:34px}
.dp-advisor .say.closes::after{content:"\\2715";position:absolute;right:10px;top:6px;font-size:15px}
.dp-advisor .say.closes:hover{border-color:#ffb928}
/* Right clicks over it had taken nothing back while a coaster was drawn (day-2, 2026-12-24). */
.dp-advisor.through,.dp-advisor.through *{pointer-events:none}
/* The ground he works at lies under it: his words are seen through (day-6, D249: the gold square lay under them, and the click meant for it hit the star that stood for it). */
.dp-advisor .face{transition:opacity .15s}.dp-advisor.faint .say,.dp-advisor.faint .face{opacity:.14}
/* A long line that has been read is one row until it is clicked (D266: it lay over the foot of the map for as long as the game was paused). */
.dp-advisor .say.fold{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:min(300px,60vw);box-sizing:border-box;cursor:pointer}
/* What he asks for is done somewhere: a click goes there. */
.dp-advisor .say.goes{cursor:pointer}
.dp-advisor .say.goes::after{content:" \\25B8";color:#136372}
.dp-advisor .say.goes:hover{border-color:#ffb928}
@container page (max-width:1100px) or (max-height:620px){
  .dp-advisor .face{width:40px;height:40px}
  .dp-advisor .say{font-size:13px;padding:6px 10px}
  .dp-advisor .say.long{font-size:12.5px}
}
`

/** A line of more letters than this is a long one; seconds it stands whole after it can have been read; and pixels round his words that still count as under them. */
const LONG = 90, READ_ON = 6, NEAR = 26

/** Whether a line is only one row of itself: a long one, once it has been up to be read, or while something else is being built. */
export const isFolded = (line: string, stood: number, builds: boolean): boolean => line.length > LONG && (builds || stood > line.length / FB_VIEW.readCharsPerSecond + READ_ON)

export interface Advisor {
  /**
   * The round's instruction: shown whenever no reaction is; with `act`, a click on it does that. `pic` is
   * markup drawn before the words (a gate sign's pennant, so the line and the sign are seen to be one). With `close`, a
   * click on it calls that, and it carries a cross that says so; with `go`, a click goes to where it is done.
   */
  instruct(line: AdvisorLine & { readonly pic?: string; readonly close?: () => void; readonly go?: (() => void) | null }, act?: () => void): void
  /** A reaction shown for `seconds`, after `delay` seconds of silence (a beat), with `face`. A later reaction replaces it. */
  react(text: string, seconds: number, delay?: number, face?: Face): void
  /** A reaction is up, or its beat before it: the instruction is not seen. */
  reacting(): boolean
  /** Its words, or null. */
  reaction(): string | null
  /** Puts the reaction away, so the instruction (or silence) shows at once. */
  hush(): void
  /** While something is in the player's hand what the line covers is still the ground: clicks go through it, and where the pointer or one of `works` (the page) is under it, it is seen through. `own`: the line is about what is in hand. */
  through(yes: boolean, works?: readonly { readonly x: number; readonly y: number }[], own?: boolean): void
  /** Moves the reactions' clocks on. */
  frame(seconds: number): void
  dispose(): void
}

export function createAdvisor(overlay: HTMLElement): Advisor {
  const el = document.createElement('div')
  el.className = 'dp-advisor'
  el.setAttribute('role', 'status')
  el.innerHTML = `<div class="face" title="Your advisor from the lab">${advisor.neutral}</div><div class="say"></div>`
  overlay.append(el)
  const speaker = createSpeaker(el, overlay)
  const say = el.querySelector('.say') as HTMLDivElement
  const faceEl = el.querySelector('.face') as HTMLDivElement
  let face: Face = 'neutral'
  let instruction = ''
  let pic = ''
  let reaction: { text: string; from: number; until: number; face: Face } | null = null
  let time = 0
  let shown: string | null = null

  /** Seconds the instruction has been up to be read, and whether it is only one row of it now. */
  let stood = 0
  /** Something is in his hand: a long line that is not about it is one row at once (day-6, D279). */
  let builds = false
  const folds = (): boolean => isFolded(instruction, stood, builds)
  const pointer = { x: -1, y: -1 }
  const onPointer = (e: PointerEvent): void => { pointer.x = e.clientX; pointer.y = e.clientY }
  window.addEventListener('pointermove', onPointer, { capture: true })
  /** What a click on the instruction does, when it is also a button. */
  let action: (() => void) | null = null
  let close: (() => void) | null = null
  let go: (() => void) | null = null
  // A click on the line puts a reaction away, so the instruction comes back at once; a click on an instruction with an action does it.
  say.addEventListener('click', () => {
    if (reaction && time >= reaction.from) reaction = null
    else if (folds()) stood = 0
    else if (action) action()
    else if (close) close()
    else go?.()
  })

  const show = () => {
    const live = reaction && time < reaction.until ? reaction : null
    if (reaction && !live) reaction = null
    // During a beat the advisor says nothing.
    const silent = live !== null && time < live.from
    const text = silent ? '' : live ? live.text : instruction
    const picNow = silent || live ? '' : pic, fold = live === null && folds()
    const key = `${silent}:${live !== null}:${fold}:${text}:${picNow}`
    // The face follows the line, and goes back to neutral when the reaction ends.
    const nextFace = live && !silent ? live.face : 'neutral'
    if (nextFace !== face) {
      face = nextFace
      faceEl.innerHTML = advisor[face]
    }
    if (key === shown) return
    shown = key
    say.innerHTML = (picNow ? `<span class="pic" aria-hidden="true">${picNow}</span>` : '') + esc(text)
    say.hidden = text === ''
    // With nothing to say he is not there: over the lab his face alone stood in the way.
    el.style.visibility = text === '' && !silent ? 'hidden' : ''
    say.classList.toggle('react', live !== null)
    say.classList.toggle('long', text.length > LONG)
    say.classList.toggle('fold', fold)
    say.title = fold ? text : ''
    say.classList.toggle('act', live === null && action !== null)
    say.classList.toggle('closes', live === null && close !== null)
    say.classList.toggle('goes', live === null && close === null && action === null && go !== null)
  }

  return {
    instruct(line, act) {
      if (line.text !== instruction) stood = 0
      instruction = line.text
      pic = line.pic ?? ''
      if ((act ?? null) !== action || !line.go !== !go) shown = null
      action = act ?? null
      close = line.close ?? null
      go = line.go ?? null
      show()
    },
    react(text, seconds, delay = 0, withFace = 'neutral') {
      reaction = { text, from: time + delay, until: time + delay + seconds, face: withFace }
      show()
    },
    reacting: () => reaction !== null && time < reaction.until,
    reaction: () => (reaction !== null && time < reaction.until ? reaction.text : null),
    hush() {
      reaction = null
      show()
    },
    through(yes, works = [], own = false) {
      builds = yes && !own
      el.classList.toggle('through', yes)
      const box = yes && el.style.visibility === '' ? el.getBoundingClientRect() : null
      el.classList.toggle('faint', box !== null && [pointer, ...works].some((p) => p.x > box.left - NEAR && p.x < box.right + NEAR && p.y > box.top - NEAR && p.y < box.bottom + NEAR))
    },
    frame(seconds) {
      time += seconds
      if (!(reaction && time < reaction.until)) stood += seconds
      show()
      // The animal's own card goes above him where it can (animalCard.ts); beside one that has to stay he goes himself.
      if (el.style.visibility === '') speaker(`${say.textContent ?? ''}${say.classList.contains('fold') ? '…' : ''}`)
    },
    dispose() {
      window.removeEventListener('pointermove', onPointer, { capture: true })
      el.remove()
    },
  }
}
