import { views } from './views.ts'
if (location.search.includes('shoot')) void import('./photo.ts')
else {
  const image = document.querySelector('img')!,
    menu = document.querySelector('select')!
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement
  for (const [v, [, , title]] of Object.entries(views)) menu.add(new Option(title, v))
  let first = false,
    big = false
  const resize = () => {
    image.width = image.naturalWidth * (big ? 2 : 1)
  }
  image.onload = resize
  if (Object.hasOwn(views, location.hash.slice(1))) menu.value = location.hash.slice(1)
  function show() {
    const pass = first ? 'first' : 'final'
    history.replaceState(null, '', '#' + menu.value)
    image.src = new URL(`../../../docs/art/looks/brochure/rooms/${pass}/${menu.value}.png`, import.meta.url).href
    image.alt = menu.selectedOptions[0]!.text
    resize()
    for (const id of ['first', 'final', 'size'])
      button(id).setAttribute('aria-pressed', String(id === 'size' ? big : id === pass))
  }
  function step(n: number) {
    menu.selectedIndex = (menu.selectedIndex + n + menu.length) % menu.length
    show()
  }
  menu.onchange = show
  button('first').onclick = () => {
    first = true
    show()
  }
  button('final').onclick = () => {
    first = false
    show()
  }
  button('prev').onclick = () => step(-1)
  button('next').onclick = () => step(1)
  button('size').onclick = () => {
    big = !big
    show()
  }
  document.onkeydown = (e) => {
    if (e.key === 'b') {
      first = !first
      show()
    }
    if (e.target !== menu && e.key.startsWith('Arrow')) step(e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1)
  }
  show()
}
