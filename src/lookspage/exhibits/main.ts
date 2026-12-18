import { views } from './views.ts'

const params = new URLSearchParams(location.search)
const still = params.get('print')
if (still && views.includes(still)) (await import('./photo.ts')).expose(still)
else gallery()

function gallery() {
  const pictures = import.meta.glob<string>('../../../docs/art/looks/brochure/exhibits/*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  })
  const select = document.querySelector('select')!
  const old = document.querySelector<HTMLImageElement>('#old')!
  const revised = document.querySelector<HTMLImageElement>('#new')!
  const slider = document.querySelector('input')!
  const full = document.querySelector<HTMLAnchorElement>('#full')!
  const modes = ['before', 'split', 'after']
  let index = Math.max(0, views.indexOf(params.get('view') ?? ''))
  function compare(n: number) {
    slider.value = String(n)
    revised.style.clipPath = 'inset(0 0 0 ' + n + '%)'
    full.href = n === 100 ? old.src : revised.src
    for (const mode of modes)
      document
        .getElementById(mode)!
        .setAttribute('aria-pressed', String(mode === (n === 100 ? 'before' : n === 0 ? 'after' : 'split')))
  }
  function show(i: number) {
    index = (i + views.length) % views.length
    select.selectedIndex = index
    const name = views[index]!
    const path = '../../../docs/art/looks/brochure/exhibits/' + name
    old.src = pictures[path + '-before.png']!
    revised.src = pictures[path + '-after.png']!
    old.alt = name + ' before'
    revised.alt = name + ' after'
    document.querySelector<HTMLAnchorElement>('#live')!.href = '?print=' + name
    history.replaceState(null, '', '?view=' + name)
    compare(+slider.value)
  }
  for (const v of views)
    select.add(
      new Option(
        v.replace('night-', 'night · ').replace(/^./, (m) => m.toUpperCase()),
        v,
      ),
    )
  select.onchange = () => show(select.selectedIndex)
  slider.oninput = () => compare(+slider.value)
  modes.forEach((m, i) => (document.getElementById(m)!.onclick = () => compare(100 - 50 * i)))
  document.getElementById('prev')!.onclick = () => show(index - 1)
  document.getElementById('next')!.onclick = () => show(index + 1)
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'b') compare(+slider.value === 100 ? 0 : 100)
    if (e.target === slider || e.target === select) return
    if (e.key === 'ArrowLeft') show(index - 1)
    if (e.key === 'ArrowRight') show(index + 1)
  })
  document.querySelector('main')!.hidden = false
  slider.value = '0'
  show(index)
}
window.__viewerReady = true
