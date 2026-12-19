import { filename, frames, views, type Study, type View } from './views.ts'

// The desk uses the saved prints, including in playback. Only the photographer opens WebGL.
if (location.search.includes('shoot')) import('./photo.ts')
else proof()

function proof() {
  const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/night-bodies/*/*.png',
    { eager: true, query: '?url', import: 'default' })
  const studies: Record<Study, string> = {
    bank: 'Water’s edge', knockdown: 'Knockdown', feint: 'Feint', watch: 'Over the shoulder',
  }
  const cues = {
    bank: ['The top plank disappears into the mist. Look for the two posts at the crossing.',
      'The pale top catches the carried light. At the crossing both planks stop at the square caps.'],
    knockdown: ['The knee folds under the body. The dark flank merges with the path.',
      'The shoulder hits at frame 3. The foot kicks at 5. The jaws come up before the first limping step at 14.'],
    feint: ['The open mouth comes straight forward. The quills reach the top of the frame.',
      'Watch the lower jaw. It snaps shut at frame 7 and opens again as the animal rocks back.'],
    watch: ['The tail sweeps out opposite the head. The whole animal seems to turn.',
      'The feet stay facing you. The eyes disappear as the snout turns toward the second hunter, behind and to the right.'],
  }
  const el = (id: string) => document.getElementById(id)!
  const play = el('play')
  let view = views.find(v => v.study === 'bank' && v.d === 8)!
  let index = 3, first = false, blind = false, slow = false
  let timer: number | undefined
  const path = (v: View) => photos['../../../docs/art/looks/brochure/night-bodies/' +
    (first ? 'first/' : 'final/') + filename(v)]!
  const range = (v: View) => v.d + (v.unlit ? ' m · dark' : ' m')
  const choices = () => views.filter(v => v.study === view.study && v.animal === view.animal)
  function stamp(i: number) {
    if (view.study !== 'bank') return 'f ' + frames[view.study][i]
    if (blind) return String(i + 1)
    return ['Across', 'Along', 'Corner', 'Gap'][i >> 1] + ' · ' + (i % 2 ? 'rail' : 'cap')
  }
  function print(node: HTMLElement, v: View, i: number, width = 320) {
    const start = i * 320 + (320 - width) / 2
    node.style.backgroundImage = 'url("' + path(v) + '")'
    node.style.backgroundSize = 256000 / width + '% auto'
    node.style.backgroundPosition = (100 * start / (2560 - width)) + '% center'
  }
  function draw(i: number) {
    index = (i + 8) % 8
    const bank = view.study === 'bank'
    print(el('picture'), view, index)
    print(el('detail'), view, bank ? index ^ 1 : index, view.study === 'feint' ? 176 : bank ? 320 : 96)
    el('detailLabel').textContent = !bank ? 'Centre detail' : blind ? 'Same view' : index % 2 ? 'Existing cap' : 'Timber rail'
    document.querySelector('output')!.textContent = range(view) + '  /  ' + stamp(index)
    for (const b of el('strips').querySelectorAll('button'))
      b.setAttribute('aria-current', String(b.dataset.key === filename(view) + '/' + index))
  }
  function pause() {
    window.clearTimeout(timer)
    timer = undefined
    play.textContent = 'Play'
  }
  function step(delta: number) { pause(); draw(index + delta) }
  function button(id: string, text: string, on: boolean, select: () => void) {
    const b = document.createElement('button')
    b.textContent = text
    b.setAttribute('aria-pressed', String(on))
    b.onclick = select
    el(id).append(b)
  }
  function show(v = view, i = index) {
    pause()
    view = v
    const { study, animal, d } = v
    const bank = study === 'bank'
    for (const id of ['species', 'distances', 'studies', 'strips']) el(id).replaceChildren()
    for (const [key, on] of Object.entries({ first, final: !first, blind, slow }))
      el(key).setAttribute('aria-pressed', String(on))
    el('blind').textContent = blind ? 'Show captions' : 'Hide captions'
    el('caption').textContent = blind ? 'What can you tell from the picture alone?'
      : view.unlit ? 'The walk lamp is out. Watch the tail against the low mist as the body hits the paving.'
      : cues[study][first ? 0 : 1]!
    play.hidden = el('slow').hidden = bank
    el('species').hidden = bank || study === 'feint'
    for (const [n, [k, name]] of Object.entries(studies).entries()) {
      const options = views.filter(o => o.study === k && (!o.animal || k === 'feint' || o.animal === (animal ?? 'velociraptor')))
      const initial = options.find(o => o.d === (k === 'bank' ? 8 : 20)) ?? options[0]!
      button('studies', '0' + (n + 1) + '　' + (blind ? 'Study' : name), k === study,
        () => show(initial, k === 'bank' ? 3 : 0))
    }
    if (!el('species').hidden) for (const a of ['velociraptor', 'dilophosaurus'])
      button('species', a[0]!.toUpperCase() + a.slice(1), animal === a,
        () => show(views.find(o => o.study === study && o.animal === a && o.d === d && o.unlit === view.unlit)!))
    for (const row of choices()) {
      button('distances', range(row), row === view, () => show(row))
      const line = document.createElement('div')
      line.className = 'line'
      const title = document.createElement('b')
      title.textContent = range(row) + (blind ? '' : bank ? '   /   Cap and rail' : '   /   ' + row.animal)
      const link = document.createElement('a')
      link.href = path(row)
      link.target = '_blank'
      link.textContent = 'Full strip ↗'
      line.append(title, link)
      const strip = document.createElement('div')
      strip.className = 'strip'
      for (let j = 0; j < 8; j++) {
        const b = document.createElement('button')
        if (bank) b.className = 'pair'
        b.dataset.key = filename(row) + '/' + j
        b.onclick = () => show(row, j)
        const sample = document.createElement('span')
        sample.className = 'sample'
        print(sample, row, j, bank || study === 'feint' ? 320 : study === 'watch' ? 176 : 100)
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
    if (view.study === 'bank' || index === 7) return pause()
    const times = frames[view.study]
    timer = window.setTimeout(() => { draw(index + 1); roll() },
      (times[index + 1]! - times[index]!) * (slow ? 4000 : 1000) / 30)
  }
  play.onclick = () => {
    if (timer !== undefined) return pause()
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
