import { calendar, lobbyIcon, movePicture } from '../../assets/looks/brochure/ui/move.ts'
import { dater, guestsMark, seal, stationery } from '../../assets/looks/brochure/ui/letters.ts'
import { threatMeter, saleIcon } from '../../assets/looks/brochure/ui/zoo.ts'
import '../signs/paper.css'

export function paper(view: 'strip' | 'letters' | 'calendar') {
  const page = document.body
  page.style.cssText =
    'height:100vh;display:grid;align-content:center;gap:54px;color:#123849;background:#236571;font:16px Arial,sans-serif'
  if (view === 'letters') {
    page.style.gridTemplateColumns = 'repeat(3, 352px)'
    page.style.justifyContent = 'center'
    page.innerHTML = (['first', 'shut', 'notice', 'lobby', 'lease', 'resort'] as const)
      .map((key, i) => {
        const party = (['founders', 'welfare', 'ministry', 'ministry', 'tourism', 'tourism'] as const)[i]!
        return `<article class="letter">${stationery(party)}
        <div class="seal">${seal(party)}</div>
        <div style="left:96px;top:17px;width:216px;height:136px">${movePicture(key)}</div>
        ${key === 'lobby' ? '<div style="left:25px;top:115px;width:36px;height:36px">' + lobbyIcon + '</div>' : ''}
        </article>`
      })
      .join('')
  } else if (view === 'calendar') {
    page.innerHTML = [0, 4, 8, 12]
      .map(
        (month) => `<div style="display:flex;gap:36px;justify-content:center;align-items:center">
      <div style="width:216px">${movePicture('notice', month)}</div>
      ${[month, month + 1, month + 2, month + 3]
        .filter((n) => n <= 12)
        .map((n) => '<div style="width:132px">' + calendar(n) + '</div>')
        .join('')}
    </div>`,
      )
      .join('')
  } else if (view === 'strip') {
    const values = [0, 0.25, 0.5, 0.75, 1]
    const p = 'welfare'
    page.innerHTML = values
      .map(
        (v) => `<div style="display:flex;gap:24px;justify-content:center;align-items:center">
      <article class="strip">${stationery(p, true)}<div class="seal">${seal(p)}</div>
      <strong>The Animal Welfare Board</strong><div class="demand">Keep every animal fed.</div>
      <div class="guests">${guestsMark}224 <span>/ 440</span></div>
      <div class="date">${dater(p)}<b>BY DAY</b><span>3</span></div></article>
      <div style="width:150px">${threatMeter(v)}</div>
      <div style="width:75px">${threatMeter(v)}</div>
      <div style="background:#fff5d5;padding:6px;border-radius:6px;width:48px">${saleIcon}</div>
    </div>`,
      )
      .join('')
  }
}
