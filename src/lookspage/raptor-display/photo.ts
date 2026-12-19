import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { animalGaze, eyePairs, lookStock, tile, worldLights } from '../../assets/looks/brochure/index.ts'
import { EYES, NIGHT_PRINT as P } from '../../core/data/look.ts'
import { farShapes } from '../../game/fp/actors.ts'
import { createNightPrint } from '../../game/scene/print.ts'

const w = 320, h: number = P.rows
const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(w, h)
const camera = new T.PerspectiveCamera(P.fovDegrees, w/h, P.near, P.far)
const eyes = eyePairs(print.viewport, print.depth)
print.over.add(eyes.object)
const shapes = farShapes()
const stock = lookStock('breach')
const scene = new T.Scene(), park = new T.Group()
scene.add(park)
park.add(stock.atmosphere())

function put(name: AssetName, x: number, z: number, variant = 0) {
  const a = getAsset(name, assetSpec(name).size, variant, 'breach')
  a.root.position.set(x, 0, z)
  park.add(a.root)
  return a
}
for (const z of [-24, 0, 24]) put('ground.path', 0, z, 5)
const lamp = put('prop.lamp', -4.3, 3.6)
lamp.setPose('on', 0)
stock.setLights({ lamps: worldLights(lamp.root), time: 8, viewport: [w, h], ...P.lighting })

// One depth-tested pass. Keep the stock vertex snap up to the actual material swap.
// Red identifies visible skull display pixels for the count, then goes black too.
function mask(far: boolean, skull: boolean) {
  return new T.ShaderMaterial({
    vertexShader: stock.stock.vertexShader,
    uniforms: stock.stock.uniforms,
    defines: far ? {} : stock.stock.defines,
    side: far ? T.FrontSide : T.DoubleSide,
    fragmentShader: `varying vec4 ink;
      void main() {
        gl_FragColor = vec4(${skull ? 'float(abs(ink.w-' + tile.flushed + '.) < .5)' : '0.'},0.,0.,1.);
      }`,
  })
}
const masks = [false, true].map(far => ({ body: mask(far, false), skull: mask(far, true) }))

function box() {
  let left = w, right = -1, top = h, bottom = -1
  return {
    add(x: number, y: number) {
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    },
    size: () => right < 0 ? '—' : `${right-left+1}×${bottom-top+1}`,
  }
}

function expose(species: 'velociraptor' | 'dilophosaurus') {
  const name = `animal.${species}` as const
  const frame = document.createElement('canvas')
  frame.width = 3*w
  frame.height = 6*h
  const ctx = frame.getContext('2d', { willReadFrequently: true })!
  const rows = []
  for (const [i, distance] of [7, 15, 24].entries()) for (const [j, yaw] of [0, 45, 90].entries()) {
    const actor = getAsset(name, assetSpec(name).size, 0, 'breach')
    const { root } = actor
    root.rotation.y = yaw * Math.PI / 180
    root.userData.stance = 0
    actor.setPose('warn', 0)
    scene.add(root)
    camera.position.set(0, 1.65, distance)
    shapes.place({ key: species, asset: name, at: root.position, facing: root.rotation.y,
      scale: 1, clip: 'warn', clipTime: 0, length: null, tint: 'none' }, actor, camera.position, true)
    eyes.set(yaw <= EYES.facingDegrees ? [animalGaze(name, root, false)] : [])
    print.render(scene, camera)
    const x = j*w, y = i*h
    ctx.drawImage(renderer.domElement, x, y)
    const lit = ctx.getImageData(x, y, w, h).data

    const skull = root.getObjectByName('skull') as T.Mesh
    const far = skull.material instanceof T.MeshBasicMaterial
    if (skull.material instanceof T.MeshBasicMaterial) skull.material.dispose()
    const ink = masks[Number(far)]!
    root.traverse(o => {
      if (o instanceof T.Mesh) o.material = o === skull ? ink.skull : ink.body
    })
    park.visible = false
    renderer.setClearColor(0xffffff)
    renderer.render(scene, camera)
    park.visible = true
    renderer.setClearColor(0)
    ctx.drawImage(renderer.domElement, x, y + 3*h)
    const outline = ctx.getImageData(x, y + 3*h, w, h)
    const all = box(), head = box()
    let red = 0, crownRed = 0
    for (let k = 0; k < w*h; k++) {
      const p = k*4
      if (outline.data[p+1]) continue
      const mark = outline.data[p]
      const r = lit[p]!
      if (r >= 49 && r >= 2*Math.max(lit[p+1]!, lit[p+2]!)) {
        red++
        if (mark) crownRed++
      }
      all.add(k%w, Math.floor(k/w))
      if (mark) head.add(k%w, Math.floor(k/w))
      outline.data[p] = 0
    }
    ctx.putImageData(outline, x, y + 3*h)
    rows.push({ distance, yaw, red, crownRed, display: head.size(), outline: all.size() })
    scene.remove(root)
    actor.dispose()
  }
  return { png: frame.toDataURL(), rows }
}

window.expose = expose
declare global { interface Window { expose: typeof expose } }
