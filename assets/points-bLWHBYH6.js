import{$ as e,D as t,Y as n,Z as r,_ as i,m as a}from"./look-DGwt-60A.js";import{E as o,Et as s,Jn as c,Sn as l,o as u,s as d}from"./three.core-B0OI2Xfd.js";import{i as f}from"./night-Bhps6ubV.js";var p=new c(3.72,4.51,-.25);function m(e){let t=e.filter(e=>e.asset===`fence.broken`).map(e=>p.clone().multiply(new c(e.scale,e.scale,e.scale)).applyAxisAngle(new c(0,1,0),e.facing).add(new c(e.at.x,e.at.y,e.at.z))),n=new Map,i=new Set,a=!0;return{frame(e,o,s){let l=[];for(let t of e.entities){if(t.key===`held:rifle`&&t.clip===`fire`&&t.clipTime<r.muzzle.seconds){let e=r.muzzle;l.push({what:`muzzle`,at:o.clone(),power:e.power*(1-t.clipTime/e.seconds)})}if(t.asset===`relay.box`){t.clip===`on`&&!i.has(t.key)&&(i.add(t.key),a||n.set(t.key,s));let e=s-(n.get(t.key)??-1/0),o=r.relayOn;e<o.seconds&&l.push({what:`relayOn`,at:new c(t.at.x,t.at.y+2.5,t.at.z),power:o.power*(1-e/o.seconds)**2})}let e=r.relayLantern;if(t.asset===`marker.relay`&&(t.clip===`dead`||t.clip===`hold`)&&s%e.blinkSeconds<e.onShare*e.blinkSeconds){let[n]=f(t),r=n?new c(n[0],n[1],n[2]):null;r&&r.distanceTo(o)<e.within&&l.push({what:`relayLantern`,at:r,power:e.power})}}if(a=!1,t.length>0){let e=t.reduce((e,t)=>e.distanceToSquared(o)<=t.distanceToSquared(o)?e:t),n=r.alarm,i=.5+.5*Math.cos(s*n.hz*2*Math.PI);l.push({what:`alarm`,at:e,power:n.power*i*i})}return l}}}function h(){let e=null;return t=>{let i=t.find(e=>e.key===`held:rifle`),a=i&&i.clip===`fire`?i.clipTime:null,o=a!==null&&(e===null||a<e);if(e=a,a===null)return 0;let s=Math.max(0,1-a/r.muzzle.seconds);return o?Math.max(s,n.firstShare):s}}var g=i,_=e=>e.toFixed(4),v=new c(0,1,0),y=Object.keys(g.kinds);function b(t,n,r){let i=t.map(([e,t,n,r])=>[e,t,n,r<0?`beacon`:`lamp`]);for(let t of n)t.on&&!t.key.startsWith(`lamp:opening:`)&&i.push([t.at.x,e.lampHeight,t.at.z,`lamp`]);for(let e of r){let t=g.carried[e.asset],n=t&&e.clip!==null?t[e.clip]:void 0;for(let[t,r,a,o]of n??[]){let n=new c(t,r,a).multiplyScalar(e.scale).applyAxisAngle(v,e.facing);i.push([e.at.x+n.x,e.at.y+n.y,e.at.z+n.z,o])}}return i}function x(e,n){let r=e.find(e=>e.asset===`vehicle.helicopter`&&e.clip?.startsWith(`heli`));if(!r||Math.hypot(r.at.x-n.x,r.at.y-n.y,r.at.z-n.z)<=t.beyond)return[];let[i,a]=[Math.cos(r.facing),Math.sin(r.facing)],o=([e,t,n])=>[r.at.x+e*i+n*a,r.at.y+t,r.at.z-e*a+n*i];return[[...o(t.red),`heliRed`],[...o(t.white),`heliWhite`]]}function S(t,n,r=`add`){let i=new d,c=0,f=e=>{e<=c||(c=Math.max(64,e*2),i.setAttribute(`position`,new u(new Float32Array(c*3),3).setUsage(o)),i.setAttribute(`kind`,new u(new Float32Array(c),1).setUsage(o)))};f(64);let p={value:0},[[m,h],[v,b]]=g.sizes.map(([e,t])=>[t,e]),x=y.map(e=>g.kinds[e]),S=e=>e.map(e=>`vec3(${e.map(_).join(`, `)})`).join(`, `),C=e=>e.map(_).join(`, `),w=new l({depthTest:!1,depthWrite:!1,transparent:r===`add`,blending:r===`add`?2:0,uniforms:{viewport:{value:t},time:p,depth:{value:n}},vertexShader:`
      attribute float kind;
      uniform vec2 viewport;
      uniform float time;
      uniform sampler2D depth;
      const vec3 colours[${x.length}] = vec3[${x.length}](${S(x.map(t=>t.red?e.signal:g.white))});
      const float pulses[${x.length}] = float[${x.length}](${C(x.map(e=>+!!e.pulse))});
      const float blinks[${x.length}] = float[${x.length}](${C(x.map(e=>e.blinkHz))});
      const float bigger[${x.length}] = float[${x.length}](${C(x.map(e=>e.bigger))});
      const float eyes[${x.length}] = float[${x.length}](${C(x.map(e=>+!!e.eye))});
      const float skies[${x.length}] = float[${x.length}](${C(x.map(e=>+!!e.sky))});
      varying vec3 tint;
      varying float size;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        float d = length(view.xyz);
        int k = int(kind + .5);
        // A lamp's point gives way to the lamp near the eye; an eye stays an eye.
        float near = eyes[k] > 0. ? 1. : smoothstep(${_(g.nearFrom)}, ${_(g.nearBy)}, d);
        float seen = skies[k] > 0. ? near : (1. - smoothstep(${_(g.full)}, ${_(g.reach)}, d) * ${_(1-g.farShare)}) * near;
        if ((d > ${_(g.reach)} && skies[k] == 0.) || seen <= 0.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vec4 clip = projectionMatrix * view;
        // What the scene drew at the point's centre, in metres from the eye's plane: the far plane where nothing was drawn.
        vec2 at = clip.xy / clip.w * .5 + .5;
        float z = texture2D(depth, at).r;
        float scene = ${_(e.near)} * ${_(e.far)} / (${_(e.far)} - z * ${_(e.far-e.near)});
        if (clip.w <= 0. || (z < 1. && scene < -view.z - ${_(g.pull)})) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        clip.z = 0.;
        size = eyes[k] > 0. ? (d < ${_(a.nearMetres)} ? ${_(a.nearPixels)} : 1.) : (d < ${_(h)} ? ${_(m)} : d < ${_(b)} ? ${_(v)} : 1.) + bigger[k];
        // On whole frame pixels, so a point is a hard square of them.
        vec2 px = (clip.xy / clip.w * .5 + .5) * viewport;
        px = mod(size, 2.) == 1. ? floor(px) + .5 : floor(px + .5);
        clip.xy = (px / viewport * 2. - 1.) * clip.w;
        gl_Position = clip;
        gl_PointSize = size;
        float breathe = pulses[k] > 0. ? .78 + .22 * cos(4. * time + 1.8) : 1.;
        float blink = blinks[k] > 0. && fract(time * blinks[k]) >= .5 ? 0. : 1.;
        tint = colours[k] * seen * breathe * blink;
      }`,fragmentShader:`
      varying vec3 tint;
      varying float size;
      void main() {
        // A point of three pixels or more has dim corners; smaller ones are whole.
        vec2 off = abs(gl_PointCoord - .5) * size;
        float corner = size > 2.5 && off.x > size * .5 - 1. && off.y > size * .5 - 1. ? .3 : 1.;
        const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p = ivec2(gl_FragCoord.xy) % 4;
        float threshold = (bayer[p.x + 4 * p.y] + .5) / 16.;
        gl_FragColor = vec4(floor(clamp(tint * corner, 0., 1.) * ${_(e.levels)} + threshold) / ${_(e.levels)}, 1.);
      }`}),T=new s(i,w);return T.frustumCulled=!1,T.name=r===`add`?`far lights`:`eyes`,{object:T,set(e,t){f(e.length);let n=i.getAttribute(`position`),r=i.getAttribute(`kind`);e.forEach(([e,t,i,a],o)=>{n.setXYZ(o,e,t,i),r.setX(o,y.indexOf(a))}),n.needsUpdate=!0,r.needsUpdate=!0,i.setDrawRange(0,e.length),p.value=t},dispose(){i.dispose(),w.dispose()}}}export{h as a,m as i,b as n,x as r,S as t};