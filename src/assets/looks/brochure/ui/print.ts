// Flat inks only. No ids, even for masks, so several impressions can share a document.
export const navy = '#123849', sea = '#136372', teal = '#2ec4c7', glass = '#107e96'
export const cream = '#fff5d5', mint = '#94ebe3', gold = '#ffb928', lemon = '#ffe467'
export const red = '#ed4034', brick = '#ae3537', orange = '#f27526'

export function svg(w: number, h: number, art: string, cls = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${cls ? ` class="${cls}"` : ''} aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`
}
const edge = (weight: number, ink: string) => weight ? ` stroke="${ink}" stroke-width="${weight}"` : ''
export function path(fill: string, d: string, weight = 0, ink = navy) {
  return `<path fill="${fill}" d="${d}"${edge(weight, ink)}/>`
}
export function line(ink: string, weight: number, d: string) {
  return path('none', d, weight, ink)
}
export function dot(fill: string, x: number, y: number, r: number, weight = 0, ink = navy) {
  return `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"${edge(weight, ink)}/>`
}
