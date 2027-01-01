import { WEAR, markGLSL } from './bodies/markings.ts'
import { paintedHide, wornTin } from './coats.ts'
import { flightFragment, flightVertex } from './flight.ts'
import { signFragment, signVertex } from './wayout.ts'
import { smearGLSL } from './hurt.ts'
import { counterSnap, faceGLSL, frontageReach } from './frontage.ts'
import { coatGLSL } from './living.ts'
import { adjust, lampSlots, lightGLSL, nightDefaults, type LightControls, SAYS } from './illumination.ts'
import { FAR_FRONT as front, FAR_GROUND, FAR_SHAPES as far, NIGHT_BODY as body, NIGHT_PRINT as print, PAINTED_NEAR as painted } from '../../../core/data/look.ts'
import * as T from 'three'
import type { Look } from '../../../contract/assets.ts'
import { drawnPlain } from '../../../gfx/form/bySize.ts'
import { HOLDS, tile, type V } from './ink.ts'
import { poolShape, type Pool } from './lights.ts'
import { ROW } from './places.ts'
import type { Signal } from './signals.ts'
import { apron, fieldsGLSL, groundFields } from './fields.ts'
import { paddock, plates, wear } from './plates.ts'
import { lakeGLSL } from './water.ts'
import { MARKS } from './weathering.ts'

/** So far from its foot a tree's crown reaches at the most, metres. */
const TREE = 7.5
/** A GLSL float. */
const f = (n: number): string => n.toFixed(4)
/** One of MARKS as the shader takes it. */
const box = (m: { readonly box: readonly number[]; readonly bare: readonly number[] }): string => `vec4(${m.box.map(f).join(',')}),vec2(${m.bare.map(f).join(',')})`
/** FAR_SHAPES.colour as a GLSL vec3. */
const farColour = `vec3(${[16, 8, 0].map((k) => f(((far.colour >> k) & 255) / 255)).join(',')})`

/** Negative power selects a red safety lamp. The last: the colour of a player's own glass, where the pool's is the lamps' own. */
export type Light = [...V, number, Signal?, Pool?, (readonly [number, number, number])?]

export interface Lighting extends LightControls {
  /** World-space sun direction, pointing towards the light. */
  sun?: V
  /** Up to 16 world-space [x,y,z,power] tuples. Pass [] to turn all off. */
  lamps?: readonly Light[]
  time?: number
  /** By day: how far what grows goes with the wind, 1 all the way; 0, and it stands still, as on every picture that is kept. */
  wind?: number
  /** By day: what the evening's wash (src/game/running/dusk.ts) leaves of each ink, so that what shines of itself is not dimmed with the rest. */
  wash?: V
  /** Drawing buffer size in physical pixels. */
  viewport?: [number, number]
}

const shops = new Map<Look, ReturnType<typeof printShop>>()

/** The maps, materials and uniforms live for the whole application, one set per look.
 * Set lights immediately before rendering each camera that uses this stock. */
export function lookStock(look: Look) {
  let shop = shops.get(look)
  if (!shop) {
    shop = printShop(look === 'breach')
    shops.set(look, shop)
  }
  return shop
}

/** The most sunk pens an area can have. */
const HOLES = 24
const holesGLSL = `uniform vec4 holes[${HOLES}];uniform float holeDeep[${HOLES}];uniform int holeCount;
      float holeAt(vec2 p){for(int i=0;i<${HOLES};i++){if(i>=holeCount)break;vec4 h=holes[i];if(p.x>h.x&&p.y>h.y&&p.x<h.z&&p.y<h.w)return holeDeep[i];}return 0.;}`

function printShop(night: boolean) {
  const site = night ? new T.Vector2() : new T.Vector2(720, 480)
  // Preserve the walked grass RGB (also sampled inside exhibits). Only
  // its spare alpha receives the same half-cell labels as the day scene.
  const fields = night
    ? wear('grass', true)
    : new T.DataTexture(groundFields(30, 20, []).data, 256, 256)
  fields.generateMipmaps = !night
  // Under a lamp a bank's turf was tiles of brown and black a hand wide, each texel to be seen (2026-12-23): smoothed near, by night too.
  fields.magFilter = T.LinearFilter
  fields.minFilter = night ? T.NearestFilter : T.LinearMipmapLinearFilter
  fields.wrapS = fields.wrapT = T.RepeatWrapping
  fields.needsUpdate = true
  let bound: Uint8Array | undefined
  function setGround(field: ReturnType<typeof groundFields>) {
    if (bound === field.data) return
    bound = field.data
    if (night) {
      for (let j = 0; j < 128; j++)
        for (let i = 0; i < 128; i++)
          fields.image.data[4 * (i + j * 128) + 3] = bound[4 * (i + apron + (j + apron) * field.width) + 3]!
    } else fields.image.data = bound
    site.set(field.w, field.d)
    fields.needsUpdate = true
  }
  /** Where the world's own origin lies on that ground, metres: the island's zones are drawn each from its own corner, on one ground (R449). */
  const origin = new T.Vector2()
  const setOrigin = (x: number, z: number): void => void origin.set(x, z)
  const maps = {
    sheet: plates(night),
    pen: paddock(night),
    lawn: fields,
    paving: wear('path', night),
    ...(night ? { patina: wear('wall', true), scales: wear('skin', true) } : {}),
  }
  const viewport = new T.Vector2(320, 180)
  const lamps = Array.from({ length: lampSlots }, () => new T.Vector4(0, 0, 0, 0))
  const falloff = lamps.map(() => new T.Vector4())
  const tint = lamps.map(() => new T.Vector4())
  const wash = new T.Vector3(1, 1, 1)
  const sun = new T.Vector3(-0.49, 0.55, 0.71).normalize()
  const model = structuredClone(nightDefaults)
  const lightUniforms = {
    dp: { value: model },
    falloff: { value: falloff },
    tint: { value: tint },
    lampCount: { value: 0 },
    deckCount: { value: 0 },
    deckY: { value: 0 },
    arcOn: { value: 0 },
    lamps: { value: lamps },
    time: { value: 0 },
    viewport: { value: viewport },
    ...(night ? {} : { wind: { value: 0 } }),
  }
  const printInk = { value: true }
  /** Where each of the things drawn together is, by the number each corner bears (places.ts). */
  const placeOf = `
          attribute float of;
          uniform highp sampler2D places;
          mat4 placeOf(){
            int which=int(of+.5);
            ivec2 its=ivec2((which%${ROW})*4,which/${ROW});
            return mat4(texelFetch(places,its,0),texelFetch(places,its+ivec2(1,0),0),texelFetch(places,its+ivec2(2,0),0),texelFetch(places,its+ivec2(3,0),0));
          }`
  // Pens whose ground lies under the lawn's (R444): as rectangles, how deep, and how many. Nothing that lies flat on the lawn is printed over one.
  const holes = { holes: { value: Array.from({ length: HOLES }, () => new T.Vector4()) }, holeDeep: { value: new Float32Array(HOLES) }, holeCount: { value: 0 } }
  const stock = new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: { ...(night ? { NIGHT: 1 } : {}) },
    uniforms: {
      ...(night ? {} : holes),
      ...Object.fromEntries(Object.entries(maps).map(([k, value]) => [k, { value }])),
      sun: { value: sun },
      wash: { value: wash },
      site: { value: site },
      origin: { value: origin },
      printInk,
      ...lightUniforms,
    },
    vertexShader: `
      attribute vec4 paint, pelt;
      varying vec4 ink, wear;
      varying vec3 world, norm, local;
      varying vec2 st, printUV;
      #ifdef NIGHT
      varying float stands;
      #endif
      uniform vec2 viewport;
      ${wornTin}
      #ifdef MOVES
      ${placeOf}
      #endif
      #ifndef NIGHT
      attribute vec2 sway;
      uniform float time, wind;
      uniform vec2 origin;
      #endif
      void main() {
        mat4 transform=modelMatrix;
        #ifdef MOVES
          transform*=placeOf();
        #endif
        #ifdef USE_INSTANCING
          transform*=instanceMatrix;
        #endif
        world=(transform*vec4(position,1.)).xyz;
        #ifndef NIGHT
          // Each plant to a beat of its own, by where on the island it stands, and all of them more and less as a gust goes over. Its shadow lies still.
          if(sway.x*wind>0.) {
            vec2 root=transform[3].xz+origin;
            float beat=sway.y+dot(root,vec2(.37,.59)), gust=.62+.38*sin(.43*time+dot(world.xz+origin,vec2(.016,-.023)));
            world.xz+=vec2(.8,-.6)*wind*gust*sway.x*length(transform[0].xyz)*(sin(1.25*time+beat)+.42*sin(2.9*time+1.7*beat));
          }
        #endif
        #ifdef NIGHT
          if(paint.w==${tile.apron}.) {
            world=(transform*vec4(position.x*9.,position.y,position.z*9.5,1.)).xyz;
          }
          // The island is one 640 m quad. Clip its corners to the local
          // square before projection. Clipping the huge triangles in NDC
          // can otherwise put the turf on top of raised paving at eye height.
          if(paint.w==${tile.lawn}.) world.xz=clamp(world.xz,cameraPosition.xz-40.,cameraPosition.xz+40.);
          // Keep one printed pixel of shaft below the opal at 200 m.
          if(paint.w==${tile.mast}. && position.y<25.) {
            vec2 offset=world.xz-transform[3].xz;
            float size=max(.001,length(offset));
            float radius=.0038*length(cameraPosition-world);
            world.xz+=offset*max(0.,radius/size-1.);
          }
          // Walkable undergrowth folds under the approaching player. Work
          // per vertex in world metres so a leaf can bend while its stem
          // stays put, including on instanced or scaled clumps.
          if(paint.w==${tile.brush}. || paint.w==${tile.garden}. || paint.w==${tile.sedge}.) {
            // Pen gardens share the plan's surveyed vertices. Fold them
            // below the waist before applying the usual response to a step.
            if(paint.w==${tile.garden}.) world.y=mix(transform[3].y,world.y,.33);
            vec2 offset=world.xz-cameraPosition.xz;
            if(paint.w==${tile.sedge}.) {
              // 2026-12-23: pressed flat, a fern was a floor of paper shards ("bushes that become big flat paper shards when I am
              // close"). It leans away from you and stays a fern, and nothing of it comes nearer your eye than an arm bent.
              float away=length(offset), height=world.y-uv.x;
              float bends=1.-smoothstep(.45,1.7,away);
              world.y-=height*.42*bends;
              world.xz+=offset/max(.05,away)*min(1.,height*1.6)*max(.34*bends,.62-away);
              if(uv.y<2. && abs(uv.y-1.)>.001) {
                // A reed's blade: half a dot of the picture to each side at the least, square to the look.
                float says=uv.y*16., turn=floor(says)*${f(Math.PI / 32)}, side=fract(says)>.5 ? 1. : -1.;
                vec2 right=vec2(-offset.y,offset.x)/max(.05,away);
                side*=dot(vec2(cos(turn),sin(turn)),right)<0. ? -1. : 1.;
                world.xz+=right*side*max(0.,.58*away*2./(projectionMatrix[1][1]*viewport.y)-.008);
              }
            } else {
            float yieldToStep=1.-smoothstep(.78,2.18,length(offset));
            float height=world.y-transform[3].y;
            world.y-=height*.87*yieldToStep;
            world.xz+=offset*min(1.,height)*.46*yieldToStep;
            }
          }
        #endif
        norm=normalize(mat3(transform)*normal);
        ink=paint; wear=pelt;
        #ifdef USE_INSTANCING_COLOR
          if(paint.w==13.) ink.rgb=instanceColor;
          if(paint.w==${tile.display}. || paint.w==${tile.flushed}.)
            ink.w=instanceColor.r>0.5 ? ${tile.flushed}. : ${tile.display}.;
        #endif
        local=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        #ifdef NIGHT
          // How far off the thing itself stands: its foot, for what lies about it no farther than a tree's crown; else this corner.
          stands=distance(world.xz,transform[3].xz)<${f(TREE)} ? -(viewMatrix*vec4(transform[3].xyz,1.)).z : gl_Position.w;
        #endif
        #ifndef NIGHT
          // Expand the separation of the flat colours in depth only. These
          // still sit between the recessed lawn and the ink at grade.
          if (paint.w==${tile.paddock}.)
            gl_Position.z-=max(0.,.139-6.*(world.y-transform[3].y))*projectionMatrix[2][2];
          // The enamel plate sits across the lintel. Read it upright from any
          // of the four gate orientations, growing only at map distance.
          if (paint.w==${tile.gateSign}. || paint.w==${tile.number}.) {
            vec4 foot=viewMatrix*transform*vec4(0.,3.1,0.,1.);
            float scale=clamp(.0095/projectionMatrix[1][1],1.,2.6);
            foot.xy+=vec2(position.x,position.y-3.1)*scale;
            foot.z+=4.6+position.z; // relief on the painted day plaques
            gl_Position=projectionMatrix*foot;
          }
        #endif
        // Walked scenes can lay paths and paddocks at the same grade as the meadow.
        if(paint.w==2.) {
          #ifdef NIGHT
            gl_Position.z+=.00006*gl_Position.w;
          #else
            // The plan spans kilometres in depth. A centimetre between the
            // lawn and a fan of smaller tiles can vanish at raster precision.
            // Recess only the lawn in view depth, leaving screen XY alone.
            gl_Position.z-=.19*projectionMatrix[2][2];
          #endif
        }
        st=uv;printUV=uv;
        #ifdef NIGHT
          // A fern's leaf (Cut.frond): how far along its rib, and how far off it; whole (a reed) below -1.
          if(paint.w==${tile.sedge}.) { float off=floor(uv.y*.5); printUV=vec2(uv.y-2.*off,(off-101.)*.01); }
        #endif
        ${paintedHide}
        #ifdef NIGHT
          if(paint.w==${tile.apron}.) local.y=length(cameraPosition.xz-transform[3].xz);
          if(paint.w==16.) {
            gl_Position=vec4(position.xy,1.,1.);
            vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
            world=cameraPosition+ray*mat3(viewMatrix)*38.;
          }
          // Reserve the last sliver of depth for lit buildings. The new
          // z/w increases with range so nearer walls still hide farther ones.
          if(paint.w==${tile.frontage}. || paint.w==${tile.apron}.) {
            // R226: while both are drawn, the painting lies over the building's own sills and eaves, 0.9 m out.
            if(paint.w==${tile.frontage}.) gl_Position.z-=${f(0.9 * 2 * print.near * print.far / (print.far - print.near))}/max(1.,gl_Position.w);
            gl_Position.z=min(gl_Position.z,gl_Position.w-.0075);
          }
          // Behind a mast and before the sky, over the house itself while both are drawn.
          if(paint.w==${tile.skyline}.) gl_Position.z=min(gl_Position.z-.002*gl_Position.w,gl_Position.w-.0042);
          if(paint.w==${tile.farland}.) gl_Position.z=min(gl_Position.z,gl_Position.w-.0042);
          if((paint.w>=${tile.wicket}. && paint.w<=${tile.beaconWhite}.) || abs(fract(paint.w)-${HOLDS})<.02) {
            // Keep perspective and depth tests against nearer walls. Compress
            // only the last metre and beyond, preserving order within the mast.
            gl_Position.z=min(gl_Position.z,gl_Position.w-.005);
          }
          ${counterSnap}
          ${signVertex}
          ${flightVertex}
          // The pad's illuminated fascia crosses the cut on the approach.
          // Keep real XY perspective and let every nearer surface cover it.
          if(paint.w==${tile.runwaySign}.) {
            // The wide backing crosses the far plane before its lettering.
            // Recess it as the vertices flatten to keep the letters on top.
            bool backing=paint.r<.1;
            if(backing) gl_Position.z+=.00065*gl_Position.w*smoothstep(20.,32.,gl_Position.w);
            gl_Position.z=min(gl_Position.z,(backing?.99999:.99998)*gl_Position.w);
          }
          // The water and bank stay at grade over the full meadow at grazing angles.
          if(paint.w==${tile.water}. || paint.w==${tile.bank}.) gl_Position.z-=.0095;
          else if(gl_Position.w>${print.snap.beyondMetres} && paint.w!=2. && paint.w!=3. && paint.w!=${tile.stone}. && paint.w!=14. && paint.w!=${tile.socket}. && paint.w!=${tile.track}. && paint.w!=${tile.kerb}. && paint.w!=${tile.paving}. && paint.w!=${tile.land}.) {
            vec2 grid=viewport*${print.snap.perPixel / 2}.;
            gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)/grid*gl_Position.w;
          }
          // Interpolate a second copy of the print in screen space.
          st*=gl_Position.w;
        #endif
      }`,
    fragmentShader: `
      varying vec4 ink, wear;
      varying vec3 world,norm,local;
      varying vec2 st, printUV;
      uniform sampler2D sheet,lawn,paving,pen;
      uniform vec3 sun;
      #ifndef NIGHT
      uniform float time;
      uniform vec3 wash;
      #endif
      ${markGLSL}
      ${fieldsGLSL}
      #ifndef NIGHT
      ${lakeGLSL}
      #endif
      #ifdef NIGHT
      uniform sampler2D patina,scales;
      ${lightGLSL}
      ${faceGLSL}
      ${signFragment}
      uniform bool printInk;
      // A plate's own marks lie in boxes of it (weathering.ts MARKS), each with a bare place of the same courses 'bare' texels off. A square of the ground or
      // the wall has one of them, or as a rule none (R369; far-5, 483 and 490: "the claw marks on every second slab are one picture repeated: cheap").
      vec3 markedOnce(sampler2D plate, vec2 uv, vec4 a, vec2 bareA, vec4 b, vec2 bareB, vec4 c, vec2 bareC, vec3 upTo) {
        vec2 cell=floor(uv), q=fract(uv), px=vec2(q.x,1.-q.y)*128.;
        float has=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
        vec2 bare=vec2(0.);
        if(all(greaterThanEqual(px,a.xy)) && all(lessThan(px,a.zw)) && has>=upTo.x) bare=bareA;
        if(all(greaterThanEqual(px,b.xy)) && all(lessThan(px,b.zw)) && (has<upTo.x || has>=upTo.y)) bare=bareB;
        if(all(greaterThanEqual(px,c.xy)) && all(lessThan(px,c.zw)) && (has<upTo.y || has>=upTo.z)) bare=bareC;
        return texture2D(plate,uv+vec2(bare.x,-bare.y)/128.).rgb;
      }
      vec3 pavingAt(vec2 at) { return markedOnce(paving,at/6.,${box(MARKS.paving[0])},${box(MARKS.paving[1])},${box(MARKS.paving[2])},vec3(.13,.24,.34)); }
      // One leaf a square of 'p', pointed at both ends and turned as it likes: how far 'p' lies off its rib, or -1 beside it.
      float leafOver(vec2 p, float layer, out vec3 r) {
        vec2 cell=floor(p), q=fract(p)-.5;
        r=fract(sin(vec3(dot(cell,vec2(12.98,78.2)),dot(cell,vec2(39.3,11.1)),dot(cell,vec2(73.1,52.2)))+layer*7.7)*43758.5);
        float a=6.283*r.x, c=cos(a), s=sin(a);
        vec2 d=vec2(c*q.x+s*q.y,c*q.y-s*q.x);
        return .23*(1.-4.6*d.x*d.x)>abs(d.y) ? abs(d.y) : -1.;
      }
      // How far the air has a thing that stands past the last of what is drawn (illumination.ts SAYS).
      float inAir=0.;
      varying float stands;
      bool thing=false;
      void outputInk(vec3 colour, float edge, float gradient) {
        #ifdef STAYS
        // What has its own far shape behind it (town.ts): the last pass takes none of it into the air.
        if (printInk) gl_FragColor=vec4(screen(colour*edge,gradient),${SAYS.far});
        #else
        // A thing goes into the air as one, by where it stands: each dot by its own distance, a palm came out of the dark as scraps of leaf before its trunk (outside look at 336, row 4). The ground goes by the dot (dark.ts).
        float metres=1./gl_FragCoord.w, gone=metres>dp.fog.far+8.2 ? inAir : smoothstep(17.,33.,stands);
        if (printInk) gl_FragColor=vec4(screen(colour*edge,gradient),metres>dp.fog.far+8.2 || (thing && metres>15.) ? mix(${SAYS.far},${SAYS.lost},gone) : 1.);
        #endif
        else {
          gl_FragColor=sRGBTransferEOTF(vec4(colour,1.));
          #include <colorspace_fragment>
        }
      }
      #endif
      #ifndef NIGHT
      ${holesGLSL}
      #endif
      void main(){
        int kind=int(ink.w+.5);
        #ifndef NIGHT
          // The lawn over a sunk pen, a wood's floor there, and the island's own land under both (areas/land.ts LOW): not what stands or walks in it.
          if(holeCount>0 && abs(norm.y)>.9 && world.y<.12 && ((world.y>-.5 && (kind==2 || kind==${tile.glade})) || (kind==0 && abs(world.y+1.4)<.02)) && holeAt(world.xz)>0.) discard;
        #endif
        bool kerb=kind==${tile.kerb}, pavingStrip=kind==${tile.paving};
        if(pavingStrip) kind=3;
        bool cornerStone=kind==${tile.stone};
        if(cornerStone) kind=3;
        vec3 base=ink.rgb;
        vec3 n=gl_FrontFacing?norm:-norm;
        vec2 coord=st;
        #ifdef NIGHT
          coord=mix(printUV,coord*gl_FragCoord.w,.32);
        #endif
        if(kind==1 || kind==7 || kind==12){
          if (!gl_FrontFacing && ink.r<0.) coord.x=-ink.r-coord.x;
          vec4 decal=texture2D(sheet,coord);
          if(decal.a<.47)discard;
          base=decal.rgb;
        }
        if(kind==${tile.paddock}) {
          #ifdef NIGHT
            if(ink.r==0.) base=texture2D(pen,printUV).rgb;
            else base*=.67+.48*texture2D(lawn,world.xz/12.).g;
          #else
            base+=.38*(texture2D(pen,world.xz/24.).r-.502);
          #endif
        }
        #ifdef NIGHT
        if(kind==${tile.sedge} && printUV.y>-1.005) {
          // Leaflets either side of the rib, each running to a point; far off, where one is less than a pixel, the leaf is whole.
          float off=abs(printUV.y), run=printUV.x*19.-off*1.1, tooth=abs(fract(run)-.5)*2.;
          if(fwidth(run)<.8 && off>.1 && tooth>1.02-off*off*.95) discard;
          base*=(.72+.5*(1.-tooth))*(off<.09?1.35:1.);
        }
        if(kind==${tile.leafage}) {
          // Small leaves lying every way, each at its own angle to the light, over what is a flat clipped face: up close a hedge was a
          // dark board ("big black boxes", 2026-12-23). Where one is less than a pixel it is its own mean tone.
          vec3 faces=abs(n);
          vec2 at=(faces.y>.7?world.xz:vec2(faces.x>faces.z?world.z:world.x,world.y))*13.;
          float near=1.-smoothstep(.3,.9,max(fwidth(at.x),fwidth(at.y)));
          vec3 r, tilt=vec3(.5);
          float tone=.5;
          for(int k=0;k<3;k++) {
            // Each layer turned on the last, or the squares show in rows.
            at=mat2(.75,.51,-.51,.75)*at+vec2(.37,.61);
            float rib=leafOver(at,float(k),r);
            if(rib<0.) continue;
            tilt=r;
            tone=(.74+.5*r.z)*(.8+.2*smoothstep(.0,.05,rib));
          }
          base*=mix(.82,tone,near);
          n=normalize(n+near*1.1*(tilt-.5));
        }
        #endif
        if(kind==2 || kind==${tile.glade} || kind==${tile.summit} || kind==${tile.slope}) {
          #ifdef NIGHT
            // Over land with height the ground has its marks from the last pass (src/game/horror/underfoot.ts), and here only the lawn's own mean colour: one picture laid from above every 12 m was a stretched smear on every slope.
            if(site.x>0.) base=ground(world.xz)*(.48+.64*texture2D(lawn,world.xz/12.).g);
            else if(kind==2) base=vec3(.520,.602,.318);
          #else
            base=ground(world.xz);
            // Keep the same soil and stamps on the crest, with a step
            // in value so its far edge reads against the flat behind it.
            if(kind==${tile.summit} || kind==${tile.slope}) {
              if(n.y>.92) base+=vec3(.061,.086,.057);
              else if(dot(n,sun)>.27) base+=vec3(.024,.041,.031);
              else base*=vec3(.88,.82,.86);
            }
          #endif
        }
        if(kind==${tile.water} || kind==${tile.bank} || kind==${tile.moat}) {
          // Long crests across the view, broken up along their length. By day they lie by the island's metres: a pool keeps its shore, whichever zone's corner the scene is laid from.
          #ifdef NIGHT
            vec2 lies=world.xz;
          #else
            vec2 lies=world.xz+origin;
          #endif
          vec2 p=vec2(lies.x-lies.y,lies.x+lies.y);
          float curl=sin(.93*p.y-.61*time+.72*sin(.38*p.x+.37*time)+.93*cos(.23*p.y));
          float wave=curl+.54*sin(.64*p.x+.33*p.y+.53*time)+.32*sin(2.3*p.y-.17*p.x-.91*time);
          float flash=smoothstep(1.12,1.68,wave+.32*sin(.27*p.y+.41*p.x));
          bool channel=kind==${tile.moat};
          // Let the sandbar continue through cell boundaries. A slow change
          // of width and a cross-current displace the waterline along each
          // bank. The deepest channel is never uncovered.
          float bar=.5+.32*sin(.084*lies.x+.13*lies.y)+.18*cos(.163*lies.x-.091*lies.y);
          float mark=.18+.42*bar;
          float depth=channel?1.:base.r+.017*wave-mark;
          #ifdef NIGHT
            if(!channel) {
              base=mix(vec3(.95,.77,.42),vec3(.11,.67,.67),smoothstep(-.04,.04,depth));
              base+=.26*(1.-smoothstep(.0,.052,abs(depth)));
              base*=1.-.63*smoothstep(0.,.69,depth);
            }
            base+=.32*flash*smoothstep(0.,.25,depth);
          #else
            if(!channel) base=lakeInk(p,depth,mark,ink.g,wave);
            else base+=(.025*wave+.39*flash)*vec3(1.,.64,.51);
          #endif
        }
        #ifdef NIGHT
        if(kind==3) base=pavingAt(world.xz);
        #else
        if(kind==3) base=texture2D(paving,world.xz/6.).rgb;
        #endif
        if(cornerStone) base=ink.rgb*min(1.16,.24+1.02*dot(base,vec3(.299,.587,.114)));
        // An animal of its own (bodies/markings.ts): its markings, its red throat, its pale belly.
        int worn=int(wear.w+.5);
        #ifdef NIGHT
          if(peltSkin(worn).a>0.) base=.6*peltSkin(worn).rgb;
          else if(worn==${WEAR.shines}) base=vec3(.8,1.,.8);
          else if(worn>0) base*=mix(1.,.24,peltMark(wear.xyz,worn));
        #endif
        #ifndef NIGHT
          if(peltSkin(worn).a>0.) base=peltSkin(worn).rgb;
          else if(worn==${WEAR.shines}) base=mix(vec3(.62,1.,.74)/wash,vec3(.78,1.,.87),smoothstep(.55,.95,wash.r));
          else if(worn>0) base=mix(base,peltDark(base),peltMark(wear.xyz,worn));
          if(kind==${tile.evening}) base=mix(vec3(1.,.83,.46)/wash,base,smoothstep(.62,.97,wash.b));
          if(kind==${tile.flushed}) base=vec3(1.,.09,.03)*(.8+.2*base.g);
          if(kind==${tile.mound}) {
            // Level with the lawn it is the lawn; from there to either side by how it lies to the sun.
            float s=dot(n,sun)-.538;
            base=ground(world.xz)*(s>0. ? mix(vec3(1.),vec3(1.21,1.16,1.03),min(1.,s/.4)) : mix(vec3(1.),vec3(.5,.62,.68),min(1.,-s/.84)));
          }
          if(kind==${tile.bankside}) {
            float s=dot(normalize(n),sun)-.538;
            base=ground(world.xz)*(s>.13 ? vec3(1.09,1.065,.99) : s>-.12 ? vec3(1.) : s>-.27 ? vec3(.89,.945,.95) : vec3(.79,.885,.9));
          }
          if(kind==${tile.shade}) {
            base=mix(ground(world.xz),vec3(.025,.235,.265),.34);
          }
          if(kind==${tile.shore}) {
            base=ink.r>.29 ? vec3(.99,.868,.583) : ground(world.xz);
          }
          if(kind==${tile.pond}) {
            // A pen's pool and a garden's have the lake's light on them, closer together, and none on their shallows.
            vec2 lies=world.xz+origin;
            base=mix(base,vec3(.95,1.,.912),glints(1.7*vec2(lies.x-lies.y,lies.x+lies.y))*(1.-smoothstep(.12,.4,base.r)));
          }
          if(kind==${tile.lagoon}) {
            // Running light on broad shallows and the far reef.
            vec2 lies=world.xz+origin, p=vec2(lies.x-lies.y,lies.x+lies.y);
            float swell=sin(.029*p.y+.74*sin(.032*p.x))+.62*cos(.017*p.x-.014*p.y);
            float reef=sin(.051*p.y+.072*p.x)+.63*sin(.083*p.y-.054*p.x)+.41*cos(.123*p.y+.073*p.x);
            float fleck=sin(.57*p.y-.55*time+.83*sin(.15*p.x)+reef)+.61*cos(.129*p.x+.24*p.y+.32*time+1.4*swell);
            float white=smoothstep(1.41,1.75,fleck+.29*cos(.33*p.y+.034*p.x));
            base+=vec3(.057,.054,.021)*swell+vec3(.43,.32,.21)*white;
            base+=vec3(.016,.072,.032)*smoothstep(.66,1.94,reef);
          }
          vec3 tint=n.y>.77 ? vec3(1.) : dot(n,sun)>.24 ?
            vec3(.99,.98,.95) : vec3(.77,.84,.89);
          gl_FragColor=vec4(base*((kind==1||kind==7||kind==5||kind==12||kind==${tile.evening}||kind==${tile.slope}||kind==${tile.mound}||kind==${tile.bankside}||kind==${tile.gateSign})?vec3(1.):tint),1.);
        #else
          vec3 ray=world-cameraPosition;
          float distanceToEye=length(ray);
          vec3 eye=normalize(ray);
          float fog=fogAmount(distanceToEye);
          // R226 (FAR_FRONT): a station's own walls (a quarter over their kind) cut the fog out to where its far painting takes over.
          if(abs(fract(ink.w)-.25)<.1) fog*=1.-${f(1 - front.hutFog)}*smoothstep(${f(front.clearFrom)},${f(front.clearBy)},distanceToEye);
          // A narrow bank above the ground, with the zenith kept completely black.
          vec3 haze=dp.fog.colour;
          // The land stands dark against the lit air also where it rises over the horizon, as it lies under it (2026-12-25: huts and tanks past the fog hung in the air wherever their ground was a bank).
          bool farland=kind==${tile.farland};
          if(farland && distanceToEye<dp.fog.far-1.5) discard;
          if(!dp.interior && (farland || kind==2 || kind==3 || kind==${tile.land})) haze+=horizon(eye,time)*farGround(distanceToEye);
          else if(kind==16 || distanceToEye>dp.fog.near) haze+=air(eye,time);
          // R279: a house's own faces (built.house, two fifths over their kind) go black in the fog, as its outline is that takes over from them.
          float gone=smoothstep(95.,210.,distanceToEye);
          if(kind==${tile.skyline} || abs(fract(ink.w)-.4)<.05) haze*=mix(.24*smoothstep(25.,40.,distanceToEye),1.,gone);
          else if(kind!=16) haze*=1.-dp.roofed;
          if(abs(fract(ink.w)-${HOLDS})<.02) haze=mix(vec3(.05,.063,.067),haze,smoothstep(43.,56.,distanceToEye));
          if(kind==${tile.skyline}) {
            // R279: a heart is known by its shape: what is left of a house in the fog is where the lit air stops.
            // It takes over from the house itself where that is all but black, and comes out of the black as the air comes between.
            if(distanceToEye<25.) discard;
            inAir=gone;
            outputInk(haze,1.,gone);
            return;
          }
          if(kind>=${tile.wicket} && kind<=${tile.beaconWhite}) {
            bool gate=kind==${tile.wicket};
            float fade=gate?smoothstep(43.,56.,distanceToEye):smoothstep(215.,245.,distanceToEye);
            if(fade>=1.) discard;
            float sunward=.68+.32*max(0.,dot(n,normalize(dp.toward)));
            float sky=gate?.87:mix(.66,.47,smoothstep(15.,100.,distanceToEye));
            vec3 coat=kind==${tile.beaconWhite}?base:base*sunward*sky;
            // The bars of a tall mark hung in the sky where its posts were thinner than a point of the picture (R416): they go sooner.
            inAir=gate?max(fade,.8*smoothstep(33.,50.,distanceToEye)):fade;
            outputInk(mix(coat,haze,fade),1.,fade);
            return;
          }
          if(kind==${tile.breath}) {
            // Modulate the portrait itself so mist cannot leak over the steel.
            vec2 pane=vec2(-local.x,.6-local.z)/.34;
            float grain=texture2D(patina,pane*.41).r;
            float plume=length((pane-vec2(.63,-.28))*vec2(.89,1.26));
            float fogged=1.-smoothstep(.19,.66,plume+.16*grain-.13*sin(time*2.513));
            float rim=smoothstep(.65,1.,length(pane));
            vec3 skin=base*(.93+.15*grain-.38*rim);
            outputInk(mix(skin,vec3(.79,.87,.82),fogged*(.52+.26*grain)),1.,0.);
            return;
          }
          ${flightFragment}
          if(kind==${tile.wayOut}) {
            if(!gl_FrontFacing) discard;
            float fade=smoothstep(275.,320.,distanceToEye);
            vec3 face=signInk(printUV,ink.rgb);
            inAir=fade;
            outputInk(mix(face,haze,fade+.08*fog*(1.-fade)),1.,fade);
            return;
          }
          if(kind==${tile.frontage} || kind==${tile.apron}) {
            if(!gl_FrontFacing) discard;
            // Drawn over the near building by "fades", which mixes the two: let through a pixel at a time it was a screen of dots
            // for eleven metres of the walk (2026-12-23).
            float over=kind==${tile.frontage}?smoothstep(${f(front.fromMetres)},${f(front.toMetres)},distanceToEye):1.;
            if(over<=0.) discard;
            float fade=smoothstep(255.,${frontageReach-16}.,distanceToEye);
            if(kind==${tile.apron}) {
              float r=length(local.xz);
              if(r>=1. || distanceToEye>80.) discard;
              float light=(1.-smoothstep(.25,1.,r))*(1.-smoothstep(42.,80.,distanceToEye))
                          *smoothstep(18.,34.,local.y);
              vec3 pavingStone=pavingAt(world.xz);
              vec3 ground=mix(pavingStone*.05,haze,fog*smoothstep(22.,34.,distanceToEye));
              outputInk(mix(ground,base*(.5+.46*pavingStone),light),1.,light);
              return;
            }
            if(printUV.x>0.) {
              vec4 face=frontage(printUV,distanceToEye,dot(n,-eye));
              if(face.a<.5) discard;
              base=face.rgb;
            }
            vec2 spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
            float air=.12*smoothstep(55.,260.,distanceToEye);
            float near=smoothstep(22.,44.,distanceToEye);
            base*=mix(.73,1.,near);
            outputInk(mix(mix(base*vignette(spot),haze,air),haze,fade),1.,fade);
            gl_FragColor.a=over;
            return;
          }
          if(kind==${tile.runwaySign}) {
            if(!gl_FrontFacing || distanceToEye>92.) discard;
            float range=smoothstep(70.,92.,distanceToEye);
            float wear=texture2D(patina,vec2(local.x+local.z,-world.y)/4.).r;
            vec3 glass=base*(.74+.29*wear)*(.64+.36*smoothstep(9.,36.,distanceToEye));
            inAir=range;
            outputInk(mix(glass,haze,range),1.,range);
            return;
          }
          // At the last bay, the post is less than a pixel wide. Leave a
          // dark cut in the mist right up to the camera's far plane.
          bool timber=kind==${tile.bankRail};
          thing=kind!=2 && kind!=3 && kind!=${tile.land} && kind!=${tile.stone} && kind!=${tile.paddock} && kind!=${tile.paving} && kind!=${tile.kerb} && kind!=${tile.water} && kind!=${tile.bank} && kind!=${tile.moat} && kind!=${tile.brook} && kind!=${tile.pond} && kind!=${tile.lip} && kind!=4 && abs(stands*gl_FragCoord.w-1.)<.5;
          if(timber && distanceToEye>=dp.fog.far) {
            outputInk(haze,.12,0.); return;
          }
          if(kind==16 || farland || distanceToEye>=dp.fog.far) {
            int count=lightCount(world.y);
            for(int i=0;i<count;i++) {
              vec3 toLamp=lamps[i].xyz-cameraPosition;
              haze+=vapour(i,toLamp,dot(toLamp,toLamp),eye,0.,dp.fog.far);
            }
            // The land out there goes into it as it always did (farGround).
            if(farland) inAir=.85*smoothstep(${FAR_GROUND.fromMetres.toFixed(1)},${FAR_GROUND.toMetres.toFixed(1)},distanceToEye);
            outputInk(haze,1.,1.); return;
          }
          vec3 axis=abs(n);
          vec2 face=axis.y>.7?world.xz:vec2(axis.x>axis.z?world.z:world.x,-world.y);
          #ifdef LOOK_HELD
          // The seams and rivets of a painted wall, fast to the world, went over his hands and his guns as he walked (2026-12-31).
          float dirt=.8;
          #else
          // Each thing is worn by itself, told by its ink and its stuff: one crack ran straight on through lintel, sign and door, one stain through a wall and the cabinet before it (outside look at 336, row 6).
          face+=${print.wear.every.toFixed(1)}*fract(sin(vec2(dot(floor(ink.rgb*255.+.5),vec3(.1271,.3117,.0747)),dot(floor(ink.rgb*255.+.5),vec3(.2695,.1833,.4219)))+float(kind)*vec2(.731,.417))*437.585);
          float dirt=markedOnce(patina,face/${print.wear.every}.,${box(MARKS.enamel[0])},${box(MARKS.enamel[1])},vec4(0.),vec2(0.),vec3(.2,.38,.38)).r;
          // At touching distance even the middle of a flat panel can
          // cover the view. Pick out a smaller course of seams and rivets.
          if(!dp.interior && axis.y<.7 && distanceToEye<2.3 && kind!=15) {
            float cut=texture2D(patina,face/.94).r;
            dirt*=1.+(cut-.80)*(1.-smoothstep(.9,2.3,distanceToEye));
          }
          #endif
          bool pavingStone=kind==3;
          bool earth=kind==2||kind==${tile.paddock}||kind==${tile.land};
          bool water=kind==${tile.pond}||kind==${tile.water}||kind==${tile.moat}||kind==${tile.brook};
          if(pavingStone||earth||water||kind==${tile.bank}) dirt=.74;
          // The sealed service side of the station. Repeat its wayfinding
          // shield between real seams, on both faces of the wall.
          if(kind==${tile.security}) {
            // 534 (far-11, 2026-12-27: "the word SECURITY and its shield stand MIRRORED"): the wall's front as it was cut, and not as the hut stands: the huts are turned to their
            // ways since 2026-12-26, and by the world's normal the word ran backwards on every one that stood the other way round.
            vec3 own=cross(dFdx(local),dFdy(local));
            float x=abs(own.x)>abs(own.z)?-sign(own.x)*local.z:sign(own.z)*local.x;
            // The short gun rack has its own UV, one little badge per bay.
            vec2 uv=printUV.x>0.?vec2(printUV.x*3.-.115,(local.y-1.65)/.34+.5):
                                  vec2(x/1.28,(local.y-1.65)/.57+.5);
            if(printUV.x<0.) {
              uv=vec2((gl_FrontFacing?1.:-1.)*(printUV.x+.5)*2.25+.5,(printUV.y-.21)*3.+.5);
              // Wire inside the glass, dark edges where it meets the frame.
              base*=.87+.27*step(.085,fract(printUV.y*8.));
            }
            float band=abs(uv.y-.5);
            base=band<.54?vec3(.065,.26,.29):base;
            if(band<.5) {
              vec2 stamp=vec2((fract(uv.x)-.5)*1.55+.5,uv.y);
              float stencil=abs(stamp.x-.5)<.5?texture2D(patina,stamp).g:0.;
              base=mix(base,uv.y<.37?vec3(1.,.94,.72):vec3(.99,.69,.14),stencil);
              if(abs(fract(uv.x)-.5)>.475) base=vec3(.035);
            } else if(band<.6) base=vec3(.81,.52,.15);
          }
          if(kind==${tile.shutter} || kind==${tile.hatch}) {
            vec2 palm=vec2((local.x-.14)*2.1+.5,(local.y-1.96)*1.84+.5);
            if(kind==${tile.hatch}) palm=vec2((local.x-.31)*2.5+.5,(local.y-1.52)*2.+.5);
            if(all(lessThan(abs(palm-.5),vec2(.5)))) {
              float hand=texture2D(patina,palm).b;
              base=mix(base,vec3(.21,.105,.057),hand);
            }
          }
          bool flush=kind==${tile.flushed};
          bool fold=kind==${tile.flank}||kind==${tile.joint};
          bool animal=kind==4||kind==${tile.display}||flush||fold;
          if(animal)dirt=.58+.25*texture2D(scales,(local.zy+local.x*vec2(.63,.37))/2.8).r;
          if(fold && distanceToEye<4.) {
            // A dark valley followed by a taut pale lip. Wrap across the
            // rotating joint, run down and back across the ribs. Coordinates
            // are those of the cut, so the folds travel with an instanced leg.
            float wave=local.z+.32*local.x;
            float rib=local.z+.29*local.y+.13*sin(2.8*local.y+local.z)+.09*abs(local.x);
            float joint=local.y+.08*cos(3.2*wave)+.05*local.x;
            float u=kind==${tile.flank}?rib*1.48:joint*3.13;
            float line=fract(u+.06*sin(3.2*u));
            float ridge=smoothstep(.09,.13,line)*(1.-smoothstep(.14,.28,line));
            float valley=1.-smoothstep(.04,.11,line);
            float ends=.78+.22*cos(3.*(kind==${tile.flank}?local.y:wave)+floor(u));
            dirt*=1.+(.46*ridge-.6*valley)*ends*(1.-smoothstep(2.,4.,distanceToEye));
          }
          if(kind==10)dirt=.9;
          float stock=luma(base)*(${print.wear.base}+${print.wear.dirt}*dirt);

          // Full strips can overlap at junctions. A lighter value leaves no stripe across the exit.
          // Lift only the upward face at a walking angle. Keep close-ups and tunnel walls unchanged.
          float guide=pavingStrip && n.y>.77 ? smoothstep(-.5,-.18,eye.y) : 0.;
          stock*=1.+.08*guide;
          float scarlet=smoothstep(.40,.62,base.r-max(base.g,base.b));
          if(animal||kind==10)scarlet=0.;
          if(kind==3||kind==2)scarlet=0.;
          float wet=pavingStone?(.11+.89*smoothstep(-.12,.01,base.b-base.r)):0.;
          float light;
          vec3 bounce, shine, glow;
          vec2 spot;
          // R265: in the rain nothing shines of itself but what is lit: the paints that by today's night give back more than falls on
          // them (so that they are found in the dark) give back a share of that.
          float dull=dp.rain.film>0. ? .38 : 1.;
          bool lip=kind==${tile.lip};
          float reflective=timber ? .68*dull : kerb||lip ? .95 : kind==${tile.track} ? .34 : .16*guide;
          illuminate(world,n,eye,distanceToEye,wet>.01?wet:0.,kind,reflective,light,bounce,shine,glow,spot);
          // Baked pool from the emergency strips, shared across the seam
          // at dome Z +8 / tunnel Z -12. No extra far light or lamp slot.
          if(kind==${tile.threshold}||kind==${tile.tunnelFloor}) {
            float z=kind==${tile.tunnelFloor} ? local.z+20. : local.z;
            vec2 d=vec2(local.x*.83,(z-8.)*.35);
            light+=2.1*exp(-dot(d,d));
          }
          bool wall=kind==${tile.cladding}||kind==${tile.lab}||kind==${tile.dome};
          bool rail=kind==${tile.rail}, wire=kind==${tile.wire};
          if(kind==${tile.fence}||kind==${tile.lantern}||wall||rail||wire) {
            // Galvanised clamps at hand height. Keep the fittings larger than
            // two print pixels at 2 m and fade them before they can alias.
            float y=local.y-(rail?1.32:wire?.94:1.64);
            float x=local.x+.37*local.z;
            bool lampPost=kind==${tile.lantern};
            float along=abs(local.x)>abs(local.z)?local.z:local.x;
            // 2026-12-23: a straight wall reads its fittings along its own face. By the line above one that stands on its own X had
            // the same point of them all along it, the dark seam: a black band as long as the wall from 5 m in.
            if(kind==${tile.cladding}) along=axis.x>axis.z?world.z:world.x;
            if(kind==${tile.lab}) along=abs(local.x)>14.?local.z+1.9:abs(local.x)-8.92;
            float u=wall?mod(along+.6,1.2)-.6:lampPost?x:mod(x+.23,.46)-.23;
            float plate=wall?.39:lampPost?.26:.22;
            float coat=stock;
            if(abs(y)<plate) {
              coat=.14;
              if(abs(y)<plate-.031) coat=wall?.48:.75;
              if(wall) {
                if(abs(u)<.026) coat=.068;
                if(abs(y+.17)<.027) coat=.16;
                // A flask on the nursery panels and the torn arch at command.
                if(kind==${tile.lab}) {
                  if(abs(u)<.243 && y>-.165 && y<.25) coat=.094;
                  if((abs(u)<.052 && y>.03 && y<.176) || (abs(u)<.082 && abs(y-.164)<.021)
                     || (y>-.107 && y<.049 && abs(u)<.088-y*.77)) coat=.87;
                  if(y>-.077 && y<-.023 && abs(u)<.056-y*.71) coat=.12;
                }
                if(kind==${tile.dome}) {
                  if(abs(y)<.159) coat=.08;
                  if(abs(u)>.04 && abs(u)<.26 && (abs(u)>.186 || y>.064) && abs(y)<.127) coat=.93;
                }
              } else if(lampPost) {
                if(abs(y)<.11 || abs(y-.174)<.029) coat=.09;
                if(abs(u)<.018 && abs(y)<.085) coat=.87;
              } else if(abs(y)<.094) coat=fract((u+.7*y)*4.7)<.52?.09:.86;
              vec2 bolt=vec2(abs(u)-(wall?.095:lampPost?.043:.1),abs(y)-plate+.079);
              if(length(bolt)<.04) coat=.06;
              if(length(bolt+vec2(0.,.006))<.026) coat=.97;
            }
            float amount=1.-smoothstep(2.6,5.,distanceToEye);
            if(wall && abs(y)<plate) coat*=.33+.83*dirt;
            stock=mix(stock,coat,amount);
            light+=amount*.13;
          }
          // The same grazing key across foliage, stone and stripped wood.
          if(kind==${tile.outcrop}) {
            scarlet=0.;
            light*=1.+.38*max(0.,n.y);
          }
          float gradient=light+luma(bounce);
          #ifdef LOOK_HELD
          // How warm its ink is: his skin, the grip's wood, brass.
          float own=smoothstep(.08,.2,base.r-base.b)*(1.-scarlet);
          #endif
          if(kind==7) light+=.59;
          if(kind==12) light+=1.2;
          if(kind==5) light=2.8;
          // Leave the paper treatment on held kit. Only leaflet and red
          // enamel occur both in the hand and further out in the scene.
          float colour=dp.interior?0.:(kind==15||kind==11?smoothstep(.59,.91,distanceToEye):1.);
          if(kind==15) light+=mix(.41,.20,colour)*dull;
          // Edited by look (round thirty, 2026-12-20, step 5: "bright silver filling the lower right quarter in the dark"):
          // a held piece drawn with LOOK_HELD_TONE (night.ts, PISTOL_HELD.tone) takes that share of its light. Round
          // thirty-one, step 6: taken after the held kit's paper lift just above (+.41 on the leaflet tile the pistol and
          // the glove are cut in), which the tone left whole and which lit them.
          #ifdef LOOK_HELD_TONE
          light*=LOOK_HELD_TONE; bounce*=LOOK_HELD_TONE; shine*=LOOK_HELD_TONE;
          #endif
          if(kind==9) light+=2.06;
          // Galvanised faces hold a sky reflection across the fog bank.
          // The ordinary radial cut still takes the last three metres.
          if(kind==${tile.armour}) {
            light+=(.48+.14*n.y+.06*abs(n.z))*(dull<1.?.24:1.);
            fog*=.24+.76*smoothstep(dp.fog.far-3.,dp.fog.far,distanceToEye);
          }
          if(kind==11) light+=.81*dull;
          if(kind==${tile.security}||kind==${tile.shutter}) light+=.22;
          if(kind==${tile.security} && printUV.x<0. && printUV.y>.41) light+=.7;
          if(kind==${tile.awning}) light+=.27*dull;
          if(kind==${tile.conduit}) {
            float pulse=arcOn;
            base=mix(base,vec3(.63,.39,1.),pulse);
            stock=luma(base);
            light+=.73*pulse;
          }
          if(timber) {
            float dry=1.-smoothstep(9.,16.,distanceToEye);
            // A pale rubbed edge catches the broad falloff of the hand light.
            light+=dp.eye.power*.25*dry*dull;
            fog*=.12;
          }
          vec3 paint=mix(printInk?copy(stock*light):vec3(stock*light),signal*(.018+light*.78)*dirt*1.62,scarlet);
          // Weathered local colour in the pools. Even the park's scarlet
          // roofs print as iron oxide. Reserve pure red for a working light.
          vec3 body=vec3(stock);
          if(colour>0. && !animal) {
            vec3 pigment=mix(vec3(luma(base)),base,cornerStone?1.:dull<1.?.56:.74)*(cornerStone?vec3(.92,.95,.97):vec3(.89,.98,.84));
            pigment=mix(pigment,dull<1.?vec3(.40,.15,.105):vec3(.68,.196,.116),scarlet*.83);
            if(timber && dull<1.) pigment=mix(vec3(luma(pigment)),pigment,.35)*vec3(.86,.98,1.02);
            #ifdef LOOK_HELD
            // At his very eye skin, wood and brass keep their own colour: soured as the world is, his hand before the head that kills him had the hide's blue, and was taken for a loose piece of it (look from outside, version 336).
            pigment=mix(pigment,base*vec3(1.04,.97,.92),own);
            #endif
            float value=stock/max(.015,luma(base));
            paint=mix(paint,pigment*value*min(1.23,light),colour);
            // Branch home/room-art: under the keepers' lamps a coloured light falls on the paint, not on its grey (0 outside).
            body=mix(body,pigment*value,dp.dyed);
            if(kind==11 && scarlet>.65) paint=signal*light*.8;
            if(kind==${tile.awning} && base.b>base.r) paint*=vec3(.95,1.57,1.69);
            // High water catches the same luminous air as the silhouette.
            if(kind==${tile.brook}) {
              // A stream over stones: short flecks that lie across its run and go with it, and the sky low along it.
              vec2 q=world.xz;
              float bend=sin(q.x*.35+q.y*.22)+.7*sin(q.y*.41-q.x*.17);
              float a=sin(q.x*3.1+q.y*1.7+bend*2.1-time*1.3), b=sin(q.y*5.3-q.x*2.2+bend*1.4+time*.9);
              float c=sin((q.x+q.y)*1.13+time*.4), d=sin(q.x*7.7-q.y*6.1+3.*c);
              float fleck=smoothstep(1.62,2.45,a+b+.8*c+.45*d);
              paint+=vec3(.17,.52,.52)*(.066+.03*a+.02*d)*(1.-smoothstep(.04,.6,-eye.y));
              paint+=vec3(.6,.82,.76)*fleck*(.05+.55*light);
            } else if(water) {
              float swell=sin(world.x*1.61+world.z*.73-.7*time);
              float ripple=sin(world.z*8.9+world.x*.96+time+1.64*swell);
              float white=smoothstep(1.53,1.91,ripple+swell);
              paint+=vec3(.17,.63,.62)*(.12+.095*ripple)*(1.-smoothstep(.04,.45,-eye.y));
              paint+=vec3(.61,.84,.75)*white*(.1+.78*light);
            }
          }
          if(animal) {
            // The night key picks out sky-facing planes and the edge of the
            // silhouette. Local lamps still model the face. No world-Y cutoff
            // across an animal feeding on the ground or standing on a ridge.
            float rim=pow(1.-clamp(dot(-eye,n),0.,1.),2.);
            float key=.18+.13*max(n.y,0.)+.32*rim;
            float grey=luma(base)*min(light+key,1.22)*dirt*1.28;
            #ifdef NIGHT_BODY
            // Lane/actors round ten (NIGHT_BODY): from its colours outward a risen hunter becomes the shape it is past
            // 24 m (FAR_SHAPES): its unlit parts darken and it cuts the fog, so its height reads against the ground's band.
            float away=smoothstep(${f(body.fromMetres)},${f(body.fullMetres)},distanceToEye);
            grey*=1.-away*${f(body.dim)}*(1.-clamp(light,0.,1.));
            fog*=1.-away*${f(body.clear)};
            #endif
            paint=printInk?copy(grey):vec3(grey);
            if(flush) {
              float catchLight=max(0.,dot(n,vec3(-.68,.4,.6)));
              paint=signal*(.19+.58*catchLight+.35*light+.25*rim)*dirt*(.64+1.8*luma(base));
            }
          }
          if(kind==10)paint=vec3(min(.99,light*1.39+.32));
          // Keep a narrow value range for bone and scales in deep fog.
          // The last few steps of RGB555 otherwise lose the whole animal.
          // Apply the same fog and the same 34 m cut after this key.
          if(animal||kind==10) paint*=1.+(flush?4.5:2.4)*smoothstep(.30,1.,fog);
          if(kind==${tile.alarm})paint=signal*(mod(time,1.25)<.625?1.:.35);
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          // Black sky. Only a thin, lit layer of mist hangs around knee height.
          // Over land with height (dp.mist.pool) it fills what lies below it.
          float over=world.y-dp.mist.height;
          float mist=exp(-mix(abs(over),max(0.,over),dp.mist.pool)*dp.mist.sharpness)*smoothstep(dp.mist.from,dp.mist.by,distanceToEye);
          ${coatGLSL}
          vec3 low=vec3(.59,.88,.79)*dp.mist.strength*mist;
          // Round eleven, the black meadow: wet lawn at a grazing look catches the mist bank, in its blades.
          if(kind==2 || kind==${tile.glade} || kind==${tile.summit} || kind==${tile.slope}) {
            float grazing=pow(1.-clamp(dot(-eye,n),0.,1.),dp.sheen.grazing);
            // In the grass's own colour, so it reads as wet lawn, not as the river's water.
            low+=vec3(.464,.537,.284)*dp.sheen.strength*grazing*smoothstep(dp.sheen.from,dp.sheen.by,distanceToEye);
          }
          // Bare ground is wet too, in its own colour.
          if(kind==${tile.land}) low+=base*dp.sheen.strength*.7*pow(1.-clamp(dot(-eye,n),0.,1.),dp.sheen.grazing)*smoothstep(dp.sheen.from,dp.sheen.by,distanceToEye);
          #ifdef NIGHT_BODY
          // NIGHT_BODY: the mist's light laid on its surface is what gave it the band's own grey; it cuts that too.
          if(animal) low*=1.-smoothstep(${f(body.fromMetres)},${f(body.fullMetres)},distanceToEye)*${f(body.clear)};
          #endif
          if(timber) low*=.12;
          // 2026-12-24 (new-1, new-2: "never saw a fence or a drop, only posts"): the stone along an open drop is level and wet, so that at a walker's look
          // the low sky lies along it out of any lamp, broken by the rain that runs over it; what it ends against is dark. No light of its own: turned
          // up at the sky it gives back what is there, and its side toward the drop a third of that.
          if(lip) {
            float grazing=pow(1.-clamp(dot(-eye,n),0.,1.),1.5);
            vec2 drop=floor(world.xz*30.);
            float hit=step(.978,fract(sin(dot(drop,vec2(12.98,78.23))+floor(time*7.+fract(sin(dot(drop,vec2(39.3,11.1)))*91.7)*7.)*1.7)*43758.5));
            float runs=.82+.18*sin(world.x*7.1+world.z*5.3-time*3.1)*sin(world.x*2.3-world.z*3.7+time*1.3);
            float sky=mix(.34,.20+.62*grazing,smoothstep(.5,.9,n.y));
            low=max(low*.4,base*vec3(.84,.98,1.)*.46*sky*runs+vec3(.30,.36,.37)*hit*smoothstep(.5,.9,n.y));
            fog*=.4;
          }
          vec3 surface=paint+bounce*max(vec3(.121),body)+shine+low;
          // R265: the same rain on everything (illumination.ts wetSheen); the ground's own wet is its highlights' and the print's.
          #ifdef LOOK_HELD
          if(dp.rain.held>0.) surface+=wetSheen(world,n,eye,.4,dirt)*dp.rain.held*(1.-.8*own)+base*mix(skylight,vec3(1.75,1.28,1.02),own)*dp.rain.fill*(.45+.55*max(0.,n.y));
          #else
          if(dp.rain.film>0. && !animal && !water && kind!=${tile.land} && world.y>.14 && distanceToEye<18.)
            surface+=wetSheen(world,n,eye,0.,dirt)*dp.rain.film*(1.-smoothstep(9.,18.,distanceToEye))*(1.-smoothstep(.9,1.5,light));
          #endif
          ${smearGLSL}
          // Backlit indicators. Keep the gaps dark under a torch and
          // lift the filament through the first bank of fog.
          if(kind==${tile.lens}) surface=base*(1.+.95*fog);
          if(kind==${tile.interlock}) {
            surface=base;
            fog*=.15+.85*smoothstep(dp.fog.far-3.,dp.fog.far,distanceToEye);
          }
          if(kind==${tile.counterSign}) surface=base*(1.+2.1*fog);
          if(kind==${tile.security} && printUV.x<0. && printUV.y>.41)
            surface=mix(surface,vec3(1.,.73,.36)*(1.+2.1*fog),smoothstep(7.,18.,distanceToEye));
          if(kind==${tile.rackGlass}) surface=mix(base,vec3(1.,.79,.44)*1.25,smoothstep(18.,24.,distanceToEye));
          if(kind==${tile.socket}) surface=texture2D(sheet,printUV).rgb*(1.+.95*fog);
          // R371: with the lamps' current gone from the keepers' rooms nothing down there shines of itself.
          if(dp.current<1. && (kind==${tile.lens} || kind==${tile.interlock} || kind==${tile.counterSign} || kind==${tile.socket} || kind==${tile.rackGlass} || kind==5 || kind==7 || kind==9 || kind==12)) surface*=dp.current;
          // Out of doors a pane that burns, burns as far as it is seen: fogged as a wall is, a street lamp was a grey lantern with one bright square in it till one stood under it (outside look at 336, rows 4 and 12).
          if(kind==5 && !dp.interior) { surface=max(surface,vec3(1.,.77,.42)*1.3*smoothstep(4.,9.,distanceToEye)*dp.current); fog*=.12; }
          float edge=vignette(spot);
          // Let silhouettes cut the bank until the very last metres.
          float veil=fog*smoothstep(dp.fog.near+(.53*(dp.fog.far-dp.fog.near)),dp.fog.far,distanceToEye);
          vec3 outInk=(surface*(1.-fog)+glow)*edge+haze*veil;
          // Lane/actors round sixteen, step 5 (PAINTED_NEAR): out of the lamps a painted animal is no darker than its far shape
          // past 24 m (FAR_SHAPES: a dark of its coat), carried in to where its own colours read, its markings and form kept.
          if(dyed && !flush && kind!=${tile.pin} && kind!=${tile.tooth}) {
            float carried=smoothstep(${f(painted.fromMetres)},${f(painted.fullMetres)},distanceToEye);
            float facing=pow(1.-clamp(dot(-eye,n),0.,1.),2.);
            float shade=${f(painted.shade)}+${f(1 - painted.shade)}*clamp(max(n.y,0.)+facing,0.,1.);
            vec3 farInk=mix(${farColour},base,${f(far.coatShare)});
            outInk=max(outInk,farInk*shade*carried);
          }
          #ifdef NIGHT_BODY
          if(coat==${tile.pelt} && printUV.y> -1.5 && kind!=${tile.pin}) {
            float sky=smoothstep(-.32,.65,n.y);
            if(kind==${tile.display} || flush) sky=max(sky,1.45);
            // Wet flank during knockdown, then the trailing tail.
            if(printUV.y<-.5) sky*=1.95;
            if(printUV.y>4.5) sky=1.35+sky;
            if(kind==${tile.tooth}) sky=1.9;
            outInk=max(outInk,vec3(.23,.27,.28)*sky*smoothstep(8.,15.,distanceToEye));
          }
          #endif
          // The rescuer's wet cap, armbands and pack tape catch the sky
          // above a black walk. Keep the moving elbows distinct from the
          // hunter's cold flank. V=-2 retires the key on landing.
          if((coat==${tile.uniform} || coat==${tile.scotchlite}) && printUV.y<-.5 && printUV.y>-1.5) {
            float edgeLight=.36+.64*smoothstep(-.53,.64,n.y);
            float tape=coat==${tile.scotchlite} ? .93 : .42;
            outInk=max(outInk,base*tape*edgeLight*smoothstep(8.,15.,distanceToEye)*(1.-smoothstep(18.,26.,distanceToEye)));
          }
          // A wet shoulder catches the same amber sky as the eye.
          if(animal && flush && abs(printUV.y-3.)<.5)
            outInk=max(outInk,vec3(.71,.16,.055)*smoothstep(6.,14.,distanceToEye));
          float transition=smoothstep(.05,.23,gradient)*(1.-smoothstep(.45,.82,gradient));
          outputInk(outInk,1.,max(transition,veil));
        #endif
      }`,
  })
  // Every other cut has no hide of its own and is not given one.
  Object.assign(stock.defaultAttributeValues, { pelt: [0, 0, 0, 0], sway: [0, 0] })
  // From far off a cut in these is drawn in a simpler form (src/gfx/form): they are one ink all over, and nothing is printed on them by its place on the cut. An animal's hide and teeth are not among
  // them: of an animal nothing is ever given up (R464).
  if (!night) drawnPlain(stock, [tile.enamel, tile.cap, tile.enamelRed, tile.skin, tile.leaflet, tile.brush])
  /** The same for things drawn together, each where a picture of places says it is (joined-movers.ts). */
  const stockAt = night ? undefined : (places: T.Texture): T.ShaderMaterial => {
    const m = stock.clone()
    m.uniforms = { ...stock.uniforms, places: { value: places } }
    m.defines = { ...stock.defines, MOVES: 1 }
    m.defaultAttributeValues = stock.defaultAttributeValues
    return m
  }
  // The far painting of a building over the near one (frontage.ts selectFrontage): the same print, mixed with what is under it.
  const fades = night ? stock.clone() : undefined
  if (fades) {
    fades.uniforms = stock.uniforms
    fades.defaultAttributeValues = stock.defaultAttributeValues
    fades.transparent = true
  }
  // A single impression per pixel, even under overlapping canopies. With `places`, a picture of where each thing is, a corner is told by its thing's own metres (moving-shadows.ts).
  const cast = (places?: T.Texture) => new T.ShaderMaterial({
        ...(places ? { defines: { MOVES: 1 } } : {}),
        transparent: true,
        side: T.DoubleSide,
        forceSinglePass: true,
        depthWrite: false,
        stencilWrite: true,
        stencilFunc: T.EqualStencilFunc,
        stencilRef: 0,
        stencilZPass: T.IncrementStencilOp,
        uniforms: { sun: { value: sun }, ...holes, ...(places ? { places: { value: places } } : {}) },
        // What stands in a sunk pen throws its shadow on that pen's ground, and so does what stands by it and whose shadow falls in. By the corners alone: a fragment that
        // may be thrown away is worked out before the stencil can turn it down, and under a tree a picture took a second (2026-12-27).
        vertexShader: `
          uniform vec3 sun;
          ${holesGLSL}
          #ifdef MOVES
          ${placeOf}
          #endif
          void main(){
            vec2 fall=sun.xz*.49/max(.26,sun.y);
            vec3 p=position;
            #ifdef MOVES
              p=(placeOf()*vec4(p,1.)).xyz;
            #endif
            float deep=0.;
            if(holeCount>0){
              // The pens' places are the scene's metres; a caster's, those of whatever it was set up in: a zone beside the one in view stands at a corner of its own (till 2026-12-29 its shadows lay in the other).
              vec2 on=(modelMatrix*vec4(p,1.)).xz;
              deep=holeAt(on);
              if(deep==0.) deep=holeAt(on-fall*p.y);
            }
            p.xz-=fall*(p.y+deep);
            p.y=.074-deep;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader: `
          void main(){ gl_FragColor=vec4(.025,.235,.265,.34); }`,
      })
  const shadow = night ? undefined : cast()
  // Its corners are laid on the ground by this very way (`fall` in the shader).
  if (shadow) drawnPlain(shadow, [0], () => { const k = 0.49 / Math.max(0.26, sun.y); return [sun.x * k, 1, sun.z * k] })
  const shadowAt = night ? undefined : (places: T.Texture) => cast(places)
  let sources: readonly Light[] = []
  function setLights(state: Lighting) {
    if (state.sun) sun.set(...state.sun).normalize()
    if (state.wash) wash.set(...state.wash)
    adjust(model, state)
    if (state.print !== undefined) printInk.value = state.print
    if (state.viewport) viewport.set(...state.viewport)
    if (state.time !== undefined) lightUniforms.time.value = state.time
    if (state.wind !== undefined && lightUniforms.wind) lightUniforms.wind.value = state.wind
    if (state.lamps) sources = state.lamps
    if (!night) return
    const clock = lightUniforms.time.value
    const arcOn = Number(Math.sin(clock*5.1) + .45*Math.sin(clock*37) > .32)
    lightUniforms.arcOn.value = arcOn
    const breath = .78 + .22*Math.cos(4*clock + 1.8)
    // Preserve priority through the 16-slot cut. Group the lights under the
    // vault last. No ray entirely above the roof can see their air or spill.
    let active = sources.length > lampSlots ? sources.slice(0, lampSlots) : sources
    lightUniforms.lampCount.value = lightUniforms.deckCount.value = active.length
    const landing = active.find(l => l[5] === 'runway')
    if (landing && active.some(l => l[5] === 'vault')) {
      const roof = active.filter(l => l[5] !== 'vault')
      lightUniforms.deckCount.value = roof.length
      lightUniforms.deckY.value = landing[1] - .42
      active = roof.concat(active.filter(l => l[5] === 'vault'))
    }
    lamps.forEach((lamp, i) => {
      const entry = active[i]
      if (!entry) {
        lamp.set(0, 0, 0, 0)
        return
      }
      const [x, y, z, power,, pool] = entry
      lamp.set(x, y, z, power)
      const [reach, peak, spread, air] = poolShape(entry)
      const pulse = pool === 'arc' ? arcOn : power < 0 && pool !== 'flare' ? breath : 1
      const width = power < 0 ? model.glow.red/2.9 : model.glow.white/1.85
      const inverseReach = 9 / (model.lamp.reach * reach)
      falloff[i]!.set(inverseReach**2, peak*pulse, spread*model.lamp.spread/.14, width/(air*air))
      const colour = tint[i]!
      const glow = model.glow.strength * Math.min(4, Math.abs(power))*pulse
      if (pool === 'sodium' || pool === 'tunnel' || pool === 'door') colour.set(1, .79, .43, glow)
      else if (pool === 'exit') colour.set(.6, 1, .72, glow)
      else if (pool === 'cold') colour.set(.72, .93, 1, glow)
      else if (pool === 'ember') colour.set(1, .5, .2, glow)
      else if (pool === 'brood') colour.set(1, .58, .24, glow)
      else if (pool === 'sky') colour.set(.5, .72, 1, glow)
      else if (pool === 'glass') colour.set(.42, 1, .58, glow)
      else if (pool === 'spit') colour.set(.52, .8, 1, glow)
      else if (pool === 'tube') colour.set(.86, .98, 1, glow)
      else if (pool === 'beam') colour.set(1, .95, .8, glow)
      else if (pool === 'hall') colour.set(1, .84, .55, glow)
      else if (pool === 'street') colour.set(1, .84, .54, glow)
      else if (pool === 'torch') colour.set(1, .76, .48, glow)
      else if (pool === 'arc') colour.set(.55, .29, 1, glow)
      else if (entry[6] !== undefined) colour.set(...entry[6], glow)
      else if (power < 0) colour.set(...print.signal, glow)
      else colour.set(1, 1, 1, glow)
    })
  }
  const bytes = Object.values(maps).reduce((sum, t) => {
    const n = t.image.width
    return sum + (t.generateMipmaps ? (4 * n * n - 1) / 3 : n * n) * 4
  }, 0)
  // A background pass, independent of scene scale and camera translation.
  const sky = night ? new T.BufferGeometry() : undefined
  if (sky) {
    sky.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    sky.setAttribute('paint', new T.Float32BufferAttribute([0, 0, 0, 16, 0, 0, 0, 16, 0, 0, 0, 16], 4))
  }
  function atmosphere() {
    if (!sky) throw Error('Only breach scenes use a sky pass')
    const pass = new T.Mesh(sky, stock)
    pass.frustumCulled = false
    pass.renderOrder = 10
    return pass
  }
  /** The sunk pens of what is drawn next, as their ground's rectangles and how deep it lies; none of them, and the lawn is whole. */
  function setHoles(of: readonly { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly deep: number }[]): void {
    const n = (holes.holeCount.value = Math.min(HOLES, of.length))
    for (let i = 0; i < n; i++) { const h = of[i]!; holes.holes.value[i]!.set(h.x0, h.z0, h.x1, h.z1); holes.holeDeep.value[i] = h.deep }
  }
  return { night, stock, stockAt, fades, shadow, shadowAt, maps, lightUniforms, setLights, setGround, setOrigin, setHoles, atmosphere, bytes }
}
