/**
 * B, by Astra: the control desk of a rich man's resort in 1988. A petrol instrument strip, pale enamel keys, an amber lamp under whatever is pressed. The tray is its
 * drawer, a window an instrument taken out of it: a dark head, a light face. Its page is notes/design/round-15/bar/astra; its type there, Avenir Next, comes only with
 * Macs, and Nunito Sans (open licence, beside its file) stands for it here.
 */
import type { Look } from './look.ts'

const INK = '#103347', RAIL = '#113747', SEAM = '#071f2d', LAMP = 'linear-gradient(#ffd56b,#ffb62f 76%,#ff9a1e)', LIT = 'inset 0 1px #fff3b5,inset 0 -2px #cc6610,0 0 0 1px #70390066'
const METAL = 'linear-gradient(#f8fcf4,#dce6e2 82%,#cedbd9)', RIM = 'inset 0 1px #fff,inset 1px 0 #ffffff85,inset 0 -2px #96acaf,0 1px 1px #001a257a'
const STEEL = 'linear-gradient(#427081,#254a5c)', STEEL_RIM = 'inset 0 1px #72949c,inset 0 -2px #0c2432,0 1px 1px #041a24', AMBER = '#ffb329'
const one = (art: string): string => `<svg viewBox="0 0 32 32" aria-hidden="true">${art}</svg>`

export const LOOK_B: Look = {
  values: {
    bar: 'linear-gradient(#62838a 0 1px,#234e5c 1px,#153c4c 48%,#0d2c3e)', 'bar-ink': '#ffffff', 'bar-dim': '#c0d8db', 'bar-edge': '0 -1px 0 #0b2532,0 -3px 9px #0e273948,inset 0 -2px #071f2e',
    tray: RAIL, 'tray-ink': '#f0f7f4', 'tray-edge': '1px',
    head: RAIL, 'head-ink': '#ffffff', 'head-over': '#346170', hold: 'repeating-linear-gradient(0deg,#416673 0 1px,#092736 1px 2px,transparent 2px 4px)',
    paper: '#f3f6f2', sunk: '#dee7e8', rule: '#c5d1cf', edge: '#092433',
    ink: INK, dim: '#456470', faint: '#a9bcc0',
    on: '#346170', 'on-ink': '#ffffff',
    up: '#61ead2', down: '#ff9060', good: '#007866', low: '#b5411f', in: '#18a994', out: '#ff7836',
    act: METAL, 'act-ink': INK, 'act-edge': RIM, 'act-over': '#fff1bb', 'act-on': LAMP, 'act-on-ink': SEAM, 'act-on-edge': LIT,
    alarm: 'linear-gradient(100deg,#a62231,#741d2b 265px,#4d1d2c)', 'alarm-ink': '#ffffff', beat: '#e32d31', restless: AMBER,
    goal: AMBER, unread: '#ffbf3f', 'unread-ink': SEAM, face: '#ffd374',
    tip: '#082938', 'tip-ink': '#ffffff',
    sign: '#082938', 'sign-ink': '#ffffff', 'sign-gold': '#ffbf3f', 'sign-type': '700 14px/18px "Nunito Sans",system-ui,sans-serif',
    type: '"Nunito Sans",system-ui,sans-serif', size: '14px', large: '17px', small: '13px', title: '18px', figure: '24px',
    round: '7px', 'round-key': '4px', 'round-tile': '4px', shade: '0 0 0 1px #092433,0 2px 0 1px #092433,0 8px 20px #09223655', 'shade-near': '0 0 0 1px #092433,0 2px 0 1px #092433',
    comes: '.16s cubic-bezier(.2,.85,.25,1)', goes: '.1s ease-in', answers: '.095s',
  },
  hues: { land: AMBER, animals: AMBER, houses: AMBER, rides: AMBER, garden: AMBER, evenings: AMBER },
  css: `
@font-face{font-family:"Nunito Sans";font-weight:200 1000;font-display:swap;src:url(./type/nunito-sans.woff2)}
.b-key{background:none;transition:filter var(--b-answers),background var(--b-answers),transform var(--b-answers)}
.b-key:hover{background:#346170}
.b-key:active{transform:translateY(1px)}
.b-key.on{background:var(--b-on);color:var(--b-on-ink);box-shadow:inset 0 -3px ${AMBER}}
.b-bar .b-sign,.b-tile{background:${METAL};color:${INK};box-shadow:${RIM}}
.b-bar .b-sign{margin:5px 1.5px;height:34px;width:43px}
.b-sign:hover,.b-tile:hover{background:${METAL};filter:brightness(1.07)}
.b-bar .b-sign.on,.b-tile.on{background:${LAMP};box-shadow:${LIT};color:${SEAM}}
.b-sign.on::before{content:"";position:absolute;left:50%;top:-9px;translate:-50%;border:5px solid transparent;border-bottom:0;border-top:6px solid ${AMBER}}
@container page (max-width:1360px){.b-bar .b-sign{width:40px}}
.b-news{margin:5px 7px;background:#0a2c3a;box-shadow:inset 0 1px 3px #061b2e91,0 1px #59808a80;border-radius:4px}
.b-bar .post{margin:5px 2px;height:34px;background:#255163;box-shadow:inset 0 1px #60808b,inset 0 -2px #0b2532}
.b-bar .b-rating .ic{color:#ffbd32}.b-bar .danger-1{color:#4fd9c0}
.b-bar .danger-3{color:#fff;background:#e32d31}
.b-bar .b-time,.b-bar .menu{margin:5px 1px;height:34px;color:#f2f9f5;background:${STEEL};box-shadow:${STEEL_RIM}}.b-bar .b-time{width:26px}
.b-bar .b-time.on,.b-bar .menu.on{background:${LAMP};box-shadow:${LIT};color:${SEAM}}
.b-tray{padding:6px;gap:4px;border-top-color:#74979f}.b .b-tile{width:100px}.b-tile span{color:#006359;font-weight:700}
.b-tile[aria-disabled=true]{background:#b6c6c9;box-shadow:inset 0 2px #0002}
.b-pages button{background:${STEEL};color:#d0e7e6;border-radius:4px 4px 0 0}.b-pages button.on{background:${LAMP};color:${SEAM}}
.b-win{padding:0 4px 4px;background:${RAIL}}.b-win .in{border-radius:4px;box-shadow:0 0 0 1px #082938}.b-win header .b-key{background:${STEEL};box-shadow:${STEEL_RIM};width:29px;height:28px;margin-right:4px}
.b-win .nib{display:none}.b-win .way.up,.b-win .up{color:#007866}.b-win .way.down,.b-win .low{color:#b5411f}
.b-letter>.b-key.b-key{background:none;box-shadow:none}.b-letter>.b-key:hover{background:#fffae6}
.b-letter .pays{color:#007866;font-weight:700}
.b-list .b-key{color:${INK}}.b-list .b-key:hover{background:#dee7e8}
.b-alarm{background:#de1d29;border-radius:4px}
.with-bar .fb-pal .dp-tile,.with-bar .ar .tools .dp-tile,.with-bar .ar .tools .tile{height:auto;margin:6px 2px;border-radius:4px;background:${METAL};color:${INK};box-shadow:${RIM}}
.with-bar .fb-pal .dp-tile:hover,.with-bar .ar .tools .dp-tile:hover,.with-bar .ar .tools .tile:hover{background:#fff1bb;box-shadow:inset 0 0 0 3px #ffae18,${RIM}}
.with-bar .fb-pal .dp-tile.on,.with-bar .ar .tools .dp-tile.on,.with-bar .ar .tools .tile.on{background:${LAMP};box-shadow:${LIT};color:${SEAM}}
.with-bar .fb-pal .dp-tile:has(.no-room),.with-bar .fb-pal .roomless,.with-bar .ar .tools .tile:has(.bad),.with-bar .ar .tools .tile.poor{background:#b6c6c9;color:#475c63;box-shadow:inset 0 2px #0002}
.with-bar .ar .tools>.sub,.with-bar .fb-pal .dp-tiles>i,.with-bar .ar .tools .gd>i,.with-bar .ar .tools .rd>i{color:#c0d8db;text-indent:3px;line-height:15px!important}
/* Rows of the young lie on the metal itself: what is good or bad of them in the bar's own light colours. */
.with-bar .ar .tools .brood .good{color:#61ead2}.with-bar .ar .tools .brood .bad{color:#ff9f78}.with-bar .ar .tools .brood .dim,.with-bar .ar .tools .lets{color:#c0d8db}
/* The tiles are plates here: the word stands on the metal over them and not on the first of them. */
.with-bar :is(.dp-tiles,.gd,.rd):has(>i)>:is(.dp-tile,.tile),.with-bar .ar .tools:has(>.sub) .tile{margin-top:16px;padding-top:3px!important;height:calc(100% - 16px)!important}
`,
  signs: {
    land: one('<path fill="#103347" d="M1 20 15 12 31 19V24L17 31 1 24Z"/><path fill="#38b9a3" d="M4 20 15 14 28 19 17 24.5Z"/><path fill="#a8efe0" d="m4 21 13 5 11-5-11 7Z"/><path d="M13 18V2H15.5V18Z" fill="#103347"/><path fill="#ff6928" stroke="#103347" stroke-width="1.6" stroke-linejoin="round" d="M14.4 3Q18 1 21 3T29 3L27 7 29 11Q25 13 21 11T14.4 11Z"/>'),
    animals: one('<path fill="#103347" d="M1 28Q5 24 5 13 5 4 13 3L25 4Q31 4 31 15L17 15 28 22Q27 26 17 25L14 30Z"/><path fill="#ff9d17" d="m2 24 1-6 6 3Zm1-9 1-6 6 5Z"/><path fill="#f7f8ed" d="m10 8 6-1-2 4Zm8 7 3.5 4 2.5-4 2.5 4 3-4ZM17 20l1-2 2 3 1-1 4 3-8-1Z"/><circle cx="26" cy="10" r="1.4" fill="#9dd4cb"/><path fill="#39cfb1" d="m5 27 10-4-4.5 5Z"/>'),
    houses: one('<path fill="#103347" d="M1 14 15 2H21L31 14V16H28V24H6V16H1Z"/><path fill="#ff7333" d="M5 14 16 4H20L28 14Z"/><path fill="#faffef" d="M9 16H21V22H9Z"/><path fill="#18a994" d="M22 16H26V22H22Z"/><path fill="#103347" d="M12 18H16V24Q26 28 22 31H9Q21 28 12 24Z"/><path fill="#ffd179" d="M16 8H19V12H16Z"/>'),
    rides: one('<g fill="none" stroke="#103347" stroke-width="2"><circle cx="16" cy="14" r="11.5"/><path d="M16 3V14M5 14H27M8 6 24 22M8 22 24 6" stroke-width="1.5"/><path d="M9 29 16 14 23 29M5 29.5H27" stroke-width="2.6"/></g><g fill="#ff7836" stroke="#103347" stroke-width="1.4"><circle cx="16" cy="3" r="2.2"/><circle cx="5" cy="14" r="2.6"/><circle cx="27" cy="14" r="2.6"/><circle cx="8" cy="22" r="2.4"/><circle cx="24" cy="22" r="2.4"/><circle cx="8" cy="6" r="2.4"/><circle cx="24" cy="6" r="2.4"/><circle cx="16" cy="14" r="3.1" fill="#ffc139"/></g>'),
    garden: one('<circle cx="23" cy="10" r="7" fill="#ffae1e"/><path fill="#103347" d="M1 28Q5 25 10 25Q15 18 14 10L17 11Q18 17 15 25Q24 24 28 29H1Z"/><path fill="#00816d" stroke="#103347" stroke-linejoin="round" stroke-width="1.4" d="M15 10Q19 2 27 5L18 10Q26 8 29 17L18 13Q21 16 19 21L15 13 6 21Q5 15 10 12L1 14Q5 7 12 9L6 3Q13 2 15 10Z"/><path fill="#35b096" d="M12 27Q20 23 27 28Z"/>'),
    evenings: one('<path fill="#103347" d="M14 2A14 14 0 1 0 29 20 12.8 12.8 0 0 1 14 2Z"/><path fill="#ffad11" stroke="#b16609" stroke-width=".7" d="M22 2 24 8 30 10 24 12 22 18 20 12 14 10 20 8Z"/><path fill="#40cab1" d="M8 21 9 23 12 24 9 25 8 28 7 25 4 24 7 23Z"/>'),
  },
  art: {
    up: one('<g fill="currentColor"><path d="M16 2 30 17H21V30H11V17H2Z"/></g>'), down: one('<g fill="currentColor" transform="rotate(180 16 16)"><path d="M16 2 30 17H21V30H11V17H2Z"/></g>'),
    guests: one('<g fill="currentColor"><circle cx="12" cy="10" r="6"/><circle cx="24" cy="11" r="4.8"/><path d="M1 29V26C1 14 22 14 22 26V29ZM21 18Q31 16 31 26V28H25Q25 21 21 18Z"/></g>'),
    rating: one('<g fill="currentColor"><path d="M16 1 20.4 11 31 12 23 19.5 25.5 30 16 24.5 6.5 30 9 19.5 1 12 11.6 11Z"/></g>'),
    letter: one('<g fill="currentColor"><path d="M2 7V6H30V7L16 17ZM1 10 16 21 31 10V26H1Z"/></g>'),
    goals: one('<g fill="currentColor"><path d="M6 2H9.4V30H6ZM11 4H28L23.6 11 28 18H11Z"/></g>'),
    pause: one('<g fill="currentColor"><path d="M8 6H14V26H8ZM19 6H25V26H19Z"/></g>'),
    speeds: [one('<g fill="currentColor"><path d="M9 5 26 16 9 27Z"/></g>'), one('<g fill="currentColor"><path d="M3 5 16 16 3 27ZM16 5 29 16 16 27Z"/></g>'), one('<g fill="currentColor"><path d="M0 5 10.6 16 0 27ZM10.6 5 21.2 16 10.6 27ZM21.2 5 32 16 21.2 27Z"/></g>')],
    walk: one('<circle cx="18" cy="5" r="4" fill="#ff9d17" stroke="#103347" stroke-width="1.4"/><path fill="#103347" d="M13.5 10 20 9.4 22.6 15 27 17 25.8 20 20 17.6 19 15.6 17.8 19.8 22 24 23.4 30.6H19.6L18.4 26 14.2 22 12.2 26.2 7.4 30.8 5 28.4 9.4 24.2 12.6 13.6 10.4 15.2 9.2 19.4 6 18.6 7.8 13Z"/>'),
    tunnels: one('<path fill="#103347" d="M3 29V16.6A13 13 0 0 1 29 16.6V29H23.4V16.8A7.4 7.4 0 0 0 8.6 16.8V29Z"/><path fill="#ff9d17" d="M11.4 29 14.2 21H17.8L20.6 29Z"/>'),
    names: one('<path fill="#103347" d="M14.4 17H17.6V30H14.4Z"/><path fill="#ff9d17" d="M2 4.6H30V18.4H2Z"/><path stroke="#fff" stroke-width="2.5" fill="none" d="M6.4 9.4H25.6M6.4 13.9H19.4"/>'),
    menu: one('<g fill="currentColor"><path d="M3 5H29V9H3ZM3 14H29V18H3ZM3 23H29V27H3Z"/></g>'),
    shut: one('<g fill="currentColor"><path d="M7 4 16 13 25 4 28 7 19 16 28 25 25 28 16 19 7 28 4 25 13 16 4 7Z"/></g>'),
    // The shield says how it stands by what is on it: a tick, a mark, a mark on red.
    shield: [one('<g fill="currentColor"><path d="M16 1Q23 5 30 5V13Q30 25 16 31 2 25 2 13V5Q9 5 16 1Z"/><path fill="#fff" opacity=".23" d="M16 3V28Q5 23 5 13V7Z"/></g><path fill="#073441" d="m7 15 3-3 4.5 4.5L22 9 25 12 14.5 23Z"/>'), one('<g fill="currentColor"><path d="M16 1Q23 5 30 5V13Q30 25 16 31 2 25 2 13V5Q9 5 16 1Z"/><path fill="#fff" opacity=".23" d="M16 3V28Q5 23 5 13V7Z"/></g><g fill="#073441"><path d="M13.5 7H18.5L18 18H14ZM14 20H18V24H14Z"/></g>'), one('<g fill="currentColor"><path d="M16 1Q23 5 30 5V13Q30 25 16 31 2 25 2 13V5Q9 5 16 1Z"/><path fill="#fff" opacity=".23" d="M16 3V28Q5 23 5 13V7Z"/></g><g fill="#e32d31"><path d="M13.5 7H18.5L18 18H14ZM14 20H18V24H14Z"/></g>')],
  },
  sounds: {
    press: { sound: 'ui.click', volume: 0.7 }, opens: { sound: 'ui.place', volume: 0.35 }, shuts: { sound: 'ui.click', volume: 0.45 }, letter: { sound: 'ui.letter', volume: 0.6 },
    alarm: { sound: 'relay.breaker', volume: 0.6 }, refuses: { sound: 'ui.refuse', volume: 1 },
  },
}
