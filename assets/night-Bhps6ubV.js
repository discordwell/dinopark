import{t as e}from"./registry-CpPo64jM.js";import{t}from"./asset-names-ZfrbG0Ce.js";import{J as n,Sn as r,Y as i,dt as a,ft as o,ot as s,p as c,pt as l,st as u,ut as d,vt as f}from"./three.core-B0OI2Xfd.js";import{B as p,U as m,V as h,t as g,z as _}from"./press-BythBOfv.js";import{$ as v,Mt as y,Y as b,at as x,l as S,p as C,w}from"./look-DGwt-60A.js";import{r as T}from"./lighting-jDqh4Enp.js";var E=v,D=e=>e.toFixed(4),O=e=>`vec3(${e.map(D).join(`,`)})`;function k(e,t){let c=g(`breach`),f=t.flatMap(e=>e.asset.startsWith(`opening.`)||e.asset===`fence.broken`?[]:M(e)),p=t.filter(e=>e.key.startsWith(`banner:`)).map(e=>(A.position.set(e.at.x,e.at.y,e.at.z),A.rotation.set(0,e.facing,0),A.scale.setScalar(e.scale),{light:m(A,[[...C.banner.light,void 0,`torch`]])[0],index:Number(e.key.slice(7))})),v=c.maps.patina;if(!v)throw Error(`the look's breach stock has no wall wear`);let S={...c.lightUniforms,lookPatina:{value:v}},w=new Map,T=new Set,D=new u({visible:!1});T.add(D);let O=new Set([c.stock,c.shadow]),k=(e,t)=>{if(O.has(e))return e;let n=e.blending===2;if(n&&!t.startsWith(`fx.`))return D;if(e instanceof r)return N(e);let s=e instanceof o||e instanceof d||e instanceof a||e instanceof l,c=e instanceof u||e instanceof i;if(!s&&!c)return e;let f={lit:s,wet:s&&t in y?y[t]:0,reflect:s&&t in x?x[t]:0,added:n,snap:!t.startsWith(`ground.`)},p=`${e.uuid}:${f.wet}:${f.reflect}:${f.snap}`,m=w.get(p);if(m)return m;let h=e.clone();return h.onBeforeCompile=e.onBeforeCompile,h.customProgramCacheKey=e.customProgramCacheKey,I(h,f,S),w.set(p,h),T.add(h),h},N=e=>{if(j.has(e))return e;j.add(e);let t=e.onBeforeCompile,n=e.customProgramCacheKey();return e.customProgramCacheKey=()=>`${n}|night:ink`,e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.uniforms.dp=S.dp,n.fragmentShader=_+n.fragmentShader;let i=n.fragmentShader.lastIndexOf(`}`);n.fragmentShader=`${n.fragmentShader.slice(0,i)}${V}
}`},e.needsUpdate=!0,e},P=[];return{carried:f,apply(e,t){e.traverse(e=>{e.isLight&&(e.visible=!1),(e instanceof s||e instanceof n)&&(e.material=Array.isArray(e.material)?e.material.map(e=>k(e,t)):k(e.material,t))})},frame(t,n,r,i,a=[],{interior:o=!1,flash:s=0}={}){let l=([e,,t])=>(e-r.x)**2+(t-r.z)**2,u=t.filter(e=>e.on).map(e=>[e.at.x,E.lampHeight,e.at.z,e.key.startsWith(`lamp:station`)?E.power.stationLamp:E.power.walkLamp]).concat(f,a,function(e,t){let n=C.banner,r=e=>((t-e*n.staggerSeconds)%n.everySeconds+n.everySeconds)%n.everySeconds<n.dipSeconds;return e.flatMap(e=>r(e.index)?[]:[e.light])}(p,i)).sort((e,t)=>l(e)-l(t));P.length=0;for(let e of n)P.push([e.at.x,e.at.y,e.at.z,e.power]);P.push(...u),P.length=Math.min(P.length,16),c.setLights({...E.lighting,...function(e){let t=h.eye,n=b,r=(t,n)=>t+(n-t)*Math.min(1,Math.max(0,e));return{eye:{power:r(t.power,n.eyePower),spread:r(t.spread,n.eyeSpread),by:r(t.by,n.eyeBy)},fog:{near:r(h.fog.near,n.fogNear)}}}(o?0:s),lamps:P,time:i,viewport:[e.x,e.y],interior:o})},dispose(){for(let e of T)e.dispose();T.clear(),w.clear()}}}var A=new f,j=new WeakSet;function M(n){let r=n.asset===`building.bunker`&&n.clip===`closed`?[[...S.shelter,`shelter`]]:e(n.asset,n.clip,n.clipTime);if(!r.length)return[];let i=t(n.asset),a=i.pivot===`span`&&n.clip===null&&n.length!==null,o=i.size[0],s=a?Math.max(1,Math.round(n.length/o)):1,c=(n.length??o)/s;if(A.position.set(n.at.x,n.at.y,n.at.z),A.rotation.set(0,n.facing,0),A.scale.set(a||n.length===null?n.scale:n.length/o,n.scale,n.scale),!a)return m(A,r);let l=[];for(let e=0;e<s;e++)for(let[t,n,i,a,u]of r)l.push(u?[(e-(s-1)/2+t/o)*c,n,i,a,u]:[(e-(s-1)/2+t/o)*c,n,i,a]);return m(A,l)}function N(e=e=>F.has(e)){let t=new Map;return n=>n.flatMap(n=>{if(!e(n.asset))return[];let r=n.asset===`vehicle.helicopter`||n.asset===`station.security`&&n.clip===`unpowered`,i=[n.asset,n.clip,n.at.x,n.at.y,n.at.z,n.facing,n.scale,n.length,r?n.clipTime:0].join(`|`),a=t.get(n.key);if(a?.state===i)return a.points;let o=M(n);return t.set(n.key,{state:i,points:o}),o})}function P(e){return e.flatMap(e=>e.asset===`station.security`&&e.clip===`unpowered`?M(e).filter(e=>e[5]===`torch`).map(([t,n,r])=>({x:t,y:n,z:r,phase:e.at.x*w.phasePerMetre})):[])}var F=new Set([`building.strongpoint`,`building.bunker`,`vehicle.helicopter`,`relay.box`,`station.ammo`,`station.security`]);function I(e,t,n){let r=e.onBeforeCompile,i=e.customProgramCacheKey();e.customProgramCacheKey=()=>`${i}|night:${t.lit?`lit`:`basic`}:${t.wet>0}:${t.reflect>0}:${t.added}:${t.snap}`,e.fog=!1,e.onBeforeCompile=(i,a)=>{r.call(e,i,a),Object.assign(i.uniforms,n,{lookWet:{value:t.wet},lookReflect:{value:t.reflect}}),i.defines={...i.defines,...t.lit?{LOOK_LIT:1}:{},...t.wet>0?{LOOK_WET:1}:{},...t.added?{LOOK_ADDED:1}:{},...t.snap?{LOOK_SNAP:1}:{}},i.vertexShader=`uniform vec2 viewport;
varying vec3 lookView;
${i.vertexShader.replace(`#include <fog_vertex>`,`${L}
#include <fog_vertex>`)}`;let o=`${R}
${i.fragmentShader.replace(`#include <opaque_fragment>`,B)}`;t.lit&&(o=o.replace(`#include <aomap_fragment>`,`#include <aomap_fragment>
${z}`)),i.fragmentShader=o},e.needsUpdate=!0}var L=`
  lookView = mvPosition.xyz;
  #ifdef LOOK_SNAP
  if (gl_Position.w > ${D(E.snap.beyondMetres)}) {
    vec2 lookGrid = viewport * ${D(E.snap.perPixel/2)};
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * lookGrid + .5) / lookGrid * gl_Position.w;
  }
  #endif`,R=`
${p}
uniform float lookWet, lookReflect;
uniform sampler2D lookPatina;
varying vec3 lookView;
vec3 lookGlow = vec3(0.);
vec3 lookWorldAt() { return cameraPosition + (vec4(lookView, 0.) * viewMatrix).xyz; }`,z=`{
  vec3 lookWorld = lookWorldAt();
  vec3 lookN = normalize((vec4(normal, 0.) * viewMatrix).xyz);
  vec3 lookRay = lookWorld - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 lookAxis = abs(lookN);
  vec2 lookFace = lookAxis.y > .7 ? lookWorld.xz : vec2(lookAxis.x > lookAxis.z ? lookWorld.z : lookWorld.x, -lookWorld.y);
  float lookDirt = texture2D(lookPatina, lookFace / ${D(E.wear.every)}).r;
  vec3 lookBase = sRGBTransferOETF(vec4(clamp(diffuseColor.rgb, 0., 1.), 1.)).rgb;
  // R102: outside, the park keeps its own ink under a lamp, soured green, the roof red brought down to rust.
  if (!dp.interior) lookBase = mix(vec3(luma(lookBase)), lookBase, ${D(E.sour.keep)}) * ${O(E.sour.cast)};
  lookBase *= ${D(E.wear.base)} + ${D(E.wear.dirt)} * lookDirt;
  float lookLight, lookPools = 0.;
  vec3 lookRed, lookShine;
  vec2 lookSpot;
  #ifdef LOOK_WET
    vec2 lookP = lookWorld.xz;
    lookPools = lookWet * smoothstep(-.2, .9, sin(lookP.x * .31 + sin(lookP.y * .23)) + cos(lookP.y * .51 - lookP.x * .27) * .48);
  #endif
  illuminate(lookWorld, lookN, lookEye, lookDistance, lookPools, 0, lookReflect,
             lookLight, lookRed, lookShine, lookGlow, lookSpot);
  vec3 lookOut = lookBase * lookLight + luma(lookBase) * lookRed + lookShine;
  reflectedLight.directDiffuse = sRGBTransferEOTF(vec4(lookOut, 1.)).rgb;
  reflectedLight.indirectDiffuse = vec3(0.);
  reflectedLight.directSpecular = vec3(0.);
  reflectedLight.indirectSpecular = vec3(0.);
}`,B=`{
  vec3 lookRay = lookWorldAt() - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 c = sRGBTransferOETF(vec4(max(outgoingLight, 0.), 1.)).rgb;
  vec3 inked = mix(copy(luma(c)), signal * c.r, smoothstep(${D(E.redShare[0])}, ${D(E.redShare[1])}, (c.r - max(c.g, c.b)) / max(c.r, 1e-4)));
  #ifdef LOOK_LIT
    if (!dp.interior) inked = c;
  #endif
  float fog = fogAmount(lookDistance);
  vec2 spot = (gl_FragCoord.xy - .5 * viewport) / viewport.y;
  inked = (inked * (1. - fog) + lookGlow) * vignette(spot);
  #ifndef LOOK_ADDED
    float lookVeil = fog * smoothstep(dp.fog.near + ${D(E.veilFrom)} * (dp.fog.far - dp.fog.near), dp.fog.far, lookDistance);
    inked += (dp.fog.colour + horizon(lookEye, time)) * lookVeil;
  #endif
  gl_FragColor = vec4(screen(inked), diffuseColor.a);
}`,V=`{
  vec3 lookC = sRGBTransferOETF(vec4(clamp(gl_FragColor.rgb, 0., 1.), 1.)).rgb;
  float lookV = dot(lookC, ${O(E.luma)});
  vec3 lookPaper = ${O(E.paper[0])} * lookV + ${O(E.paper[1])} * lookV * lookV;
  lookC = mix(lookPaper, ${O(E.signal)} * lookC.r, smoothstep(${D(E.redShare[0])}, ${D(E.redShare[1])}, (lookC.r - max(lookC.g, lookC.b)) / max(lookC.r, 1e-4)));
  float lookZ = ${D(E.near*E.far)} / (${D(E.far)} - gl_FragCoord.z * ${D(E.far-E.near)});
  gl_FragColor.rgb = lookC * (1. - fogAmount(lookZ));
}`;function H(e){let t={fog:e.fog,background:e.background,environment:e.environment};e.fog=null,e.background=new c(0),e.environment=null;let n=g(`breach`).atmosphere(),r=T(E.rain.strength,E.rain.grey);return e.add(n,r),{rain:r,update(e){r.material.uniforms.seconds.value=e},dispose(){n.removeFromParent(),r.removeFromParent(),r.geometry.dispose(),r.material.dispose(),e.fog=t.fog,e.background=t.background,e.environment=t.environment}}}export{P as a,M as i,H as n,k as r,N as t};