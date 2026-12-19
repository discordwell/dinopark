import { photograph, canvas } from './photo.ts'
import { views } from './views.ts'

declare global {
  interface Window {
    islandShot: (id: string) => ReturnType<typeof photograph> & { data: string }
  }
}

if (location.search.includes('shoot')) {
  window.islandShot = (id) => ({ ...photograph(id), data: canvas.toDataURL() })
} else {
  const first = import.meta.glob<string>('../../../docs/art/looks/brochure/island-night/first/*.png', {
    query: '?url',
    import: 'default',
    eager: true,
  })
  const main = document.querySelector('main')!
  main.innerHTML = `<nav aria-label="Island after closing">
    <button id="prev" aria-label="Previous photograph">←</button>
    <select aria-label="Photograph"></select>
    <button id="next" aria-label="Next photograph">→</button>
    <button id="compare" aria-pressed="false">B · First pass</button>
    <output></output></nav><img width="1280" height="800" alt="First pass">`
  const select = main.querySelector('select')!,
    compare = main.querySelector('#compare')!
  const image = main.querySelector('img')!,
    report = main.querySelector('output')!
  let before = false
  for (const [i, id] of views.entries())
    select.add(new Option(i + 1 + ' / ' + views.length + '   ' + id.replaceAll('-', ' '), id))
  main.append(canvas)
  function show() {
    const id = select.value
    image.hidden = !before
    canvas.hidden = before
    compare.setAttribute('aria-pressed', String(before))
    history.replaceState(null, '', '#' + id)
    if (before) {
      image.src = first['../../../docs/art/looks/brochure/island-night/first/' + id + '.png']!
      report.value = 'First pass'
    } else {
      const { triangles, calls, lamps } = photograph(id)
      report.value = triangles.toLocaleString('en') + ' triangles · ' + calls + ' calls · ' + lamps + ' lamps'
      canvas.setAttribute('aria-label', id.replaceAll('-', ' '))
    }
  }
  function step(d: number) {
    select.selectedIndex = (select.selectedIndex + d + views.length) % views.length
    show()
  }
  function toggle() {
    before = !before
    show()
  }
  select.onchange = show
  main.querySelector('#prev')!.addEventListener('click', () => step(-1))
  main.querySelector('#next')!.addEventListener('click', () => step(1))
  compare.addEventListener('click', toggle)
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'b') toggle()
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
  })
  const start = location.hash.slice(1)
  select.value = views.includes(start) ? start : 'overrun-150'
  show()
}
