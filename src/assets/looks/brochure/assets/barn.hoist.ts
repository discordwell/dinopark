import { Group } from 'three'
import { HOIST as H } from '../../../../core/data/waysIn.ts'
import { Cut, define, ink, instance, PI, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// 647: the hoist over the feed's way down in the stables' second barn (data/waysIn.ts HOIST), its foot on the barn's floor under the ridge, front +Z to the aisle: the wheel under the ridge, an endless chain over it that hangs
// free at its foot, one sack hooked into it, which goes up empty and comes down empty, and the belt to the drum that drives it. Clip `on`: seconds into its round; it goes in strokes, and between them it hangs still.
const LINK = 0.24, R = 0.78, DRUM = { x: 4.2, y: H.wheel - 1.9, r: 0.42 }, BACK = -0.34, L = H.lamp, SACK = 1.45
const smooth = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
/** How far it has gone, strokes, at `t` seconds of its round; and whether it goes. */
const gone = (t: number): { readonly strokes: number; readonly goes: boolean } => { const n = Math.floor(t / H.every), s = t - n * H.every; return { strokes: n + smooth(s / H.runs), goes: s < H.runs } }

export default define('barn.hoist', (press) => {
  const still = new Cut(press), root = new Group()
  // What it hangs from: two irons down from the ridge, and the axle through them.
  for (const z of [-0.5, 0.2]) still.beam(K.iron, [0, H.wheel - 0.1, z], [0, 11.75, z], 0.09)
  still.at([0, H.wheel, -0.15], 0, () => still.post(K.steel, 0, 0, 0, 0.05, 0.9, 0.05, 7), 1, 0, PI / 2)
  // The drum and its box, hung from the rafters to one side; a red lamp says that it is on.
  for (const x of [-0.4, 0.55]) still.beam(K.iron, [DRUM.x + x, DRUM.y + 0.4, BACK - 0.1], [DRUM.x + x, 11.9 - 0.34 * (DRUM.x + x), BACK - 0.1], 0.09)
  still.box(K.moss, DRUM.x + 0.1, DRUM.y + 0.02, BACK - 0.36, 1.3, 0.98, 0.42)
  still.box(ink, DRUM.x + 0.1, DRUM.y + 0.54, BACK - 0.36, 1.38, 0.08, 0.48)
  // A bulb on a cord before it, bare (its light is the picture's own lamp: view/wayInView.ts hoistLamp).
  still.beam(K.soot, [L.x, L.y + 0.2, L.z], [L.x, 11.5, L.z], 0.03)
  still.post(K.soot, L.x, L.y + 0.17, L.z, 0.07, 0.14)
  still.surface = tile.lit
  still.post(K.glow, L.x, L.y, L.z, 0.12, 0.22, 0.07)
  still.box('#c8402c', DRUM.x + 0.62, DRUM.y + 0.32, BACK - 0.13, 0.11, 0.11, 0.03)
  still.surface = tile.enamel
  root.add(still.finish(false))

  const disc = (r: number, spokes: number, colour: string) => {
    const m = new Cut(press), n = 14
    for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n, b = ((i + 1) * 2 * PI) / n; m.beam(colour, [r * Math.cos(a), r * Math.sin(a), 0], [r * Math.cos(b), r * Math.sin(b), 0], 0.075, 0.12) }
    // One spoke is bright: it is seen to turn.
    for (let i = 0; i < spokes; i++) { const a = (i * 2 * PI) / spokes; m.beam(i === 0 ? K.bright : K.steel, [0, 0, 0], [r * Math.cos(a), r * Math.sin(a), 0], 0.055, 0.05) }
    m.box(K.iron, 0, 0, 0, 0.14, 0.14, 0.16)
    return m.finish(false)
  }
  const wheel = disc(R, 5, '#7b5130'), driven = disc(R * 0.72, 4, K.iron), drum = disc(DRUM.r, 4, K.iron)
  wheel.position.set(0, H.wheel, 0)
  driven.position.set(0, H.wheel, BACK)
  drum.position.set(DRUM.x, DRUM.y, BACK)
  root.add(wheel, driven, drum)

  // The chain: a fall on either side of the wheel, every other link turned; each is a link longer than it need be and goes on by less than two before it is where it was. Its loose foot hangs in a bow.
  const falls = [-1, 1].map((side) => {
    const m = new Cut(press), n = Math.ceil((H.wheel - H.foot) / LINK)
    for (let i = 0; i < n; i++) m.box(i % 2 ? K.steel : K.bright, 0, H.foot + (i + 0.5) * LINK, 0, i % 2 ? 0.05 : 0.11, LINK * 0.92, i % 2 ? 0.11 : 0.05)
    const g = m.finish(false)
    g.position.x = side * R
    root.add(g)
    return g
  })
  const bow = new Cut(press)
  for (let i = 0; i < 9; i++) { const a = PI + (i * PI) / 9, b = PI + ((i + 1) * PI) / 9; bow.beam(i % 2 ? K.steel : K.bright, [R * Math.cos(a), H.foot + 0.5 * Math.sin(a), 0], [R * Math.cos(b), H.foot + 0.5 * Math.sin(b), 0], 0.09, 0.07) }
  root.add(bow.finish(false))

  // The sack, empty, by its two ears on a hook.
  const s = new Cut(press), [cloth, fold] = ['#c2a66c', '#94793f']
  s.beam(K.iron, [0, 0, 0], [0, -0.16, 0.03], 0.04)
  s.surface = tile.leaflet
  const strips = [[-0.36, 0.02], [-0.2, 0.09], [-0.02, 0.03], [0.17, 0.1], [0.34, 0.03]] as const
  for (let i = 1; i < strips.length; i++) {
    const [x0, z0] = strips[i - 1]!, [x1, z1] = strips[i]!, low = (x: number): number => -1.28 + 0.16 * Math.abs(x) + (i % 2) * 0.05
    for (const back of [false, true]) { const a: [number, number, number] = [x0 * 0.55, -0.16 - 0.1 * Math.abs(x0), z0 * 0.4], b: [number, number, number] = [x1 * 0.55, -0.16 - 0.1 * Math.abs(x1), z1 * 0.4], c: [number, number, number] = [x1, low(x1), z1], d: [number, number, number] = [x0, low(x0), z0]; if (back) s.quad(fold, b, a, d, c); else s.quad(i % 2 ? cloth : fold, a, b, c, d) }
  }
  const sack = s.finish(false)
  sack.position.x = -R
  sack.scale.setScalar(SACK)
  root.add(sack)

  // The belt: its tight run above, its slack one below, which slaps.
  const unit = () => { const m = new Cut(press); m.box('#5e4230', 0.5, 0, 0, 1, 0.045, 0.19); return m.finish(false) }
  const tight = unit(), slack = [unit(), unit()] as const
  root.add(tight, ...slack)
  const lay = (g: ReturnType<typeof unit>, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]): void => { g.position.set(ax, ay, BACK); g.rotation.z = Math.atan2(by - ay, bx - ax); g.scale.x = Math.hypot(bx - ax, by - ay) }
  const top = [[0.12, H.wheel + R * 0.72], [DRUM.x + 0.1, DRUM.y + DRUM.r]] as const, low = [[-0.12, H.wheel - R * 0.72], [DRUM.x - 0.1, DRUM.y - DRUM.r]] as const
  lay(tight, top[0], top[1])

  return instance(root, { on: H.every * H.strokes * 2 }, (_, t) => {
    const { strokes, goes } = gone(t), stroke = (H.high - H.low) / H.strokes, up = strokes <= H.strokes ? strokes : 2 * H.strokes - strokes, went = up * stroke, turn = went / R, into = t % H.every
    wheel.rotation.z = driven.rotation.z = -turn
    drum.rotation.z = (-turn * R * 0.72) / DRUM.r
    const on = went % (2 * LINK)
    falls[0]!.position.y = on - 2 * LINK
    falls[1]!.position.y = -on
    sack.position.y = H.low + went
    // It swings as it stops, less and less.
    const hangs = goes ? 0.03 * Math.sin(into * 9) : 0.13 * Math.exp(-(into - H.runs) * 0.9) * Math.sin((into - H.runs) * 3.4)
    sack.rotation.z = hangs
    sack.rotation.y = 0.5 * Math.sin(t * 0.7)
    // At each slap the slack run is thrown up, and falls back.
    const thrown = H.slaps.reduce((most, at) => (into < at ? most : Math.max(most, Math.exp(-(into - at) * 7))), 0), sag = -0.34 + 0.42 * thrown, mid: readonly [number, number] = [(low[0][0] + low[1][0]) / 2, (low[0][1] + low[1][1]) / 2 + sag]
    lay(slack[0], low[0], mid)
    lay(slack[1], mid, low[1])
  })
})
