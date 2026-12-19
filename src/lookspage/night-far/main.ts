import { views } from './views.ts'

if (location.search === '?timer') {
  const { lookStock } = await import('../../assets/looks/brochure/press.ts')
  delete document.body.dataset.read
  const start = performance.now()
  lookStock('breach')
  document.title = String(performance.now() - start)
} else if (location.search === '?shoot') {
  window.nightFar = (await import('./photo.ts')).photograph
} else gallery()

function title(key: string) {
  const [subject, state, range, study] = key.split('-')
  switch (subject) {
    case 'wide': return 'Eleven stations and one shelter'
    case 'pair': return 'Both entrances · 100 m'
    case 'rear': return 'Both rear walls · 100 m'
    case 'door': return 'Shelter door · ' + state + ' of 4'
    case 'station': return 'Station · ' + state + ' m'
    case 'shelter': return 'Shelter · ' + state + ' m'
    default: return (subject === 'heliconia' ? 'Heliconia' : 'Rosette') + ' · ' + state + ' · ' + range + ' m' + (study ? ' study' : '')
  }
}

function gallery() {
  const files = import.meta.glob<string>('../../../docs/art/looks/brochure/night-far/*/*.png', {
    eager: true, import: 'default',
  })
  const passes = [...document.querySelectorAll<HTMLButtonElement>('[data-pass]')]
  const menu = document.querySelector('select')!
  const image = document.querySelector('img')!
  const link = document.querySelector('figure a') as HTMLAnchorElement
  const blind = document.querySelector<HTMLButtonElement>('#blind')!
  const query = new URLSearchParams(location.search)
  let pass = passes.find(b => b.dataset.pass === query.get('pass')) ?? passes[2]!
  let index = Math.max(0, views.indexOf(query.get('view') ?? ''))
  let cover = query.has('blind')
  for (const key of views) menu.add(new Option(title(key), key))
  function show() {
    const key = views[index]!
    const url = files['../../../docs/art/looks/brochure/night-far/' + pass.dataset.pass + '/' + key + '.png']
    if (!url) throw Error('Missing photograph ' + key)
    image.src = link.href = url
    image.alt = cover ? 'Uncaptioned night photograph' : title(key)
    document.body.classList.toggle('blind', cover)
    blind.textContent = cover ? 'Reveal caption' : 'Cover caption'
    menu.selectedIndex = index
    for (const b of passes) b.setAttribute('aria-pressed', String(pass === b))
    const note = key.endsWith('study') ? 'Study only · Fog 20–68 m · Far plane 68 m' : 'Night print · Fog 10–34 m · Far plane 34 m'
    document.querySelector('output')!.textContent = (index + 1) + ' / ' + views.length + '     ' + note
    history.replaceState(null, '', '?view=' + key + '&pass=' + pass.dataset.pass + (cover ? '&blind' : ''))
  }
  function step(n: number) {
    index = (index + n + views.length) % views.length
    show()
  }
  menu.onchange = () => { index = menu.selectedIndex; show() }
  for (const b of passes) b.onclick = () => { pass = b; show() }
  blind.onclick = () => { cover = !cover; show() }
  document.querySelector<HTMLButtonElement>('#prev')!.onclick = () => step(-1)
  document.querySelector<HTMLButtonElement>('#next')!.onclick = () => step(1)
  addEventListener('keydown', e => {
    if (e.target === menu || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
    if (e.key.toLowerCase() === 'b') passes[(passes.indexOf(pass) + 1) % passes.length]!.click()
    if (e.key.toLowerCase() === 'c') blind.click()
  })
  show()
}
