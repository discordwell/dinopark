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
  const path = '../../../docs/art/looks/brochure/day-loose/'
  for (const pass of ['first', 'final']) {
    document.querySelector<HTMLAnchorElement>('#' + pass)!.href = pictures[path + pass + '-quarters.jpg']!
  }
  const modes = ['both', 'before', 'after']
  let index = Math.max(0, views.indexOf(params.get('view') ?? 'velociraptor-40'))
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
    const reach = name === 'watched'
    const paired = pairs.includes(name) || reach
    const legacy = name === 'river-legacy'
    document.getElementById('before')!.textContent = reach ? 'Outside' : 'Control'
    document.getElementById('after')!.textContent = reach ? 'Inside' : 'Revision'
    old.closest('figure')!.querySelector('figcaption')!.textContent = reach
      ? 'Outside reach · at the station'
      : legacy
        ? 'Original lawn depth · ac17c7b'
        : 'Console · 923827a'
    revised.closest('figure')!.querySelector('figcaption')!.textContent = reach
      ? 'Inside reach · three cells ahead'
      : legacy
        ? 'Current lawn depth · 923827a'
        : 'Day response'
    for (const img of [old, revised]) {
      if (!paired && img === old) continue
      const suffix = img === old ? 'before' : 'after'
      const file = reach && img === old ? 'unwatched-after' : name + '-' + suffix
      img.src = pictures[path + file + '.jpg']!
      img.closest('a')!.href = img.src
      img.alt = file.replaceAll('-', ' ')
    }
    for (const m of ['before', 'both']) document.querySelector<HTMLButtonElement>('#' + m)!.disabled = !paired
    document.querySelector<HTMLAnchorElement>('#live')!.href = '?print=' + name
    history.replaceState(null, '', '?view=' + name)
    compare(!paired ? 'after' : reach ? 'both' : mode)
  }
  const titles: Record<string, string> = {
    'river-legacy': 'River depth · 273 m',
    'river-273': 'Response · 273 m',
    gate: 'Through the gate',
    bay: 'Through a broken bay',
    scatter: 'Guests scatter',
    leaving: 'Leaving the station',
    crossing: 'Crossing the park',
    arriving: 'Team arrives',
    stun: 'Stun',
    home: 'Back inside',
    injured: 'Member off duty',
    lethal: 'Lethal',
    watched: 'Command reach',
    unwatched: 'Outside reach',
  }
  for (const v of views)
    select.add(
      new Option(titles[v] ?? v.replace(/-(\d+)/, ' · $1 m').replace(/^./, (m) => m.toUpperCase()), v),
    )
  select.onchange = () => show(select.selectedIndex)
  modes.forEach((m) => (document.getElementById(m)!.onclick = () => compare(m)))
  document.getElementById('prev')!.onclick = () => show(index - 1)
  document.getElementById('next')!.onclick = () => show(index + 1)
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'b' && !document.querySelector<HTMLButtonElement>('#before')!.disabled)
      compare(mode === 'before' ? 'after' : 'before')
    if (e.target === select) return
    if (e.key === 'ArrowLeft') show(index - 1)
    if (e.key === 'ArrowRight') show(index + 1)
  })
  document.querySelector('main')!.hidden = false
  show(index)
}
window.__viewerReady = true
