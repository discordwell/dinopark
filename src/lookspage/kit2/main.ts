import { views, type View } from './views.ts'

const query = new URLSearchParams(location.search)
if (query.has('shoot')) {
  const { expose } = await import('./photo.ts')
  window.kitPrint = expose(query.get('shoot') as View)
} else {
  const prints = import.meta.glob<string>('../../../docs/art/looks/brochure/kit2/*.jpg', {
    eager: true, import: 'default',
  })
  document.body.innerHTML = `
    <header>
      <h1>Five readings</h1>
      <output></output>
      <nav aria-label="Photographs">
        <button aria-label="Previous">←</button>
        <select aria-label="View"></select>
        <button aria-label="Next">→</button>
      </nav>
      <section aria-label="Pass">
        <button>First</button><button>Final</button><button>Pair</button>
      </section>
    </header>
    <main></main>`
  const list = document.querySelector('select')!
  const stage = document.querySelector('main')!
  const passes = [...document.querySelectorAll('section button')]
  const viewsInOrder = Object.keys(views)
  for (const [id, title] of Object.entries(views)) list.add(new Option(title, id))
  list.selectedIndex = Math.max(0, viewsInOrder.indexOf(query.get('view') ?? ''))
  let pass = 1
  function show(step = 0) {
    list.selectedIndex = (list.selectedIndex + list.length + step) % list.length
    const view = list.value as View
    const zoom = view === 'opening' ? 'Opening' : view === 'hand' ? '60 m' : 'Closest'
    document.querySelector('output')!.value = (list.selectedIndex + 1) + ' / ' + list.length + ' · ' + zoom
    stage.replaceChildren()
    passes.forEach((b, i) => b.setAttribute('aria-pressed', String(pass === i)))
    for (const [index, name] of ['first', 'final'].entries()) {
      if (pass !== 2 && pass !== index) continue
      const img = new Image()
      img.src = prints['../../../docs/art/looks/brochure/kit2/' + view + '-' + name + '.jpg']!
      img.alt = views[view] + ' · ' + name
      img.title = 'Click to toggle original size'
      img.onclick = () => img.classList.toggle('full')
      stage.append(img)
    }
  }
  list.onchange = () => show()
  passes.forEach((b, i) => b.addEventListener('click', () => { pass = i; show() }))
  document.querySelectorAll('nav button').forEach((b, i) => b.addEventListener('click', () => show(i ? 1 : -1)))
  document.onkeydown = e => {
    if (e.key === 'Escape') stage.querySelector('.full')?.classList.remove('full')
    if (e.target === list || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'ArrowLeft') show(-1)
    if (e.key === 'ArrowRight') show(1)
    if (e.key === 'a' || e.key === 'b') {
      pass = e.key === 'a' ? 1 : 0
      show()
    }
  }
  show()
}
