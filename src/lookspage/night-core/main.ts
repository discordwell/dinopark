import { sites, views, type Shot } from './views.ts'

if (location.search === '?shoot') void import('./photo.ts')
else gallery()

function gallery() {
  const files = import.meta.glob<string>('../../../docs/art/looks/brochure/night-core/*/*.png', {
    eager: true,
    import: 'default',
  })
  const reference = new URL('../../../docs/art/looks/brochure/ref/door-lamps.jpg', import.meta.url).href
  const chapters = ['Lever', 'Rack', 'Shelter', 'Ink', 'Heavy gun', 'Armoury', 'Keys', 'Wide']
  const labels = ['Front gate', 'Back gate', 'Yard', 'Lab', 'Station']
  const formats = ['320 × 180', '2× print', '1440 × 900']
  const passes = ['First', 'Final']
  let page = 0,
    site = 0,
    distance = 3,
    count = 2,
    pass = 1,
    format = 1
  let blind = false
  const controls = document.querySelector('section')!
  const pictures = document.querySelector('article')!
  const modal = document.querySelector('dialog')!
  function buttons(parent: Element, names: string[], current: number, select: (i: number) => void) {
    names.forEach((name, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = name
      b.setAttribute('aria-pressed', String(i === current))
      b.onclick = () => {
        select(i)
        draw()
      }
      parent.append(b)
    })
  }
  function row(names: string[], current: number, select: (i: number) => void) {
    const bar = document.createElement('aside')
    buttons(bar, names, current, select)
    controls.append(bar)
  }
  function turn(i: number) {
    page = (i + chapters.length) % chapters.length
    blind = false
    distance = [3, 20, 5, 0, 0, 3, 1.6, 0][page]!
  }
  function draw() {
    const nav = document.querySelector('nav')!,
      toggle = document.querySelector('#pass')!
    for (const el of [controls, pictures, nav, toggle]) el.replaceChildren()
    buttons(nav, chapters, page, turn)
    buttons(toggle, passes, pass, (i) => (pass = i))
    pictures.classList.toggle('native', format === 0)
    const wide = format === 2
    function photo(key: string, caption: string) {
      const source =
        key === 's05'
          ? reference
          : files[
              '../../../docs/art/looks/brochure/night-core/' +
                passes[pass]!.toLowerCase() +
                '/' +
                key +
                '-' +
                (wide ? 1440 : 320) +
                '.png'
            ]
      if (!source) throw Error('Missing photograph ' + key)
      const img = new Image(),
        frame = document.createElement('figure')
      const button = document.createElement('button'),
        name = document.createElement('figcaption')
      name.textContent = img.alt = caption
      img.src = source
      button.append(img)
      button.onclick = () => {
        const large = img.cloneNode() as HTMLImageElement
        if (!wide && key !== 's05') large.style.width = '1280px'
        modal.replaceChildren(large)
        modal.showModal()
      }
      frame.append(name, button)
      pictures.append(frame)
    }
    function range(ds: number[]) {
      row(
        ds.map((d) => d + ' m'),
        ds.indexOf(distance),
        (i) => (distance = ds[i]!),
      )
    }
    const group = (s: string) => views.filter((v) => v.site === s && (!distance || v.d === distance))
    switch (chapters[page]) {
      case 'Lever': {
        row(labels, site, (i) => (site = i))
        range([3, 10, 20])
        if (!blind) row(['0', '1', '2', '3', '4'], count, (i) => (count = i))
        row(blind ? ['Reveal', 'Shuffle again'] : ['Blind count'], -1, (i) => {
          if (blind && i === 0) blind = false
          else {
            blind = true
            count = Math.floor(Math.random() * 5)
          }
        })
        const at = group(sites[site]!).filter((v) => v.n === count)
        const caption = (v: Shot) =>
          [
            labels[site],
            distance + ' m',
            v.torch ? 'Torch' : 'Dark',
            v.down ? 'Down' : 'Up',
            blind ? '?' : count + (count === 1 ? ' lamp' : ' lamps'),
          ].join(' · ')
        for (const down of [false, true]) for (const v of at) if (v.down === down) photo(v.key, caption(v))
        break
      }
      case 'Rack':
        range([3, 10, 20])
        for (const v of group('rack')) photo(v.key, 'Security · ' + distance + ' m · ' + v.n + ' rounds')
        break
      case 'Shelter':
        range([5, 20])
        photo('s05', 'Stranger J · s05 · original')
        for (const v of group('door')) photo(v.key, 'Shelter · ' + distance + ' m · ' + v.n + ' of 5')
        break
      case 'Ink':
        photo('map', 'Seven jobs · held plan')
        photo('crossed', 'Lab and station crossed off')
        photo('ink', 'Paper · filled socket · empty socket')
        photo('marks', 'Six live · six spent · one heavy shell')
        break
      case 'Heavy gun':
        for (const v of group('heavy')) photo(v.key, 'Single shot · ' + v.clip + ' · ' + v.time + ' s')
        break
      case 'Armoury':
        range([3, 10, 20])
        for (const [i, v] of group('armoury').entries())
          photo(
            v.key,
            'Armoury · ' + distance + ' m · ' + ['Gun and shell', 'Both shelves full', 'Shell only', 'Spent'][i],
          )
        break
      case 'Keys':
        range([1.6, 3])
        for (const s of ['grip', 'keys'])
          photo(s + '-' + distance, (s === 'grip' ? 'Grip' : 'Shutter') + ' · ' + distance + ' m')
        break
      case 'Wide':
        photo('control', 'Old fixtures · 7,829 triangles · 20 calls')
        photo('wide', 'Four lamps · sixteen rounds · five sockets · 7,638 triangles · 20 calls')
    }
    row(formats, format, (i) => (format = i))
    window.__viewerReady = true
  }
  modal.onclick = () => modal.close()
  window.addEventListener('keydown', (e) => {
    if (modal.open) return
    if (e.key === 'ArrowRight') turn(page + 1)
    else if (e.key === 'ArrowLeft') turn(page - 1)
    else if (e.key.toLowerCase() === 'b') pass = 1 - pass
    else return
    draw()
  })
  draw()
}
