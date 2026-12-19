interface Reading {
  distance: number
  yaw: number
  red: number
  crownRed: number
  display: string
  outline: string
}
interface Shot extends Reading {
  image: HTMLImageElement
  label: string
  index: number
}

const folder = '../../../docs/art/looks/brochure/raptor-display/'
const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/raptor-display/*.png', {
  eager: true, import: 'default', query: '?url',
})
const counts = import.meta.glob<Reading[]>('../../../docs/art/looks/brochure/raptor-display/*.json', {
  eager: true, import: 'default',
})

async function study() {
  const roll: Record<string, Shot[]> = {}
  for (const [path, src] of Object.entries(photos)) {
    const id = path.slice(folder.length, -4)
    const [pass, animal] = id.split('-')
    const image = new Image()
    image.src = src
    await image.decode()
    const tag = pass === 'old' ? 'Original' : pass === 'first' ? 'First pass' : 'Revised'
    const label = tag + ' ' + animal
    roll[id] = counts[folder + id + '.json']!.map((row, index) => ({ ...row, index, image, label }))
  }

  const byId = (id: string) => document.getElementById(id)!
  const main = document.querySelector('main')!
  const pass = document.querySelector('select')!
  const distances = byId('ranges').querySelectorAll('button')
  const blind = byId('blind'), reveal = byId('reveal'), zoom = byId('zoom')
  let metres = 15, covered = false, close = false
  let mixed: Shot[] | undefined
  function selection() {
    return ['old-velociraptor', pass.value + '-velociraptor', pass.value + '-dilophosaurus'].flatMap(id => roll[id]!)
  }
  function shuffle() {
    mixed = selection()
    for (let i = mixed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const earlier = mixed[j]!
      mixed[j] = mixed[i]!
      mixed[i] = earlier
    }
    covered = true
    draw()
  }

  function row(title: string, shots: Shot[], outline: boolean) {
    const heading = document.createElement('h2')
    heading.textContent = title
    const strip = document.createElement('section')
    main.append(heading, strip)
    for (const [number, shot] of shots.entries()) {
      const figure = document.createElement('figure')
      const image = document.createElement('canvas')
      const ctx = image.getContext('2d')!
      const x = shot.index % 3 * 320, y = Math.floor(shot.index / 3) * 180 + (outline ? 540 : 0)
      image.width = close ? 416 : 320
      image.height = close ? 236 : 180
      ctx.imageSmoothingEnabled = false
      if (close) ctx.drawImage(shot.image, x+56, y+31, 208, 118, 0, 0, 416, 236)
      else ctx.drawImage(shot.image, x, y, 320, 180, 0, 0, 320, 180)

      const caption = document.createElement('figcaption')
      const key = mixed ? '#' + (number + 1) + '  ' : ''
      caption.textContent = key + (covered ? '' : shot.label)
      if (!covered) {
        const data = document.createElement('small')
        data.textContent = mixed ? `${shot.distance} m · ${shot.yaw}°`
          : outline ? `${shot.display} display · ${shot.outline} body`
          : `${shot.red} red · ${shot.crownRed} on head display`
        caption.append(data)
      }
      figure.append(image, caption)
      strip.append(figure)
    }
  }

  function draw() {
    main.replaceChildren()
    document.querySelector('details')!.hidden = !!mixed || pass.value !== 'final'
    byId('ranges').hidden = pass.hidden = !!mixed
    byId('blind-controls').hidden = !mixed
    blind.textContent = mixed ? 'Back to comparisons' : 'Shuffle unlabelled outlines'
    reveal.textContent = covered ? 'Reveal names' : 'Cover names'
    document.body.classList.toggle('close', close)
    zoom.setAttribute('aria-pressed', String(close))
    const note = byId('note')
    if (mixed) {
      note.textContent = 'Name each animal before revealing the captions. The order stays fixed until you shuffle again.'
      return row('All distances and angles', mixed, true)
    }
    for (const button of distances) button.setAttribute('aria-pressed', String(+button.value === metres))
    note.textContent = 'Counts are in print pixels. Outlines give width × height of the head display and the whole animal.'
      + (metres === 24 ? ' At 24 m the distant material removes the flush.' : '')
    for (const outline of [false, true]) {
      for (const [i, angle] of ['Front', 'Three-quarters', 'Side'].entries()) {
        const shots = selection().filter(s => s.distance === metres && s.yaw === i*45)
        row(`${outline ? 'Outline' : 'Night'}  /  ${angle}  ·  ${metres} m`, shots, outline)
      }
    }
  }

  for (const button of distances) button.onclick = () => { metres = +button.value; draw() }
  zoom.onclick = () => { close = !close; draw() }
  pass.onchange = draw
  blind.onclick = () => {
    if (!mixed) return shuffle()
    mixed = undefined
    covered = false
    draw()
  }
  byId('again').onclick = shuffle
  reveal.onclick = () => { covered = !covered; draw() }
  draw()
}

if (location.search.includes('shoot')) void import('./photo.ts')
else void study()
