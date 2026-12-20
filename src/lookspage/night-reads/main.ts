import { backFrames, filename, gestures, hitTimes, shotTimes, turnFrames, views, type View } from './views.ts'

const studies = {
  herd: ['Before the shot', 'Which animal hunts you?', 'Four standing samples over 0.93 s, then four phases of a walking stride on the same marks.'],
  hit: ['After the shot', 'Which one took the round?', 'Seconds from impact. Both animals follow arcs at the selected range.'],
  gesture: ['The encounter', 'Which is about to come at you? Which will stay back?', 'Compare the same sample across six actions. The turn holds through frame 60. Other actions show eighths of their own clocks.'],
  backAway: ['At the door', 'Is it coming around or heading home?', 'Frames from the first backward step. The camera stays on the original mark.'],
  saveSide: ['The rescue', 'Does the animal hit you or the guard?', 'Seconds from the first shot. The distance under each print runs from the eye to the nearest point on any animal triangle, including the instanced feet.'],
} as const
const species = (name: string) => name === 'apex' ? 'Tyrannosaurus' : name[0]!.toUpperCase() + name.slice(1)
const describe = (v: View) => v.study === 'herd' ? species(v.grazer) + ' × ' + species(v.animal) : species(v.animal)
const count = (v: View) => v.study === 'saveSide' ? shotTimes.length : v.study === 'backAway' ? backFrames.length : 8

// Reading the saved strips needs no active game, GPU or lamp rig.
if (location.search === '?shoot') import('./photo.ts')
else book()

function book() {
  const photos = import.meta.glob<string>('../../../docs/art/looks/brochure/night-reads/*/*.png',
    { eager: true, query: '?url', import: 'default' })
  const distances = import.meta.glob<number[]>('../../../docs/art/looks/brochure/night-reads/*/*.json',
    { eager: true, import: 'default' })
  const el = (id: string) => document.getElementById(id)!
  const choose = el('case') as HTMLSelectElement
  const pressed = (node: HTMLElement, value: boolean) => node.setAttribute('aria-pressed', String(value))
  let study: View['study'] = 'herd', pass = 'final', d = 24, example = 0, index = 0, reveal = false
  let timer: number | undefined
  let exposure = 0
  const path = (v: View) => '../../../docs/art/looks/brochure/night-reads/' + pass + '/' + filename(v)
  const sheet = () => views.filter(v => v.study === study && (v.study !== 'gesture' || v.action === 'turnCall'))
  const cases = () => sheet().filter(v => v.d === d)
  const current = () => cases()[example]!

  function caption(v: View, i: number) {
    if (v.study === 'gesture' && !reveal) return 'Sample ' + (i + 1)
    if (v.study === 'herd') return i < 4 ? 'Stand · ' + (.17 + .31 * i).toFixed(2) + ' s' : 'Walk · ' + (6 + (i - 4) * 25) + '%'
    if (v.study === 'hit' || v.study === 'saveSide')
      return (v.study === 'hit' ? hitTimes : shotTimes)[i]!.toFixed(3).replace(/0$/, '') + ' s'
    if (v.study === 'backAway') return 'Frame ' + backFrames[i]
    if (v.study === 'gesture' && v.action === 'turnCall') return 'Frame ' + turnFrames[i]
    return 'Phase ' + i + '/8'
  }
  function print(v: View, i: number, label = '') {
    const figure = document.createElement('figure')
    const photo = document.createElement('div')
    photo.className = 'photo'
    const n = count(v)
    photo.style.backgroundImage = 'url("' + photos[path(v)] + '")'
    photo.style.backgroundSize = (100 * n) + '% auto'
    photo.style.backgroundPosition = (100 * i / (n - 1)) + '% center'
    const cap = document.createElement('figcaption')
    cap.textContent = label || caption(v, i)
    if (v.study === 'saveSide') {
      const gap = document.createElement('strong')
      gap.textContent = distances[path(v).replace('.png', '.json')]![i]!.toFixed(3) + ' m'
      cap.append(gap)
    }
    figure.append(photo, cap)
    return figure
  }

  function group() {
    const v = current()
    if (v.study !== 'gesture') return [v]
    // Only the raptor feints. The tyrannosaur has no pack watch.
    const find = (action: string, name: string) => views.find(w =>
      w.study === 'gesture' && w.d === d && w.action === action && w.animal === name)
    return gestures.map(action => find(action, v.animal) ?? find(action, 'velociraptor')!)
  }
  function label(v: View, i: number) {
    const letter = String.fromCharCode(65 + i)
    return reveal && v.study === 'gesture' ? letter + ' · ' + species(v.animal) + ' / ' + v.action : letter
  }
  function show(i: number) {
    const n = count(current())
    index = (i + n) % n
    el('number').textContent = (index + 1) + ' / ' + n
    el('focus').replaceChildren(...group().map((v, j) =>
      print(v, index, v.study === 'gesture' ? label(v, j) + ' · ' + caption(v, index) : '')))
    el('contact').querySelectorAll('.photo').forEach((p, j) => p.classList.toggle('active', j % n === index))
  }
  function stop() {
    exposure++
    el('focus').style.visibility = ''
    el('contact').style.visibility = ''
    window.clearInterval(timer)
    timer = undefined
    el('play').textContent = 'Play samples'
  }
  function move(i: number) {
    stop()
    show(i)
  }
  function button(title: string, selected: boolean, click: () => void) {
    const b = document.createElement('button')
    b.textContent = title
    pressed(b, selected)
    b.onclick = click
    return b
  }
  function page(frame = 0) {
    stop()
    const v = current()
    const [, question, note] = studies[study]
    el('prompt').textContent = question
    el('glimpse').hidden = study !== 'herd'
    el('note').textContent = note + ' Select a print to bring up that sample. Playback steps at equal intervals.'
    el('studies').replaceChildren(...(Object.keys(studies) as View['study'][]).map((s, i) =>
      button('0' + (i + 1) + '   ' + studies[s][0], study === s, () => {
        study = s
        d = sheet()[0]!.d
        example = 0
        page()
      })))
    el('ranges').replaceChildren(...[...new Set(sheet().map(w => w.d))].filter(Boolean).map(range =>
      button(range + ' m', range === d, () => { d = range; page(index) })))
    choose.replaceChildren(...cases().map((w, i) =>
      new Option(reveal ? describe(w) : 'Case ' + (i + 1) + ' of ' + cases().length, String(i))))
    choose.selectedIndex = example
    pressed(el('first'), pass === 'first')
    pressed(el('final'), pass === 'final')
    el('key').textContent = reveal ? 'Hide answers' : 'Show answers'
    const side = v.left ? 'Left' : 'Right'
    el('answer').textContent = !reveal ? 'Answers covered. Use the arrow keys to step through the prints.'
      : v.study === 'herd' ? side + ' hunts · ' + species(v.animal) + ' beside a browsing ' + species(v.grazer)
      : v.study === 'hit' ? side + ' wounded · ' + species(v.animal)
      : v.study === 'backAway' ? species(v.animal) + ' · Backing off, then walking straight away'
      : v.study === 'saveSide' ? species(v.animal) + ' · The guard takes the leap at 1.06 s'
      : 'A calls before pursuit. B waits. C calls inward on the circle. D walks, E watches and F feints.'
    el('contact').replaceChildren()
    group().forEach((w, j) => {
      if (w.study === 'gesture') {
        const title = document.createElement('h3')
        title.textContent = label(w, j)
        el('contact').append(title)
      }
      const row = document.createElement('div')
      row.className = 'grid'
      for (let i = 0; i < count(w); i++) {
        const fig = print(w, i)
        fig.onclick = () => move(i)
        row.append(fig)
      }
      el('contact').append(row)
    })
    show(frame)
  }
  el('key').onclick = () => { reveal = !reveal; page(index) }
  for (const p of ['first', 'final']) el(p).onclick = () => { pass = p; page(index) }
  choose.onchange = () => { example = choose.selectedIndex; page() }
  el('next').onclick = () => { example = (example + 1) % cases().length; page() }
  el('prev').onclick = () => move(index - 1)
  el('advance').onclick = () => move(index + 1)
  document.onkeydown = e => {
    if (e.target === choose || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') move(index + (e.key === 'ArrowRight' ? 1 : -1))
  }
  el('play').onclick = () => {
    if (timer !== undefined) return stop()
    stop()
    el('play').textContent = 'Pause'
    timer = window.setInterval(() => show(index + 1), 450)
  }
  // Pick an unseen neighbour at this distance. Start the second only
  // once the original sheet is decoded. Navigation cancels the exposure.
  el('glimpse').onclick = async () => {
    reveal = false
    const n = cases().length
    example = (example + 1 + Math.floor(Math.random() * (n - 1))) % n
    page(Math.floor(Math.random() * count(current())))
    const token = exposure
    el('focus').style.visibility = el('contact').style.visibility = 'hidden'
    const image = new Image()
    image.src = photos[path(current())]!
    await image.decode()
    if (token !== exposure) return
    el('focus').style.visibility = ''
    window.setTimeout(() => {
      if (token === exposure) el('focus').style.visibility = 'hidden'
    }, 1000)
  }
  page()
}
