/**
 * The night's hide: one material for every animal's body. It is lit by the same lamps, torch and fog as the ground it
 * stands on (the kit's `lightGLSL`), and adds what an animal out in the rain has: almost no colour of its own, and a wet
 * shine off each plane that turns toward a light. So in the dark it is a hole in the fog, under the torch it is a few hard
 * glints that move, and only right by a lamp is it an animal with a coat.
 *
 * `flesh`, per vertex: rgb the coat's own colour in the dark (display values), a how wet it lies (0 a claw, 1 hide).
 * `mark`, per vertex: how much of the kind's one mark is on it (0 to 1), inked `markInk` and seen only where a light falls.
 */
import * as T from 'three'
import { lightGLSL, lookStock } from '../../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT } from '../../../core/data/look.ts'

const f = (n: number) => n.toFixed(4)

export interface HideUniforms {
  /** Where rounds have met it: bind-space place and radius in metres, up to three. */
  readonly wounds: { value: T.Vector4[] }
  readonly markInk: { value: T.Color }
  /** 1 as it stands; a body gone past the fog fades out with it. */
  readonly seen: { value: number }
  /** 1 on an animal the player painted by day: its mark's ink is that paint. */
  readonly dyed: { value: number }
}

/** `painted`: a day mesh worn at night (`paint`, rgb and tile), in place of a body with `flesh`. */
export function hide(markInk: number, painted = false): { material: T.ShaderMaterial; own: HideUniforms } {
  const own: HideUniforms = {
    wounds: { value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)] },
    markInk: { value: new T.Color().setHex(markInk, T.LinearSRGBColorSpace) },
    seen: { value: 1 },
    dyed: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    side: painted ? T.DoubleSide : T.FrontSide,
    defines: painted ? { PAINTED: 1 } : {},
    uniforms: { ...lookStock('breach').lightUniforms, ...own },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      #ifdef PAINTED
      attribute vec4 paint;
      #else
      attribute vec4 flesh;
      attribute float mark;
      #endif
      uniform vec2 viewport;
      uniform float dyed;
      varying vec4 vFlesh;
      varying float vMark;
      varying vec3 vWorld, vNorm, vBind;
      void main() {
        vBind=position;
        #ifdef PAINTED
          // The day's coat, taken down to what a wet hide keeps of it at night.
          float grey=dot(paint.rgb,vec3(.3,.55,.15));
          vFlesh=vec4(mix(vec3(grey),paint.rgb,.34)*vec3(.50,.46,.40)+.015,1.);
          // One painted by hand keeps its colour where the pattern was light.
          vMark=dyed*smoothstep(.25,.7,grey)*.75;
        #else
          vFlesh=flesh; vMark=mark;
        #endif
        vec3 objectNormal=normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vec3 transformed=position;
        #include <skinning_vertex>
        mat4 place=modelMatrix;
        #ifdef USE_INSTANCING
          place=place*instanceMatrix;
        #endif
        vec4 w=place*vec4(transformed,1.);
        vWorld=w.xyz;
        vNorm=mat3(place)*objectNormal;
        gl_Position=projectionMatrix*viewMatrix*w;
        if(gl_Position.w>${f(NIGHT_PRINT.snap.beyondMetres)}) {
          vec2 grid=viewport*${f(NIGHT_PRINT.snap.perPixel / 2)};
          gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)/grid*gl_Position.w;
        }
      }`,
    fragmentShader: `
      ${lightGLSL}
      uniform vec4 wounds[3];
      uniform vec3 markInk;
      uniform float seen;
      varying vec4 vFlesh;
      varying float vMark;
      varying vec3 vWorld, vNorm, vBind;
      float cell(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float grain(vec3 x){
        vec3 i=floor(x), g=fract(x); g=g*g*(3.-2.*g);
        return mix(mix(mix(cell(i),cell(i+vec3(1,0,0)),g.x),mix(cell(i+vec3(0,1,0)),cell(i+vec3(1,1,0)),g.x),g.y),
                   mix(mix(cell(i+vec3(0,0,1)),cell(i+vec3(1,0,1)),g.x),mix(cell(i+vec3(0,1,1)),cell(i+vec3(1,1,1)),g.x),g.y),g.z);
      }
      void main() {
        vec3 ray=vWorld-cameraPosition;
        float metres=length(ray);
        vec3 eye=ray/max(metres,1e-4);
        // Half the facet, half the round of it: planes that catch a light one at a time, and still a body.
        vec3 flat_=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        if(dot(flat_,eye)>0.) flat_=-flat_;
        vec3 round_=normalize(vNorm);
        #ifdef DOUBLE_SIDED
          if(dot(round_,eye)>0.) round_=-round_;
        #endif
        float broad=grain(vBind*6.3), fine=grain(vBind*vec3(31.,23.,31.));
        vec3 n=normalize(mix(round_,flat_,.45)+(fine-.5)*.34*(1.-smoothstep(3.,9.,metres)));
        vec3 coat=vFlesh.rgb*(.62+.5*broad)*(.82+.3*fine);
        coat=mix(coat,markInk*(.7+.4*broad),vMark);
        float wet=vFlesh.a;
        // A round's place: a dark wet hole that has run down from where it is.
        for(int i=0;i<3;i++) if(wounds[i].w>0.) {
          vec3 d=vBind-wounds[i].xyz;
          d.y=d.y<0.?d.y*.42:d.y*1.35;
          float r=length(d)+.05*(broad-.5);
          float in_=1.-smoothstep(wounds[i].w*.45,wounds[i].w,r);
          coat=mix(coat,vec3(.115,.012,.010),in_*.94);
          wet=mix(wet,1.35,in_);
        }
        float light; vec3 bounce,shine,glow; vec2 spot;
        illuminate(vWorld,n,eye,metres,0.,4,0.,light,bounce,shine,glow,spot);
        vec3 c=coat*light+dot(coat,vec3(.34,.5,.16))*bounce*1.2;
        // The shine: each lamp's, then the torch's own, which comes from beside the eye.
        float gloss=mix(9.,34.,clamp(wet,0.,1.));
        float skin=wet*(.42+.75*fine);
        int count=lightCount(vWorld.y);
        for(int i=0;i<count;i++) {
          vec3 to=lamps[i].xyz-vWorld; float rr=dot(to,to);
          float cone=max(0.,1.-rr*falloff[i].x);
          if(cone<=0.) continue;
          float direct=min(dp.lamp.cap,falloff[i].y*cone*cone/(1.+falloff[i].z*rr));
          vec3 h=normalize(to*inversesqrt(rr)-eye);
          c+=tint[i].rgb*direct*skin*(.55*pow(max(dot(n,h),0.),gloss)+.10*pow(1.-max(dot(n,-eye),0.),3.)*max(0.,dot(round_,to*inversesqrt(rr))+.35));
        }
        float torch=dp.eye.power*exp(-dot(spot,spot)*dp.eye.spread)*(1.-smoothstep(dp.eye.from,dp.eye.by,metres));
        vec3 h=normalize(normalize(cameraPosition+vec3(0.,-.32,0.)-vWorld)-eye);
        c+=vec3(1.,.95,.86)*torch*skin*(.85*pow(max(dot(n,h),0.),gloss*.7)+.07*max(dot(round_,h),0.));
        float fog=fogAmount(metres);
        c=(c*(1.-fog)+glow)*vignette(spot);
        float veil=fog*smoothstep(dp.fog.near+${f(NIGHT_PRINT.veilFrom)}*(dp.fog.far-dp.fog.near),dp.fog.far,metres);
        c+=(dp.fog.colour+horizon(eye,time))*veil;
        if(seen<1.) {
          ivec2 p=ivec2(gl_FragCoord.xy)&3; float d=float((p.x*5+p.y*7+p.x*p.y*3)&15)/16.;
          if(d>=seen) discard;
        }
        gl_FragColor=vec4(screen(c),1.);
      }`,
  })
  return { material, own }
}
