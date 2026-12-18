import { views, type View } from './views.ts'
const query = new URLSearchParams(location.search)
if (query.has('shoot')) {
  const { expose } = await import('./photo.ts')
  window.backPrint = expose(query.get('shoot') as View)
} else {
  const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/back/*.jpg', {
    eager: true,
    import: 'default',
  })
  document.body.innerHTML =
    '<header><strong>CALDERA • Front and back</strong><button aria-label="Previous">←</button><select aria-label="Photograph"></select><button aria-label="Next">→</button><button>First</button><button>Final</button><button>Pair</button></header><main></main>'
  const list = document.querySelector('select')!
  const buttons = Array.from(document.querySelectorAll('button'))
  const main = document.querySelector('main')!
  for (const [id, title] of Object.entries(views)) list.add(new Option(title, id))
  list.selectedIndex = Math.max(0, Object.keys(views).indexOf(query.get('view') ?? ''))
  let pass = 1
  function show(move = 0) {
    list.selectedIndex = (list.selectedIndex + move + list.length) % list.length
    main.replaceChildren()
    for (const [i, tag] of ['first', 'final'].entries()) {
      if (pass !== 2 && pass !== i) continue
      const img = new Image()
      img.alt = list.selectedOptions[0]!.text + ' • ' + tag
      img.src = photos['../../../docs/art/looks/brochure/back/' + list.value + '-' + tag + '.jpg']!
      main.append(img)
    }
    buttons.slice(2).forEach((b, i) => b.setAttribute('aria-pressed', String(i === pass)))
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i > 1) pass = i - 2
        show([-1, 1][i])
      }),
  )
  list.onchange = () => show()
  document.onkeydown = (e) => {
    if (e.target === list) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') show(e.key === 'ArrowLeft' ? -1 : 1)
    if (e.key === ' ') e.preventDefault()
    const key = e.key.toLowerCase()
    if (key === 'b' || key === 'a' || key === ' ') {
      pass = key === ' ' ? 2 : key === 'a' || pass === 0 ? 1 : 0
      show()
    }
  }
  show()
}
