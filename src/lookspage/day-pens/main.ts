import { prints, caption } from './views.ts'
const query = new URLSearchParams(location.search)
if (query.has('shoot')) {
  const { expose } = await import('./photo.ts')
  window.penPrint = expose(query.get('shoot')!)
} else {
  const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/day-pens/*.jpg', {
    eager: true,
    import: 'default',
  })
  document.body.innerHTML =
    '<header><strong>CALDERA • Inside the fence</strong><button aria-label="Previous photograph">←</button><select aria-label="Photograph"></select><button aria-label="Next photograph">→</button><button>Before</button><button>After</button><button>Pair</button></header><main></main>'
  const list = document.querySelector('select')!
  const buttons = Array.from(document.querySelectorAll('button'))
  for (const name of prints) list.add(new Option(caption(name), name))
  let mode = 1
  list.selectedIndex = Math.max(0, prints.indexOf(query.get('view') ?? ''))
  function show(key = '') {
    const main = document.querySelector('main')!
    if (key === 'ArrowLeft' || key === 'ArrowRight')
      list.selectedIndex =
        (list.selectedIndex + (key === 'ArrowLeft' ? -1 : 1) + prints.length) % prints.length
    if (key === 'b') mode = Number(mode === 0)
    if (key === 'a') mode = 1
    if (key === ' ') mode = 2
    main.replaceChildren()
    for (const [i, tag] of ['before', 'after'].entries()) {
      if (mode !== 2 && mode !== i) continue
      const img = new Image()
      img.alt = list.value + ' ' + tag
      img.src = photos['../../../docs/art/looks/brochure/day-pens/' + list.value + '-' + tag + '.jpg']!
      main.append(img)
    }
    buttons.slice(2).forEach((b, i) => b.setAttribute('aria-pressed', String(mode === i)))
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i >= 2) mode = i - 2
        show(['ArrowLeft', 'ArrowRight'][i])
      }),
  )
  list.onchange = () => show()
  document.onkeydown = (e) => {
    if (e.target === list) return
    if (e.key === ' ') e.preventDefault()
    show(e.key.length === 1 ? e.key.toLowerCase() : e.key)
  }
  show()
}
