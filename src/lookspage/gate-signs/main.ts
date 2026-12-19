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
