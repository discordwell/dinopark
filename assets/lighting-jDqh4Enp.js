import{B as e,Jn as t,M as n,Mt as r,N as i,P as a,R as o,Sn as s,T as c,X as l,j as u,kn as d,ot as f,p,rt as m,s as h,x as g}from"./three.core-B0OI2Xfd.js";import{bt as _}from"./registry-CpPo64jM.js";function v(e=1,t){let n=_(740),r=[],i=[];for(let e=0;e<6500;e++){let e=[(n()-.5)*61,n()*19,(n()-.5)*61];r.push(...e,...e),i.push(0,.15+.21*n())}let a=new h;a.setAttribute(`position`,new u(r,3)),a.setAttribute(`tip`,new u(i,1));let o=new s({uniforms:{seconds:{value:0},strength:{value:e}},transparent:!0,depthWrite:!1,vertexShader:`attribute float tip; uniform float seconds; uniform float strength; varying float alpha;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-seconds*10.,19.);
        p.xz=mod(p.xz-cameraPosition.xz+30.5,61.)-30.5+cameraPosition.xz;
        p.x+=.22*p.y; p+=vec3(.22,1.,.08)*tip;
        vec4 mv=viewMatrix*vec4(p,1.);
        alpha=.34*strength*(1.-smoothstep(7.,31.,-mv.z))*smoothstep(.4,2.,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,fragmentShader:`varying float alpha; void main(){gl_FragColor=vec4(${t===void 0?`.69,.83,.90`:`${t},${t},${t}`},alpha);}`}),c=new l(a,o);return c.frustumCulled=!1,c}function y(){let e=new Float32Array(32768),i=new t(.72,.55,.37).normalize(),a=new t(-.71,.28,-.65).normalize(),o=new p(`#d6f5ff`),s=new p(`#ffae7d`),c=new p(`#58829a`),l=new p(`#22362e`);for(let n=0;n<64;n++)for(let r=0;r<128;r++){let u=((n+.5)/64-.5)*Math.PI,d=((r+.5)/128-.5)*2*Math.PI,f=new t(Math.cos(d)*Math.cos(u),Math.sin(u),Math.sin(d)*Math.cos(u)),p=l.clone().lerp(c,m.smoothstep(f.y,-.15,.7));p.add(o.clone().multiplyScalar(12*Math.max(0,f.dot(i))**22)),p.add(s.clone().multiplyScalar(5*Math.max(0,f.dot(a))**35)),e.set([p.r,p.g,p.b,1],(n*128+r)*4)}let u=new g(e,128,64,r,n);return u.mapping=303,u.needsUpdate=!0,u}function b(t,n){let r=new o,l=function(e){let t=new s({side:1,depthWrite:!1,uniforms:{dusk:{value:+!!e}},vertexShader:`varying vec3 vDir;
    void main(){vDir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position.z=gl_Position.w;}`,fragmentShader:`uniform float dusk;varying vec3 vDir;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(vDir);float y=max(d.y,0.);
      vec3 horizon=mix(vec3(.77,.91,.84),vec3(.21,.34,.40),dusk);
      vec3 zenith=mix(vec3(.17,.65,.83),vec3(.028,.064,.112),dusk);
      vec3 col=mix(horizon,zenith,smoothstep(-.02,.60,y));
      vec2 p=d.xz/(.16+y)*2.8+vec2(13.,5.);
      float n=noise(p)*.51+noise(p*2.)*.28+noise(p*4.1)*.14+noise(p*8.2)*.07;
      float cloud=smoothstep(.43,.68,n)*smoothstep(.01,.12,y);
      col=mix(col,mix(vec3(.95,.97,.87),vec3(.085,.13,.18),dusk),cloud*mix(.69,.79,dusk));
      float sun=dot(d,normalize(vec3(-.83,.23,-.51)));col+=vec3(.025,.044,.067)*pow(max(0.,sun),14.)*dusk;
      gl_FragColor=vec4(col,1.);
    }`}),n=new f(new d(260,28,16),t);return n.frustumCulled=!1,n.renderOrder=-5,n}(n),u=new c(n?`#cbf2ff`:`#fff0cf`,n?1.38:2.3);n?u.position.set(-29,23,-23):u.position.set(28,44,23),u.castShadow=!0,Object.assign(u.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:.5,far:143}),u.shadow.camera.updateProjectionMatrix(),u.shadow.bias=-3e-4,u.shadow.normalBias=.025,u.shadow.mapSize.set(2048,2048);let p=new c(n?`#a4c9e5`:`#d0f4f2`,n?.21:.68);n?p.position.set(22,12,8):p.position.set(-24,16,-30);let m=new e(n?`#7daec6`:`#def5ff`,n?`#625765`:`#8e9e91`,n?.36:1.18),h=u.position.clone();r.add(l,u,u.target,p,m);let g=t.environment,_=t.environmentIntensity,b=n?y():null;b&&(t.environment=b,t.environmentIntensity=.27);let x=t.fog,S=n?new a(`#203d4a`,.026):new i(`#a8d6ca`,52,146);t.fog=S;let C=n?v():null;return C&&r.add(C),t.add(r),{lights:[u,p,m],sky:l,fog:S,rain:C,update(e){C&&(C.material.uniforms.seconds.value=e)},follow(e,t){u.position.set(e+h.x,h.y,t+h.z),u.target.position.set(e,0,t)},dispose(){r.removeFromParent(),t.fog===S&&(t.fog=x),b&&t.environment===b&&(t.environment=g,t.environmentIntensity=_),b?.dispose(),u.dispose(),l.geometry.dispose(),l.material.dispose(),C?.geometry.dispose(),C?.material.dispose()}}}var x=e=>b(e,!1),S=e=>b(e,!0);export{x as n,v as r,S as t};