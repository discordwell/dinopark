/**
 * The name the player gave an animal, on the plate of its pen (R257): a brass plate over the board at its viewing deck, read from a few
 * steps off, and a larger one hung under the lintel of its gate, read from the walk. The board itself says the kind, as by day. The
 * names are the printed map's (`ParkPaper`), so what the paper calls a pen is what stands on it. Nothing lights them: they are read
 * by your own light, a lamp's, or not. In the keepers' rooms and tunnels the same plate hangs over its door, on its signs and at its ladder (NameSpot), and beside it the animal
 * itself, as the printed map draws it (R381; playtest day-3, 239: "Rook is purple on the map, green on his door", and 254: he took a kind's picture for another's twice).
 */
import * as T from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import type { ParkPaper } from '../../contract/paper.ts'
import type { EntityView, NameSpot } from '../../contract/view.ts'
import { SPECIES_IDS } from '../../core/data/species.ts'
import { drawPlate, nthOfKind } from '../paper/brochure/animal.ts'
import { drawAhead, type Pictures } from '../paper/pictures.ts'
import { wetGLSL } from './wetSkin.ts'

/** Metres: how a plate stands on each kind of thing, from its foot, turned with it; `lean`, as the board leans. */
const ON = {
  board: { width: 1.7, height: 0.36, up: 1.55, out: 0.02, lean: 0.22, both: true },
  gate: { width: 3.3, height: 0.7, up: 4.3, out: 0.36, lean: 0, both: true },
} as const
/** A viewing deck's board stands within this of the deck the map prints. */
const BOARD_METRES = 14

/** Which plate goes where: a pen with a name, its deck's board and its gate. */
export function plateSpots(still: readonly EntityView[], pens: ParkPaper['pens']): { readonly name: string; readonly on: keyof typeof ON; readonly by: EntityView }[] {
  const boards = still.filter((e) => e.asset === 'prop.sign.exhibit')
  return pens.flatMap((pen) => {
    if (pen.kind !== 'pen' || pen.name === null) return []
    const { name, front } = pen
    const gate = still.find((e) => e.key === `pen:${pen.id}:gate`)
    const far = (e: EntityView): number => (front === null ? Infinity : Math.hypot(e.at.x - front.at.x, e.at.z - front.at.z))
    // Two decks may stand back to back: the board that is this pen's names its kind.
    const board = boards.filter((e) => far(e) < BOARD_METRES && e.variant === SPECIES_IDS.indexOf(pen.species) + 1).sort((a, b) => far(a) - far(b))[0]
    return [...(board ? [{ name, on: 'board' as const, by: board }] : []), ...(gate ? [{ name, on: 'gate' as const, by: gate }] : [])]
  })
}

/** One plate's face: the name cut into brass, blackened where the letters are, two screws. */
function face(name: string, wide: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.height = 64
  canvas.width = Math.round(64 * wide)
  const c = canvas.getContext('2d')!
  const [w, h] = [canvas.width, canvas.height]
  c.fillStyle = '#2a2417'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#8d7a4c'
  c.fillRect(3, 3, w - 6, h - 6)
  // Tarnish and scratches, the same every time for the same name.
  let n = [...name].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) >>> 0, 7)
  const dice = (): number => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 26; i++) {
    c.fillStyle = `rgba(${i % 3 ? '38,44,38' : '168,150,104'},${(0.08 + 0.16 * dice()).toFixed(3)})`
    c.fillRect(dice() * w, dice() * h, 4 + dice() * 40, 1 + dice() * 5)
  }
  c.fillStyle = '#241d10'
  for (const x of [9, w - 9]) c.fillRect(x - 2, h / 2 - 2, 4, 4)
  c.font = 'bold 44px "DejaVu Sans", Verdana, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#17120a'
  c.fillText(name, w / 2, h / 2 + 2, w - 34)
  c.lineWidth = 1.5
  c.strokeStyle = '#17120a'
  c.strokeText(name, w / 2, h / 2 + 2, w - 34)
  return canvas
}

/** The board over a hall's door (R371): the name as the map prints it, dark on cream enamel, and under it the kind; lit from its lamp or not. */
function enamel({ name, kind }: NonNullable<NameSpot['door']>, wide: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.height = 128
  canvas.width = Math.round(128 * wide)
  const c = canvas.getContext('2d')!, [w, h] = [canvas.width, canvas.height]
  c.fillStyle = '#ece0b8'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#1d2a2a'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const put = (text: string, size: number, y: number): void => { c.font = `900 ${size}px "Arial Black", "DejaVu Sans", Verdana, sans-serif`; c.fillText(text, w / 2, y, w - 14) }
  if (kind === null) put(name, 78, h / 2 + 4)
  else { put(name, 76, 45); put(kind, 38, 104) }
  return canvas
}

export interface NamePlates {
  readonly object: T.Object3D
  dispose(): void
}

export function namePlates(still: readonly EntityView[], pens: ParkPaper['pens'], below: readonly NameSpot[] = [], renderer?: T.WebGLRenderer): NamePlates {
  const object = new T.Group()
  object.name = 'name plates'
  const shop = lookStock('breach')
  const made: { dispose(): void }[] = []
  const sheet = new T.PlaneGeometry(1, 1)
  made.push(sheet)
  const metal = new Map<string, T.ShaderMaterial>()
  const brassOf = (name: string, wide: number, door?: NameSpot['door']): T.ShaderMaterial =>
    plateOf(`${name} ${wide.toFixed(1)}${door === undefined ? '' : ` ${door.kind} ${door.home}`}`, door === undefined || door.home === null ? 0 : door.home ? 1 : -1, () => (door === undefined ? face(name, wide) : enamel(door, wide)))
  /** A sheet of metal with `drawn` on it: under the night's lamps (0), under one of its own (1), or by the hall's (-1; a picture's colours are seen there all the same, -2). Made once for each `key`. */
  const plateOf = (key: string, lit: number, drawn: () => HTMLCanvasElement): T.ShaderMaterial => {
    const known = metal.get(key)
    if (known !== undefined) return known
    const map = new T.CanvasTexture(drawn())
    map.colorSpace = T.NoColorSpace
    map.generateMipmaps = true
    map.minFilter = T.LinearMipmapLinearFilter
    const material = new T.ShaderMaterial({
      uniforms: { ...shop.lightUniforms, face: { value: map }, lit: { value: lit } },
      vertexShader: `
        varying vec3 world, norm; varying vec2 at;
        void main() { vec4 w=modelMatrix*vec4(position,1.); world=w.xyz; norm=normalize(mat3(modelMatrix)*normal); at=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        ${wetGLSL}
        uniform sampler2D face; uniform float lit; varying vec3 world, norm; varying vec2 at;
        void main() {
          vec3 ray=world-cameraPosition; float r=length(ray); if(r>=dp.fog.far) discard;
          vec3 eye=ray/r, n=normalize(norm), c, glow, bounce; vec2 spot; float colour, light, torch;
          vec3 brass=texture2D(face,at,-.6).rgb;
          wetHide(brass,vec4(0.),.55,n,world,eye,r,.5,c,glow,spot,colour,light,bounce,torch);
          // A door's board: under its own lamp, or with none, by the hall's.
          if(lit>0.) c=max(c,brass*.92*dp.current);
          // R381: an animal's own picture over a dark door is still told by its colours.
          if(lit<-1.5) c=max(c*.55,brass*.2*dp.current);
          else if(lit<0.) c*=.34;
          gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),1.);
        }`,
    })
    made.push(map, material)
    metal.set(key, material)
    return material
  }
  for (const { name, on, by } of plateSpots(still, pens)) {
    const { width, height, up, out, lean, both } = ON[on]
    const material = brassOf(name, width / height)
    const at = new T.Group()
    at.position.set(by.at.x, by.at.y, by.at.z)
    at.rotation.y = by.facing
    for (const turn of both ? [0, Math.PI] : [0]) {
      const plate = new T.Mesh(sheet, material)
      plate.rotation.set(-lean, turn, 0, 'YXZ')
      plate.position.set(Math.sin(turn) * out, up, Math.cos(turn) * out)
      plate.scale.set(width, height, 1)
      at.add(plate)
    }
    object.add(at)
  }
  const hang = ({ at, facing, width, height }: NameSpot, material: T.ShaderMaterial): void => {
    const plate = new T.Mesh(sheet, material)
    plate.position.set(at.x, at.y, at.z)
    plate.rotation.y = facing
    plate.scale.set(width, height, 1)
    object.add(plate)
  }
  for (const spot of below) {
    const name = spot.animal !== undefined ? '' : spot.door?.name ?? pens.find((p) => p.id === spot.pen)?.name
    if (name != null && name !== '') hang(spot, brassOf(name, spot.width / spot.height, spot.door))
  }
  // R381: the animals themselves, over the kinds' plates, once their pictures are drawn, one between two frames.
  let gone = false
  const beasts = below.filter((s) => s.animal !== undefined), whose = pens.filter((p) => beasts.some((s) => s.pen === p.id))
  if (renderer !== undefined && beasts.length > 0) {
    const faceOf = (pen: ParkPaper['pens'][number] | null, pictures: Pictures): HTMLCanvasElement => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 192
      drawPlate(canvas.getContext('2d')!, pictures, pen, pen === null ? null : nthOfKind(pens, pen))
      return canvas
    }
    void drawAhead(renderer, (blank) => whose.forEach((p) => void faceOf(p, blank)), () => new Promise((done) => setTimeout(done, 30))).then((pictures) => {
      if (gone) return
      for (const spot of beasts) hang(spot, plateOf(`beast ${spot.pen} ${spot.animal!.lit}`, spot.animal!.lit ? 1 : -2, () => faceOf(whose.find((p) => p.id === spot.pen) ?? null, pictures)))
    })
  }
  return {
    object,
    dispose() {
      gone = true
      object.removeFromParent()
      for (const m of made) m.dispose()
    },
  }
}
