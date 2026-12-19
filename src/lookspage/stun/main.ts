import { down, handFrames, stand, hold } from "./views.ts"
import { canvas, draw } from './photo.ts'
import { frames, views } from './views.ts'

const originals = import.meta.glob<string>('../../../docs/art/looks/brochure/stun/*/*.png', { eager: true, import: 'default', query: '?url' })

if (!location.search.includes('shoot')) review()

function review() {
  const el = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
  const choose = el<HTMLSelectElement>('#case')
  const slider = el<HTMLInputElement>('input')
  const strip = el<HTMLImageElement>('#strip'), rest = el<HTMLImageElement>('#rest')
  const labels = ["Triceratops", "Stegosaurus", "Diplodocus", "Tyrannosaurus", "Hands and rifle"]
  for (const [i, key] of Object.keys(views).entries()) choose.add(new Option(labels[i], key))
  el('main').append(canvas)
  const view = () => views[choose.value as keyof typeof views]
  const hands = () => view() === "hands"
  const start = () => hands() ? 0 : -0.5
  const last = () => hands() ? 8.38 : stand + 2.5
  let first = false, slow = false, playing = false, time = 0, then = 0
  function show(t: number, d = 0, previous?: number) {
    time = Math.max(start(), Math.min(last(), t))
    draw(view(), time, d, previous)
    slider.valueAsNumber = time
    el('output').textContent = time.toFixed(3) + ' s'
    for (const [id, distance] of [['#near', 3], ['#far', 20]] as const)
      el(id).setAttribute('aria-pressed', String(d === distance))
  }
  function sheets() {
    const dir = first ? 'first' : 'final'
    const path = '../../../docs/art/looks/brochure/stun/' + dir + '/' + choose.value
    strip.src = originals[path + '.png']!
    rest.hidden = hands()
    el("#near").hidden = el("#far").hidden = hands()
    if (!hands()) rest.src = originals[path + '-rest.png']!
    el<HTMLAnchorElement>('#full').href = strip.src
    el('#pass').setAttribute('aria-pressed', String(first))
  }
  function stop() {
    playing = false
    el('#play').textContent = time >= last() ? 'Replay' : 'Play'
  }
  function tick(now: number) {
    if (!playing) return
    show(time + (now - then) / (slow ? 4000 : 1000), 0, time)
    then = now
    if (time >= last()) stop()
    else requestAnimationFrame(tick)
  }
  function play() {
    if (playing) return stop()
    if (time >= last()) show(start())
    then = performance.now()
    playing = true
    el('#play').textContent = 'Pause'
    requestAnimationFrame(tick)
  }
  function seek(t: number, d = 0) { show(t, d); stop() }
  function select() {
    slider.min = String(start())
    slider.max = String(last())
    sheets()
    seek(start())
  }
  choose.onchange = select
  el('#play').onclick = play
  el('#slow').onclick = () => el('#slow').setAttribute('aria-pressed', String(slow = !slow))
  el('#pass').onclick = () => { first = !first; sheets() }
  el('#near').onclick = () => seek(hold, 3)
  el('#far').onclick = () => seek(hold, 20)
  slider.oninput = () => seek(slider.valueAsNumber)
  strip.onclick = e => {
    const i = Math.floor(e.offsetX * 4 / strip.width) + 4 * Math.floor(e.offsetY * 3 / strip.height)
    seek((hands() ? handFrames : frames)[i]!, !hands() && i === 11 ? 20 : 0)
  }
  rest.onclick = e => seek(hold, e.offsetX < rest.width / 2 ? 3 : -1)
  window.onkeydown = e => {
    if (e.target === choose) return
    if (e.code === 'Space') play()
    else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') seek(time + (e.code === 'ArrowRight' ? 1 : -1) / 30)
    else return
    e.preventDefault()
  }
  select()
}
