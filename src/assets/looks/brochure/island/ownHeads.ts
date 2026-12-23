/**
 * What an animal of its own adds to its kind's printed head (portraits.ts): its crown behind it and its marking over it, for
 * cards, crates and the kinds in the shop. Thirty-two units square, facing right, in the kit's inks; small ones stay plain.
 */
import type { SpeciesId } from '../../../../contract/park.ts'
import type { Look as Traits } from '../../../../core/data/genes.ts'
import { throatInk } from '../bodies/throat.ts'
import { cream, gold, navy, path } from '../ui/print.ts'

type P = readonly [number, number]
/** On each head: the top of the skull, the back of it, the throat, where the neck leaves the picture (back, front), the eye, and how large the head is. */
interface Places { readonly top: P; readonly nape: P; readonly neck: readonly [P, P]; readonly eye: P; readonly k: number }
const AT: Record<SpeciesId, Places> = {
  gallimimus: { top: [13, 4], nape: [8, 9], neck: [[7, 17], [18, 18]], eye: [14.4, 9.5], k: 0.85 },
  velociraptor: { top: [14, 6], nape: [8, 13], neck: [[6, 19], [16, 23]], eye: [15.5, 11.5], k: 0.9 },
  triceratops: { top: [15, 7], nape: [8, 11], neck: [[7, 23], [16, 25]], eye: [14.3, 17.5], k: 1 },
  tyrannosaurus: { top: [13, 4], nape: [5, 10], neck: [[3, 19], [15, 24]], eye: [11.5, 9.5], k: 1 },
  dilophosaurus: { top: [14, 8], nape: [6, 13], neck: [[5, 20], [17, 23]], eye: [12.3, 14.5], k: 0.9 },
  stegosaurus: { top: [21, 13], nape: [15, 17], neck: [[6, 17], [13, 27]], eye: [20.5, 20.5], k: 0.85 },
  diplodocus: { top: [16, 4], nape: [11, 8], neck: [[10, 15], [19, 17]], eye: [15.3, 8.3], k: 0.8 },
}
const p = (x: number, y: number): string => `${x.toFixed(1)} ${y.toFixed(1)}`

function crown(what: Traits['crowns'][number]['what'], n: 1 | 2, a: Places, ink: string): string {
  const s = a.k * (n === 2 ? 1 : 0.62), [tx, ty] = a.top, [nx, ny] = a.nape
  switch (what) {
    case 'crest': return path(ink, `M${p(tx + 3 * s, ty + 2)}Q${p(tx + 1 * s, ty - 8 * s)} ${p(tx - 12 * s, ty - 9 * s)}L${p(tx - 9 * s, ty - 4.5 * s)} ${p(tx - 9.5 * s, ty - 1 * s)} ${p(tx - 5 * s, ty + 3)}Z`, 1.8) + path(cream, `M${p(tx + 2 * s, ty + 1)}Q${p(tx, ty - 6.5 * s)} ${p(tx - 9.5 * s, ty - 7.9 * s)}Q${p(tx - 1 * s, ty - 4 * s)} ${p(tx + 0.6 * s, ty + 1.6)}Z`)
    case 'horns': return [0, 5 * s].map((o) => path(cream, `M${p(tx - 1 + o - 2 * s, ty + 3)}Q${p(tx + o - 3 * s, ty - 6 * s)} ${p(tx + o - 11 * s, ty - 9 * s)}Q${p(tx + o + 2 * s, ty - 9 * s)} ${p(tx + 2.4 + o, ty + 2.6)}Z`, 1.8)).join('')
    case 'frill': {
      const r = 10.5 * s, c: P = [nx + 1.5, ny + 1], teeth = 7
      const ring = (k: number, i: number): string => { const t = Math.PI * (0.32 + (1.26 * i) / (teeth * 2)); return p(c[0] + r * k * Math.cos(-t - 0.12), c[1] - r * k * Math.sin(t + 0.12)) }
      const rim = Array.from({ length: teeth * 2 + 1 }, (_, i) => ring(i % 2 ? 1.12 : 0.94, i)).join('L')
      const band = Array.from({ length: teeth * 2 + 1 }, (_, i) => ring(0.72, i)).join('L')
      return path(navy, `M${rim}L${p(...c)}Z`, 1.8) + path(ink, `M${Array.from({ length: teeth * 2 + 1 }, (_, i) => ring(0.86, i)).join('L')}L${p(...c)}Z`) + path(gold, `M${band}L${p(...c)}Z`)
    }
    case 'plates': return [0, 1, 2].map((i) => { const [ax, ay] = a.neck[0], x = nx + ((ax - nx) * i) / 2, y = ny + ((ay - ny) * i) / 2, h = (8 - i * 1.4) * s; return path(ink, `M${p(x + 2.4, y - 2.6)}L${p(x - h, y - h * 0.62)} ${p(x + 1.4, y + 2.8)}Z`, 1.6) }).join('')
    case 'ruff': return ''
  }
}
/** Feathers lie over the neck, not behind the head. */
function ruff(n: 1 | 2, a: Places, ink: string): string {
  const [[ax, ay], [bx, by]] = a.neck, l = (n === 2 ? 7.5 : 4.4) * a.k, row = (o: number, c: string): string => {
    const m = 3, at = (u: number): P => [ax - 2.4 + (bx - ax + 4.4) * u, ay + (by - ay) * u - 2 + o], out: string[] = [`M${p(...at(0))}`]
    for (let i = 0; i < m; i++) { const [x, y] = at((i + 0.3) / m), [x2, y2] = at((i + 1) / m); out.push(`Q${p(x - 2, y + l * 0.6)} ${p(x - 2.4, y + l)}Q${p(x2 - 0.6, y2 + l * 0.5)} ${p(x2, y2 + 1.6)}`) }
    return path(c, `${out.join('')}L${p(bx + 1.4, by - 4.6 + o)}Q${p((ax + bx) / 2, (ay + by) / 2 - 3 + o)} ${p(ax - 2.4, ay - 2.6 + o)}Z`, 1.3)
  }
  return n === 2 ? row(2.4, cream) + row(-0.8, ink) : row(0, ink)
}

/** Its marking, over the hide and clipped to it (`hide` is the head's own outline). A little of one is only at the neck's foot. */
function marks(t: Traits, a: Places, hide: string, id: string): string {
  const out: string[] = []
  t.markings.forEach(({ what, n }) => {
    const all = n === 2, low = 21
    if (what === 'stripes') {
      // Bars off the line of its back, from the crown of the head down the neck.
      const line: P[] = [[a.top[0] + 1, a.top[1] - 2], a.nape, a.neck[0], [a.neck[0][0] * 2 - a.nape[0], a.neck[0][1] * 2 - a.nape[1]]]
      const at = (u: number): P => { const i = Math.min(2, Math.floor(u)), k = u - i; return [line[i]![0] + (line[i + 1]![0] - line[i]![0]) * k, line[i]![1] + (line[i + 1]![1] - line[i]![1]) * k] }
      out.push(...(all ? [0.2, 0.75, 1.2, 1.7, 2.15, 2.6] : [2.1, 2.55]).map((u, j) => { const [x, y] = at(u), over = u < 0.5; return path(navy, over ? `M${p(x - 1.6, y - 2)}L${p(x + 1, y + 6.4)} ${p(x + 1.8, y - 2)}Z` : `M${p(x - 4, y - 1.9)}L${p(x + (j % 2 ? 7 : 9.5), y + 1.6)} ${p(x - 4, y + 1.9)}Z`) }))
    }
    else if (what === 'spots') out.push(...(all ? [[8, 6], [13, 4], [5, 13], [11, 14], [6, 20], [12, 21], [9, 26], [19, 6], [4, 27], [23, 24], [18, 24]] : [[6, 23], [11, 25], [7, 28]]).map(([x, y], j) => `<circle fill="${navy}" cx="${x}" cy="${y}" r="${j % 3 ? 1.3 : 1.8}"/>`))
    else if (what === 'back') out.push(path(navy, all ? `M-2 -2H${a.top[0] + 9}L${a.top[0] + 4} ${a.top[1] + 1.8}L${a.nape[0] + 3} ${a.nape[1]}L${a.neck[0][0] + 3.4} ${a.neck[0][1]}L${a.neck[0][0] + 2} 34H-2Z` : `M-2 ${low}H${a.neck[0][0] + 3}L${a.neck[0][0] + 1.5} 34H-2Z`))
    else out.push(path(navy, all ? `M${a.eye[0] - 5} ${a.eye[1] - 9}Q${a.eye[0] - 1} ${a.eye[1] + 2} ${a.eye[0] - 3} ${a.eye[1] + 12}H34V-2H${a.eye[0] - 4}Z` : `M${a.eye[0] - 5} ${a.eye[1] - 2.4}L${a.eye[0] + 7} ${a.eye[1] - 3}L${a.eye[0] + 5} ${a.eye[1] + 3}L${a.eye[0] - 3} ${a.eye[1] + 3.4}Z`))
  })
  if (!out.length) return ''
  return `<clipPath id="${id}"><path d="${hide}"/></clipPath><g clip-path="url(#${id})">${out.join('')}</g><circle fill="${cream}" cx="${a.eye[0]}" cy="${a.eye[1]}" r="1.15"/>`
}

/** The head with what its genes add: `print` is the kind's own, in its coat; `ink` the colour its crown is (its back's). */
export function ownHead(species: SpeciesId, t: Traits, print: string, hide: string, ink: string): string {
  const a = AT[species], id = `m${species}${t.markings.map((m) => `${m.what}${m.n}`).join('')}`
  const behind = t.crowns.map((c) => crown(c.what, c.n, a, ink)).join(''), feathers = t.crowns.filter((c) => c.what === 'ruff').map((c) => ruff(c.n, a, ink)).join('')
  const throat = t.throat ? path(throatInk(t.throat), `M${p(a.neck[1][0] - 1, a.neck[1][1] - 4)}q${p(3 + 1.5 * t.throat, 1.5 * t.throat)} ${p(-1.5, 5 + t.throat)}q${p(-3, -1)} ${p(-2.5, -4)}Z`, 1.4) : ''
  const art = behind + throat + print + marks(t, a, hide, id) + feathers
  // A great crown needs room over the head.
  const most = Math.max(0, ...t.crowns.filter((c) => c.what !== 'ruff').map((c) => c.n))
  return most ? `<g transform="translate(${(5.6 * most) / 2} ${(6.4 * most) / 2}) scale(${1 - 0.09 * most})">${art}</g>` : art
}
