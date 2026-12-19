import { canvas, draw } from './photo.ts'
import { frames, views } from './views.ts'

if (!location.search.includes('shoot')) review()

function review() {
  const el = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
  const choose = el<HTMLSelectElement>('#case')
  const slider = el<HTMLInputElement>('input')
  const strip = el<HTMLImageElement>('#strip'), rest = el<HTMLImageElement>('#rest')
  const labels = ['Side', 'Shoulder', 'Ahead', 'Side · right', 'Sails · side', 'Sails · shoulder', 'Sails · ahead']
  for (const [i, key] of Object.keys(views).entries()) choose.add(new Option(labels[i], key))
  el('main').append(canvas)
  const view = () => views[choose.value as keyof typeof views]
  const last = () => frames(view()).at(-1)!
  let first = false, slow = false, playing = false, time = 0, then = 0
  function show(t: number, d = 0, previous?: number) {
    time = Math.max(-0.5, Math.min(last(), t))
    draw(view(), time, d, previous)
    slider.valueAsNumber = time
    el('output').textContent = time.toFixed(3) + ' s'
    for (const [id, distance] of [['#near', 3], ['#far', 20]] as const)
      el(id).setAttribute('aria-pressed', String(d === distance))
  }
  function sheets() {
    const src = './docs/art/looks/brochure/guard/' + (first ? 'first' : 'final') + '/' + choose.value
    strip.src = src + '.png'
    rest.src = src + '-rest.png'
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
    if (time >= last()) show(-0.5)
    then = performance.now()
    playing = true
    el('#play').textContent = 'Pause'
    requestAnimationFrame(tick)
  }
  function seek(t: number, d = 0) { show(t, d); stop() }
  function select() {
    slider.max = String(last())
    sheets()
    seek(-0.5)
  }
  choose.onchange = select
  el('#play').onclick = play
  el('#slow').onclick = () => el('#slow').setAttribute('aria-pressed', String(slow = !slow))
  el('#pass').onclick = () => { first = !first; sheets() }
  el('#near').onclick = () => seek(last(), 3)
  el('#far').onclick = () => seek(last(), 20)
  slider.oninput = () => seek(slider.valueAsNumber)
  strip.onclick = e => seek(frames(view())[Math.floor(e.offsetX * 4 / strip.width) + 4 * Math.floor(e.offsetY * 2 / strip.height)]!)
  rest.onclick = e => seek(last(), e.offsetX < rest.width / 2 ? 3 : 20)
  window.onkeydown = e => {
    if (e.target === choose) return
    if (e.code === 'Space') play()
    else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') seek(time + (e.code === 'ArrowRight' ? 1 : -1) / 30)
    else return
    e.preventDefault()
  }
  select()
}
