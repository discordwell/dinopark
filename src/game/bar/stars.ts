/**
 * A pen's stars as the sign over it has them, gold and empty on the sign's own dark board: on an animal's card and in the list of his pens. On the card they lay bare over the picture, gold
 * on sand, and three of them read as empty beside a sign with two gold ones (a52, e45 of the fifteen jobs, 2026-12-29).
 */
const STAR = 'M10 1 12.7 6.8 19 7.6 14.4 11.9 15.6 18.2 10 15.1 4.400 18.2 5.600 11.9 1 7.600 7.300 6.800Z'
/** `about`: attributes of theirs: why there are no more, and what a press does about it. */
export const starsHtml = (stars: number, about = ''): string =>
  `<span class="b-stars" ${about} role="img" aria-label="${stars} ${stars === 1 ? 'star' : 'stars'}">${[0, 1, 2].map((i) => `<svg viewBox="0 0 20 19" aria-hidden="true"${i < stars ? ' class="has"' : ''}><path d="${STAR}"/></svg>`).join('')}</span>`

export const STARS_CSS = `
.b-stars{flex:none;display:inline-flex;align-items:center;gap:1px;padding:2px 4px;background:#13384a;border-radius:3px}
.b-stars.b-stars svg{display:block;flex:none;width:15px;height:14px;fill:none;stroke:#8aa5b0;stroke-width:1.500}.b-stars.b-stars svg.has{fill:#ffc62e;stroke:none}
`
