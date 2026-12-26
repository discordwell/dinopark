import{$ as e,En as t,F as n,I as r,It as i,L as a,O as o,P as s,Pn as c,S as l,U as u,V as d,c as f,lt as p,m,nr as h,ot as g}from"./three.core-D_9Zd7Es.js";import{yr as _}from"./registry-Ytiil15I.js";function v(n=1,r){let i=_(740),a=[],o=[];for(let e=0;e<6500;e++){let e=[(i()-.5)*61,i()*19,(i()-.5)*61];a.push(...e,...e),o.push(0,.15+.21*i())}let c=new f;c.setAttribute(`position`,new s(a,3)),c.setAttribute(`tip`,new s(o,1));let l=new t({uniforms:{seconds:{value:0},strength:{value:n}},transparent:!0,depthWrite:!1,vertexShader:`attribute float tip; uniform float seconds; uniform float strength; varying float alpha;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-seconds*10.,19.);
        p.xz=mod(p.xz-cameraPosition.xz+30.5,61.)-30.5+cameraPosition.xz;
        p.x+=.22*p.y; p+=vec3(.22,1.,.08)*tip;
        vec4 mv=viewMatrix*vec4(p,1.);
        alpha=.34*strength*(1.-smoothstep(7.,31.,-mv.z))*smoothstep(.4,2.,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,fragmentShader:`varying float alpha; void main(){gl_FragColor=vec4(${r===void 0?`.69,.83,.90`:`${r},${r},${r}`},alpha);}`}),u=new e(c,l);return u.frustumCulled=!1,u}function y(){let e=new Float32Array(32768),t=new h(.72,.55,.37).normalize(),r=new h(-.71,.28,-.65).normalize(),a=new m(`#d6f5ff`),o=new m(`#ffae7d`),s=new m(`#58829a`),c=new m(`#22362e`);for(let n=0;n<64;n++)for(let i=0;i<128;i++){let l=((n+.5)/64-.5)*Math.PI,u=((i+.5)/128-.5)*2*Math.PI,d=new h(Math.cos(u)*Math.cos(l),Math.sin(l),Math.sin(u)*Math.cos(l)),f=c.clone().lerp(s,g.smoothstep(d.y,-.15,.7));f.add(a.clone().multiplyScalar(12*Math.max(0,d.dot(t))**22)),f.add(o.clone().multiplyScalar(5*Math.max(0,d.dot(r))**35)),e.set([f.r,f.g,f.b,1],(n*128+i)*4)}let u=new l(e,128,64,i,n);return u.mapping=303,u.needsUpdate=!0,u}function b(e,n){let i=new d,s=function(e){let n=new t({side:1,depthWrite:!1,uniforms:{dusk:{value:+!!e}},vertexShader:`varying vec3 vDir;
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
    }`}),r=new p(new c(260,28,16),n);return r.frustumCulled=!1,r.renderOrder=-5,r}(n),l=new o(n?`#cbf2ff`:`#fff0cf`,n?1.38:2.3);n?l.position.set(-29,23,-23):l.position.set(28,44,23),l.castShadow=!0,Object.assign(l.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:.5,far:143}),l.shadow.camera.updateProjectionMatrix(),l.shadow.bias=-3e-4,l.shadow.normalBias=.025,l.shadow.mapSize.set(2048,2048);let f=new o(n?`#a4c9e5`:`#d0f4f2`,n?.21:.68);n?f.position.set(22,12,8):f.position.set(-24,16,-30);let m=new u(n?`#7daec6`:`#def5ff`,n?`#625765`:`#8e9e91`,n?.36:1.18),h=l.position.clone();i.add(s,l,l.target,f,m);let g=e.environment,_=e.environmentIntensity,b=n?y():null;b&&(e.environment=b,e.environmentIntensity=.27);let x=e.fog,S=n?new a(`#203d4a`,.026):new r(`#a8d6ca`,52,146);e.fog=S;let C=n?v():null;return C&&i.add(C),e.add(i),{lights:[l,f,m],sky:s,fog:S,rain:C,update(e){C&&(C.material.uniforms.seconds.value=e)},follow(e,t){l.position.set(e+h.x,h.y,t+h.z),l.target.position.set(e,0,t)},dispose(){i.removeFromParent(),e.fog===S&&(e.fog=x),b&&e.environment===b&&(e.environment=g,e.environmentIntensity=_),b?.dispose(),l.dispose(),s.geometry.dispose(),s.material.dispose(),C?.geometry.dispose(),C?.material.dispose()}}}var x=e=>b(e,!1),S=e=>b(e,!0);export{x as n,v as r,S as t};