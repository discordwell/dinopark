import{A as e,On as t,c as n,ir as r,jt as i,s as a}from"./three.core-DOPEutGZ.js";import{B as o,bt as s,gt as c,u as l,vt as u,w as d,y as f}from"./look-DBnBDfWn.js";import{Lc as p}from"./roomPlace-Bs5EMtFz.js";import{i as m}from"./night-CwIPMA07.js";function h(){let e=new Map,t=new Set,n=!0,i=null;return{frame(a,o,s){let c=[],l=_(a,o,i===null?0:s-i);i=a.opening?.beat===`dome`?i??s:null,l&&c.push(l);for(let i of a.entities){if(i.key===`held:rifle`&&i.clip===`fire`&&i.clipTime<u.muzzle.seconds){let e=u.muzzle;c.push({what:`muzzle`,at:o.clone(),power:e.power*(1-i.clipTime/e.seconds)})}if(i.asset===`relay.box`){i.clip===`on`&&!t.has(i.key)&&(t.add(i.key),n||e.set(i.key,s));let a=s-(e.get(i.key)??-1/0),o=u.relayOn;a<o.seconds&&c.push({what:`relayOn`,at:new r(i.at.x,i.at.y+2.5,i.at.z),power:o.power*(1-a/o.seconds)**2})}let a=u.relayLantern;if(i.asset===`marker.relay`&&(i.clip===`dead`||i.clip===`hold`)&&s%a.blinkSeconds<a.onShare*a.blinkSeconds){let[e]=m(i),t=e?new r(e[0],e[1],e[2]):null;t&&t.distanceTo(o)<a.within&&c.push({what:`relayLantern`,at:t,power:a.power})}}return n=!1,c}}}function g(){let e=null;return t=>{let n=t.find(e=>e.key===`held:rifle`),r=n&&n.clip===`fire`?n.clipTime:null,i=r!==null&&(e===null||r<e);if(e=r,r===null)return 0;let a=Math.max(0,1-r/u.muzzle.seconds);return i?Math.max(a,c.firstShare):a}}function _(e,t,n){let i=u.exitSpill;if(e.opening?.beat!==`dome`||n<p+i.after)return null;let a=e.lamps.filter(e=>e.key.startsWith(`lamp:opening:dome:`));if(a.length===0)return null;let[o,s]=[a.reduce((e,t)=>e+t.at.x,0)/a.length-t.x,a.reduce((e,t)=>e+t.at.z,0)/a.length-t.z],c=Math.max(Math.hypot(o,s),1e-6),l=new r(t.x+o/c*i.behind,i.up,t.z+s/c*i.behind),d=.5+.5*Math.cos((n-p-i.after)*i.hz*2*Math.PI);return{what:`exitSpill`,at:l,power:i.power*(i.low+(1-i.low)*d)}}var v=d,y=e=>e.toFixed(4),b=new r(0,1,0),x=Object.keys(v.kinds);function S(e,t,n){let i=e.map(([e,t,n,r])=>[e,t,n,r<0?`beacon`:`lamp`]);for(let e of t)e.on&&!e.key.startsWith(`lamp:opening:`)&&i.push([e.at.x,s.lampHeight,e.at.z,`lamp`]);for(let e of n){let t=v.carried[e.asset],n=t&&e.clip!==null?t[e.clip]:void 0;for(let[t,a,o,s]of n??[]){let n=new r(t,a,o).multiplyScalar(e.scale).applyAxisAngle(b,e.facing);i.push([e.at.x+n.x,e.at.y+n.y,e.at.z+n.z,s])}}return i}function C(e,t){let n=e.find(e=>e.asset===`vehicle.helicopter`&&e.clip?.startsWith(`heli`));if(!n||Math.hypot(n.at.x-t.x,n.at.y-t.y,n.at.z-t.z)<=o.beyond)return[];let[r,i]=[Math.cos(n.facing),Math.sin(n.facing)],a=([e,t,a])=>[n.at.x+e*r+a*i,n.at.y+t,n.at.z-e*i+a*r];return[[...a(o.red),`heliRed`],[...a(o.white),`heliWhite`]]}function w(e,t,n){let r=l;return e.flatMap(e=>{if(e.asset!==`prop.rounds`||(e.variant??0)>=8)return[];let[i,a]=[t.x-e.at.x,t.z-e.at.z],o=Math.hypot(i,a);if(o<r.metres[0]||o>r.metres[1])return[];let s=n/r.seconds+Math.atan2(i,a)/(2*Math.PI)*r.turns+e.facing;return s-Math.floor(s)<r.share?[[e.at.x,e.at.y+.03,e.at.z,`brass`]]:[]})}var T=24,E=(e,t)=>e.flatMap(e=>e.far===!0&&e.on&&Math.hypot(e.at.x-t.x,e.at.z-t.z)>T?[[e.at.x,e.lightY??e.at.y,e.at.z,e.warm===!0?`warm`:`lamp`]]:[]);function D({viewport:r,depth:o,clip:c},l=`add`){let u=new n,d=0,p=t=>{t<=d||(d=Math.max(64,t*2),u.setAttribute(`position`,new a(new Float32Array(d*3),3).setUsage(e)),u.setAttribute(`kind`,new a(new Float32Array(d),1).setUsage(e)))};p(64);let m={value:0},[[h,g],[_,b]]=v.sizes.map(([e,t])=>[t,e]),S=x.map(e=>v.kinds[e]),C=e=>e.map(e=>`vec3(${e.map(y).join(`, `)})`).join(`, `),w=e=>e.map(y).join(`, `),T=new t({depthTest:!1,depthWrite:!1,transparent:l===`add`,blending:l===`add`?2:0,uniforms:{viewport:{value:r},time:m,depth:{value:o},near:c.near,far:c.far},vertexShader:`
      attribute float kind;
      uniform vec2 viewport;
      uniform float time;
      uniform sampler2D depth;
      uniform float near, far;
      const vec3 colours[${S.length}] = vec3[${S.length}](${C(S.map(e=>`tint`in e?e.tint:e.red?s.signal:v.white))});
      const float pulses[${S.length}] = float[${S.length}](${w(S.map(e=>+!!e.pulse))});
      const float blinks[${S.length}] = float[${S.length}](${w(S.map(e=>e.blinkHz))});
      const float bigger[${S.length}] = float[${S.length}](${w(S.map(e=>e.bigger))});
      const float eyes[${S.length}] = float[${S.length}](${w(S.map(e=>+!!e.eye))});
      const float clears[${S.length}] = float[${S.length}](${w(S.map(e=>+(`clear`in e)))});
      const float skies[${S.length}] = float[${S.length}](${w(S.map(e=>+!!e.sky))});
      varying vec3 tint;
      varying float size;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        float d = length(view.xyz);
        int k = int(kind + .5);
        // A lamp's point gives way to the lamp near the eye; an eye stays an eye.
        float close = eyes[k] > 0. ? 1. : smoothstep(${y(v.nearFrom)}, ${y(v.nearBy)}, d);
        float seen = skies[k] > 0. ? close : (1. - smoothstep(${y(v.full)}, ${y(v.reach)}, d) * ${y(1-v.farShare)}) * close;
        if ((d > ${y(v.reach)} && skies[k] == 0.) || seen <= 0.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vec4 clip = projectionMatrix * view;
        // What the scene drew at the point's centre, in metres from the eye's plane: the far plane where nothing was drawn.
        vec2 at = clip.xy / clip.w * .5 + .5;
        float z = texture2D(depth, at).r;
        float scene = near * far / (far - z * (far - near));
        if (clip.w <= 0. || (clears[k] == 0. && z < 1. && scene < -view.z - ${y(v.pull)})) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        clip.z = 0.;
        size = eyes[k] > 0. ? (d < ${y(f.nearMetres)} ? ${y(f.nearPixels)} : 1.) : (d < ${y(g)} ? ${y(h)} : d < ${y(b)} ? ${y(_)} : 1.) + bigger[k];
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
        gl_FragColor = vec4(floor(clamp(tint * corner, 0., 1.) * ${y(s.levels)} + threshold) / ${y(s.levels)}, 1.);
      }`}),E=new i(u,T);return E.frustumCulled=!1,E.name=l===`add`?`far lights`:`eyes`,{object:E,set(e,t){p(e.length);let n=u.getAttribute(`position`),r=u.getAttribute(`kind`);e.forEach(([e,t,i,a],o)=>{n.setXYZ(o,e,t,i),r.setX(o,x.indexOf(a))}),n.needsUpdate=!0,r.needsUpdate=!0,u.setDrawRange(0,e.length),m.value=t},dispose(){u.dispose(),T.dispose()}}}export{E as a,C as i,D as n,h as o,S as r,g as s,w as t};