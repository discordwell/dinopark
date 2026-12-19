import { day, night } from './views.ts'

const shot = new URLSearchParams(location.search).get('shoot')
const view = day.find(v => v === shot)
if (view) {
  const { photograph } = await import('./photo.ts')
  document.body.append(photograph(view))
}
const distance = night.find(v => v === shot)
if (distance) {
  const { nightPrint } = await import('./night.ts')
  document.body.append(nightPrint(distance, new URLSearchParams(location.search).has('lamp')))
}

if (!shot) {
  const files = import.meta.glob<string>('../../../docs/art/looks/brochure/gate-signs/*.png',
    { query: '?url', import: 'default', eager: true })
  const main = document.querySelector('main')!
  const buttons = main.querySelectorAll('button')
  const enlarge = document.querySelector<HTMLInputElement>('#enlarge')!
  let pass = 'final'
  function frame(key: string, caption: string, version = pass) {
    const src = files[`../../../docs/art/looks/brochure/gate-signs/${key}-${version}.png`]
    if (!src) throw Error('Missing photograph ' + key + '-' + version)
    const height = day.some(d => d === key) ? 96 : 180
    const scale = enlarge.checked ? 2 : 1
    return `<figure><figcaption>${caption}</figcaption><img alt="${caption}" height="${height * scale}" src="${src}"></figure>`
  }
  function update() {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.pass === pass))
    const print = pass === 'final' ? 'Final' : 'First'
    main.querySelector('#rows')!.innerHTML = ['Map · 200 m half-height', 'One step out · 273 m half-height']
      .map((label, i) => {
        const key = i ? 'out' : 'map'
        return `<h3>${label}</h3><div class="strip">
          ${frame(key, 'Original', 'control')}${frame(key, print + ' pass')}</div>`
      }).join('')
    main.querySelector('#trio')!.innerHTML =
      frame('three', 'Original', 'control') + frame('three', print + ' pass') +
      frame('paint', 'Painted coats')
    main.querySelector('#repairs')!.innerHTML =
      frame('repair', 'Original', 'control') + frame('repair', print + ' pass')
    main.querySelector('#distances')!.innerHTML = night.map((key, i) => {
      const distance = ['8 m', '20 m', '30 m', 'At a turn · 8 m'][i]
      const pair = key === 'turn' ? frame(key, 'Both posts together') :
        frame(key, 'Waypost · ' + print + ' pass') + frame(key, 'Park lamp', 'control')
      return `<h3>${distance}</h3><div class="pairs">${pair}</div>`
    }).join('')
  }
  for (const button of buttons) button.onclick = () => {
    pass = button.dataset.pass!
    update()
  }
  enlarge.onchange = update
  update()
  main.hidden = false
}
