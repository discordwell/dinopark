import { GUARD_SCENE } from '../../core/data/look.ts'
import { views, route } from './views.ts'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const view = get<HTMLSelectElement>('view'), rows = get<HTMLSelectElement>('rows')
const seek = get<HTMLInputElement>('seek'), sheet = get<HTMLImageElement>('sheet')
const ctx = get<HTMLCanvasElement>('frame').getContext('2d')!
const notes: Record<string, string> = {
  post: 'One eye through the walk, turn, crouch and both grips. The pistol lowers while the other hand takes the fold.',
  shelter: 'Distances from the front wall. The last view uses the distant facade.',
  paper: 'Three stages on five ground colours. Follow the outer arc as the hand steadies.',
  park: 'The same pressure on the park itself. The airstrip ring crosses the fan on the east side.',
  margin: 'Two wordless drawings on the upper edge of the held sheet.',
  ring: 'The airstrip ring goes on in six samples. The town is already marked.',
  gates: 'The front, the latch, then the clear passage. The last gate sits in the rightmost bay.',
}
for (const [key, v] of Object.entries(views)) view.add(new Option(v.name, key))
const params = new URLSearchParams(location.search)
if (Object.hasOwn(views, params.get('view') ?? '')) view.value = params.get('view')!
let first = params.has('first')
let row = 0, col = 0, timer: number | undefined
const study = () => views[view.value]!
const flat = () => view.value === 'post' || view.value === 'ring'
const index = () => flat() ? row * study().columns + col : col

function display() {
  const v = study()
  rows.selectedIndex = row
  seek.valueAsNumber = index()
  get('subject').textContent = v.rows[row]!
  get('time').textContent = (index() + 1) + ' / ' + v.frames.length + '   ·   ' + v.frames[index()]
  if (sheet.naturalWidth && sheet.complete) ctx.drawImage(sheet, col * 320, row * 180, 320, 180, 0, 0, 320, 180)
}
function stop() {
  clearTimeout(timer)
  timer = undefined
  get('play').textContent = 'Play'
  get('loop').setAttribute('aria-pressed', 'false')
}
function load() {
  stop()
  const pass = first ? 'first' : 'final'
  const base = './docs/art/looks/brochure/post-scene/' + pass + '/' + view.value
  get('pass').textContent = first ? '01 / First pass' : '02 / Second pass'
  for (const id of ['first', 'final']) get(id).setAttribute('aria-pressed', String(id === pass))
  get<HTMLAnchorElement>('print').href = base + '.png'
  get<HTMLAnchorElement>('cost').href = base + '.csv'
  sheet.src = base + '.png'
  history.replaceState(null, '', '?view=' + view.value + (first ? '&first' : ''))
  display()
}
function select() {
  const v = study()
  row = col = 0
  // Lead with the counter in view. Play always starts on the walk.
  if (view.value === 'post') {
    row = 2
    col = 1
  }
  rows.replaceChildren(...v.rows.map(t => new Option(t)))
  seek.max = String(v.frames.length - 1)
  for (const id of ['play', 'next', 'prev', 'seek']) get(id).hidden = v.frames.length < 2
  get('loop').hidden = !v.pair
  get('note').textContent = notes[view.value] ?? 'Eight samples over 1.2 seconds, then the join and fall. The last three rows look across the scene from the guard’s side.'
  load()
}
function frame(i: number) {
  const { columns, frames } = study()
  i = (i + frames.length) % frames.length
  col = i % columns
  if (flat()) row = Math.floor(i / columns)
  display()
}
function play(loop = false) {
  if (timer !== undefined) return stop()
  const v = study()
  if (v.frames.length === 1) return
  get('play').textContent = 'Pause'
  get('loop').setAttribute('aria-pressed', String(loop))
  const end = loop ? 8 : v.frames.length
  function tick(i: number) {
    frame(i)
    if (!loop && i === end - 1) return stop()
    let ms = 700
    if (view.value === 'post') ms = 1000 * (route[i + 1]! - route[i]!)
    if (v.pair) {
      const { down, meet } = GUARD_SCENE.beats[v.pair.clip]
      ms = i <= 8 ? 150 : i === 9 ? 430 : 1000 * (down - meet - .58)
    }
    if (view.value === 'ring') ms = 110
    timer = window.setTimeout(() => tick((i + 1) % end), ms)
  }
  tick(0)
}
function step(n: number) { stop(); frame(index() + n) }
function changeRow(n: number) {
  stop()
  row = (n + study().rows.length) % study().rows.length
  display()
}
sheet.onload = display
view.onchange = select
rows.onchange = () => changeRow(rows.selectedIndex)
get('first').onclick = () => { first = true; load() }
get('final').onclick = () => { first = false; load() }
get('prev').onclick = () => step(-1)
get('next').onclick = () => step(1)
get('play').onclick = () => play()
get('loop').onclick = () => play(true)
get('scale').onclick = () => get('scale').setAttribute('aria-pressed', String(get('strip').classList.toggle('native')))
seek.oninput = () => { stop(); frame(seek.valueAsNumber) }
sheet.onclick = e => {
  stop()
  const v = study()
  col = Math.min(v.columns - 1, Math.floor(e.offsetX / sheet.width * v.columns))
  row = Math.min(v.rows.length - 1, Math.floor(e.offsetY / sheet.height * v.rows.length))
  display()
}
window.onkeydown = e => {
  if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
  if (e.key === 'ArrowRight') step(1)
  else if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowDown') changeRow(row + 1)
  else if (e.key === 'ArrowUp') changeRow(row - 1)
  else if (e.key.toLowerCase() === 'b') { first = !first; load() }
  else if (e.key === ' ') play()
  else return
  e.preventDefault()
}
select()
