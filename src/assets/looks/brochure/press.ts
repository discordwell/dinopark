import * as T from 'three'
import type { Look } from '../../../contract/assets.ts'
import { tile, type V } from './ink.ts'
import { paddock, plates, wear } from './plates.ts'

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
    pen: paddock(night),
    lawn: wear('grass', night),
    paving: wear('path', night),
    ...(night ? { patina: wear('wall', true), scales: wear('skin', true) } : {}),
  }
  const viewport = new T.Vector2(320, 180)
  const lamps = Array.from({ length: 16 }, () => new T.Vector4(0, 0, 0, 0))
  const sun = new T.Vector3(-0.49, 0.55, 0.71).normalize()
  const fog = new T.Vector2(10, 34)
  const stock = new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: { ...(night ? { NIGHT: 1, LAMPS: lamps.length } : {}) },
    uniforms: {
      ...Object.fromEntries(Object.entries(maps).map(([k, value]) => [k, { value }])),
      sun: { value: sun },
      fogRange: { value: fog },
      eyePower: { value: 0.72 },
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
          else if(gl_Position.w>.5 && paint.w!=2. && paint.w!=3. && paint.w!=14.) {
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
      uniform sampler2D sheet,lawn,paving,pen;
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
          // A narrow bank above the ground, with the zenith kept completely black.
          float bank=.078*exp(-13.*abs(eye.y-.019));
          bank*=.84+.16*sin(eye.x*9.+eye.z*8.+time*.15);
          if(kind==16 || distanceToEye>=fogRange.y) {
            gl_FragColor=vec4(screen(vec3(bank)),1.); return;
          }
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
          float light=.036+.081*lambert;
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
            float pulse=min(2.2,abs(power)*pow(max(0.,1.-r/9.),2.)/(1.+.14*r*r));
            float lit=.08+.92*max(0.,dot(n,normalize(delta)));
            if(power>0.)light+=pulse*lit;
            else bounce+=col*pulse*lit;
            // Pools of water break the long vertical reflection of each fixture.
            // Follow the far bank beyond the wet walk reflection, broken by wavelets.
            if(kind==${tile.water} && r<32. && dot(delta.xz,eye.xz)>0.) {
              vec2 dir=eye.xz/max(length(eye.xz),.001);
              float across=dot(delta.xz,vec2(-dir.y,dir.x));
              float range=dot(delta.xz,dir);
              float miss=delta.y+range*eye.y/max(length(eye.xz),.001);
              float crest=sin(world.z*21.+world.x*2.+time*2.)+
                          .72*sin(world.z*32.-world.x*3.7-time)+.49*sin(world.x*7.+world.z*9.);
              float column=abs(across+.34*crest)/(.12+.042*range);
              float band=abs(miss+crest*1.8)/(1.1+.18*range);
              float sparkle=smoothstep(-.22,.82,crest);
              shine+=col*(.145*abs(power)*sparkle)*exp(-column*column-band*band);
            }
            if(wet>.01 && r<14.) {
              vec3 h=normalize(normalize(delta)-eye);
              shine+=col*wet*pow(max(h.y,0.),63.)*abs(power)*.41/(1.+.025*r*r);
            }
            vec3 lamp=lamps[i].xyz-cameraPosition;
            float along=dot(lamp,eye);
            float offset=length(lamp-eye*along);
            if(along>0. && along<distanceToEye+.32)
              glow+=col*(.055*abs(power))*exp(-offset*(power<0.?2.9:1.85))*(1.-smoothstep(8.,32.,along));
          }
          vec2 spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
          light+=eyePower*exp(-dot(spot,spot)*7.)*max(0.,dot(-eye,n))*(1.-smoothstep(2.,16.,distanceToEye));
          if(kind==7) light+=.59;
          if(kind==12) light+=1.2;
          if(kind==5) light=2.8;
          if(kind==15) light+=.41;
          if(kind==9) light+=2.06;
          if(kind==11) light+=.81;
          vec3 paint=mix(copy(stock*light),signal*(.018+light*.78)*dirt*1.62,scarlet);
          if(kind==4) {
            // The rust in the hide holds through the red separation.
            vec3 hide=mix(vec3(luma(base)),base,.88);
            paint=hide*min(light,1.13)*dirt*1.19;
            paint*=.11+.89*smoothstep(2.45,base.g>.82 ? 3.08 : 4.05,world.y);
          }
          if(kind==10)paint=vec3(1.,.94,.83)*light*1.39;
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          // Black sky. Only a thin, lit layer of mist hangs around knee height.
          float mist=exp(-abs(world.y-.85)*.65)*smoothstep(6.,20.,distanceToEye);
          vec3 outInk=(paint+bounce*stock+shine+glow+vec3(.065)*mist)*(1.-fog)+vec3(bank)*fog;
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
    if (state.lamps)
      lamps.forEach((lamp, i) => {
        const entry = state.lamps![i]
        if (entry) lamp.set(...entry)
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
  return { night, stock, shadow, maps, setLights, atmosphere, bytes }
}
