import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, worldLights, coatInk, setCoat, penDisplay, shadowPass, type Coat } from '../../assets/looks/brochure/index.ts'
import { parties, stationery, seal, guestsMark, dater } from '../../assets/looks/brochure/ui/letters.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { TOWER_WORDS } from '../../core/view/runWords.ts'
import { applyIso, createIsoCamera, stepFor } from '../../gfx/rigs/iso.ts'
import type { NightPrint } from '../../game/scene/print.ts'
import type { Model } from './views.ts'

function paper(w: number, h: number) {
  const page = document.createElement('canvas')
  page.width = w
  page.height = h
  return page.getContext('2d')!
}

export function sampleCoats(renderer: T.WebGLRenderer, print: NightPrint, beast: Model) {
  const name = `animal.${beast}` as const
  const inks = Object.keys(coatInk) as Coat[]
  const ctx = paper(520 + 300 + 320, inks.length * 180)
  const iso = createIsoCamera()
  for (const h of [beast === 'apex' ? 100 : beast === 'triceratops' ? 66 : 40, 273, 0]) {
    const night = h === 0, far = h === 273
    const scene = new T.Scene()
    const assets: ReturnType<typeof getAsset>[] = []
    function add(key: AssetName, variant = 0) {
      const a = getAsset(key, assetSpec(key).size, variant, night ? 'breach' : 'builder')
      assets.push(a)
      scene.add(a.root)
      return a
    }
    const floor = add('ground.pen')
    floor.root.scale.set(15, 1, 18)
    const stock = lookStock(night ? 'breach' : 'builder')
    const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
    const gap = beast === 'apex' ? 6.8 : beast === 'triceratops' ? 4.7 : 2
    const display = penDisplay(beast === 'apex' ? 'tyrannosaurus' : beast,
      { x: -60, z: -60, span: 120 }, { x: 0, z: 0, facing: 2.3 }, h)
    const width = assetSpec(name).size[2] * display.scale
    if (night) {
      print.fit(320, P.rows)
      camera.position.set(0, 1.65, Math.sqrt(20 ** 2 - gap ** 2))
      camera.lookAt(0, beast === 'apex' ? 2.7 : 1.4, 0)
      scene.add(stock.atmosphere())
      const sides = beast === 'velociraptor' ? [-1, 1] : [-1, 0, 1]
      const lamps = sides.flatMap(s => {
        const lamp = add('prop.lamp')
        lamp.root.position.set(s * (gap + (beast === 'velociraptor' ? 2.1 : beast === 'apex' ? 5.8 : 4.6)), 0, s ? 2.8 : -2)
        lamp.setPose('on', 0)
        return worldLights(lamp.root)
      })
      stock.setLights({ lamps, time: 8, viewport: [320, P.rows], ...P.lighting })
    } else {
      renderer.setSize(1280, 800, false)
      applyIso(iso, { target: { x: -8, z: -8 }, step: stepFor(h) }, 1.6)
    }
    const animals = (far ? [-1, 0, 1] : [-1, 1]).map(s => {
      const a = add(name, night ? 0 : display.variant)
      const d = s * width * (far ? .8 : .364)
      a.root.position.set(night ? gap * s : d, 0, night ? 0 : -d)
      a.root.rotation.y = night ? -s * 1.47 : display.facing
      a.root.scale.setScalar(night ? 1 : display.scale)
      a.setPose('idle', 0)
      return a
    })
    const shade = night ? null : shadowPass(animals.map(a => a.root))
    if (shade) scene.add(shade.mesh)
    for (const [i, ink] of inks.entries()) {
      setCoat(animals[1]!, ink)
      if (night) {
        print.render(scene, camera)
        ctx.drawImage(renderer.domElement, 820, i * 180)
      } else {
        renderer.render(scene, iso)
        const w = far ? 300 : 520
        ctx.drawImage(renderer.domElement, 640 - w / 2, 310, w, 180, far ? 520 : 0, i * 180, w, 180)
      }
    }
    shade?.dispose()
    assets.forEach(a => a.dispose())
  }
  return ctx.canvas.toDataURL()
}

export async function sampleLetters() {
  const ctx = paper(752, parties.length * 256)
  ctx.fillStyle = '#123849'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  async function draw(src: string, x: number, y: number, w: number, h: number) {
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src.replace('<svg ', `<svg width="${w}" height="${h}" `))
    await img.decode()
    ctx.drawImage(img, x, y, w, h)
  }
  for (const [i, party] of parties.entries()) {
    const y = 12 + i * 256
    for (const x of [16, 384]) {
      const tall = x === 384
      await draw(stationery(party, tall ? 'tall' : false), x, y, 352, tall ? 232 : 174)
      await draw(seal(party), x + 13, y + 9, 62, 62)
      await draw(guestsMark, x + 27, y + 115, 36, 32)
      ctx.save()
      ctx.translate(x + 291, y + 124.5)
      ctx.rotate(-Math.PI / 30)
      ctx.translate(-x - 291, -y - 124.5)
      await draw(dater(party), x + 253, y + 95, 76, 59)
      ctx.fillStyle = '#fff5d5'
      ctx.font = 'bold 10px Arial, sans-serif'
      ctx.fillText('DAY', x + 280, y + 110)
      ctx.fillStyle = '#123849'
      ctx.font = 'bold 24px Georgia, serif'
      ctx.fillText('18', x + 279, y + 142)
      ctx.restore()
      ctx.fillStyle = '#123849'
      ctx.font = 'bold 21px Georgia, serif'
      ctx.fillText(party[0]!.toUpperCase() + party.slice(1), x + 82, y + 40)
      ctx.font = 'bold 30px Arial, sans-serif'
      ctx.fillText('1,280', x + 70, y + 142)
      if (tall) {
        ctx.font = 'bold 13px Arial, sans-serif'
        const note = party === 'investors' ? TOWER_WORDS.note('a gallimimus', 'grazer') : 'Count both gates at closing time. Include guests still on the viewing platforms.'
        const lines: string[] = []
        let line = ''
        for (const word of note.split(' ')) {
          const joined = line ? line + ' ' + word : word
          if (ctx.measureText(joined).width <= 300) line = joined
          else { lines.push(line); line = word }
        }
        lines.push(line)
        if (lines.length > 3) throw Error(party + ' note exceeds the foot of the letter')
        lines.forEach((l, j) => ctx.fillText(l, x + 27, y + 185 + 16 * j))
      }
    }
  }
  return ctx.canvas.toDataURL()
}
