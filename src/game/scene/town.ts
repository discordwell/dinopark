/**
 * The town past its gate on the night's road to it (R355; SceneryView.town, FirstPersonView.town): its houses and walls in the night's own stock, each drawn while he can see so far;
 * and its lit windows, which are seen through the wet air long before the houses they are in: one drawing for all of them, each a pane between two shutters folded back, its light in the
 * mist round it. What throws light on the street is the frame's lamps (core/view/townView.ts).
 */
import * as T from 'three'
import type { TownScene, TownView } from '../../contract/view.ts'
import { TOWN_END, TOWN_HOUSES } from '../../core/data/townEnd.ts'
import { Cut, type V } from '../../assets/looks/brochure/ink.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { townHand } from '../../assets/looks/brochure/town/index.ts'
import { SAYS } from '../../assets/looks/brochure/illumination.ts'
import { stripGLSL } from '../horror/dark.ts'
import { wetGLSL } from '../horror/wetSkin.ts'

export interface TownPicture {
  readonly group: T.Group
  /** `far`: how far one sees now, metres; `over`: how far over the mist (FirstPersonView.over). */
  frame(view: TownView, eye: T.Vector3, far: number, over: number, seconds: number): void
  dispose(): void
}

/** How far round a pane its light stands in the mist, metres; and the pane is drawn no farther from the eye than this, on its own line of sight (it is seen where the drawn world ends). */
const HALO = 2.6
const HELD = { from: 17, over: 15 } as const

export function createTown(scene: TownScene, about: (s: number, side: number) => V): TownPicture {
  const press = lookStock('breach'), group = new T.Group()
  // A house does not go into the air before the last of what is drawn, as a tree does: past that its own shape stands behind it (`shapes`), and between the two it was gone for some ten metres.
  const stays = press.stock.clone()
  stays.uniforms = press.stock.uniforms
  stays.defines = { ...press.stock.defines, STAYS: 1 }
  group.name = 'look.town'
  const pieces: { readonly mesh: T.Object3D; readonly at: T.Vector3; readonly round: number }[] = []
  const add = (name: string, m: Cut, at: V, facing: number, round: number): T.Mesh => {
    const mesh = m.finish(false) as T.Mesh
    mesh.name = `patch:town:${name}`
    mesh.position.set(...at)
    mesh.rotation.y = facing
    group.add(mesh)
    pieces.push({ mesh, at: new T.Vector3(...at), round })
    return mesh
  }
  scene.houses.forEach((h, i) => {
    const m = new Cut(press), house = TOWN_HOUSES[h.make]!
    townHand.house(m, house, 2.2, i + 1)
    add(`house:${i}`, m, [h.at.x, h.at.y, h.at.z], h.facing, 8).material = stays
  })
  // Walls by the half dozen bays, so that what lies behind him is not drawn.
  for (let i = 0; i < scene.walls.length; i += 7) {
    const some = scene.walls.slice(i, i + 7), m = new Cut(press), mid = some[Math.floor(some.length / 2)]!.a
    some.forEach((w, k) => townHand.wall(m, [w.a.x - mid.x, w.a.y - mid.y, w.a.z - mid.z], [w.b.x - mid.x, w.b.y - mid.y, w.b.z - mid.z], TOWN_END.walls.high, TOWN_END.walls.thick, i + k))
    add(`wall:${i}`, m, [mid.x, mid.y, mid.z], 0, 12)
  }
  {
    const m = new Cut(press), [x, y, z] = about(40, 8)
    townHand.about(m, (s, side) => { const p = about(s, side); return [p[0] - x, p[1] - y, p[2] - z] })
    if (m.vertexCount > 0) add('about', m, [x, y, z], 0, 60)
  }
  // The door that can open: its leaf on its hinge, and what is seen through it.
  const h = scene.houses[scene.door.house]!, house = TOWN_HOUSES[h.make]!, d = house.door
  const own = new T.Group()
  own.position.set(h.at.x, h.at.y, h.at.z)
  own.rotation.y = h.facing
  const leafCut = new Cut(press), roomCut = new Cut(press)
  townHand.door(leafCut, house)
  townHand.passage(roomCut, house)
  const leaf = leafCut.finish(false) as T.Mesh, room = roomCut.finish(false) as T.Mesh
  leaf.position.set(d.x - d.w, d.y - d.h, house.half.z - 0.03)
  room.position.set(d.x, d.y - d.h, house.half.z - 0.06)
  own.add(leaf, room)
  group.add(own)
  pieces.push({ mesh: own, at: own.position.clone(), round: 8 })
  // The other houses' doors stand shut, one drawing for all.
  const shut = new Cut(press)
  scene.houses.forEach((o, i) => {
    if (i === scene.door.house) return
    const { door, half } = TOWN_HOUSES[o.make]!
    shut.at([o.at.x - h.at.x, o.at.y - h.at.y, o.at.z - h.at.z], o.facing, () => shut.at([door.x - door.w, door.y - door.h, half.z - 0.03], 0, () => townHand.door(shut, TOWN_HOUSES[o.make]!)))
  })
  add('doors', shut, [h.at.x, h.at.y, h.at.z], 0, 45)

  // ---- its houses from afar: walls and roofs, black before the land and the sky, the wet roofs a little less. Its lit windows are seen from the gate on, and hung in the dark with no house to them (outside look at 336, row 4).
  const shapes = farHouses(scene)
  group.add(shapes)

  // ---- its windows
  const position: number[] = [], pane: number[] = [], which: number[] = []
  scene.panes.forEach((p, i) => {
    const [x, y] = [2 * p.w + HALO, p.h + HALO]
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) { position.push(a * x, b * y, 0); pane.push(p.w, p.h); which.push(i) }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('pane', new T.Float32BufferAttribute(pane, 2))
  geometry.setAttribute('which', new T.Float32BufferAttribute(which, 1))
  const n = Math.max(1, scene.panes.length)
  const places = { value: scene.panes.map((p) => new T.Vector4(p.at.x, p.at.y, p.at.z, p.facing)) }, open = { value: new Float32Array(n) }, held = { value: 30 }, clock = { value: 0 }
  /** Drawn twice: the panes and their leaves, which the print must know the distance of (what is far is dulled by it), and then their light in the mist, which stands nowhere. */
  const materialOf = (halo: boolean): T.ShaderMaterial => new T.ShaderMaterial({
    side: T.DoubleSide, ...(halo ? { transparent: true, depthWrite: false, blending: T.AdditiveBlending } : {}),
    defines: halo ? { HALO: 1 } : {},
    uniforms: { ...lookStock('breach').lightUniforms, places, open, held, clock },
    vertexShader: `
      attribute vec2 pane; attribute float which;
      uniform vec4 places[${n}]; uniform float open[${n}], held;
      varying vec2 at, size; varying vec3 world; varying float age, away, own;
      void main() {
        int i=int(which+.5); vec4 p=places[i]; age=open[i]; own=which; size=pane;
        float s=sin(p.w), c=cos(p.w);
        at=position.xy;
        vec3 w=p.xyz+vec3(c*position.x+s*.06,position.y,-s*position.x+c*.06);
        // Seen on its own line of sight from where the drawn world ends.
        vec3 ray=p.xyz-cameraPosition; away=length(ray);
        float k=min(1.,held/away);
        w=cameraPosition+(w-cameraPosition)*k;
        world=w; gl_Position=age<0. ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader: `
      ${wetGLSL}
      uniform float clock;
      varying vec2 at, size; varying vec3 world; varying float age, away, own;
      float some(float n){ return fract(sin(n*12.9898+own*78.233)*43758.5453); }
      void main() {
        vec3 eye=normalize(world-cameraPosition), air=horizon(eye,clock)+dp.fog.colour;
        // Two leaves folded back: the light widens from the middle.
        float k=clamp(age/${TOWN_END.shutter.seconds.toFixed(2)},0.,1.), wide=size.x*k*(2.-k);
        // From far off it is never less than a few dots of the print: it is the one thing there is to see.
        float px=fwidth(at.x), least=1.9*px;
        vec2 q=abs(at)-vec2(max(wide,least*step(.01,k)),max(size.y,least));
        float in1=1.-smoothstep(-px,px,max(q.x,q.y));
        vec2 u=at/size;
        // A lamp somewhere within, a curtain half drawn on one side, the bars of the sash where they are wide enough to be seen.
        vec3 lamp=mix(vec3(1.,.62,.27),vec3(1.,.74,.42),some(1.));
        float glow=.62+.38*(1.-smoothstep(.1,1.5,length(u-vec2(some(2.)-.5,.35))));
        float drawn=some(3.)>.45 ? smoothstep(.1,.16,(some(4.)>.5?u.x:-u.x)-.12-.1*u.y) : 0.;
        glow*=1.-.45*drawn*(.8+.2*sin(at.x*38.));
        float bars=max(1.-smoothstep(.02,.035,abs(at.x)),1.-smoothstep(.02,.035,abs(at.y-size.y*.12)))*(1.-smoothstep(.02,.045,px));
        // Who opened it stands a moment and looks out.
        float who=own<1.5 ? smoothstep(1.,1.8,age)*(1.-smoothstep(9.,11.,age)) : 0., x=at.x-size.x*.12*sin(age*.4);
        // Head and shoulders over the sill; or, in a window down to the floor, standing in it.
        float up=at.y+size.y-(size.y>.8 ? .92 : 0.);
        float body=min(max(abs(x)-(.215-.155*smoothstep(.27,.45,up)),up-.54),length(vec2(x,(up-.62)*.86))-.112);
        glow*=1.-.93*who*(1.-smoothstep(-px,px,body));
        vec3 c=lamp*glow*(1.-.8*bars)*smoothstep(0.,.25,age)*1.15;
        // The leaves either side of it, lit along their inner edge.
        float beside=(1.-smoothstep(-px,px,abs(at.y)-size.y))*(1.-smoothstep(-px,px,abs(at.x)-size.x*(1.+k)))*(1.-in1);
        vec3 board=vec3(.052,.06,.055)+lamp*.10*exp(-3.*max(0.,abs(at.x)-size.x));
        // What the rain between makes of it: the farther, the duller the pane and the wider the light round it.
        float haze=1.-exp(-away/95.), out1=length(max(q,0.)), wet=.05+.26*haze;
        float round=exp(-out1*2.3)*.75+exp(-out1*.95)*.35;
        round*=smoothstep(0.,.8,(${HALO.toFixed(1)}-out1)/${HALO.toFixed(1)})*k;
        vec3 solid=mix(mix(board,c,in1),air,haze*.34);
        float a=max(in1,beside*(1.-smoothstep(26.,40.,away)));
        #ifdef HALO
          vec3 halo=lamp*round*wet*(1.-in1)*size.x*size.y*2.;
          gl_FragColor=vec4(screen(halo,.6),1.);
        #else
          if(a<.5) discard;
          gl_FragColor=vec4(screen(solid,.6),1.);
        #endif
      }`,
  })
  const windows = [false, true].map((halo) => {
    const mesh = new T.Mesh(geometry, materialOf(halo))
    mesh.name = halo ? 'patch:town:shine' : 'patch:town:windows'
    mesh.frustumCulled = false
    mesh.renderOrder = halo ? 3 : 0
    group.add(mesh)
    return mesh
  })
  return {
    group,
    frame(view, eye, far, over, seconds) {
      clock.value = seconds
      held.value = HELD.from + HELD.over * over
      let any = false
      view.panes.forEach((t, i) => { open.value[i] = t; any ||= t >= 0 })
      for (const w of windows) w.visible = any
      for (const { mesh, at, round } of pieces) mesh.visible = at.distanceTo(eye) - round < far
      const k = Math.max(0, Math.min(1, view.door / TOWN_END.door.seconds))
      room.visible = k > 0
      leaf.rotation.y = 1.75 * k * k * (3 - 2 * k)
    },
    dispose() {
      group.removeFromParent()
      group.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose() })
      for (const w of windows) (w.material as T.Material).dispose()
      stays.dispose()
    },
  }
}

/** Metres by which a house of the town is only its shape, and by which the air has taken what it takes of that. */
const SHAPE = { from: 26, whole: 33, air: [45, 150], most: 0.5 } as const

function farHouses(scene: TownScene): T.Mesh {
  const position: number[] = [], up: number[] = []
  for (const { make, at, facing } of scene.houses) {
    const { half: { x: hx, z: hz }, eaves, ridge } = TOWN_HOUSES[make]!, [c, s] = [Math.cos(facing), Math.sin(facing)]
    const p = (x: number, y: number, z: number): V => [at.x + x * c + z * s, at.y + y, at.z - x * s + z * c]
    const face = (roof: number, ...q: readonly V[]): void => { for (let i = 2; i < q.length; i++) for (const v of [q[0]!, q[i - 1]!, q[i]!]) { position.push(...v); up.push(roof) } }
    // Its ridge along the longer side; its foot a little in the ground.
    const long = hx >= hz, [a, b] = long ? [p(-hx, ridge, 0), p(hx, ridge, 0)] : [p(0, ridge, -hz), p(0, ridge, hz)], over = 0.25
    const ring = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([x, z]) => [p(x * hx, -0.6, z * hz), p(x * hx, eaves, z * hz), p(x * (hx + over), eaves - 0.1, z * (hz + over))] as const)
    ring.forEach(([low, high], i) => { const [low1, high1] = ring[(i + 1) % 4]!; face(0, low, low1, high1, high) })
    const [e0, e1, e2, e3] = ring.map((r) => r[2]) as [V, V, V, V]
    if (long) { face(1, e0, e1, b, a); face(1, e3, e2, b, a); face(0, e0, e3, a); face(0, e1, e2, b) } else { face(1, e0, e3, b, a); face(1, e1, e2, b, a); face(0, e0, e1, a); face(0, e3, e2, b) }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('roof', new T.Float32BufferAttribute(up, 1))
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...lookStock('breach').lightUniforms },
    vertexShader: `
      attribute float roof; varying vec3 world; varying float on;
      void main() {
        world=(modelMatrix*vec4(position,1.)).xyz; on=roof;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        // However far, before the end of what is drawn and behind all else that is.
        gl_Position.z=min(gl_Position.z,gl_Position.w*.99982);
      }`,
    fragmentShader: `
      ${wetGLSL}
      ${stripGLSL}
      varying vec3 world; varying float on;
      void main() {
        vec3 eye=normalize(world-cameraPosition), air=stripAt(eye);
        float away=distance(world,cameraPosition);
        if(away<mix(${SHAPE.from.toFixed(1)},${SHAPE.whole.toFixed(1)},bayer())) discard;
        vec3 ink=mix(vec3(.004,.006,.008),air*.34,on);
        gl_FragColor=vec4(screen(mix(ink,air*.55,${SHAPE.most.toFixed(2)}*smoothstep(${SHAPE.air[0].toFixed(1)},${SHAPE.air[1].toFixed(1)},away)),.5),${SAYS.far});
      }`,
  }))
  mesh.name = 'patch:town:shapes'
  mesh.frustumCulled = false
  return mesh
}
