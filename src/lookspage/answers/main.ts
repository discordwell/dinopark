import { coatInk } from '../../assets/looks/brochure/coats.ts'
import { canvas, stage } from './photo.ts'
import { filename, fractions, models, studies } from './views.ts'

const prints = import.meta.glob<string>('../../../docs/art/looks/brochure/answers/*/*.png',
  { eager: true, query: '?url', import: 'default' })
const el = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const pressed = (selector: string, state: boolean) => el(selector).setAttribute('aria-pressed', String(state))
const title = (name: string) => name[0]!.toUpperCase() + name.slice(1)
function start() {
  const study = el<HTMLSelectElement>('#study'), model = el<HTMLSelectElement>('#model')
  const slider = el<HTMLInputElement>('input')
  for (const { beast, rear, clip } of studies) study.add(new Option(`${title(beast)} · ${clip}${rear ? ' · rear' : ''}`))
  for (const beast of models) model.add(new Option(title(beast), beast))
  for (const [name, color] of Object.entries(coatInk)) {
    const ink = document.createElement('span')
    ink.style.color = color
    ink.textContent = title(name)
    el('#key').append(ink)
  }
  el('#live').append(canvas)
  let first = false, slow = false, repeat = false, playing = false
  let tab = 'motion', distance = 10, t = .08, last = 0
  let rig: ReturnType<typeof stage>
  let handle = 0
  const url = (name: string) =>
    prints[`../../../docs/art/looks/brochure/answers/${first ? 'first' : 'final'}/${name}.png`]!
  const play = (on: boolean) => {
    cancelAnimationFrame(handle)
    playing = on
    el('#play').textContent = on ? 'Pause' : 'Play'
    if (on) {
      if (t >= rig.duration) t = 0
      last = performance.now()
      handle = requestAnimationFrame(tick)
    }
  }
  function draw() {
    rig.draw(t)
    slider.value = String(t)
    el('output').textContent = `${t.toFixed(3)} / ${rig.duration.toFixed(3)} s`
    for (const frame of document.querySelectorAll<HTMLButtonElement>('.frame'))
      frame.setAttribute('aria-current', String(+frame.dataset.distance! === distance && Math.abs(+frame.value - t) < .001))
  }
  function tick(now: number) {
    if (!playing) return
    t += (now - last) / (slow ? 4000 : 1000)
    last = now
    if (t >= rig.duration) {
      if (repeat) t %= rig.duration
      else { t = rig.duration; play(false) }
    }
    draw()
    if (playing) handle = requestAnimationFrame(tick)
  }
  function seek(d: number, seconds: number) {
    play(false)
    distance = d
    t = seconds
    pressed('#near', d === 10)
    pressed('#far', d === 30)
    rig = stage(study.selectedIndex, d)
    slider.max = String(rig.duration)
    draw()
  }
  function strips() {
    const selected = studies[study.selectedIndex]!
    const { beast, clip, rear } = selected
    el('#cue').textContent = {
      flinch: 'One hit at zero. The shoulder pulls back and the head lifts. The feet hold.',
      watch: 'One false start per circuit. The leading foot returns to the same spot.',
      limp: 'Walk in place. In the park, carry the hips forward at 1.5 m/s.',
      limpRun: `Run in place. In the park, carry the hips forward at ${beast === 'velociraptor' ? 5.25 : 4.5} m/s.`,
    }[clip]
    const holder = el('#strips')
    holder.replaceChildren()
    for (const d of [10, 30]) {
      const file = url(filename(selected, d))
      const line = document.createElement('div')
      line.className = 'rail'
      line.innerHTML = `<b>${d} m</b> <small>${first ? 'First pass' : 'Revised'} · ${rear ? 'Rear' : clip === 'watch' ? 'Three-quarter' : 'Profile'}</small><a href="${file}">Full print</a>`
      if (beast === 'diplodocus' && d === 10 && !rear) {
        const wide = document.createElement('a')
        wide.href = url(filename(selected, d) + '-wide')
        wide.textContent = 'Full tail'
        line.append(wide)
      }
      const row = document.createElement('div')
      row.className = 'row'
      const cell = 320
      const span = beast === 'diplodocus' ? 185 : beast === 'apex' ? 114 : beast === 'velociraptor' ? 40 : 82
      const crop = Math.min(cell, span * 30 / d)
      fractions[clip].forEach((fraction, i) => {
        const seconds = fraction * rig.duration
        const frame = document.createElement('button')
        frame.className = 'frame'
        frame.value = String(seconds)
        frame.dataset.distance = String(d)
        frame.setAttribute('aria-label', `${d} m, frame ${i + 1} at ${seconds.toFixed(3)} s`)
        const shot = document.createElement('span')
        shot.style.backgroundImage = `url("${file}")`
        shot.style.backgroundSize = `${800 * cell / crop}% auto`
        shot.style.backgroundPositionX = `${100 * ((i + .5) * cell - crop / 2) / (8 * cell - crop)}%`
        const label = document.createElement('span')
        label.className = 'time'
        label.textContent = seconds.toFixed(3)
        frame.append(shot, label)
        frame.onclick = () => seek(d, seconds)
        row.append(frame)
      })
      holder.append(line, row)
    }
    draw()
  }
  function show(next: string) {
    tab = next
    play(false)
    const motion = tab === 'motion', coats = tab === 'paint'
    for (const id of ['motion', 'paint', 'paper']) pressed('#' + id, tab === id)
    el('#movement').hidden = !motion
    el('#stills').hidden = motion
    if (motion) return strips()
    model.hidden = el('#inks').hidden = !coats
    el('#letters').hidden = coats
    const file = url(coats ? 'coats-' + model.value : 'letters')
    el<HTMLAnchorElement>('#original').href = file
    el<HTMLImageElement>(coats ? '#coats' : '#letters').src = file
    el('#heading').textContent = (coats ? 'Hide paint' : 'Short and tall') + (first ? ' · First pass' : ' · Revised')
    el('#legend').textContent = coats ? 'Paint on the right in each pair and in the middle of each herd. Day plan at 273 m half-height in the middle column.' :
      '352 × 174 and 352 × 232. All type, numbers, dates and seals are sample overlays.'
  }
  for (const id of ['motion', 'paint', 'paper']) el('#' + id).onclick = () => show(id)
  el('#pass').onclick = () => { first = !first; pressed('#pass', first); show(tab) }
  model.onchange = () => show(tab)
  el('#near').onclick = () => seek(10, t)
  el('#far').onclick = () => seek(30, t)
  el('#play').onclick = () => {
    if (!playing && !repeat && t === .08) t = 0
    play(!playing)
  }
  el('#slow').onclick = () => { slow = !slow; pressed('#slow', slow) }
  el('#repeat').onclick = () => { repeat = !repeat; pressed('#repeat', repeat) }
  slider.oninput = () => { play(false); t = slider.valueAsNumber; draw() }
  function selectStudy() {
    repeat = studies[study.selectedIndex]!.clip !== 'flinch'
    pressed('#repeat', repeat)
    seek(distance, repeat ? 0 : .08)
    strips()
  }
  study.onchange = selectStudy
  selectStudy()
}
if (!location.search.includes('shoot')) start()
