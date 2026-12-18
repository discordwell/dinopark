import { distances, views, type View } from './views.ts'

if (location.search === '?shoot') void import('./photo.ts')
else {
  const images = import.meta.glob<string>('../../../docs/art/looks/brochure/night-read/*.png', { eager: true, import: 'default' })
  const groups: Record<string, View[]> = {
    '01  Verge': ['palms','forest','garden','verge','signs','wreck'],
    '02  Gate': ['open','closed','break','loose','across'],
    '03  Relay': ['dead','held','on'],
    '03  Plate': ['switch','holding','inlet'],
    '04  Strongpoint': ['front','east','rear','west','corner','dome'],
    '05  Panes': ['watch','issued','stocked','pickup','vacant','side','back','oblique'],
    '05  Room': ['room'],
  }
  const chapters = Object.keys(groups)
  const page = document.querySelector('main')!
  const [chaptersBar, controls] = document.querySelectorAll('nav')
  let index = 0, range = 1, pool = true
  function button(bar: HTMLElement, label: string, pressed: boolean, action: () => void) {
    const b = document.createElement('button')
    b.textContent = label
    b.setAttribute('aria-pressed', String(pressed))
    b.onclick = () => { action(); show() }
    bar.append(b)
  }
  function select(i: number) {
    index = (i + chapters.length) % chapters.length
    range = index === 0 || chapters[index] === '05  Panes' ? 1 : 0
  }
  function show() {
    const ids = groups[chapters[index]!]!
    const steps = distances(ids[0]!)
    chaptersBar!.replaceChildren()
    controls!.replaceChildren()
    page.replaceChildren()
    chapters.forEach((label, i) => button(chaptersBar!, label, index === i, () => select(i)))
    steps.forEach((distance, i) => button(controls!, distance + ' m', range === i, () => { range = i }))
    for (const light of [false,true]) button(controls!, light ? 'Pool' : 'Mist', pool === light, () => { pool = light })
    button(controls!, 'Thumbnails', page.classList.contains('small'), () => page.classList.toggle('small'))
    for (const id of ids) {
      const section = document.createElement('section'), caption = document.createElement('h2')
      const pair = document.createElement('div')
      caption.textContent = views[id]
      section.append(caption, pair)
      for (const label of ['Before','After']) {
        const key = id + '-' + steps[range] + (pool ? '-pool-' : '-mist-') + label.toLowerCase() + '.png'
        const photo = new Image(), frame = document.createElement('figure'), title = document.createElement('figcaption')
        photo.src = images['../../../docs/art/looks/brochure/night-read/' + key]!
        photo.alt = label + ' · ' + views[id] + ' · ' + steps[range] + ' m'
        title.textContent = label
        frame.append(photo,title)
        pair.append(frame)
      }
      page.append(section)
    }
    window.__viewerReady = true
  }
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') select(index+1)
    else if (e.key === 'ArrowLeft') select(index-1)
    else if (e.key.toLowerCase() === 't') page.classList.toggle('small')
    else return
    show()
  })
  show()
}
