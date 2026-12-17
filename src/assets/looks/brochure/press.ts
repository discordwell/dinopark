import * as T from 'three'
import type { Look } from '../../../contract/assets.ts'
import { type V } from './ink.ts'
import { plates, wear } from './plates.ts'

export type Light = [...V, number] // negative power selects a red safety lamp

export interface Lighting {
  /** World-space sun direction, pointing towards the light. */
  sun?: V
  /** Up to 16 world-space [x,y,z,power] tuples. Pass [] to turn all off. */
  lamps?: readonly Light[]
  /** Start and end of the black fog, in metres. */
  fog?: [number, number]
  /** Intensity of the camera light. */
  eye?: number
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
    lawn: wear('grass', night),
    paving: wear('path', night),
    ...(night ? { patina: wear('wall', true), scales: wear('skin', true) } : {}),
  }
  const viewport = new T.Vector2(320, 180)
  const lamps = Array.from({ length: 16 }, () => new T.Vector4(0, 0, 0, 0))
  const sun = new T.Vector3(-.26, .55, .77).normalize()
  const fog = new T.Vector2(9, 34)
  const stock = new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: { ...(night ? { NIGHT: 1, LAMPS: lamps.length } : {}) },
    uniforms: {
      ...Object.fromEntries(Object.entries(maps).map(([k, value]) => [k, { value }])),
      sun: { value: sun },
      fogRange: { value: fog },
      eyePower: { value: .76 },
      time: { value: 0 },
      viewport: { value: viewport },
      lamps: { value: lamps },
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
        norm=normalize(mat3(transform)*normal);
        ink=paint;
        #ifdef USE_INSTANCING_COLOR
          if(paint.w==13.) ink.rgb=instanceColor;
        #endif
        local=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        st=uv;printUV=uv;
        #ifdef NIGHT
          if(gl_Position.w>.5 && paint.w!=2. && paint.w!=3.) {
            vec2 grid=viewport*2.;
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
      uniform sampler2D sheet,lawn,paving;
      uniform vec3 sun;
      #ifdef NIGHT
      uniform sampler2D patina,scales;
      uniform float time;
      uniform vec2 fogRange;
      uniform float eyePower;
      uniform vec4 lamps[LAMPS];
      uniform vec2 viewport;
      const vec3 signal=vec3(1.,.083,.022);
      float luma(vec3 c){ return dot(c,vec3(.29,.59,.12)); }
      vec3 copy(float x){
        return vec3(.84,.89,.88)*x+vec3(.16,.11,.12)*x*x;
      }
      vec3 screen(vec3 color){
        const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p=ivec2(gl_FragCoord.xy)%4;
        float stepper=(d[p.x+4*p.y]+.5)/16.;
        return floor(clamp(color,0.,1.)*31.+stepper)/31.;
      }
      #endif
      void main(){
        int kind=int(ink.w+.5);
        vec3 base=ink.rgb;
        vec3 n=gl_FrontFacing?norm:-norm;
        vec2 coord=st;
        #ifdef NIGHT
          coord=mix(printUV,coord*gl_FragCoord.w,.32);
        #endif
        if(kind==1 || kind==7 || kind==12){
          vec4 printInk=texture2D(sheet,coord);
          if(printInk.a<.47)discard;
          base=printInk.rgb;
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
          float fog=smoothstep(fogRange.x,fogRange.y,distanceToEye);
          if(distanceToEye>=fogRange.y) { gl_FragColor=vec4(0.,0.,0.,1.); return; }
          vec3 axis=abs(n);
          vec2 face=axis.y>.7?world.xz:vec2(axis.x>axis.z?world.z:world.x,-world.y);
          float dirt=texture2D(patina,face/4.).r;
          if(kind==4)dirt=.58+.25*texture2D(scales,(local.zy+local.x*vec2(.63,.37))/2.8).r;
          if(kind==10)dirt=.9;
          float stock=luma(base)*(.18+1.05*dirt);
          
          float scarlet=smoothstep(.40,.62,base.r-max(base.g,base.b));
          if(kind==4||kind==10)scarlet=0.;
          if(kind==3||kind==2)scarlet=0.;
          float lambert=max(0.,dot(n,normalize(vec3(.5,.8,-.3))));
          float light=.025+.064*lambert;
          vec3 bounce=vec3(0.),glow=vec3(0.);
          float wet=kind==3?pow(smoothstep(.34,.81,luma(base)),2.):0.;
          vec3 shine=vec3(0.);
          for(int i=0;i<LAMPS;i++){
            if(lamps[i].w==0.) continue;
            vec3 delta=lamps[i].xyz-world;
            float r=length(delta);
            float power=lamps[i].w;
            if(power<0.)power*=.78+.22*cos(4.*time+1.8);
            vec3 col=power<0.?signal:vec3(.93,1.,.98);
            float pulse=min(2.2,abs(power)*pow(max(0.,1.-r/8.),2.)/(1.+.14*r*r));
            float lit=.08+.92*max(0.,dot(n,normalize(delta)));
            if(power>0.)light+=pulse*lit;
            else bounce+=col*pulse*lit;
            // Pools of water break the long vertical reflection of each fixture.
            if(wet>.01 && r<14.) {
              vec3 h=normalize(normalize(delta)-eye);
              shine+=col*wet*pow(max(h.y,0.),63.)*abs(power)*.30/(1.+.025*r*r);
            }
            vec3 lamp=lamps[i].xyz-cameraPosition;
            float along=dot(lamp,eye);
            float offset=length(lamp-eye*along);
            if(along>0. && along<distanceToEye+.32)
              glow+=col*(.039*abs(power))*exp(-offset*(power<0.?3.2:2.2))*(1.-smoothstep(8.,32.,along));
          }
          vec2 spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
          light+=eyePower*exp(-dot(spot,spot)*7.)*max(0.,dot(-eye,n))*(1.-smoothstep(2.,16.,distanceToEye));
          if(kind==7) light+=.41;
          if(kind==12) light+=.8;
          if(kind==5) light=1.95;
          if(kind==9) light+=.46;
          if(kind==11) light+=.22;
          vec3 paint=mix(copy(stock*light),signal*(.018+light*.78)*dirt*1.62,scarlet);
          if(kind==4) {
            // The rust in the hide holds through the red separation.
            vec3 hide=mix(vec3(luma(base)),base,.88);
            paint=hide*light*dirt*1.48;
          }
          if(kind==10)paint=vec3(1.,.94,.83)*light*1.65;
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          vec3 outInk=(paint+bounce*stock+shine+glow)*(1.-fog);
          float edge=1.-.48*smoothstep(.34,1.1,length(spot));
          gl_FragColor=vec4(screen(outInk*edge),1.);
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
    if (state.fog) fog.set(...state.fog)
    if (state.viewport) viewport.set(...state.viewport)
    if (state.eye !== undefined) stock.uniforms.eyePower!.value = state.eye
    if (state.time !== undefined) stock.uniforms.time!.value = state.time
    if (state.lamps) lamps.forEach((lamp, i) => {
      const entry = state.lamps![i]
      if (entry) lamp.set(...entry)
      else lamp.set(0, 0, 0, 0)
    })
  }
  const bytes = Object.values(maps).reduce((sum, t) => {
    const n = t.image.width
    return sum + (t.generateMipmaps ? (4 * n * n - 1) / 3 : n * n) * 4
  }, 0)
  return { night, stock, shadow, maps, setLights, bytes }
}
