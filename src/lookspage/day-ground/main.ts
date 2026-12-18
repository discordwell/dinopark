import { pairs, views } from './views.ts'
const args = new URLSearchParams(location.search)
const still = args.get('print')
if (still && (views.includes(still) || still === 'pools')) {
  document.querySelector('main')!.remove()
  document.querySelector('#gallery-css')!.remove()
  if (still === 'pools') (await import('./pools.ts')).pools()
  else (await import('./photo.ts')).expose(still)
} else gallery()

function gallery() {
  const pictures = import.meta.glob<string>('../../../docs/art/looks/brochure/day-ground/*.{jpg,png}', {
    eager: true,
    query: '?url',
    import: 'default',
  })
  const file = (id: string) => pictures['../../../docs/art/looks/brochure/day-ground/' + id]!
  const subjects = [...views, 'night', 'pools', 'hand', 'quarters']
  const titles: Record<string, string> = {
    '01': '01 · Arrival',
    '02': '02 · Three pens',
    '03': '03 · Three pens from afar',
    '04': '04 · Three pens up close',
    '05': '05 · Day two',
    '06': '06 · Day two from afar',
    '07': '07 · At the end of the day',
    hall: 'The visitor center',
    grove: 'Clearing in the western wood',
    cliff: 'Rock face above the hall',
    beach: 'The bay at the gate',
    river: 'The northern bend',
    together: 'Hall, cliff and grass',
    widest: 'Seed 1 · Widest game lens',
    'seed-9': 'Seed 9 · Widest game lens',
    island: 'Seed 1 · Whole island',
    'island-9': 'Seed 9 · Whole island',
    arch: 'The stone arch',
    almond: 'The great almond',
    falls: 'The spring',
    night: 'River under R102',
    pools: 'Five soils under a lamp',
    hand: 'Four details at one scale',
    quarters: 'Three views at quarter size',
  }
  const at = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
  const menu = at<HTMLSelectElement>('select'),
    range = at<HTMLInputElement>('input')
  const old = at<HTMLImageElement>('#old'),
    revised = at<HTMLImageElement>('#new')
  const full = at<HTMLAnchorElement>('#full')
  let i = 0,
    paired = false
  let mode = 'after'
  function show(side: string) {
    mode = paired ? side : 'after'
    for (const id of ['before', 'split', 'after']) at('#' + id).setAttribute('aria-pressed', String(mode === id))
    old.hidden = mode === 'after'
    range.hidden = at('#divider').hidden = mode !== 'split'
    old.style.clipPath = mode === 'split' ? 'inset(0 ' + (100 - Number(range.value)) + '% 0 0)' : ''
    at('#divider').style.left = range.value + '%'
    full.href = mode === 'before' ? old.src : revised.src
  }
  function visit(index: number) {
    i = (index + subjects.length) % subjects.length
    const id = subjects[i]!
    menu.selectedIndex = i
    at('#counter').textContent = i + 1 + ' / ' + subjects.length
    const night = id === 'night'
    const study = id === 'quarters' || id === 'together' || id === 'hand'
    paired = pairs.includes(id) || night || study || id === 'widest'
    const ext = night || id === 'pools' ? '.png' : '.jpg'
    at('#modes').hidden = !paired
    at('#before').textContent = study ? 'Study' : 'Before'
    at('#after').textContent = study ? 'Final' : 'After'
    revised.src = file(id === 'quarters' ? 'final-quarters.jpg' : id + '-after' + ext)
    revised.alt = titles[id]!
    if (paired)
      old.src = file(id === 'quarters' ? 'study-quarters.jpg' : id + (study ? '-study' : '-before') + ext)
    old.alt = titles[id] + ' · control'
    at('#print').classList.toggle('night', night || id === 'pools')
    at('#print').style.setProperty(
      '--ratio',
      String(id === 'pools' ? 8 / 3 : night ? 16 / 9 : id === 'quarters' ? 360 / 675 : 8 / 5),
    )
    at('#note').textContent =
      id === 'pools'
        ? 'R102 · Meadow, seed grass, scrub above. Shell, ochre and a shell edge below.'
        : night
          ? '320 × 180 · The same lamp and water clock on both banks.'
          : id === 'hand'
            ? 'Visitor center, crown, cliff and meadow at the near zoom.'
            : id === 'quarters'
              ? 'Three pens, day two and widest lens at 25% of the original size.'
              : paired
                ? 'B flips the print. Drag the split to compare. Use ← and → to step.'
                : '1440 × 900 · Use ← and → to step.'
    history.replaceState(null, '', '?view=' + id)
    show(mode)
  }
  for (const id of subjects) menu.add(new Option(titles[id]!, id))
  menu.onchange = () => visit(menu.selectedIndex)
  at('#prev').onclick = () => visit(i - 1)
  at('#next').onclick = () => visit(i + 1)
  at<HTMLAnchorElement>('#quarters').href = file('final-quarters.jpg')
  range.oninput = () => show('split')
  for (const id of ['before', 'split', 'after']) at('#' + id).onclick = () => show(id)
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'b') show(mode === 'before' ? 'after' : 'before')
    if (e.target === range || e.target === menu) return
    if (e.key === 'ArrowRight') visit(i + 1)
    if (e.key === 'ArrowLeft') visit(i - 1)
  })
  at('main').hidden = false
  visit(Math.max(0, subjects.indexOf(args.get('view') ?? '01')))
}
