/** Where things are on the page with the bar, and how large. How they look is look.ts's: every colour, type and edge here is one of its values. */

import type { Rect } from '../builder/boxPlace.ts'
import { words } from '../front/words.ts'

/** CSS pixels of the bar, of a tray, and of a window at the most. */
export const BAR_HIGH = 44, TRAY_HIGH = 112
/** And how wide a tile in one is, the longest name with it: "Security station", "Scratching post". */
const TILE_WIDE = 106
/** How wide the arrow at a tray's end is, over whose tiles nothing is read. */
export const MORE_WIDE = 30
/** A tray goes along under the pointer's wheel past this width: with its pages on it, it covers 12 of a hundred at 1280 by 800, and no more. */
const TRAY_WIDE = 1040
export const WINDOW = { wide: 320, high: 420 } as const
/** How high the news is where it lies on the bar. */
export const NEWS_HIGH = 42
/** What the bar takes at the window's foot, with the news where that lies on it, in pixels of the page. */
export const footHigh = (): number => (BAR_HIGH + (innerWidth / words() <= NARROW ? NEWS_HIGH : 0)) * words()
/** How tall a page of the game's may be that stands from the window's top. */
export const pageHigh = (): number => innerHeight - TOP - footHigh() - 8 * words()
/** What a list of the game's that stays open takes at the window's left, in CSS pixels: a card that opens stands beside it (areas/moneyTable.ts). */
export const ASIDE = { wide: 0 }
/** Pixels kept clear at the window's top. */
export const TOP = 8
/** The window without the bar, a tray and its pages, in pixels of the page: where he builds. */
export const roomOver = (): Rect => ({ left: 8 + ASIDE.wide * words(), top: TOP, right: innerWidth - 8, bottom: innerHeight - (BAR_HIGH + TRAY_HIGH + 34) * words() })
/** Under so many pixels of page (the size of the words counted in) the news lies on the bar in place of in it, and then the bar draws closer together. */
export const NARROW = 1180
const NARROWER = 1000
/** Up to so many the month is in its short form, "Nov, year 1", and the signs stand closer: at 1280 the news had two rows of 27 letters, and a third of the lines were cut (the coordinator, 2026-12-29). */
const SHORT_DATE = 1360
/** How wide each part of the bar is, in pixels: each reading has room for its longest, so that no key moves from under the pointer as a number grows. The news has the rest. */
const PART = { sign: 46, closeSign: 43, post: 52, goals: 40, purse: 100, guests: 148, rating: 64, shield: 36, date: 158, shortDate: 100, time: 28, menu: 44 } as const
/** What the news has of a page wider than NARROW. */
export const newsField = (page: number): number =>
  page - 6 * (page <= SHORT_DATE ? PART.closeSign : PART.sign) - PART.post - PART.goals - PART.purse - PART.guests - PART.rating - PART.shield - (page <= SHORT_DATE ? PART.shortDate : PART.date) - 4 * PART.time - PART.menu
/** And what of its field its text has: less the field's own edges, and a face with the gap after it. */
export const newsText = (field: number, face: boolean): number => field - 30 - (face ? 43 : 0)
/** What a button beside the news takes from it, with the gap before it. */
export const NEWS_ACT = 104
/** And how wide it is there at the most. */
export const NEWS_WIDE = 460

export const BAR_CSS = `
.b{position:absolute;inset:0;pointer-events:none!important;user-select:none;-webkit-user-select:none;color:var(--b-ink);font:500 var(--b-size)/1.25 var(--b-type);font-variant-numeric:tabular-nums;z-index:7}
.b button{font:inherit;color:inherit;border:0;padding:0;text-align:inherit;cursor:pointer;border-radius:var(--b-round-key)}
.b svg{display:block;width:100%;height:100%}
.b [hidden]{display:none!important}
.b>*{pointer-events:auto}
.b :focus-visible{outline:2px solid var(--b-ink);outline-offset:-3px}
.b-bar{position:absolute;left:0;right:0;bottom:0;height:${BAR_HIGH}px;display:flex;align-items:stretch;background:var(--b-bar);color:var(--b-bar-ink);box-shadow:var(--b-bar-edge);z-index:3}
.b-bar>.b-key{flex:none;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px;font-size:var(--b-large);font-weight:600;white-space:nowrap}
.b-bar .b-sign{position:relative;width:${PART.sign}px;padding:0}
.b-sign i{width:30px;height:30px;display:block}
.b-sign.asks::after{content:"";position:absolute;right:4px;top:5px;width:9px;height:9px;border-radius:50%;background:var(--b-unread);box-shadow:0 0 0 2px var(--b-bar)}
.b-sign[aria-disabled=true]{cursor:default}.b-sign[aria-disabled=true] i{filter:grayscale(1);opacity:.35}
.b-bar .ic{width:20px;height:20px;flex:none}
.b .way{display:inline-block;width:9px;height:9px;flex:none}.b .way.up{color:var(--b-up)}.b .way.down{color:var(--b-down)}.b .on .way{color:inherit}
.b .low{color:var(--b-down)}
/* The owner's own lines: beside his head, as wide as they need, over the bar. */
.b-owner{position:absolute;bottom:${BAR_HIGH + 10}px;z-index:3;display:flex;align-items:center;gap:12px;box-sizing:border-box;max-width:min(560px,calc(100% - 16px));padding:10px 16px 10px 12px;background:var(--b-paper);color:var(--b-ink);border-radius:var(--b-round);box-shadow:var(--b-shade);cursor:pointer;pointer-events:auto!important;animation:b-says var(--b-comes)}
.b-owner[hidden]{display:none}.b-owner .face{flex:none;width:52px;height:52px;border-radius:50%;overflow:hidden;background:var(--b-face)}.b-owner .face svg{width:100%;height:100%;display:block}.b-owner p{margin:0;font-size:var(--b-large);line-height:1.4}
/* Why not more guests come, and his pens. */
.b .b-short{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:calc(100% - 24px);min-height:30px;margin:4px 12px;padding:3px 10px;font-weight:600}.b button.b-short{background:var(--b-act);color:var(--b-act-ink);box-shadow:var(--b-act-edge)}.b button.b-short:hover{background:var(--b-act-over)}.b-short span:first-child{flex:1}.b .b-short .pr{flex:none;min-width:52px;text-align:right;font-weight:600}.b button.b-short .pr.low{color:inherit;opacity:.7}
.b-pens{margin-top:4px;border-top:1px solid var(--b-rule)}.b .b-pen{display:grid;grid-template-columns:24px 1fr auto 36px 22px;align-items:center;gap:0 8px;box-sizing:border-box;width:100%;min-height:28px;padding:2px 12px!important}.b-pen i{display:block;width:24px;height:22px}.b-pen i:last-child{width:20px;height:20px}.b-pen b{text-align:right;font-weight:600}
/* A line of which more is known in a moment: the longest it may say lies under it unseen, so that it has its height from the first picture on. */
.b-room{display:grid}.b-room>*,.b-room::before{grid-area:1/1;align-self:start}.b-room::before{content:attr(data-room);visibility:hidden}
.b-news{flex:1;min-width:0;display:flex;align-items:center;padding:0 12px 0 16px;overflow:hidden}
.b-news button{background:none;display:flex;align-items:center;gap:9px;min-width:0;max-width:100%;cursor:default;animation:b-says var(--b-comes)}.b-news.alarm button{animation:none}
.b-win p.goes{cursor:pointer;text-decoration:underline;text-decoration-color:var(--b-faint);text-underline-offset:3px}.b-news button.goes{cursor:pointer}.b-news button.goes:hover p{text-decoration:underline;text-underline-offset:3px}
.b-news .face{flex:none;width:34px;height:34px;border-radius:50%;overflow:hidden;background:var(--b-face)}
.b-news p{margin:0;line-height:17px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.b-news.alarm{background:var(--b-alarm);color:var(--b-alarm-ink)}.b-news.alarm p{font-weight:700}.b .b-news.warns{background:#f2b01e;color:#1d1300}.b .b-alarm.warns{background:#f2b01e;color:#1d1300;border-color:#1d1300}
@keyframes b-says{from{transform:translateY(60%);opacity:0}}
.b-goal{display:grid;gap:2px}.b-goal b{font-weight:600;line-height:17px}.b-goal small{font-size:var(--b-small);font-weight:500;color:var(--b-bar-dim);margin-left:4px}.b-bar .on small{color:inherit}
.b-goal .run,.b-win .run{display:block;height:6px;background:var(--b-rule)}.b-goal .run i,.b-win .run i{display:block;height:100%;background:var(--b-goal)}
.b-purse-is{display:grid;justify-items:center;line-height:17px}.b-purse-is b{font-weight:600}.b-purse-is small{font-size:var(--b-small);font-weight:600;line-height:14px}.b-purse-is .up{color:var(--b-up)}.b-purse-is .down{color:var(--b-down)}.b-bar .on .b-purse-is :is(small,b){color:inherit}
.b-bar .b-guests{position:relative}.b-weight{display:block;height:4px;background:var(--b-alarm)}.b-bar .b-weight{position:absolute;left:0;bottom:0}.b-win .run.weight{height:6px}.b-win .run.weight .b-weight{height:100%;background:var(--b-alarm)}
.b-bar .post{position:relative;padding:0 14px 0 9px}
.b-bar .post em{position:absolute;left:21px;top:5px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:var(--b-unread);color:var(--b-unread-ink);font:700 12px/17px var(--b-type);text-align:center}
.b-bar .danger-2{color:var(--b-restless)}.b-bar .danger-3{color:var(--b-low);animation:b-beat .8s steps(2,jump-none) infinite}
@keyframes b-beat{to{background:var(--b-beat)}}
.b-date{display:flex;align-items:center;padding:0 9px;font-weight:600;font-size:var(--b-large);white-space:nowrap}.b-date :is(.short,.least){display:none}
.b-bar .b-time{width:${PART.time}px;padding:0}.b-bar .b-time .ic{width:18px;height:18px}
/* The month runs to its end at once: the key of it beats till it is there. */
.b-bar .b-time.runs{animation:b-runs .5s steps(2,jump-none) infinite}@keyframes b-runs{to{opacity:.55}}
.b-bar .menu{width:${PART.menu}px;padding:0}
.b-bar .b-goals{width:${PART.goals}px}
.b-bar .b-purse{width:${PART.purse}px}.b-bar .b-guests{width:${PART.guests}px}.b-bar .b-rating{width:${PART.rating}px}.b-bar .b-shield{width:${PART.shield}px}.b-bar .b-date{width:${PART.date}px;box-sizing:border-box;justify-content:center}.b-bar .post{width:${PART.post}px}
.b-bar .none{visibility:hidden}

/* The tray: over the bar at the left, from the sign that was pressed. Its pages, where it has more than one, stand on its edge. */
.b-tray{position:absolute;left:0;bottom:${BAR_HIGH}px;height:${TRAY_HIGH}px;max-width:min(100%,${TRAY_WIDE}px);box-sizing:border-box;display:flex;background:var(--b-tray);border-top:var(--b-tray-edge) solid var(--hue);box-shadow:var(--b-shade);z-index:2;animation:b-rise var(--b-comes);overflow:auto hidden;scrollbar-width:thin}
@keyframes b-rise{from{transform:translateY(100%)}}
.b .b-tile{flex:none;width:${TILE_WIDE}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;text-align:center;border-radius:var(--b-round-tile)!important}
.b-tile i{width:52px;height:50px;display:block}
.b-tile b{font-weight:600;line-height:16px;max-width:${TILE_WIDE - 6}px}.b-tile span{color:var(--b-dim)}.b-tile.on span{color:inherit}
.b-tile[aria-disabled=true]{cursor:default;color:var(--b-dim)}.b-tile[aria-disabled=true] i{filter:grayscale(1);opacity:.4}
.b-beside{align-self:center;max-width:300px;margin:0;padding:0 16px 0 12px;color:var(--b-tray-ink)}
.b-win p.up{color:var(--b-good)}.b-win p .way{display:inline-block}
.b-pages{position:absolute;left:0;bottom:${BAR_HIGH + TRAY_HIGH}px;display:flex;z-index:2}
.b-pages button{padding:0 12px;height:26px;background:var(--b-sunk);box-shadow:inset 0 0 0 .5px var(--b-edge);font-weight:600;color:var(--b-dim)}
.b-pages button.on{background:var(--hue);color:var(--b-on-ink)}
/* When he goes to walk (R444), over its sign: no tray lies under them. */
.b-hours{--hue:var(--b-ink);bottom:${BAR_HIGH}px}.b-hours button{height:34px;padding:0 14px}

.b .b-more{position:absolute;bottom:${BAR_HIGH}px;left:0;height:${TRAY_HIGH - 4}px;width:${MORE_WIDE}px;display:grid;place-items:center;background:var(--b-tray);color:var(--b-tray-ink);box-shadow:-10px 0 12px -4px var(--b-tray);z-index:3}.b .b-more.back{box-shadow:10px 0 12px -4px var(--b-tray)}.b .b-more.back .ic{scale:-1 1}.b-more .ic{width:18px;height:18px}

/* One window at a time, over the reading it is of. */
.b-win{position:absolute;width:${WINDOW.wide}px;max-height:min(${WINDOW.high + 50}px,calc(100cqh - ${BAR_HIGH + 20}px));bottom:${BAR_HIGH + 11}px;display:flex;flex-direction:column;background:var(--b-paper);border-radius:var(--b-round);box-shadow:var(--b-shade);z-index:4;animation:b-opens var(--b-comes)}
.b-win .in{color:var(--b-ink)}
@keyframes b-opens{from{transform:translateY(10px);opacity:0}}
.b-win header{flex:none;display:flex;align-items:center;gap:10px;height:36px;padding-left:12px;background:var(--b-head);color:var(--b-head-ink);cursor:grab;touch-action:none}.b-win header:active{cursor:grabbing}
.b-win .hold{flex:1;height:10px;background:var(--b-hold)}
.b-win .nib{position:absolute;top:100%;width:18px;height:10px;overflow:hidden;background:none}
.b-win .nib::before{content:"";position:absolute;left:3px;top:-7px;width:12px;height:12px;background:var(--b-paper);transform:rotate(45deg);box-shadow:0 0 0 1px var(--b-edge)}
.b-win h2{margin:0;font:700 var(--b-title)/1.2 var(--b-type)}
.b-win header button{width:36px;height:36px;display:grid;place-items:center}.b-win header .ic{width:13px;height:13px}
/* Where there is more than it shows it ends between two lines, with an arrow (wholeLines.ts). */
.b-win .in{overflow:auto;scrollbar-width:thin;padding:4px 0 8px;border-radius:inherit;background:var(--b-paper)}
.b-win .figure{padding:6px 12px 2px;font-size:var(--b-figure);font-weight:700;line-height:1.15}
.b-win .row{display:flex;align-items:center;gap:8px;min-height:25px;padding:0 12px}.b-win .row>span:first-child{flex:1;color:var(--b-dim)}.b-win .row b{font-weight:600}
.b-win .run{margin:4px 12px 6px;height:9px}
/* What is to be pressed at a window's foot stays in sight, however long the page above it is. */
.b-win .foot{position:sticky;bottom:0;margin-bottom:-8px;background:var(--b-paper);border-top:1px solid var(--b-rule);z-index:1}.b-win .in>.foot{padding-bottom:10px}
/* Not hidden: the Tab key comes to it still, and the list goes along till it is whole. */
.half{opacity:0;pointer-events:none}
.b-win p{margin:4px 12px}.b-win .rows{padding:4px 12px 0}
.b .b-news .b-act{flex:none;display:block;width:${NEWS_ACT - 8}px;margin-left:8px;min-height:36px;padding:2px 6px!important;line-height:16px;text-align:center;white-space:normal;cursor:pointer}
.b-win .acts{display:flex;flex-wrap:wrap;gap:7px;padding:6px 12px}
.b-act{min-height:32px;padding:4px 12px!important;font-weight:600!important}
.b-act{background:var(--b-act)!important;color:var(--b-act-ink)!important;box-shadow:var(--b-act-edge)}.b-act:hover{background:var(--b-act-over)!important}
.b-act.on{font-weight:700!important;background:var(--b-act-on)!important;color:var(--b-act-on-ink)!important;box-shadow:var(--b-act-on-edge)}
.b-letter{border-top:1px solid var(--b-rule);position:relative}.b-letter:first-child{border-top:0}
.b-letter>.b-key{display:grid;grid-template-columns:32px 1fr auto;gap:0 10px;width:100%;padding:8px 12px 8px 14px!important;text-align:left}
.b-letter .pic{width:32px;height:30px;grid-row:1/3}.b-letter .pic svg,.b-letter .pic img{width:100%;height:100%;object-fit:contain}
.b-letter h3{margin:0;font:700 var(--b-size)/17px var(--b-type)}.b-letter.old h3{font-weight:500;color:var(--b-dim)}
.b-letter .pays{grid-row:1;grid-column:3;color:var(--b-dim);white-space:nowrap}
.b-letter .says{grid-column:2/4;line-height:17px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}/* One that leads somewhere is never unfolded: what it says stands whole (2027-01-01: cut short before what a visit pays). */
.b-letter:is(.open,.goes) .says{display:block}
.b-letter .bare{grid-row:1/3;grid-column:2;align-self:center}
.b-letter.new::before{content:"";position:absolute;left:4px;top:14px;width:7px;height:7px;border-radius:50%;background:var(--b-unread)}
.b-letter .whole{padding:0 12px 4px 56px}.b-letter .whole img{max-width:100%;display:block}
.b-letter .acts{padding-left:56px}
/* The three books are pages of one window; a month is a key with its bars on it. */
.b-leaves{flex:none;display:grid;grid-template-columns:repeat(3,1fr);background:var(--b-sunk);box-shadow:inset 0 -1px 0 var(--b-rule)}
.b .b-leaves .b-key{height:28px;text-align:center;font-weight:600;color:var(--b-dim);background:none;box-shadow:none;border-radius:0}.b .b-leaves .b-key.on{background:var(--b-paper);color:var(--b-ink);box-shadow:inset 0 3px 0 var(--b-act-on)}
.b-chart{position:relative;display:flex;align-items:stretch;height:104px;margin:6px 10px 4px;border-bottom:0}
.b .b-chart .b-key{position:relative;flex:1 1 0;max-width:40px;display:flex;align-items:flex-end;justify-content:center;gap:1px;padding:0 1px 18px;background:none;box-shadow:inset 0 -18px 0 -17px var(--b-ink);border-radius:0}.b .b-chart .b-key:hover{background:var(--b-sunk)}.b .b-chart .b-key.on{background:var(--b-sunk);color:inherit}
.b-chart i{display:block;width:9px;min-height:1px;background:var(--b-in)}.b-chart i.gone{width:6px;background:var(--b-out)}.b-chart i.of{width:16px;background:var(--b-ink)}
.b-chart .b-key>span{position:absolute;left:0;right:0;bottom:1px;text-align:center;font-size:var(--b-small);color:var(--b-dim)}.b-chart .b-key.on>span{color:var(--b-ink);font-weight:700}
.b-chart em{position:absolute;left:0;right:0;height:0;border-top:2px dashed var(--b-act-on);pointer-events:none}
.b-sides{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;padding:2px 12px 8px}.b-sides h3{display:flex;margin:4px 0 2px;font:700 var(--b-size)/1.3 var(--b-type)}.b-sides h3 b{margin-left:auto}
.b-sides h3::before{content:"";align-self:center;width:9px;height:9px;margin-right:6px;background:var(--b-in)}.b-sides h3.gone::before{background:var(--b-out)}
.b-sides p{display:flex;gap:8px;margin:0;line-height:20px}.b-sides p span{flex:1;color:var(--b-dim)}
.b .b-goalrow{display:grid;grid-template-columns:32px 1fr auto;gap:0 10px;width:100%;padding:8px 12px!important;text-align:left;border-top:1px solid var(--b-rule)!important;border-radius:0!important}.b-goalrow .pic{grid-row:1/3;width:32px;height:30px}.b-goalrow .pic :is(svg,img){width:100%;height:100%;object-fit:contain}
.b .b-goalrow.b-key:hover{background:var(--b-sunk);color:inherit}.b-goalrow .who{font-weight:700}.b-goalrow .pays{color:var(--b-dim)}.b-goalrow .says{grid-column:2/4}.b-goalrow .run{grid-column:2/4;margin:4px 0 0}
/* What is agreed: below what is open, and nothing in it is a key. */
.b .b-agreed{margin:0;padding:12px 12px 2px;border-top:1px solid var(--b-rule);font:700 var(--b-small)/1.3 var(--b-type);color:var(--b-dim)}.b div.b-goalrow{box-sizing:border-box}.b .b-agreed+.b-goalrow{border-top:0!important}.b div.b-goalrow .who{font-weight:500;color:var(--b-dim)}
.b .b-letter~.b-goalrow{padding-left:14px!important}.b-win :is(.b-letter,.b-goalrow)+.foot{margin-top:8px}
.b-list button{display:flex;align-items:center;gap:10px;width:100%;height:34px;padding:0 12px;font-weight:600}.b-list span{margin-left:auto;color:var(--b-dim);font-weight:500}

.b-tip{position:absolute;max-width:300px;padding:4px 9px 5px;background:var(--b-tip);color:var(--b-tip-ink);border-radius:var(--b-round-key);font-weight:600;pointer-events:none!important;z-index:9}
/* The one that goes for its fence: its own sign over its pen, red and shaking. The only thing that comes over the park by itself. */
.b-alarm{position:absolute;transform:translate(-50%,-100%);z-index:1;pointer-events:none!important;padding:5px 12px;background:var(--b-alarm);color:var(--b-alarm-ink);font:var(--b-sign-type);font-size:20px;line-height:24px;letter-spacing:.03em;text-transform:uppercase;border:2px solid var(--b-alarm-ink);animation:b-shake .42s linear infinite}
@keyframes b-shake{0%,100%{transform:translate(-50%,-100%) rotate(-3deg) translateX(-2px)}50%{transform:translate(-50%,-100%) rotate(3deg) translateX(2px)}}

/* The game's own list as a tray, till one is drawn for both halves; and what the bar has taken the place of. */
.with-bar .fb-pal,.with-bar .ar .tools{top:auto!important;left:0;bottom:${BAR_HIGH}px;width:auto;max-width:min(100%,${TRAY_WIDE}px);height:${TRAY_HIGH}px;max-height:none!important;box-sizing:border-box;padding:0 6px;flex-direction:row;align-items:stretch;gap:0;overflow:auto hidden;scrollbar-width:thin;background:var(--b-tray);color:var(--b-tray-ink);font-family:var(--b-type);border:0;border-top:var(--b-tray-edge) solid var(--hue);border-radius:0;box-shadow:var(--b-shade);z-index:6}
.with-bar:not([data-tray=list]) .fb-pal,.with-bar:not([data-tray=list]) .ar .tools{display:none!important}
.with-bar .fb-tabs,.with-bar .ar .tabs,.with-bar .corner,.with-bar .run-float,.with-bar .ar .float:not(.back){display:none!important}
/* Each sign has its own row: what gives every tile its size below is the stronger rule, and both signs had shown all of it (a newcomer, 2027-01-02). */
.with-bar[data-page=animals] .fb-pal [data-sort=house],.with-bar[data-page=houses] .fb-pal [data-sort=pen]{display:none!important}
.with-bar .fb-pal .dp-tiles,.with-bar .fb-pal .dp-tiles.small,.with-bar .ar .tools .gd,.with-bar .ar .tools .rd,.with-bar .ar .tools .crates{display:flex;flex-direction:row;flex-wrap:nowrap;gap:0}
/* Every tile has one size and the same rows, whatever stands on it: its picture, its name, its price, and two lines for what it cannot do now, which are there when they are empty (the look from outside, 2026-12-31: the picture shrank from 42 pixels to 22 as soon as one said "No room here."). */
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)){position:relative;flex:none;width:${TILE_WIDE}px;min-width:0;max-width:none;min-height:0;height:100%;box-sizing:border-box;display:grid;grid-template:31px 17px 14px 13px 14px/100%;align-content:start;align-items:center;justify-items:center;gap:0;padding:15px 3px 0!important;text-align:center;font:500 var(--b-small)/14px var(--b-type);color:inherit;background:none;border:0;border-radius:0;box-shadow:none;animation:none}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))>:is(svg,.ic){grid-row:1;width:42px;height:31px;flex:none}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))>span:not(.pr),.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) :is(.nm,.sub,small.says){display:contents!important}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))>span:not(.pr){font:600 14px/17px var(--b-type)}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) .nm>b,.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))>b{grid-row:2;font-weight:600;font-size:14px;line-height:17px;white-space:nowrap}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) .pr{grid-row:3;display:block;margin:0;color:var(--b-dim);font:500 var(--b-small)/14px var(--b-type);letter-spacing:0;white-space:nowrap}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) small.says{font:500 12px/13px var(--b-type)}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) small.says:not(:has(i,.leads)){display:block!important;grid-row:4;white-space:nowrap}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) small.says>i{grid-row:4;font-style:normal}.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) small.says .leads{grid-row:5;margin:0!important}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))::after{grid-row:4}.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))[data-in]::after{grid-row:5}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))[data-in]:is([data-dear],[data-needs]) small.says>i{display:none}.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))[data-in]:is([data-dear],[data-needs]) small.says .leads{grid-row:4}
/* Why a gray one cannot be had stands on it, in the place of its price (56 of the strangers' pictures, 2026-12-29: "gray, and it does not say why"); and two prices with their month there too. */
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)) :is(.no-room,small.bad,.pr.half){grid-row:3/6;align-self:start;display:block!important;font:500 12px/13px var(--b-type)!important;color:inherit;opacity:1;white-space:normal}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)):has(.no-room) .sub,.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)):has(small.bad) .pr{display:none!important}
/* What is new, at the tile's upper corner and within it: over its edge the tray had cut it to a sliver. */
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do))>em{position:absolute;right:4px;top:3px;padding:1px 5px 0;background:var(--b-sign-gold);color:var(--b-ink);font:var(--b-sign-type);font-size:11px;line-height:13px;letter-spacing:.04em;text-transform:uppercase}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)):hover{background:var(--b-sunk)}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)).on{background:var(--hue);color:var(--b-on-ink)}.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)).on .pr{color:inherit}.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)).on::after{color:inherit}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)).wanted{box-shadow:inset 0 0 0 2px var(--hue)}
.with-bar .fb-pal .turn{position:static;flex:none;margin:0;height:100%;box-sizing:border-box;background:none;border:0;border-left:1px solid var(--b-rule);border-radius:0;justify-content:center}
/* What stands beside the tiles goes on in columns, from the top down and then to the right: in a tray nothing is longer than the tray is high (the coaster's was cut at its top and at its foot, 2026-12-31). */
.with-bar .fb-pal .under,.with-bar .ar .tools :is(.foot,.beneath,.crated){position:static;flex:none;margin:0;height:100%;box-sizing:border-box;padding:5px 12px;background:none;border:0;border-left:1px solid var(--b-rule);border-radius:0;display:inline-flex;writing-mode:vertical-lr;flex-flow:row wrap;align-content:flex-start;align-items:stretch;justify-content:center;gap:4px 14px;font:500 var(--b-small)/1.25 var(--b-type)}
.with-bar :is(.fb-pal .under,.ar .tools :is(.foot,.beneath,.crated))>*{writing-mode:horizontal-tb;flex:none;box-sizing:border-box;max-width:236px;width:auto;margin:0;align-self:auto}
.with-bar :is(.fb-pal .under,.ar .tools :is(.foot,.beneath)) button:not(.ink,.tin){min-height:28px;padding:3px 10px;border:0;border-radius:var(--b-round-key);background:var(--b-act);color:var(--b-act-ink);box-shadow:var(--b-act-edge);font:600 var(--b-small)/1.2 var(--b-type)}
.with-bar :is(.fb-pal .under,.ar .tools :is(.foot,.beneath)) button:not(.ink,.tin,:disabled):hover{background:var(--b-act-over)}
.with-bar :is(.fb-pal .under,.ar .tools :is(.foot,.beneath)) button.on:not(.ink,.tin){background:var(--b-act-on);color:var(--b-act-on-ink);box-shadow:var(--b-act-on-edge)}
.with-bar :is(.fb-pal .under,.ar .tools :is(.foot,.beneath)) .fb-line-next button:disabled:not(.ink){background:none;box-shadow:none;opacity:1;cursor:default}.with-bar .fb-line-next kbd{font:600 12px/1.2 var(--b-type);border-width:1px;border-radius:0}.with-bar .fb-line-next small{font:500 12px/1.2 var(--b-type);color:inherit;opacity:.8}
.with-bar .ar .tools .tile small:not(.bad,.says),.with-bar .ar .tools .tile br{display:none!important}
/* One rule for all that he cannot have now: its picture is grey, its name set back and still read, whether it is the money or the room (three rules had made one tray look half switched off). */
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)):is(:has(.no-room,.bad),.roomless,.poor,[data-dear],[data-needs]):not(.on){color:var(--b-dim)!important;opacity:1}
.with-bar :is(.fb-pal,.ar .tools) :is(.dp-tile,.tile:not(.do)):is(:has(.no-room,.bad),.roomless,.poor,[data-dear],[data-needs]):not(.on)>:is(svg,.ic){filter:grayscale(1);opacity:.6}
/* The word of a group stands over it, at its beginning: it takes no room of its own, and the tiles leave a line free for it. */
.with-bar .ar .tools>.sub{flex:none;align-self:flex-start;position:relative;z-index:1;width:0;height:0;margin:0;padding:0;border:0;overflow:visible;white-space:nowrap;text-indent:8px;font:600 12px/16px var(--b-type);color:var(--b-dim)}
/* A heading within a list stands on its edge, before what it is of. */
.with-bar .fb-pal .dp-tiles>i,.with-bar .ar .tools .gd>i,.with-bar .ar .tools .rd>i{flex:none;align-self:flex-start;position:relative;z-index:1;width:0;height:0;margin:0;padding:0;border:0;overflow:visible;white-space:nowrap;text-indent:8px;font:600 12px/16px var(--b-type)!important;color:var(--b-dim)}
.with-bar :is(.dp-tiles,.gd,.rd)>i:not(:first-child)+*,.with-bar .ar .tools>.sub:not(:first-child)+*{border-left:1px solid var(--b-rule)!important}
.with-bar .ar .tools{width:max-content}.with-bar .ar .tools>*{flex:none}
/* The two answers under a heading leave its line free as the tiles do: the red one had lain over "Rooms and planes" (2026-12-29). */
.with-bar .ar .tools .beds{box-sizing:border-box;height:100%;padding:21px 8px 8px}
/* A row that does something and has no picture is a button: as bare words in their cell two of them were read and never pressed (60, 63 of the strangers' pictures, 2026-12-29). */
.with-bar .ar .tools .tile.do{align-self:center;height:auto;max-width:150px;margin:0 10px;padding:7px 12px!important;border:0!important;border-radius:var(--b-round-key);background:var(--b-act);color:var(--b-act-ink);box-shadow:var(--b-act-edge);font-weight:600}.with-bar .ar .tools .tile.do:hover{background:var(--b-act-over)}
/* The young, two by two and one by one: a row of the old list is a tile as wide as its words. */
.with-bar .ar .tools :is(.brood,.lets){flex:none;width:auto;min-height:0;height:100%;padding:4px 10px;background:none;border:0;border-radius:0;box-shadow:none;color:inherit;font:600 var(--b-size)/1.2 var(--b-type)}
.with-bar .ar .tools .brood{max-width:230px}.with-bar .ar .tools .brood span{white-space:normal}.with-bar .ar .tools .brood small{font-size:13px;font-weight:500}
.with-bar .ar .tools :is(.brood,.lets):hover{background:var(--b-sunk)}.with-bar .ar .tools .lets{color:var(--b-dim);text-decoration:underline;text-underline-offset:3px}
.with-bar .ar .tools .couple{gap:0;height:100%;border-right:1px solid var(--b-rule)}.with-bar .ar .tools .brood.gone{border:0;width:0;padding:0}
.with-bar .ar .tools .brood.todo{box-shadow:inset 0 0 0 2px var(--hue)}.with-bar .ar .tools .grow{border-radius:0;background:var(--b-rule)}.with-bar .ar .tools .grow i{background:var(--b-goal)}
.with-bar .ar .tools>.dim{align-self:center;max-width:220px;padding:0 10px}
.with-bar .ar .tools>.sub small,.with-bar .fb-pal .none-fits{display:none}
.with-bar .ar .just{top:auto!important;bottom:${BAR_HIGH + TRAY_HIGH + 34}px;left:8px}
/* Near and far. */
.with-bar[data-far] .run-said,.with-bar[data-far] .run-thought,.with-bar[data-far] .line-board:not(.plan),.with-bar[data-far] .gd-plates div:not(.bare):not(.at),.with-bar[data-far] .ar .chip:not(.lost):not(.eggs):not(.here):not(.warn){display:none!important}
/* From over the whole island each zone has its bare name while "Show names" is on (R469), the one under the pointer its card, and only what needs him wears a mark. */
.with-bar .ar .area:not(.at){pointer-events:none}.with-bar .ar .area:not(.at,.plain){opacity:0}.with-bar .ar .area .ours,.with-bar .ar .area>button,.with-bar .ar .area .about{display:none}

@container page (max-width:${SHORT_DATE}px){.b-bar .b-sign{width:${PART.closeSign}px}.b-bar .b-date{width:${PART.shortDate}px;padding:0 4px;font-size:var(--b-size)}.b-date .short{display:inline}.b-date .long{display:none}}
@container page (max-width:${NARROW}px){
  .b-news{position:absolute;left:0;bottom:${BAR_HIGH}px;max-width:${NEWS_WIDE}px;height:${NEWS_HIGH}px;padding:0 12px 0 8px;background:var(--b-bar);color:var(--b-bar-ink);box-shadow:var(--b-shade)}
  .b-news.alarm{background:var(--b-alarm);color:var(--b-alarm-ink)}
  .b-news:empty{display:none}
  /* A window stands on the news there, and not on its words. */
  .b-win{bottom:${BAR_HIGH + NEWS_HIGH + 8}px;max-height:min(${WINDOW.high + 50}px,calc(100cqh - ${BAR_HIGH + NEWS_HIGH + 16}px))}.b-win .nib{display:none}
  .b-bar .gap{flex:1}
  /* Out of a tray's way, whose reasons stand over its tiles. */
  [data-tray=list] .b-news,[data-tray=own] .b-news{left:auto;right:0;bottom:${BAR_HIGH + TRAY_HIGH}px}
}
@container page (max-width:${NARROWER}px){
  .b-bar .b-sign{width:36px}.b-sign i{width:25px;height:25px}
  .b-bar>.b-key{padding:0 6px;gap:4px}.b-goal small{display:none}
  .b-bar .b-goals{width:32px}.b-bar .b-purse{width:82px}.b-bar .b-guests{width:92px}.b-bar .b-rating{width:56px}.b-bar .b-shield{width:32px}.b-bar .post{width:44px}
  .b-bar .b-date{width:82px;padding:0 5px;font-size:var(--b-large)}.b-date .short{display:none}.b-date .least{display:inline}
  .b-bar .b-time{width:23px}.b-bar .menu{width:36px}
}
@media (prefers-reduced-motion:reduce){.b *{animation-duration:.01s!important}.b-alarm{animation:none!important}}
`
