import { views, pairs } from './views.ts'

const params = new URLSearchParams(location.search)
const still = params.get('print')
if (still && views.includes(still)) (await import('./photo.ts')).expose(still, params.has('control'))
else gallery()

function gallery() {
  const pictures = import.meta.glob<string>('../../../docs/art/looks/brochure/day-loose/*.jpg', {
    eager: true,
    query: '?url',
    import: 'default',
  })
  const select = document.querySelector('select')!
  const old = document.querySelector<HTMLImageElement>('#old')!
  const revised = document.querySelector<HTMLImageElement>('#new')!
  const modes = ['both', 'before', 'after']
  let index = Math.max(0, views.indexOf(params.get('view') ?? ''))
  let mode = 'both'
  function compare(value: string) {
    mode = value
    old.closest('figure')!.hidden = mode === 'after'
    revised.closest('figure')!.hidden = mode === 'before'
    for (const m of modes) document.getElementById(m)!.setAttribute('aria-pressed', String(mode === m))
  }
  function show(i: number) {
    index = (i + views.length) % views.length
    select.selectedIndex = index
    const name = views[index]!
    const paired = pairs.includes(name)
    const path = '../../../docs/art/looks/brochure/day-loose/' + name
    for (const img of [old, revised]) {
      if (!paired && img === old) continue
      const suffix = img === old ? 'before' : 'after'
      img.src = pictures[path + '-' + suffix + '.jpg']!
      img.closest('a')!.href = img.src
      img.alt = name + ' ' + suffix
    }
    for (const m of ['before', 'both']) document.querySelector<HTMLButtonElement>('#'+m)!.disabled = !paired
    document.querySelector<HTMLAnchorElement>('#live')!.href = '?print=' + name
    history.replaceState(null, '', '?view=' + name)
    compare(paired ? mode : 'after')
  }
  for (const v of views) select.add(new Option(v.replace(/-(\d+)/, ' · $1 m').replace(/^./, m=>m.toUpperCase()),v))
  select.onchange = () => show(select.selectedIndex)
  modes.forEach(m => (document.getElementById(m)!.onclick = () => compare(m)))
  document.getElementById('prev')!.onclick = () => show(index - 1)
  document.getElementById('next')!.onclick = () => show(index + 1)
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'b' && pairs.includes(views[index]!)) compare(mode === 'before' ? 'after' : 'before')
    if (e.target === select) return
    if (e.key === 'ArrowLeft') show(index - 1)
    if (e.key === 'ArrowRight') show(index + 1)
  })
  document.querySelector('main')!.hidden = false
  show(index)
}
window.__viewerReady = true
