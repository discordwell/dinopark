import { day } from './views.ts'

const shot = new URLSearchParams(location.search).get('shoot')
const view = day.find(v => v === shot)
if (view) {
  const { photograph } = await import('./photo.ts')
  document.body.append(photograph(view))
}
