import { coatGLSL } from './living.ts'
import { adjust, lampSlots, lightGLSL, nightDefaults, type LightControls } from './illumination.ts'
import { NIGHT_PRINT as print } from '../../../core/data/look.ts'
import * as T from 'three'
import type { Look } from '../../../contract/assets.ts'
import { tile, type V } from './ink.ts'
import type { Signal } from './signals.ts'
import { fieldsGLSL, groundFields } from './fields.ts'
import { paddock, plates, wear } from './plates.ts'

export type Light = [...V, number, Signal?] // negative power selects a red safety lamp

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
  const site = new T.Vector2(720, 480)
  const fields = night ? null : new T.DataTexture(groundFields(30, 20, []).data, 256, 256)
  if (fields) {
    fields.generateMipmaps = true
    fields.magFilter = T.LinearFilter
    fields.minFilter = T.LinearMipmapLinearFilter
    fields.wrapS = fields.wrapT = T.RepeatWrapping
    fields.needsUpdate = true
  }
  function setGround(field: ReturnType<typeof groundFields>) {
    if (!fields || fields.image.data === field.data) return
    fields.image.data = field.data
    site.set(field.w, field.d)
    fields.needsUpdate = true
  }
  const maps = {
    sheet: plates(night),
    pen: paddock(night),
    lawn: fields ?? wear('grass', true),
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
      site: { value: site },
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
        #ifndef NIGHT
          if(paint.w==${tile.card}.) {
            vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
            world-=mat3(transform)*vec3(paint.r,0.,paint.g);
            world+=right*paint.b*length(transform[0].xyz);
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
            foot.z+=4.6;
            gl_Position=projectionMatrix*foot;
          }
        #endif
        // Walked scenes can lay paths and paddocks at the same grade as the meadow.
        if(paint.w==2.) {
          #ifdef NIGHT
            gl_Position.z+=.000002*gl_Position.w;
          #else
            // The plan spans kilometres in depth. A centimetre between the
            // lawn and a fan of smaller tiles can vanish at raster precision.
            // Recess only the lawn in view depth, leaving screen XY alone.
            gl_Position.z-=.19*projectionMatrix[2][2];
          #endif
        }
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
      #ifndef NIGHT
      uniform float time;
      ${fieldsGLSL}
      #endif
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
        if(kind==${tile.paddock}) {
          #ifdef NIGHT
            if(ink.r==0.) base=texture2D(pen,printUV).rgb;
          #else
            base+=.38*(texture2D(pen,world.xz/24.).r-.502);
          #endif
        }
        if(kind==2 || kind==${tile.glade} || kind==${tile.summit} || kind==${tile.slope}) {
          #ifdef NIGHT
            base=texture2D(lawn,world.xz/12.).rgb;
          #else
            base=ground(world.xz,kind);
          #endif
        }
        if(kind==${tile.water} || kind==${tile.bank} || kind==${tile.moat}) {
          // Long crests across the view, broken up along their length.
          vec2 p=vec2(world.x-world.z,world.x+world.z);
          float curl=sin(.93*p.y-.61*time+.72*sin(.38*p.x+.37*time)+.93*cos(.23*p.y));
          float wave=curl+.54*sin(.64*p.x+.33*p.y+.53*time)+.32*sin(2.3*p.y-.17*p.x-.91*time);
          float flash=smoothstep(1.12,1.68,wave+.32*sin(.27*p.y+.41*p.x));
          bool channel=kind==${tile.moat};
          float depth=channel?1.:base.r+.028*wave;
          #ifdef NIGHT
            if(!channel) {
              base=mix(vec3(.48,.43,.32),vec3(.085),smoothstep(.18,.26,depth));
              base+=.26*(1.-smoothstep(.0,.052,abs(depth-.21)));
              base*=1.-.63*smoothstep(.25,.93,depth);
            }
            base+=.32*flash*smoothstep(.25,.5,depth);
          #else
            if(!channel) {
              vec3 pool=mix(vec3(.32,.88,.79),vec3(.018,.67,.77),smoothstep(.24,1.,depth));
              vec3 sand=mix(vec3(.93,.72,.35),vec3(1.,.89,.57),smoothstep(.0,.19,depth));
              base=mix(sand,pool,smoothstep(.23,.32,depth));
              base=mix(base,vec3(1.,.99,.84),1.-smoothstep(.035,.10,abs(depth-.29)));
            }
            base+=smoothstep(.24,.49,depth)*(.025*wave+.39*flash)*vec3(1.,.64,.51);
          #endif
        }
        if(kind==3) base=texture2D(paving,world.xz/6.).rgb;
        #ifndef NIGHT
          if(kind==${tile.card}) {
            // Limit the coarsest mip to the gutter between neighbouring crowns.
            float lod=clamp(log2(1024.*max(length(dFdx(st)),length(dFdy(st)))),0.,3.4);
            vec4 leaf=textureLod(sheet,st,lod);
            if(leaf.a<.43) discard;
            gl_FragColor=vec4(leaf.rgb/max(.59,leaf.a),1.);
            return;
          }
          if(kind==${tile.shade}) {
            base=mix(ground(world.xz,kind),vec3(.025,.235,.265),.34);
          }
          if(kind==${tile.shore}) {
            base=mix(ground(world.xz,kind),vec3(.933,.71,.396),ink.r/.933);
          }
          if(kind==${tile.lagoon}) {
            // Running light on broad shallows and the far reef.
            vec2 p=vec2(world.x-world.z,world.x+world.z);
            float swell=sin(.029*p.y+.74*sin(.032*p.x))+.62*cos(.017*p.x-.014*p.y);
            float reef=sin(.051*p.y+.072*p.x)+.63*sin(.083*p.y-.054*p.x)+.41*cos(.123*p.y+.073*p.x);
            float fleck=sin(.57*p.y-.55*time+.83*sin(.15*p.x)+reef)+.61*cos(.129*p.x+.24*p.y+.32*time+1.4*swell);
            float white=smoothstep(1.41,1.75,fleck+.29*cos(.33*p.y+.034*p.x));
            base+=vec3(.057,.054,.021)*swell+vec3(.43,.32,.21)*white;
            base+=vec3(.016,.072,.032)*smoothstep(.66,1.94,reef);
          }
          vec3 tint=n.y>.77 ? vec3(1.) : dot(n,sun)>.24 ?
            vec3(.99,.98,.95) : vec3(.77,.84,.89);
          gl_FragColor=vec4(base*((kind==1||kind==7||kind==5||kind==12||kind==${tile.slope}||kind==${tile.gateSign})?vec3(1.):tint),1.);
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
          bool wall=kind==${tile.cladding}||kind==${tile.lab}||kind==${tile.dome};
          bool rail=kind==${tile.rail}, wire=kind==${tile.wire};
          if(kind==${tile.fence}||kind==${tile.lantern}||wall||rail||wire) {
            // Galvanised clamps at hand height. Keep the fittings larger than
            // two print pixels at 2 m and fade them before they can alias.
            float y=local.y-(rail?1.32:wire?.94:1.64);
            float x=local.x+.37*local.z;
            bool lampPost=kind==${tile.lantern};
            float along=abs(local.x)>abs(local.z)?local.z:local.x;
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
            stock=mix(stock,coat,amount);
            light+=amount*.13;
          }
          // The same grazing key across foliage, stone and stripped wood.
          if(kind==${tile.outcrop}) {
            scarlet=0.;
            light+=.19+.28*max(0.,dot(n,normalize(vec3(.4,.87,-.57))));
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
          if(kind==${tile.alarm})paint=signal*(mod(time,1.25)<.625?1.:.35);
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          // Black sky. Only a thin, lit layer of mist hangs around knee height.
          float mist=exp(-abs(world.y-dp.mist.height)*dp.mist.sharpness)*smoothstep(dp.mist.from,dp.mist.by,distanceToEye);
          ${coatGLSL}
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
  return { night, stock, shadow, maps, lightUniforms, setLights, setGround, atmosphere, bytes }
}
