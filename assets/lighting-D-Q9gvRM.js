import{C as e,F as t,H as n,I as r,In as i,L as a,On as o,R as s,Rt as c,W as l,c as u,ct as d,dt as f,h as p,ir as m,k as h,tt as g}from"./three.core-DOPEutGZ.js";import{Pr as _}from"./registry-Czis3poG.js";function v(e=1,n){let r=_(740),i=[],a=[];for(let e=0;e<6500;e++){let e=[(r()-.5)*61,r()*19,(r()-.5)*61];i.push(...e,...e),a.push(0,.15+.21*r())}let s=new u;s.setAttribute(`position`,new t(i,3)),s.setAttribute(`tip`,new t(a,1));let c=new o({uniforms:{seconds:{value:0},strength:{value:e}},transparent:!0,depthWrite:!1,vertexShader:`attribute float tip; uniform float seconds; uniform float strength; varying float alpha;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-seconds*10.,19.);
        p.xz=mod(p.xz-cameraPosition.xz+30.5,61.)-30.5+cameraPosition.xz;
        p.x+=.22*p.y; p+=vec3(.22,1.,.08)*tip;
        vec4 mv=viewMatrix*vec4(p,1.);
        alpha=.34*strength*(1.-smoothstep(7.,31.,-mv.z))*smoothstep(.4,2.,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,fragmentShader:`varying float alpha; void main(){gl_FragColor=vec4(${n===void 0?`.69,.83,.90`:`${n},${n},${n}`},alpha);}`}),l=new g(s,c);return l.frustumCulled=!1,l}function y(){let t=new Float32Array(32768),n=new m(.72,.55,.37).normalize(),i=new m(-.71,.28,-.65).normalize(),a=new p(`#d6f5ff`),o=new p(`#ffae7d`),s=new p(`#58829a`),l=new p(`#22362e`);for(let e=0;e<64;e++)for(let r=0;r<128;r++){let c=((e+.5)/64-.5)*Math.PI,u=((r+.5)/128-.5)*2*Math.PI,f=new m(Math.cos(u)*Math.cos(c),Math.sin(c),Math.sin(u)*Math.cos(c)),p=l.clone().lerp(s,d.smoothstep(f.y,-.15,.7));p.add(a.clone().multiplyScalar(12*Math.max(0,f.dot(n))**22)),p.add(o.clone().multiplyScalar(5*Math.max(0,f.dot(i))**35)),t.set([p.r,p.g,p.b,1],(e*128+r)*4)}let u=new e(t,128,64,c,r);return u.mapping=303,u.needsUpdate=!0,u}function b(e,t){let r=new n,c=function(e){let t=new o({side:1,depthWrite:!1,uniforms:{dusk:{value:+!!e}},vertexShader:`varying vec3 vDir;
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
    }`}),n=new f(new i(260,28,16),t);return n.frustumCulled=!1,n.renderOrder=-5,n}(t),u=new h(t?`#cbf2ff`:`#fff0cf`,t?1.38:2.3);t?u.position.set(-29,23,-23):u.position.set(28,44,23),u.castShadow=!0,Object.assign(u.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:.5,far:143}),u.shadow.camera.updateProjectionMatrix(),u.shadow.bias=-3e-4,u.shadow.normalBias=.025,u.shadow.mapSize.set(2048,2048);let d=new h(t?`#a4c9e5`:`#d0f4f2`,t?.21:.68);t?d.position.set(22,12,8):d.position.set(-24,16,-30);let p=new l(t?`#7daec6`:`#def5ff`,t?`#625765`:`#8e9e91`,t?.36:1.18),m=u.position.clone();r.add(c,u,u.target,d,p);let g=e.environment,_=e.environmentIntensity,b=t?y():null;b&&(e.environment=b,e.environmentIntensity=.27);let x=e.fog,S=t?new s(`#203d4a`,.026):new a(`#a8d6ca`,52,146);e.fog=S;let C=t?v():null;return C&&r.add(C),e.add(r),{lights:[u,d,p],sky:c,fog:S,rain:C,update(e){C&&(C.material.uniforms.seconds.value=e)},follow(e,t){u.position.set(e+m.x,m.y,t+m.z),u.target.position.set(e,0,t)},dispose(){r.removeFromParent(),e.fog===S&&(e.fog=x),b&&e.environment===b&&(e.environment=g,e.environmentIntensity=_),b?.dispose(),u.dispose(),c.geometry.dispose(),c.material.dispose(),C?.geometry.dispose(),C?.material.dispose()}}}var x=e=>b(e,!1),S=e=>b(e,!0);export{x as n,v as r,S as t};