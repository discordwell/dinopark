import{$ as e}from"./look-DGwt-60A.js";import{Qn as t,Sn as n,Un as r,Z as i,bt as a,j as o,ot as s,qn as c,s as l,w as u,xn as d,z as f}from"./three.core-B0OI2Xfd.js";var p=e=>e.toFixed(4);function m(m){let h=e,g=new c(1,1),_=new t(1,1,{type:f,minFilter:i,magFilter:i,samples:0});_.depthTexture=new u(1,1,r);let v={near:{value:h.near},far:{value:h.far}},y=h.sight,b=Array.from({length:y.taps},(e,t)=>{let n=t/y.taps*Math.PI*2;return`vec2(${p(Math.cos(n))}, ${p(Math.sin(n))})`}),x=new n({depthTest:!1,depthWrite:!1,uniforms:{frame:{value:_.texture},depth:{value:_.depthTexture},size:{value:g},near:v.near,far:v.far},vertexShader:`void main(){ gl_Position = vec4(position.xy, 0., 1.); }`,fragmentShader:`
      uniform sampler2D frame, depth;
      uniform vec2 size;
      uniform float near, far;
      const vec2 ring[${y.taps}] = vec2[${y.taps}](${b.join(`, `)});
      void main() {
        vec2 uv = gl_FragCoord.xy / size;
        vec2 spot = (gl_FragCoord.xy - .5 * size) / size.y;
        // Night sight: what is far goes soft, more so toward the frame's edge; the centre stays sharpest.
        float d = texture2D(depth, uv).r;
        float metres = near * far / (far - d * (far - near));
        float edge = smoothstep(${p(y.edgeFrom)}, ${p(y.edgeTo)}, length(spot));
        float soft = max(smoothstep(${p(y.sharpMetres)}, ${p(y.softMetres)}, metres) * mix(${p(y.centre)}, 1., edge), edge * ${p(y.edge)});
        vec3 lit = texture2D(frame, uv).rgb;
        if (soft > .01) {
          vec3 around = vec3(0.);
          for (int i = 0; i < ${y.taps}; i++) around += texture2D(frame, uv + ring[i] * soft * ${p(y.pixels)} / size).rgb;
          lit = mix(lit, around / ${p(y.taps)}, min(1., soft * 1.5));
        }
        gl_FragColor = vec4(floor(clamp(lit, 0., 1.) * ${p(h.levels)} + .5) / ${p(h.levels)}, 1.);
      }`}),S=new l;S.setAttribute(`position`,new o([-1,-1,0,3,-1,0,-1,3,0],3));let C=new s(S,x);C.frustumCulled=!1;let w=new d;w.add(C);let T=new a,E=m.domElement,D={calls:0,triangles:0},O=new d;return{viewport:g,cost:D,over:O,depth:_.depthTexture,fit(e,t){let n=h.rows,r=Math.max(1,Math.round(n*e/Math.max(1,t)));m.setPixelRatio(1),m.setSize(r,n,!1),E.style.width=`${e}px`,E.style.height=`${t}px`,E.style.imageRendering=`pixelated`,_.setSize(r,n),g.set(r,n)},render(e,t){v.near.value=t.near,v.far.value=t.far,m.setRenderTarget(_),m.render(e,t),D.calls=m.info.render.calls,D.triangles=m.info.render.triangles,m.setRenderTarget(null),m.render(w,T);let n=m.autoClear;m.autoClear=!1,m.render(O,t),m.autoClear=n},dispose(){E.style.imageRendering=``,_.depthTexture?.dispose(),_.dispose(),x.dispose(),S.dispose()}}}export{m as t};