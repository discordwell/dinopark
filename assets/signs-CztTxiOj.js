import{En as e,P as t,c as n,lt as r,nr as i}from"./three.core-D_9Zd7Es.js";import{t as a}from"./signals-BKfOx0z3.js";import{bt as o,w as s}from"./look-rm7SyXDJ.js";function c(e,t,n){let r=Math.floor(e)+.5;return r+t-n/2+(Math.round(e)-r)*Math.abs(n%2-1)}function l(l,u,d,f){let p=[],m=[],h=[],g=[],_=new i,v=new i;u.updateMatrixWorld();let{x:y,y:b}=l.viewport;for(let e of d){let[t,n,r,,i]=e;if(!i||(_.set(t,n,r).applyMatrix4(u.matrixWorldInverse),_.z>=0))continue;v.copy(_).applyMatrix4(u.projectionMatrix);let l=(v.x+1)/2,d=(v.y+1)/2,x=Math.hypot(t-u.position.x,r-u.position.z);a(i,x,f,(e,t,n,r,a,u)=>{let f=c(l*y,e,n),v=c(d*b,t,r),x=Math.floor(f),S=Math.floor(v),C=Math.ceil(f+n),w=Math.ceil(v+r);for(let e of[0,1,3,0,3,2]){p.push(2*(e%2?C:x)/y-1,2*(e>>1?w:S)/b-1,0),g.push(f,v,f+n,v+r),m.push(l,d,-_.z-s.pull,+(i===`rescue`));for(let e of u?o.signal:s.white)h.push(a*e)}})}let x=new n;x.setAttribute(`position`,new t(p,3)),x.setAttribute(`bounds`,new t(g,4)),x.setAttribute(`anchor`,new t(m,4)),x.setAttribute(`tint`,new t(h,3));let S=new r(x,new e({depthTest:!1,depthWrite:!1,transparent:!0,blending:2,uniforms:{depth:{value:l.depth},size:{value:l.viewport}},vertexShader:`
      attribute vec4 anchor, bounds;
      attribute vec3 tint;
      varying vec4 at, rect;
      varying vec3 light;
      void main() {
        at=anchor; rect=bounds;
        light=tint;
        gl_Position=vec4(position,1.);
      }`,fragmentShader:`
      uniform sampler2D depth;
      uniform vec2 size;
      varying vec4 at, rect;
      varying vec3 light;
      void main() {
        vec2 uv=at.w>.5?gl_FragCoord.xy/size:at.xy;
        float d=texture2D(depth,uv).r;
        float scene=${o.near*o.far}/(${o.far}. - d*${o.far-o.near});
        if(d<1. && scene<at.z) discard;
        const float bayer[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p=ivec2(gl_FragCoord.xy)%4;
        float threshold=(bayer[p.x+4*p.y]+.5)/16.;
        vec2 area=min(gl_FragCoord.xy+.5,rect.zw)-max(gl_FragCoord.xy-.5,rect.xy);
        gl_FragColor=vec4(floor(clamp(light*area.x*area.y,0.,1.)*31.+threshold)/31.,1.);
      }`}));return S.frustumCulled=!1,l.over.add(S),()=>{S.removeFromParent(),S.material.dispose(),x.dispose()}}export{l as t};