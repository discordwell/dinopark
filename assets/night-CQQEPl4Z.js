import{$ as e,$n as t,Ct as n,D as r,Dn as i,F as a,On as o,Tt as s,_t as c,ar as l,bt as u,c as d,cr as f,dt as p,et as m,ft as h,gt as g,h as _,ht as v,ir as y,nt as b,tt as x,u as S,vt as C}from"./three.core-DOPEutGZ.js";import{t as w}from"./registry-CknDAuca.js";import{t as T}from"./asset-names-CdQCnbsw.js";import{D as E,E as D,T as O,t as k,ut as A}from"./press-Dwv5K-tW.js";import{F as ee,Ot as j,R as M,bt as te,gt as ne,h as re,jt as N,v as P,vn as F}from"./look-DBnBDfWn.js";import{Dd as ie,Fd as ae}from"./roomPlace-CS6XAPLM.js";import{a as I}from"./land-BY_-j8z_.js";import{r as oe}from"./lighting-DQrQ5tsP.js";import{Q as L}from"./ground-CPqxqsBw.js";var R=I.grate,z={every:.22,first:1.58,half:.048,lets:.3,none:.62},B=`
uniform int grateCount;
uniform vec4 grateAt[2];   // its middle, x and z; half its size
uniform vec4 grateLie[2];  // how high its bars lie, its tunnel's ceiling and its floor; 1: its bars run along x; 2: it has none
uniform float grateOver[2]; // 1: something stands over it, and grateSeen has it
uniform vec3 grateTo;              // the way to the light
uniform vec3 grateInk;             // its colour, as strong as it is
uniform sampler2D grateSeen;       // what stands over them as the light sees it, one beside the other
// What stands on it and is in the way, at a place of its bars ('on': -1 to 1 each way).
float grateShut(int i, vec2 on){ return grateOver[i]>0. ? textureLod(grateSeen,vec2((float(i)+clamp(.5+.5*on.x,.01,.99))/2.,.5+.5*on.y),0.).r : 0.; }
float grateBars(int i, vec2 off, float soft){
  if(grateLie[i].w>1.5) return ${z.none.toFixed(2)};
  float along=grateLie[i].w>.5 ? off.y : off.x, across=grateLie[i].w>.5 ? off.x : off.y;
  float half_=grateLie[i].w>.5 ? grateAt[i].z : grateAt[i].w;
  float bar=abs(fract((along+${z.first.toFixed(2)})/${z.every}+.5)-.5)*${z.every};
  float beam=abs(abs(across)-.5*half_);
  return mix(${z.lets},1.,smoothstep(${z.half}-soft,${z.half}+soft,bar)*smoothstep(.045-soft,.045+soft,beam));
}
float throughGrate(int i, vec3 p){
  vec4 lie=grateLie[i];
  if(p.y>lie.x-.02) return 0.;
  vec2 lean=grateTo.xz/grateTo.y;
  vec2 top=p.xz+lean*(lie.x-p.y)-grateAt[i].xy, sill=p.xz+lean*max(0.,lie.y-p.y)-grateAt[i].xy;
  vec2 in_=grateAt[i].zw-max(abs(top),abs(sill));
  if(min(in_.x,in_.y)<0.) return 0.;
  return grateBars(i,top,.012+.012*(lie.x-p.y))*(1.-grateShut(i,top/grateAt[i].zw));
}
`,V={grateCount:{value:0},grateAt:{value:Array.from({length:2},()=>new l)},grateLie:{value:Array.from({length:2},()=>new l)},grateOver:{value:new Float32Array(2)},grateTo:{value:new y(...R.to).normalize()},grateInk:{value:new y},grateSeen:{value:null}},H={across:40,high:7},U={drops:46,splashes:14};function se(e){let n=V,c=new f(H.across*2,H.across,{minFilter:u,magFilter:u,generateMipmaps:!1,depthBuffer:!0});c.depthTexture=new r(H.across*2,H.across,t);let l=new f(H.across*2,H.across,{minFilter:b,magFilter:b,generateMipmaps:!1,depthBuffer:!1}),m=new d;m.setAttribute(`position`,new a([-1,-1,0,3,-1,0,-1,3,0],3));let h=new o({depthTest:!1,depthWrite:!1,uniforms:{deep:{value:c.depthTexture}},vertexShader:`varying vec2 at; void main(){ at=.5+.5*position.xy; gl_Position=vec4(position.xy,0.,1.); }`,fragmentShader:`uniform sampler2D deep; varying vec2 at; void main(){ gl_FragColor=vec4(texture2D(deep,at).r<.9999 ? 1. : 0.); }`}),g=new p(m,h),_=new s,v=new i;g.frustumCulled=!1,v.add(g);let y=new S;y.matrixAutoUpdate=y.matrixWorldAutoUpdate=!1,y.layers.set(5);let x=ce();e.add(x);let C=e=>{let t=L(e),[n,r]=[R.to[0]/R.to[1],R.to[2]/R.to[1]],i=e.top-.03;y.projectionMatrix.set(1/t.x,-n/t.x,0,(n*i-e.at.x)/t.x,0,-r/t.z,1/t.z,(r*i-e.at.z)/t.z,0,-2/H.high,0,1+2*i/H.high,0,0,0,1),y.projectionMatrixInverse.copy(y.projectionMatrix).invert()};return{frame(e,t,r){let i=t.slice(0,2),a=R.strength*(window.__fpGrate??1);if(n.grateCount.value=i.length,x.visible=i.some(e=>e.rain),i.length===0)return;n.grateInk.value.set(...R.ink).multiplyScalar(a),n.grateSeen.value=l.texture;let o=!1;if(i.forEach((t,i)=>{let a=L(t);if(n.grateAt.value[i].set(t.at.x,t.at.z,a.x,a.z),n.grateLie.value[i].set(t.top+.03,t.roof,t.floor,t.open===!0?2:+!!t.northSouth),n.grateOver.value[i]=+(t.shut>0),t.shut<=0)return;let s={target:e.getRenderTarget(),clear:e.autoClear};o||(e.setRenderTarget(c),e.clear()),o=!0,C(t),e.autoClear=!1,c.viewport.set(i*H.across,0,H.across,H.across),c.scissor.copy(c.viewport),c.scissorTest=!0,e.setRenderTarget(c);for(let t of r)e.render(t,y);c.scissorTest=!1,c.viewport.set(0,0,H.across*2,H.across),e.setRenderTarget(s.target),e.autoClear=s.clear}),o){let t=e.getRenderTarget();e.setRenderTarget(l),e.render(v,_),e.setRenderTarget(t)}},dispose(){n.grateCount.value=0,n.grateSeen.value=null,x.removeFromParent(),x.geometry.dispose(),x.material.dispose(),m.dispose(),h.dispose(),c.depthTexture?.dispose(),c.dispose(),l.dispose()}}}function ce(){let e=[],t=[],n=[],r=9173,i=()=>(r=r*16807%0x7fffffff)/0x7fffffff;for(let r=0;r<2;r++)for(let a=0;a<U.drops+U.splashes;a++){let o=[i()*2-1,i(),i()*2-1],s=a<U.drops?0:1;for(let i of[0,1])e.push(...o),t.push(i),n.push(r+10*s)}let s=new d;s.setAttribute(`position`,new a(e,3)),s.setAttribute(`tip`,new a(t,1)),s.setAttribute(`of`,new a(n,1));let c=new o({transparent:!0,depthWrite:!1,uniforms:{...V,time:k(`breach`).lightUniforms.time},vertexShader:`
      attribute float tip, of;
      uniform float time;
      varying float a;
      ${B}
      void main(){
        bool spurt=of>5.;
        int i=int(of-(spurt?10.:0.)+.5);
        vec4 at=grateAt[i], lie_=grateLie[i];
        float high=lie_.x-lie_.z, t=position.y+time*(spurt?2.6:8.5/high), n=floor(t);
        t-=n;
        // Each falls somewhere else than the one before it.
        vec2 on=fract(vec2(position.x,position.z)*.5+.5+n*vec2(.618,.414))*2.-1.;
        vec3 p=vec3(at.x+on.x*at.z*.97,lie_.x-t*high,at.y+on.y*at.w*.97);
        if(spurt) {
          vec2 way=vec2(cos(n*2.4+position.x*9.),sin(n*2.4+position.x*9.));
          p.y=lie_.z+.02+tip*.10*(1.-t); p.xz+=way*(.03+.12*t)*(.3+tip);
          a=t<.42 ? .55*(1.-t/.42) : 0.;
        } else { p.y+=tip*.26; a=(.16+.5*tip)*step(p.y,lie_.x+.1); }
        a*=(i<grateCount ? 1. : 0.)*(1.-.92*grateShut(i,on))*(.35+.65*min(1.,length(grateInk)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:`varying float a; void main(){ gl_FragColor=vec4(.50,.64,.72,a); }`}),l=new x(s,c);return l.name=`rain:grates`,l.frustumCulled=!1,l}var W=te,G=e=>e.toFixed(4),K=e=>`vec3(${e.map(G).join(`,`)})`;function q(e){let t=E.eye,n=ne,r=(t,n)=>t+(n-t)*Math.min(1,Math.max(0,e));return{eye:{power:r(t.power,n.eyePower),spread:r(t.spread,n.eyeSpread),by:r(t.by,n.eyeBy)},fog:{near:r(E.fog.near,n.fogNear)}}}var le=e=>({ambient:I.ambient,lambert:I.lambert,mist:{height:e+I.mist.over,strength:I.mist.strength,from:I.mist.from,by:I.mist.by,pool:I.mist.pool}}),ue=e=>e.key.startsWith(`lamp:land:`)||e.key.startsWith(`lamp:find:`)&&e.key.endsWith(`:post`),de=9;function et(t,n){let r=k(`breach`),i=n.flatMap(e=>e.asset.startsWith(`opening.`)||e.asset===`fence.broken`?[]:$(e)),a=n.filter(e=>e.key.startsWith(`banner:`)).map(e=>(Y.position.set(e.at.x,e.at.y,e.at.z),Y.rotation.set(0,e.facing,0),Y.scale.setScalar(e.scale),{light:A(Y,[[...P.banner.light,void 0,`torch`]])[0],index:Number(e.key.slice(7))})),s=r.maps.patina;if(!s)throw Error(`the look's breach stock has no wall wear`);let l={...r.lightUniforms,lookPatina:{value:s}},u=new Map,d=new Set,f=new h({visible:!1});d.add(f);let _=new Set([r.stock,r.fades,r.shadow]),y=r.stock.clone();y.uniforms=r.stock.uniforms,y.defines={...r.stock.defines,LOOK_HELD:M.lamps},d.add(y);let b=r.stock.clone();b.uniforms=r.stock.uniforms,b.defines={...y.defines,LOOK_HELD_TONE:j.tone.toFixed(3)},d.add(b);let x=(e,t)=>{if(e===r.stock&&(t===`fp.pistol`||t===`fp.hands`)&&M.lamps<16)return b;if(e===r.stock&&t.startsWith(`fp.`)&&M.lamps<16)return y;if(_.has(e))return e;let n=e.blending===2;if(n&&!t.startsWith(`fx.`))return f;if(e instanceof o)return S(e);let i=e instanceof c||e instanceof v||e instanceof g||e instanceof C,a=e instanceof h||e instanceof m;if(!i&&!a)return e;let s={lit:i,wet:i&&t in F?F[t]:0,reflect:i&&t in N?N[t]:0,added:n,snap:!t.startsWith(`ground.`)},p=`${e.uuid}:${s.wet}:${s.reflect}:${s.snap}`,x=u.get(p);if(x)return x;let w=e.clone();return w.onBeforeCompile=e.onBeforeCompile,w.customProgramCacheKey=e.customProgramCacheKey,ct(w,s,l),u.set(p,w),d.add(w),w},S=e=>{if(Q.has(e))return e;Q.add(e);let t=e.onBeforeCompile,n=e.customProgramCacheKey();return e.customProgramCacheKey=()=>`${n}|night:ink`,e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.uniforms.dp=l.dp,n.fragmentShader=O+n.fragmentShader;let i=n.fragmentShader.lastIndexOf(`}`);n.fragmentShader=`${n.fragmentShader.slice(0,i)}${tn}
}`},e.needsUpdate=!0,e},w=[],T=null;return{carried:i,apply(t,n){t.traverse(t=>{t.isLight&&(t.visible=!1),(t instanceof p||t instanceof e)&&(t.material=Array.isArray(t.material)?t.material.map(e=>x(e,n)):x(t.material,n))})},frame(e,n,o,s,c=[],{interior:l=!1,below:u=!1,inRoom:d=!1,behindDoor:f,current:p=1,dazed:m=0,roofed:h=!1,covered:g=!1,grates:_=[],flash:v=0,feet:y,look:b,ground:x=()=>0}={}){let S=h?J.share:0;T={at:s,share:T===null?S:T.share+(S-T.share)*Math.min(1,Math.max(0,s-T.at)/J.seconds)};let C=([e,,t])=>(e-o.x)**2+(t-o.z)**2,D=e.filter(e=>e.on&&e.cut===!0).map(e=>{let t=e.light?.power??W.power.walkLamp,n=e.lightY??0;return e.light?.pool===void 0?g?[e.at.x,n,e.at.z,t,void 0,`tunnel`]:[e.at.x,n,e.at.z,t]:[e.at.x,n,e.at.z,t,void 0,e.light.pool]}),O=g?[...D,..._.slice(0,2).map(e=>[e.at.x,e.roof+.1,e.at.z,I.grate.sky*(1-e.shut)**1.5,void 0,`sky`]),...[...i,...c].filter(e=>X(e,x))].sort((e,t)=>C(e)-C(t)):e.filter(e=>e.on&&e.cut!==!0).map(e=>e.light===void 0?ue(e)?[e.at.x,e.lightY??W.lampHeight,e.at.z,de,`walk`,void 0,...e.tint===void 0?[]:[e.tint]]:[e.at.x,e.lightY??W.lampHeight,e.at.z,e.key.startsWith(`lamp:station`)?W.power.stationLamp:e.way?W.power.wayLamp:W.power.walkLamp,...e.tint===void 0?[]:[void 0,void 0,e.tint]]:[e.at.x,e.lightY??W.lampHeight,e.at.z,e.light.power,void 0,e.light.pool]).concat(i,function(e,t){let n=P.banner,r=e=>((t-e*n.staggerSeconds)%n.everySeconds+n.everySeconds)%n.everySeconds<n.dipSeconds;return e.flatMap(e=>r(e.index)?[]:[e.light])}(a,s)).filter(e=>X(e,x)===u).concat(u?c.filter(e=>X(e,x)):c,u?[]:D).filter(e=>!(d&&Z(e)&&C(e)>nt**2)).filter(e=>f===void 0||Z(e)||e[0]<f.min.x||e[0]>f.max.x||e[2]<f.min.z||e[2]>f.max.z).sort((e,t)=>C(e)-C(t));if(w.length=0,!u)for(let e of n)w.push([e.at.x,e.at.y,e.at.z,e.power]);let k=0;if(w.push(...u?O.filter(e=>!Z(e)||++k<=rt):O),w.length=Math.min(w.length,16),p<1)for(let[e,t]of w.entries())w[e]=[t[0],t[1],t[2],t[3]*p,t[4],t[5],t[6]];w.sort((e,t)=>(e[0]-o.x)**2+(e[1]-o.y)**2+(e[2]-o.z)**2-((t[0]-o.x)**2+(t[1]-o.y)**2+(t[2]-o.z)**2));let A={...W.lighting,...y===void 0?{}:le(y),...u||g?it(v,p,m):function(e){let{eye:t,fog:n}=q(e),r=E;return{ambient:r.ambient,lambert:r.lambert,mist:{strength:r.mist.strength},dyed:r.dyed,eye:t,fog:{...n,bank:r.fog.bank}}}(l?0:v),interior:l,roofed:T.share,current:p};r.setLights({...b?b.light(A,b.at):A,lamps:b?b.lamps(w,b.at):w,time:s,viewport:[t.x,t.y]})},dispose(){for(let e of d)e.dispose();d.clear(),u.clear()}}}var J={share:.92,seconds:.5},Y=new n,tt=-1,X=([e,t,n],r)=>t<r(e,n)+tt,nt=6,Z=e=>e[5]===`tunnel`||e[5]===`cold`,rt=6;function it(e,t,n){let{eye:r,fog:i}=q(e),a=ae.light,o=a.dark+(1-a.dark)*t,s=ie.dark,c=1-(1-s.eyes)*n,l=o*(1-(1-s.air)*n);return{ambient:a.ambient*l,lambert:a.lambert*l,mist:{strength:0},dyed:a.dyed,eye:{...r,power:Math.max(a.eye,r.power-E.eye.power+a.eye)*o*c},fog:{...i,bank:a.bank}}}var Q=new WeakSet;function $(e){let t=e.asset===`building.bunker`&&e.clip===`closed`?[[...re.shelter,`shelter`]]:w(e.asset,e.clip,e.clipTime,e.variant);if(!t.length)return[];let n=T(e.asset),r=n.pivot===`span`&&e.clip===null&&e.length!==null,i=n.size[0],a=r?Math.max(1,Math.round(e.length/i)):1,o=(e.length??i)/a;if(Y.position.set(e.at.x,e.at.y,e.at.z),Y.rotation.set(-(e.tilt??0),e.facing,e.roll??0,`YXZ`),Y.scale.set(r||e.length===null?e.scale:e.length/i,e.scale,e.scale),!r)return A(Y,t);let s=[];for(let e=0;e<a;e++)for(let[n,r,c,l,u]of t)s.push(u?[(e-(a-1)/2+n/i)*o,r,c,l,u]:[(e-(a-1)/2+n/i)*o,r,c,l]);return A(Y,s)}function at(e=e=>st.has(e)){let t=new Map;return n=>n.flatMap(n=>{if(!e(n.asset))return[];let r=n.asset===`vehicle.helicopter`||n.asset===`keeper.terminal`||n.asset===`keeper.beside`||n.asset===`station.security`&&n.clip===`unpowered`,i=[n.asset,n.clip,n.variant,n.at.x,n.at.y,n.at.z,n.facing,n.scale,n.length,r?n.clipTime:0,n.tilt,n.roll].join(`|`),a=t.get(n.key);if(a?.state===i)return a.points;let o=$(n);return t.set(n.key,{state:i,points:o}),o})}function ot(e){return e.flatMap(e=>e.asset===`station.security`&&e.clip===`unpowered`?$(e).filter(e=>e[5]===`torch`).map(([t,n,r])=>({x:t,y:n,z:r,phase:e.at.x*ee.phasePerMetre})):[])}var st=new Set(`opening.shutters,building.strongpoint,building.bunker,vehicle.helicopter,relay.box,station.ammo,station.security,gate.containment,keeper.terminal,keeper.beside,keeper.lamp,keeper.along,keeper.shaft,keeper.door,keeper.hall,keeper.bay,keeper.rack,keeper.bench,keeper.own.hall,keeper.own.piece,keeper.own.thing,keeper.behind,keeper.happens,keeper.rails,keeper.handcar,keeper.dinner,keeper.chest,keeper.way.bay,keeper.way.mouth,keeper.way.door,keeper.way.sign,prop.unasked`.split(`,`));function ct(e,t,n){let r=e.onBeforeCompile,i=e.customProgramCacheKey();e.customProgramCacheKey=()=>`${i}|night:${t.lit?`lit`:`basic`}:${t.wet>0}:${t.reflect>0}:${t.added}:${t.snap}`,e.fog=!1,e.onBeforeCompile=(i,a)=>{r.call(e,i,a),Object.assign(i.uniforms,n,{lookWet:{value:t.wet},lookReflect:{value:t.reflect}}),i.defines={...i.defines,...t.lit?{LOOK_LIT:1}:{},...t.wet>0?{LOOK_WET:1}:{},...t.added?{LOOK_ADDED:1}:{},...t.snap?{LOOK_SNAP:1}:{}},i.vertexShader=`uniform vec2 viewport;
varying vec3 lookView;
${i.vertexShader.replace(`#include <fog_vertex>`,`${lt}
#include <fog_vertex>`)}`;let o=`${ut}
${i.fragmentShader.replace(`#include <opaque_fragment>`,en)}`;t.lit&&(o=o.replace(`#include <aomap_fragment>`,`#include <aomap_fragment>
${dt}`)),i.fragmentShader=o},e.needsUpdate=!0}var lt=`
  lookView = mvPosition.xyz;
  #ifdef LOOK_SNAP
  if (gl_Position.w > ${G(W.snap.beyondMetres)}) {
    vec2 lookGrid = viewport * ${G(W.snap.perPixel/2)};
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * lookGrid + .5) / lookGrid * gl_Position.w;
  }
  #endif`,ut=`
${D}
uniform float lookWet, lookReflect;
uniform sampler2D lookPatina;
varying vec3 lookView;
vec3 lookGlow = vec3(0.);
vec3 lookWorldAt() { return cameraPosition + (vec4(lookView, 0.) * viewMatrix).xyz; }`,dt=`{
  vec3 lookWorld = lookWorldAt();
  vec3 lookN = normalize((vec4(normal, 0.) * viewMatrix).xyz);
  vec3 lookRay = lookWorld - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 lookAxis = abs(lookN);
  vec2 lookFace = lookAxis.y > .7 ? lookWorld.xz : vec2(lookAxis.x > lookAxis.z ? lookWorld.z : lookWorld.x, -lookWorld.y);
  float lookDirt = texture2D(lookPatina, lookFace / ${G(W.wear.every)}).r;
  vec3 lookBase = sRGBTransferOETF(vec4(clamp(diffuseColor.rgb, 0., 1.), 1.)).rgb;
  // R102: outside, the park keeps its own ink under a lamp, soured green, the roof red brought down to rust.
  if (!dp.interior) lookBase = mix(vec3(luma(lookBase)), lookBase, ${G(W.sour.keep)}) * ${K(W.sour.cast)};
  lookBase *= ${G(W.wear.base)} + ${G(W.wear.dirt)} * lookDirt;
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
}`,en=`{
  vec3 lookRay = lookWorldAt() - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 c = sRGBTransferOETF(vec4(max(outgoingLight, 0.), 1.)).rgb;
  vec3 inked = mix(copy(luma(c)), signal * c.r, smoothstep(${G(W.redShare[0])}, ${G(W.redShare[1])}, (c.r - max(c.g, c.b)) / max(c.r, 1e-4)));
  #ifdef LOOK_LIT
    if (!dp.interior) inked = c;
  #endif
  float fog = fogAmount(lookDistance);
  vec2 spot = (gl_FragCoord.xy - .5 * viewport) / viewport.y;
  inked = (inked * (1. - fog) + lookGlow) * vignette(spot);
  #ifndef LOOK_ADDED
    float lookVeil = fog * smoothstep(dp.fog.near + ${G(W.veilFrom)} * (dp.fog.far - dp.fog.near), dp.fog.far, lookDistance);
    inked += (dp.fog.colour + air(lookEye, time)) * lookVeil;
  #endif
  gl_FragColor = vec4(screen(inked), diffuseColor.a);
}`,tn=`{
  vec3 lookC = sRGBTransferOETF(vec4(clamp(gl_FragColor.rgb, 0., 1.), 1.)).rgb;
  float lookV = dot(lookC, ${K(W.luma)});
  vec3 lookPaper = ${K(W.paper[0])} * lookV + ${K(W.paper[1])} * lookV * lookV;
  lookC = mix(lookPaper, ${K(W.signal)} * lookC.r, smoothstep(${G(W.redShare[0])}, ${G(W.redShare[1])}, (lookC.r - max(lookC.g, lookC.b)) / max(lookC.r, 1e-4)));
  float lookZ = 1. / gl_FragCoord.w;
  gl_FragColor.rgb = lookC * (1. - fogAmount(lookZ));
}`;function nn(e){let t={fog:e.fog,background:e.background,environment:e.environment};e.fog=null,e.background=new _(0),e.environment=null;let n=k(`breach`).atmosphere(),r=oe(W.rain.strength,W.rain.grey);return e.add(n,r),{rain:r,update(e){r.material.uniforms.seconds.value=e},dispose(){n.removeFromParent(),r.removeFromParent(),r.geometry.dispose(),r.material.dispose(),e.fog=t.fog,e.background=t.background,e.environment=t.environment}}}export{ot as a,V as c,$ as i,nn as n,se as o,et as r,B as s,at as t};