/** The two lines one reads who is down in his park (R405, R444): what E does here, in the middle, and at the edge, for a while, how he goes and how he gets back. By day and by night the same. */
export interface SeatSays {
  /** What E does where he stands; null: nothing. */
  acts(text: string | null): void
  hint(text: string | null): void
}

const CSS = `
.seat-says{position:absolute;inset:0;pointer-events:none}
.seat-says b{position:absolute;left:50%;bottom:20%;translate:-50% 0;font:600 19px/1.3 system-ui,sans-serif;color:#fffbea;text-shadow:0 1px 2px #0a2027,0 0 10px #0a2027;opacity:0;transition:opacity .25s}
.seat-says b.on{opacity:1}
.seat-says small{position:absolute;right:18px;bottom:14px;font:600 14px/1.3 system-ui,sans-serif;color:#fffbea;text-shadow:0 1px 2px #0a2027,0 0 8px #0a2027;opacity:0;transition:opacity .6s}
.seat-says small.on{opacity:.92}
`

/** They go with `parent`. */
export function createSeatSays(parent: HTMLElement): SeatSays {
  const el = Object.assign(document.createElement('div'), { className: 'seat-says' }), style = document.createElement('style')
  el.innerHTML = '<b></b><small></small>'
  style.textContent = CSS
  parent.append(style, el)
  /** The words stay in it while they go. */
  const line = (on: HTMLElement) => (text: string | null): void => {
    if (text !== null && on.textContent !== text) on.textContent = text
    on.classList.toggle('on', text !== null)
  }
  return { acts: line(el.querySelector('b')!), hint: line(el.querySelector('small')!) }
}
