import { bunting } from './bunting.ts'
import { roofBy, squall } from './rain.ts'
import * as T from 'three'
import type { HorrorLook, HorrorStage } from './look.ts'
import { NIGHT_PRINT, SAVE_LIGHT } from '../../core/data/look.ts'
import { MOON } from '../../core/data/moon.ts'
import { SCOPE } from '../../core/data/scope.ts'
import { SCOPE_EDGE } from '../fp/eye.ts'
import { LAMP } from '../../core/data/ownHands.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { nightDefaults } from '../../assets/looks/brochure/illumination.ts'
import { LAND_LOOK } from '../../core/data/land.ts'
import { grateGLSL, grateUniforms } from '../scene/throughGrates.ts'
import { BEARINGS, darkGLSL, darkHeadGLSL, glowsAt, laneAt, layOf } from './dark.ts'
import { CALM, calmGLSL } from './calm.ts'
import { earth, earthGLSL, type Earth } from './earth.ts'
import { HATCH_OPEN } from '../../core/data/roomArt.ts'

interface Shadows {
  readonly ground: Earth
  clear(): void
  /** Its shadow under it, half so wide and so long; `thrown`: half the length of one that lightning or the moon throws from it, metres, which way (as an entity's facing), and how wide to each side it is at the least. */
  shade(root: T.Object3D, width: number, length: number, thrown?: { readonly half: number; readonly way: number; readonly wide: number }): void
}

/** R416: out of doors the last pass lays the air (dark.ts); what is seen from the opening's door has it as it was. */
const AIR = { bank: 0.32, colour: [0.003, 0.006, 0.009] } as const
/** `was`: as it was; `sky`: how bright lightning stands (FirstPersonView.sky), which the far air takes. */
const airAt = (was: boolean, sky: number): { readonly bank: number; readonly colour: [number, number, number] } => ({ bank: was ? AIR.bank : 0, colour: [0, 1, 2].map((i) => (was ? AIR.colour[i]! : 0) + BOLT.air[i]! * sky) as [number, number, number] })
const atTheDoor = ({ opening }: Pick<FirstPersonView, 'opening'>): boolean => opening?.beat === 'door' || opening?.beat === 'tunnel'
const EYE = { power: 0.61, inside: 0.19, spread: 11, from: 1, by: 13, widens: 5 } as const
/** R381: how far the hand lamp he has found burns this frame, 0 to 1: its wire takes a moment to come up, and a shorter one to die. */
export const lampOf = ({ hands }: Pick<FirstPersonView, 'hands'>): number => (hands?.lamp === undefined ? 0 : hands.lamp.on ? Math.min(1, 0.3 + hands.lamp.seconds / 0.16) : Math.max(0, 1 - hands.lamp.seconds / 0.12))
/** R402, lightning over the high land at its brightest: what it adds to the light that lies on everything and to the light from above that gives the ground its shape, and to the air far off. The ground is to be pale under it and whoever walks there dark. */
export const BOLT = { ambient: 0.16, lambert: 0.62, air: [0.05, 0.075, 0.095], /** The haze begins so much farther out while it stands, metres: it had climbed to black by 85. */ clears: 75, /** No shadow it throws is narrower than this to each side, metres; half its length to the height of what throws it; and how far from straight across his look towards him it lies, radians, so that those of two side by side are two. */ wide: 1.6, long: 2.8, toHim: 0.5 } as const
/** In so many steps the eye's way through a grate's light is gone. */
const SHAFT_STEPS = 9
/** So many shadows lie on the ground at once: a night's hunters, by lightning. */
const SHADES = 14
/** The light every eye carries (`own`), a shot's flash on it, and the lamp's beam over it at `k` (LAMP.beam): no light more, but that one narrower, stronger and farther. */
function carried(own: { readonly power: number; readonly spread: number; readonly by: number }, flash: number, k: number) {
  const B = LAMP.beam, mix = (a: number, b: number): number => a + (b - a) * k
  return { power: Math.max(own.power + 2.2 * flash, mix(own.power, B.power)), spread: mix(own.spread, B.spread) - 6 * flash, from: mix(EYE.from, B.from), by: Math.max(mix(own.by, B.by), own.by + 6 * flash), widens: mix(EYE.widens, 1.5) }
}

export function storm(stage: HorrorStage): Shadows & Pick<HorrorLook, 'lamps' | 'light' | 'grade' | 'frame' | 'dispose'> {
  const { lightUniforms: u } = lookStock('breach')
  // The print stock is shared across visits, including nights without this look.
  const initialLight = structuredClone(u.dp.value)
  const span = { value: 1 }
  // At the wheel the player is outdoors, still looking into the tunnel.
  const passage = { value: false }
  /** R444: a calm night, visited (calm.ts). */
  const calm = stage.scenery.calm === true, quiet = { value: calm ? 1 : 0 }, moonHigh = calm ? CALM.high : MOON.high
  // Nothing has torn his banners there: they hang as they are printed.
  const cloth = calm ? null : bunting(stage.root)
  const ground = earth(stage.scenery)
  const landed = stage.scenery.land !== undefined
  const lay = layOf(stage.scenery, ground.heights), glows = { value: new Float32Array(BEARINGS) }, clock = { value: 0 }, lane = { value: new T.Vector2() }
  /** R424: the night's one tear in the cloud (FirstPersonView.moon). */
  const moonAt = { value: new T.Vector3() }, moonTo = { value: new T.Vector3() }
  let drawn = false
  const { drops, feet, thins, shelter } = squall(ground)
  stage.root.add(drops)
  const indoors = { value: false }
  const buried = { value: false }
  /** His eye at a telescope: how far its picture has opened, 0 to 1 (FirstPersonView.scope). */
  const glass = { value: 0 }
  /** The shaft open before you (a hatch with its lid up), and how wide round its middle no ground lies; none: 0. */
  const well = { value: new T.Vector3() }
  const rainClock = { value: 0 }
  /** How far the eye is over the mist (FirstPersonView.over). */
  const over = { value: 0 }
  /** How bright lightning stands over the land (FirstPersonView.sky). */
  const bolt = { value: 0 }
  const basis = { value: new T.Matrix3() }
  const origin = { value: new T.Vector3() }
  const shadows = { value: Array.from({ length: SHADES }, () => new T.Vector4()) }
  const widths = { value: new Float32Array(SHADES) }
  const count = { value: 0 }
  /** How far his hand lamp burns (lampOf). */
  const lantern = { value: 0 }
  /** 1 for each lamp whose glass a player gave a colour (Light, the last of it). */
  const dyed = { value: new Float32Array(16) }
  return {
    ground,
    clear() {
      count.value = 0
    },
    shade(root, width, length, thrown) {
      if (count.value >= SHADES) return
      // R402: by lightning, which stands low over the land, the shadow lies all to one side, several times as long as whoever throws it is high: from up there one counts those and not the bodies.
      let { x, z } = root.position, angle = root.rotation.y
      if (thrown !== undefined) {
        x += Math.sin(thrown.way) * thrown.half
        z += Math.cos(thrown.way) * thrown.half
        length = thrown.half + length * 0.5
        // From fifty metres off anything narrower is less than a row of the picture.
        width = Math.max(width, thrown.wide)
        angle = thrown.way
      }
      shadows.value[count.value]!.set(x, z, Math.sin(angle) / length, Math.cos(angle) / length)
      widths.value[count.value++] = 1 / width
    },
    // Fixtures are sorted by distance. Beyond the fog and the edge of
    // the largest pool there is no spill to integrate, even on the path.
    lamps(lights, { interior, view }) {
      const { x, y, z } = stage.camera.position
      const reach = interior ? 33 : 41 + NIGHT_PRINT.overMetres * (view.over ?? 0)
      let n = lights.length
      while (n > 0) {
        const [lx, ly, lz] = lights[n - 1]!
        if ((lx - x) ** 2 + (ly - y) ** 2 + (lz - z) ** 2 <= reach * reach) break
        n--
      }
      const near = n === lights.length ? lights : lights.slice(0, n)
      for (let i = 0; i < dyed.value.length; i++) dyed.value[i] = near[i]?.[6] === undefined ? 0 : 1
      // The light a man brings to save you is on his own body (SAVE_LIGHT): in this dark a third of it is him, and all of it a bonfire.
      return near.map((l) => (l.length === 4 && l[3] === SAVE_LIGHT.power ? [l[0], l[1], l[2], l[3] * 0.22] : l))
    },
    light: (base, { interior, below, feet: lie, flash, view }) => ((lantern.value = view.scope === undefined ? lampOf(view) : 0), below) ? {
      // The keepers' rooms have their own lamps and dark (night.ts underLight); what comes down into them is only damp.
      ...base,
      lamp: nightDefaults.lamp,
      glow: nightDefaults.glow,
      wet: nightDefaults.wet,
      rain: { film: 0.12, held: 0.45, fill: 0.14 },
      ...(lantern.value > 0 ? { eye: carried({ power: EYE.power, spread: EYE.spread, by: EYE.by }, flash, lantern.value) } : typeof base.eye === 'object' ? { eye: { ...base.eye, from: EYE.from, widens: EYE.widens } } : {}),
    } : ({
      ...base,
      fog: { near: 8 + 9 * (view.over ?? 0) + BOLT.clears * (view.sky ?? 0), far: 26 + NIGHT_PRINT.overMetres * (view.over ?? 0), at: 0.025, sharpness: 2.55, ...airAt(interior || atTheDoor(view), view.sky ?? 0) },
      // A look tool may light everything evenly, to look a body over (tools/look/horror-moments.ts --lit); play never sets it.
      // R326: from the head of his coaster's climb, higher than any tower, the land lies in the sky's own light under him.
      ambient: (globalThis as { __fpLit?: boolean }).__fpLit === true ? 0.75 : (landed ? 0.027 : 0.013) + (view.sky === undefined ? 0.026 * Math.max(0, (view.over ?? 0) - 1) : BOLT.ambient * view.sky),
      // The sky's own light is what gives a bank its shape where no lamp is.
      lambert: (landed ? 0.085 : 0.029) + (view.sky === undefined ? 0.07 * Math.max(0, (view.over ?? 0) - 1) : BOLT.lambert * view.sky),
      // The mist lies at your feet and, over the land, in every cut below them.
      mist: { height: lie + 0.53, sharpness: 1.35, strength: interior || atTheDoor(view) ? (landed ? 0.095 : 0.14) : 0, from: 5, by: 16, pool: landed ? 1 : 0 },
      lamp: { cap: interior ? 0.74 : 1.4, wrap: interior ? 0.025 : -0.11, reach: interior ? 6.4 : 9.3, spread: interior ? 0.22 : 0.12 },
      glow: { strength: interior ? 0.014 : 0.074, from: 6, by: 23 },
      wet: { strength: 0.56, exponent: 76 },
      // Everything stands in the same rain, your own hands first; a lit inside is only damp.
      rain: { film: interior ? 0.16 : 0.5, held: interior ? 0.5 : 0.85, fill: interior ? 0.1 : 0.2 },
      eye: carried({ power: interior ? EYE.inside : EYE.power, spread: EYE.spread, by: EYE.by }, flash, lantern.value),
      ...(calm && !interior ? {
        fog: { near: CALM.fog.near, far: CALM.fog.far, at: 0.025, sharpness: 2.55, ...airAt(false, 0) },
        ambient: CALM.ambient, lambert: CALM.sky,
        // Dry air has next to no halo round a lamp.
        glow: { strength: CALM.glow, from: 6, by: 23 },
        wet: { strength: 0.56 * CALM.wet, exponent: 76 }, rain: { film: 0, held: 0, fill: 0.05 },
        mist: { height: lie + 0.53, sharpness: 1.35, strength: 0, from: 5, by: 16, pool: 0 },
        eye: carried({ power: EYE.power * CALM.eye, spread: EYE.spread, by: EYE.by }, 0, lantern.value),
      } : {}),
    }),
    frame({ interior, below, feet: lie, view, seconds }) {
      cloth?.hang()
      const { x, z } = stage.camera.position
      // Under a roof of the houses none falls on you, and it is seen to fall past its windows.
      drops.visible = !interior && (view.rain || ground.roofOver(x, z) !== null)
      // From high up it falls past you and on down, out of sight.
      feet.value = Math.max(lie, stage.camera.position.y - 7.5)
      buried.value = below
      glass.value = view.scope === undefined ? 0 : Math.min(1, 0.12 + view.scope.seconds / SCOPE.finds)
      const open = view.entities.find((e) => e.asset === 'zone.hatch' && e.variant === HATCH_OPEN)
      well.value.set(open?.at.x ?? 0, open?.at.z ?? 0, open === undefined ? 0 : 1.3)
      over.value = view.over ?? 0
      bolt.value = below ? 0 : view.sky ?? 0
      thins.value = Math.min(1, Math.max(0, (over.value - 0.9) / 0.8))
      rainClock.value = seconds % 60
      laneAt(lane.value, stage.scenery, x, z, below ? 0 : drawn ? Math.max(0, seconds - clock.value) : Infinity)
      drawn = true
      clock.value = seconds
      glowsAt(glows.value, stage.camera.position, view, stage.scenery)
      moonAt.value.set(view.moon?.at.x ?? 0, view.moon?.at.z ?? 0, view.moon?.open ?? 0)
      if (view.moon !== undefined) moonTo.value.set(-Math.sin(view.moon.yaw) * moonHigh.along, moonHigh.up, -Math.cos(view.moon.yaw) * moonHigh.along)
      shelter(roofBy(view.entities, stage.camera.position))
      passage.value = atTheDoor(view)
      indoors.value = interior || passage.value
      stage.camera.updateWorldMatrix(true, false)
      origin.value.setFromMatrixPosition(stage.camera.matrixWorld)
      basis.value.setFromMatrix4(stage.camera.matrixWorld)
      span.value = 2 * stage.camera.projectionMatrixInverse.elements[5]
      for (let i = 0; i < u.lampCount.value; i++) {
        const c = u.tint.value[i]!
        const pool = u.falloff.value[i]!
        if (passage.value && c.x === 1 && c.z === 1) {
          c.set(0.61, 0.81, 0.88, c.w * 0.54)
          pool.y *= 0.9
        } else if (c.x === 1 && c.z === 1 && !interior) c.set(1, 0.64, 0.32, c.w)
      }
    },
    grade: {
      uniforms: {
        indoors,
        passage,
        buried,
        glass,
        well,
        over,
        bolt,
        rainClock,
        earthMap: ground.map,
        earthFrame: ground.frame,
        soil: ground.soil,
        layMap: { value: lay },
        glows,
        lane,
        moonAt,
        moonTo,
        calm: quiet,
        clock,
        count,
        shadows,
        widths,
        basis,
        origin,
        span,
        textureWear: { value: lookStock('breach').maps.patina },
        lamps: u.lamps,
        lampCount: u.lampCount,
        tint: u.tint,
        falloff: u.falloff,
        ...grateUniforms,
        dyed,
        lantern,
      },
      glsl: `
      uniform bool indoors, passage, buried;
      ${earthGLSL}
      uniform mat3 basis;
      uniform vec3 origin;
      uniform vec3 well;
      uniform float span, over, rainClock, lantern, bolt, glass;
      uniform int count, lampCount;
      uniform sampler2D textureWear, soil;
      uniform vec4 lamps[16], tint[16];
      uniform vec4 falloff[16];
      uniform float dyed[16];
      uniform vec4 shadows[${SHADES}];
      uniform float widths[${SHADES}];
      uniform float clock;
      ${darkHeadGLSL}
      ${darkGLSL}
      ${calmGLSL}
      ${grateGLSL}
      // The light through a grate on what it falls on: concrete and gravel, for a tunnel has nothing else.
      vec3 grateFalls(vec3 at, vec3 eye, vec3 face){
        vec3 sum=vec3(0.), n=dot(face,eye)>0. ? -face : face;
        bool lies=n.y>.7;
        float wear=texture2D(textureWear,lies ? at.xz/3.1 : vec2(at.x+at.z,at.y)/3.1).r, stone=(lies ? .37 : .43)*(.35+.85*wear);
        for(int i=0;i<grateCount;i++) {
          vec2 away=abs(at.xz-grateAt[i].xy)-grateAt[i].zw;
          if(at.y>grateLie[i].x || max(away.x,away.y)>3.) continue;
          sum+=grateInk*stone*throughGrate(i,at+n*.02)*max(0.,dot(n,grateTo));
          if(!lies || at.y>grateLie[i].z+.3) continue;
          // The rain has wetted the floor there, and the opening stands in it.
          vec3 up=reflect(eye,normalize(vec3(0.,1.,0.)+.035*vec3(sin(at.x*31.+clock*5.)+sin(at.z*23.-clock*7.),0.,sin(at.z*29.+clock*6.)+sin(at.x*19.+clock*4.))));
          vec2 on=at.xz+up.xz*(grateLie[i].x-at.y)/max(.05,up.y)-grateAt[i].xy, in_=grateAt[i].zw-abs(on);
          if(min(in_.x,in_.y)>0.) sum+=grateInk*(1.-smoothstep(0.,1.1,max(away.x,away.y)))*(.03+.4*pow(1.-clamp(up.y,0.,1.),3.))*grateBars(i,on,.05)*(1.-grateShut(i,on/grateAt[i].zw));
        }
        return sum;
      }
      // The light through a grate in the wet air under it, as far as the eye's way goes through it: in a few steps, their beginning broken by the print's own threshold.
      vec3 shafts(vec3 ray, float metres){
        vec3 sum=vec3(0.);
        for(int i=0;i<grateCount;i++) {
          vec4 lie_=grateLie[i];
          vec2 lean=grateTo.xz/grateTo.y*(lie_.x-lie_.z), c=grateAt[i].xy, h=grateAt[i].zw;
          vec3 lo=vec3(min(c-h,c-h-lean),lie_.z).xzy, hi=vec3(max(c+h,c+h-lean),lie_.x-.02).xzy;
          vec3 a=(lo-origin)/ray, b=(hi-origin)/ray, n=min(a,b), f=max(a,b);
          float t0=max(0.,max(n.x,max(n.y,n.z))), t1=min(metres,min(f.x,min(f.y,f.z)));
          if(t1<=t0) continue;
          const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
          ivec2 q=ivec2(gl_FragCoord.xy)%4;
          float s=0., first=(d[q.x+4*q.y]+.5)/16.;
          for(int k=0;k<${SHAFT_STEPS};k++) s+=throughGrate(i,origin+ray*mix(t0,t1,(float(k)+first)/${SHAFT_STEPS}.));
          sum+=grateInk*(s/${SHAFT_STEPS}.*min(3.,(t1-t0)*length(ray)));
        }
        return sum*${LAND_LOOK.grate.air.toFixed(3)};
      }
      vec3 grade(vec3 lit, vec2 uv, vec2 spot, float metres) {
        vec3 ray = basis * vec3(span * spot,-1.);
        float r = length(ray)*metres;
        float edge = smoothstep(.27,1.04,length(spot));
        float y = dot(lit, vec3(.28,.60,.12));
        // Bare earth in the light you carry is brown, and is not a lamp: it stays cold.
        float amber = smoothstep(.075,.21,lit.r-lit.b);
        vec3 cold = vec3(.61,.92,1.09);
        vec3 sodium = vec3(1.39,1.,.62);
        // R381: in the beam of a hand lamp things have the colour they have by day.
        // As wide as the light falls (illumination.ts, and its low edge on the ground).
        vec2 low = spot+vec2(.035,.195);
        float aim = lantern*max(exp(-dot(spot,spot)*${LAMP.beam.spread.toFixed(1)}),smoothstep(0.,.5,1.-dot(low,low)*${(LAMP.beam.spread * 0.45).toFixed(2)})), beam = aim*(1.-smoothstep(${LAMP.beam.from.toFixed(1)},${LAMP.beam.by.toFixed(1)},r));
        // It is a warm light, less of it at his feet than an eye's own would have there, and more farther off.
        lit *= mix(vec3(1.),vec3(1.13,1.,.76)*clamp(.5+.07*r,.5,1.3),beam);
        y = dot(lit, vec3(.28,.60,.12));
        vec3 c = mix(y*mix(cold,sodium,max(amber,beam)),lit,mix(.36,.9,beam));
        if (buried) {
          c = mix(c,lit,.5)*(1.-.4*edge);
        } else if (indoors) {
          c = mix(c,lit,.12);
          if (passage) {
            c*=.96+.4*smoothstep(5.,11.,r);
            c+=vec3(.04,.078,.09)*smoothstep(6.,14.,r);
          }
          c *= (.72+.26*smoothstep(.65,1.23,y))*(1.-.55*edge);
        } else {
          c *= 1.-.19*edge;
          // From over the mist the dark closes in farther off.
          // But not while lightning stands over it (R402): then the land lies there as far as he sees.
          float range = smoothstep(19.+15.*over,32.+26.*over,r)*(1.-bolt);
          c = mix(c, min(c,vec3(.134,.185,.209)), .78*range);
          // 516: but a fire on the sky's edge (smoke.ts) is a light: taken down with the walls and the hills it was a tent of brown paper. By its red, and by where nothing else red stands. The letters over a gate are a third redder than green, a fire more than half: they stay as pale as they were.
          c = mix(c, lit, max(0.,1.-over)*smoothstep(.43,.54,(lit.r-lit.g)/max(lit.r,.05))*smoothstep(.05,.15,lit.r)*step(${(NIGHT_PRINT.far * 0.88).toFixed(1)},r));
          vec3 pos=origin+metres*ray;
          vec3 here=lie(pos.xz);
          vec3 up=rise(pos.xz);
          float down=-dot(normalize(ray),up);
          // The ground itself, however it lies: wet under the open sky, and dry earth where a roof keeps the sky off it (a floor there is the floor's own).
          float open = here.g<pos.y+.4 ? 1. : 0.;
          if(abs(pos.y-here.r)<.16+.012*r && down>.03 && open+here.b>.5 && length(pos.xz-well.xy)>=well.z){
            // What a lamp lights is the lamp's colour, be it grass or trodden earth; what none lights is the sky's.
            // R350: and where a corner of his lies, or under a lamp of his with a colour of its own, the ground keeps its colour: he knows whose corner he is in.
            float warm = .5*beam, his = keeps(pos.xz);
            for(int i=0;i<min(6,lampCount);i++){
              vec3 d=lamps[i].xyz-pos;
              his+=1.6*dyed[i]*max(0.,1.-dot(d,d)*falloff[i].x);
              warm+=max(0.,tint[i].r-tint[i].b)*max(0.,1.-dot(d,d)*falloff[i].x);
            }
            c = mix(y*mix(cold,sodium,smoothstep(0.,.42,warm)),lit,mix(.22,.86,min(1.,his+beam)))*(1.-.19*edge);
            c = mix(c, min(c,vec3(.134,.185,.209)), .78*range);
            // Use the low spots in the same wear map as the paving. A
            // lamp only makes a long streak when it is across the water.
            float patchTone = texture2D(textureWear,pos.xz/17.).r;
            float tooth = texture2D(textureWear,pos.zx/4.3).r;
            float damp = smoothstep(.58,.94,.83*patchTone+.17*tooth);
            float wet = open*smoothstep(.54,.12,down)*(1.-smoothstep(10.,21.,r))*(1.-${(1 - CALM.wet).toFixed(2)}*calm);
            // Earth is not a floor: tussock and hollow, blades where you stand over them, and water in the low places.
            vec3 earth = texture2D(soil,pos.xz/9.3).rgb, close = texture2D(soil,mat2(.8,.6,-.6,.8)*pos.xz/4.4).rgb;
            float near = 1.-smoothstep(5.,13.,r);
            float grown = 1.45*(.36+.93*smoothstep(.25,.75,earth.r))*mix(.74,.42+1.1*close.g*(.55+.8*close.r),near);
            float pool = open*here.b*smoothstep(.985,.998,up.y)*smoothstep(.6,.66,earth.b);
            c *= mix(1.,grown,here.b*(1.-smoothstep(14.,26.,r)));
            // Standing water: the sky dimly in it, broken by the rain that falls on it.
            float drops = mix(.55+.9*texture2D(soil,pos.xz/1.9+.013*floor(rainClock*9.)).g,1.,calm);
            c = mix(c,vec3(.012,.021,.027)*drops+.3*c,pool*.75);
            damp = open*mix(damp,mix(.12*earth.r,.8*drops,pool),here.b);
            c+=vec3(.043,.074,.091)*(.45*(1.-.55*here.b*(1.-pool))+.77*damp)*wet;
            vec3 v=normalize(ray);
            for(int i=0;i<min(4,lampCount);i++){
              vec3 d=lamps[i].xyz-pos;
              float rr=dot(d,d);
              if(rr>120. || rr<.1)continue;
              vec3 h=normalize(normalize(d)-v);
              float crossRay=dot(h.xz,vec2(-v.z,v.x))+.053*(tooth-.5);
              float streak=max(0.,1.-16.*crossRay*crossRay);
              c+=tint[i].rgb*pow(max(0.,dot(h,up)),11.)*streak*streak*damp*.51*(1.-rr/120.);
            }
            for(int i=0;i<count;i++) {
              vec2 v=pos.xz-shadows[i].xy;
              vec2 axis=shadows[i].zw;
              float across=dot(v,normalize(vec2(-axis.y,axis.x)))*widths[i];
              float along=dot(v,axis);
              c*=mix(mix(.34,.06,bolt),1.,smoothstep(.05,.79,across*across+along*along));
            }
          }
          float bank = smoothstep(8.,22.,r) * (1.-smoothstep(.02,.31,abs(ray.y)));
          c += vec3(.018,.026,.038)*bank*(1.-calm);
          // The wet air in it.
          c += aim*vec3(.026,.025,.021)*smoothstep(1.5,9.,r);
          bool sky = metres>far*.985;
          c = dark(c,Here(pos,normalize(ray),r,sky,!sky && abs(pos.y-here.r)<.16+.012*r && down>.03 && open+here.b>.5,up,here,layAt(pos.xz),faceAt(uv,pos),uv,spot,smoothstep(.16,.34,y),clock));
        }
        // R439, 651: his eye at a telescope: a round picture in the dark, dimmer toward its edge, a thin light along it where the tube's wall is wet, and the rain's drops on the glass before it, that run down when they are heavy.
        if (glass>0.) {
          float out_=length(spot), rim=${SCOPE_EDGE.toFixed(3)}*glass;
          for (int i=0;i<7;i++) {
            float n=float(i), age=fract(clock*(.021+.006*n)+n*.37), at=6.28*fract(n*.618+.13*floor(clock*(.021+.006*n)+n*.37));
            vec2 d=spot-vec2(cos(at),sin(at))*(.10+.29*fract(n*.271+.4))+vec2(.004*sin(age*40.),.30*age*age*age);
            float size=.012+.017*fract(n*.73), l=length(d*vec2(1.,.82+.1*age))/size, within=smoothstep(1.,.75,l);
            // It holds what is behind it upside down: light below, darker above, a thin dark line along its upper edge, and one bright point.
            c=mix(c,c*(.8+.55*smoothstep(.5,-.9,d.y/size))+vec3(.02,.028,.032)*smoothstep(.1,-.9,d.y/size),within);
            c*=1.-.38*smoothstep(.2,0.,abs(l-1.))*smoothstep(-.5,.8,d.y/size);
            c+=vec3(.10,.13,.14)*smoothstep(.3,.1,length(d/size-vec2(-.32,.38)));
          }
          c*=1.-.55*smoothstep(rim*.55,rim,out_);
          c+=vec3(.05,.07,.075)*smoothstep(.007,0.,abs(out_-rim-.006))*(.35+.65*smoothstep(-.2,.45,spot.y));
          c*=1.-smoothstep(rim+.004,rim+.016,out_);
        }
        if (grateCount>0) c += laid(shafts(ray,metres)+(r<1.25 ? vec3(0.) : grateFalls(origin+metres*ray,ray/length(ray),faceAt(uv,origin+metres*ray))));
        // Blood on your own hands is dark too.
        float gore = smoothstep(.45,.72,(c.r-max(c.g,c.b))/max(.02,c.r))*(1.-smoothstep(1.1,1.9,metres));
        c *= 1.-.55*gore;
        return max(vec3(0.), c * (1.09 - .16*smoothstep(.63,1.2,y)) - .013);
      }`,
    },
    dispose() {
      Object.assign(u.dp.value, initialLight)
      cloth?.dispose()
      ground.dispose()
      lay.dispose()
      drops.removeFromParent()
      drops.geometry.dispose()
      drops.material.dispose()
    },
  }
}
