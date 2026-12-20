/**
 * The island's screen (07's build order steps 7 and 8), behind the test door only (`?island=1&seed=N`, main.ts's dynamic
 * import; islandPlainAddress.test.ts holds the plain address off it). The player lands as one who finished the zoo's three
 * rounds and moved: the 8 by 6 zones in the game's fixed view, the first zone ours with the airstrip, the control room and
 * a resort, the zoo's crates by the plane. The hand opens the crates as pens, takes wild land that touches ours, sets each
 * zone of ours on its switch, stocks it from the animal bar, sets its keep and builds what its bar lights; the month runs
 * on the wall clock with its bar; the open letter counts on the top bar.
 *
 * Rules: the core's, and only through its two calls: `islandView` is everything drawn and `islandClick` every click
 * (src/core/island/view.ts). Words: islandWords.ts, and no others. Pictures: art/island's (src/assets/looks/brochure/island),
 * placed as its brochure.md's "The island" says; the pieces in islandScene.ts, the signs and the switch in islandSigns.ts.
 */
import { threatMeter } from '../../assets/looks/brochure/ui/zoo.ts'
import { advisor } from '../../assets/looks/brochure/ui/advisor.ts'
import { councilSeal, seal } from '../../assets/looks/brochure/ui/letters.ts'
import { mammothIcon } from '../../assets/looks/brochure/ui/mammoth.ts'
import { settingIcon } from '../../assets/looks/brochure/island/icons.ts'
import { zoneEdge, type Focus } from '../../assets/looks/brochure/island/edge.ts'
import { buildIcon, type BuildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { headIcon } from '../../assets/looks/brochure/island/sign.ts'
import { animalHead, hunterFace, landIcon, rexWish, wheelZoom } from '../../assets/looks/brochure/island/index.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { SoundCue, SoundName } from '../../contract/view.ts'
import { createIslandHearing, islandSceneOf } from '../sound/islandSound.ts'
import { BEDS, ISLAND_BRIDGE, isHunterKind, type HunterKind, type LetterId, type PreyKind, type Setting } from '../../core/data/island.ts'
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'
import { decodeIsland } from '../../core/island/save.ts'
import { islandStart } from '../../core/island/start.ts'
import type { Island, ZooAtTheMove } from '../../core/island/state.ts'
import { islandClick, islandView, type IslandClick, type IslandView as RulesView, type KeepView, type Offer, type SignView } from '../../core/island/view.ts'
import { THREAT_NAME } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { ADVISOR_CSS } from '../builder/advisor.ts'
import { esc } from '../builder/panels.ts'
import { mountMute, rememberedMute } from '../sound/mute.ts'
import { createSoundPlayer, type SoundPlayer } from '../sound/sound.ts'
import { runClock } from './islandClock.ts'
import { atTheCut, away, due, heard, linesAfter, monthEnd, noLines, withdrawn, type Line, type Lines } from './islandLines.ts'
import { createIslandScene, inZone, landingPlaces, penPlace, zoneBounds, type IslandView } from './islandScene.ts'
import { bandScale, zoneGroup, type Preview, type ZoneMode } from './islandSigns.ts'
import {
  ASSISTANT, BROKEN, BUILD_WORD, BUY_AGAIN, HOLD_WORD, TIP_WORD, CAN_BE_HUNTED, HOVER, HUNTER_LINE, ICE_WORD, ISLAND_LINES, LETTER_SHORT, REFUSAL, builds, guestsAgainstBeds, iceParts, islandMoney, letterLine, lotName,
  monthWord, penName, pieceName, FEEDS_TITLE, COVER_TITLE, VIEW_LABEL, LAND_WORD, MORNING_BAR,
} from './islandWords.ts'

/** Where the island starts: its seed, what the zoo hands it, and whether the move has already said his line. */
export interface IslandStart {
  readonly seed: number
  readonly zoo: ZooAtTheMove
  /** The move's last month said the owner's resorts line (the move's MOVE_LINES.resorts): the landing does not say it again. */
  readonly ownerLineSaid?: boolean
  /** An island the save holds (core's decodeIsland): opened as it stands, the landing's line not said again. */
  readonly island?: Island
  /** Called after each click the rules take and at each month's end, so the shell can save (core's encodeIsland). */
  readonly onSave?: (island: Island) => void
  /**
   * Called once, at the rules' cut (`IslandView.cut` set, by the Ice Age's part N or the last letter's bell), with the
   * island as it stands: the shell hands it to the night. The screen shows nothing of what follows (round three, step 4).
   */
  readonly onCut?: (island: Island) => void
  /**
   * The morning after the night (the rules' `IslandView.morning`, after islandMorningAfter): given with `island`, the
   * screen opens on it, what the night cost shown on the land it happened to, the strip shut while the rules shut it.
   */
  readonly morning?: RulesView['morning']
}

/** What a test or a scripted follower reads and drives (window.__island). */
export interface IslandHooks {
  state(): Island
  /** The rules' view the screen draws now (core's islandView). */
  view(): RulesView
  /** Runs the page's clock on by `s` seconds, as the frames do. */
  seconds(s: number): void
  /** Where a zone's middle is on the page, in CSS pixels. */
  zoneAt(zone: number): { x: number; y: number }
  /** The assistant's line on screen, or null. */
  line(): string | null
  /** The zone zoomed in to, or null when the whole island shows. */
  zoomed(): number | null
  /** The zone of ours selected (its switch open), or null. */
  selected(): number | null
  /** Seconds into the month. */
  inMonth(): number
  /**
   * From now on each frame that draws the island again is waited out and kept: when it was there (performance.now) and
   * how long the frame's work took, the costly part of answering a click. Measuring only (tools/island-latency.ts).
   */
  timeDraws(): { at: number; ms: number; drew: boolean; buildMs: number }[]
  /** What a frame of the island costs to draw where the view stands (islandScene's cost). */
  cost(n: number, without?: 'shadow'): { ms: number; triangles: number; calls: number }
  /**
   * Checks only (tools/island-screen-check.ts, the scripted players): the island an encoded save holds (core's
   * encodeIsland) put on the screen as a reload would open it, and a click the screen offers no button for made through
   * the screen's own click path, as a press would make it. True when the rules took it.
   */
  load(text: string, asMorning?: boolean, handOver?: boolean): boolean
  /** Checks only: how often the screen handed the island over since a `load` that stood in for the shell's onCut. */
  handedOver(): number
  /** Checks only: the view glides however slow the last picture was, as on a machine that draws fast. */
  glideAlways(): void
  act(c: Exclude<IslandClick, { do: 'endMonth' }>): boolean
  dispose(): void
}

const CSS = `
.il [hidden]{display:none!important}
.il{position:fixed;inset:0;pointer-events:none;color:#123849;font:15px/1.35 system-ui,sans-serif;z-index:3;--ink:#123849;--stock:#fff5d5;--gold:#ffb928;user-select:none;-webkit-user-select:none}
.il .tip.pinned{background:var(--gold)}
.il .letter .rex{width:30px;height:30px;flex:none}
.il .stars{display:inline-flex;gap:1px;margin-left:4px;vertical-align:-1px}
.il .stars svg{width:11px;height:11px;display:block}
.il .tag{display:flex;align-items:center;gap:3px}
.il .tag i{display:block;width:16px;height:16px}
.il .tag i svg{display:block;width:100%;height:100%}
.il .tag.broken{border-color:#b3261e;color:#b3261e}
.il .tag.mend i.pen{width:22px;height:22px}
.il .letter .full{display:inline-block;width:24px;height:24px;margin:0 3px;vertical-align:-6px;border:2px solid #b3261e;border-radius:50%;background:#fff5d5}
.il .letter .full svg{width:100%;height:100%;display:block}
.il .letter .rex svg{width:100%;height:100%;display:block}
.il .quest{top:70px;right:22px;display:flex;align-items:center;gap:6px;padding:3px 8px;font:700 14px Arial,sans-serif}
.il .quest .face{width:34px;height:34px}
.il .quest .face svg,.il .quest i svg{width:100%;height:100%;display:block}
.il .quest .rung{display:flex;align-items:center;gap:2px;padding:2px 4px;border-radius:5px;color:rgba(18,56,73,.6)}
.il .quest .rung i{display:block;width:20px;height:20px}
.il .quest .rung.now{background:var(--gold);color:var(--ink);outline:2px solid var(--ink)}
.il .quest .rung.paid{color:#007b4f;text-decoration:line-through}
.il .dp-advisor .face.hunter{background:#fff5d5;border-radius:50%}
.il svg.zones polygon.ice{fill:rgba(255,255,255,.28)}
.il svg.zones polygon.strip.shut{fill:rgba(179,38,30,.35);stroke:#b3261e;stroke-width:3;stroke-dasharray:8 6}
.il .night{position:absolute;inset:0;pointer-events:none}
.il .night .lost{position:absolute;transform:translate(-50%,0);display:flex;gap:4px;z-index:3}
.il .night .lost span{display:flex;align-items:center;gap:2px;padding:1px 6px;background:#fff5d5;border:2px solid #b3261e;border-radius:6px;font:900 16px Arial,sans-serif;color:#b3261e}
.il .night .lost i{display:block;width:20px;height:20px}
.il .night .lost i svg{width:100%;height:100%;display:block}
.il .tip .hd{display:inline-block;width:18px;height:18px;vertical-align:-4px;margin-right:4px}
.il .tip .hd svg{width:100%;height:100%;display:block}
.il .tip .adds{display:flex;align-items:center;gap:5px;height:18px}
.il .tip .adds .n{margin-left:-2px}
.il .tip .lm{display:block;width:18px;height:18px;flex:none}
.il .tip .lm.wide{width:54px}
.il .tip .lm svg{display:block;width:100%;height:100%}
.il .zg .band{position:absolute;pointer-events:none}
.il .zg .band svg,.il .zg .far .sc svg{display:block;width:100%;height:100%}
.il .zg .parts.preview .part{outline:2px dashed var(--ink);outline-offset:1px;border-radius:3px}
.il .zg .far{position:absolute;transform:translate(-50%,-100%);display:flex;gap:4px;align-items:center;pointer-events:auto;cursor:pointer;white-space:nowrap;font-family:Arial,sans-serif;font-weight:800;color:var(--ink)}
.il .zg .far>span{display:flex;align-items:center;gap:2px;background:var(--stock);border:1.5px solid var(--ink);border-radius:5px;padding:1px 4px;line-height:1.1;box-shadow:1px 2px 0 #03263333}
.il .zg .far i{display:block;width:var(--head);height:var(--head)}
.il .zg .far i svg{width:100%;height:100%;display:block}
.il .zg .far i.ar{width:calc(var(--head) * .75);height:calc(var(--head) * .75)}
.il .zg .far .chip{flex-direction:column;gap:0;padding:0 4px}
.il .zg .far .chip.in{background:#a1f4c6}
.il .zg .far i.sc{display:block}
.il .wheel{position:absolute;right:22px;bottom:84px;width:44px;height:60px;pointer-events:none;opacity:.92}
.il .wheel svg{width:100%;height:100%;display:block}
.il svg.zones{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.il svg.zones polygon{pointer-events:all;cursor:pointer;fill:transparent;stroke:none}
.il svg.zones polygon.ours{fill:rgba(255,214,102,.34)}
.il svg.zones polygon.ours.sel{fill:rgba(255,214,102,.12)}
.il .edges,.il .focus{position:absolute;inset:0;pointer-events:none}
.il .edges>div,.il .focus>div{position:absolute}
.il .edges svg,.il .focus svg{display:block;width:100%;height:100%;overflow:visible}
.il .zgs{position:absolute;inset:0;pointer-events:none}
.il .zg{position:absolute;width:0;height:0;pointer-events:none}
.il .zg.sel{transform-origin:0 0;z-index:2}
.il .zg .part,.il .zg .pin,.il .zg .more,.il .zg .keep,.il .zg .set{position:absolute;pointer-events:auto;cursor:pointer}
.il .zg .part svg,.il .zg .pin svg,.il .zg .keep svg{display:block;width:100%;height:100%}
.il .zg .more{display:flex;gap:.3em;white-space:nowrap;padding:0 .25em;background:var(--gold);border:1px solid var(--ink);border-radius:3px;font-weight:800;font-family:Arial,sans-serif;line-height:1.05}
.il .zg .more span{display:flex;align-items:center;gap:.1em}
.il .zg .more i{display:block;width:1em;height:1em}
.il .zg .more i svg{display:block;width:100%;height:100%}
.il .zg .keep{width:156px;height:28px}
.il .zg .keep .kh{position:absolute;top:0;height:28px;background:transparent;border:0;padding:0;cursor:pointer}
.il .zg .keep .kh:hover{background:rgba(255,185,40,.25);border-radius:6px}
.il .zg .set{width:172px;height:56px;display:flex;align-items:center;gap:8px;padding:0 8px 0 6px;background:var(--stock);border:2px solid var(--ink);border-radius:8px;box-shadow:0 3px 0 #12384980;color:var(--ink);text-align:left;font:700 16px Arial,sans-serif}
.il .zg .set.lit{background:var(--gold)}
.il .zg .set.short .pr{color:#b3261e}
.il .zg .set:hover{outline:3px solid #fff}
.il .zg .set .ic{width:36px;height:36px;flex:none}
.il .zg .set .ic svg{width:100%;height:100%;display:block}
.il .zg .set .tx{display:flex;flex-direction:column;line-height:1.15}
.il .zg .set .pr{font-weight:600;color:rgba(18,56,73,.75)}
.il .zg .set .pay{font:600 13px Arial,sans-serif;color:#007b4f}
.il .panel{position:absolute;background:var(--stock);border:2px solid var(--ink);border-radius:8px;box-shadow:0 3px 0 #12384980;pointer-events:auto}
.il .letter{top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:5px 16px 5px 6px;font:600 17px Georgia,serif;white-space:nowrap}
.il .letter .seal{width:42px;height:42px;flex:none}
.il .letter .seal svg{width:100%;height:100%;display:block}
.il .letter b{font-variant-numeric:tabular-nums}
.il .letter .tx{display:flex;flex-direction:column;line-height:1.2}
.il .letter .hold{font:700 13px Arial,sans-serif;color:rgba(18,56,73,.8)}
.il .letter .hold b.lim{color:#b3261e}
.il .drop.gain.paid{padding:1px 8px;background:#007b4f;color:#fff;-webkit-text-stroke:0;border-radius:6px;box-shadow:0 2px 0 #03263355}
.il .bar-bottom button .band{display:block;width:22px;height:9px;flex:none;margin-right:-3px}
.il .bar-bottom button .band svg{display:block;width:100%;height:100%}
.il .tip .adds .w{font:700 12px Arial,sans-serif;margin-left:2px}
.il .letter b.preview{outline:2px dashed var(--ink);outline-offset:1px;border-radius:3px}
.il .letter.met .seal{animation:il-stamp .5s cubic-bezier(.3,1.6,.5,1) both}
.il .letter.short{border-color:#b3261e;box-shadow:0 0 0 3px #b3261e55}
@keyframes il-stamp{0%{transform:scale(3) rotate(-20deg);opacity:0}60%{opacity:1}100%{transform:none;opacity:1}}
.il .threat{position:absolute;top:12px;left:22px;width:150px;height:56px;pointer-events:auto}
.il .threat svg{display:block;width:100%;height:100%}
.il .cash{top:12px;right:22px;padding:5px 12px;display:flex;align-items:center;gap:14px;min-height:42px}
.il .cash .m{font:800 24px Arial,sans-serif;font-variant-numeric:tabular-nums;padding-right:14px;border-right:2px solid rgba(18,56,73,.35)}
.il .cash .mo{font:700 16px Arial,sans-serif;display:flex;flex-direction:column;gap:4px;min-width:62px}
.il .cash .bar{height:6px;border-radius:3px;background:rgba(18,56,73,.15);overflow:hidden}
.il .cash .bar i{display:block;height:100%;background:var(--gold)}
.il .bar-bottom{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;pointer-events:auto;width:max-content;max-width:calc(100% - 32px);align-items:center}
.il .bar-bottom>span{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.il .bar-bottom button{font:700 14px Arial,sans-serif;color:var(--ink);background:var(--stock);border:2px solid var(--ink);border-radius:8px;box-shadow:0 3px 0 #12384980;padding:3px 10px 3px 5px;cursor:pointer;display:flex;align-items:center;gap:7px;height:46px;white-space:nowrap}
.il .bar-bottom button.on{background:var(--gold)}
.il .bar-bottom .build button.lit,.il .bar-bottom .lots button.lit{box-shadow:0 0 0 3px var(--gold),0 3px 0 #12384980}
.il .bar-bottom button.gone{visibility:hidden}
.il .bar-bottom button.kept{overflow:hidden;justify-content:flex-start}
.il .zgs.moving .set,.il .zgs.moving .keep{visibility:hidden}
.il .bar-bottom .build button{position:relative}
.il .bar-bottom .build button.bare{padding-right:8px;gap:4px}
.il .bar-bottom .build button.bare:hover::after{content:attr(data-name);position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);padding:2px 8px;background:var(--stock);border:2px solid var(--ink);border-radius:6px;font:700 14px Arial,sans-serif;white-space:nowrap;pointer-events:none}
.il .bar-bottom button.short .pr{color:#b3261e}
.il .bar-bottom button .pr{font-weight:600;color:rgba(18,56,73,.7)}
.il .bar-bottom button .ic{width:32px;height:32px;flex:none}
.il .bar-bottom button .ic svg{width:100%;height:100%;display:block}
.il .bar-bottom .lots{gap:4px}
.il .bar-bottom .lots button{font-size:13px;padding:2px 6px 2px 3px;gap:4px}
.il .bar-bottom .lots button .ic{width:26px;height:26px}
.il .tag{position:absolute;transform:translate(-50%,-100%);padding:1px 7px;border:2px solid var(--ink);border-radius:5px;background:var(--stock);font:700 13px system-ui,sans-serif;white-space:nowrap;pointer-events:none;box-shadow:1px 2px 0 #03263333}
.il .tip{position:absolute;padding:2px 8px;border:2px solid var(--ink);border-radius:5px;background:var(--stock);font:800 14px Arial,sans-serif;white-space:nowrap;pointer-events:none;transform:translate(14px,-120%);box-shadow:1px 2px 0 #03263355;z-index:4}
.il .ticket{position:absolute;transform:translate(-50%,-50%) rotate(-4deg);padding:3px 10px;border:2px solid #7a1410;border-radius:5px;background:#ed4034;color:#fff;font:900 15px Arial,sans-serif;letter-spacing:.04em;white-space:nowrap;pointer-events:none;z-index:4}
.il .drop{position:absolute;transform:translate(-50%,-50%);font:900 20px Arial,sans-serif;color:#b3261e;-webkit-text-stroke:.6px #fff5d5;pointer-events:none;white-space:nowrap;z-index:4}
.il .drop.gain{color:#007b4f}
.il .held{position:absolute;pointer-events:none;transform:translate(10px,10px);padding:2px 8px;border:2px dashed var(--ink);border-radius:6px;background:rgba(255,245,213,.92);font:700 13px system-ui,sans-serif;white-space:nowrap;z-index:5}
${ADVISOR_CSS}
.il .dp-advisor .say{cursor:pointer}
.il .dp-advisor{left:22px;top:84px;bottom:auto;transform:none;align-items:flex-start;max-width:min(560px,calc(100% - 44px))}
.il .dp-advisor .say::before{bottom:auto;top:14px}
`

/** What the hand holds: a crate, a lot from the animal bar, or a piece of the bar, for the next zone clicked. */
type Held =
  | { readonly kind: 'crate'; readonly crate: number }
  | { readonly kind: 'lot'; readonly animal: PreyKind | HunterKind }
  | { readonly kind: 'piece'; readonly what: Piece }
  /** The Ice Age's ground, to mark on the high zone clicked next (07 rule 14). */
  | { readonly kind: 'ice' }
  | null
/** The pieces the build bar offers (the track comes with Tours, never on its own button). */
type Piece = keyof typeof BUILD_WORD
/** Each letter's seal (art's parties): the council's own wax, the Tourist Board's and the investors' (round three, step 3). */
const SEALS: Readonly<Record<LetterId, { mark: () => string; edge: string }>> = {
  council: { mark: () => councilSeal(), edge: '#2f8f6b' },
  tourism: { mark: () => seal('tourism'), edge: '#1f68ab' },
  investors: { mark: () => seal('investors'), edge: '#8a5a12' },
}
/** The hunter's face (art/island-marks' hunterFace), in his ladder panel and in the speaker's circle when he talks. */
const HUNTER_FACE = hunterFace
/** A pen's stars at the zoo (0 to 3; R150's pens carried over), gold, the rest hollow; a broken pen's all hollow and red (round four, step 3). */
export const starsOf = (stars: number, broken = false): string => {
  const star = (on: boolean): string =>
    `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .6 6.3 3.6 9.5 3.9 7.1 6 7.8 9.2 5 7.6 2.2 9.2 2.9 6 .5 3.9 3.7 3.6Z" fill="${on ? '#ffb928' : 'none'}" stroke="${broken ? '#b3261e' : '#123849'}" stroke-width="1"/></svg>`
  return `<span class="stars${broken ? ' broken' : ''}">${Array.from({ length: ISLAND_LOOK.starsMost }, (_, i) => star(!broken && i < stars)).join('')}</span>`
}
/** The wheel's lesson (art/island-marks' wheelZoom): up closes on the pointed zone, down shows the map; shown once (R163 (5)). */
const WHEEL = wheelZoom

const cue = (sound: SoundName, volume = 1, at: { x: number; z: number } | null = null): SoundCue => ({ sound, at: at && { x: at.x, y: 0, z: at.z }, volume })
const priceOf = (o: Offer): number => (o.ok ? o.priceM : o.refusal.code === 'cash' ? o.refusal.priceM : 0)

/** The keep's four buttons as the sign's hit areas name them. */
type KeepButton = 'minus' | 'plus' | 'suggest' | 'off'
const keepButton = (k: KeepView, b: KeepButton) => (b === 'minus' ? k.minus : b === 'plus' ? k.plus : b === 'suggest' ? k.suggest : k.off)

export function openIsland(stage: Stage, start: IslandStart, headless = false): IslandHooks {
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)
  const el = document.createElement('div')
  el.className = 'il'
  document.body.append(el)
  el.innerHTML = `<div class="edges"></div><div class="focus" hidden></div><svg class="zones"></svg><div class="tags"></div><div class="zgs"></div>` +
    `<div class="threat" role="img" aria-label="${esc(THREAT_NAME)}" title="${esc(THREAT_NAME)}"></div>` +
    `<div class="panel letter" role="status"></div><div class="panel cash"></div><div class="panel quest" hidden></div>` +
    `<div class="bar-bottom"><span class="build" hidden></span><span class="crates"></span><span class="lots"></span></div><div class="tip" hidden></div><div class="wheel" hidden>${WHEEL}</div><div class="fx"></div><div class="night"></div><div class="held" hidden></div>` +
    `<div class="dp-advisor"><div class="face" title="${esc(ASSISTANT)}">${advisor.neutral}</div><div class="say" hidden></div></div>`
  const $ = <T extends Element>(s: string): T => el.querySelector(s) as T
  const svg = $<SVGSVGElement>('svg.zones')
  const edgesEl = $<HTMLDivElement>('.edges')
  const focusEl = $<HTMLDivElement>('.focus')
  const tags = $<HTMLDivElement>('.tags')
  const groupsEl = $<HTMLDivElement>('.zgs')
  const threatEl = $<HTMLDivElement>('.threat')
  const letterEl = $<HTMLDivElement>('.letter')
  const cashEl = $<HTMLDivElement>('.cash')
  const buildEl = $<HTMLSpanElement>('.build')
  const cratesEl = $<HTMLSpanElement>('.crates')
  const lotsEl = $<HTMLSpanElement>('.lots')
  const tip = $<HTMLDivElement>('.tip')
  const fx = $<HTMLDivElement>('.fx')
  const heldEl = $<HTMLDivElement>('.held')
  const say = $<HTMLDivElement>('.dp-advisor .say')
  const wheelEl = $<HTMLDivElement>('.wheel')
  const questEl = $<HTMLDivElement>('.quest')
  const nightEl = $<HTMLDivElement>('.night')
  const faceEl = $<HTMLDivElement>('.dp-advisor .face')
  let overLetter = false
  letterEl.addEventListener('pointerenter', () => {
    overLetter = true
    drawHover()
  })
  letterEl.addEventListener('pointerleave', () => {
    overLetter = false
    drawHover()
  })

  const scene = createIslandScene(stage)
  const player: SoundPlayer | null = headless ? null : createSoundPlayer(rememberedMute())
  const mute = player ? mountMute(player) : null
  const cues: SoundCue[] = []
  // Edited by sound (round fourteen): what the island's state says between frames, and its bed (src/game/sound/islandSound.ts).
  const hearing = createIslandHearing()

  let island = start.island ?? islandStart(start.seed, start.zoo)
  let board = islandView(island)
  let lines: Lines = noLines
  if (!start.ownerLineSaid && !start.island) lines = due(lines, { id: 'landing', text: ISLAND_LINES.landing })
  let inMonth = 0
  /** The month runs from the player's first click that does something, not from the landing (R163 (3)); a saved island runs at once. */
  let started = start.island !== undefined
  /** Wild land clicked once: its price shows where the pointer was; a second click on it buys, a click elsewhere lets go (R163 (1)). */
  let pending: { zone: number; at: { x: number; y: number } } | null = null
  /** The wheel shown once, until the player first uses it (R163 (5)). */
  let wheelShown = !start.island
  /**
   * The morning after (step 4): what the night cost, each loss on the zone it happened to, shown until the first month's
   * end; the strip drawn shut while the rules shut it.
   */
  let morning = start.island && start.morning ? start.morning : null
  let morningLeft = morning && morning.lost.length > 0 ? 1 : 0
  let held: Held = null
  /** The crate last taken from the bar and where its button stood (its middle, px): the next crate comes to stand there. */
  let crateTaken: { crate: number; x: number } | null = null
  let hover: number | null = null
  let hoverStrip = false
  /** The switch's setting under the pointer on the selected zone: its preview shows (frame 4). */
  let hoverSet: Setting | null = null
  /** The keep's button under the pointer on the selected zone: the sign shows the rules' forecast at that keep (step 1 (d)). */
  let hoverKeep: KeepButton | null = null
  /** The zone a click was refused on, edged red while its ticket shows. */
  let refused: { zone: number; left: number } | null = null
  /** A zone whose pack crashed, flashing a moment (07 section 15). */
  let flash: { zone: number; left: number } | null = null
  /** A letter met: the seal stamped and its line held this long before the next letter shows (the brief: "a moment"). */
  let moment: { text: string; id: LetterId; left: number; how: 'met' | 'bridged' | 'missed' } | null = null
  /** The newest pen and how long its name stays up while zoomed out. */
  let newPen: { key: string; left: number } | null = null
  const effects: { el: HTMLElement; left: number; total: number; rise: boolean; x: number; y: number }[] = []

  // The view: the whole island, or one zone; it glides between them. A zone of ours selected is zoomed to, its switch open.
  const aspect = () => innerWidth / innerHeight
  // A new island's first picture is the whole of it, easing in to the landing, near enough for the hotel, the plane and
  // the pens' names (07 section 2, R163 (5)); a saved one opens at the landing.
  let zoomed: number | null = start.island ? board.landing.zone : null
  /** Seconds left before the first picture eases in to the landing; null once it has, or once the player did anything. */
  let easeIn: number | null = start.island ? null : ISLAND_LOOK.openFarSeconds
  let selected: number | null = null
  /** The map moved by a drag (R163 (2)), in ground metres from where the view would stand; a zoom lets it go. */
  let pan = { x: 0, z: 0 }
  const targetView = (): IslandView => {
    const v = zoomed === null ? scene.outView(aspect()) : scene.inView(board.zones[zoomed]!.x, board.zones[zoomed]!.y, aspect())
    return { centre: { x: v.centre.x + pan.x, z: v.centre.z + pan.z }, half: v.half }
  }
  let view = targetView()
  scene.look(view)
  /** The view as it stands now, glide and window size included; the camera stands there before anything reads it. */
  const lookNow = (): void => {
    view = viewNow()
    scene.look(view)
  }
  let glide: { from: IslandView; t: number } | null = null
  const viewNow = (): IslandView => {
    const to = targetView()
    if (!glide) return to
    const k = Math.min(1, glide.t / ISLAND_LOOK.glideSeconds)
    const e = k * k * (3 - 2 * k)
    return {
      centre: { x: glide.from.centre.x + (to.centre.x - glide.from.centre.x) * e, z: glide.from.centre.z + (to.centre.z - glide.from.centre.z) * e },
      half: Math.exp(Math.log(glide.from.half) + (Math.log(to.half) - Math.log(glide.from.half)) * e),
    }
  }
  /** The last picture of the island took this long to draw (ms): on a machine where a frame is slower than a glide's step, the view moves at once. */
  let pictureMs = 0
  let alwaysGlide = false
  const zoomTo = (zone: number | null): void => {
    if (zone === zoomed && pan.x === 0 && pan.z === 0) return
    glide = pictureMs > ISLAND_LOOK.glideMostFrameMs && !alwaysGlide ? null : { from: view, t: 0 }
    // A cost stands where it was paid on the page: once the view goes back out to the map it would name the wrong
    // ground (round three's 07c: three costs paid close floating over wild land far off).
    if (zone === null) for (const f of effects.splice(0)) f.el.remove()
    zoomed = zone
    pan = { x: 0, z: 0 }
  }
  /** A zone of ours selected: its switch opens and the view centres on it (art: "Centre and zoom the selected zone as the switch opens"). */
  const select = (zone: number | null): void => {
    selected = zone
    hoverSet = null
    if (zone !== null) zoomTo(zone)
  }
  /** The board changes only through a click or a month's end; what is drawn from it is drawn again when this moves. */
  let version = 0
  /** A press was answered on the page: the next frame paints that answer before the canvas, which can take a second on w2. */
  let answerFirst = false

  // ---------------------------------------------------------------- the lines

  const say1 = (id: keyof typeof ISLAND_LINES): void => void (lines = due(lines, { id, text: ISLAND_LINES[id] } satisfies Line))
  /** The lines the board makes due (07 section 15: each when the player first does what makes it matter). */
  const linesOf = (v: RulesView): void => {
    const ours = v.zones.filter((z) => z.open)
    if (ours.some((z) => z.open!.chip)) say1('rating')
    if (ours.some((z) => (z.open!.sign?.pack?.red ?? 0) > 0)) say1('keep')
    if (ours.some((z) => z.open!.setting === 'roam')) say1('stable')
    if (ours.some((z) => z.open!.setting === 'hunt')) say1('hunt')
    if (ours.some((z) => z.open!.lastMonth?.crashed)) say1('crash')
    if (ours.some((z) => z.open!.plantLit)) say1('field')
    if (ours.some((z) => z.open!.chip && z.open!.chip.rating < 3 && (z.built?.stations ?? 0) > 0)) say1('shelters')
    if (ours.some((z) => z.open!.chip?.band === 'over')) say1('over7')
    if (v.landing.bedsFull) say1('bedsFull')
    if (v.landing.seatsFull) say1('runway')
    // Step 10's arrivals, each when the rules first offer it (07 sections 2, 8 and 15).
    if (v.hunter) {
      lines = due(lines, { id: 'hunter:own', text: HUNTER_LINE, who: 'hunter' })
      say1('hunter')
    }
    if (v.rexAsked) say1('rex')
    if (ours.some((z) => z.open!.build.some((p) => p.what === 'restaurant' && p.lit))) say1('restaurant')
    if (v.ice) say1('ice')
  }

  /** An island opened from a save has said what its board makes due, and the lines of the clicks that made it. */
  const heardSoFar = (): void => {
    linesOf(board)
    if (board.zones.some((z) => z.land === 'ours' && z.zone !== board.landing.zone)) say1('zone')
    if (board.crates.length === 0) say1('crates')
    if (board.zones.some((z) => z.open?.sign?.prey)) say1('prey')
    lines = heard(lines)
  }
  if (start.island) heardSoFar()

  // ---------------------------------------------------------------- what the click does

  const play = (sound: SoundName, volume = 1, at: { x: number; z: number } | null = null): void => void cues.push(cue(sound, volume, at))
  const middle = (zone: number) => {
    const z = board.zones[zone]!
    const b = zoneBounds(z.x, z.y)
    return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
  }
  const at = (zone: number) => {
    const m = middle(zone)
    return scene.toScreen(m.x, m.z)
  }
  const effect = (cls: string, text: string, p: { x: number; y: number }, seconds: number, rise: boolean): void => {
    const e = document.createElement('div')
    e.className = cls
    e.textContent = text
    // Costs landing on one spot stand in a column, not on each other (round two, frames 00a and 07: three crates' −$1M).
    const near = effects.filter((f) => Math.abs(f.x - p.x) < 60 && Math.abs(f.y - p.y) < 60)
    const y = Math.max(p.y, ...near.map((f) => f.y + ISLAND_LOOK.costLine))
    e.style.left = `${p.x}px`
    e.style.top = `${y}px`
    fx.append(e)
    effects.push({ el: e, left: seconds, total: seconds, rise, x: p.x, y })
  }
  const refuse = (text: string | null, zone: number | null): void => {
    play('ui.refuse')
    if (zone === null) return
    // Under the zone's middle, clear of the hover's price at the pointer.
    if (text) {
      const p = at(zone)
      effect('ticket', text, { x: p.x, y: p.y + ISLAND_LOOK.ticketDrop }, ISLAND_LOOK.ticketSeconds, false)
    }
    refused = { zone, left: ISLAND_LOOK.ticketSeconds }
  }
  /** The day is cut and its night not yet played (the rules' cut with no morning): nothing more is done on the island. */
  const dayOver = (): boolean => board.cut !== null && board.morning === null
  /**
   * The rules' cut: the island is handed over once (step 4) and nothing that no longer works stays: no zone opens or is
   * held, no tip, no bar. Where the night takes the screen (`onCut`), that is all: the view and the open switch stay as
   * the player left them and no line is set, so the day says nothing of what follows (R185: "suddenly they're forced
   * into first-person").
   * On the test page, where nothing follows, the view goes out to the island and one line says the day is over (two
   * cold players took the stop for a freeze, the coordinator's 20:18Z).
   * Edited by the builder lane, 2026-12-19 (R185, the coordinator's 23:03Z): where `onCut` takes the screen no line is set,
   * so nothing by day names the night that follows (the island lane made the same change; both kept).
   */
  let cutHanded = false
  /** Who takes the screen at the cut (IslandStart.onCut; a check may stand in for the shell through `load`). */
  let handOver = start.onCut
  const dayEnded = (): void => {
    held = null
    pending = null
    if (handOver) return void (lines = atTheCut(lines, null))
    select(null)
    zoomTo(null)
    lines = atTheCut(lines, { id: 'dayOver', text: ISLAND_LINES.dayOver })
  }
  const save = (): void => {
    start.onSave?.(island)
    if (dayOver() && !cutHanded) {
      cutHanded = true
      dayEnded()
      handOver?.(island)
    }
  }
  const answer = (): void => {
    draw()
    answerFirst = true
  }

  /** One click through the rules; the screen answers it at once from what came back (a ticket, a coin, the price rising). */
  const click = (c: Exclude<IslandClick, { do: 'endMonth' }>): boolean => {
    // A part of the Ice Age's ground is refused on its marked zone, as every refusal is on the zone it was for.
    const zone = 'zone' in c ? c.zone : c.do === 'runway' ? board.landing.zone : c.do === 'stake' ? board.ice?.zone ?? null : null
    const out = islandClick(island, c)
    if (!out.ok) {
      refuse(REFUSAL(out.refusal, c), zone)
      return false
    }
    island = out.island
    board = islandView(island)
    version++
    started = true
    if (out.priceM > 0 && zone !== null) {
      // Over the zone's middle; on the selected zone, above its switch so the price never covers a setting's name.
      const p = at(zone)
      effect('drop', islandMoney(-out.priceM), { x: p.x, y: p.y - (zone === selected || c.do === 'take' ? ISLAND_LOOK.dropOverSwitch : 0) }, ISLAND_LOOK.dropSeconds, true)
    }
    // Sound's names (asks/island.md, 11:42Z): the deed for land, the crate with its animal, the resort's own, coins for the rest.
    if (c.do === 'take') play('park.plot')
    else if (c.do === 'pen') {
      const z = board.zones[c.zone]!
      const p = z.pens[z.pens.length - 1]
      if (p) {
        const w = penPlace(z, c.zone === board.landing.zone, z.pens.length - 1)
        play('island.crate', 1, w)
        newPen = { key: `${c.zone}:${z.pens.length - 1}`, left: ISLAND_LOOK.newPenNameSeconds }
      }
      // The crates' line is done with once the last crate is open.
      if (board.crates.length === 0) lines = withdrawn(lines, 'crates')
    } else if (c.do === 'build' && c.what === 'resort') play('build.resort')
    else if (out.priceM > 0) play('island.coin')
    else play('ui.click')
    if (c.do === 'take') {
      say1('zone')
      select(c.zone)
    }
    linesOf(board)
    save()
    return true
  }

  /** A press on a zone, on its ground or anything of its group: the held thing goes there, or the zone is taken or selected. */
  const onZone = (zone: number): void => {
    if (dayOver()) return
    const z = board.zones[zone]!
    const h = held
    if (h?.kind === 'crate') {
      if (click({ do: 'pen', zone, crate: h.crate }) || !board.crates.some((c) => c.crate === h.crate)) held = null
    } else if (h?.kind === 'lot') {
      const lot = board.animals.find((a) => a.kind === h.animal)!
      // Over land not ours the bar has no drop: the same click, for the rules to refuse with their reason. The T. rex is
      // penned, as 07 has it ("A T. rex from the bar, penned"); every other lot goes loose into the zone's herd or pack.
      const d = lot.drop.find((x) => x.zone === zone)
      const loose = (h.animal === 'tyrannosaurus' ? d?.pen.click : d?.loose.click) ?? lotClick(h.animal, lot.heads, zone)
      if (click(loose as Exclude<IslandClick, { do: 'endMonth' }>)) held = null
    } else if (h?.kind === 'piece') {
      if (click(pieceClick(h.what, zone))) held = null
    } else if (h?.kind === 'ice') {
      if (click({ do: 'ice', zone })) held = null
    } else if (z.land === 'ours') select(zone)
    else if (z.take.ok && pending?.zone !== zone) {
      // R163 (1): the first click on land that can be bought holds its price where the pointer is; the second buys.
      pending = { zone, at: { ...pointerAt } }
      started = true
      play('ui.click')
    } else {
      pending = null
      click({ do: 'take', zone })
    }
    if (pending && pending.zone !== zone) pending = null
    answer()
  }
  const lotClick = (kind: PreyKind | HunterKind, n: number, zone: number): Exclude<IslandClick, { do: 'endMonth' }> =>
    isHunterKind(kind) ? { do: 'pack', zone, kind, n } : { do: 'herd', zone, kind, n }
  const pieceClick = (what: Piece, zone: number): Exclude<IslandClick, { do: 'endMonth' }> =>
    what === 'field' ? { do: 'plant', zone } : what === 'runway' ? { do: 'runway' } : { do: 'build', zone, what }

  // ---------------------------------------------------------------- the pointer

  let polys: SVGPolygonElement[] = []
  let stripPoly: SVGPolygonElement | null = null
  const ns = 'http://www.w3.org/2000/svg'
  polys = board.zones.map((z) => {
    const p = document.createElementNS(ns, 'polygon')
    p.dataset.zone = String(z.zone)
    svg.append(p)
    return p
  })
  stripPoly = document.createElementNS(ns, 'polygon')
  stripPoly.classList.add('strip')
  svg.append(stripPoly)

  const pointerAt = { x: 0, y: 0 }
  /** The zone a target belongs to: a ground polygon, or anything inside a zone's group (its sign, pin, switch or keep). */
  const zoneOf = (t: Element): number | null => {
    if (t instanceof SVGPolygonElement && t.dataset.zone !== undefined) return Number(t.dataset.zone)
    const g = t.closest<HTMLElement>('.zg')
    return g ? Number(g.dataset.zone) : null
  }
  // A drag moves the map and never buys (R163 (2)): a press that travels past ISLAND_LOOK.dragPixels before it lifts is a
  // drag, and its lift is no click on anything.
  let press: { x: number; y: number; last: { x: number; y: number }; dragging: boolean } | null = null
  let dragged = false
  /**
   * A press counts only on what lay under the pointer when it last moved (round four; strangers X and the move's both
   * bought the land behind a build bar that vanished or moved as a month turned). `moved` names that thing; a press on
   * anything else is no press, and its lift is no click. A press begun on the bottom bar, which acts at the press, lifts
   * on nothing behind it either, should the bar go from under it.
   */
  let moved: string | null = null
  let stale = false
  let downOnBar = false
  const sigOf = (t: Element): string => {
    const b = t.closest('button')
    if (b) return `b:${[...b.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `${a.name}=${a.value}`).join(',')}`
    if (t === stripPoly) return 'strip'
    const zone = zoneOf(t)
    if (zone !== null) return `z:${zone}`
    const ui = t.closest('.letter, .panel, .dp-advisor, .quest, .cash, .threat')
    return ui ? `ui:${ui.className}` : 'sea'
  }
  const onMove = (e: PointerEvent): void => void (moved = sigOf(e.target as Element))
  const onDown = (e: PointerEvent): void => {
    easeIn = null
    stale = e.button === 0 && moved !== null && sigOf(e.target as Element) !== moved
    if (stale) {
      e.stopPropagation()
      e.preventDefault()
      return
    }
    downOnBar = (e.target as Element).closest('.bar-bottom') !== null
    if (e.button !== 0 || (e.target as Element).closest('.bar-bottom, .panel, .dp-advisor, button')) return
    press = { x: e.clientX, y: e.clientY, last: { x: e.clientX, y: e.clientY }, dragging: false }
    dragged = false
  }
  const onDrag = (e: PointerEvent): void => {
    if (!press || (e.buttons & 1) === 0) return
    if (!press.dragging && Math.hypot(e.clientX - press.x, e.clientY - press.y) < ISLAND_LOOK.dragPixels) return
    press.dragging = true
    lookNow()
    const a = scene.groundAt(press.last.x, press.last.y)
    const b = scene.groundAt(e.clientX, e.clientY)
    press.last = { x: e.clientX, y: e.clientY }
    if (!a || !b) return
    glide = null
    pan = { x: pan.x + a.x - b.x, z: pan.z + a.z - b.z }
    pending = null
  }
  const onUp = (e: PointerEvent): void => {
    if (stale || downOnBar) {
      if (!(e.target as Element).closest('.bar-bottom')) e.stopPropagation()
      stale = false
      downOnBar = false
      press = null
      return
    }
    dragged = press?.dragging ?? false
    press = null
  }
  addEventListener('pointermove', onMove, { capture: true })
  addEventListener('pointerdown', onDown, { capture: true })
  addEventListener('pointermove', onDrag, { capture: true })
  addEventListener('pointerup', onUp, { capture: true })
  /** What lies under the pointer: on a move, and again when the map moves under a pointer that stays (a stale tip named the
   *  zone that was there before the view zoomed out, round two's frame 08). */
  let pointerIn = false
  const hoverOn = (t: Element, moved = true): void => {
    // A button the view slid under a pointer that stayed shows no tip, its own or its zone's, until the pointer moves:
    // a tip never stands over a price (the coordinator, 16:23Z: "1 wanted, 40 beds" over Tours's pay after a buy).
    const slidUnder = !moved && t.closest('button, [data-set], [data-keep]') !== null
    hoverStrip = !slidUnder && t === stripPoly
    hover = slidUnder ? null : hoverStrip ? board.landing.zone : zoneOf(t)
    const set = t.closest<HTMLElement>('[data-set]')
    hoverSet = set && hover === selected ? (set.dataset.set as Setting) : null
    const keep = t.closest<HTMLElement>('[data-keep]')
    hoverKeep = keep && hover === selected ? (keep.dataset.keep as KeepButton) : null
    // Land held by a first click is let go once the pointer leaves it (round five, step 2: stranger local-10 bought a zone
    // in one click, an old "Click again to buy" still armed from long before).
    if (pending && hover !== pending.zone) pending = null
  }
  el.addEventListener('pointermove', (e) => {
    pointerAt.x = e.clientX
    pointerAt.y = e.clientY
    pointerIn = true
    hoverOn(e.target as Element)
    drawHover()
  })
  el.addEventListener('pointerleave', () => {
    pointerIn = false
    pending = null
    hover = null
    hoverSet = null
    hoverKeep = null
    drawHover()
  })
  svg.addEventListener('pointerup', (e) => {
    if (e.button !== 0 || dragged) return
    const t = e.target as Element
    if (t === stripPoly) return onZone(board.landing.zone)
    const zone = zoneOf(t)
    if (zone !== null) onZone(zone)
  })
  // A press on a zone's sign, pin, switch or keep belongs to that zone and never reaches the ground behind it (frame 7).
  groupsEl.addEventListener('pointerup', (e) => {
    if (e.button !== 0) return
    e.stopPropagation()
    if (dragged) return
    const t = e.target as Element
    const zone = zoneOf(t)
    if (zone === null) return
    const set = t.closest<HTMLElement>('[data-set]')
    const keep = t.closest<HTMLElement>('[data-keep]')
    if (held || zone !== selected || (!set && !keep)) return onZone(zone)
    const o = board.zones[zone]!.open!
    if (set) {
      const s = o.switch.find((x) => x.setting === set.dataset.set)!
      if (!s.lit) click({ do: 'set', zone, to: s.setting })
    } else if (keep && o.sign?.keep) {
      const b = keepButton(o.sign.keep, keep.dataset.keep as KeepButton)
      if (b) click(b.click as Exclude<IslandClick, { do: 'endMonth' }>)
    }
    answer()
  })
  // A click on the sea puts the hand down and closes the switch (07 section 21, frame 7: "A click on the sea, or Escape, closes").
  stage.renderer.domElement.addEventListener('pointerup', () => {
    if (dragged) return
    held = null
    pending = null
    select(null)
    zoomTo(null)
    answer()
  })
  const onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    easeIn = null
    wheelShown = false
    if (e.deltaY > 0) {
      selected = null
      return zoomTo(null)
    }
    const g = scene.groundAt(e.clientX, e.clientY)
    const z = g && board.zones.find((q) => {
      const b = zoneBounds(q.x, q.y)
      return g.x >= b.min.x && g.x < b.max.x && g.z >= b.min.z && g.z < b.max.z
    })
    if (z) zoomTo(z.zone)
    answer()
  }
  addEventListener('wheel', onWheel, { passive: false })
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return
    easeIn = null
    if (held) held = null
    else {
      // Land held by a first click is let go as the view goes out (stranger at the move, 075: "Forest $4M / Click again
      // to buy" stood over the sea after Escape).
      pending = null
      select(null)
      zoomTo(null)
    }
    answer()
  }
  addEventListener('keydown', onKey)

  /**
   * Nothing in the bottom bar moves while the pointer is over it (round five, step 2: the third cold player bought a
   * second T. rex for $31M when the row moved under a click meant for Diplodocus; stranger local-10's Station for Field
   * and land for Fence at the month's roll). While it is, a row is changed only in place: a button that goes leaves its
   * place empty, one whose words change keeps its width, and a button or row that arrives waits for the pointer to leave.
   */
  const barEl = $<HTMLDivElement>('.bar-bottom')
  let overBar = false
  let barWaits = false
  const classes = (b: Element): string => [...b.classList].filter((c) => c !== 'kept').sort().join(' ')
  const keyOf = (b: Element): string => [...b.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `${a.name}=${a.value}`).join(',')
  /**
   * A row of the bar given its buttons and whether it shows: laid out anew (true), or, under the pointer, changed in place
   * and laid out anew once the pointer leaves.
   */
  const place = (row: HTMLElement, html: string, hide: boolean): boolean => {
    if (!overBar) {
      if (row.innerHTML !== html) row.innerHTML = html
      row.hidden = hide
      return true
    }
    if (row.hidden) {
      if (!hide) barWaits = true
      return false
    }
    const t = document.createElement('span')
    t.innerHTML = hide ? '' : html
    const fresh = new Map([...t.children].map((b) => [keyOf(b), b]))
    for (const b of [...row.children] as HTMLElement[]) {
      const key = keyOf(b)
      const n = fresh.get(key)
      fresh.delete(key)
      if (!n) {
        b.classList.add('gone')
        barWaits = true
      } else if (b.classList.contains('gone')) barWaits = true
      else if (b.innerHTML !== n.innerHTML || classes(b) !== classes(n)) {
        barWaits = true
        const w = b.getBoundingClientRect().width
        const kept = b.classList.contains('kept')
        b.innerHTML = n.innerHTML
        b.className = n.className
        for (const a of n.getAttributeNames()) b.setAttribute(a, n.getAttribute(a)!)
        if (kept || Math.abs(b.getBoundingClientRect().width - w) > 0.5) {
          b.classList.add('kept')
          b.style.width = `${w}px`
        }
      }
    }
    if (fresh.size > 0) barWaits = true
    return false
  }
  barEl.addEventListener('pointerenter', () => void (overBar = true))
  barEl.addEventListener('pointerleave', () => {
    overBar = false
    if (!barWaits) return
    barWaits = false
    buildKey = lotKey = crateKey = ''
    draw()
  })

  // The bottom bar: the crates, the animal bar, the selected zone's build bar. A press takes the thing in hand; a piece
  // for the selected zone is built there at once.
  barEl.addEventListener('pointerdown', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button')
    if (!b) return
    if (b.dataset.crate !== undefined) {
      const crate = Number(b.dataset.crate)
      const r = b.getBoundingClientRect()
      crateTaken = { crate, x: r.left + r.width / 2 }
      held = held?.kind === 'crate' && held.crate === crate ? null : { kind: 'crate', crate }
      if (held) {
        play('ui.pick')
        say1('crates')
        // Opening a crate is seen: from the whole island or wild land the view goes to the landing, where the crates are
        // dropped (the brief, step 3); close on land of ours it stays, so a crate can go there (stranger local-10: picking
        // Hazel snapped the view home and she was dropped blind at the screen's edge).
        if (zoomed === null || board.zones[zoomed]!.land !== 'ours') {
          selected = null
          zoomTo(board.landing.zone)
        }
      }
    } else if (b.dataset.lot !== undefined) {
      const animal = b.dataset.lot as PreyKind | HunterKind
      held = held?.kind === 'lot' && held.animal === animal ? null : { kind: 'lot', animal }
      if (held) {
        play('ui.pick')
        say1('prey')
      }
    } else if (b.dataset.ice !== undefined) {
      if (b.dataset.ice === 'stake') click({ do: 'stake' })
      else {
        held = held?.kind === 'ice' ? null : { kind: 'ice' }
        if (held) {
          play('ui.pick')
          selected = null
          zoomTo(null)
        }
      }
    } else if (b.dataset.tick !== undefined && selected !== null) {
      click({ do: 'single', zone: selected, species: b.dataset.tick as SpeciesId })
    } else if (b.dataset.piece !== undefined) {
      const what = b.dataset.piece as Piece
      if (selected !== null) {
        held = null
        click(pieceClick(what, selected))
      } else {
        held = held?.kind === 'piece' && held.what === what ? null : { kind: 'piece', what }
        if (held) play('ui.pick')
      }
    }
    answer()
  })
  say.addEventListener('click', () => {
    if (dayOver()) return
    lines = away(lines)
    drawLine()
  })

  // ---------------------------------------------------------------- the month

  const monthEnds = (): void => {
    const before = board
    const out = islandClick(island, { do: 'endMonth' })
    if (!out.ok || !out.month) return
    island = out.island
    board = islandView(island)
    version++
    const report = out.month
    morningLeft = 0
    // A new month, new prices: land held by a first click is let go (round five, step 2).
    pending = null
    play('park.month', 0.6)
    lines = monthEnd(lines)
    const L = report.letter
    const open = before.letter
    // The month just ended by the number the corner showed through it, the one the letter's "by month N" counts in.
    const ended = report.month
    if (L && open) {
      if (L.how === 'first' || L.how === 'bridge') {
        // Met: the seal stamped with the zoo's line for it, a moment, then the next letter (the brief, step 3).
        moment = { text: LETTER_SHORT.met(ended, report.filled, open.ask), id: open.id, left: ISLAND_LOOK.metSeconds, how: 'met' }
        play(L.how === 'first' ? 'verdict.met' : 'verdict.metLate')
      } else if (L.how === 'bridged') {
        // A bridge and a miss are moments on the letter too, as a meet is, not a line beside it (round four, the move's
        // stranger: "a silent banner swap"); the bridge's money rises into the cash, so it reads as paid in, not owed.
        moment = { text: LETTER_SHORT.bridge(ended, report.filled, open.ask), id: open.id, left: ISLAND_LOOK.metSeconds, how: 'bridged' }
        const r = cashEl.getBoundingClientRect()
        effect('drop gain paid', `+${islandMoney(ISLAND_BRIDGE.loanM)}`, { x: r.left + r.width / 2, y: r.bottom + 16 }, ISLAND_LOOK.dropSeconds * 1.5, true)
      } else if (L.how === 'missed') moment = { text: LETTER_SHORT.missed(ended, report.filled, open.ask), id: open.id, left: ISLAND_LOOK.metSeconds, how: 'missed' }
    }
    if (report.grantM > 0) {
      const r = cashEl.getBoundingClientRect()
      effect('drop gain paid', `+${islandMoney(report.grantM)}`, { x: r.left + r.width / 2, y: r.bottom + 16 }, ISLAND_LOOK.dropSeconds * 1.5, true)
    }
    // Money earned where it was earned (step 3): a hunt zone's kills over it, the restaurants' takings over theirs, the
    // hunter's pay for a step under his ladder.
    const gain = (m: number, p: { x: number; y: number }): void => effect('drop gain', `+${islandMoney(m)}`, p, ISLAND_LOOK.dropSeconds * 1.5, true)
    for (const z of board.zones) {
      const kills = z.open?.lastMonth?.killsM ?? 0
      if (kills > 0) {
        const p = at(z.zone)
        gain(kills, { x: p.x + 40, y: p.y - 60 })
      }
    }
    const kitchens = board.zones.filter((z) => z.built?.restaurant)
    if (report.kitchenM > 0 && kitchens.length) {
      // Over the restaurant itself, which stands clear of the switch (round four: the zone's middle put it under "Locked").
      // Selected, the switch stands over it, so the takings rise above the switch as a cost does.
      const k = board.zones[kitchens[0]!.zone]!
      const w = inZone(k.x, k.y, ISLAND_LOOK.open.restaurant[0], ISLAND_LOOK.open.restaurant[1])
      const p = k.zone === selected ? at(k.zone) : scene.toScreen(w.x, w.z)
      gain(report.kitchenM, { x: p.x, y: p.y - (k.zone === selected ? ISLAND_LOOK.dropOverSwitch : 30) })
    }
    if (report.questPaidM > 0) {
      const r = questEl.getBoundingClientRect()
      gain(report.questPaidM, { x: r.left + r.width / 2, y: r.bottom + 16 })
    }
    // Money in is heard as the month's island.takings and a bridge as its verdict.bridge (islandSound.ts); the zoo's till
    // on top was heard as a second, unexplained coin (sound's 20:42Z and 22:17Z).
    // The zone that moved the top bar's guests shows its change over its sign a moment (frame 7: "−12").
    for (const z of board.zones) {
      // Guests are people: the rules' change can carry a fraction (round three: "+7.680000000000015" over a sign).
      const g = Math.round(z.open?.guestsChange ?? 0)
      if (g !== 0 && board.guests !== before.guests) {
        const p = at(z.zone)
        effect(g < 0 ? 'drop' : 'drop gain', g < 0 ? `−${-g}` : `+${g}`, { x: p.x - 40, y: p.y - 60 }, ISLAND_LOOK.dropSeconds, true)
      }
      if (z.open?.lastMonth?.crashed) flash = { zone: z.zone, left: ISLAND_LOOK.flashSeconds }
    }
    linesOf(board)
    save()
  }

  const seconds = (s: number): void => {
    // Before the player's first click that does something, the month stands still (R163 (3)); the lines still come.
    if (!started) return passed(s)
    inMonth = runClock(inMonth, s, ISLAND_LOOK.monthSeconds, passed, () => {
      if (dayOver()) return false
      monthEnds()
      return true
    })
  }
  const passed = (s: number): void => {
    lines = linesAfter(lines, s)
    if (newPen && (newPen.left -= s) <= 0) newPen = null
    for (let i = effects.length - 1; i >= 0; i--) {
      const f = effects[i]!
      f.left -= s
      if (f.left <= 0) {
        f.el.remove()
        effects.splice(i, 1)
      }
    }
    if (glide && (glide.t += s) >= ISLAND_LOOK.glideSeconds) glide = null
    if (easeIn !== null && (easeIn -= s) <= 0) {
      easeIn = null
      zoomTo(board.landing.zone)
    }
    if (refused && (refused.left -= s) <= 0) refused = null
    if (flash && (flash.left -= s) <= 0) flash = null
    if (moment && (moment.left -= s) <= 0) moment = null
  }

  // ---------------------------------------------------------------- drawing

  let letterKey = ''
  /** The switch's hovered setting on the selected zone, as the rules preview it (frame 4), or null. */
  const preview = () => {
    if (selected === null || hoverSet === null) return null
    const s = board.zones[selected]!.open?.switch.find((x) => x.setting === hoverSet)
    return s && !s.lit ? s : null
  }
  /**
   * The keep's hovered button on the selected zone: its click made on a copy through the rules, and the zone's sign read
   * from the view that comes back, so the forecast at that keep shows before the click (round three, step 1 (d)).
   */
  let signSeen: { key: string; sign: SignView | null } = { key: '', sign: null }
  /** The selected zone's sign after `c`, made on a copy through the rules (cached for this board). */
  const signAfter = (c: IslandClick, key: string): SignView | null => {
    if (signSeen.key !== `${version}:${key}`) {
      const out = islandClick(island, c)
      signSeen = { key: `${version}:${key}`, sign: out.ok && selected !== null ? islandView(out.island).zones[selected]!.open?.sign ?? null : null }
    }
    return signSeen.sign
  }
  const keepPreview = (): SignView | null => {
    const k = selected === null || hoverKeep === null ? null : board.zones[selected]!.open?.sign?.keep
    const b = k && hoverKeep ? keepButton(k, hoverKeep) : null
    return b ? signAfter(b.click, `keep:${selected}:${hoverKeep}`) : null
  }
  /**
   * The hovered setting's sign, where it differs from the zone's now: Hunt sets the keep at the suggestion, so its hover
   * shows the pack cut to it next month before the click (step 1 (d)); null where the setting changes no count.
   */
  const settingSign = (): SignView | null => {
    const p = preview()
    if (!p || selected === null) return null
    const after = signAfter({ do: 'set', zone: selected, to: p.setting }, `set:${selected}:${p.setting}`)
    const now = board.zones[selected]!.open?.sign ?? null
    const same = (a: SignView['prey'] | SignView['pack'] | undefined, b: SignView['prey'] | SignView['pack'] | undefined) => (a?.next ?? null) === (b?.next ?? null)
    return after && (!same(after.prey, now?.prey) || !same(after.pack, now?.pack) || (after.keep?.n ?? null) !== (now?.keep?.n ?? null)) ? after : null
  }
  const drawLetter = (): void => {
    const p = preview()
    // The rules' top bar (core sixteen's TopBar): a letter is always open while the day runs, with what it asks next;
    // after the investors' letter comes the night, which the island's screen never names (its bars are gone by then).
    const bar = board.bar
    const L = bar.kind === 'letter' ? bar.letter : null
    const next = bar.kind === 'letter' ? bar.next : null
    const key = moment ? `met:${moment.text}` : L ? `${L.id}:${L.count}:${L.by}:${p?.guests ?? ''}:${next}:${board.landing.bedsFull}:${board.landing.seatsFull}:${board.wanted}:${board.beds}:${board.landing.runway}` : JSON.stringify(bar)
    if (key === letterKey) return
    letterKey = key
    letterEl.classList.toggle('met', moment?.how === 'met')
    letterEl.classList.toggle('short', moment !== null && moment.how !== 'met')
    const id = moment?.id ?? L?.id
    if (!id) {
      // After the morning with no letter open, the rules' bar names the goal left: the mammoths' date, then the town.
      letterEl.hidden = bar.kind !== 'mammoths' && bar.kind !== 'town'
      letterEl.style.borderLeftColor = ''
      if (bar.kind === 'mammoths') letterEl.innerHTML = `<span class="seal">${mammothIcon}</span><span>${esc(MORNING_BAR.mammoths(bar.landsAt, bar.parts, bar.of))}</span>`
      else if (bar.kind === 'town') letterEl.innerHTML = `<span class="seal">${SEALS.council.mark()}</span><span>${esc(MORNING_BAR.town(bar.priceM))}</span>`
      return
    }
    letterEl.hidden = false
    const mark = SEALS[id].mark()
    letterEl.style.borderLeftColor = SEALS[id].edge
    if (moment) {
      letterEl.innerHTML = `<span class="seal">${mark}</span><span>${esc(moment.text)}</span>`
      return
    }
    // The count is its own figure, so the switch's hover can show next month's guests there, dashed.
    const line = letterLine(L!.id, p ? p.guests : L!.count, L!.ask, L!.by)
    const n = String(p ? p.guests : L!.count)
    const i = line.indexOf(`: ${n} of`) + 2
    // What the letter asks next, beside it (07 section 8): the mammoths' ground once their letter came, else the T. rex
    // the investors' guests ask for: its mark, no words (the assistant's line says it once).
    const ask = next === 'ice' ? mammothIcon : next === 'rex' ? rexWish : ''
    // Every bed full, or every seat the strip lands: the resort's or the runway's mark, ringed red, stands on the count, so
    // what holds the guests back reads without a hover (round four, step 2: beds as the limit showed only on a hover).
    const limit = p ? null : board.landing.seatsFull ? 'runway' : board.landing.bedsFull ? 'resort' : null
    const full = limit ? `<span class="full" data-full="${limit}">${buildIcon(limit)}</span>` : ''
    // Under it, what holds the guests now, read without a hover (round five, step 2b: stranger local-10's guests sat at 73
    // for seven months, money piling up, "and nothing on screen told me why"): the guests who want to come against the
    // beds, and the seats the strip lands where they are fewer; the one that holds them in red.
    const seats = board.landing.runway ? BEDS.runwaySeats : BEDS.airstripSeats
    const lim = Math.min(board.wanted, board.beds, seats)
    const part = (k: number, word: string): string => `<b class="${k === lim && board.wanted > 0 ? 'lim' : ''}">${k}</b> ${esc(word)}`
    const hold = board.wanted + board.beds > 0 ? `<span class="hold">${[part(board.wanted, HOLD_WORD.wanted), part(board.beds, HOLD_WORD.beds), ...(seats < board.beds ? [part(seats, HOLD_WORD.seats)] : [])].join(', ')}</span>` : ''
    letterEl.innerHTML = `<span class="seal">${mark}</span><span class="tx"><span>${esc(line.slice(0, i))}<b class="${p ? 'preview' : ''}">${n}</b>${full}${esc(line.slice(i + n.length))}</span>${hold}</span>${ask && `<span class="rex">${ask}</span>`}`
  }
  let morningKey = ''
  const drawMorning = (): void => {
    const key = morningLeft > 0 ? `${polyKey}` : ''
    if (key === morningKey) return
    morningKey = key
    if (!morning || morningLeft <= 0) {
      nightEl.innerHTML = ''
      return
    }
    const byZone = new Map<number, typeof morning.lost[number][]>()
    for (const l of morning.lost) byZone.set(l.zone, [...(byZone.get(l.zone) ?? []), l])
    nightEl.innerHTML = [...byZone].map(([zone, ls]) => {
      const p = at(zone)
      return `<div class="lost" style="left:${p.x.toFixed(0)}px;top:${(p.y + 24).toFixed(0)}px">${ls.map((l) => `<span><i>${headIcon(l.species)}</i>−${l.heads}</span>`).join('')}</div>`
    }).join('')
  }
  let questKey = ''
  /** The hunter's ladder (07 section 8): each animal he wants with what it pays on top of the kill, paid ones ticked, the next one lit. */
  const drawQuest = (): void => {
    const h = board.hunter
    const key = h ? `${h.step}:${h.wants?.species ?? ''}` : ''
    if (key === questKey) return
    questKey = key
    questEl.hidden = !h
    if (!h) return
    questEl.innerHTML = `<span class="face">${HUNTER_FACE}</span>` + h.ladder.map((r, i) =>
      `<span class="rung${r.paid ? ' paid' : ''}${i === h.step ? ' now' : ''}"><i>${animalHead(r.species)}</i>${esc(islandMoney(r.payM))}</span>`).join('')
  }
  let threatKey = ''
  const drawThreat = (): void => {
    const key = board.threat.toFixed(3)
    if (key === threatKey) return
    threatKey = key
    threatEl.innerHTML = threatMeter(board.threat)
  }
  let cashKey = ''
  const drawCash = (): void => {
    const key = `${board.cashM.toFixed(1)}:${board.month}`
    if (key !== cashKey) {
      cashKey = key
      cashEl.innerHTML = `<div class="m">${esc(islandMoney(board.cashM))}</div><div class="mo"><span>${esc(monthWord(board.month))}</span><div class="bar"><i></i></div></div>`
    }
    const bar = cashEl.querySelector('.bar i') as HTMLElement | null
    if (bar) bar.style.width = `${((inMonth / ISLAND_LOOK.monthSeconds) * 100).toFixed(1)}%`
  }
  /**
   * The build bar. With no zone selected: the resort while the beds are full, priced as on the landing, taken in hand to
   * the zone clicked next. With a zone of ours selected: first what the rules light now (07 sections 2 and 15: the
   * security pieces under the band, the resort when the beds are full, the stable on Roam, the restaurant after a cut,
   * the field, the runway when the seats are full), gold-edged; then, plain, what else the zone can take: each security
   * piece that would add to its chip, a resort, a field, the runway on the landing (round three: the scripted players
   * build these unlit, and a stranger with money and nothing lit had nothing to build).
   */
  const piecesShown = (): { what: Piece; offer: Offer; adds: number; lit: boolean }[] => {
    if (selected === null) {
      const resort = board.zones[board.landing.zone]!.open!.build.find((p) => p.what === 'resort')!
      return resort.lit ? [{ what: 'resort', offer: resort.offer, adds: 0, lit: true }] : []
    }
    const zone = selected
    const o = board.zones[zone]!.open!
    const landing = zone === board.landing.zone
    const all: { what: Piece; offer: Offer; adds: number; lit: boolean; shown: boolean }[] = [
      ...o.build.filter((p) => p.what !== 'track').map((p) => ({
        what: p.what as Piece, offer: p.offer, adds: p.adds, lit: p.lit,
        shown: p.lit || (p.what === 'resort') || (p.adds > 0 && p.offer.ok !== false) || (p.adds > 0 && !p.offer.ok && p.offer.refusal.code === 'cash') || (p.what === 'restaurant' && board.zones[zone]!.built?.restaurant === true),
      })),
      { what: 'field', offer: o.plant, adds: 0, lit: o.plantLit, shown: o.plantLit || o.plant.ok || (!o.plant.ok && o.plant.refusal.code === 'cash') },
      { what: 'runway', offer: board.landing.buildRunway, adds: 0, lit: board.landing.seatsFull, shown: landing && !board.landing.runway },
    ]
    // Each piece in its own place, lit or not (round five, step 2: lit pieces put first reshuffled the row at a month's
    // roll, and a click meant for Field bought a Station); the gold ring says which are lit.
    return all.filter((p) => p.shown && !(p.what === 'resort' && !p.offer.ok && p.offer.refusal.code !== 'cash'))
  }
  /**
   * In a selected hunt zone, the tick for the animal the hunter wants now, and those ticked already (07 rule 13: "Can be
   * hunted", on a large animal's card; here on its button with its head and price, as it arrives with his ask).
   */
  const ticksShown = (): string[] => {
    const o = selected === null ? null : board.zones[selected]!.open
    if (!o || o.setting !== 'hunt') return []
    const want = board.hunter?.wants?.species
    return o.tick.filter((t) => t.species === want || o.singles.includes(t.species)).map((t) => {
      const on = o.singles.includes(t.species)
      const short = !t.offer.ok && t.offer.refusal.code === 'cash' ? ' short' : ''
      return `<button class="${on ? 'on' : ''}${short}" data-tick="${t.species}"><span class="ic">${animalHead(t.species)}</span>${esc(CAN_BE_HUNTED)}${on ? '' : ` <span class="pr">${esc(islandMoney(priceOf(t.offer)))}</span>`}</button>`
    })
  }
  /** The Ice Age's ground (07 rule 14): taken in hand to a high zone until marked, then each part staked from the bar. */
  const iceShown = (): string => {
    const ice = board.ice
    // After the morning the ground waits for the mammoths (07 step 11): nothing more to stake.
    if (!ice || dayOver() || board.morning) return ''
    if (ice.zone === null) return `<button class="${held?.kind === 'ice' ? 'on' : ''}" data-ice="mark"><span class="ic">${mammothIcon}</span>${esc(ICE_WORD)}</button>`
    const o = ice.stake.offer
    const short = !o.ok ? ' short' : ''
    return `<button class="${short}" data-ice="stake"><span class="ic">${mammothIcon}</span>${esc(ICE_WORD)} ${esc(iceParts(ice.parts, ice.of))}${o.ok ? ` <span class="pr">${esc(islandMoney(o.priceM))}</span>` : ''}</button>`
  }
  let buildKey = ''
  const drawBuild = (): void => {
    const shown = piecesShown()
    // The assistant's line up now: a piece it names is named on the bar too (round four: "Plant a field" over a bare leaf).
    const said = (lines.up?.line.text ?? '').toLowerCase()
    const key = `${selected}:${held?.kind ?? ''}:${held?.kind === 'piece' ? held.what : ''}:${version}:${said}`
    if (key === buildKey) return
    const extra = dayOver() ? [] : [...ticksShown(), iceShown()].filter((x) => x !== '')
    // What arrives with the hunter's ask or the Ice Age's letter stands after the pieces, so nothing before it moves.
    const chipNow = selected === null ? 0 : board.zones[selected]!.open?.chip?.rating ?? 0
    const html = shown.map((p) => {
      const price = priceOf(p.offer)
      const on = held?.kind === 'piece' && held.what === p.what ? ' on' : ''
      const short = !p.offer.ok && p.offer.refusal.code === 'cash' ? ' short' : ''
      const icon: BuildIcon = p.what
      // A piece says its name only while lit (the assistant just named it) or in hand; the rest show the mark, what it
      // adds and the price, the name above the button on a hover: one row that leaves the zone clear (round four, step 2:
      // the bar wrapped to three rows and covered the zone's bottom third).
      const named = p.lit || on !== '' || said.includes(BUILD_WORD[p.what].toLowerCase())
      // What a piece adds is to the zone's security: the chip's band beside the "+3", as under the zone's "Security N"
      // (round five, step 4: the bare "+3" read as nothing before a hover).
      const band = p.adds > 0 ? `<span class="band">${bandScale(chipNow, ISLAND_LOOK.chipScale.w, ISLAND_LOOK.chipScale.h)}</span>` : ''
      const what = named ? esc(pieceName(BUILD_WORD[p.what], p.adds)) : p.adds > 0 ? `${band}+${p.adds}` : ''
      return `<button class="${on}${short}${p.lit ? ' lit' : ''}${named ? '' : ' bare'}" data-piece="${p.what}" data-name="${esc(BUILD_WORD[p.what])}" aria-label="${esc(BUILD_WORD[p.what])}"><span class="ic">${buildIcon(icon, p.what !== 'guestEscape' || coastOf(selected))}</span>${what}${what ? ' ' : ''}${p.offer.ok || short ? `<span class="pr">${esc(islandMoney(price))}</span>` : ''}</button>`
    }).join('') + extra.join('')
    place(buildEl, html, dayOver() || (shown.length === 0 && extra.length === 0))
    buildKey = key
  }
  // What a zone adds once ours, as the rules read it (ZoneView.take.adds; R163 (1): "with price and what it adds"), in
  // art/island-marks' prints: the grazer and the small prey its plants feed, the view and the cover each on its six-bar
  // scale (round four, step 2: "View ×0.32" had no scale), and a mark each for the coast, the high land and a resort next
  // door. The numbers stay in the accessible label.
  const addsHtml = (zone: number): string => {
    const z = board.zones[zone]!
    const a = z.take.adds
    const mark = (art: string, label: string, wide = false): string => `<span class="lm${wide ? ' wide' : ''}" role="img" aria-label="${esc(label)}">${art}</span>`
    // Round five, step 4: each scale says its name (a stranger read "80", the eye and the leaves as "some amount of
    // something"); the cover, which matters only to prey with raptors after them, arrives once a pack runs loose on land of
    // ours; the resort next door goes from the tip (the switch's hover says when a setting builds a resort).
    const loose = board.zones.some((q) => q.open?.sign?.pack)
    const word = (w: string): string => `<span class="w">${esc(w)}</span>`
    return `<span class="adds">${word(TIP_WORD.feeds)}${mark(landIcon('feeds'), FEEDS_TITLE)}<span class="n">${a.feeds}</span>` +
      word(TIP_WORD.view) + mark(landIcon('view', a.view), `${VIEW_LABEL} ${a.view}`, true) +
      (loose ? word(TIP_WORD.cover) + mark(landIcon('cover', a.cover), `${COVER_TITLE}: ${a.cover}`, true) : '') +
      (coastOf(zone) ? mark(landIcon('coast'), BUILD_WORD.guestEscape) : '') +
      (a.high ? mark(landIcon('high'), LAND_WORD.high) : '') + '</span>'
  }
  const coastOf = (zone: number | null): boolean => zone !== null && board.zones[zone]!.terrain === 'beach'
  let crateKey = ''
  const drawCrates = (): void => {
    const key = `${board.crates.map((c) => c.crate).join(',')}:${held?.kind === 'crate' ? held.crate : ''}`
    if (key === crateKey) return
    // The crates by name, each with its animal's head (art/island's arrival frame). An opened crate leaves the bar, and
    // the row moves so the next crate stands where the opened one was, under the pointer that goes back for it (stranger
    // V: "the crate bar re-centres under the pointer"; round three, step 1 (h)): only while the pointer is off the bar.
    const html = board.crates.map((c) => `<button data-crate="${c.crate}" class="${held?.kind === 'crate' && held.crate === c.crate ? 'on' : ''}"><span class="ic">${animalHead(c.species, c.opensAs.coat)}</span>${esc(c.name)}</button>`).join('')
    crateKey = key
    if (!place(cratesEl, html, board.crates.length === 0 || dayOver())) return
    const t = crateTaken
    if (!t || board.crates.some((c) => c.crate === t.crate) || board.crates.length === 0) return
    const next = board.crates.find((c) => c.crate > t.crate) ?? board.crates[board.crates.length - 1]!
    cratesEl.style.transform = ''
    const b = cratesEl.querySelector(`[data-crate="${next.crate}"]`)!.getBoundingClientRect()
    const row = cratesEl.getBoundingClientRect()
    // Kept on the page: the row never slides past either side.
    const dx = Math.max(-row.left + 8, Math.min(innerWidth - 8 - row.right, t.x - (b.left + b.width / 2)))
    cratesEl.style.transform = `translateX(${dx.toFixed(0)}px)`
    crateTaken = { crate: next.crate, x: t.x }
  }
  let lotKey = ''
  let rexOffered = false
  /** The animal bar (frame 3: "Gallimimus 12 $12M"), there whenever the month runs, so the bar is never empty. */
  const drawLots = (): void => {
    // The T. rex arrives on the bar when something first asks for it: the investors' guests, or the hunter (07 section 8).
    rexOffered ||= board.rexAsked || board.hunter?.wants?.species === 'tyrannosaurus'
    const lots = board.animals.filter((a) => a.kind !== 'tyrannosaurus' || rexOffered)
    const key = `${version}:${held?.kind === 'lot' ? held.animal : ''}:${rexOffered}:${board.bar.kind === 'letter' ? board.bar.next : ''}`
    if (key === lotKey) return
    const html = lots.map((a) => {
      const on = held?.kind === 'lot' && held.animal === a.kind ? ' on' : ''
      const short = a.priceM > board.cashM ? ' short' : ''
      // The lot the letter's mark asks for wears the build bar's gold ring, so the head beside the letter points here (round four, step 2).
      const lit = a.kind === 'tyrannosaurus' && board.bar.kind === 'letter' && board.bar.next === 'rex' ? ' lit' : ''
      return `<button class="${on}${short}${lit}" data-lot="${a.kind}"><span class="ic">${animalHead(a.kind)}</span>${esc(lotName(a.kind, a.heads))} <span class="pr">${esc(islandMoney(a.priceM))}</span></button>`
    }).join('')
    place(lotsEl, html, dayOver())
    lotKey = key
  }

  let polyKey = ''
  /** Every zone's edge as art draws it (brochure.md, Signs: "Boundary"), centred on its middle; ours over the wild, washed. */
  const pxPerM = (): number => innerHeight / (2 * view.half)
  const edgeAt = (zone: number, land: 'wild' | 'ours' | 'town', focus?: Focus): string => {
    const p = at(zone)
    const e = zoneEdge(pxPerM(), land, focus)
    return `<div style="left:${(p.x - e.w / 2).toFixed(1)}px;top:${(p.y - e.h / 2).toFixed(1)}px;width:${e.w.toFixed(1)}px;height:${e.h.toFixed(1)}px">${e.art}</div>`
  }
  /** A zone's width on the page now, in px (its diamond's left corner to its right). */
  const zoneWidth = (zone: number): number => {
    const z = board.zones[zone]!
    const b = zoneBounds(z.x, z.y)
    const a = scene.toScreen(b.min.x, b.max.z)
    const c = scene.toScreen(b.max.x, b.min.z)
    return Math.abs(c.x - a.x)
  }
  const viewKey = (): string => `${view.centre.x.toFixed(1)}:${view.centre.z.toFixed(1)}:${view.half.toFixed(2)}:${innerWidth}:${innerHeight}`
  const drawPolys = (): void => {
    const key = `${viewKey()}:${board.zones.map((z) => z.land[0]).join('')}:${selected}:${board.ice?.zone ?? board.ice?.asked ?? ''}:${board.morning?.stripShut ?? ''}`
    if (key === polyKey) return
    polyKey = key
    for (const z of board.zones) {
      const b = zoneBounds(z.x, z.y)
      const pts = [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, zz]) => scene.toScreen(x!, zz!))
      const poly = polys[z.zone]!
      poly.setAttribute('points', pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '))
      // Ours reads as ours at a glance: washed warm, not by its edge alone (the brief, step 3).
      poly.classList.toggle('ours', z.land === 'ours')
      poly.classList.toggle('sel', z.zone === selected)
      // The high land glows faintly white while the Ice Age's ground waits to be marked (07 section 2, minute 38); the marked zone stays lit.
      poly.classList.toggle('ice', !!board.ice && (board.ice.zone === null ? board.ice.mark.some((m) => m.zone === z.zone) : board.ice.zone === z.zone))
    }
    stripPoly!.classList.toggle('shut', board.morning?.stripShut === true)
    const s = landingPlaces(board.zones[board.landing.zone]!).strip
    const sp = [[s.min.x, s.min.z], [s.max.x, s.min.z], [s.max.x, s.max.z], [s.min.x, s.max.z]].map(([x, zz]) => scene.toScreen(x!, zz!))
    stripPoly!.setAttribute('points', sp.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '))
    const wild = board.zones.filter((z) => z.land === 'wild').map((z) => edgeAt(z.zone, 'wild'))
    const ours = board.zones.filter((z) => z.land === 'ours').map((z) => edgeAt(z.zone, 'ours', z.zone === selected ? 'selected' : undefined))
    edgesEl.innerHTML = wild.join('') + ours.join('')
    focusKey = 'redraw'
    const under = pointerIn ? document.elementFromPoint(pointerAt.x, pointerAt.y) : null
    if (under) hoverOn(under, false)
  }
  let focusKey = ''
  /** The hovered zone edged white, the refused one red with its cross, a crashed one flashing (art's focus), over every other edge. */
  const drawFocus = (): void => {
    const blink = flash !== null && Math.floor(flash.left * 4) % 2 === 0
    const zone = refused?.zone ?? (blink ? flash!.zone : pending ? pending.zone : hoverStrip ? null : hover)
    const focus: Focus = refused ? 'refused' : blink ? 'glow' : pending ? 'selected' : 'hover'
    const z = zone === null || zone === selected ? null : board.zones[zone]!
    const key = z ? `${z.zone}:${focus}:${polyKey}` : ''
    if (key === focusKey) return
    focusKey = key
    focusEl.hidden = !z
    if (!z) return
    focusEl.innerHTML = edgeAt(z.zone, z.land, focus)
  }
  let groupsKey = ''
  /** Each zone of ours: its pin and sign; the selected one its switch and keep, in front (frame 7). */
  const drawGroups = (): void => {
    const p = preview()
    const kp = keepPreview()
    const far = zoomed === null
    // The switch and the keep show only where they will stay: not while the view glides to the zone (round five, step 2:
    // stranger local-10's click for Tours, aimed as the switch slid in with the view, bought Hunt).
    const shows = groupsEl.classList.contains('moving') && glide === null
    groupsEl.classList.toggle('moving', glide !== null)
    const key = `${polyKey}:${selected}:${p ? p.setting : ''}:${kp ? hoverKeep : ''}:${version}:${morningLeft > 0}`
    if (key === groupsKey && !shows) return
    groupsKey = key
    const html: string[] = []
    for (const z of board.zones) {
      if (!z.open) continue
      // From far every zone's sign is the map's, read without hovering (step 1 (e)); close, each whole.
      const mode: ZoneMode = z.zone === selected ? 'selected' : far ? 'compact' : 'open'
      const m = at(z.zone)
      const pv: Preview | null = mode !== 'selected' ? null : p ? { setting: p.setting, rating: p.rating, sign: settingSign() } : kp ? { keep: kp } : null
      const g = zoneGroup(z, m.x, m.y, zoneWidth(z.zone), mode, pv)
      if (mode === 'selected') html.push(g)
      else html.unshift(g)
    }
    // The marked ground: the mammoth over its zone with its parts so far (the stakes' count, as built); N never shows.
    const ice = board.ice
    if (ice?.zone != null) {
      const m = at(ice.zone)
      html.push(`<div class="zg icez" data-zone="${ice.zone}"><div class="pin" style="left:${(m.x - 18).toFixed(1)}px;top:${(m.y - 40).toFixed(1)}px;width:36px;height:36px">${mammothIcon}</div>` +
        `<div class="more" style="left:${(m.x + 20).toFixed(1)}px;top:${(m.y - 30).toFixed(1)}px;font-size:13px">${esc(iceParts(ice.parts, ice.of))}</div></div>`)
    }
    groupsEl.innerHTML = html.join('')
    // The switch has just come to stand under a pointer that stayed: what lies under it now is read again, so no tip of
    // the ground stays over a setting's price (the coordinator, 16:23Z).
    const under = shows && pointerIn ? document.elementFromPoint(pointerAt.x, pointerAt.y) : null
    if (under) hoverOn(under, false)
  }
  const drawHover = (): void => {
    drawFocus()
    drawGroups()
    drawLetter()
    const z = hover === null ? null : board.zones[hover]!
    const p = preview()
    const kp = keepPreview()
    const q = pending && board.zones[pending.zone]!
    // A setting's hover says what it raises and the guests who would come against the beds (R161 (3)); the letter's, the
    // same for the month gone; land held by a first click, its price, what it adds and how to buy it, where the click was
    // (R163 (1)); wild land hovered, its price and what it adds; a keep's button, each kind now and next month at that keep.
    const lines = (...xs: (string | null)[]): string => xs.filter((x) => x !== null).map((x) => `<div>${x}</div>`).join('')
    // Locked's guests come for the pens (07 section 5: "sightseers at pens"): its hover shows whose pens they are (round
    // four, step 2: stranger X could not see why a Locked square earns).
    const pensOf = (zone: number | null): string | null => {
      const ps = zone === null ? [] : board.zones[zone]!.pens
      return ps.length ? ps.map((x) => `<span class="hd">${animalHead(x.species, x.coat)}</span>`).join('') : null
    }
    const counts = (s: SignView | null): (string | null)[] => (s ? [s.prey, s.pack].map((c) => c && `<span class="hd">${headIcon(c.kind)}</span>${c.n} → ${c.next}`) : [])
    const mark = held?.kind === 'ice' && z ? board.ice?.mark.find((m) => m.zone === z.zone) : undefined
    // "Ours" names land seen from outside it; inside the zone the view is in, the switch and the build bar say so, and the
    // word stood over the pens' boards and the switch (builder's hand play, 00:11Z; frames 07, 09 and 11 of round five).
    const html = dayOver() ? null : mark ? lines(`<span class="hd">${mammothIcon}</span>${esc(islandMoney(priceOf(mark.offer)))}`) :
      q ? lines(esc(HOVER.wild(q.terrain, q.priceM)), addsHtml(q.zone), esc(BUY_AGAIN)) :
      p ? lines(...[builds(p.builds), guestsAgainstBeds(p.wanted, p.beds)].map((x) => x && esc(x)), p.setting === 'locked' ? pensOf(selected) : null, ...counts(settingSign())) :
      kp ? lines(...counts(kp)) :
      overLetter ? lines(esc(guestsAgainstBeds(board.wanted, board.beds))) :
      !z ? null : hoverStrip ? lines(esc(HOVER.airstrip)) : z.land === 'ours' ? (z.zone === zoomed ? null : lines(esc(HOVER.ours))) : z.land === 'town' ? lines(esc(HOVER.town)) :
      lines(esc(HOVER.wild(z.terrain, z.priceM)), addsHtml(z.zone))
    tip.hidden = html === null
    tip.classList.toggle('pinned', q !== null)
    if (html !== null) {
      if (tip.innerHTML !== html) tip.innerHTML = html
      // A setting's tip stands over its button, never over the price it is weighed against (round two, frame 04).
      const button = p && hoverSet ? groupsEl.querySelector(`[data-set="${hoverSet}"]`)?.getBoundingClientRect() :
        kp && hoverKeep ? groupsEl.querySelector(`[data-keep="${hoverKeep}"]`)?.getBoundingClientRect() : undefined
      const at = pending?.at ?? (button ? { x: button.left - 14, y: button.top } : pointerAt)
      // Kept inside the page: the held land's wider row would run off the right edge (art/island-marks: "Clamp the wider tip").
      tip.style.left = `${Math.max(0, Math.min(at.x, innerWidth - tip.offsetWidth - 22))}px`
      tip.style.top = `${at.y}px`
    }
    wheelEl.hidden = !wheelShown
    heldEl.hidden = held === null
    if (held) {
      heldEl.style.left = `${pointerAt.x}px`
      heldEl.style.top = `${pointerAt.y}px`
    }
  }
  const drawHeld = (): void => {
    const h = held
    const name = h?.kind === 'crate' ? board.crates.find((c) => c.crate === h.crate)?.name ?? '' : h?.kind === 'lot' ? lotsEl.querySelector(`[data-lot="${h.animal}"]`)?.textContent ?? '' :
      h?.kind === 'piece' ? BUILD_WORD[h.what] : h?.kind === 'ice' ? ICE_WORD : ''
    if (heldEl.textContent !== name) heldEl.textContent = name
  }
  const drawTags = (): void => {
    const shown = board.zones.flatMap((z) => z.pens.map((p, i) => ({ z, p, i }))).filter(({ z, i }) => zoomed === z.zone || newPen?.key === `${z.zone}:${i}`)
    const html = shown.map(({ z, p, i }) => {
      const w = penPlace(z, z.zone === board.landing.zone, i)
      const s = scene.toScreen(w.x, w.z, 0)
      // Close up a pen says whose it is: its head in the zoo's coat, its name, its stars; broken in the night, its stars
      // hollow and red and the month they come back (round four, steps 3 and 4).
      const broken = p.mendsAt !== undefined
      const stars = p.stars !== undefined && (p.stars > 0 || broken) ? starsOf(p.stars, broken) : ''
      return `<div class="tag${broken ? ' broken' : ''}" style="left:${s.x.toFixed(0)}px;top:${(s.y - 6).toFixed(0)}px"><i>${animalHead(p.species, p.coat)}</i>${esc(penName(p))}${stars}${broken ? ` ${esc(BROKEN(p.mendsAt!))}` : ''}</div>`
    }).join('')
    // From farther, a zone with a pen the night broke shows the pen's mark ringed red with the month it mends (step 3).
    const far = board.zones.filter((z) => zoomed !== z.zone && z.pens.some((p) => p.mendsAt !== undefined)).map((z) => {
      const c = at(z.zone)
      const mends = Math.max(...z.pens.flatMap((p) => (p.mendsAt === undefined ? [] : [p.mendsAt])))
      const n = z.pens.filter((p) => p.mendsAt !== undefined).length
      // Under the zone's middle, clear of its sign above and of the night's losses just under it.
      return `<div class="tag broken mend" style="left:${c.x.toFixed(0)}px;top:${(c.y + ISLAND_LOOK.mendBelow).toFixed(0)}px"><i class="pen">${buildIcon('pen')}</i>${n > 1 ? `×${n} ` : ''}${starsOf(0, true)} ${esc(BROKEN(mends))}</div>`
    }).join('')
    const all = html + far
    if (tags.innerHTML !== all) tags.innerHTML = all
  }
  let lineShown: string | null = null
  const drawLine = (): void => {
    const text = lines.up?.line.text ?? null
    if (text === lineShown) return
    if (text && text !== lineShown) play('advisor.say', 0.7)
    lineShown = text
    say.hidden = text === null
    say.textContent = text ?? ''
    const hunter = lines.up?.line.who === 'hunter'
    faceEl.innerHTML = hunter ? HUNTER_FACE : advisor.neutral
    faceEl.classList.toggle('hunter', hunter)
    say.classList.toggle('long', (text?.length ?? 0) > 90)
  }

  const draw = (): void => {
    drawLetter()
    drawQuest()
    drawMorning()
    drawThreat()
    drawCash()
    drawCrates()
    drawLots()
    drawBuild()
    drawPolys()
    drawHover()
    drawHeld()
    drawTags()
    drawLine()
    for (const f of effects) if (f.rise) f.el.style.marginTop = `${-((f.total - f.left) / f.total) * 40}px`
  }

  /** Headless: the seconds the hooks ran the clock since the last frame, for the scene's animations. */
  let hookSeconds = 0
  let draws: { at: number; ms: number; drew: boolean; buildMs: number }[] | null = null
  let last = performance.now()
  let alive = true
  const tick = (now: number): void => {
    if (!alive) return
    const wall = Math.min(ISLAND_LOOK.stepMostSeconds, (now - last) / 1000)
    last = now
    // Headless, the page's clock is the hooks' alone, the scene's animations (a crate opening) with it.
    const s = headless ? hookSeconds : wall
    if (!headless) seconds(s)
    lookNow()
    draw()
    // A press just answered on the page is painted before the canvas is drawn again (the brief, step 1: "answered in the
    // same frame by something cheap"); on w2 a picture of the island can take a second.
    if (answerFirst) {
      answerFirst = false
      draws?.push({ at: performance.now(), ms: 0, drew: false, buildMs: 0 })
      requestAnimationFrame(tick)
      return
    }
    const t0 = performance.now()
    hookSeconds = 0
    const drew = scene.frame(board, s, draws !== null)
    if (drew) pictureMs = performance.now() - t0
    draws?.push({ at: performance.now(), ms: performance.now() - t0, drew, buildMs: scene.buildMs() })
    const heard = [...cues.splice(0), ...hearing.heard(island)]
    player?.play(heard, null, islandSceneOf(island, view))
    requestAnimationFrame(tick)
  }
  // Opened at the cut (a reload before the night): the day stands over, as it did when it ended.
  if (dayOver()) {
    cutHanded = true
    dayEnded()
  }
  requestAnimationFrame(tick)

  let handed = 0
  const hooks: IslandHooks = {
    state: () => island,
    view: () => board,
    seconds: (s) => {
      hookSeconds += s
      seconds(s)
      lookNow()
      draw()
    },
    zoneAt: (zone) => at(zone),
    line: () => lines.up?.line.text ?? null,
    zoomed: () => zoomed,
    selected: () => selected,
    inMonth: () => inMonth,
    timeDraws: () => (draws ??= []),
    cost: (n, without) => scene.cost(n, without),
    load(text, asMorning = false, standIn = false) {
      const d = decodeIsland(text)
      if (!d.ok) return false
      handed = 0
      if (standIn) handOver = () => void handed++
      island = d.island
      board = islandView(island)
      morning = asMorning ? board.morning : null
      morningLeft = morning && morning.lost.length > 0 ? 1 : 0
      morningKey = '-'
      crateTaken = null
      cratesEl.style.transform = ''
      moment = null
      version++
      started = true
      lines = noLines
      heardSoFar()
      easeIn = null
      held = null
      select(null)
      zoomTo(null)
      cutHanded = dayOver()
      if (cutHanded) dayEnded()
      draw()
      return true
    },
    handedOver: () => handed,
    glideAlways: () => void (alwaysGlide = true),
    act(c) {
      easeIn = null
      const ok = click(c)
      answer()
      return ok
    },
    dispose() {
      alive = false
      removeEventListener('wheel', onWheel)
      removeEventListener('pointermove', onMove, { capture: true })
      removeEventListener('pointerdown', onDown, { capture: true })
      removeEventListener('pointermove', onDrag, { capture: true })
      removeEventListener('pointerup', onUp, { capture: true })
      removeEventListener('keydown', onKey)
      scene.dispose()
      mute?.remove()
      player?.dispose()
      el.remove()
      style.remove()
    },
  }
  return hooks
}

