// The page tools/look/night-bodies.ts opens: the night's own bodies (src/game/horror) over the day's rigs, evenly lit in their
// bare colours, to look a shape and a pose over. Served by the tool's own Vite; it is no page of the game's build.
import * as T from 'three'
import { getAsset } from '../../src/assets/registry.ts'
import '../../src/assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../src/contract/asset-names.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import { makeHorror } from '../../src/game/horror/index.ts'

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
document.body.append(renderer.domElement)
const bare = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    attribute vec4 flesh; attribute float mark; varying vec3 vCoat, vWorld; varying float vMark;
    void main(){ vCoat=flesh.rgb; vMark=max(0.,mark); vec3 objectNormal=normal; vec3 transformed=position;
      #include <skinbase_vertex>
      #include <skinning_vertex>
      vec4 w=modelMatrix*vec4(transformed,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
    varying vec3 vCoat, vWorld; varying float vMark;
    void main(){ vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld))); if(dot(n,cameraPosition-vWorld)<0.) n=-n;
      vec3 c=mix(vCoat,vec3(.62,.2,.1),.5*vMark); gl_FragColor=vec4(c*(.5+1.5*max(0.,dot(n,normalize(vec3(.4,.9,.5))))+.35*max(0.,dot(n,normalize(vec3(-.8,.1,.3))))),1.); }`,
})

export interface Shot { readonly asset: AssetName; readonly clip: string; readonly at: number; readonly turn: number; readonly speed?: number; readonly metres?: number; readonly you?: number; readonly size: number; readonly does?: string }
/** One body, `turn` radians round, `at` seconds into its clip after two seconds of it, `speed` metres a second ahead. */
function shoot(s: Shot): string {
  renderer.setSize(s.size, Math.round(s.size * 0.62), false)
  const camera = new T.PerspectiveCamera(30, 1 / 0.62, 0.1, 200)
  const root = new T.Group()
  const horror = makeHorror({ camera, root, viewport: new T.Vector2(320, 180), still: [], scenery: {} })
  const spec = assetSpec(s.asset)
  const a = getAsset(s.asset, spec.size, 0, 'breach')
  root.add(a.root)
  const length = spec.size[2]
  const height = spec.size[1]
  const away = s.metres ?? Math.max(length, height * 1.6) * 1.95
  const you = s.you ?? 18
  const seconds = 3 + s.at
  for (let i = 0; i <= seconds * 30; i++) {
    const now = i / 30
    const z = (s.speed ?? 0) * (now - seconds)
    camera.position.set(Math.sin(s.turn) * 0.5 + you * Math.sin(s.turn), 1.65, you * Math.cos(s.turn))
    camera.updateMatrixWorld(true)
    const e = { key: 'actor:1', asset: s.asset, at: { x: 0, y: 0, z }, facing: 0, clip: s.clip, clipTime: now % a.clipLength(s.clip as never), scale: 1, length: null, tint: 'none' } as unknown as EntityView
    a.root.visible = true
    a.root.position.set(0, 0, z)
    a.setPose(s.clip as never, e.clipTime)
    const view = { camera: { at: camera.position, yaw: 0, pitch: 0 }, entities: [], lamps: [], glints: [], ...(s.does === undefined ? {} : { prowls: { 'actor:1': s.does } }), rain: false, hud: {}, sounds: [], moments: [] } as unknown as FirstPersonView
    horror.begin(view, now)
    if (i > seconds * 30 - 60 || i % 3 === 0) horror.animal(e, a)
  }
  const scene = new T.Scene()
  scene.background = new T.Color(0x6a7472)
  const floor = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshBasicMaterial({ color: 0x545d5a }))
  floor.rotation.x = -Math.PI / 2
  scene.add(floor, root)
  root.traverse((o) => {
    const m = o as T.Mesh
    if (m.isMesh && m.geometry.hasAttribute('flesh')) m.material = bare
    else if (m.isMesh && !m.geometry.hasAttribute('paint')) m.visible = false
  })
  camera.position.set(Math.sin(s.turn) * away, height * 0.62, Math.cos(s.turn) * away)
  camera.lookAt(0, height * 0.42, 0)
  camera.updateMatrixWorld(true)
  renderer.render(scene, camera)
  const url = renderer.domElement.toDataURL('image/png')
  const triangles = renderer.info.render.triangles
  horror.dispose()
  a.dispose()
  ;(window as unknown as { __triangles: number }).__triangles = triangles - 2
  return url
}
;(window as unknown as { __bodies: { shoot: typeof shoot } }).__bodies = { shoot }
