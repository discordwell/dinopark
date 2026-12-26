import{En as e,Q as t,Z as n,gt as r,ht as i,lt as a,m as o,mt as s,pt as c,ut as l,xt as u}from"./three.core-D_9Zd7Es.js";import{t as d}from"./registry-Ytiil15I.js";import{t as f}from"./asset-names-dtdJ_yQX.js";import{Wt as p,b as m,t as h,x as g,y as _}from"./press-CdhfEC5D.js";import{F as v,Ot as y,R as b,bt as x,gt as S,h as C,jt as w,v as T,vn as E}from"./look-rm7SyXDJ.js";import{w as D}from"./ownNight-vlnoI5fs.js";import{r as O}from"./land-D2CmF2W3.js";import{r as k}from"./lighting-NdFYC0u4.js";var A=x,j=e=>e.toFixed(4),M=e=>`vec3(${e.map(j).join(`,`)})`;function N(e){let t=g.eye,n=S,r=(t,n)=>t+(n-t)*Math.min(1,Math.max(0,e));return{eye:{power:r(t.power,n.eyePower),spread:r(t.spread,n.eyeSpread),by:r(t.by,n.eyeBy)},fog:{near:r(g.fog.near,n.fogNear)}}}var P=e=>({ambient:O.ambient,lambert:O.lambert,mist:{height:e+O.mist.over,strength:O.mist.strength,from:O.mist.from,by:O.mist.by,pool:O.mist.pool}});function F(o,u){let d=h(`breach`),f=u.flatMap(e=>e.asset.startsWith(`opening.`)||e.asset===`fence.broken`?[]:G(e)),m=u.filter(e=>e.key.startsWith(`banner:`)).map(e=>(L.position.set(e.at.x,e.at.y,e.at.z),L.rotation.set(0,e.facing,0),L.scale.setScalar(e.scale),{light:p(L,[[...T.banner.light,void 0,`torch`]])[0],index:Number(e.key.slice(7))})),v=d.maps.patina;if(!v)throw Error(`the look's breach stock has no wall wear`);let x={...d.lightUniforms,lookPatina:{value:v}},S=new Map,C=new Set,D=new l({visible:!1});C.add(D);let O=new Set([d.stock,d.fades,d.shadow]),k=d.stock.clone();k.uniforms=d.stock.uniforms,k.defines={...d.stock.defines,LOOK_HELD:b.lamps},C.add(k);let j=d.stock.clone();j.uniforms=d.stock.uniforms,j.defines={...k.defines,LOOK_HELD_TONE:y.tone.toFixed(3)},C.add(j);let M=(n,a)=>{if(n===d.stock&&(a===`fp.pistol`||a===`fp.hands`)&&b.lamps<16)return j;if(n===d.stock&&a.startsWith(`fp.`)&&b.lamps<16)return k;if(O.has(n))return n;let o=n.blending===2;if(o&&!a.startsWith(`fx.`))return D;if(n instanceof e)return F(n);let u=n instanceof i||n instanceof c||n instanceof s||n instanceof r,f=n instanceof l||n instanceof t;if(!u&&!f)return n;let p={lit:u,wet:u&&a in E?E[a]:0,reflect:u&&a in w?w[a]:0,added:o,snap:!a.startsWith(`ground.`)},m=`${n.uuid}:${p.wet}:${p.reflect}:${p.snap}`,h=S.get(m);if(h)return h;let g=n.clone();return g.onBeforeCompile=n.onBeforeCompile,g.customProgramCacheKey=n.customProgramCacheKey,Y(g,p,x),S.set(m,g),C.add(g),g},F=e=>{if(W.has(e))return e;W.add(e);let t=e.onBeforeCompile,n=e.customProgramCacheKey();return e.customProgramCacheKey=()=>`${n}|night:ink`,e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.uniforms.dp=x.dp,n.fragmentShader=_+n.fragmentShader;let i=n.fragmentShader.lastIndexOf(`}`);n.fragmentShader=`${n.fragmentShader.slice(0,i)}${ee}
}`},e.needsUpdate=!0,e},R=[],K=null;return{carried:f,apply(e,t){e.traverse(e=>{e.isLight&&(e.visible=!1),(e instanceof a||e instanceof n)&&(e.material=Array.isArray(e.material)?e.material.map(e=>M(e,t)):M(e.material,t))})},frame(e,t,n,r,i=[],{interior:a=!1,below:s=!1,inRoom:c=!1,behindDoor:l,current:u=1,roofed:p=!1,flash:h=0,feet:_,look:v,ground:y=()=>0}={}){let b=p?I.share:0;K={at:r,share:K===null?b:K.share+(b-K.share)*Math.min(1,Math.max(0,r-K.at)/I.seconds)};let x=([e,,t])=>(e-n.x)**2+(t-n.z)**2,S=e.filter(e=>e.on).map(e=>e.light===void 0?[e.at.x,e.lightY??A.lampHeight,e.at.z,e.key.startsWith(`lamp:station`)?A.power.stationLamp:e.way?A.power.wayLamp:A.power.walkLamp,...e.tint===void 0?[]:[void 0,void 0,e.tint]]:[e.at.x,e.lightY??A.lampHeight,e.at.z,e.light.power,void 0,e.light.pool]).concat(f,function(e,t){let n=T.banner,r=e=>((t-e*n.staggerSeconds)%n.everySeconds+n.everySeconds)%n.everySeconds<n.dipSeconds;return e.flatMap(e=>r(e.index)?[]:[e.light])}(m,r)).filter(e=>z(e,y)===s).concat(s?i.filter(e=>z(e,y)):i).filter(e=>!(c&&V(e)&&x(e)>B**2)).filter(e=>l===void 0||V(e)||e[0]<l.min.x||e[0]>l.max.x||e[2]<l.min.z||e[2]>l.max.z).sort((e,t)=>x(e)-x(t));if(R.length=0,!s)for(let e of t)R.push([e.at.x,e.at.y,e.at.z,e.power]);let C=0;if(R.push(...s?S.filter(e=>!V(e)||++C<=H):S),R.length=Math.min(R.length,16),u<1)for(let[e,t]of R.entries())R[e]=[t[0],t[1],t[2],t[3]*u,t[4],t[5],t[6]];R.sort((e,t)=>(e[0]-n.x)**2+(e[1]-n.y)**2+(e[2]-n.z)**2-((t[0]-n.x)**2+(t[1]-n.y)**2+(t[2]-n.z)**2));let w={...A.lighting,..._===void 0?{}:P(_),...s?U(h,u):function(e){let{eye:t,fog:n}=N(e),r=g;return{ambient:r.ambient,lambert:r.lambert,mist:{strength:r.mist.strength},dyed:r.dyed,eye:t,fog:{...n,bank:r.fog.bank}}}(a?0:h),interior:a,roofed:K.share,current:u};d.setLights({...v?v.light(w,v.at):w,lamps:v?v.lamps(R,v.at):R,time:r,viewport:[o.x,o.y]})},dispose(){for(let e of C)e.dispose();C.clear(),S.clear()}}}var I={share:.92,seconds:.5},L=new u,R=-1,z=([e,t,n],r)=>t<r(e,n)+R,B=6,V=e=>e[5]===`tunnel`||e[5]===`cold`,H=6;function U(e,t){let{eye:n,fog:r}=N(e),i=D.light,a=i.dark+(1-i.dark)*t;return{ambient:i.ambient*a,lambert:i.lambert*a,mist:{strength:0},dyed:i.dyed,eye:{...n,power:Math.max(i.eye,n.power-g.eye.power+i.eye)*a},fog:{...r,bank:i.bank}}}var W=new WeakSet;function G(e){let t=e.asset===`building.bunker`&&e.clip===`closed`?[[...C.shelter,`shelter`]]:d(e.asset,e.clip,e.clipTime,e.variant);if(!t.length)return[];let n=f(e.asset),r=n.pivot===`span`&&e.clip===null&&e.length!==null,i=n.size[0],a=r?Math.max(1,Math.round(e.length/i)):1,o=(e.length??i)/a;if(L.position.set(e.at.x,e.at.y,e.at.z),L.rotation.set(0,e.facing,0),L.scale.set(r||e.length===null?e.scale:e.length/i,e.scale,e.scale),!r)return p(L,t);let s=[];for(let e=0;e<a;e++)for(let[n,r,c,l,u]of t)s.push(u?[(e-(a-1)/2+n/i)*o,r,c,l,u]:[(e-(a-1)/2+n/i)*o,r,c,l]);return p(L,s)}function K(e=e=>J.has(e)){let t=new Map;return n=>n.flatMap(n=>{if(!e(n.asset))return[];let r=n.asset===`vehicle.helicopter`||n.asset===`station.security`&&n.clip===`unpowered`,i=[n.asset,n.clip,n.variant,n.at.x,n.at.y,n.at.z,n.facing,n.scale,n.length,r?n.clipTime:0].join(`|`),a=t.get(n.key);if(a?.state===i)return a.points;let o=G(n);return t.set(n.key,{state:i,points:o}),o})}function q(e){return e.flatMap(e=>e.asset===`station.security`&&e.clip===`unpowered`?G(e).filter(e=>e[5]===`torch`).map(([t,n,r])=>({x:t,y:n,z:r,phase:e.at.x*v.phasePerMetre})):[])}var J=new Set([`building.strongpoint`,`building.bunker`,`vehicle.helicopter`,`relay.box`,`station.ammo`,`station.security`,`gate.containment`,`keeper.clear`,`keeper.lamp`,`keeper.along`,`keeper.shaft`,`keeper.door`,`keeper.hall`,`keeper.bay`,`keeper.rack`,`keeper.bench`,`keeper.own.hall`,`keeper.own.piece`,`keeper.own.thing`,`keeper.happens`,`keeper.rails`,`keeper.handcar`]);function Y(e,t,n){let r=e.onBeforeCompile,i=e.customProgramCacheKey();e.customProgramCacheKey=()=>`${i}|night:${t.lit?`lit`:`basic`}:${t.wet>0}:${t.reflect>0}:${t.added}:${t.snap}`,e.fog=!1,e.onBeforeCompile=(i,a)=>{r.call(e,i,a),Object.assign(i.uniforms,n,{lookWet:{value:t.wet},lookReflect:{value:t.reflect}}),i.defines={...i.defines,...t.lit?{LOOK_LIT:1}:{},...t.wet>0?{LOOK_WET:1}:{},...t.added?{LOOK_ADDED:1}:{},...t.snap?{LOOK_SNAP:1}:{}},i.vertexShader=`uniform vec2 viewport;
varying vec3 lookView;
${i.vertexShader.replace(`#include <fog_vertex>`,`${X}
#include <fog_vertex>`)}`;let o=`${Z}
${i.fragmentShader.replace(`#include <opaque_fragment>`,$)}`;t.lit&&(o=o.replace(`#include <aomap_fragment>`,`#include <aomap_fragment>
${Q}`)),i.fragmentShader=o},e.needsUpdate=!0}var X=`
  lookView = mvPosition.xyz;
  #ifdef LOOK_SNAP
  if (gl_Position.w > ${j(A.snap.beyondMetres)}) {
    vec2 lookGrid = viewport * ${j(A.snap.perPixel/2)};
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * lookGrid + .5) / lookGrid * gl_Position.w;
  }
  #endif`,Z=`
${m}
uniform float lookWet, lookReflect;
uniform sampler2D lookPatina;
varying vec3 lookView;
vec3 lookGlow = vec3(0.);
vec3 lookWorldAt() { return cameraPosition + (vec4(lookView, 0.) * viewMatrix).xyz; }`,Q=`{
  vec3 lookWorld = lookWorldAt();
  vec3 lookN = normalize((vec4(normal, 0.) * viewMatrix).xyz);
  vec3 lookRay = lookWorld - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 lookAxis = abs(lookN);
  vec2 lookFace = lookAxis.y > .7 ? lookWorld.xz : vec2(lookAxis.x > lookAxis.z ? lookWorld.z : lookWorld.x, -lookWorld.y);
  float lookDirt = texture2D(lookPatina, lookFace / ${j(A.wear.every)}).r;
  vec3 lookBase = sRGBTransferOETF(vec4(clamp(diffuseColor.rgb, 0., 1.), 1.)).rgb;
  // R102: outside, the park keeps its own ink under a lamp, soured green, the roof red brought down to rust.
  if (!dp.interior) lookBase = mix(vec3(luma(lookBase)), lookBase, ${j(A.sour.keep)}) * ${M(A.sour.cast)};
  lookBase *= ${j(A.wear.base)} + ${j(A.wear.dirt)} * lookDirt;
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
}`,$=`{
  vec3 lookRay = lookWorldAt() - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 c = sRGBTransferOETF(vec4(max(outgoingLight, 0.), 1.)).rgb;
  vec3 inked = mix(copy(luma(c)), signal * c.r, smoothstep(${j(A.redShare[0])}, ${j(A.redShare[1])}, (c.r - max(c.g, c.b)) / max(c.r, 1e-4)));
  #ifdef LOOK_LIT
    if (!dp.interior) inked = c;
  #endif
  float fog = fogAmount(lookDistance);
  vec2 spot = (gl_FragCoord.xy - .5 * viewport) / viewport.y;
  inked = (inked * (1. - fog) + lookGlow) * vignette(spot);
  #ifndef LOOK_ADDED
    float lookVeil = fog * smoothstep(dp.fog.near + ${j(A.veilFrom)} * (dp.fog.far - dp.fog.near), dp.fog.far, lookDistance);
    inked += (dp.fog.colour + air(lookEye, time)) * lookVeil;
  #endif
  gl_FragColor = vec4(screen(inked), diffuseColor.a);
}`,ee=`{
  vec3 lookC = sRGBTransferOETF(vec4(clamp(gl_FragColor.rgb, 0., 1.), 1.)).rgb;
  float lookV = dot(lookC, ${M(A.luma)});
  vec3 lookPaper = ${M(A.paper[0])} * lookV + ${M(A.paper[1])} * lookV * lookV;
  lookC = mix(lookPaper, ${M(A.signal)} * lookC.r, smoothstep(${j(A.redShare[0])}, ${j(A.redShare[1])}, (lookC.r - max(lookC.g, lookC.b)) / max(lookC.r, 1e-4)));
  float lookZ = ${j(A.near*A.far)} / (${j(A.far)} - gl_FragCoord.z * ${j(A.far-A.near)});
  gl_FragColor.rgb = lookC * (1. - fogAmount(lookZ));
}`;function te(e){let t={fog:e.fog,background:e.background,environment:e.environment};e.fog=null,e.background=new o(0),e.environment=null;let n=h(`breach`).atmosphere(),r=k(A.rain.strength,A.rain.grey);return e.add(n,r),{rain:r,update(e){r.material.uniforms.seconds.value=e},dispose(){n.removeFromParent(),r.removeFromParent(),r.geometry.dispose(),r.material.dispose(),e.fog=t.fog,e.background=t.background,e.environment=t.environment}}}export{q as a,G as i,te as n,F as r,K as t};