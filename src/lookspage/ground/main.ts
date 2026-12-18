import { labels, views } from './views.ts'

const params = new URLSearchParams(location.search)
const printed = views.find((v) => v === params.get('print'))
if (printed) (await import('./photo.ts')).expose(printed)
else gallery()

function gallery() {
  const images = import.meta.glob<string>('../../../docs/art/looks/brochure/ground/*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  })
  const picture = (name: string) => images['../../../docs/art/looks/brochure/ground/' + name + '.png']!
  const select = document.querySelector('select')!
  const old = document.querySelector<HTMLImageElement>('#old')!
  const revised = document.querySelector<HTMLImageElement>('#new')!
  const slider = document.querySelector('input')!
  const full = document.querySelector<HTMLAnchorElement>('#full')!
  const live = document.querySelector<HTMLAnchorElement>('#live')!
  const divider = document.querySelector<HTMLElement>('#divider')!
  const modes = ['before', 'split', 'after']
  let index = Math.max(
    0,
    views.findIndex((v) => v === params.get('view')),
  )
  let fraction = 0
  function compare(value: number) {
    fraction = value
    slider.value = String(value)
    revised.style.clipPath = 'inset(0 0 0 ' + value + '%)'
    divider.style.left = value + '%'
    divider.hidden = value === 100 || value === 0
    full.href = value === 100 ? old.src : revised.src
    const mode = value === 100 ? 'before' : value === 0 ? 'after' : 'split'
    for (const m of modes) document.getElementById(m)!.setAttribute('aria-pressed', String(mode === m))
  }
  function show(n: number) {
    index = (n + views.length) % views.length
    const name = views[index]!
    select.selectedIndex = index
    old.src = picture(name + '-before')
    revised.src = picture(name + '-after')
    old.alt = labels[name] + ' before'
    revised.alt = labels[name] + ' after'
    live.href = '?print=' + name
    history.replaceState(null, '', '?view=' + name)
    compare(fraction)
  }
  for (const v of views) select.add(new Option(labels[v], v))
  select.onchange = () => show(select.selectedIndex)
  slider.oninput = () => compare(Number(slider.value))
  for (const [i, m] of modes.entries()) document.getElementById(m)!.onclick = () => compare(100 - 50 * i)
  document.getElementById('prev')!.onclick = () => show(index - 1)
  document.getElementById('next')!.onclick = () => show(index + 1)
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'b') compare(fraction === 100 ? 0 : 100)
    if (e.target === slider || e.target === select) return
    if (e.key === 'ArrowLeft') show(index - 1)
    if (e.key === 'ArrowRight') show(index + 1)
  })
  document.querySelector('main')!.hidden = false
  show(index)
  window.__viewerReady = true
}
