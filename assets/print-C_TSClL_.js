import{Ct as e,E as t,En as n,H as r,P as i,Tn as a,Zn as o,c as s,et as c,lt as l,or as u,tr as d}from"./three.core-D_9Zd7Es.js";import{bt as f}from"./look-rm7SyXDJ.js";import{t as p}from"./compiled-5vFn6-QR.js";var m=31;function h(e,t,n){let r=new Map;t.traverse(t=>{let n=t;if(!n.isMesh&&!n.isPoints&&!n.isLine)return;let{geometry:i}=n,a=Object.entries(i.attributes).map(([e,t])=>`${e}:${t.itemSize}:${t.array.constructor.name}`).join();if(i.getAttribute(`position`)!==void 0&&i.drawRange.count!==0)for(let t of Array.isArray(n.material)?n.material:[n.material]){let{currentProgram:i}=e.properties.get(t);if(i===void 0)continue;let o=[i.id,a,g(t)].join(`|`);r.has(o)||r.set(o,n)}});let i=new Map,a=n.layers.mask,o=e=>{i.has(e)||i.set(e,{object:e,visible:e.visible,culled:e.frustumCulled,mask:e.layers.mask,count:e.isInstancedMesh?e.count:null})};t.traverseVisible(e=>{e.isLight&&(o(e),e.layers.enable(m))});for(let e of r.values()){o(e),e.layers.enable(m),e.frustumCulled=!1;let t=e;t.isInstancedMesh&&t.count===0&&t.instanceMatrix.count>0&&(t.count=1);for(let t=e;t!==null;t=t.parent)o(t),t.visible=!0}n.layers.set(m);try{e.render(t,n)}finally{n.layers.mask=a;for(let{object:e,visible:t,culled:n,mask:r,count:a}of i.values())e.visible=t,e.frustumCulled=n,e.layers.mask=r,a!==null&&(e.count=a)}}var g=e=>[e.transparent,e.blending,e.premultipliedAlpha,e.colorWrite,e.alphaToCoverage].join(),_=e=>e.toFixed(4);function v(m,g){let v=f,y=new d(1,1),b=!1,x=new u(1,1,{type:r,minFilter:c,magFilter:c,samples:0});x.depthTexture=new t(1,1,o);let S={near:{value:v.near},far:{value:v.far}},C=v.sight,w=Array.from({length:C.taps},(e,t)=>{let n=t/C.taps*Math.PI*2;return`vec2(${_(Math.cos(n))}, ${_(Math.sin(n))})`}),T=new n({depthTest:!1,depthWrite:!1,uniforms:{frame:{value:x.texture},depth:{value:x.depthTexture},size:{value:y},near:S.near,far:S.far,...g?.uniforms},vertexShader:`void main(){ gl_Position = vec4(position.xy, 0., 1.); }`,fragmentShader:`
      uniform sampler2D frame, depth;
      uniform vec2 size;
      uniform float near, far;
      const vec2 ring[${C.taps}] = vec2[${C.taps}](${w.join(`, `)});
      ${g?.glsl??``}
      void main() {
        vec2 uv = gl_FragCoord.xy / size;
        vec2 spot = (gl_FragCoord.xy - .5 * size) / size.y;
        // Night sight: what is far goes soft, more so toward the frame's edge; the centre stays sharpest.
        float d = texture2D(depth, uv).r;
        float metres = near * far / (far - d * (far - near));
        float edge = smoothstep(${_(C.edgeFrom)}, ${_(C.edgeTo)}, length(spot));
        float soft = max(smoothstep(${_(C.sharpMetres)}, ${_(C.softMetres)}, metres) * mix(${_(C.centre)}, 1., edge), edge * ${_(C.edge)});
        vec3 lit = texture2D(frame, uv).rgb;
        if (soft > .01) {
          vec3 around = vec3(0.);
          for (int i = 0; i < ${C.taps}; i++) around += texture2D(frame, uv + ring[i] * soft * ${_(C.pixels)} / size).rgb;
          lit = mix(lit, around / ${_(C.taps)}, min(1., soft * 1.5));
        }
        ${g?`lit = grade(lit, uv, spot, metres);`:``}
        gl_FragColor = vec4(floor(clamp(lit, 0., 1.) * ${_(v.levels)} + .5) / ${_(v.levels)}, 1.);
      }`}),E=new s;E.setAttribute(`position`,new i([-1,-1,0,3,-1,0,-1,3,0],3));let D=new l(E,T);D.frustumCulled=!1;let O=new a;O.add(D);let k=new e,A=m.domElement,j={calls:0,triangles:0},M=new a;return{viewport:y,cost:j,over:M,depth:x.depthTexture,fit(e,t){let n=v.rows,r=Math.max(1,Math.round(n*e/Math.max(1,t)));m.setPixelRatio(1),m.setSize(r,n,!1),A.style.width=`${e}px`,A.style.height=`${t}px`,A.style.imageRendering=`pixelated`,x.setSize(r,n),y.set(r,n)},render(e,t){S.near.value=t.near,S.far.value=t.far,m.setRenderTarget(x),m.render(e,t),j.calls=m.info.render.calls,j.triangles=m.info.render.triangles,m.setRenderTarget(null),m.render(O,k);let n=m.autoClear;m.autoClear=!1,m.render(M,t),m.autoClear=n},compile(e,t){m.setRenderTarget(x);let n=[p(m,e,t)];return m.setRenderTarget(null),n.push(p(m,O,k),p(m,M,t)),Promise.all(n).then(()=>{b||(m.setRenderTarget(x),h(m,e,t),m.setRenderTarget(null))})},dispose(){b=!0,A.style.imageRendering=``,x.depthTexture?.dispose(),x.dispose(),T.dispose(),E.dispose()}}}export{v as t};