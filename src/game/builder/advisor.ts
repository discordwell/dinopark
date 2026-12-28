/** What the zoo's screen asks of whoever speaks for the assistant: the one thing to do next, and what he answers. The bar's news does it (bar/bar.ts). */
import type { AdvisorLine } from '../../contract/view.ts'

export interface Advisor {
  /**
   * The round's instruction: shown whenever no reaction is; with `act`, a click on it does that. `pic` is
   * markup drawn before the words (a gate sign's pennant, so the line and the sign are seen to be one). With `close`, a
   * click on it calls that, and it carries a cross that says so; with `go`, a click goes to where it is done.
   */
  instruct(line: AdvisorLine & { readonly pic?: string; readonly close?: () => void; /** The owner's first line: it stands till he presses, however long. */ readonly waits?: boolean; readonly go?: (() => void) | null }, act?: () => void): void
  /** A reaction shown for `seconds`, after `delay` seconds of silence (a beat). A later reaction replaces it. */
  react(text: string, seconds: number, delay?: number): void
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
