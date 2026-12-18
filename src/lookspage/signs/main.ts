import { prints } from './views.ts'
const query = new URLSearchParams(location.search)
declare global {
  interface Window {
    cost?: { calls: number; triangles: number }
  }
}
if (query.has('shoot')) {
  if (query.get('shoot') === 'letters') window.cost = (await import('./paper.ts')).letters()
  else {
    const { expose } = await import('./photo.ts')
    window.cost = expose(query.get('shoot')!)
  }
} else {
  const pictures = import.meta.glob<string>('../../../docs/art/looks/brochure/signs/*.jpg', {
    eager: true,
    import: 'default',
  })
  document.body.innerHTML =
    '<header><strong>CALDERA • Signs and the hand</strong><button aria-label="Previous">←</button><select aria-label="Picture"></select><button aria-label="Next">→</button><button>First</button><button>Final</button><button>Pair</button><label><input type="checkbox"> Greyscale</label></header><main></main>'
  const list = document.querySelector('select')!,
    buttons = [...document.querySelectorAll('button')]
  for (const name of prints) list.add(new Option(name.replace('-', ' · '), name))
  list.selectedIndex = Math.max(0, prints.indexOf(query.get('view') ?? ''))
  let mode = 1
  function show(step = 0) {
    list.selectedIndex = (list.selectedIndex + step + prints.length) % prints.length
    const main = document.querySelector('main')!
    main.replaceChildren()
    for (const [i, pass] of ['first', 'final'].entries()) {
      if (mode !== i && mode !== 2) continue
      const img = new Image()
      img.alt = list.value + ' ' + pass
      img.src = pictures['../../../docs/art/looks/brochure/signs/' + list.value + '-' + pass + '.jpg']!
      main.append(img)
    }
    buttons.slice(2).forEach((b, i) => b.setAttribute('aria-pressed', String(i === mode)))
  }
  const grey = document.querySelector('input')!
  grey.onchange = () => {
    document.querySelector('main')!.style.filter = grey.checked ? 'grayscale(1)' : ''
  }
  list.onchange = () => show()
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i > 1) mode = i - 2
        show(i > 1 ? 0 : i * 2 - 1)
      }),
  )
  document.onkeydown = (e) => {
    if (e.target === list || e.target === grey) return
    if (e.key === ' ') {
      mode = mode === 1 ? 0 : 1
      e.preventDefault()
    }
    show(e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0)
  }
  show()
}
