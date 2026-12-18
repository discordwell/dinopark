import { subjects, captions, species, type Subject } from './views.ts'

if (new URLSearchParams(location.search).has('shoot')) {
  const { shoot } = await import('./photo.ts')
  Object.assign(window, { shoot })
} else {
  const list = document.querySelector('select')!
  const main = document.querySelector('main')!
  const caption = document.querySelector('p')!
  const pairs = document.querySelector('section')!
  const heading = document.querySelector('h2')!
  const compare = document.querySelector<HTMLButtonElement>('#compare')!
  const titles: Partial<Record<Subject, string>> = {
    apex: 'Tyrannosaurus',
    dome: 'The cut and the claw',
    bite: 'At the door',
    detail: 'Taking the hit',
    roster: 'Your detail',
    tracks: 'What they left',
    breakers: 'Other headline animals',
  }
  for (const view of subjects) list.add(new Option(titles[view] ?? view[0]!.toUpperCase() + view.slice(1), view))
  const frames = import.meta.glob('../../../docs/art/looks/brochure/night-life/*.png', {
    query: '?url',
    import: 'default',
    eager: true,
  }) as Record<string, string>
  let before = false,
    i = 0
  function show() {
    const view = list.value as Subject
    const rows = captions(view)
    i = ((i % rows.length) + rows.length) % rows.length
    const animal = species.some((v) => v === view)
    const controls = view !== 'tracks' && view !== 'breakers' && i < 12
    if (!controls) before = false
    compare.disabled = !controls
    const tag = before ? 'before' : 'after'
    caption.textContent = [tag.toUpperCase(), rows[i], i + 1 + ' / ' + rows.length, '↑ ↓ study'].join('    ·    ')
    function photo(j: number, version: string) {
      const image = new Image()
      image.alt = list.selectedOptions[0]!.text + ' / ' + rows[j] + ' / ' + version
      image.src = frames['../../../docs/art/looks/brochure/night-life/' + view + '-' + version + '-' + j + '.png']!
      return image
    }
    main.replaceChildren(photo(i, tag))
    heading.textContent = animal
      ? 'Warning and approach   /   Wind-up and contact'
      : view === 'breakers'
        ? 'Other parks · Same camera and timing'
        : view === 'tracks'
          ? 'Signs at the break'
          : 'Before   /   After'
    function frame(j: number, version: string) {
      const button = document.createElement('button')
      button.append(rows[j] + ' · ' + version, photo(j, version))
      button.onclick = () => {
        i = j
        before = version === 'before'
        show()
        window.scrollTo(0, 0)
      }
      return button
    }
    if (animal) {
      const order = [1, 7, 4, 10, 0, 6, 3, 9, 2, 8, 5, 11]
      pairs.replaceChildren(
        ...order.map((j) => frame(j, tag)),
        ...[16, 7, 15, 6, 17, 8, 12, 13, 14].map((j) => frame(j, 'after')),
      )
    } else {
      pairs.replaceChildren(
        ...rows.flatMap((_, j) =>
          view === 'tracks' || view === 'breakers' ? [frame(j, 'after')] : [frame(j, 'before'), frame(j, 'after')],
        ),
      )
    }
    history.replaceState(null, '', '#' + view + '/' + i)
  }
  const [key, index] = location.hash.slice(1).split('/')
  list.value = subjects.includes(key as Subject) ? key! : 'dome'
  i = Number.isInteger(Number(index)) ? Number(index) : 0
  list.onchange = () => {
    i = 0
    show()
  }
  compare.onclick = () => {
    before = !before
    show()
  }
  document.querySelector<HTMLButtonElement>('#back')!.onclick = () => {
    i--
    show()
  }
  document.querySelector<HTMLButtonElement>('#next')!.onclick = () => {
    i++
    show()
  }
  document.querySelector<HTMLButtonElement>('#pairs')!.onclick = () => heading.scrollIntoView()
  window.onkeydown = (event) => {
    if (event.key === 'ArrowRight') i++
    else if (event.key === 'ArrowLeft') i--
    else if (event.key.toLowerCase() === 'b') before = !before
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      list.selectedIndex =
        (list.selectedIndex + (event.key === 'ArrowUp' ? -1 : 1) + subjects.length) % subjects.length
      i = 0
    } else return
    event.preventDefault()
    show()
  }
  show()
}
