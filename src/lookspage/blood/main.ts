import { plates, printPage, filters, held, type Pose } from './prints.ts'
import { measure } from './cost.ts'
import { labels, views, type View } from './views.ts'

declare global {
  interface Window { bloodPrint: typeof printPage; bloodCost: typeof measure }
}

const sheets = import.meta.glob<string>('../../../docs/art/looks/brochure/blood/{first,final}/*.png', {
  eager: true, query: '?url', import: 'default',
})
const q = <E extends HTMLElement>(selector: string) => document.querySelector<E>(selector)!

async function proof() {
  const draw = await plates()
  q<HTMLAnchorElement>('#review').href = new URL('../../../docs/art/looks/brochure/blood/review.md', import.meta.url).href
  const live = q<HTMLCanvasElement>('#live').getContext('2d')!
  const select = q<HTMLSelectElement>('#scene')
  const still = q<HTMLInputElement>('#still')
  const first = q<HTMLInputElement>('#first')
  const play = q<HTMLButtonElement>('#play')
  const seek = q<HTMLInputElement>('#seek')
  const poses = Array.from(document.querySelectorAll('#poses button'))
  const pictures = q('#pictures')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const params = new URLSearchParams(location.search)
  const recovery = 2.6
  let view = views.find(id => id === params.get('view')) ?? 'raptor'
  let filter = filters.find(f => f.toLowerCase() === params.get('vision')) ?? filters[0]
  let pose: Pose = held
  let playing = false
  let paused = false
  let request = 0

  function stop() {
    playing = paused = false
    cancelAnimationFrame(request)
    play.textContent = 'Play hit'
  }

  function drawLive() {
    const frame = typeof pose === 'string' ? pose : { ...pose, reducedMotion: still.checked }
    live.drawImage(draw(view, frame, filter), 0, 0)
    const state = pose === 'clear' ? 0 : pose === 'old' ? 1 : pose.fatal ? 3 : 2
    poses.forEach((button, i) => button.setAttribute('aria-pressed', String(state === i)))
    select.value = view
    const label = typeof pose === 'string' ? (pose === 'clear' ? 'Unhurt' : 'Old rim')
      : pose.fatal ? 'Last hit' : pose.mend !== undefined ? 'Mend ' + pose.mend.toFixed(2) + ' s'
      : 'Hurt ' + pose.seconds.toFixed(2) + ' s'
    q('output').textContent = label
    live.canvas.setAttribute('aria-label', [labels[view], filter, label].join(' · '))
  }

  function choose(id: View, value: Pose) {
    stop()
    view = id
    pose = value
    seek.value = String(typeof value === 'string' ? -.3 : value.seconds)
    drawLive()
  }

  function at(seconds: number) {
    seek.value = String(seconds)
    pose = seconds < 0 || seconds >= recovery + 1 ? 'clear' : seconds >= recovery ? { seconds, mend: seconds - recovery } : { seconds }
    drawLive()
  }

  function toggle() {
    if (playing) {
      stop()
      paused = true
      play.textContent = 'Resume'
      return
    }
    const start = performance.now()
    const from = paused ? seek.valueAsNumber : -.3
    playing = true
    play.textContent = 'Pause'
    function tick(now: number) {
      const elapsed = (now - start) / 1000 + from
      at(Math.min(recovery + 1, elapsed))
      if (elapsed < recovery + 1) request = requestAnimationFrame(tick)
      else stop()
    }
    tick(start)
  }

  const file = (name: string) => sheets['../../../docs/art/looks/brochure/blood/' + (first.checked ? 'first/' : 'final/') + name + '.png']!
  function gallery() {
    q('#version').textContent = first.checked ? 'First pass' : 'Bloodshot'
    pictures.replaceChildren()
    for (const id of views) {
      const link = document.createElement('a')
      link.textContent = labels[id] + ' ↗'
      link.href = file(id)
      pictures.append(link)
      for (const [col, value] of (['clear', 'old', held] as const).entries()) {
        const button = document.createElement('button')
        button.className = 'picture'
        button.style.backgroundImage = 'url(' + link.href + ')'
        button.style.backgroundPosition = (col * 50) + '% ' + (filters.indexOf(filter) * 100 / 3) + '%'
        const old = first.checked && col === 2
        button.setAttribute('aria-label', labels[id] + ' · ' + (old ? 'Open first pass' : poses[col]!.textContent))
        button.onclick = () => {
          if (old) return link.click()
          choose(id, value)
          live.canvas.scrollIntoView({ block: 'center' })
        }
        pictures.append(button)
      }
    }
    for (const key of ['arrival','leaving']) {
      const strip = q('#' + key)
      strip.replaceChildren()
      for (let i = 0; i < 8; i++) {
        const button = document.createElement('button')
        button.className = 'picture'
        button.setAttribute('aria-label', key + ' · ' + (i + 1))
        button.style.backgroundImage = 'url(' + file(key) + ')'
        button.style.backgroundPosition = (i * 100 / 7) + '% 0'
        button.onclick = () => {
          if (first.checked) return location.assign(file(key))
          stop()
          view = 'raptor'
          at(key === 'arrival' ? (i - 1) / 30 : recovery + i / 7)
          live.canvas.scrollIntoView({ block: 'center' })
        }
        strip.append(button)
      }
    }
    q<HTMLImageElement>('#last').src = file('last')
  }

  const vision = filters.map(f => {
    const button = document.createElement('button')
    button.textContent = f
    button.setAttribute('aria-pressed', String(f === filter))
    button.onclick = () => {
      filter = f
      vision.forEach(b => b.setAttribute('aria-pressed', String(b === button)))
      gallery()
      drawLive()
    }
    q('#filters').append(button)
    return button
  })
  for (const id of views) select.add(new Option(labels[id], id))
  select.onchange = () => choose(select.value as View, pose)
  poses.forEach((b, i) => b.addEventListener('click', () => choose(view, (['clear', 'old', held, { seconds: 0, fatal: true }] as const)[i]!)))
  seek.oninput = () => { stop(); at(seek.valueAsNumber) }
  play.onclick = toggle
  first.onchange = gallery
  still.checked = reduced.matches
  still.onchange = drawLive
  reduced.onchange = () => { still.checked = reduced.matches; drawLive() }
  gallery()
  choose(view, held)

  // ?glance opens directly into the unlabelled exposure, before the
  // comparison page. No answer is collected or sent anywhere.
  const dialog = q<HTMLDialogElement>('dialog')
  const sample = q<HTMLCanvasElement>('#sample canvas')
  const show = q<HTMLButtonElement>('#show')
  let exposure: Animation | undefined
  function preview() {
    stop()
    sample.getContext('2d')!.drawImage(live.canvas, 0, 0)
    q('#prompt').textContent = 'Watch the frame for a quarter of a second.'
    dialog.showModal()
  }
  q('#glance').onclick = preview
  q('#close').onclick = () => dialog.close()
  function reset() {
    exposure?.cancel()
    exposure = undefined
    show.disabled = false
  }
  dialog.onclose = () => { reset(); q('main').hidden = false }
  show.onclick = () => {
    show.disabled = true
    exposure = sample.animate([{ visibility: 'visible' }, { visibility: 'visible' }], 250)
    exposure.onfinish = () => {
      reset()
      q('#prompt').textContent = 'What happened to you? Is it still happening? What was ahead?'
      show.focus()
    }
  }
  if (params.has('glance')) preview()
  else q('main').hidden = false
  window.onkeydown = event => {
    if (dialog.open || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const index = views.indexOf(view) + (event.key === 'ArrowLeft' ? -1 : 1)
      choose(views[(index + views.length) % views.length]!, pose)
    } else if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      toggle()
    }
  }
}

if (location.search === '?shoot') void import('./photo.ts')
else if (location.search === '?print') {
  window.bloodPrint = printPage
  window.bloodCost = measure
}
else void proof()
