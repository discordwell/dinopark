/**
 * Sheets of animals of their own (notes/design/round-13/bodies.md). Each square is one animal at the size in pixels the game
 * shows it: by day from a height in metres (`half`: 27, 90, 200) as its pen draws it, or in its card's window (`card=1`).
 *
 * `rows`: kinds, by commas. `of`: what each column has, by commas; a point joins traits and a name twice is two copies, as in
 * `plain,stripes,stripes.stripes,frill.frill.moss|rust`. `clip`, `t`, `turn` (degrees), `w`, `h`: the square; `zoom`: a glass on it;
 * `young=1`: the nursery's young; `young=egg`: curled as in their shells. `shells=1`: the eggs before the lamp, as the page draws them; `shells=young`, `shells=grown`: the pictures on the cards.
 * `aim` and `up`: how far toward its nose and how high the square looks, in its own lengths and heights.
 */
import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, penDisplay, pressOf, setCoat, shadowPass } from '../../assets/looks/brochure/index.ts'
import { curl, hatchling } from '../../assets/looks/brochure/areas/hatchery.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { COPIES, TRAITS, drawnScale, lookOf, withCopies, copiesOf, type Copy, type Genes, type Trait } from '../../core/data/genes.ts'
import { SPECIES } from '../../core/data/species.ts'
import { applyIso, createIsoCamera, halfHeight, stepFor } from '../../gfx/rigs/iso.ts'
import { nightPress } from './night.ts'
import { viewOfBody } from '../../game/builder/lived.ts'
import { BREED_CSS, shellHtml } from '../../game/areas/breedUi.ts'
import { createPortraits } from '../../game/areas/portrait.ts'

const q = new URLSearchParams(location.search)
const num = (k: string, or: number): number => Number(q.get(k) ?? or)
const KINDS = Object.keys(SPECIES) as SpeciesId[]
const rows = q.get('rows') === 'all' ? KINDS : ((q.get('rows') ?? 'triceratops,velociraptor,diplodocus').split(',') as SpeciesId[])
const columns = (q.get('of') ?? 'plain,stripes,stripes.stripes').split(',')
const card = q.get('card') === '1', half = card ? 27 : num('half', 27), zoom = num('zoom', 1)
const W = num('w', card ? 268 : 240), H = num('h', card ? 150 : 180)
const aim = num('aim', 0), up = num('up', 0.4)
const clip = q.get('clip') ?? 'walk', t = num('t', 0.5), turn = (num('turn', 45) * Math.PI) / 180

/** 'stripes.stripes.moss|rust' as genes: each name goes to its own trait, the coat by its two sides. */
export function genesFrom(text: string): Genes {
  let g: Genes = {}
  for (const word of text.split('.')) {
    if (word === 'plain') continue
    if (word.includes('|') || (COPIES.coat as readonly string[]).includes(word)) {
      const [body, back] = word.includes('|') ? word.split('|') : [word, word]
      g = withCopies(g, 'coat', [(body || null) as Copy | null, (back || null) as Copy | null])
      continue
    }
    const trait = (TRAITS as readonly Trait[]).find((r) => r !== 'coat' && (COPIES[r] as readonly string[]).includes(word))
    if (!trait) throw Error(`no trait has '${word}'`)
    const [a, b] = copiesOf(g, trait)
    g = withCopies(g, trait, a === null ? [word as Copy, null] : [a, b ?? (word as Copy)])
  }
  return g
}
const coatText = (g: Genes): string | null => { const [a, b] = copiesOf(g, 'coat'); return a === b ? a : `${a ?? ''}+${b ?? ''}` }

function heads(): void {
  // The printed heads, as large as this and as the screen has them.
  const small = num('w', 96)
  document.body.style.background = '#fff5d5'
  document.body.innerHTML = rows.map((s) => `<div style="display:flex;gap:10px;padding:4px">${columns.map((of) => { const g = genesFrom(of), art = animalHead(s, coatText(g), of === 'plain' ? undefined : g); return `<span style="width:${small}px">${art}</span><span style="width:30px">${art}</span>` }).join('')}</div>`).join('') + `<canvas width="${columns.length * (small + 50) + 20}" height="${rows.length * (small + 8)}" style="display:none"></canvas>`
  Object.assign(window, { __stats: null, __viewerReady: true })
}
/** The eggs before the lamp, by the page's own drawing (game/areas/breedUi.ts). */
function shells(): void {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, stencil: true }), portraits = createPortraits(renderer)
  document.head.append(Object.assign(document.createElement('style'), { textContent: `${BREED_CSS}.shell{animation:none!important}` }))
  document.body.style.background = '#2a1f45'
  const lay = (): boolean => {
    portraits.frame()
    let all = true
    const html = rows.map((s) => `<div style="display:flex;gap:12px;padding:10px">${columns.map((of) => { const g = genesFrom(of), what = q.get('shells'), src = what === '1' ? portraits.curled(s, g) : what === 'young' ? portraits.young(s, g) : portraits.of(s, g); all &&= src !== null; return `<div class="e" style="width:118px;color:#fff3d0;text-align:center">${what === '1' ? shellHtml(s, g, () => src) : `<img style="width:130px;height:140px;object-fit:cover;background:#dff3c8" src="${src}">`}${of}</div>` }).join('')}</div>`).join('')
    document.body.innerHTML = `${html}<canvas width="${columns.length * 130 + 20}" height="${rows.length * 178}" style="display:none"></canvas>`
    if (!all) requestAnimationFrame(lay)
    else setTimeout(() => Object.assign(window, { __stats: null, __viewerReady: true }), 300)
    return all
  }
  lay()
}
if (q.get('heads') === '1') heads()
else if (q.has('shells')) shells()
else if (q.get('night') === '1') nights()
else bodies()

/** One row of squares a kind and a distance. */
function nights(): void {
  const metres = (q.get('metres') ?? '3,9,15,22').split(',').map(Number), w = num('w', 320), h = num('h', 180), zoom = num('zoom', 1)
  const press = nightPress(1280, 720), lines = rows.flatMap((species) => metres.map((m) => ({ species, m })))
  const sheet = Object.assign(document.createElement('canvas'), { width: columns.length * w, height: lines.length * h }), ctx = sheet.getContext('2d')!
  document.body.append(sheet)
  ctx.imageSmoothingEnabled = false
  const cost: unknown[] = []
  lines.forEach(({ species, m }, row) => columns.forEach((of, column) => {
    const genes = genesFrom(of)
    const d = press([{ species, genes: of === 'plain' ? null : genes, coat: coatText(genes), metres: m, clip, at: t, turn: ((num('turn', 215)) * Math.PI) / 180, lamp: q.get('light') === 'lamp' }])
    // A glass on the middle of the print, for what is small in it.
    const [cw, ch] = [d.canvas.width / zoom, d.canvas.height / zoom], up = num('up', 0)
    ctx.drawImage(d.canvas, (d.canvas.width - cw) / 2, (d.canvas.height - ch) / 2 - up * d.canvas.height, cw, ch, column * w, row * h, w, h)
    const says = Object.assign(document.createElement('b'), { textContent: `${of} ${m} m` })
    says.style.cssText = `left:${column * w + 3}px;top:${row * h + 3}px;opacity:.75`
    document.body.append(says)
    cost.push({ species, of, m, calls: d.calls, triangles: d.triangles })
  }))
  Object.assign(window, { __stats: cost, __viewerReady: true })
}

function bodies(): void {
  const renderer = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(W * columns.length, H * rows.length)
  renderer.autoClear = false
  renderer.setClearColor('#a9d25c')
  document.body.append(renderer.domElement)
  renderer.clear()
  const stock = lookStock('builder')
  stock.setLights({ sun: [-0.49, 0.55, 0.71], time: 0 })

  const camera = createIsoCamera()
  const info = { draws: 0, triangles: 0 }
  const made: { species: SpeciesId; of: string; draws: number; triangles: number; ms: number }[] = []

  rows.forEach((species, row) => columns.forEach((of, column) => {
    const genes = genesFrom(of), plain = of === 'plain' && q.get('native') !== '0'
    const name = SPECIES[species].asset, size = assetSpec(name).size
    const span = Number(q.get('pen') ?? SPECIES[species].builder.side) * 24
    const pen = { x: -span / 2, z: -span / 2, span }
    const d = penDisplay(species, pen, { x: 0, z: 0, facing: turn }, half)
    const young = q.get('young')
    const began = performance.now()
    const asset: AssetInstance = young ? hatchling(pressOf('builder', plain ? undefined : lookOf(species, genes)), species) : getAsset(name, size, d.variant, 'builder', plain ? undefined : lookOf(species, genes))
    const ms = performance.now() - began
    setCoat(asset, coatText(genes))
    const scale = (young ? 15 : d.scale) * drawnScale(genes)
    asset.root.scale.setScalar(scale)
    asset.root.rotation.y = q.has('turn') ? turn : d.facing
    asset.setPose(asset.clips.includes(clip) ? clip : 'idle', t)
    if (young === 'egg') curl(asset)
    const scene = new T.Scene()
    scene.add(asset.root)
    const shade = shadowPass([asset.root])
    scene.add(shade.mesh)
    let view = { target: { x: 0, z: 0 }, step: stepFor(half) }
    if (card) view = viewOfBody({ x: 0, z: 0, long: size[2] * scale, tall: size[1] * scale }, Math.max(1, 1.6 / (W / H))) as typeof view
    applyIso(camera, view, W / H)
    // The window is 800 pixels high, and this square is as much of it as fits.
    if (!card) { const k = (H / 800) * halfHeight(view.step) / zoom, w = (k * W) / H; Object.assign(camera, { top: k, bottom: -k, left: -w, right: w }); const to = asset.root.rotation.y, reach = aim * size[2] * scale; camera.position.x += Math.sin(to) * reach; camera.position.z += Math.cos(to) * reach; camera.position.y += size[1] * scale * up; camera.updateProjectionMatrix(); camera.updateMatrixWorld() }
    const [x, y] = [column * W, (rows.length - 1 - row) * H]
    renderer.setViewport(x, y, W, H)
    renderer.setScissor(x, y, W, H)
    renderer.setScissorTest(true)
    renderer.clear()
    renderer.render(scene, camera)
    const { calls, triangles } = renderer.info.render
    made.push({ species, of, draws: calls - 1, triangles, ms: Math.round(ms * 10) / 10 })
    info.draws += calls; info.triangles += triangles
    if (q.get('words') !== '0') {
      const says = Object.assign(document.createElement('b'), { textContent: of })
      says.style.cssText = `left:${x + 3}px;top:${row * H + 3}px`
      document.body.append(says)
    }
    shade.dispose()
    asset.dispose()
  }))
  Object.assign(window, { __stats: { ...info, made }, __viewerReady: true })
}
