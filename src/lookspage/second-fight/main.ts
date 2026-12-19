import { canvas, stage } from './photo.ts'
import { distances, filename, frames, views, type Animal, type View } from './views.ts'

const labels: Record<View, string> = {
  mourn: 'Mourn',
  'struck-left': 'Struck · from −X',
  'struck-right': 'Struck · from +X',
  'rise-rail': 'Rise · rail',
  'rise-sign': 'Rise · lit sign',
  pace: 'Pace',
  'eyes-sign': 'Eyes · lit sign',
  'eyes-job': 'Eyes · job light',
}

function proof() {
  const byId = (id: string) => document.getElementById(id)!
  const study = document.querySelector('select')!
  const slide = document.querySelector('input')!
  const time = document.querySelector('output')!
  const still = byId('still')
  const play = byId('play')
  const slow = byId('slow')
  const strips = byId('strips')
  byId('screen').append(canvas)
  let animal: Animal = 'velociraptor'
  let view: View = 'mourn'
  let distance = 15, frame = 0
  let first = false, blind = false, quarter = false
  let rig: ReturnType<typeof stage> | undefined
  let playing = false, start = 0
  const roll = () => frames(view, animal)
  const path = (d: number) => '/docs/art/looks/brochure/second-fight/' +
    (first ? 'first/' : 'final/') + filename(animal, view, d)
  const metres = (d: number) => d ? d + ' m' : '16 · 20 · 24 m'
  function caption() {
    if (blind) return 'What happened? What comes next? How many are looking at you?'
    switch (view) {
      case 'mourn': return 'Two touches at 9 and 18. The call starts at 25. The head comes back to you at 64.'
      case 'struck-left': case 'struck-right': return 'Impact at 0. Look for the folded knee at 7 and the catch before the first running stride at 14.'
      case 'rise-rail': case 'rise-sign': return 'From watch to full height at 10. The foot lands at 13. The warning takes over at 24.'
      case 'pace': return 'Hold or restart on a plant at 0 or ' + (animal === 'velociraptor' ? 18 : 24) + '. One metre per second.'
      case 'eyes-job': case 'eyes-sign': return 'Left to right at 16, 20 and 24 m. The ' +
        (view === 'eyes-job' && !first ? 'last' : 'middle') + ' one is hurt. Watch for the blinks and the turn.'
    }
  }
  function paused() {
    playing = false
    play.textContent = 'Play'
  }
  function draw(f: number) {
    const shots = roll()
    const index = shots.reduce((best, at, i) => Math.abs(at - f) < Math.abs(shots[best]! - f) ? i : best, 0)
    frame = first ? shots[index]! : f
    slide.value = String(first ? index : frame)
    time.textContent = metres(distance) + ' · f ' + Math.round(frame)
    if (first) {
      still.style.backgroundImage = 'url(' + path(distance) + ')'
      still.style.backgroundPositionX = (100 * index / 7) + '%'
    } else rig!.draw(frame / 30)
    for (const el of strips.querySelectorAll('button'))
      el.setAttribute('aria-current', String(+el.dataset.d! === distance && +el.dataset.f! === frame))
  }
  function seek(d: number, f: number, reset = false) {
    paused()
    if (!reset && d === distance) return draw(f)
    distance = d
    rig?.dispose()
    rig = first ? undefined : stage(animal, view, d)
    slide.max = String(first ? 7 : Math.round(30 * rig!.duration))
    slide.step = '1'
    draw(f)
  }
  function show() {
    study.replaceChildren(...views.map((v, i) => new Option(blind ? 'Study ' + (i + 1) : labels[v], v)))
    study.value = view
    for (const [key, on] of Object.entries({ raptor: animal === 'velociraptor', sail: animal === 'dilophosaurus',
      first, final: !first, cover: blind })) byId(key).setAttribute('aria-pressed', String(on))
    byId('cover').textContent = blind ? 'Show captions' : 'Hide captions'
    byId('cue').textContent = caption()
    still.hidden = !first
    canvas.hidden = play.hidden = slow.hidden = first
    strips.replaceChildren()
    for (const d of distances(view)) {
      const line = document.createElement('div')
      line.className = 'label'
      const label = document.createElement('b')
      label.textContent = metres(d)
      const link = document.createElement('a')
      link.textContent = 'Full strip ↗'
      link.href = path(d)
      link.target = '_blank'
      line.append(label, link)
      const row = document.createElement('div')
      row.className = d ? 'row' : 'row group'
      const [w, h] = !d ? [320, 180]
        : animal === 'velociraptor' ? (d === 7 ? [150, 104] : d === 15 ? [76, 54] : [54, 38])
        : d === 7 ? [218, 148] : d === 15 ? [116, 78] : [78, 54]
      for (const [i, f] of roll().entries()) {
        const button = document.createElement('button')
        const image = document.createElement('span')
        image.className = 'crop'
        const cx = (i + .5) * 320 - (view === 'mourn' ? (first ? -1 : 1) * w * .11 : 0)
        image.style.aspectRatio = w + '/' + h
        image.style.backgroundImage = 'url(' + path(d) + ')'
        image.style.backgroundSize = (256000 / w) + '% auto'
        image.style.backgroundPosition = (100 * (cx - w / 2) / (2560 - w)) + '% center'
        const stamp = document.createElement('span')
        stamp.className = 'stamp'
        stamp.textContent = 'f ' + f
        button.dataset.d = String(d)
        button.dataset.f = String(f)
        button.append(image, stamp)
        button.onclick = () => seek(d, f)
        row.append(button)
      }
      strips.append(line, row)
    }
    seek(distance, frame, true)
  }
  function tick(now: number) {
    if (!playing) return
    const next = (now - start) * .03 * (quarter ? .25 : 1)
    draw(Math.min(next, +slide.max))
    if (next >= +slide.max) paused()
    else requestAnimationFrame(tick)
  }
  play.onclick = () => {
    if (playing) return paused()
    start = performance.now() - (frame >= +slide.max ? 0 : frame / (.03 * (quarter ? .25 : 1)))
    playing = true
    requestAnimationFrame(tick)
  }
  slow.onclick = () => {
    quarter = !quarter
    slow.setAttribute('aria-pressed', String(quarter))
    if (playing) start = performance.now() - frame / (.03 * (quarter ? .25 : 1))
  }
  slide.oninput = () => {
    paused()
    draw(first ? roll()[+slide.value]! : +slide.value)
  }
  study.onchange = () => {
    view = study.value as View
    distance = distances(view).includes(distance) ? distance : distances(view)[0] ? 15 : 0
    frame = 0
    show()
  }
  byId('cover').onclick = () => { blind = !blind; show() }
  byId('raptor').onclick = () => { animal = 'velociraptor'; frame = 0; show() }
  byId('sail').onclick = () => { animal = 'dilophosaurus'; frame = 0; show() }
  byId('first').onclick = () => { first = true; show() }
  byId('final').onclick = () => { first = false; show() }
  show()
}

if (!location.search.includes('shoot')) proof()
