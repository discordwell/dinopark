import { views, type View } from './views.ts'

declare global {
  interface Window {
    zooPrint: { calls: number; triangles: number }
  }
}
const query = new URLSearchParams(location.search)
const shot = query.get('shoot') as View | null
if (shot && Object.hasOwn(views, shot)) {
  if (shot === 'letters' || shot === 'calendar' || shot === 'strip') {
    const { paper } = await import('./paper.ts')
    paper(shot)
    window.zooPrint = { calls: 0, triangles: 0 }
  } else {
    const { photograph } = await import('./photo.ts')
    window.zooPrint = photograph(shot)
  }
} else {
  const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/zoo/*.png', {
    eager: true,
    import: 'default',
  })
  document.body.innerHTML = `<header><strong>CALDERA / Zoo</strong>
    <button aria-label="Previous">←</button><select aria-label="Plate"></select><button aria-label="Next">→</button>
    <button>First</button><button>Final</button><button>Pair</button><button>Buy both</button></header><main></main>`
  const main = document.querySelector('main')!
  const list = document.querySelector('select')!
  for (const [key, title] of Object.entries(views)) list.add(new Option(title, key))
  list.value = Object.hasOwn(views, query.get('view') ?? '') ? query.get('view')! : 'sale'
  const buttons = Array.from(document.querySelectorAll('button'))
  let mode = 1
  function show(change = 0) {
    list.selectedIndex = (list.selectedIndex + list.length + change) % list.length
    main.replaceChildren()
    const print = (key: string, pass: string) => {
      const img = new Image()
      img.src = photos['../../../docs/art/looks/brochure/zoo/' + key + '-' + pass + '.png']!
      img.alt = views[key as View] + ' · ' + pass
      img.onclick = () => img.classList.toggle('full')
      main.append(img)
    }
    if (mode === 3) {
      print('sale', 'final')
      print('bought', 'final')
    } else {
      if (mode !== 1) print(list.value, 'first')
      if (mode !== 0) print(list.value, 'final')
    }
    buttons.slice(2).forEach((button, i) => button.setAttribute('aria-pressed', String(i === mode)))
  }
  list.onchange = () => {
    if (mode === 3) mode = 1
    show()
  }
  function turn(direction: number) {
    if (mode === 3) mode = 1
    show(direction)
  }
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (i < 2) return turn(i ? 1 : -1)
        mode = i - 2
        show()
      }),
  )
  document.onkeydown = (e) => {
    if (e.key === 'Escape') main.querySelector('.full')?.classList.remove('full')
    if (e.target === list) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') turn(e.key === 'ArrowLeft' ? -1 : 1)
    if (e.key === 'a' || e.key === 'b') {
      mode = e.key === 'a' ? 1 : 0
      show()
    }
  }
  show()
}
