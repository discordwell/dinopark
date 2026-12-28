/**
 * The running zoo's panels, and the island's (R245 to R247, R272): the ask with the calendar under it, whose days are bars of the guests they
 * brought and whose last is the date asked for; the money and the clock with its pause and three speeds; and the post,
 * a letter or a stamp that comes in at the side, slows the game while it is read, and goes by itself. It draws what
 * src/core/view/runView.ts reads and decides nothing.
 */
import { councilSeal, cruiseSeal, dater, envelope, guestsMark, paperSeal, parties, recordSeal, seal, stationery, televisionSeal, type Party as Seal } from '../../assets/looks/brochure/ui/letters.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { GARDEN_ICON } from './gardenIcons.ts'
import { lobbyIcon, movePicture, type MovePrint } from '../../assets/looks/brochure/ui/move.ts'
import { threatMeter } from '../../assets/looks/brochure/ui/zoo.ts'
import { SECTIONS, type SectionId } from '../../core/data/frontBack.ts'
import { SURE, createTwice, steady } from './twice.ts'
import { EVENING_WORDS } from '../../core/view/eveningView.ts'
import { FURTHER_WORDS, type FurtherRow, type FurtherView } from '../../core/view/furtherWords.ts'
import { LAST_DAY_WORDS } from '../../core/view/lastDayView.ts'
import { BILL_NEXT, CLOCK_WORDS, FOLDED, NO_LETTER, PAYS, PACK_WORDS, PASS, RUN_STRIP, clockText, SEALED, THREAT_IS, TODAY_MONEY } from '../../core/view/runWords.ts'
import { LETTER, PER_DAY, STAMP, THREAT_NAME } from '../../core/view/fbWords.ts'
import type { AskView, Between, BillRow, CalendarDay, ClosingView, OfferView, Why } from '../../core/view/runView.ts'
import { MOVE_WORDS } from '../move/moveWords.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import type { Rect } from '../builder/boxPlace.ts'
import type { Letter, Plain } from '../bar/inbox.ts'
import { isPressed } from '../builder/press.ts'
import { inARead, standsAt, tallest } from '../builder/steadyCards.ts'

const CSS = `
.run-ask{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:586px;color:#123849;font:15px Arial,sans-serif;pointer-events:none}
.run-ask .strip{position:relative;height:52px;box-shadow:1px 4px 0 #03263355;pointer-events:auto;cursor:pointer}
.run-ask .sheet{position:absolute;inset:0}
.run-ask .sheet>svg{position:absolute;inset:0;width:100%;height:100%}
.run-ask .sheet>*{position:absolute;white-space:nowrap}
.run-ask .seal{left:10px;top:5px;width:42px;height:42px}
.run-ask .seal svg{width:100%;height:100%;display:block}
.run-ask strong{left:60px;top:6px;font:700 16px Georgia,serif}
.run-ask .says{left:60px;top:27px;font-size:15px}
.run-ask .says.shut{color:#b3261e;font-weight:700;font-size:13px;max-width:285px;white-space:normal;line-height:1.05;top:24px}

.run-ask .guests{left:351px;top:11px;display:flex;align-items:center;gap:6px;font-weight:800;font-size:21px;font-variant-numeric:tabular-nums}
.run-ask .guests svg{width:24px;height:22px}
.run-ask .guests span{font-size:75%;color:#45616a;font-weight:600}
.run-ask .guests i{position:absolute;left:30px;top:24px;font:italic 600 11px Arial,sans-serif;color:#45616a}
.run-ask .date{left:517px;top:3px;width:59px;height:45px}
.run-ask .date svg{position:absolute;inset:0;width:100%;height:100%}
.run-ask .date b{position:absolute;left:0;right:0;top:4px;text-align:center;color:#fff5d5;font-size:8px;letter-spacing:.06em}
.run-ask .date span{position:absolute;left:0;right:0;top:19px;text-align:center;font:800 21px Georgia,serif}
.run-ask .stamped{right:74px;top:6px;padding:0 8px;border:3px solid currentColor;border-radius:5px;font:900 24px Georgia,serif;letter-spacing:.08em;transform:rotate(-9deg);background:#fff5d5cc;animation:run-stamp .35s ease-in both}
.run-ask .stamped.met{color:#148363}.run-ask .stamped.missed{color:#ed4034;font-size:17px;top:10px}.run-ask .stamped.bridge,.run-ask .stamped.late{color:#c86a00;font-size:12px;top:3px;right:69px;padding:0 5px;border-width:2px;letter-spacing:.03em}
/* Beside its party's question (R406). */
.run-ask:has(button.open) .stamped.met{font-size:19px;right:80px;top:9px}
.run-ask .sealed{left:444px;top:3px;width:65px;height:46px;animation:run-nod 3.2s ease-in-out infinite}
.run-ask .sealed svg{width:100%;height:100%;display:block}
.run-ask button.open{left:516px;top:11px;height:30px;padding:0 9px;font:800 14px system-ui,sans-serif;color:#123849;background:#ffb928;border:2px solid #123849;border-radius:8px;cursor:pointer}
.run-ask button.open:hover{background:#ffcf5e}
.run-ask button.list{left:454px}
@keyframes run-nod{0%,86%,100%{transform:none}90%{transform:rotate(-5deg)}95%{transform:rotate(4deg)}}
@keyframes run-stamp{from{transform:rotate(-9deg) scale(2.6);opacity:0}to{transform:rotate(-9deg) scale(1);opacity:1}}
.run-cal{display:block;width:586px;height:76px;margin-top:3px;filter:drop-shadow(1px 3px 0 #03263355);pointer-events:auto}
.run-why{display:flex;justify-content:center;margin-top:3px}
.run-why button{pointer-events:auto;font:700 13px Arial,sans-serif;color:#123849;background:#fff5d5;border:2px solid #123849;border-radius:12px;padding:1px 11px;cursor:pointer;box-shadow:1px 2px 0 #03263355}
.run-why i{display:block;height:4px;margin:2px 0 1px;border-radius:2px;background:#c0341f}
.run-why .up{color:#0b6b3a}.run-why .down{color:#c0341f}
.run-money{top:8px;right:8px;width:206px;padding:8px 12px 10px;display:flex;flex-direction:column;gap:5px}
.run-money .m{font-size:21px;font-weight:800;font-variant-numeric:tabular-nums;text-align:right}
.run-money .m.low{color:#c0341f}
.run-money .t{white-space:nowrap;font-size:12px;text-align:right;color:#45616a;font-variant-numeric:tabular-nums}
.run-money .threat{width:150px;height:56px;align-self:flex-end;padding:0;border:0;background:none;cursor:pointer}
.run-money .threat svg{display:block;width:100%;height:100%}
.run-money .now{display:flex;align-items:baseline;justify-content:space-between;font-weight:800;font-size:15px;border-top:1.5px solid var(--rule);padding-top:5px}
.run-money .now span{font-variant-numeric:tabular-nums;font-weight:600;color:#45616a}
.run-money .bill{display:flex;justify-content:space-between;gap:6px;font-size:12px;line-height:1.2;color:#45616a;font-variant-numeric:tabular-nums}
.run-money .bill b{color:#123849;white-space:nowrap}.run-money .bill.bad b{color:#c0341f}
/* Somebody he has asked to come: what for, and how much of it is there. */
.run-money .comes{border-top:1.5px solid var(--rule);padding-top:5px;color:#123849;font-weight:600}.run-money .comes.there b{color:#0b6b3a}
.run-money .keys{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.run-money .keys button{height:32px;padding:0;display:flex;align-items:center;justify-content:center}
.run-money .keys button svg{height:15px;width:auto;display:block}
.run-money .act{display:flex;flex-direction:column;gap:2px}
.run-money .act button{display:flex;align-items:center;justify-content:center;gap:7px;font-size:14px;padding:5px 8px;background:var(--gold);border-color:var(--ink)}
.run-money .act button svg{width:24px;height:24px}
.run-money .act button.plain{background:#fffaea}
.run-money .act button.waits{font-size:12.5px;line-height:1.2;padding:4px 7px;text-align:left}.run-money .act button.waits.on{background:var(--gold)}
.run-money .act small{font-size:12px;color:#45616a;text-align:center;line-height:1.2}
.run-money.paused .now::after{content:''}
/* Money the post brought, held out beside the purse. */
.run-came{position:absolute;top:10px;right:222px;width:122px;box-sizing:border-box;padding:6px 9px 7px;background:#fff8e0;color:#0b6b3a;border:2px solid #123849;border-radius:9px;box-shadow:2px 3px 0 #03263355;font:600 12px/1.25 system-ui,sans-serif;text-align:right;pointer-events:none;z-index:3;animation:run-post .45s cubic-bezier(.2,1.2,.4,1) both}
.run-came[hidden]{display:none}
.run-came b{display:block;font-size:20px;line-height:1.1;font-variant-numeric:tabular-nums}
@container page (max-width:1100px){.run-came{right:198px;top:124px}}
.run-offer{right:8px;width:352px;box-sizing:border-box;padding:12px 14px 13px;display:grid;grid-template-columns:52px 1fr;gap:9px 12px;align-items:center;animation:run-post .45s cubic-bezier(.2,1.2,.4,1) both}
.run-offer[hidden]{display:none}
.run-offer>svg{width:52px;height:44px;display:block}
.run-offer p{margin:0;font:600 15px/1.3 system-ui,sans-serif}
.run-offer p b{display:block;font:700 15px Georgia,serif;color:#136372;margin-bottom:2px}
.run-offer p small{display:block;font:500 13px/1.3 system-ui,sans-serif;color:#7a4a21;margin-top:5px}
.run-offer .two{grid-column:1/3;display:flex;gap:8px;justify-content:flex-end}
.run-offer .two button{font-size:14px;padding:5px 13px}
/* What gives one of his away for good is never the gold one (day-5, 2026-12-26: "the yellow button is the selling one"). */
.run-offer .two .yes{background:var(--gold);border-color:var(--ink)}
/* What cannot be undone was pressed once: it says so beside the button, which had only changed its word (day-1 thought it done). */
.run-offer .again{margin-right:auto;font:700 13px/1.25 system-ui,sans-serif;color:#b3261e;align-self:center}
.run-offer .two .yes.asks{background:#ed4034;color:#fff;border-color:#7a1410}
.run-offer .left{grid-column:1/3;height:4px;border-radius:3px;background:#12384922;overflow:hidden}
.run-offer .left i{display:block;height:100%;background:#123849;transform-origin:left}
.run-fold{right:8px;width:206px;display:flex;gap:8px;align-items:center;padding:6px 9px;text-align:left;font:600 12.5px/1.25 system-ui,sans-serif;cursor:pointer}
.run-fold[hidden]{display:none}
.run-fold svg{flex:none;width:26px;height:20px}
.run-fold b{display:block;font:700 13.5px/1.2 Georgia,serif;color:#136372}
.run-post{position:absolute;right:8px;width:352px;pointer-events:none}
.run-post .fb-letter{position:relative;left:auto;top:auto;transform:none;pointer-events:auto;margin-left:auto;animation:run-post .45s cubic-bezier(.2,1.2,.4,1) both}
.run-post .fb-letter button.go{right:10px;bottom:-16px}
.run-post .fb-letter .secs{position:relative;left:0;right:0;top:178px;margin:0 6px}
.run-post .fb-letter .stamp{left:210px}
.run-post .fb-letter .stamp.missed{left:178px;font-size:25px}
.run-post .fb-letter .grant{left:28px;top:147px;font:800 15px Arial,sans-serif;color:#0b6b3a}
.run-post.going .fb-letter,.run-post.going .run-card{opacity:0;transform:translateX(60px);transition:.3s ease-in}
.run-post .run-card{pointer-events:auto;background:#fff8e0;border:3px solid #123849;border-radius:12px;padding:12px 14px 14px;box-shadow:3px 5px 0 #03263366;color:#123849;font:15px/1.35 system-ui,sans-serif;display:flex;flex-direction:column;gap:8px;animation:run-post .45s cubic-bezier(.2,1.2,.4,1) both}
/* The print gives way where the year's buttons stand over the card: its own button lay under the sound's at 800 px. */
.run-post .run-card .print svg{display:block;width:100%;height:auto;max-height:clamp(64px,calc(var(--room,600px) - 250px),190px);border-radius:8px}
.run-post .run-card p{margin:0}
.run-post .run-card>.left{margin-top:auto}
.run-post .run-card.party .who{display:flex;align-items:center;gap:9px}.run-post .run-card.party .who svg{width:46px;height:38px;flex:none}
.run-post .run-card.party .costs{font-size:13px;color:#7a4a21}.run-post .run-card.print img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover;box-sizing:border-box;border:7px solid #fffdf4;box-shadow:0 1px 4px #0326336b;margin-bottom:7px}.run-post .run-card.party .pays{font-weight:800;color:#0b6b3a}
/* Under the stamp's sheet, whose OK hangs over its edge. */
.run-post .run-card.further{margin-top:26px;animation:none;gap:7px;padding:11px 13px 12px}
.run-post .run-card.further .costs{font-size:13px;color:#7a4a21}
.run-post .run-card.further .two{display:flex;gap:8px;justify-content:flex-end}
.run-post .run-card.further button.plain{background:#fffaea}
.run-post .run-card b{font:700 17px Georgia,serif;margin-right:.3em}
.run-post .run-card button{align-self:flex-end;font:700 14px system-ui,sans-serif;color:#123849;background:#ffb928;border:2px solid #123849;border-radius:8px;padding:4px 14px;cursor:pointer}
.run-post .left{position:absolute;left:10px;right:110px;bottom:-9px;height:5px;border-radius:3px;background:#12384922;overflow:hidden}
.run-post .left i{display:block;height:100%;background:#123849;transform-origin:left}
.run-post .run-card .left{position:static;height:4px}
@keyframes run-post{from{transform:translateX(90px);opacity:0}to{transform:none;opacity:1}}
/* A card he opened takes the strip's room in a small window, and what is seen through its hole is the animal. */
@container page (max-width:1100px){.overlay:has(.run-animal:not([hidden]),.run-ride:not([hidden])) .run-ask{visibility:hidden}.run-ask{transform:translateX(-50%) scale(.8);transform-origin:top center}.run-money{width:184px}.run-post{transform:scale(.85);transform-origin:top right}}
@container page (max-width:820px){.run-ask{left:214px;transform:scale(.62);transform-origin:top left}}
`

/** The room the corner's buttons take at the foot, and where what stands beside the purse begins: under the strip of days. */
const CORNER = 50, STRIP = 122
/** Seconds a month's offer slows the game as it comes, to be read. */
const OFFER_SECONDS = 7

const PLAY = (n: number): string => `<svg viewBox="0 0 ${8 + n * 11} 16" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<path d="M${3 + i * 11} 1.5L${14 + i * 11} 8L${3 + i * 11} 14.5Z" fill="#123849"/>`).join('')}</svg>`
const LETTER_ICON = '<svg viewBox="0 0 26 20" aria-hidden="true"><path d="M1.5 2h23v16h-23z" fill="#fffdf4" stroke="#123849" stroke-width="2"/><path d="M2 3l11 9 11-9" fill="none" stroke="#123849" stroke-width="2"/></svg>'
const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5h3.6v13H3zM9.4 1.5H13v13H9.4z" fill="#123849"/></svg>'

/** One thing the post brings: how long it stays by itself, and whether the game slows while it does. */
export interface Note {
  readonly html: string
  readonly seconds: number
  readonly slows: boolean
  /** Called as it comes up. */
  readonly shown?: () => void
  /** Older post is old news once this comes: it is put away unread (a player at the fastest speed gets a day in 18 s). */
  readonly clears?: boolean
  /** It asks something, for as long as this holds: after that it is put away. */
  readonly holds?: () => boolean
  /** Whose it is, for the row it is folded to. */
  readonly from?: string
  /** One of several read one after the other: their buttons stand in one place (builder/steadyCards.ts). */
  readonly chain?: true
  /** The same as a letter for the inbox of the page with a bar (src/game/bar); absent: it stands there by itself already (HudView.letters). */
  readonly letter?: Plain
}

/** What the strip at the top says, where it is not a party of the zoo's: whose paper it is, who asks and what, what is counted, and the date. */
export interface Strip {
  readonly paper: Seal
  readonly mark: string
  readonly from: string
  readonly says: string
  /** Under the count: "today" in the zoo. */
  readonly counts: string
  readonly byDay: number | null
}

/** Whose seals there are. */
export const SEALS: ReadonlySet<string> = new Set([...parties, 'council', 'cruise', 'record', 'paper', 'television', 'airline'])
/** A party's seal, the island's among them. */
export const sealOf = (party: string): string => (party === 'council' ? councilSeal() : party === 'cruise' ? cruiseSeal() : party === 'record' ? recordSeal() : party === 'paper' ? paperSeal() : party === 'television' ? televisionSeal() : seal(party === 'airline' ? 'underwriters' : (party as Seal)))

export interface HudView {
  readonly ask: Pick<AskView, 'party' | 'ask' | 'byDay'> | null
  /** A letter that lies there unopened, or a morning without one (R308). */
  readonly between?: Between | null
  /** The island's letter, in place of the zoo's party. */
  readonly strip?: Strip
  /** The island's own rows under the clock. */
  readonly foot?: string
  /** What shuts the park, in the Act's red, or null. */
  readonly shut: string | null
  readonly calendar: readonly CalendarDay[]
  /** Share of today gone, and yesterday's count at this hour. */
  readonly today: number
  readonly hour: number
  readonly byNow: number | null
  readonly why: Why
  readonly counted: number
  readonly cashM: number
  readonly inM: number
  readonly outM: number
  readonly threat: number | null
  /** On the island, what the page says beside the dial as it is pointed at: who goes next and what would hold it. */
  readonly threatIs?: string | null
  readonly day: number
  /** The month of the closing year it is, from 1; null while the parties ask. */
  readonly month: number | null
  /** -1 paused, else the speed's place. */
  readonly speed: number
  readonly closing: ClosingView | null
  /** The night by lamplight: whether one can be put on, and what is said of the one that is planned; null where there is nothing to say of it. */
  readonly evening?: { readonly can: boolean; readonly says: string | null } | null
  /** The same for the town's last day. */
  readonly lastDay?: { readonly can: boolean; readonly says: string | null; /** On the island: what the button is called there. */ readonly title?: string } | null
  /** The closing year's month: what it offers. */
  readonly offer: OfferView | null
  /** Those of months gone by that wait for a yes or a no, a small button each under the purse (D339); `on`: whose card is up. */
  readonly waits?: readonly { readonly month: number; readonly says: string; readonly on: boolean }[]
/** What the landing leaves of the cash, said under the move's button. */
  readonly landing: string | null
  /** Money that came with the post, for as long as it is said. */
  readonly came: { readonly m: string; readonly for: string } | null
  /** What the clock will take by itself, said before it goes (R327). */
  readonly bills?: readonly BillRow[]
  readonly stampedNow: { readonly stamp: 'met' | 'late' | 'bridge' | 'missed'; readonly party: Seal } | null
  /** Its party still asks whether he would go further (R406): a button on the strip has the question again. */
  readonly more?: boolean
  /** A party he has asked to come: the day, what for, and how much of it is there. */
  readonly comes?: FurtherRow | null
  /** For the page with a bar (src/game/bar): what stands in its inbox now, the park's rating of 100, and who goes for its fence just now, with the place over its pen on the page. */
  readonly letters?: readonly Letter[]
  readonly rating?: number | null
  /** The month runs to its end at once (HudHandlers.pass). */
  readonly passing?: boolean
  readonly alarm?: { readonly names: readonly string[]; readonly at: { readonly x: number; readonly y: number } | null } | null
}

export interface HudHandlers {
  pause(): void
  speed(i: number): void
  why(pen: number): void
  /** The THREAT needle clicked: which animal it means. */
  threat(): void
  /** The ask's strip clicked: its letter again; a letter not opened yet, opened. */
  letter(): void
  /** Under a stamp (R406): the party asked to come and look on the letter's own day, or its money taken. */
  further?(come: boolean): void
  lobby(): void
  move(): void
  /** The month's offer taken, or let go; the town told goodbye. Letting an animal go takes a second press. `later`: neither, he may be asked again. */
  offer(take: boolean, later: boolean): void
  /** One that waits yet from that month: its card up, or away again. */
  waits?(month: number): void
  lastDay?(): void
  /** A night by lamplight: its card, opened or put away. */
  evening?(): void
  /** The rest of a month passed at once; on the page with a bar once more stops it. */
  pass?(): void
  /** A button of the island's rows (HudView.foot), by its `data-do`. */
  other?(what: string): void
  /** The row of folded cards was pressed: he wants to read them now. */
  unfold?(): void
}

export interface Hud {
  readonly panels: readonly HTMLElement[]
  /** Those down the right side: the money, the month's offer, the post. */
  readonly right: readonly HTMLElement[]
  frame(view: HudView, seconds: number): void
  post(note: Note): void
  /** What is up now slows the game, until the player asks for speed (`hurry`): one took the fast button for broken (play-run-2). */
  slows(): boolean
  hurry(): void
  /** Somebody's card stands with its yes pressed once, and not again. */
  asking(): boolean
  /** Somebody's card is up. */
  offers(): boolean
  /** Nothing waits in the post. */
  empty(): boolean
  /** The post is out of sight and its time stands still, what is open with it: somebody else has the page for a moment (the animal he drew, R392: a letter that was open already lay over its card). */
  waits(on: boolean): void
  /**
   * While he has something in his hand whoever has written is one row under the purse: these, with the post that lies unread, by their names; null: nothing is folded. The cards lay over
   * the ground he was building on (day-6, D311; the zoo puts them away since D279).
   */
  folds(who: readonly string[] | null): void
  /** A window onto a ride is open in this card, a hole in it: what of the ask and the days lies under the card is not drawn (day-3: they covered its top), and all the rest of them is (cutFor). */
  clears(card: DOMRect | null): void
  putAway(): void
  dispose(): void
}

const CAL_W = 586, CAL_H = 76
function calendarSvg(v: HudView): string {
  const days = v.calendar
  const w = CAL_W / days.length
  const base = 53, tall = 34
  const ask = v.ask?.ask ?? 0
  const most = Math.max(20, ask, ...days.map((d) => Math.max(d.guests ?? 0, d.expected ?? 0)))
  const h = (n: number): number => (n / most) * tall
  const parts: string[] = [`<rect x="1" y="1" width="${CAL_W - 2}" height="${CAL_H - 3}" rx="7" fill="#fff5d5" stroke="#123849" stroke-width="2"/>`]
  days.forEach((d, i) => {
    const x = i * w, mid = x + w / 2
    const today = d.expected !== null
    if (i > 0) parts.push(`<path d="M${x.toFixed(1)} 7V${CAL_H - 8}" stroke="#123849" stroke-opacity=".14" stroke-width="1.5"/>`)
    if (today) parts.push(`<rect x="${(x + 2).toFixed(1)}" y="3" width="${(w - 4).toFixed(1)}" height="${CAL_H - 7}" rx="5" fill="#ffe2ad"/>`)
    const bw = w * 0.42
    if (today && d.expected! > (d.guests ?? 0)) parts.push(`<rect x="${(mid - bw / 2).toFixed(1)}" y="${(base - h(d.expected!)).toFixed(1)}" width="${bw.toFixed(1)}" height="${h(d.expected!).toFixed(1)}" fill="#123849" fill-opacity=".07" stroke="#123849" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="3 3"/>`)
    if (d.guests !== null && d.guests > 0) {
      const ahead = !today || v.byNow === null || d.guests >= v.byNow
      parts.push(`<rect x="${(mid - bw / 2).toFixed(1)}" y="${(base - h(d.guests)).toFixed(1)}" width="${bw.toFixed(1)}" height="${h(d.guests).toFixed(1)}" fill="${today ? (ahead ? '#2f9e6b' : '#e0803a') : '#8fb9b4'}"/>`)
    }
    if (today && v.byNow !== null && v.byNow > 0) {
      const y = base - h(v.byNow)
      parts.push(`<path d="M${(mid - bw / 2 - 5).toFixed(1)} ${y.toFixed(1)}H${(mid + bw / 2 + 5).toFixed(1)}" stroke="#123849" stroke-width="2"/><path d="M${(mid - bw / 2 - 11).toFixed(1)} ${(y - 4).toFixed(1)}l6 4l-6 4z" fill="#123849"/>`)
    }
    // A string of lamps over the month of a night by lamplight, under its number.
    if (d.lamps) parts.push(`<g><title>${esc(d.lamps)}</title><path d="M${(x + 6).toFixed(1)} 8Q${mid.toFixed(1)} 19 ${(x + w - 6).toFixed(1)} 8" fill="none" stroke="#123849" stroke-width="1.4"/>${[0.2, 0.4, 0.6, 0.8].map((k) => `<circle cx="${(x + 6 + k * (w - 12)).toFixed(1)}" cy="${(8 + 22 * k * (1 - k) + 3).toFixed(1)}" r="3.1" fill="#ffb928" stroke="#123849" stroke-width="1.2"/>`).join('')}</g>`)
    if (d.guests !== null) parts.push(`<text x="${mid.toFixed(1)}" y="${Math.max(13, base - h(Math.max(d.guests, d.expected ?? 0)) - 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" stroke="${today ? '#ffe2ad' : '#fff5d5'}" stroke-width="3.5" paint-order="stroke">${d.guests}</text>`)
    parts.push(`<text x="${mid.toFixed(1)}" y="${CAL_H - 6}" text-anchor="middle" font-size="11" font-weight="${today ? 800 : 600}" fill-opacity="${today ? 1 : 0.65}">${today && v.month === null ? 'Today' : v.month !== null && v.month + d.day - v.day >= 1 ? CLOCK_WORDS.monthOf(v.month + d.day - v.day) : `Day ${d.day}`}</text>`)
    const mark = d.stamp?.party ?? d.due
    if (mark) parts.push(sealOf(mark).replace('<svg', `<svg x="${(x + w - 27).toFixed(1)}" y="5" width="25" height="25"`))
    // The morning the letter that lies there opens itself.
    if (d.opens) parts.push(envelope(d.opens).replace('<svg', `<svg x="${(x + 5).toFixed(1)}" y="6" width="29" height="21"`))
    // A day somebody has asked for: a pennant, empty till he has said yes.
    if (d.asked) parts.push(`<g><title>${esc(d.asked.says)}</title><path d="M${(x + 9).toFixed(1)} 6V27" stroke="#123849" stroke-width="2.4" stroke-linecap="round"/><path d="M${(x + 10).toFixed(1)} 7l17 5.5l-17 5.5z" fill="${d.asked.given ? '#ffb928' : '#fff5d5'}" stroke="#123849" stroke-width="1.8" stroke-linejoin="round"/></g>`)
    if (d.stamp) parts.push(d.stamp.met ? `<path d="M${(x + w - 20).toFixed(1)} 17l5 5l9 -11" fill="none" stroke="#fff5d5" stroke-width="6"/><path d="M${(x + w - 20).toFixed(1)} 17l5 5l9 -11" fill="none" stroke="#148363" stroke-width="3.4"/>` : `<path d="M${(x + w - 21).toFixed(1)} 10l13 13M${(x + w - 8).toFixed(1)} 10l-13 13" stroke="#ed4034" stroke-width="3.4"/>`)
  })
  // The ask, a line from now to the day it falls due.
  const at = days.findIndex((d) => d.expected !== null), due = days.findIndex((d) => d.due !== null)
  if (ask > 0 && at >= 0) {
    const y = base - h(ask), end = (due >= 0 ? due + 1 : days.length) * w - 4
    parts.push(`<path d="M${(at * w + 4).toFixed(1)} ${y.toFixed(1)}H${end.toFixed(1)}" stroke="#ed4034" stroke-width="2.4" stroke-dasharray="7 4"/>`)
  }
  // Now: the sun or the moon along the day's foot.
  if (at >= 0) {
    const x = at * w + 6 + v.today * (w - 12)
    const night = v.hour >= 20.5 || v.hour < 6.5
    parts.push(`<path d="M${(at * w + 6).toFixed(1)} ${base + 1.5}H${((at + 1) * w - 6).toFixed(1)}" stroke="#123849" stroke-opacity=".35" stroke-width="2"/>`)
    parts.push(night ? `<circle cx="${x.toFixed(1)}" cy="${base + 1.5}" r="5.5" fill="#dfe6ff" stroke="#123849" stroke-width="1.8"/>` : `<circle cx="${x.toFixed(1)}" cy="${base + 1.5}" r="5.5" fill="#ffb928" stroke="#123849" stroke-width="1.8"/>`)
  }
  return `<svg class="run-cal" viewBox="0 0 ${CAL_W} ${CAL_H}" font-family="Arial,sans-serif" fill="#123849" role="img" aria-label="The days">${parts.join('')}</svg>`
}


/**
 * The board without what lies under a card, as a clip path in its own pixels (`wide` of them across): the card's own ground and no more. All of it to the left of the card's right edge
 * had gone, and over the card stood a piece of bare sky (day-7, D375). Empty where the card does not touch it.
 */
export function cutFor(board: Rect, card: Rect, wide: number): string {
  if (card.top >= board.bottom || card.bottom <= board.top || card.left >= board.right || card.right <= board.left) return ''
  const k = wide / (board.right - board.left), px = (n: number): string => `${Math.round(n * k)}px`, w = board.right - board.left, h = board.bottom - board.top
  // Its shadow and what hangs over its edges are of it.
  const [x0, x1, y0, y1] = [card.left - board.left, card.right - board.left, card.top - board.top, card.bottom - board.top], out = 14
  const box = (l: number, t: number, r: number, b: number): string => [[l, t], [r, t], [r, b], [l, b], [l, t]].map(([x, y]) => `${px(x!)} ${px(y!)}`).join(',')
  return `polygon(evenodd,${box(-out, -out, w + out, h + out)},${box(Math.max(-out, x0), Math.max(-out, y0), Math.min(w + out, x1), Math.min(h + out, y1))})`
}

export function createHud(overlay: HTMLElement, on: HudHandlers): Hud {
  const style = document.createElement('style')
  style.textContent = CSS
  const ask = Object.assign(document.createElement('div'), { className: 'run-ask' })
  const strip = Object.assign(document.createElement('div'), { className: 'strip' })
  strip.setAttribute('role', 'status')
  // The stamp is on a sheet of its own: the strip is written again with every guest, and it fell anew each time.
  const words = document.createElement('div'), mark = document.createElement('div')
  words.className = mark.className = 'sheet'
  mark.style.pointerEvents = 'none'
  strip.append(words, mark)
  const cal = document.createElement('div')
  const why = Object.assign(document.createElement('div'), { className: 'run-why' })
  ask.append(strip, cal, why)
  const cash = Object.assign(document.createElement('div'), { className: 'dp-panel run-money' })
  const post = Object.assign(document.createElement('div'), { className: 'run-post' })
  const offer = Object.assign(document.createElement('div'), { className: 'dp-panel run-offer', hidden: true })
  const came = Object.assign(document.createElement('div'), { className: 'run-came', hidden: true })
  const fold = Object.assign(document.createElement('button'), { className: 'dp-panel run-fold', hidden: true })
  fold.addEventListener('click', () => on.unfold?.())
  overlay.append(style, ask, cash, came, offer, post, fold)
  /** The animal's offer was pressed once: named and painted, it is not one slip away from gone (play-run-1 sold Bramble with a click that missed "Bramble stays"). */
  const twice = createTwice()
  offer.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    if (!b) return
    if (!twice.pressed(b.dataset.do ?? '', b.dataset.do === 'yes' && b.dataset.asks !== undefined)) return
    on.offer(b.dataset.do === 'yes', b.dataset.do === 'later')
  })
  /** Seconds the month's offer has been up. */
  let offered = 0
  let hurried = false

  strip.addEventListener('click', () => on.letter())
  why.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    if (b?.dataset.pen !== undefined) on.why(Number(b.dataset.pen))
  })
  cash.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    if (!b) return
    if (b.dataset.do === 'pause') on.pause()
    else if (b.dataset.do === 'speed') on.speed(Number(b.dataset.i))
    else if (b.dataset.do === 'threat') on.threat()
    else if (b.dataset.do === 'lobby') { if (twice.pressed('lobby', true)) on.lobby() }
    else if (b.dataset.do === 'move') on.move()
    else if (b.dataset.do === 'waits') on.waits?.(Number(b.dataset.month))
    else if (b.dataset.do === 'lastDay') on.lastDay?.()
    else if (b.dataset.do === 'pass') on.pass?.()
    else if (b.dataset.do === 'evening') on.evening?.()
    else on.other?.(b.dataset.do ?? '')
  })
  post.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    if (!b) return
    if (b.dataset.further !== undefined) on.further?.(b.dataset.further === 'come')
    putAway()
  })

  const set = (el: HTMLElement, html: string): boolean => {
    if (el.dataset.html === html || isPressed(el)) return false
    el.dataset.html = html
    el.innerHTML = html
    return true
  }

  const queue: Note[] = []
  let up: { note: Note; left: number } | null = null
  let goingFor = 0
  const putAway = (): void => {
    if (!up || goingFor > 0) return
    goingFor = 0.3
    post.classList.add('going')
  }
  const fitLines = (within: HTMLElement, lines: readonly (readonly [string, number])[]): void => {
    for (const [line, right] of lines) {
      const el = within.querySelector<HTMLElement>(line)
      if (!el) continue
      const room = right - el.offsetLeft
      if (el.offsetWidth > room) el.style.fontSize = `${Math.floor(((parseFloat(getComputedStyle(el).fontSize) * room) / el.offsetWidth) * 10) / 10}px`
    }
  }
  let waits = false
  /** How tall the cards of one read stand, all of them. */
  let stands = 0
  const postFrame = (seconds: number): void => {
    if (waits) return
    if (goingFor > 0 && (goingFor -= seconds) <= 0) {
      up = null
      post.innerHTML = ''
      post.classList.remove('going')
    }
    if (!up && queue.length) {
      const note = queue.shift()!
      up = { note, left: note.seconds }
      hurried = false
      if (!note.chain) stands = 0
      else if (!stands) stands = tallest(post, inARead(note, queue).map((n) => n.html), '.run-card')
      post.innerHTML = note.html
      standsAt(post, '.run-card', stands)
      fitLines(post, [['.fb-letter strong', 326], ['.fb-letter .says', 334]])
      note.shown?.()
    }
    if (!up || goingFor > 0) return
    if (up.note.holds?.() === false) return putAway()
    up.left -= seconds
    const bar = post.querySelector<HTMLElement>('.left i')
    if (bar) bar.style.transform = `scaleX(${Math.max(0, up.left / up.note.seconds).toFixed(3)})`
    if (up.left <= 0) putAway()
  }

  return {
    panels: [ask, cash, post, offer, fold],
    right: [cash, offer, post, fold],
    frame(v, seconds) {
      const between = v.between ?? null, sealed = between?.kind === 'sealed' ? between : null
      const party = v.closing ? 'ministry' : v.ask?.party ?? sealed?.party ?? (between?.kind === 'news' ? 'ministry' : null)
      const L = v.closing ? { from: RUN_STRIP.closed, says: RUN_STRIP.closing(v.closing.packing.animals.length) } : sealed ? { from: LETTER[sealed.party].from, says: SEALED.says } : between?.kind === 'none' ? { from: NO_LETTER.from, says: NO_LETTER.best(between.best) } : between?.kind === 'news' ? { from: LETTER.ministry.from, says: '' } : party ? LETTER[party] : { from: v.stampedNow ? LETTER[v.stampedNow.party].from : '', says: '' }
      const tile = v.closing ? `<button class="open list">${esc(PACK_WORDS.open)}</button><div class="date">${dater('ministry')}<b>MONTHS</b><span>${v.closing.monthsLeft}</span></div>` : v.ask ? `<div class="date">${dater(v.ask.party)}<b>BY DAY</b><span>${v.ask.byDay}</span></div>` : sealed ? `<div class="sealed">${envelope(sealed.party)}</div><button class="open">${esc(SEALED.open)}</button>` : v.more ? `<button class="open">${esc(FURTHER_WORDS.open)}</button>` : ''
      const stamped = v.stampedNow ? `<div class="stamped ${v.stampedNow.stamp}">${STAMP[v.stampedNow.stamp]}</div>` : ''
      const s: Strip = v.strip ?? { paper: v.stampedNow?.party ?? party ?? 'founders', mark: v.stampedNow || party ? seal(v.stampedNow?.party ?? party!) : guestsMark, from: L.from, says: L.says, counts: RUN_STRIP.today, byDay: null }
      set(mark, stamped)
      const fresh = set(words, `${stationery(s.paper, true)}<div class="seal">${s.mark}</div><strong>${esc(s.from)}</strong><div class="says${v.shut ? ' shut' : ''}">${esc(v.shut ?? s.says)}</div>` +
        `<div class="guests">${guestsMark}${v.counted}${v.ask ? ` <span>/ ${v.ask.ask}</span>` : ''}<i>${esc(s.counts)}</i></div>${s.byDay === null ? tile : `<div class="date">${dater(s.paper)}<b>BY DAY</b><span>${s.byDay}</span></div>`}`)
      if (fresh) fitLines(words, [['strong', 342], ['.says:not(.shut)', 342]])
      set(cal, calendarSvg(v))
      const n = v.why.ahead
      const sign = n === null || n === 0 ? '' : n > 0 ? `<b class="up">&#9650; ${n} on yesterday</b>` : `<b class="down">&#9660; ${-n} on yesterday</b>`
      set(why, sign || v.why.text ? `<button data-pen="${v.why.pen ?? ''}" data-kind="${v.why.kind ?? ''}">${sign}${sign && v.why.text ? ' · ' : ''}${esc(v.why.text)}${v.why.left === undefined ? '' : `<i style="width:${Math.round(v.why.left * 50) * 2}%"></i>`}</button>` : '')
      const threat = v.threat === null ? '' : `<button class="threat" data-do="threat" aria-label="${esc(THREAT_NAME)}"${v.threatIs ? '' : ` title="${esc(THREAT_IS)}"`}>${threatMeter(Math.round(v.threat * 50) / 50)}</button>`
      const keys = `<div class="keys"><button data-do="pause" class="${v.speed < 0 ? 'on' : ''}" title="${esc(CLOCK_WORDS.pause)}" aria-label="${esc(CLOCK_WORDS.pause)}">${PAUSE}</button>${[0, 1, 2].map((i) => `<button data-do="speed" data-i="${i}" class="${v.speed === i ? 'on' : ''}" title="${esc(CLOCK_WORDS.speeds[i]!)}" aria-label="${esc(CLOCK_WORDS.speeds[i]!)}">${PLAY(i + 1)}</button>`).join('')}</div>`
      const c = v.closing
      const lobby = c?.lobby ? `<div class="act"><button data-do="lobby" ${c.lobby.affordable ? '' : unpaid(c.lobby.priceM)}>${lobbyIcon}${((sure, plain) => (twice.asks('lobby') ? steady(sure, plain) : steady(plain, sure)))(SURE(money(c.lobby.priceM)), `${esc(MOVE_WORDS.lobby)} ${money(c.lobby.priceM)}`)}</button><small>${esc(MOVE_WORDS.lobbyDoes)}</small></div>` : ''
      const move = c?.canMove ? `<div class="act"><button data-do="move">${esc(c.early ? MOVE_WORDS.leave : MOVE_WORDS.move)}</button>${v.landing ? `<small>${esc(v.landing)}</small>` : ''}</div>` : ''
      // The buttons for time stand first and what comes and goes under them: a new row on the bill had pushed them down under his click (day-3, 2026-12-25).
      const pass = c && v.month !== null ? `<div class="act"><button data-do="pass" class="pass">${esc(PASS.button)} &#9656;&#9656;</button></div>` : ''
      const comes = v.comes ? `<div class="bill comes${v.comes.there ? ' there' : ''}" title="${esc(v.comes.title)}"><span>${esc(`Day ${v.comes.day}: ${v.comes.what}`)}</span><b>${esc(v.comes.has)}${v.comes.there && v.comes.has !== '✓' ? ' ✓' : ''}</b></div>` : ''
      const lamps = v.evening &&(v.evening.can || v.evening.says) ? `<div class="act">${v.evening.can ? `<button data-do="evening">${esc(EVENING_WORDS.button)}</button>` : ''}${v.evening.says ? `<small>${esc(v.evening.says)}</small>` : ''}</div>` : ''
      const bye = v.lastDay && (v.lastDay.can || v.lastDay.says) ? `<div class="act">${v.lastDay.can ? `<button data-do="lastDay"${v.lastDay.title ? ' class="plain"' : ''}>${esc(v.lastDay.title ?? LAST_DAY_WORDS.title)}</button>` : ''}${v.lastDay.says ? `<small>${esc(v.lastDay.says)}</small>` : ''}</div>` : ''
      set(cash, `<div class="m${v.cashM < 0 ? ' low' : ''}">${v.cashM < 0 ? '-' : ''}$${Math.abs(v.cashM).toFixed(2)}M</div><div class="t">${esc(TODAY_MONEY(v.inM, v.outM))}</div><div class="now"><b>${esc(v.month === null ? CLOCK_WORDS.day(v.day) : CLOCK_WORDS.monthOf(v.month))}</b><span>${v.speed < 0 ? CLOCK_WORDS.paused : clockText(v.hour)}</span></div>${keys}${pass}${threat}${(v.waits ?? []).map((w) => `<div class="act"><button class="plain waits${w.on ? ' on' : ''}" data-do="waits" data-month="${w.month}">${esc(w.says)}</button></div>`).join('')}${lamps}${lobby}${bye}${move}${(v.bills ?? []).map((b) => `<div class="bill${b.m > v.cashM ? ' bad' : ''}"${b.why ? ` title="${esc(b.why)}"` : ''}><span>${esc(b.what)}</span><b>${esc(BILL_NEXT.m(b.m))}</b></div>`).join('')}${comes}${v.foot ?? ''}`)
      came.hidden = v.came === null
      if (v.came) set(came, `<b>${esc(v.came.m)}</b>${esc(v.came.for)}`)
      // The post is read first: the island's own news lay under a card about buses.
      const o = up || queue.length ? null : v.offer
      offer.hidden = o === null
      if (o) {
        const html = `${o.species ? glyph({ tool: 'pen', species: o.species }) ?? '' : o.kind === 'stone' ? GARDEN_ICON.stone : o.kind === 'host' ? buildIcon('resort') : guestsMark}<p>${o.from ? `<b>${esc(o.from)}</b>` : ''}${esc(o.says)}${o.costs ? `<small>${esc(o.costs)}</small>` : ''}</p><div class="two">${o.sure ? `<span class="again"${twice.asks('yes') ? '' : ' style="visibility:hidden"'}>${esc(CLOCK_WORDS.again)}</span>` : ''}${o.later ? `<button data-do="later">${esc(o.later)}</button>` : ''}<button data-do="no">${esc(o.no)}</button>${o.yes === null ? '' : `<button class="${o.sure ? (twice.asks('yes') ? 'yes asks' : '') : 'yes'}" data-do="yes" ${o.sure ? 'data-asks' : ''}>${o.sure ? (twice.asks('yes') ? steady(esc(o.sure), esc(o.yes)) : steady(esc(o.yes), esc(o.sure))) : esc(o.yes)}</button>`}</div>${o.patient ? '' : LEFT}`
        if (offer.dataset.says !== o.says) { offer.dataset.says = o.says; offered = 0; hurried = false; if (twice.asks('yes')) twice.letGo() }
        set(offer, html)
        offered += seconds
        const bar = offer.querySelector<HTMLElement>('.left i')
        if (bar) bar.style.transform = `scaleX(${(1 - v.today).toFixed(3)})`
      }
      const under = cash.offsetTop + cash.offsetHeight, foot = cash.offsetParent!.clientHeight - CORNER
      /** Under the purse where it fits over the corner's buttons, beside it where it does not. */
      const stand = (el: HTMLElement, top: number): boolean => {
        const beside = top + el.offsetHeight > foot
        el.style.top = `${beside ? STRIP : top}px`
        el.style.right = beside ? `${cash.offsetWidth + 16}px` : ''
        return beside
      }
      if (!fold.hidden) stand(fold, under + 12)
      const aside = o !== null && stand(offer, under + 12)
      postFrame(seconds)
      const top = o && !aside ? offer.offsetTop + offer.offsetHeight + 14 : under + 14
      stand(post, top)
      post.style.setProperty('--room', `calc(100cqh - ${top + 60}px)`)
    },
    post(note) {
      if (note.clears) {
        queue.length = 0
        putAway()
      }
      queue.push(note)
    },
    slows: () => !hurried && ((up !== null && !waits && up.note.slows) || (!offer.hidden && offered < OFFER_SECONDS)),
    hurry() { hurried = true },
    asking: () => !offer.hidden && twice.asks('yes'),
    offers: () => !offer.hidden,
    empty: () => up === null && queue.length === 0,
    waits(on) { waits = on; post.style.display = on ? 'none' : '' },
    folds(who) {
      const all = who && [...who, ...[...(up ? [up.note] : []), ...queue].flatMap((n) => n.from ?? [])]
      fold.hidden = !all?.length
      if (all?.length) set(fold, `${LETTER_ICON}<span><b>${esc(FOLDED.who(all))}</b>${esc(FOLDED.when)}</span>`)
    },
    clears(card) {
      const clip = card ? cutFor(ask.getBoundingClientRect(), card, ask.offsetWidth) : ''
      if (ask.style.clipPath !== clip) ask.style.clipPath = clip
    },
    putAway,
    dispose() {
      for (const el of [style, ask, cash, came, offer, post, fold]) el.remove()
    },
  }
}

// ---------------------------------------------------------------- what the post brings

const LEFT = '<div class="left"><i></i></div>'

/** Whose letter it is: the paper it is on, its seal, its name and what it says. */
export type Sender = Pick<Strip, 'paper' | 'mark' | 'from' | 'says'>
export const partySends = (party: Seal): Sender => ({ paper: party, mark: seal(party), ...LETTER[party] })

/** A party's letter, on art's sheet as the round's letter always was; `per` says what is counted, `grantM` what it pays once its ask is met. */
export function letterNote(L: Sender, guests: number, byDay: number, grantM: number, note: string | null, sections: readonly SectionId[], per: string = PER_DAY): string {
  const long = note !== null
  const act = sections.map((id) => `<div class="sec"><b>s.${id.slice(1)}</b><span>${esc(SECTIONS[id].text)}</span></div>`).join('')
  return `<div class="dp-panel fb-letter${long ? ' tall' : ''}">${stationery(L.paper, long ? 'tall' : false)}<div class="seal">${L.mark}</div><strong>${esc(L.from)}</strong><div class="says">${esc(L.says)}</div>` +
    `${note ? `<div class="note long">${esc(note)}</div>` : ''}` +
    `<div class="guests">${guestsMark}${guests} <em>${esc(per)}</em></div>${grantM > 0 ? `<div class="grant">${esc(PAYS(grantM))}</div>` : ''}<div class="date">${dater(L.paper)}<b>BY DAY</b><span>${byDay}</span></div>${act ? `<div class="secs">${act}</div>` : ''}<button class="go">OK</button>${LEFT}</div>`
}

/** A stamp on a party's sheet: how many came of how many asked, and what follows. */
export function stampNote(L: Sender, stamp: 'met' | 'late' | 'bridge' | 'missed', counted: number, demand: number, under: string): string {
  return `<div class="dp-panel fb-letter">${stationery(L.paper, false)}<div class="seal">${L.mark}</div><strong>${esc(L.from)}</strong><div class="says">${esc(under)}</div>` +
    `<div class="guests" style="font-size:24px">${guestsMark}${counted} <span>/ ${demand}</span></div><div class="stamp ${stamp}">${STAMP[stamp]}</div><button class="go">OK</button>${LEFT}</div>`
}

/** Under a stamp set before its day: what its party would come to see, what that pays, and the two answers. The gold one is what "OK" is, too. */
export const furtherNote = (v: FurtherView): string =>
  `<div class="run-card further"><p>${v.come ? '&ldquo;' : ''}${esc(v.says)}${v.come ? '&rdquo;' : ''}</p><p class="costs">${esc(v.terms)}</p><div class="two">${v.come ? `<button class="plain" data-further="come">${esc(v.come)}</button>` : ''}<button class="${v.come ? '' : 'plain'}" data-further="now">${esc(v.now)}</button></div></div>`
/** They have been, on the evening of the letter's own day: on their own paper's card, what they say and what comes for it. */
export const beenNote = (v: { readonly party: Seal; readonly from: string; readonly says: string; readonly pays: string }): string =>
  `<div class="run-card party"><div class="who">${sealOf(v.party)}<b>${esc(v.from)}</b></div><p>&ldquo;${esc(v.says)}&rdquo;</p><p class="pays">${esc(v.pays)}</p>${LEFT}<button>OK</button></div>`

/** One of the move's own cards (src/game/move), with its print. */
/** `pinned`: a piece of paper that came with it (frontPage.ts), as html. */
export const newsNote = (print: MovePrint, month: number, head: string | null, text: string, pinned = ''): string =>
  `<div class="run-card"><div class="print">${movePicture(print, month)}</div>${pinned}<p>${head ? `<b>${esc(head)}</b>` : ''}${esc(text)}</p>${LEFT}<button>${esc(MOVE_WORDS.goOn)}</button></div>`
