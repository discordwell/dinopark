import { filename, frames, views, type View } from './views.ts'

// Saved, full-resolution prints only. WebGL runs in the photographer.
const studies = {
  pair: ['The pair', 'Which one took the round?'],
  leave: ['At the door', 'Coming in or going home?'],
  turn: ['In motion', 'Where is it looking?'],
  leader: ['Across the park', 'Which animal and coat?'],
}

if (location.search.includes('shoot')) import('./photo.ts')
else proof()

function proof() {
  const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/night-turns/*/*.png',
    { eager: true, query: '?url', import: 'default' })
  const el = (id: string) => document.getElementById(id)!
  const labels = (s: string) => s[0]!.toUpperCase() + s.slice(1).replace(/[A-Z]/g, m => ' ' + m.toLowerCase())
  const play = el('play')
  let view = views.find(v => v.d === 24 && v.study === 'pair' && v.action === 'running')!
  let first = false, blind = true, slow = false, index = 1
  let timer: number | undefined

  function path(v: View) {
    return photos['../../../docs/art/looks/brochure/night-turns/' + (first ? 'first/' : 'final/') + filename(v)]!
  }

  // No overlays. The small samples below the two prints crop the
  // same pixels. A full strip is eight consecutive 320 × 180 frames.
  function print(node: HTMLElement, v: View, i: number, width = 320) {
    const start = i * 320 + (320 - width) / 2
    node.style.backgroundImage = 'url("' + path(v) + '")'
    node.style.backgroundSize = 256000 / width + '% auto'
    node.style.backgroundPosition = (100 * start / (2560 - width)) + '% center'
  }
  function sampleWidth(v: View) {
    if (v.study === 'pair') return v.animal === 'velociraptor' ? 104 : 168
    if (v.study === 'leader') return v.animal === 'diplodocus' ? 320 : v.animal === 'apex' ? 174 : 108
    return v.d === 3 ? 320 : v.d === 8 ? 184 : 108
  }
  function stamp(i: number) {
    if (view.study === 'leave') return 'f ' + frames[view.action][i]
    if (view.study === 'turn') return (i < 4 ? '−' : '+') + '150°'
    if (view.study === 'leader') return i % 2 ? 'Kit' : 'Today'
    return i + 1 + ' / 8'
  }
  function caption(v: View) {
    if (blind) return 'Read the prints first. Show captions to check your answer.'
    switch (v.study) {
      case 'pair':
        return (v.left ? 'Left' : 'Right') + ' hunter wounded. ' + (first
          ? 'One eye dim, the head below the hip. The shoulder fades into the path.'
          : 'Watch the red shoulder dip under load. The tail hangs low even at the top of the step.')
      case 'leave':
        return v.action === 'giveUp' ? 'The feet turn away first. The head stays on you through frame 15. Step off at 24.'
          : 'The hunter is walking away. Its eyes return once over the shoulder, then turn down the path.'
      case 'turn':
        return 'Looking back at you. Four samples over each shoulder. The hips stay on course while the neck bends above the wrists.'
      case 'leader':
        return labels(v.animal) + ' in ' + v.action + '. Front, three-quarter, side and rear quarter. ' +
          (v.d === 20 ? 'Both use the near material here.' : 'Follow the colour over the dark legs and look for the pale bone.')
    }
  }
  function draw(i: number) {
    index = (i + 8) % 8
    const compare = view.study === 'leader'
    print(el('picture'), view, index)
    print(el('detail'), view, compare ? index ^ 1 : index)
    el('detailLabel').textContent = (compare ? (index % 2 ? 'Today' : 'Kit') : 'Night print') + '  ·  320 × 180'
    document.querySelector('output')!.textContent = view.d + ' m   /   ' + stamp(index)
    for (const b of el('strips').querySelectorAll('button'))
      b.setAttribute('aria-current', String(b.dataset.key === filename(view) + '/' + index))
  }
  function stop() {
    window.clearTimeout(timer)
    timer = undefined
    play.textContent = 'Play'
  }
  function step(delta: number) { stop(); draw(index + delta) }
  function button(id: string, text: string, on: boolean, select: () => void) {
    const b = document.createElement('button')
    b.textContent = text
    b.setAttribute('aria-pressed', String(on))
    b.onclick = select
    el(id).append(b)
  }
  function show(v = view, i = index) {
    stop()
    view = v
    const { study, animal, action, d } = v
    const group = views.filter(row => row.study === study)
    const species = group.filter(row => row.animal === animal)
    const rows = species.filter(row => row.action === action)
    for (const id of ['species', 'actions', 'distances', 'studies', 'strips']) el(id).replaceChildren()
    for (const [key, on] of Object.entries({ first, final: !first, blind: !blind, slow }))
      el(key).setAttribute('aria-pressed', String(on))
    el('blind').textContent = blind ? 'Show captions' : 'Hide captions'
    el('question').textContent = studies[study][1]!
    el('caption').textContent = caption(v)
    play.hidden = el('slow').hidden = study === 'leader' || study === 'turn'
    for (const [n, [k, names]] of Object.entries(studies).entries()) {
      const matches = views.filter(x => x.study === k)
      const initial = k === 'leader' ? matches.find(x => x.d === 40)! :
        matches.find(x => x.animal === animal && x.d === d) ?? matches.find(x => x.animal === animal) ?? matches[0]!
      button('studies', '0' + (n + 1) + '　' + names[0], k === study, () => show(initial, k === 'leader' ? 5 : 0))
    }
    for (const [n, kind] of [...new Set(group.map(row => row.animal))].entries()) {
      const options = group.filter(x => x.animal === kind && x.d === d)
      button('species', blind ? 'Animal ' + (n + 1) : labels(kind), kind === animal,
        () => show(options.find(row => row.action === action) ?? options[0]!))
    }
    for (const [n, act] of [...new Set(species.map(row => row.action))].entries()) {
      button('actions', blind && study !== 'pair' ? 'Set ' + (n + 1) : labels(act), act === action,
        () => show(species.find(row => row.action === act && row.d === d)!))
    }
    for (const row of rows) {
      button('distances', row.d + ' m', row === view, () => show(row))
      const line = document.createElement('div')
      line.className = 'line'
      const title = document.createElement('b')
      title.textContent = row.d + ' m' + (blind ? '' : '  /  ' + row.animal + '  /  ' + row.action)
      const link = document.createElement('a')
      link.href = path(row)
      link.target = '_blank'
      link.textContent = 'Full strip ↗'
      line.append(title, link)
      const strip = document.createElement('div')
      strip.className = 'strip'
      for (let j = 0; j < 8; j++) {
        const b = document.createElement('button')
        if (study === 'leader') b.className = 'pair'
        b.dataset.key = filename(row) + '/' + j
        b.onclick = () => row === view ? step(j - index) : show(row, j)
        const sample = document.createElement('span')
        sample.className = 'sample'
        print(sample, row, j, sampleWidth(row))
        const label = document.createElement('span')
        label.textContent = stamp(j)
        b.append(sample, label)
        strip.append(b)
      }
      el('strips').append(line, strip)
    }
    draw(i)
  }
  function roll() {
    if (index === 7) return stop()
    // The door uses elapsed frames. Pair strips compare fractions of
    // different strides and step together at a fixed reading speed.
    const times = view.study === 'leave' ? frames[view.action] : null
    const seconds = times ? (times[index + 1]! - times[index]!) / 30 : .18
    timer = window.setTimeout(() => { draw(index + 1); roll() }, seconds * (slow ? 4000 : 1000))
  }
  play.onclick = () => {
    if (timer !== undefined) return stop()
    if (index === 7) draw(0)
    play.textContent = 'Pause'
    roll()
  }
  el('prev').onclick = () => step(-1)
  el('next').onclick = () => step(1)
  el('slow').onclick = () => { slow = !slow; show() }
  el('first').onclick = () => { first = true; show() }
  el('final').onclick = () => { first = false; show() }
  el('blind').onclick = () => { blind = !blind; show() }
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') step(-1)
    if (e.key === 'ArrowRight') step(1)
  })
  show()
}
