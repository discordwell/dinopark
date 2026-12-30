/**
 * A second picture under the first: what lies below the ground (R465, "Show tunnels"). The ordinary picture is drawn as ever, with its own smooth edges. Then what is below is drawn by itself,
 * solid and at its true depth, and laid over it, which looks the same as if all that is above were half seen through. No material is touched and nothing is put in
 * another order; while it is off nothing is drawn and nothing is kept.
 */
import { AddEquation, Color, CustomBlending, DstColorFactor, Mesh, OneFactor, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type Object3D, type WebGLRenderer } from 'three'

export interface Below {
  /** What is there, in the metres of the scene it lies under. */
  readonly scene: Scene
  /** 0: not there; 1: all of it. */
  strength: number
  /** What of the ordinary picture keeps its full strength: signs and numbers. */
  full: readonly Object3D[]
  /** What one sees through the ground where nothing is, and how much of the picture that is: about half. */
  readonly earth: Color
  through: number
  /** How many times as bright the ordinary picture is under it, 1 to 2: more than 1 where the hour leaves it too dark to be read through the earth. */
  lift: number
}
/** How much of the picture something below is: solid, with a breath of what stands over it. */
const SOLID = 0.86
/** A layer nothing else is on: what is drawn once more, over it. */
const AGAIN = 29

export function createBelowPicture(renderer: WebGLRenderer): { lay(below: Below, scene: Scene, camera: Camera): void; drop(): void } {
  let target: WebGLRenderTarget | null = null
  const size = new Vector2(), cleared = new Color(), lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new Scene()
  const laid = new ShaderMaterial({
    uniforms: { picture: { value: null }, much: { value: 0 }, through: { value: 0 }, earth: { value: new Color() } },
    vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
    // Its inks are written as they are seen (looks/brochure/press.ts), and are laid on as they are.
    fragmentShader: `uniform sampler2D picture;uniform float much,through;uniform vec3 earth;varying vec2 at;void main(){vec4 p=texture2D(picture,at);gl_FragColor=vec4(p.rgb+earth*(1.-p.a),much*mix(through,${SOLID.toFixed(2)},p.a));}`,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), laid)
  /** What is there, times 1 and so much more. */
  const lifts = new ShaderMaterial({
    uniforms: { more: { value: 0 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform float more;void main(){gl_FragColor=vec4(vec3(more),0.);}',
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstColorFactor, blendDst: OneFactor,
  })
  const light = new Mesh(quad.geometry, lifts)
  light.renderOrder = -1
  for (const m of [light, quad]) { m.frustumCulled = false; sheet.add(m) }
  return {
    lay(below, scene, camera) {
      // As many dots as the picture it lies under has now: a slow computer is given fewer (even/levers.ts).
      renderer.getDrawingBufferSize(size)
      if (!target) target = new WebGLRenderTarget(size.x, size.y, { samples: 4, stencilBuffer: false })
      else if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y)
      const { autoClear } = renderer, was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, { background } = scene, mask = camera.layers.mask
      renderer.shadowMap.autoUpdate = false
      const alpha = renderer.getClearAlpha()
      renderer.getClearColor(cleared)
      renderer.setRenderTarget(target)
      renderer.setClearColor(0x000000, 0)
      renderer.render(below.scene, camera)
      renderer.setClearColor(cleared, alpha)
      renderer.setRenderTarget(was)
      laid.uniforms.picture!.value = target.texture
      laid.uniforms.much!.value = below.strength
      laid.uniforms.through!.value = below.through
      lifts.uniforms.more!.value = (below.lift - 1) * below.strength
      light.visible = below.lift > 1
      // As it is seen: the inks are written so.
      ;(laid.uniforms.earth!.value as Color).copy(below.earth).convertLinearToSRGB()
      renderer.autoClear = false
      renderer.render(sheet, lens)
      if (below.full.length) {
        // A scene with a colour behind it is wiped whatever is asked. What is before a sign still hides it: the depths are the ordinary picture's.
        scene.background = null
        const on: Object3D[] = []
        for (const o of below.full) o.traverseVisible((p) => { if (!p.layers.isEnabled(AGAIN)) { p.layers.enable(AGAIN); on.push(p) } })
        const moves = scene.matrixWorldAutoUpdate
        scene.matrixWorldAutoUpdate = false
        camera.layers.set(AGAIN)
        renderer.render(scene, camera)
        camera.layers.mask = mask
        scene.matrixWorldAutoUpdate = moves
        for (const p of on) p.layers.disable(AGAIN)
        scene.background = background
      }
      renderer.autoClear = autoClear
      renderer.shadowMap.autoUpdate = shadows
    },
    drop() { target?.dispose(); target = null },
  }
}
