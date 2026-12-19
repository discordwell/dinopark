import { prepare, sheet, photograph, canvas } from './photo.ts'
import { views, columns } from './views.ts'

const photographs = import.meta.glob<string>('../../../docs/art/looks/brochure/wayout/*.png',
  { eager:true, query:'?url', import:'default' })
await prepare()

if (location.search.includes('shoot')) window.wayout = sheet
else {
  const select = document.querySelector('select')!
  const stage = document.querySelector('section')!
  const caption = document.querySelector('output')!
  const btn = (id:string) => document.getElementById(id) as HTMLButtonElement
  for (const name of Object.keys(views)) select.add(new Option(name.replaceAll('-','  ·  '),name))
  let index = 0, first = false, strip = false, playing = false
  let stamp = 0, time = 0, request = 0
  const plate = new Image()
  function show() {
    const name = select.value, times = views[name]!
    btn('first').setAttribute('aria-pressed',String(first))
    btn('sheet').setAttribute('aria-pressed',String(strip))
    btn('play').disabled = times.length < 2 || name === 'parks'
    btn('play').textContent = playing ? 'Pause' : 'Play'
    btn('prev').disabled = btn('next').disabled = times.length < 2
    if (strip || first) {
      const file = `${name}${first?'-first':''}.png`
      plate.src = photographs[`../../../docs/art/looks/brochure/wayout/${file}`]!
      plate.alt = file
      stage.replaceChildren(plate)
      caption.textContent = `${times.length} × 1280 × 800    /    ${columns(name)} across`
      return
    }
    const {triangles,calls} = photograph(name,time)
    if (stage.firstChild!==canvas) stage.replaceChildren(canvas)
    const position = name === 'parks' ? `Park ${time%2?'76':'41'}   ·   Pair ${Math.floor(time/2)+1}` : `${time.toFixed(2)} s`
    caption.textContent = `${position}    /    ${triangles} triangles    /    ${calls} calls`
  }
  function stop() {
    playing = false
    cancelAnimationFrame(request)
  }
  function tick() {
    const name = select.value, times = views[name]!, now = performance.now()
    time += (now-stamp)/1000
    stamp = now
    // One full breath stands for eight, retaining the original clock.
    if (name === 'stunRise' && time >= 5.15 && time < 22.65) time += 17.5
    if (name.startsWith('heli')) time %= 4
    else if (time >= times.at(-1)!) {
      time = times.at(-1)!
      stop()
    }
    index = times.findLastIndex(t=>t<=time)
    show()
    if (playing) request = requestAnimationFrame(tick)
  }
  function step(by:number) {
    stop()
    first = strip = false
    const times = views[select.value]!
    index = (index+by+times.length)%times.length
    time = times[index]!
    show()
  }
  btn('play').onclick = () => {
    if (playing) stop()
    else {
      const times = views[select.value]!
      if (time >= times.at(-1)!) time = times[0]!
      playing = true
      first = strip = false
      stamp = performance.now()
      request = requestAnimationFrame(tick)
    }
    show()
  }
  btn('first').onclick = () => { stop(); first=!first; show() }
  btn('sheet').onclick = () => { stop(); first=false; strip=!strip; show() }
  btn('prev').onclick = () => step(-1)
  btn('next').onclick = () => step(1)
  select.onchange = () => { stop(); index=0; time=views[select.value]![0]!; show() }
  show()
}
