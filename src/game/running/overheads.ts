/**
 * What stands over the running zoo's people and places on the page (R246): the pictures of what guests think as they
 * turn from a pen, a few at a time; the money that comes in at the gate and the stalls and goes out at the yards; and
 * the one line said by the guest, the path or the gate the player clicked, which follows whoever says it.
 */
import { px, tall, wide, words } from '../front/words.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { PAW } from './rideCard.ts'
import { twoRows } from '../../core/view/twoRows.ts'
import type { HandLine, SaysIcon } from '../../core/view/runView.ts'
import type { Thought } from '../../core/running/state.ts'
import { underPanel } from '../builder/boxPlace.ts'
import { esc } from '../builder/panels.ts'
import { isPressed } from '../builder/press.ts'
import { keeperFace } from '../../assets/looks/brochure/ui/detail.ts'
import { BOWL } from '../../assets/looks/brochure/ui/icons.ts'

const CSS = `
.run-over{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.run-thought{position:absolute;left:0;top:0;width:30px;height:34px;margin:-38px 0 0 -15px;filter:drop-shadow(1px 2px 0 #03263355);animation:run-pop .25s cubic-bezier(.3,1.7,.5,1) both}
.run-thought svg{display:block;width:100%;height:100%}
@keyframes run-pop{from{scale:.2;opacity:0}to{scale:1;opacity:1}}
.run-float{position:absolute;left:0;top:0;font:800 14px Arial,sans-serif;white-space:nowrap;text-shadow:0 1px 0 #fff8e0,0 -1px 0 #fff8e0,1px 0 0 #fff8e0,-1px 0 0 #fff8e0}
.run-float.in{color:#0b6b3a}.run-float.out{color:#c0341f}
.run-said{position:absolute;left:0;top:0;max-width:250px;display:flex;align-items:center;gap:8px;background:#fff5d5;color:#123849;border:2px solid #123849;border-radius:12px;padding:6px 11px;pointer-events:none;font:700 14px/1.3 system-ui,sans-serif;box-shadow:2px 3px 0 #03263355}
.run-said.long{max-width:350px}
.run-said[hidden]{display:none}
.run-said svg{width:28px;height:28px;flex:none}.run-said i svg{display:block;width:44px;height:44px}
.run-said::after{content:'';position:absolute;left:var(--at,50%);bottom:-9px;margin-left:-7px;border:7px solid transparent;border-bottom-width:0;border-top-color:#123849}
.run-said.under::after{bottom:auto;top:-9px;border-width:0 7px 7px;border-top-color:transparent;border-bottom-color:#123849}
.run-count{font-size:12px;color:#45616a}
.run-hand{position:absolute;left:0;top:0;z-index:2;display:flex;flex-direction:column;gap:2px;background:#fff5d5f2;color:#123849;border:2px solid #123849;border-radius:9px;padding:5px 9px 6px;font:700 13px/1.25 system-ui,sans-serif;box-shadow:2px 3px 0 #03263355;pointer-events:none}
.run-hand[hidden]{display:none}
.run-hand div{display:flex;align-items:center;gap:6px;white-space:nowrap}
.run-hand div>span+svg,.run-hand div>span+span{margin-left:8px}
.run-hand div.own{white-space:normal;max-width:min(400px,60vw)}
.run-hand .left{opacity:.85;width:16px;height:16px}
.run-hand .bad{color:#c0341f}
.run-hand .asks{gap:7px;margin-top:5px}
.run-hand button{pointer-events:auto;cursor:pointer;font:800 13px/1.2 system-ui,sans-serif;color:#123849;background:#fffaf0;border:2px solid #123849;border-radius:9px;padding:6px 11px}
.run-hand button.main{background:#ffb928;font-size:14.5px;box-shadow:0 2px 0 #123849}
.run-hand button:hover{filter:brightness(1.06)}
.run-hand svg{width:19px;height:19px;flex:none}
.run-tip{position:absolute;left:0;top:0;z-index:7;max-width:250px;background:#123849;color:#fff8e0;border-radius:9px;padding:6px 10px;font:600 13px/1.3 system-ui,sans-serif;box-shadow:2px 3px 0 #03263355;pointer-events:none}
.run-tip[hidden]{display:none}
/* A guest's camera: small, white and over their heads. Large and edged with gold it was taken for something in the grass to be clicked (zoo-2, five times). */
.run-spat{position:absolute;left:0;top:0;width:0;height:0}
.run-spat svg{position:absolute;left:-13px;top:-13px;width:26px;height:32px;overflow:visible;transform-origin:50% 30%;animation:run-spat 1.8s ease-in both}
@keyframes run-spat{0%{transform:scale(.3);opacity:0}8%{transform:scale(1.25);opacity:1}14%{transform:none}60%{opacity:1}100%{transform:translateY(9px) scaleY(1.25);opacity:0}}
.run-spark{position:absolute;left:0;top:0;width:0;height:0}
.run-spark svg{position:absolute;left:-60px;top:-60px;width:120px;height:120px;overflow:visible;filter:drop-shadow(0 0 7px #ffd23f)}
.run-spark path{animation:run-spark-arc .9s steps(1) both}
.run-spark circle{animation:run-spark .9s ease-out both}
.run-spark.calm path{animation:run-spark-calm .9s ease-out both}
@keyframes run-spark-arc{0%{opacity:1}14%{opacity:.2}22%{opacity:1;transform:scale(1,-1)}38%{opacity:.25}46%{opacity:1;transform:none}62%{opacity:0}100%{opacity:0}}
@keyframes run-spark-calm{0%{opacity:1}100%{opacity:0}}
@keyframes run-spark{from{transform:none;opacity:1}to{transform:translate(var(--x),var(--y)) scale(.4);opacity:0}}
.run-rocket{position:absolute;left:0;top:0;width:0;height:0}
.run-rocket svg{position:absolute;left:-110px;top:-110px;width:220px;height:220px;overflow:visible;filter:drop-shadow(0 0 5px var(--ink-of))}
.run-rocket circle{animation:run-rocket 1.9s cubic-bezier(.1,.8,.3,1) both}
.run-rocket path{animation:run-rocket-up .42s ease-out both}
@keyframes run-rocket{0%,20%{transform:translate(0,0) scale(.2);opacity:0}23%{opacity:1}60%{transform:translate(var(--x),var(--y)) scale(1);opacity:1}100%{transform:translate(var(--x),calc(var(--y) + 26px)) scale(.3);opacity:0}}
@keyframes run-rocket-up{from{transform:translate(0,110px);opacity:.2}85%{opacity:1}to{transform:none;opacity:0}}
.run-flash{position:absolute;left:0;top:0;width:16px;height:16px;margin:-22px -8px 0;animation:run-flash .26s ease-out both}
@keyframes run-flash{from{scale:.3;opacity:1}35%{scale:1.15;opacity:1}to{scale:.8;opacity:0}}
`

/** The few pictures: the gate sign's own three pennants, and what a guest has besides. */
const PICTURE: Readonly<Record<Exclude<SaysIcon, null>, string>> = {
  paw: PAW,
  path: '<rect width="30" height="30" rx="6" fill="#ffb928"/><path d="M5 14q10 9 20 0" fill="none" stroke="#123849" stroke-width="3"/><path d="M8 18l-2 4M15 20v4M22 18l2 4" stroke="#123849" stroke-width="2.5"/>',
  bowl: BOWL,
  eye: '<rect width="30" height="30" rx="6" fill="#ed4034"/><path d="M3 15q12-12 24 0q-12 12-24 0z" fill="#fff5d5"/><circle cx="15" cy="15" r="4" fill="#123849"/><path d="M6 25L24 5" stroke="#123849" stroke-width="3"/>',
  view: '<rect width="30" height="30" rx="6" fill="#2f9e6b"/><path d="M3 15q12-12 24 0q-12 12-24 0z" fill="#fff5d5"/><circle cx="15" cy="15" r="4.500" fill="#123849"/>',
  far: '<rect width="30" height="30" rx="6" fill="#e0803a"/><path d="M7 6h7v9l9 4q2 1 2 5H7z" fill="#fff5d5" stroke="#123849" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 25h20" stroke="#123849" stroke-width="3"/><path d="M8 9h4M8 12h4" stroke="#123849" stroke-width="1.8"/>',
  full: '<rect width="30" height="30" rx="6" fill="#e0803a"/><g fill="#fff5d5" stroke="#123849" stroke-width="1.8"><circle cx="8" cy="11" r="3.6"/><circle cx="22" cy="11" r="3.6"/><path d="M2.5 24q0-8 5.500-8t5.500 8zM16.500 24q0-8 5.500-8t5.500 8z"/><circle cx="15" cy="12" r="4.200"/><path d="M8 26q0-9 7-9t7 9z"/></g>',
  shut: '<rect width="30" height="30" rx="6" fill="#ed4034"/><rect x="4.500" y="11" width="21" height="8" rx="1.500" fill="#fff5d5" stroke="#123849" stroke-width="2"/>',
  same: '<rect width="30" height="30" rx="6" fill="#8a7bb0"/><path d="M5 9h12v12H5z" fill="none" stroke="#fff5d5" stroke-width="2.600"/><path d="M12 13h13v12H12z" fill="#fff5d5" stroke="#123849" stroke-width="2"/>',
  heart: '<rect width="30" height="30" rx="6" fill="#2f9e6b"/><path d="M15 25C4 17 5 8 10.500 8c3 0 4.500 3 4.500 3s1.500-3 4.500-3C25 8 26 17 15 25z" fill="#fff5d5" stroke="#123849" stroke-width="2"/>',
  flower: '<rect width="30" height="30" rx="6" fill="#8a7bb0"/><g fill="#ff9dc0" stroke="#123849" stroke-width="1.800"><circle cx="15" cy="7.500" r="4.200"/><circle cx="22" cy="13" r="4.200"/><circle cx="19.500" cy="21" r="4.200"/><circle cx="10.500" cy="21" r="4.200"/><circle cx="8" cy="13" r="4.200"/><circle cx="15" cy="15" r="4" fill="#ffb928"/></g>',
  out: '<rect width="30" height="30" rx="6" fill="#ed4034"/><path d="M15 5v13" stroke="#fff5d5" stroke-width="5" stroke-linecap="round"/><circle cx="15" cy="24.500" r="2.800" fill="#fff5d5"/>',
  ride: '<rect width="30" height="30" rx="6" fill="#2f9e6b"/><path d="M3 7L27 4" stroke="#123849" stroke-width="2"/><path d="M15 6v5" stroke="#123849" stroke-width="2.200"/><rect x="6.500" y="10.500" width="17" height="14" rx="4" fill="#fff5d5" stroke="#123849" stroke-width="2"/><path d="M7 17h16" stroke="#123849" stroke-width="2"/>',
  tame: '<rect width="30" height="30" rx="6" fill="#8a7bb0"/><path d="M3 9L27 7" stroke="#123849" stroke-width="2"/><rect x="8" y="11" width="14" height="11" rx="3" fill="#fff5d5" stroke="#123849" stroke-width="2"/><path d="M17 25h6l-6 0M22 15h5l-5 5h5" stroke="#fff5d5" stroke-width="2.200" fill="none"/>',
  wild: '<rect width="30" height="30" rx="6" fill="#e0803a"/><path d="M4 22L12 8L18 18L26 5" stroke="#123849" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="21" cy="22" r="5" fill="#fff5d5" stroke="#123849" stroke-width="2"/><path d="M19 24q2-2 4 0" stroke="#123849" stroke-width="1.600" fill="none"/>',
  dear: '<rect width="30" height="30" rx="6" fill="#e0803a"/><circle cx="15" cy="15" r="9.500" fill="#ffca28" stroke="#123849" stroke-width="2.200"/><path d="M18 11.500c-1-1.500-6-1.700-6 1 0 3 6.200 1.700 6.200 4.800 0 2.900-5.400 2.600-6.500.900M15 8.500v13" fill="none" stroke="#123849" stroke-width="2"/>',
  walk: '<rect width="30" height="30" rx="6" fill="#fff8e0" stroke="#123849" stroke-width="2"/><circle cx="16" cy="7" r="3" fill="#123849"/><path d="M15 11l-2 7l4 3l1 5M13 18l-4 7M15 12l5 4M14 12l-5 4" stroke="#123849" stroke-width="2.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
}
export const picture = (icon: SaysIcon): string => (icon === null ? '' : `<svg viewBox="0 0 30 30" aria-hidden="true">${PICTURE[icon]}</svg>`)

const COIN = '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12" fill="#ffca28" stroke="#123849" stroke-width="2.400"/><path d="M18.500 10.500c-1-1.600-7-2-7 1.200 0 3.600 7.400 2 7.400 5.800 0 3.400-6.600 3-7.800 1M15 7v16" fill="none" stroke="#123849" stroke-width="2.200" stroke-linecap="round"/></svg>'
const FLASH = '<svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="M0-12L2.500-2.500L12 0L2.500 2.500L0 12L-2.500 2.500L-12 0L-2.500-2.500Z" fill="#fff" stroke="#bfe4ff" stroke-width="1"/></svg>'

export const THOUGHT_ICON: Readonly<Partial<Record<Thought, Exclude<SaysIcon, null>>>> = { lovely: 'heart', pretty: 'flower', hungry: 'bowl', works: 'eye', same: 'same', far: 'far', full: 'full', shut: 'shut', scared: 'out', rode: 'ride', tame: 'tame', wild: 'wild', dear: 'dear' }
const bubble = (t: Thought): string => {
  const icon = THOUGHT_ICON[t]
  return icon ? `<svg viewBox="-3 -3 36 42" aria-hidden="true"><path d="M11 30l4 8l4-8z" fill="#123849"/><rect x="-2.500" y="-2.500" width="35" height="35" rx="8" fill="#123849"/>${PICTURE[icon]}</svg>` : ''
}

/** A thought on its way out over a head: who has it, where they are and since when. */
export interface ThoughtAt {
  readonly id: number
  readonly thought: Thought
  readonly x: number
  readonly z: number
}

/** At most this many thoughts at once, each up this long; the glad ones give way to the others. */
const THOUGHTS = 7
const THOUGHT_SECONDS = 2.2
/** A bubble's box over its foot, in pixels (.run-thought). */
const BUBBLE = { half: 16, height: 39 }
/** Pixels beside it from which it is still pointed at: whoever thinks it walks on. */
const NEAR = 7
const FLOAT_SECONDS = 1.6
/** A thought the same as one this near (metres) is not shown beside it: a full platform thinks one thing. */
const ALIKE = 40
/** A yes or a no under the hand's lines, where nothing under the pointer is what the click would take. */
export interface HandAsk { readonly action: string; readonly says: string; readonly main?: boolean }
/** What stands at the window's top, and at its right: the letter that has just come among them. */
const TOP = '.run-ask, .run-why', RIGHT = '.run-money, .run-offer, .run-fold, .wantstrip, .run-post .fb-letter, .run-post .run-card'
/** Every window that is open: no hint and nothing anybody says lies over one (2026-12-29: Daisy's "The animal is hungry." over Bruno's card, "Drag to move this station." over a ride's numbers). */
const OPEN_WINDOWS = '[data-win]'
/** A box on the page, in pixels. */
export interface Box { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
/** The middle of the window, in shares of it: no tip of the hand's lies over it. */
const MIDDLE = { x: 0.32, y0: 0.33, y1: 0.62 } as const
/** Pixels at the window's foot where the advisor speaks. */
const ADVISOR = 84
/** Pixels the hand's lines keep from every point he works at, and the ways round it they are tried, the first first. */
const CLEAR = 13
const ROUND = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const
/** Money at one place is gathered this long before it is shown as one sum. */
const GATHER_SECONDS = 1.3

/**
 * Where a bubble `w` by `h` goes over a head at `p`, and how far along it its point is: in the middle over it, or to one side by as much as a panel beside it asks for. Null where it would lie
 * on a panel all the same: what somebody by a hotel says lay over the title of the hotel's open card. Put away whole at the first corner on a panel, two of the four said nothing beside an
 * open letter (looked at, 2026-12-27).
 */
export function besidePanels(p: { readonly x: number; readonly y: number }, { w, h }: { readonly w: number; readonly h: number }, wide: number, covered: (x: number, y: number) => boolean): { readonly x: number; readonly y: number; readonly tail: number } | null {
  const y = Math.max(8, p.y - h - 16), most = w / 2 - POINT
  for (const by of [0, -0.5, 0.5, -1, 1]) {
    const x = Math.min(wide - w - 8, Math.max(8, p.x - w / 2 + by * most))
    if (![0, 0.5, 1].some((u) => [y, y + h].some((v) => covered(x + u * w, v)))) return { x, y, tail: Math.min(w - POINT, Math.max(POINT, p.x - x)) }
  }
  return null
}
/** Pixels a bubble's point keeps from its rounded ends. */
const POINT = 18
/** The same where there is no room over his head, under his feet at `foot`: a keeper's long sentence (a plate of the player's own in it) had been put away whole, for its top came on the calendar (looked at, 2026-12-27). Null where it would hang out of a page `high`. */
export function underFeet(foot: { readonly x: number; readonly y: number }, size: { readonly w: number; readonly h: number }, wide: number, high: number, covered: (x: number, y: number) => boolean): { readonly x: number; readonly y: number; readonly tail: number } | null {
  return foot.y + 16 + size.h > high - 8 ? null : besidePanels({ x: foot.x, y: foot.y + size.h + 32 }, size, wide, covered)
}
/** Letters from which on what somebody says is laid out wider. */
const LONG = 110

/** Where a tip goes for a thing on a panel, so that it lies beside the panel and not over what stands under the thing (day-4, D144: over the ride's Thrill and View while he drew it). */
export function besidePanel(on: Element): { readonly x: number; readonly y: number } {
  let panel: Element = on
  while (panel.parentElement && !['absolute', 'fixed'].includes(getComputedStyle(panel).position)) panel = panel.parentElement
  return { x: panel.getBoundingClientRect().right - 8, y: on.getBoundingClientRect().top - 18 }
}

export interface Overheads {
  /** A party thought something just now. */
  think(t: ThoughtAt): void
  /** Money at a place (world metres), $M, in or out. */
  money(key: string, x: number, z: number, m: number): void
  /** The lines beside what is in hand, or null, in two rows at most: under the foot of its ground, or at its right corner (`left`: its left) where the advisor would lie over them; off the middle of the window, where he looks. Never over `clearOf`: the good spot they speak of. */
  /** `works`: the points of the page he works at, squares or track: with any given the lines lie as near as they can where none of them is, and stay on that side for as long as it is free (R376). */
  hand(lines: readonly HandLine[] | null, foot: { x: number; y: number } | null, side: { x: number; y: number } | null, left?: boolean, clearOf?: Box | null, asks?: readonly HandAsk[], works?: readonly { readonly x: number; readonly y: number }[]): void
  /** The thought drawn at a point of the page, or null. */
  thoughtAt(x: number, y: number): { readonly thought: Thought; readonly x: number; readonly z: number } | null
  /** What the thing pointed at means, beside the pointer; null: nothing is. */
  tip(text: string | null, x: number, y: number): void
  /** Somebody takes a picture (world metres). */
  flash(x: number, z: number): void
  /** What a dilophosaurus does to a window (R351): it lands, and runs down. */
  spat(x: number, z: number, y: number): void
  /** A fence throws one back: sparks on the wire. */
  spark(x: number, z: number): void
  /** A rocket goes up from the ground and opens over it. */
  rocket(x: number, z: number, n: number): void
  /** `who`: one of the six says it (R410): his face stands before it. */
  say(line: { readonly icon: SaysIcon; readonly text: string; readonly who?: string } | null): void
  /** Whether it stood on the page in the last frame, where it can be read. */
  saying(): boolean
  /** `seconds` of the page; `at` where a party stands, `said` where the line stands (world metres), or null; `names`: the animals' boards on the page, which no thought lies over; `life`: seconds the thoughts grow older, none while the clock stands. */
  frame(seconds: number, at: (id: number) => { x: number; z: number } | null, said: { x: number; z: number; y?: number } | null, covered: (x: number, y: number) => boolean, names?: readonly { readonly left: number; readonly top: number; readonly width: number; readonly height: number }[], life?: number): void
  dispose(): void
}

/** `asked`: a button on the hand's lines was pressed. */
/** Seconds a rocket is to be seen, and the colours they come in: the brochure's own. */
const ROCKET_SECONDS = 1.9
const ROCKETS = ['#ffb928', '#ff6f59', '#6fe0d0', '#ff9ac1'] as const

export function createOverheads(overlay: HTMLElement, toScreen: (x: number, z: number, y?: number) => { x: number; y: number } | null, asked: (action: string) => void = () => {}): Overheads {
  const style = document.createElement('style')
  style.textContent = CSS
  const el = Object.assign(document.createElement('div'), { className: 'run-over' })
  // Under every panel, over the land's own marks.
  const marks = overlay.querySelector('.fb-marks')
  overlay.insertBefore(style, overlay.firstChild)
  if (marks) marks.after(el)
  else overlay.append(el)
  const saidEl = Object.assign(document.createElement('div'), { className: 'run-said', hidden: true })
  overlay.append(saidEl)
  const handEl = Object.assign(document.createElement('div'), { className: 'run-hand', hidden: true })
  el.append(handEl)
  handEl.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('button'); if (b?.dataset.action) asked(b.dataset.action) })
  /** What somebody says stood on the page in the last frame, to be read. */
  let shown = false
  /** The panels that show, as boxes on the page. */
  const boxesOf = (which: string): Box[] => [...overlay.querySelectorAll(which)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }))
  const tipEl = Object.assign(document.createElement('div'), { className: 'run-tip', hidden: true })
  tipEl.setAttribute('role', 'tooltip')
  overlay.append(tipEl)
  let handHtml = ''
  /** Where the hand's lines lay beside its place while he works at squares or a track. */
  let lay: { readonly x: number; readonly y: number } | null = null
  let line: { readonly icon: SaysIcon; readonly text: string; readonly who?: string } | null = null

  /** `at`: where it was last drawn, the foot of its bubble. */
  const thoughts: { el: HTMLElement; id: number; thought: Thought; x: number; z: number; left: number; at: { x: number; y: number } | null }[] = []
  /** The one that was pointed at since the last frame. */
  let read: (typeof thoughts)[number] | null = null
  const floats: { el: HTMLElement; x: number; z: number; left: number }[] = []
  const flashes: { el: HTMLElement; left: number }[] = []
  const till = new Map<string, { x: number; z: number; m: number; left: number }>()
  const place = (e: HTMLElement, p: { x: number; y: number } | null, dy: number): void => {
    e.style.visibility = p ? '' : 'hidden'
    if (p) e.style.transform = `translate(${px(p.x)}, ${px(p.y + dy)})`
  }

  return {
    think(t) {
      if (!THOUGHT_ICON[t.thought]) return
      const glad = t.thought === 'lovely' || t.thought === 'pretty'
      if (thoughts.some((x) => x.thought === t.thought && Math.hypot(x.x - t.x, x.z - t.z) < ALIKE)) return
      if (glad && thoughts.filter((x) => x.thought === t.thought).length >= 2) return
      if (thoughts.length >= THOUGHTS) {
        const i = thoughts.findIndex((x) => x.thought === 'lovely' || x.thought === 'pretty')
        if (glad || i < 0) return
        thoughts.splice(i, 1)[0]!.el.remove()
      }
      const e = Object.assign(document.createElement('div'), { className: 'run-thought' })
      e.innerHTML = bubble(t.thought)
      el.append(e)
      thoughts.push({ el: e, ...t, left: THOUGHT_SECONDS, at: null })
    },
    money(key, x, z, m) {
      const side = `${key}:${m < 0 ? 'out' : 'in'}`
      const t = till.get(side)
      if (t) t.m += m
      else till.set(side, { x, z, m, left: m < 0 ? 0 : GATHER_SECONDS })
    },
    hand(lines, foot, side, left = false, clearOf = null, asks = [], works = []) {
      const at = foot ?? side
      handEl.hidden = !lines?.length || !at
      if (!lines?.length || !at) return void (lay = null)
      const two = twoRows(lines), html = two.rows.map((row, i) => `<div${row[0]!.own ? ' class="own"' : ''}>${row.map((l) => `${l.icon === 'money' ? COIN : picture(l.icon)}<span class="${l.bad ? 'bad' : ''}">${esc(l.text)}</span>`).join('')}${i === 0 ? two.left.map((l) => (l.icon === 'money' ? '' : picture(l.icon)).replace('<svg', '<svg class="left"')).join('') : ''}</div>`).join('') +
        (asks.length ? `<div class="asks">${asks.map((a) => `<button data-action="${a.action}" class="${a.main ? 'main' : ''}">${esc(a.says)}</button>`).join('')}</div>` : '')
      if (html !== handHtml && !isPressed(handEl)) handEl.innerHTML = handHtml = html
      const w = wide(handEl), h = tall(handEl)
      const under = foot && foot.y + 12 + h < innerHeight - (ADVISOR * words()) ? { x: foot.x - w / 2, y: foot.y + 12 } : null
      const panels = boxesOf(`${TOP}, ${RIGHT}, .fb-pal, .ways-at, .ar .tools, ${OPEN_WINDOWS}`)
      const over = (p: { x: number; y: number }, b: Box): boolean => p.x < b.x1 && p.x + w > b.x0 && p.y < b.y1 && p.y + h > b.y0
      if (works.length) {
        const on = (p: { x: number; y: number }): number => works.reduce((n, q) => n + (q.x > p.x - CLEAR && q.x < p.x + w + CLEAR && q.y > p.y - CLEAR && q.y < p.y + h + CLEAR ? 1 : 0), 0)
        const room = (p: { x: number; y: number }): boolean => p.x > 8 && p.x + w < innerWidth - 8 && p.y > 8 && p.y + h < innerHeight - ADVISOR * words() && !panels.some((b) => over(p, b))
        const was = lay && { x: at.x + lay.x, y: at.y + lay.y }
        let to = was && room(was) && on(was) === 0 ? was : null, best: { x: number; y: number } | null = null, least = Infinity
        for (let d = 14; !to && d < innerWidth / 2; d += 22) {
          for (const [dx, dy] of ROUND) {
            const p = { x: at.x + (dx > 0 ? d : dx < 0 ? -d - w : -w / 2), y: at.y + (dy > 0 ? d : dy < 0 ? -d - h : -h / 2) }, n = room(p) ? on(p) : Infinity
            if (n === 0) { to = p; break }
            if (n < least) { least = n; best = p }
          }
        }
        to ??= best ?? { x: at.x + 14, y: at.y + 14 }
        lay = { x: to.x - at.x, y: to.y - at.y }
        handEl.style.transform = `translate(${px(to.x)}, ${px(to.y)})`
        return
      }
      lay = null
      const fits = (p: { x: number; y: number }): boolean => p.x > 8 && p.x + w < innerWidth - 8 && p.y + h < innerHeight - (ADVISOR * words()) && (clearOf === null || !over(p, clearOf))
      const first = under ?? (side ? { x: left ? side.x - 14 - w : side.x + 14, y: side.y - h / 2 } : { x: at.x - w / 2, y: at.y })
      // Else beside the ground on its right or its left, else on the far side of the good spot.
      const beside = side && foot ? [{ x: side.x + 14, y: side.y - h / 2 }, { x: 2 * foot.x - side.x - 14 - w, y: side.y - h / 2 }] : []
      const near = [first, ...beside, ...(clearOf ? [{ x: clearOf.x0 - w - 8, y: first.y }, { x: first.x, y: clearOf.y0 - h - 8 }] : [])]
      // Off the middle of the window, by the shortest way: that is the ground he is looking at.
      const eye: Box = { x0: innerWidth * MIDDLE.x, x1: innerWidth * (1 - MIDDLE.x), y0: innerHeight * MIDDLE.y0, y1: innerHeight * MIDDLE.y1 }
      const off = near.filter((p) => over(p, eye)).flatMap((p) => [{ x: p.x, y: eye.y1 }, { x: p.x, y: eye.y0 - h }, { x: eye.x1, y: p.y }, { x: eye.x0 - w, y: p.y }]).sort((a, b) => Math.hypot(a.x - first.x, a.y - first.y) - Math.hypot(b.x - first.x, b.y - first.y))
      // Low on the left the tray and the plates over it have its place: then beside what it would lie under, or over that.
      const round = panels.filter((b) => over(first, b)).flatMap((b) => [{ x: b.x1 + 8, y: first.y }, { x: first.x, y: b.y0 - h - 8 }])
      const places = [...near.filter((p) => !over(p, eye)), ...off, ...round].filter(fits)
      const to = places.find((p) => !panels.some((b) => over(p, b))) ?? places[0] ?? first
      let x = Math.min(innerWidth - w - 8, Math.max(8, to.x)), y = Math.min(innerHeight - (ADVISOR * words()) - h, Math.max(8, to.y))
      // Clear of what stands at the window's top and right, not behind it.
      for (const b of boxesOf(TOP)) if (x < b.x1 && x + w > b.x0 && y < b.y1) y = b.y1 + 6
      for (const b of boxesOf(RIGHT)) if (over({ x, y }, b)) x = b.x0 - w - 6
      handEl.style.transform = `translate(${px(x)}, ${px(y)})`
    },
    thoughtAt(x, y) {
      // The last drawn lies on top.
      const t = (read = thoughts.findLast(({ at }) => at !== null && Math.abs(at.x - x) <= BUBBLE.half + NEAR && y >= at.y - BUBBLE.height - NEAR && y <= at.y + NEAR) ?? null)
      return t ? { thought: t.thought, x: t.x, z: t.z } : null
    },
    tip(text, x, y) {
      tipEl.hidden = text === null
      if (text === null) return
      if (tipEl.textContent !== text) tipEl.textContent = text
      const w = wide(tipEl), h = tall(tipEl)
      const top = y + 18 + h < innerHeight - 1.6 * (ADVISOR * words()) ? y + 18 : y - h - 12
      let left = Math.min(innerWidth - w - 8, x + 16)
      // Beside the money and the clock, never under or over them: what is said of the dial is read with the dial (candidate 104: half of it lay behind the panel).
      for (const b of boxesOf(RIGHT)) if (left + w > b.x0 && left < b.x1 && top < b.y1 && top + h > b.y0) left = b.x0 - w - 8
      // Nor over a window the pointer is not in: at the pointer's other side, over it or under it; with room nowhere it is not said.
      const wins = boxesOf(OPEN_WINDOWS).filter((b) => x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1), free = (at: { readonly x: number; readonly y: number }): boolean => !wins.some((b) => at.x < b.x1 && at.x + w > b.x0 && at.y < b.y1 && at.y + h > b.y0)
      const to = [{ x: Math.max(8, left), y: top }, { x: x - w - 12, y: top }, { x: x - w - 12, y: y - h - 12 }, { x: Math.max(8, left), y: y - h - 12 }].find((at) => at.x >= 8 && at.y >= 8 && free(at))
      tipEl.hidden = to === undefined
      if (to) tipEl.style.transform = `translate(${px(to.x)}, ${px(to.y)})`
    },
    spat(x, z, y) {
      const p = toScreen(x, z, y)
      if (!p) return
      const e = Object.assign(document.createElement('div'), { className: 'run-spat' })
      e.innerHTML = '<svg viewBox="-30 -30 60 74" aria-hidden="true"><path d="M-15 -9Q-13 -20 -2 -16Q7 -25 13 -12Q23 -9 16 1Q19 11 8 9V24Q7 30 4 24V10Q-2 13 -5 9V16Q-7 21 -9 16V8Q-21 6 -15 -9Z" fill="#a7cf39" stroke="#123849" stroke-width="2.400" stroke-linejoin="round"/><path d="M-7 -8Q-3 -12 3 -9" fill="none" stroke="#fff5d5" stroke-width="3" stroke-linecap="round"/></svg>'
      e.style.transform = `translate(${px(p.x)}, ${px(p.y)})`
      el.append(e)
      flashes.push({ el: e, left: 1.8 })
    },
    spark(x, z) {
      const p = toScreen(x, z, 3)
      if (!p) return
      const e = Object.assign(document.createElement('div'), { className: `run-spark${COMFORT.flash < 1 ? ' calm' : ''}` })
      e.innerHTML = `<svg viewBox="-60 -60 120 120" aria-hidden="true"><path d="M-46 6L-22 -14L-10 4L8 -22L18 2L44 -10" fill="none" stroke="#123849" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path d="M-46 6L-22 -14L-10 4L8 -22L18 2L44 -10" fill="none" stroke="#fff7c9" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI * 2) / 12, r = i % 2 ? 52 : 34; return `<circle r="${i % 2 ? 3 : 4}" fill="${i % 3 ? '#ffd23f' : '#fff'}" stroke="#123849" stroke-width="1" style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r).toFixed(0)}px"/>` }).join('')}</svg>`
      e.style.transform = `translate(${px(p.x)}, ${px(p.y)})`
      el.append(e)
      flashes.push({ el: e, left: 0.9 })
    },
    rocket(x, z, n) {
      const p = toScreen(x, z, 0)
      if (!p || COMFORT.flash < 1) return
      const ink = ROCKETS[n % ROCKETS.length]!, e = Object.assign(document.createElement('div'), { className: 'run-rocket' })
      e.style.setProperty('--ink-of', ink)
      e.innerHTML = `<svg viewBox="-110 -110 220 220" aria-hidden="true"><path d="M0 0V26" stroke="#fff5d5" stroke-width="4" stroke-linecap="round"/>${Array.from({ length: 26 }, (_, i) => { const a = (i * Math.PI * 2) / 13 + (i > 12 ? 0.24 : 0), r = i > 12 ? 54 : 96; return `<circle r="${i > 12 ? 4 : 5.5}" fill="${i % 4 ? ink : '#fff5d5'}" style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r).toFixed(0)}px"/>` }).join('')}</svg>`
      e.style.transform = `translate(${px(p.x + ((n * 47) % 150) - 75)}, ${px(p.y - 110 - ((n * 53) % 80))})`
      el.append(e)
      flashes.push({ el: e, left: ROCKET_SECONDS })
    },
    flash(x, z) {
      const p = toScreen(x, z, 4)
      if (!p || COMFORT.flash < 1) return
      const e = Object.assign(document.createElement('div'), { className: 'run-flash' })
      e.innerHTML = FLASH
      e.style.transform = `translate(${px(p.x)}, ${px(p.y)})`
      el.append(e)
      flashes.push({ el: e, left: 0.26 })
    },
    say(next) {
      if (next?.text === line?.text && next?.icon === line?.icon) return
      line = next
      saidEl.hidden = next === null
      saidEl.classList.toggle('long', (next?.text.length ?? 0) > LONG)
      saidEl.innerHTML = next ? `${next.who ? `<i>${keeperFace[next.who] ?? ''}</i>` : picture(next.icon)}<span>${esc(next.text)}</span>` : ''
    },
    frame(seconds, at, said, covered, names = [], life = seconds) {
      for (let i = thoughts.length - 1; i >= 0; i--) {
        const t = thoughts[i]!
        // One that is pointed at waits to be read, and where it is: it went off with its guest from under the pointer (day-3: "no words when pointed at").
        if (t !== read) t.left -= life
        const now = t === read ? null : at(t.id)
        if (now) { t.x = now.x; t.z = now.z }
        if (t.left <= 0) { t.el.remove(); thoughts.splice(i, 1); continue }
        const head = toScreen(t.x, t.z, 3)
        // Under an animal's name rather than over it (zoo-1, zoo-2: on a busy day no name could be read).
        const board = head && names.find((b) => head.x + BUBBLE.half > b.left && head.x - BUBBLE.half < b.left + b.width && head.y > b.top && head.y - BUBBLE.height < b.top + b.height)
        const p = head && board ? { x: head.x, y: board.top + board.height + BUBBLE.height + 2 } : head
        t.at = p && !covered(p.x, p.y - 20) ? p : null
        place(t.el, t.at, 0)
      }
      read = null
      for (let i = flashes.length - 1; i >= 0; i--) if ((flashes[i]!.left -= seconds) <= 0) flashes.splice(i, 1)[0]!.el.remove()
      for (const [key, t] of till) {
        t.left -= seconds
        if (t.left > 0) continue
        till.delete(key)
        if (Math.abs(t.m) < 0.004) continue
        const e = Object.assign(document.createElement('div'), { className: `run-float ${t.m < 0 ? 'out' : 'in'}` })
        e.textContent = `${t.m < 0 ? '−' : '+'}$${(Math.abs(t.m) * 1000).toFixed(0)}k`
        if (Math.abs(t.m) >= 0.9995) e.textContent = `${t.m < 0 ? '−' : '+'}$${Math.abs(t.m).toFixed(1)}M`
        el.append(e)
        floats.push({ el: e, x: t.x, z: t.z, left: FLOAT_SECONDS })
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i]!
        f.left -= seconds
        if (f.left <= 0) { f.el.remove(); floats.splice(i, 1); continue }
        const gone = 1 - f.left / FLOAT_SECONDS
        // From before the platform up to it: over it hangs the animal's name.
        const p = toScreen(f.x, f.z, 0)
        f.el.style.opacity = gone > 0.7 ? ((1 - gone) / 0.3).toFixed(2) : '1'
        place(f.el, p && !covered(p.x, p.y + 26) ? { x: p.x - 18, y: p.y } : null, 30 - 22 * gone)
      }
      if (line && said) {
        const p = toScreen(said.x, said.z, said.y ?? 4), wins = [...overlay.querySelectorAll(OPEN_WINDOWS)].map((e) => e.getBoundingClientRect()), lies = (x: number, y: number): boolean => covered(x, y) || underPanel(wins, x, y)
        const size = { w: wide(saidEl), h: tall(saidEl) }, over = p && besidePanels(p, size, innerWidth, lies), foot = over || !line.who ? null : toScreen(said.x, said.z, 0), at = over ?? (foot && underFeet(foot, size, innerWidth, innerHeight, lies))
        saidEl.classList.toggle('under', !over && at !== null)
        saidEl.style.visibility = at ? '' : 'hidden'
        if (at) { saidEl.style.left = px(at.x); saidEl.style.top = px(at.y); saidEl.style.setProperty('--at', px(at.tail)) }
      }
      shown = line !== null && said !== null && saidEl.style.visibility !== 'hidden'
    },
    saying: () => shown,
    dispose() {
      style.remove()
      el.remove()
      tipEl.remove()
      saidEl.remove()
    },
  }
}
