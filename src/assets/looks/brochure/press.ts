import { adjust, lampSlots, lightGLSL, nightDefaults, type LightControls } from './illumination.ts'
import { NIGHT_PRINT as print } from '../../../core/data/look.ts'
import * as T from 'three'
import type { Look } from '../../../contract/assets.ts'
import { tile, type V } from './ink.ts'
import { paddock, plates, wear } from './plates.ts'

export type Light = [...V, number, import('./signals.ts').Signal?] // negative power selects a red safety lamp

export interface Lighting extends LightControls {
  /** World-space sun direction, pointing towards the light. */
  sun?: V
  /** Up to 16 world-space [x,y,z,power] tuples. Pass [] to turn all off. */
  lamps?: readonly Light[]
  time?: number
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

function printShop(night: boolean) {
  const maps = {
    sheet: plates(night),
    pen: paddock(night),
    lawn: wear('grass', night),
    paving: wear('path', night),
    ...(night ? { patina: wear('wall', true), scales: wear('skin', true) } : {}),
  }
  const viewport = new T.Vector2(320, 180)
  const lamps = Array.from({ length: lampSlots }, () => new T.Vector4(0, 0, 0, 0))
  const sun = new T.Vector3(-0.49, 0.55, 0.71).normalize()
  const model = structuredClone(nightDefaults)
  const lightUniforms = {
    dp: { value: model },
    lamps: { value: lamps },
    time: { value: 0 },
    viewport: { value: viewport },
  }
  const printInk = { value: true }
  const stock = new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: { ...(night ? { NIGHT: 1 } : {}) },
    uniforms: {
      ...Object.fromEntries(Object.entries(maps).map(([k, value]) => [k, { value }])),
      sun: { value: sun },
      printInk,
      ...lightUniforms,
    },
    vertexShader: `
      attribute vec4 paint;
      varying vec4 ink;
      varying vec3 world, norm, local;
      varying vec2 st, printUV;
      uniform vec2 viewport;
      void main() {
        mat4 transform=modelMatrix;
        #ifdef USE_INSTANCING
          transform*=instanceMatrix;
        #endif
        world=(transform*vec4(position,1.)).xyz;
        #ifdef NIGHT
          // Walkable undergrowth folds under the approaching player. Work
          // per vertex in world metres so a leaf can bend while its stem
          // stays put, including on instanced or scaled clumps.
          if(paint.w==${tile.brush}.) {
            vec2 offset=world.xz-cameraPosition.xz;
            float yieldToStep=1.-smoothstep(.78,2.18,length(offset));
            float height=world.y-transform[3].y;
            world.y-=height*.87*yieldToStep;
            world.xz+=offset*min(1.,height)*.46*yieldToStep;
          }
        #endif
        norm=normalize(mat3(transform)*normal);
        ink=paint;
        #ifdef USE_INSTANCING_COLOR
          if(paint.w==13.) ink.rgb=instanceColor;
          if(paint.w==${tile.display}. || paint.w==${tile.flushed}.)
            ink.w=instanceColor.r>0.5 ? ${tile.flushed}. : ${tile.display}.;
        #endif
        local=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        // Walked scenes can lay paths and paddocks at the same grade as the meadow.
        if(paint.w==2.) gl_Position.z+=.000002*gl_Position.w;
        st=uv;printUV=uv;
        #ifdef NIGHT
          if(paint.w==16.) {
            gl_Position=vec4(position.xy,1.,1.);
            vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
            world=cameraPosition+ray*mat3(viewMatrix)*38.;
          }
          // The water and bank stay at grade over the full meadow at grazing angles.
          if(paint.w==${tile.water}. || paint.w==${tile.bank}.) gl_Position.z-=.0095;
          else if(gl_Position.w>${print.snap.beyondMetres} && paint.w!=2. && paint.w!=3. && paint.w!=14. && paint.w!=${tile.kerb}. && paint.w!=${tile.paving}.) {
            vec2 grid=viewport*${print.snap.perPixel / 2}.;
            gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)/grid*gl_Position.w;
          }
          // Interpolate a second copy of the print in screen space.
          st*=gl_Position.w;
        #endif
      }`,
    fragmentShader: `
      varying vec4 ink;
      varying vec3 world,norm,local;
      varying vec2 st, printUV;
      uniform sampler2D sheet,lawn,paving,pen;
      uniform vec3 sun;
      #ifdef NIGHT
      uniform sampler2D patina,scales;
      ${lightGLSL}
      uniform bool printInk;
      void outputInk(vec3 colour, float edge) {
        if (printInk) gl_FragColor=vec4(screen(colour*edge),1.);
        else {
          gl_FragColor=sRGBTransferEOTF(vec4(colour,1.));
          #include <colorspace_fragment>
        }
      }
      #endif
      void main(){
        int kind=int(ink.w+.5);
        bool kerb=kind==${tile.kerb}, pavingStrip=kind==${tile.paving};
        if(pavingStrip) kind=3;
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
        if(kind==14) {
          base=texture2D(pen,printUV).rgb;
          vec2 offset=vec2(printUV.x,1.-printUV.y)*512.-vec2(383.,381.);
          vec2 id=vec2(offset.x-offset.y,offset.x+offset.y)*.7071/vec2(66.,85.);
          float lod=clamp(log2(67.*length(fwidth(id))),0.,2.);
          if(all(lessThan(abs(id),vec2(.5)))) {
            float digit=floor(255.*(id.x<0.?ink.r:ink.g)+.5);
            vec2 start=vec2(525.+53.*mod(digit,5.),807.+99.*floor(digit/5.));
            vec2 coords=start+vec2(2.,5.)+vec2(49.,89.)*vec2(fract(id.x*2.),id.y+.5);
            base=textureLod(sheet,vec2(coords.x,1024.-coords.y)/1024.,lod).rgb;
          }
        }
        if(kind==2) {
          base=texture2D(lawn,world.xz/12.).rgb;
          #ifndef NIGHT
            // Broad cuts and a dark, meandering verge beyond the stripes.
            vec2 p=world.xz;
            float swale=sin(p.x*.047+p.y*.019)+.57*cos(p.y*.085+p.x*.009);
            float band=step(.5,fract((p.x+.13*p.y)/17.));
            base*=.96+.04*band;
            base=mix(base,vec3(.47,.75,.32),.53*smoothstep(.34,1.35,swale));
            // The final mower pass follows the surveyed rectangle even where
            // the day map omits the hedge. Local coordinates survive stretching.
            float margin=320.-max(abs(local.x),abs(local.z));
            base=mix(vec3(.22,.57,.35),base,smoothstep(1.8,6.,margin));
          #endif
        }
        if(kind==3) base=texture2D(paving,world.xz/6.).rgb;
        #ifndef NIGHT
          vec3 tint=n.y>.77 ? vec3(1.) : dot(n,sun)>.24 ?
            vec3(.99,.98,.95) : vec3(.77,.84,.89);
          gl_FragColor=vec4(base*((kind==1||kind==7||kind==5||kind==12)?vec3(1.):tint),1.);
        #else
          vec3 ray=world-cameraPosition;
          float distanceToEye=length(ray);
          vec3 eye=normalize(ray);
          float fog=fogAmount(distanceToEye);
          // A narrow bank above the ground, with the zenith kept completely black.
          float bank=mistBank(eye.y);
          bank*=.84+.16*sin(eye.x*9.+eye.z*8.+time*.15);
          if(kind==16 || distanceToEye>=dp.fog.far) {
            outputInk(dp.fog.colour+vec3(bank),1.); return;
          }
          vec3 axis=abs(n);
          vec2 face=axis.y>.7?world.xz:vec2(axis.x>axis.z?world.z:world.x,-world.y);
          float dirt=texture2D(patina,face/${print.wear.every}.).r;
          bool flush=kind==${tile.flushed};
          bool animal=kind==4||kind==${tile.display}||flush;
          if(animal)dirt=.58+.25*texture2D(scales,(local.zy+local.x*vec2(.63,.37))/2.8).r;
          if(kind==10)dirt=.9;
          float stock=luma(base)*(${print.wear.base}+${print.wear.dirt}*dirt);

          // Full strips can overlap at junctions. A lighter value leaves no stripe across the exit.
          // Lift only the upward face at a walking angle. Keep close-ups and tunnel walls unchanged.
          float guide=pavingStrip && n.y>.77 ? smoothstep(-.5,-.18,eye.y) : 0.;
          stock*=1.+.38*guide;
          float scarlet=smoothstep(.40,.62,base.r-max(base.g,base.b));
          if(animal||kind==10)scarlet=0.;
          if(kind==3||kind==2)scarlet=0.;
          float wet=kind==3?pow(smoothstep(.34,.81,luma(base)),2.):0.;
          float light;
          vec3 bounce, shine, glow;
          vec2 spot;
          float reflective=kerb ? 1.65 : .44*guide;
          illuminate(world,n,eye,distanceToEye,wet>.01?wet:0.,kind,reflective,light,bounce,shine,glow,spot);
          // Baked pool from the emergency strips, shared across the seam
          // at dome Z +8 / tunnel Z -12. No extra far light or lamp slot.
          if(kind==${tile.threshold}||kind==${tile.tunnelFloor}) {
            float z=kind==${tile.tunnelFloor} ? local.z+20. : local.z;
            vec2 d=vec2(local.x*.83,(z-8.)*.35);
            light+=2.1*exp(-dot(d,d));
          }
          if(kind==7) light+=.59;
          if(kind==12) light+=1.2;
          if(kind==5) light=2.8;
          if(kind==15) light+=.41;
          if(kind==9) light+=2.06;
          if(kind==11) light+=.81;
          vec3 paint=mix(printInk?copy(stock*light):vec3(stock*light),signal*(.018+light*.78)*dirt*1.62,scarlet);
          if(animal) {
            // The night key picks out sky-facing planes and the edge of the
            // silhouette. Local lamps still model the face. No world-Y cutoff
            // across an animal feeding on the ground or standing on a ridge.
            float rim=pow(1.-clamp(dot(-eye,n),0.,1.),2.);
            float key=.18+.13*max(n.y,0.)+.32*rim;
            float grey=luma(base)*min(light+key,1.22)*dirt*1.28;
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
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          // Black sky. Only a thin, lit layer of mist hangs around knee height.
          float mist=exp(-abs(world.y-dp.mist.height)*dp.mist.sharpness)*smoothstep(dp.mist.from,dp.mist.by,distanceToEye);
          vec3 outInk=(paint+bounce*stock+shine+glow+vec3(dp.mist.strength)*mist)*(1.-fog)+(dp.fog.colour+vec3(bank))*fog;
          float edge=vignette(spot);
          outputInk(outInk,edge);
        #endif
      }`,
  })
  // A single impression per pixel, even under overlapping canopies.
  const shadow = night
    ? undefined
    : new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        forceSinglePass: true,
        depthWrite: false,
        stencilWrite: true,
        stencilFunc: T.EqualStencilFunc,
        stencilRef: 0,
        stencilZPass: T.IncrementStencilOp,
        uniforms: { sun: { value: sun } },
        vertexShader: `
          uniform vec3 sun;
          void main(){
            vec3 p=position;
            p.xz-=sun.xz*p.y*.49/max(.26,sun.y);
            p.y=.074;
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          }`,
        fragmentShader: `
          void main(){ gl_FragColor=vec4(.025,.235,.265,.34); }`,
      })
  function setLights(state: Lighting) {
    if (state.sun) sun.set(...state.sun).normalize()
    adjust(model, state)
    if (state.print !== undefined) printInk.value = state.print
    if (state.viewport) viewport.set(...state.viewport)
    if (state.time !== undefined) lightUniforms.time.value = state.time
    if (state.lamps)
      lamps.forEach((lamp, i) => {
        const entry = state.lamps![i]
        if (entry) lamp.set(entry[0], entry[1], entry[2], entry[3])
        else lamp.set(0, 0, 0, 0)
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
  return { night, stock, shadow, maps, lightUniforms, setLights, atmosphere, bytes }
}
