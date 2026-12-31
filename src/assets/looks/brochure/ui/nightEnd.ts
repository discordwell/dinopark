/**
 * R370, the end of a night (a playtester, of the card: "a little box on black, it looks like a program's message after that walk"): no box. The last thing he saw goes on, painted over the whole picture and
 * coming slowly out of the dark, and the words stand small and quiet in it (src/game/app/nightEnd.ts lays them). By the design model's hand.
 */

import { gate, held, pad } from './nightEnd-park.ts'
import { town } from './nightEnd-town.ts'

/** How the night ended: down in the town, by the town's gate with no town past it, by the helicopter's pad, or with the big one drawn home and the gate held. */
export type NightEndKind = 'town' | 'gate' | 'pad' | 'held'

/** The picture, 1600 by 1000, cut at its sides or its top and foot to fill whatever window there is. `there`: who of his men stands in the town, by roster place, 0 to 5. */
export function nightEndPicture(kind: NightEndKind, there: readonly number[]): string {
  const painting = kind === 'town' ? town(there) : { gate, held, pad }[kind]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000">${painting}</svg>`
}

/**
 * How the words lie in it: the type, its size, its ink and its place, for .night-end and what it holds. One type for all of them, the night's own (`--dots`, src/game/horror/dotType.ts), whose dots are whole at tens of pixels:
 * there were three, a book's, the system's and the system's bold (outside look at 336, row 7).
 */
export const NIGHT_END_CSS = `
.night-end.card[data-card] {
  background: #000;
  color: #d2d7d3;
  text-align: left;
}
.night-end .words {
  --space: min(1.3em, 2.6cqh);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: safe center;
  inset: 3cqh auto 3cqh 5.25cqw;
  width: min(35cqw, 27em);
  font: 400 20px/1.3 var(--dots);
  text-transform: uppercase;
  text-shadow: 0 1px 4px #020509;
  text-wrap: pretty;
}
.night-end .words::before {
  content: "";
  position: absolute;
  inset: -3cqh -9cqw -3cqh -6cqw;
  background: linear-gradient(90deg, #03070d70, #03070d99 70% 81%, transparent);
  pointer-events: none;
}
.night-end .words > * { position: relative; flex: none; }
.night-end .words h1 {
  font: 400 40px/1.05 var(--dots);
  color: #f5e3c2;
  margin: 0 0 .28em;
}
.night-end .words ul li,
.night-end .words ul.lines li:first-child { margin: 0; font-weight: 400; }
.night-end .words h2 {
  margin: var(--space) 0 .5em;
  color: #d7b697;
  font: 400 1em/1.3 var(--dots);
}
.night-end .words .deaths li {
  display: flex;
  align-items: center;
  gap: .7em;
  line-height: 1.15;
  color: #e1d3c9;
}
.night-end .words .deaths li + li { margin-top: .36em; }
.night-end .words .face {
  display: block;
  flex: 0 0 1.85em;
  height: 1.85em;
  border-radius: 50%;
  overflow: hidden;
  filter: saturate(.46) brightness(.88);
}
.night-end .words p,
.night-end .words p.score { margin: var(--space) 0 0; font-weight: 400; color: #c8d9d5; }
.night-end .words button.primary {
  margin: calc(1.45 * var(--space)) 0 0;
  border: 2px solid #53666c;
  border-radius: 0;
  color: #f2e6d1;
  background: #10171c;
  padding: .68em 1.25em;
  box-shadow: none;
  cursor: pointer;
  font: inherit;
  text-transform: inherit;
}
.night-end .words button.primary:hover { background: #233239; }
.night-end .words button.primary:focus-visible { outline: 2px solid #ffd28b; outline-offset: 4px; }

@container night-end (max-height: 580px) {
  .night-end .words { --space: 1.5cqh; line-height: 1.1; width: 41cqw; }
  .night-end .words h1 { font-size: 30px; }
  .night-end .words .deaths li + li { margin-top: .26em; }
  .night-end .words .face { flex-basis: 1.7em; height: 1.7em; }
  .night-end .words:has(.deaths li:nth-child(5)) { line-height: 1; }
  .night-end .words .deaths:has(li:nth-child(5)) li { line-height: 1; }
}

/* In a tall cut the street fills the middle. Keep the parting line in
   the sky, and let the names grow up from the dark of the coat. */
@container night-end (aspect-ratio < 6/5) {
  .night-end .words {
    --space: min(1em, 1.9cqh);
    isolation: isolate;
    inset: 5cqh 7cqw 5.5cqh;
    width: auto;
  }
  .night-end .words::before {
    inset: -5cqh -7cqw -5.5cqh;
    z-index: -1;
    background: linear-gradient(#02050bba, #02050bb3 13%, transparent 21%,
      transparent 65%, #02050bc4 76%, #02050bee);
  }
  .night-end .words .deaths::before {
    content: "";
    position: absolute;
    top: -8em;
    left: -7cqw;
    width: 100cqw;
    height: 100cqh;
    z-index: -1;
    background: linear-gradient(transparent, #02050bc4 6em, #02050be0);
    pointer-events: none;
  }
  .night-end .words h1 { font-size: 30px; }
  .night-end .words .lines { margin-bottom: auto; max-width: 30em; }
  .night-end .words .deaths li + li { margin-top: .26em; }
  .night-end .words p { max-width: 32em; }
}
`

/** Seconds after the picture has begun to come: when the first word comes, how long after it each next line, and how long after the last of them the button. */
export const NIGHT_END_TIMES = { picture: 5, first: 4.4, each: 1.65, button: 3.6 }
