/**
 * A: the bar is the white margin of the picture, as of a printed brochure of the late eighties. Six signs in six colours, and what a sign opens carries its colour. The
 * three stripes are its one ornament, and each time they are of use: they fill with the goal, a window is taken hold of by them, and they are the sign of the menu.
 * Two things are B's, by the coordinating session: the clock's key that is on is plainly lit, and the news has a red ground while an animal is at its fence.
 */
import type { Look } from './look.ts'
import { FONT } from '../fonts/faces.ts'

const INK = '#13272f', PAPER = '#fdfcf7', RED = '#d92b1c', ORANGE = '#f08a1f', GOLD = '#f6c22b'
const HUES = { land: '#2c8a4b', animals: '#d9482a', houses: '#a9700f', rides: '#1c78bd', garden: '#c4397c', evenings: '#5a4bb3' }

/** Solid signs on a grid of 24, in two inks: the sign's own colour, and the page's; both are the paper's while it is open. */
const sign = (art: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${art}</svg>`
const C = 'fill="var(--c,var(--hue))"', K = 'fill="var(--k,var(--b-ink))"', I = 'fill="currentColor"'
const small = (art: string, box = 24): string => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${art}</svg>`
const SHIELD = 'M12 2.5 20.2 5.5V11.4C20.2 16.5 16.8 20.1 12 21.9 7.2 20.1 3.8 16.5 3.8 11.4V5.5Z'

export const LOOK_A: Look = {
  values: {
    bar: PAPER, 'bar-ink': INK, 'bar-dim': '#5b6a70', 'bar-edge': '0 -1px 0 #13272f52',
    tray: PAPER, 'tray-ink': INK, 'tray-edge': '4px',
    head: PAPER, 'head-ink': INK, 'head-over': '#efefe7', hold: `linear-gradient(${RED} 0 2px,transparent 2px 4px,${ORANGE} 4px 6px,transparent 6px 8px,${GOLD} 8px)`,
    paper: PAPER, sunk: '#efefe7', rule: '#d8d9cf', edge: '#13272f57',
    ink: INK, dim: '#5b6a70', faint: '#8a9497',
    on: INK, 'on-ink': PAPER,
    up: '#1b8549', down: RED, good: '#1b7a44', low: RED, in: '#1b8549', out: ORANGE,
    act: '#efefe7', 'act-ink': INK, 'act-edge': 'inset 0 -2px 0 #cfd1c6', 'act-over': '#e4e5da', 'act-on': RED, 'act-on-ink': '#ffffff', 'act-on-edge': 'inset 0 -2px 0 #8e1a10',
    alarm: RED, 'alarm-ink': '#ffffff', beat: '#ffd9d3', restless: '#a9700f',
    goal: `linear-gradient(${RED} 0 2px,${ORANGE} 2px 4px,${GOLD} 4px)`, unread: RED, 'unread-ink': '#ffffff', face: GOLD,
    tip: INK, 'tip-ink': PAPER,
    sign: INK, 'sign-ink': PAPER, 'sign-gold': GOLD, 'sign-type': '600 15px/18px "Barlow Semi Condensed",Barlow,system-ui,sans-serif',
    type: 'Barlow,system-ui,sans-serif', size: '14.5px', large: '17px', small: '13px', title: '19px', figure: '30px',
    round: '0px', 'round-key': '0px', 'round-tile': '0px', shade: '0 0 0 1px #13272f57,0 5px 0 #0c242842', 'shade-near': '0 0 0 1px #13272f73,0 3px 0 #0c242842',
    comes: '.17s cubic-bezier(.2,.85,.25,1)', goes: '.1s ease-in', answers: '.12s',
  },
  hues: HUES,
  css: `
@font-face{font-family:Barlow;font-weight:500;font-display:swap;src:url(./type/barlow-500.woff2)}
@font-face{font-family:Barlow;font-weight:600;font-display:swap;src:url(./type/barlow-600.woff2)}
@font-face{font-family:Barlow;font-weight:700;font-display:swap;src:url(./type/barlow-700.woff2)}
@font-face{font-family:"Barlow Semi Condensed";font-weight:600;font-display:swap;src:url(${FONT.url('BarlowSemiCondensed-SemiBold')})}
.b-key{background:none;transition:background var(--b-answers)}
.b-key:hover{background:var(--b-sunk)}
.b-key.on{background:var(--b-on);color:var(--b-on-ink)}
.b-key i,.b-key .ic{transition:transform var(--b-answers) cubic-bezier(.3,0,.2,1)}
.b-key:not([aria-disabled=true]):hover i{transform:translateY(-2px)}
.b-key:not([aria-disabled=true]):active i{transform:translateY(1px) scale(.95);transition-duration:.03s}
.b-key:active .ic{transform:scale(.88);transition-duration:.03s}
.b-sign:not(.on,[aria-disabled=true]):hover,.b-tile:not(.on,[aria-disabled=true]):hover{background:color-mix(in srgb,var(--hue) 15%,var(--b-paper))}
.b-sign.on{--c:var(--b-on-ink);--k:var(--b-on-ink);background:var(--hue)}.b-sign.on[data-sign="names"] path[stroke]{stroke:var(--hue)}
.b-tile.on{background:var(--hue);color:var(--b-on-ink)}
/* B's: which speed runs is seen at once. */
.b-time{color:#7d888b}.b-time.on{background:${GOLD};color:var(--b-ink);box-shadow:inset 0 -3px 0 ${ORANGE}}
.b-act:active{transform:translateY(2px);box-shadow:none}
.b-letter>.b-key.b-key{background:none}.b-letter>.b-key:hover{background:var(--b-sunk)}
`,
  signs: {
    land: sign(`<path ${K} d="M1.5 14.6 12 20 22.5 14.6V17.2L12 22.6 1.5 17.2Z"/><path ${C} d="M12 8 22.7 13.5 12 19 1.3 13.5Z"/><path stroke="var(--b-paper)" stroke-width="1.2" fill="none" d="M6.6 10.8 17.4 16.2M17.4 10.8 6.6 16.2"/><path ${K} d="M11.1 1.4H12.9V13.6H11.1ZM12.9 1.4 20.4 4.3 12.9 7.2Z"/>`),
    animals: sign(`<path ${C} d="M1 20.6C4.6 20.3 5.3 17.6 6.4 15.4 7.8 12.6 10.6 11.4 13.4 11.7 15.9 11.4 16.3 8.9 16.2 6.6 16.1 4 17.7 2 20.1 2 22 2 23.4 3.1 23.4 4.5 23.4 5.8 22.3 6.3 20.9 6.3 19.9 6.3 19.4 6.9 19.4 8 19.5 11.6 19.2 14.5 17.4 16.3V22H14.6V17.6H10.9V22H8.1V18.3C6.3 20.6 4 21.8 1 21.6Z"/><circle fill="var(--b-paper)" cx="20.1" cy="4" r=".85"/>`),
    houses: sign(`<path ${C} d="M.6 10.6 10 2 19.4 10.6 17.7 12.5 10 5.5 2.3 12.5Z"/><path ${K} d="M3.6 12.6 10 6.9 16.4 12.6V18H12.1V13H7.9V18H3.6Z"/><path stroke="var(--c,var(--hue))" stroke-width="3.2" fill="none" d="M10 18V19A2.4 2.4 0 0 0 12.4 21.2H23.4"/>`),
    rides: sign(`<path stroke="var(--k,var(--b-ink))" stroke-width="1.7" fill="none" d="M7.4 9V22.6M12.2 14V22.6M20.4 16V22.6"/><path stroke="var(--c,var(--hue))" stroke-width="3" fill="none" d="M.6 21C4 21 3.6 7.6 7.4 7.6 11.8 7.6 11.4 19.4 15.4 19.4 18.2 19.4 18.2 14.4 23.4 14.4"/><g ${K} transform="rotate(66 12.5 7)"><path d="M6.4 2.6H11.4V7.6H6.4ZM12.6 2.6H17.6V7.6H12.6Z"/></g>`),
    garden: sign(`<path ${K} d="M11.1 11H12.9V22.6H11.1Z"/><path ${K} d="M11.6 21.4C6.6 21.6 3.8 18.8 3.4 14.4 8.4 14.2 11.4 16.6 11.6 21.4ZM12.4 21.4C17.4 21.6 20.2 18.8 20.6 14.4 15.6 14.2 12.6 16.6 12.4 21.4Z"/><g ${C}><circle cx="12" cy="3.7" r="2.9"/><circle cx="15.8" cy="6.4" r="2.9"/><circle cx="14.3" cy="10.8" r="2.9"/><circle cx="9.7" cy="10.8" r="2.9"/><circle cx="8.2" cy="6.4" r="2.9"/></g><circle fill="var(--b-paper)" cx="12" cy="7.5" r="2.1"/>`),
    evenings: sign(`<path ${C} d="M13.4 2.4A10.2 10.2 0 1 0 21.9 14.6 8.4 8.4 0 0 1 13.4 2.4Z"/><path ${K} d="M18.3 1.2 19.6 5.1 23.5 6.4 19.6 7.7 18.3 11.6 17 7.7 13.1 6.4 17 5.1Z"/>`),
  },
  art: {
    up: small(`<path ${I} d="M5 1 10 9H0Z"/>`, 10), down: small(`<path ${I} d="M5 9 0 1H10Z"/>`, 10),
    guests: small(`<g ${I}><circle cx="8.6" cy="6.6" r="3.9"/><path d="M1.4 20.4C1.4 14.6 4.5 12 8.6 12S15.8 14.6 15.8 20.4Z"/><circle cx="17" cy="7.6" r="3.1"/><path d="M17.7 20.4H22.8C22.8 15.4 20.8 12.7 17 12.7 16.3 12.7 15.7 12.8 15.2 13 16.9 14.8 17.7 17.2 17.7 20.4Z"/></g>`),
    rating: small(`<g ${I}><path d="M7.4 14.6 4.8 23 8.9 21.4 11.4 24 12 17ZM16.6 14.6 19.2 23 15.1 21.4 12.6 24 12 17Z"/><circle cx="12" cy="8.6" r="8.2"/></g><path fill="var(--b-paper)" d="M12 3.4 13.6 7 17.5 7.4 14.6 10 15.4 13.8 12 11.8 8.6 13.8 9.4 10 6.5 7.4 10.4 7Z"/>`),
    letter: small(`<path ${I} d="M1.5 4.5H22.5V19.5H1.5Z"/><path stroke="var(--b-paper)" stroke-width="2" fill="none" d="M2 5.4 12 13 22 5.4"/>`),
    goals: small(`<path ${I} d="M4 1.5H6.6V22.5H4ZM8 3H21.5L18 8.2 21.5 13.4H8Z"/>`),
    pause: small(`<path ${I} d="M5 4H10V20H5ZM14 4H19V20H14Z"/>`),
    speeds: [small(`<path ${I} d="M7 4 19 12 7 20Z"/>`), small(`<path ${I} d="M2.5 5 12 12 2.5 19ZM12 5 21.5 12 12 19Z"/>`), small(`<path ${I} d="M0 6 8 12 0 18ZM8 6 16 12 8 18ZM16 6 24 12 16 18Z"/>`)],
    // The three stripes: the menu.
    walk: sign(`<circle ${C} cx="13.6" cy="3.4" r="2.6"/><path ${K} d="M10.4 7.2 14.6 6.8 16.6 11 20 12.6 19.2 14.6 15 12.9 14.2 11.4 13.2 14.6 16.6 18 17.6 22.8H15L14.2 19.2 10.8 16.2 9.4 19.4 5.6 22.9 3.9 21.2 7.2 18 9.6 10 7.8 11.2 7 14.4 4.8 13.9 6 9.8Z"/>`),
    tunnels: sign(`<path ${K} d="M2.4 21.6V12.4A9.6 9.6 0 0 1 21.6 12.4V21.6H17.4V12.6A5.4 5.4 0 0 0 6.6 12.6V21.6Z"/><path ${C} d="M8.6 21.6 10.8 16H13.2L15.4 21.6Z"/>`),
    names: sign(`<path ${K} d="M10.9 13H13.1V22.6H10.9Z"/><path ${C} d="M1.2 3.4H22.8V13.8H1.2Z"/><path stroke="var(--b-paper)" stroke-width="1.9" fill="none" d="M4.6 7H19.4M4.6 10.4H14.6"/>`),
    menu: small(`<path fill="${RED}" d="M2 3.6H22V7.8H2Z"/><path fill="${ORANGE}" d="M2 9.9H22V14.1H2Z"/><path fill="${GOLD}" d="M2 16.2H22V20.4H2Z"/>`),
    shut: small('<path stroke="currentColor" stroke-width="3.4" d="M3 3 21 21M21 3 3 21"/>'),
    shield: [
      small(`<path fill="none" stroke="currentColor" stroke-width="2.4" d="${SHIELD}"/>`),
      small(`<path ${I} d="M3.8 10.5H20.2V11.4C20.2 16.5 16.8 20.1 12 21.9 7.2 20.1 3.8 16.5 3.8 11.4Z"/><path fill="none" stroke="currentColor" stroke-width="2.4" d="${SHIELD}"/>`),
      small(`<path ${I} stroke="currentColor" stroke-width="2.4" d="${SHIELD}"/><path fill="var(--b-paper)" d="M10.7 6H13.3V13.4H10.7ZM10.7 15.2H13.3V17.8H10.7Z"/>`),
    ],
  },
  sounds: {
    press: { sound: 'ui.click', volume: 0.7 }, opens: { sound: 'ui.card', volume: 0.7 }, shuts: { sound: 'ui.card', volume: 0.35 }, letter: { sound: 'ui.letter', volume: 0.6 },
    alarm: { sound: 'relay.breaker', volume: 0.6 }, refuses: { sound: 'ui.refuse', volume: 1 },
  },
}
