import {
  dater,
  guestsMark,
  parties,
  seal,
  stationery,
  type Party,
} from '../../assets/looks/brochure/ui/letters.ts'
import './paper.css'

const demands: Record<Party, [string, string, string, string, number]> = {
  founders: ['Lab founders', 'Open a pen to guests.', '90', '200', 3],
  welfare: ['Animal Welfare Board', 'Keep every animal fed.', '540', '800', 6],
  investors: ['Investors', 'Give guests an unspoilt view.', '680', '950', 10],
  ministry: ['Ministry', 'Operate from a control room.', '850', '1,200', 14],
  tourism: ['Tourist Board', 'Complete a scene.', '1,350', '1,800', 19],
  underwriters: ['Underwriters', 'Fill the park for the float.', '1,670', '2,400', 24],
}
function print(p: Party, strip: boolean) {
  const [name, copy, current, target, day] = demands[p]
  return `<article class="${strip ? 'strip' : 'letter'}">${stationery(p, strip)}
    <div class="seal">${seal(p)}</div><strong>${name}</strong>
    <div class="demand">${copy}</div>
    <div class="guests">${guestsMark}<span>${current} /</span> ${target}</div>
    <div class="date">${dater(p)}<b>BY DAY</b><span>${day}</span></div></article>`
}
export function letters() {
  document.body.innerHTML =
    '<div class="paper">' +
    parties.map((p) => print(p, false)).join('') +
    '</div><div class="bar">' +
    parties.map((p) => print(p, true)).join('') +
    '</div>'
  for (const el of document.querySelectorAll<HTMLElement>('article>*'))
    if (el.scrollWidth > el.clientWidth + 1) throw Error('Print overflow ' + el.outerHTML)
  return { calls: 0, triangles: 0 }
}
