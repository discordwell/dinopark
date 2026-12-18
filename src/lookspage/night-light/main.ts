import { names, views, type View } from './views.ts'

const params = new URLSearchParams(location.search)
if (params.has('shoot')) {
  void import('./photo.ts').then(() => { window.__viewerReady = true })
} else {
  const images = import.meta.glob<string>('../../../docs/art/looks/brochure/night-light/*.png', { eager: true, import: 'default' })
  const pages = document.querySelector('main')!
  const nav = document.querySelector('nav')!
  let index = Math.max(0, names.indexOf(params.get('view') as View))
  const modes = ['Day','Before','After','Together']
  let mode = 3
  function show(key = '') {
    if (key === 'ArrowRight') index = (index + 1) % names.length
    if (key === 'ArrowLeft') index = (index + names.length - 1) % names.length
    const m = ['d','b','a',' '].indexOf(key.toLowerCase())
    if (m >= 0) mode = m
    const name = names[index]!
    document.querySelector('h2')!.textContent = views[name]
    pages.className = mode === 3 ? '' : 'single'
    pages.replaceChildren()
    nav.replaceChildren()
    for (const [i, label] of [...modes,'←','→'].entries()) {
      const button = document.createElement('button')
      button.textContent = label
      button.setAttribute('aria-pressed', String(mode === i))
      const action = () => show(['d','b','a',' ','ArrowLeft','ArrowRight'][i])
      button.onclick = action
      nav.append(button)
      if (i >= 3 || (mode !== 3 && i !== mode)) continue
      const frame = document.createElement('figure')
      const caption = document.createElement('figcaption')
      caption.textContent = label
      const photo = new Image()
      photo.alt = views[name] + ' / ' + label
      photo.src = images['../../../docs/art/looks/brochure/night-light/' + name + '-' + label.toLowerCase() + '.png'] ?? ''
      frame.append(photo, caption)
      pages.append(frame)
    }
    window.__viewerReady = true
  }
  window.addEventListener('keydown', e => {
    if (e.key === ' ') e.preventDefault()
    show(e.key)
  })
  show()
}
