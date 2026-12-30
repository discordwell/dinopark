import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Camera } from 'three'
import { compiled } from './compiled.ts'
import { byProgram } from './order.ts'
import { createBelowPicture, type Below } from './below.ts'
import { evenly } from './even/evenly.ts'
import { ratioOf } from './even/levers.ts'
import { drawsBySize, type BySize } from './form/bySize.ts'

export const SKY = 0xa9c8e8
const SUN_DIRECTION = new Vector3(-0.45, 0.8, 0.4).normalize()

/**
 * A screen's own way of putting the frame on the canvas (the breach's night print): it sizes the
 * drawing buffer for a window of `width` x `height` CSS pixels and draws each frame.
 */
export interface Print {
  fit(width: number, height: number): void
  render(scene: Scene, camera: PerspectiveCamera): void
  /** The programs it will draw `scene` with, linked by the card while the page goes on; resolves when they are. */
  compile?(scene: Scene, camera: PerspectiveCamera): Promise<unknown>
}

export interface Stage {
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
  /** Points the sun's shadows at a ground area of `radius` metres around the origin. */
  lightArea(radius: number): void
  /** Draws through `view` instead of `camera` (the builder's orthographic lens) until given null. */
  useCamera(view: Camera | null): void
  /** Hands the drawing of every frame to `print` until it is given back with null. */
  setPrint(print: Print | null): void
  /** What lies below the ground is laid under every picture from now on (below.ts), as strong as it says; null: nothing is. */
  setBelow(below: Below | null): void
  render(): void
  /** Draws the ordinary picture alone, for what the page keeps of it, and then what is to be seen again. */
  plainly(take: () => void): void
  /** What stands in the scene is drawn in the form its size on the screen asks for, where that is on (even/evenly.ts). */
  readonly forms: BySize
  /** What `render` would draw now is made ready on the card without the page waiting for it. */
  readied(): Promise<unknown>
}

/** A full-window renderer with the park's daylight: a fixed sun that casts shadows and a sky light. */
export function createStage(): Stage {
  // A stencil buffer for the builder's projected shadows, which mark each patch of ground once.
  const renderer = new WebGLRenderer({ antialias: true, stencil: true })
  renderer.shadowMap.enabled = true
  renderer.setOpaqueSort(byProgram)
  document.body.append(renderer.domElement)
  // Right-click on the view is not the browser's: no menu over the park or the night.
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault())

  const scene = new Scene()
  scene.background = new Color(SKY)
  const forms = drawsBySize(scene)
  evenly.asksForms(() => forms.ready())
  const sun = new DirectionalLight(0xfff2dd, 2.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  scene.add(sun, new HemisphereLight(0xdcebff, 0x6b5a3e, 1.2))

  const camera = new PerspectiveCamera(35, 1, 0.05, 2000)
  let print: Print | null = null, below: Below | null = null
  const under = createBelowPicture(renderer)
  const fit = () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    if (print) return print.fit(window.innerWidth, window.innerHeight)
    // Read again on every resize, which browser zoom also fires; and when this computer turns out to have more or less to draw with.
    renderer.setPixelRatio(ratioOf(window.devicePixelRatio, evenly.dots()))
    renderer.setSize(window.innerWidth, window.innerHeight)
  }
  fit()
  window.addEventListener('resize', fit)
  // Only the dots of a picture that has any to give up: the night's is of one height, and the browser would clear it for nothing.
  evenly.onDots(() => { if (!print) fit() })

  const lightArea = (radius: number) => {
    sun.position.copy(SUN_DIRECTION).multiplyScalar(radius * 3)
    const shadow = sun.shadow.camera
    shadow.left = shadow.bottom = -radius
    shadow.right = shadow.top = radius
    shadow.near = radius * 0.5
    shadow.far = radius * 6
    shadow.updateProjectionMatrix()
  }
  lightArea(10)

  let view: Camera | null = null
  return {
    renderer,
    scene,
    camera,
    forms,
    lightArea,
    useCamera: (next) => {
      view = next
    },
    setPrint(next) {
      print = next
      fit()
    },
    setBelow(next) {
      if (!next || next.strength === 0) under.drop()
      below = next
    },
    // The breach's print draws through the walking camera; the builder's lens draws plainly.
    render() {
      if (print) return print.render(scene, camera)
      forms.on = evenly.form()
      forms.per = evenly.per()
      renderer.render(scene, view ?? camera)
      if (below && below.strength > 0) under.lay(below, scene, view ?? camera)
    },
    plainly(take) {
      const was = below
      below = null
      this.render()
      take()
      below = was
      if (was) this.render()
    },
    readied: () => (print ? (print.compile?.(scene, camera) ?? Promise.resolve()) : compiled(renderer, scene, view ?? camera)),
  }
}
