declare global { interface Window { mammothPrint: { calls: number; triangles: number } } }
import { days, views, type View } from './views.ts'
const query = new URLSearchParams(location.search)
if (query.has('shoot')) {
  const { expose } = await import('./photo.ts')
  window.mammothPrint = expose(query.get('shoot') as View)
} else {
  const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/mammoth/*.png', {
    eager: true,
    import: 'default',
  })
  document.body.innerHTML =
    '<header><strong>CALDERA • Landfall</strong><button aria-label="Previous">←</button><select aria-label="Photograph"></select><button aria-label="Next">→</button><button>First</button><button>Final</button><button>Pair</button><button>Compare days</button><button>Five &amp; seven</button></header><main></main>'
  const list = document.querySelector('select')!
  const buttons = Array.from(document.querySelectorAll('button'))
  const main = document.querySelector('main')!
  for (const [id, title] of Object.entries(views)) list.add(new Option(title, id))
  list.selectedIndex = Math.max(0, Object.keys(views).indexOf(query.get('view') ?? ''))
  let pass = query.has('shapes') ? 4 : query.has('days') ? 3 : 1
  function show(move = 0) {
    if (move && pass === 4) pass = 1
    list.selectedIndex = (list.selectedIndex + move + list.length) % list.length
    main.replaceChildren()
    const pair = days.find(d => d.includes(list.value))
    buttons[5]!.hidden = !pair
    if (!pair && pass === 3) pass = 1
    const print = (id: string, tag: string) => {
      const img = new Image()
      img.alt = views[id as View] + ' • ' + tag
      img.onclick = () => img.classList.toggle('full')
      img.src = photos['../../../docs/art/looks/brochure/mammoth/' + id + '-' + tag + '.png']!
      main.append(img)
    }
    if (pass === 4) {
      print('elbow', 'final')
      print('herd', 'final')
    } else if (pass === 3 && pair) {
      for (const id of pair) print(id, 'final')
    } else {
      if (pass !== 1) print(list.value, 'first')
      if (pass !== 0) print(list.value, 'final')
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
  list.onchange = () => {
    if (pass === 4) pass = 1
    show()
  }
  document.onkeydown = (e) => {
    if (e.key === 'Escape') main.querySelector('.full')?.classList.remove('full')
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
