import * as T from 'three'
import { type Press, type V } from './ink.ts'
import { plates, wear } from './plates.ts'

export type Light = [...V, number] // negative power selects a red safety lamp
export function printShop(night: boolean, lights: Light[]) {
  const maps = {
    sheet: plates(night),
    lawn: wear('grass', night),
    paving: wear('path', night),
    ...(night ? { patina: wear('wall', true), scales: wear('skin', true) } : {}),
  }
  const viewport = new T.Vector2(),
    contacts = new T.Vector4()
  const stock = new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: { ...(night ? { NIGHT: 1, LAMPS: lights.length } : {}) },
    uniforms: {
      ...Object.fromEntries(Object.entries(maps).map(([k, value]) => [k, { value }])),
      feet: { value: contacts },
      time: { value: 0 },
      viewport: { value: viewport },
      lamps: { value: lights.map((l) => new T.Vector4(...l)) },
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
        local=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        st=uv;printUV=uv;
        #ifdef NIGHT
          if(gl_Position.w>.5 && paint.w<8.5) {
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
      #ifdef NIGHT
      uniform sampler2D patina,scales;
      uniform float time;
      uniform vec4 feet;
      uniform vec4 lamps[LAMPS];
      uniform vec2 viewport;
      const vec3 signal=vec3(1.,.083,.022);
      float luma(vec3 c){ return dot(c,vec3(.29,.59,.12)); }
      vec3 copy(float x){
        return vec3(.012,.025,.024)+vec3(.67,.78,.70)*x+vec3(.30,.20,.24)*x*x;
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
        if(kind==1 || kind==7){
          vec4 printInk=texture2D(sheet,coord);
          if(printInk.a<.47)discard;
          base=printInk.rgb;
        }
        if(kind==2) base=texture2D(lawn,world.xz/12.).rgb;
        if(kind==3) base=texture2D(paving,world.xz/6.).rgb;
        #ifndef NIGHT
          vec3 tint=n.y>.77 ? vec3(1.) : dot(n,vec3(-.26,.55,.77))>.24 ?
            vec3(.99,.98,.95) : vec3(.77,.84,.89);
          gl_FragColor=vec4(base*((kind==1||kind==7||kind==5)?vec3(1.):tint),1.);
        #else
          vec3 ray=world-cameraPosition;
          float distanceToEye=length(ray);
          vec3 eye=normalize(ray);
          float haze=.068+.385*exp(-4.*abs(eye.y-.04));
          haze*=.97+.046*sin(eye.x*7.+eye.z*8.+time*.23);
          float fog=smoothstep(6.,36.,distanceToEye);
          if(kind==9)fog=1.;
          if(world.y<.12){
            float track=length((world.xz-feet.xy)*vec2(.43,.36));
            float person=length((world.xz-feet.zw)*vec2(2.5,2.));
            base*=.23+.77*smoothstep(.21,1.37,min(track,person));
          }
          vec3 axis=abs(n);
          vec2 face=axis.y>.7?world.xz:vec2(axis.x>axis.z?world.z:world.x,-world.y);
          float dirt=texture2D(patina,face/4.).r;
          if(kind==4)dirt=texture2D(scales,(local.zy+local.x*vec2(.63,.37))/1.7).r;
          float stock=luma(base)*(.18+1.05*dirt);
          if(kind==4) stock*=mix(.54,1.23,smoothstep(.4,.87,luma(base)));
          float scarlet=smoothstep(.40,.62,base.r-max(base.g,base.b));
          if(kind==4)scarlet*=.016;
          if(kind==3||kind==2)scarlet=0.;
          float lambert=max(0.,dot(n,normalize(vec3(.5,.8,-.3))));
          float light=.08+.19*lambert;
          vec3 bounce=vec3(0.),glow=vec3(0.);
          float wet=kind==3?pow(smoothstep(.34,.81,luma(base)),2.):0.;
          vec3 shine=vec3(0.);
          for(int i=0;i<LAMPS;i++){
            vec3 delta=lamps[i].xyz-world;
            float r=length(delta);
            float power=lamps[i].w;
            if(power<0.)power*=.78+.22*cos(4.*time+1.8);
            vec3 col=power<0.?signal:vec3(.82,1.,.89);
            float pulse=min(2.2,abs(power)*pow(max(0.,1.-r/8.),2.)/(1.+.14*r*r));
            float lit=.13+.87*max(0.,dot(n,normalize(delta)));
            if(power>0.)light+=pulse*lit;
            else bounce+=col*pulse*lit;
            // Pools of water break the long vertical reflection of each fixture.
            if(wet>.01) {
              vec3 h=normalize(normalize(delta)-eye);
              shine+=col*wet*pow(max(h.y,0.),63.)*abs(power)*.22/(1.+.025*r*r);
            }
            vec3 lamp=lamps[i].xyz-cameraPosition;
            float along=dot(lamp,eye);
            float offset=length(lamp-eye*along);
            if(along>0. && along<distanceToEye+.32)
              glow+=col*(.053*abs(power))*exp(-offset*(power<0.?3.2:2.2))*(1.-smoothstep(8.,32.,along));
          }
          vec2 spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
          light+=.67*exp(-dot(spot,spot)*5.)*max(0.,dot(-eye,n))*(1.-smoothstep(2.,17.,distanceToEye));
          if(kind==7) light+=.46;
          if(kind==5) light=1.87;
          if(kind==4&&world.y<3.)light*=.28+.72*smoothstep(1.,3.,world.y);
          float value=stock*light;
          vec3 paint=mix(copy(value),signal*(.09+light*.75)*dirt*1.62,scarlet);
          if(kind==6)paint=vec3(1.,.065,.015);
          vec3 outInk=mix(paint+bounce*stock+shine,copy(haze),fog)+glow;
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
        uniforms: { sheet: { value: maps.sheet } },
        vertexShader: `
      attribute vec4 paint;
      varying vec3 stamp;
      void main(){
        stamp=vec3(uv,paint.w);
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        p=modelMatrix*p;
        p.xz+=vec2(.66,-.31)*p.y;
        p.y=.074;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
        fragmentShader: `
      varying vec3 stamp;
      uniform sampler2D sheet;
      void main(){
        if(abs(stamp.z-1.)<.1 && texture2D(sheet,stamp.xy).a<.5)discard;
        gl_FragColor=vec4(.025,.235,.265,.34);
      }`,
      })
  const press: Press = { night, stock, shadow }
  const bytes = Object.values(maps).reduce((sum, t) => {
    const n = t.image.width
    return sum + (t.generateMipmaps ? (4 * n * n - 1) / 3 : n * n) * 4
  }, 0)
  return { press, viewport, contacts, bytes }
}
