import * as T from 'three'
import { fogGLSL, lampSlots } from './illumination.ts'
import { tile } from './ink.ts'
import { COMPANION } from '../../../core/data/breach.ts'
import { REACH, TRUCE } from '../../../core/data/animals.ts'
import { EYES, NIGHT_PRINT } from '../../../core/data/look.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { lookStock } from './press.ts'

type Species = keyof typeof EYES.assets
const localPins = new WeakMap<T.BufferGeometry, T.Vector3[]>()

// Both sides of a pin are rigid even where the neck is solved vertex by vertex.
function pins(head: T.Mesh) {
  const g = head.geometry
  let points = localPins.get(g)
  if (!points) {
    const p = g.getAttribute('position'),
      ink = g.getAttribute('paint')
    const v = new T.Vector3()
    points = [-1, 1].map((side) => {
      const centre = new T.Vector3()
      let n = 0
      for (let i = 0; i < p.count; i++) {
        if (ink.getW(i) !== tile.pin || p.getX(i) * side <= 0) continue
        centre.add(v.fromBufferAttribute(p, i))
        n++
      }
      if (!n) throw Error('An eye lost its pin')
      return centre.divideScalar(n)
    })
    localPins.set(g, points)
  }
  return points
}

export interface Gaze {
  left: T.Vector3
  right: T.Vector3
  /** Coming for you: amber. Otherwise watching you: teal. */
  marked: boolean
  /** Asleep or feeding, not yet risen: a dim pair (EYES.stillTone; lane/actors round seven, 05 rule 4). */
  still?: boolean
  /** A following hunter. Keep the actual pin slope and spacing. */
  watcher?: boolean
  woundSide?: number
}

/** Read after posing, before batching. Pass a positioned placeholder for
 * warnings in the 34–36 m gap where the game no longer submits geometry. */
export function animalGaze(name: Species, root: T.Object3D, marked = true): Gaze {
  const head = root.getObjectByName('skull') ?? root.getObjectByName('head')
  if (head instanceof T.Mesh) {
    const [a, b] = pins(head)
    head.updateWorldMatrix(true, false)
    return {
      left: a!.clone().applyMatrix4(head.matrixWorld),
      right: b!.clone().applyMatrix4(head.matrixWorld),
      marked,
    }
  }
  const [x, y, z, r] = EYES.assets[name].warn
  return {
    left: root.localToWorld(new T.Vector3(x - r, y, z)),
    right: root.localToWorld(new T.Vector3(x + r, y, z)),
    marked,
  }
}

/** Second fight only. Read AFTER posing, with the camera in world space.
 * Stagger the blink clock with a stable offset per animal. */
export function watcherGaze(
  name: 'animal.velociraptor' | 'animal.dilophosaurus', root: T.Object3D,
  eye: { x: number; y: number; z: number }, seconds: number,
): Gaze | null {
  const head = root.getObjectByName('skull')
  if (!(head instanceof T.Mesh) || !root.visible) return null
  const phase = seconds - 5.3 * Math.floor(seconds / 5.3)
  if (phase >= 3.2 && phase < 3.34) return null
  const toward = new T.Vector3(eye.x, eye.y, eye.z).sub(head.getWorldPosition(new T.Vector3()))
  const forward = head.getWorldDirection(new T.Vector3())
  if (forward.dot(toward.normalize()) < Math.cos(EYES.facingDegrees * Math.PI / 180)) return null
  const side = root.userData.woundSide
  return { ...animalGaze(name, root, false), watcher: true, woundSide: side === -1 || side === 1 ? side : 0 }
}

// At contact the rules measure from the pelvis. Keep the mouth on the near
// side of the lens. Ease in from the start of the rush so motion stays forward.
export function approachFace(asset: AssetInstance, name: Species, gap: number) {
  const relief: Partial<Record<Species, number>> = {
    'animal.velociraptor': 1.26,
    'animal.dilophosaurus': 2.95,
    'animal.triceratops': 3.92,
    'animal.apex': 6.3,
    'animal.diplodocus': 3.85,
  }
  const offset = relief[name] ?? 0
  const contact =
    name === 'animal.diplodocus'
      ? TRUCE.blunderMetres
      : name === 'animal.apex' || name === 'animal.triceratops'
        ? REACH.largeMetres
        : REACH.fodderMetres
  const start = COMPANION.shadowMetres
  asset.root.translateZ(-offset * asset.root.scale.z * T.MathUtils.clamp((start - gap) / (start - contact), 0, 1))
}

/** One batch in NightPrint.over, replacing the square glints. Depth is
 * tested at the real pin, before rounding or opening the minimum gap. */
export function eyePairs(viewport: T.Vector2, depth: T.Texture) {
  const g = new T.BufferGeometry()
  const shop = lookStock('breach')
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { ...shop.lightUniforms, viewport: { value: viewport }, depth: { value: depth } },
    vertexShader: `
      attribute vec3 halfGap;
      attribute float lid;
      uniform sampler2D depth;
      ${fogGLSL}
      uniform vec2 viewport;
      uniform vec4 lamps[${lampSlots}];
      varying vec3 iris;
      varying float side;
      varying float small;
      void main(){
        side=sign(lid);
        vec4 centre=modelViewMatrix*vec4(position,1.);
        vec4 delta=modelViewMatrix*vec4(halfGap,0.);
        vec4 view=centre+side*delta;
        vec4 c=projectionMatrix*centre;
        vec4 p=projectionMatrix*view;
        vec2 uv=.5+.5*p.xy/p.w;
        float d=texture2D(depth,uv).x;
        const float nearPlane=${NIGHT_PRINT.near.toFixed(4)},farPlane=${NIGHT_PRINT.far.toFixed(4)};
        float seen=nearPlane*farPlane/(farPlane-d*(farPlane-nearPlane));
        float r=length(halfGap);
        if(p.w<.1 || c.w<.1 || (d<1. && seen<p.w-max(.14,r*2.17))){
          gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;
        }
        vec2 px=viewport*(.5+.5*c.xy/c.w);
        float gap=abs(delta.x)*projectionMatrix[0][0]*viewport.x*.5/c.w;
        // lane/actors round seven (EYES.smallBelowPixels): a pair whose eyes are truly under that many pixels from its
        // middle is drawn as it is, an eye a pixel where each eye is, so a pack's pairs stay as far apart as its heads;
        // nearer, the drawn eye of three pixels or more.
        small=gap<${EYES.smallBelowPixels.toFixed(2)}?1.:0.;
        float width=small>.5?1.:clamp(floor(gap*.46),3.,11.);
        px.x+=side*(small>.5?max(gap,1.):max(gap,width*.5+1.));
        bool watcher=abs(lid)>3.5;
        if(watcher){
          px=uv*viewport;
          small=p.w<5.5?3.:2.;
          width=3.;
        }
        px=floor(px)+.5;
        gl_Position=vec4((px/viewport)*2.-1.,0.,1.);
        gl_PointSize=2.*floor(width*.5)+1.;
        vec2 spot=(px-.5*viewport)/viewport.y;
        float light=dp.eye.power*exp(-dot(spot,spot)*dp.eye.spread)*(1.-smoothstep(dp.eye.from,dp.eye.by,c.w))*3.;
        float red=0.;
        for(int i=0;i<${lampSlots};i++){
          float a=abs(lamps[i].w)*max(0.,1.-length(lamps[i].xyz-position)/dp.lamp.reach);
          if(lamps[i].w<0.)red+=a;else light+=a;
        }
        vec3 gold=abs(lid)>2.5?vec3(${EYES.stillTone.map((c) => c.toFixed(3)).join(',')}):abs(lid)>1.5?vec3(1.,.58,.13):vec3(.66,.94,.82);
        // lane/actors round two: a red light (a flare's, a station's signal) reddens a pair only so far (EYES.markedRedMax);
        // round seven: every tone keeps its hue, because the tone is what the player reads (still, risen, coming).
        vec3 pale=abs(lid)>2.5?vec3(${EYES.stillLit.map((c) => c.toFixed(3)).join(',')}):abs(lid)>1.5?vec3(1.,.94,.62):vec3(${EYES.lookLit.map((c) => c.toFixed(3)).join(',')});
        iris=mix(mix(gold,pale,min(.65,light*.15)),vec3(1.,.13,.035),min(${EYES.markedRedMax.toFixed(3)},.4*red));
        if(watcher) iris=abs(lid)>4.5?vec3(.63,.19,.05):vec3(1.,.83,.43);
      }`,
    fragmentShader: `
      varying vec3 iris;
      varying float side;
      varying float small;
      void main(){
        // One hot pixel at the pin, with a copper lower lid.
        if(small>1.5){
          vec2 at=floor(gl_PointCoord*3.);
          bool narrow=iris.g<.3;
          if(small>2.5 && !narrow){
            if(at.y==0. || (at.y==2. && at.x!=1.)) discard;
          }else if(at.x!=1. || at.y==0. || (narrow && at.y==2.)) discard;
          gl_FragColor=vec4(floor((at.y==1.?iris:vec3(.88,.36,.07))*31.+.5)/31.,1.);
          return;
        }
        // One pixel: the iris alone (its middle would be the slit).
        if(small>.5){gl_FragColor=vec4(floor(iris*31.+.5)/31.,1.);return;}
        vec2 p=(gl_PointCoord-.5)*2.;
        p.x*=side;
        p.y+=p.x*.30;
        if(abs(p.y)+.36*abs(p.x)>.74) discard;
        vec3 colour=abs(p.x)<.165 ? vec3(.02) : iris;
        if(length((p-vec2(.13,-.23))*vec2(1.2,1.))<.32) colour=vec3(1.,1.,.93);
        gl_FragColor=vec4(floor(colour*31.+.5)/31.,1.);
      }`,
  })
  const object = new T.Points(g, material)
  object.frustumCulled = false
  let capacity = 0
  const centre = new T.Vector3(),
    across = new T.Vector3()
  function set(pairs: readonly Gaze[]) {
    if (pairs.length > capacity) {
      capacity = Math.max(32, pairs.length * 2)
      for (const key of ['position', 'halfGap', 'lid']) {
        const size = key === 'lid' ? 1 : 3
        g.setAttribute(
          key,
          new T.BufferAttribute(new Float32Array(capacity * 2 * size), size).setUsage(T.DynamicDrawUsage),
        )
      }
    }
    object.visible = pairs.length > 0
    if (!pairs.length) return
    const p = g.getAttribute('position'),
      h = g.getAttribute('halfGap'),
      l = g.getAttribute('lid')
    let i = 0
    for (const pair of pairs) {
      centre.addVectors(pair.left, pair.right).multiplyScalar(0.5)
      across.subVectors(pair.right, pair.left).multiplyScalar(0.5)
      for (const side of [-1, 1]) {
        p.setXYZ(i, centre.x, centre.y, centre.z)
        h.setXYZ(i, across.x, across.y, across.z)
        l.setX(i++, side * (pair.watcher ? (side === pair.woundSide ? 5 : 4) : pair.still ? 3 : pair.marked ? 2 : 1))
      }
    }
    p.needsUpdate = h.needsUpdate = l.needsUpdate = true
    g.setDrawRange(0, i)
  }
  set([])
  return {
    object,
    set,
    dispose() {
      material.dispose()
      g.dispose()
    },
  }
}
