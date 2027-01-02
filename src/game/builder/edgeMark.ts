/**
 * Round twenty-one (step 4): where the mark that points to a tower spot stands. On the line from the window's middle
 * to the spot: where that line leaves the window, `margin` in from its edge, or at the spot when it is in the window;
 * and drawn back towards the middle while a panel lies over it, so a spot under a panel is pointed to from the
 * panel's edge (the measure's seed 7: the mark stood at the spot itself, under the investors' strip, and nothing showed).
 */
export interface Point { readonly x: number; readonly y: number }

export function edgeMark(window: { readonly width: number; readonly height: number }, spot: Point, margin: number, covered: (at: Point) => boolean): Point {
  const cx = window.width / 2, cy = window.height / 2
  const dx = spot.x - cx, dy = spot.y - cy
  let k = Math.min((cx - margin) / Math.max(Math.abs(dx), 1e-6), (cy - margin) / Math.max(Math.abs(dy), 1e-6), 1)
  while (k > 0 && covered({ x: cx + dx * k, y: cy + dy * k })) k -= 0.02
  k = Math.max(0, k)
  return { x: cx + dx * k, y: cy + dy * k }
}

/** What the mark points to: the first of these spots of the page, while none of them is in the window clear of the panels; null once one is. */
export function offWindow(window: { readonly width: number; readonly height: number }, spots: readonly Point[], margin: number, covered: (at: Point) => boolean): Point | null {
  const seen = spots.some((p) => p.x > margin && p.y > margin && p.x < window.width - margin && p.y < window.height - margin && !covered(p))
  return seen ? null : spots[0] ?? null
}

/** Which of the three the edge points to: a tower's ground or the best place, which stand there for as long as the thing is in the hand; and only with neither of them the nearest that takes what he holds over ground that does not, for that is another at each square he crosses. */
export const edgeOf = <T>(towers: readonly T[], best: readonly T[], nearest: readonly T[]): readonly T[] => [towers, best, nearest].find((all) => all.length > 0) ?? []

const CSS = `.dp-edge{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;padding:0;border:0;background:none;pointer-events:auto;cursor:pointer;filter:drop-shadow(1px 2px 0 #03263355);z-index:3}
.dp-edge b{position:absolute;top:50%;left:36px;transform:translateY(-50%);height:24px;box-sizing:border-box;padding:3px 9px 0;border-top:3px solid var(--b-sign-gold);white-space:nowrap;background:var(--b-sign);color:var(--b-sign-ink);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase}.dp-edge.right b{left:auto;right:36px}.dp-edge.through{pointer-events:none}.dp-edge[hidden]{display:none}.dp-edge svg{display:block;width:100%;height:100%;overflow:visible}`
/** Whether one of the page's marks points to ground that is off the window. */
export const pointsOff = (page: ParentNode): boolean => page.querySelector('.dp-edge.off:not([hidden])') !== null
/** A star, for the best ground there is. */
export const GOLD_EDGE = 'M0 -8L2.2 -2.8L7.8 -2.4L3.5 1.2L4.9 6.7L0 3.7L-4.9 6.7L-3.5 1.2L-7.8 -2.4L-2.2 -2.8Z'
/** A square of ground, for one that only takes it: a white star for that was followed as the best there is (a newcomer, 2027-01-01). */
export const FITS_EDGE = 'M-9 0L0 -6L9 0L0 6ZM-4.6 0L0 3L4.6 0L0 -3Z'

/** The mark itself, its point towards what is off the window; a click on it goes there and builds nothing where it stands. */
export function createEdgeButton(parent: HTMLElement, go: () => void): { show(mark: { readonly at: Point; readonly colour: string; readonly icon: string; /** Beside it, on the side of the window's middle: what lies there. */ readonly says?: string; /** It stands over the place itself, on the window, and points down at it; 'through': and a click there is for the ground under it. */ readonly over?: boolean | 'through' } | null, margin: number, covered: (at: Point) => boolean): void; /** The pointer is on it, where it takes the pointer at all. */ pointed(): boolean } {
  const el = Object.assign(document.createElement('button'), { className: 'dp-edge', hidden: true, ariaLabel: 'Show me' }), style = document.createElement('style')
  style.textContent = CSS
  el.addEventListener('click', go)
  parent.append(style, el)
  let drawn = ''
  return {
    pointed: () => !el.hidden && el.matches(':hover'),
    show(mark, margin, covered) {
      el.hidden = mark === null
      if (!mark) return
      // Off the window, and not under a panel on it: there the map has to be slid (slides.ts).
      el.classList.toggle('through', mark.over === 'through')
      el.classList.toggle('off', mark.at.x < 0 || mark.at.y < 0 || mark.at.x > innerWidth || mark.at.y > innerHeight)
      const at = mark.over ? mark.at : edgeMark({ width: innerWidth, height: innerHeight }, mark.at, margin, covered)
      const angle = mark.over ? 90 : (Math.atan2(mark.at.y - innerHeight / 2, mark.at.x - innerWidth / 2) * 180) / Math.PI, key = `${mark.colour}:${mark.icon}:${Math.round(angle)}:${mark.says ?? ''}`
      if (key !== drawn) {
        drawn = key
        el.innerHTML = `<svg viewBox="-15 -15 30 30" aria-hidden="true"><path d="M13 -5L22 0L13 5Z" fill="#123849" transform="rotate(${angle.toFixed(0)})"/><circle r="12" fill="${mark.colour}" stroke="#123849" stroke-width="2.5"/><path d="${mark.icon}" fill="#123849"/></svg>${mark.says ? `<b>${mark.says}</b>` : ''}`
      }
      el.classList.toggle('right', at.x > innerWidth / 2)
      el.style.left = `${at.x}px`
      el.style.top = `${at.y}px`
    },
  }
}
