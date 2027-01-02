import{B as e,C as t,D as n,H as r,I as i,L as a,M as o,N as s,R as c,U as l,W as u,a as d,b as f,c as p,d as m,j as h,m as g,o as _,w as v,x as y,z as b}from"./coats-BMABoLNG.js";import{C as x,F as S,H as ee,I as te,J as C,K as ne,On as re,Rt as w,Vn as ie,ar as T,at as E,bt as ae,c as oe,d as se,dt as D,h as O,ir as ce,nt as le,rr as ue,rt as de,ut as et,xn as tt}from"./three.core-DOPEutGZ.js";import{$ as k,C as A,S as j,T as nt,Tt as rt,_t as M,bt as N,lt as P}from"./look-FinBYNbM.js";import{r as it}from"./bySize-CIHkHw02.js";function F(e,t){return t?{...e,lights:t,make(n=0,r,i){let a=e.make(n,r,i);if(r!==`breach`)return a;let{root:o,setPose:s}=a;return o.userData.lights=t(null,0,n),a.setPose=(e,r)=>{s(e,r),o.userData.lights=t(e,r,n)},a}}:e}function at(e,t=e.userData.lights??[]){if(!t.length)return[];e.updateWorldMatrix(!0,!1);let n=new ce;return t.map(([t,r,i,a,o,s])=>(n.set(t,r,i).applyMatrix4(e.matrixWorld),s?[n.x,n.y,n.z,a,o,s]:o?[n.x,n.y,n.z,a,o]:[n.x,n.y,n.z,a]))}function ot([,e,,t,n,r]){let i=Math.abs(t);return i?r===`runway`?[5.4,.98,.086,1.15]:r===`flare`?[7.1,2.12,.048,.18]:r===`sodium`||r===`tunnel`||r===`cold`?[6.6,1.29,.076,1.65]:r===`hall`?[11,1.75,.026,.8]:r===`exit`?[9.2,1.95,.03,1.2]:r===`door`?[5.6,.92,.065,.8]:r===`ember`?[5,.8,.1,.8]:r===`brood`?[5.4,1.75,.085,.7]:r===`sky`?[9,1.5,.034,1.5]:r===`glass`?[4.2,1.05,.16,.55]:r===`spit`?[7.5,2,.06,.5]:r===`tube`?[10,1.6,.03,.7]:r===`beam`?[15,2.1,.012,.9]:r===`street`?[11.5,1.9,.016,1.9]:r===`torch`?[Math.hypot(e,6.5),1.1,.05,.66]:r===`arc`?[3.6,.69,.12,.61]:n===`walk`||e===6.07&&t>0?[10.4,1.86*i/11,.014,2.35]:n===`live`||n===`fault`||t===-7&&e>=9?[13.5,1.58,.006,2.5]:n===`shelter`?[4.5,.77,.12,.96]:n===`staffed`?[5.4,.86,.08,1.31]:n===`command`?[7,.96,.06,2.3]:n===`fence`?i<1?[4.8,.73,.09,1.19]:[7.7,1.12,.038,1.65]:i<1?[3.5,i,.17,.7]:[Math.min(9,4+.6*i),Math.min(1.72,.52+.14*i),.048,1.57]:[1,0,0,1]}function st(e){let t=new ee,n=new Map,r=new Map;for(let[t,{key:i,asset:a}]of e.entries()){let e=0;a.root.traverseVisible(a=>{if(!(a instanceof D))return;let o=i===`person.guest`?a.name:i+`#`+e++,s=n.get(o)??[];s.push(a),n.set(o,s),r.set(o,[...r.get(o)??[],t])})}let i=new et,a=new O(0,0,0),o=new O(1,0,0),s=Array.from(n,([e,n])=>{let{geometry:i,material:a}=n[0],o=n.reduce((e,t)=>e+(t instanceof C?t.count:1),0),s=new C(i,a,o),c=Int32Array.from({length:o},(e,t)=>t),l=Int32Array.from(c);return s.name=n[0].name,n.forEach((e,t)=>{e.userData.skin&&s.setColorAt(t,new O().setHex(e.userData.skin,E))}),t.add(s),{mesh:s,sources:n,of:r.get(e),slot:c,who:l,tones:s.instanceColor?.array.slice()??null}}),c=({mesh:e,slot:t,who:n,tones:r},i)=>{let a=e.count++;return t[i]=a,n[a]=i,r&&(e.instanceColor.array.set(r.subarray(i*3,i*3+3),a*3),e.instanceColor.needsUpdate=!0),a},l=({mesh:e,slot:t,who:n},r)=>{let i=t[r],a=--e.count,o=n[a];t[r]=-1,i!==a&&(t[o]=i,n[i]=o,e.instanceMatrix.array.copyWithin(i*16,a*16,a*16+16),e.instanceColor&&(e.instanceColor.array.copyWithin(i*3,a*3,a*3+3),e.instanceColor.needsUpdate=!0))},u=new Uint8Array(e.length),d=!1;function f(t,n){for(let r=0;r<e.length;r++)t?.(r)?u[r]=u[r]===0||u[r]===3?1:2:(u[r]===0||u[r]===3)&&d&&n?.(r)?u[r]=3:(u[r]=0,e[r].asset.root.updateMatrixWorld(!0));d=!0;let r=t!==void 0&&u.every(e=>e===1||e===2);for(let e of s){let{mesh:n,sources:s,of:d,slot:f}=e,p=0,m=!1;for(let t=0;t<s.length;t++){let r=s[t],h=u[d[t]],g=r instanceof C?r.count:1;if(h===2||h===3)p+=g;else if(m=!0,h===1)for(let t=0;t<g;t++,p++)f[p]>=0&&l(e,p);else if(r instanceof C)for(let t=0;t<r.count;t++)r.getMatrixAt(t,i),n.setMatrixAt(f[p]<0?c(e,p):f[p],i.premultiply(r.matrixWorld)),p++;else{let t=f[p]<0?c(e,p):f[p];r.userData.flushed!==void 0&&(n.setColorAt(t,r.userData.flushed?o:a),n.instanceColor.needsUpdate=!0),n.setMatrixAt(t,r.matrixWorld),p++}}n.frustumCulled=t===void 0,n.layers.mask=+!r,t===void 0?lt(n):m&&(n.instanceMatrix.needsUpdate=!0)}}return f(),{root:t,update:f,dispose(){for(let{mesh:e}of s)e.dispose()}}}function ct(e){return st(e.map(e=>({key:`pack`,asset:e})))}function lt(e){e.instanceMatrix.needsUpdate=!0,e.boundingBox=null,e.computeBoundingSphere()}var ut=[-1,1],dt=e=>Math.min(1,Math.max(0,e));function I(e){let t=dt(e);return t*t*(3-2*t)}function en(e,t,n,r,i,a,o,s,c=0,l=0){t.position.set(0,-r,c),n.position.set(0,-i,l);let u=Math.atan2(c,r),d=Math.atan2(l,i);r=Math.hypot(r,c),i=Math.hypot(i,l);let f=Math.min(r+i,Math.max(Math.abs(r-i)+1e-4,Math.hypot(a,o))),p=Math.atan2(a,o),m=(e,t)=>Math.acos(Math.min(1,(e*e+f*f-t*t)/(2*e*f)));e.rotation.x=u-p-m(r,i),t.rotation.x=d-p+m(i,r)-e.rotation.x,n.rotation.x=s-e.rotation.x-t.rotation.x}var tn=e=>{let t=Math.sin(e*12.9898+4.1414)*43758.5453;return t-Math.floor(t)};function nn(e,t=1){let n=e/t,r=Math.floor(n/P.lookSeconds),i=n-r*P.lookSeconds,a=e=>tn(e)<.33?0:2*tn(e+.5)-1,o=a(r-1)+(a(r)-a(r-1))*I(i/P.snapSeconds),s=.65*Math.sin(l*n/P.shiftSeconds)+.35*Math.sin(l*n/(P.shiftSeconds*1.73)),c=n/P.flickSeconds%1,u=c<.28?Math.sin(l*c/.28)*Math.sin(y*c/.28):0,d=n/P.feintSeconds%1;return{look:o,shift:s,flick:u,feint:d<.08?I(d/.08):d<.3?1-I((d-.08)/.22):0}}function rn(e,t){let n=e-Math.floor(e),r=dt((n-t)/(1-t)),i=Math.sin(y*r)**2;return{forward:n<t?1-2*n/t:-Math.cos(y*r),lift:i,swing:r}}var an=new WeakMap;function on(e,t,n){let r=o(e,t,n);return an.set(r,n),r}function sn(e,t,n,r=1){let i=an.get(e);i?i(`warn`,t,{metres:n,lift:dt(r)}):e.setPose(`warn`,t)}function cn(e,t,n,r=.6){let i=rn(e.metres/t+n,r);return{reach:t*r*.5*i.forward,lift:i.lift*e.lift}}function ln(e,t,n){let r=n.map(n=>{let r=new C(n.finish().geometry,e.stock,2);return t.add(r),r}),i=ut.map(()=>{let e=n.map(()=>new ee);for(let t=1;t<e.length;t++)e[t-1].add(e[t]);return e});return e=>{i.forEach((t,n)=>{e(ut[n],t),t[0].updateMatrixWorld(!0),r.forEach((e,r)=>e.setMatrixAt(n,t[r].matrixWorld))}),r.forEach(lt)}}function un(e,t){let n=new et,r=1/0;function i(e,a){if(e===t)return;e.updateMatrix();let o=a.clone().multiply(e.matrix);if(e instanceof D){let t=e.geometry.getAttribute(`position`),i=e instanceof C?e.count:1;for(let a=0;a<i;a++){e instanceof C?(e.getMatrixAt(a,n),n.premultiply(o)):n.copy(o);let i=n.elements;for(let e=0;e<t.count;e++)r=Math.min(r,i[1]*t.getX(e)+i[5]*t.getY(e)+i[9]*t.getZ(e)+i[13])}}for(let t of e.children)i(t,o)}i(e,new et),e.position.y-=r}function dn(e,t,n,r,i,a,o,s=1/0){let c=Math.max(1e-8,t.distanceTo(n)),l=Math.min(s,(r*r-i*i+c*c)/(2*c)),u=Math.sqrt(Math.max(0,r*r-l*l));o.subVectors(n,t).normalize(),a.addScaledVector(o,-a.dot(o)).normalize(),e.copy(t).addScaledVector(o,l).addScaledVector(a,u)}function er(e,t,n){function r(e,t){let{geometry:n}=e,r=n.getAttribute(`paint`),i=n.getAttribute(`position`),a=[],o=[];for(let e=0;e<r.count;e++)if(r.getW(e)===u.display&&(a.push(e),t)){let n=[i.getX(e),i.getY(e),i.getZ(e)];o.push({i:e,raised:n,down:t(...n)})}if(a.length)return e.userData.flushed=!1,s=>{if(e.userData.flushed!==s>0){e.userData.flushed=s>0;for(let e of a)r.setW(e,s?u.flushed:u.display);r.needsUpdate=!0}if(t){for(let{i:e,raised:t,down:n}of o)i.setXYZ(e,n[0]+s*(t[0]-n[0]),n[1]+s*(t[1]-n[1]),n[2]+s*(t[2]-n[2]));i.needsUpdate=!0,n.computeVertexNormals(),n.boundingBox=n.boundingSphere=null}}}let i=e.map(e=>r(e));t&&i.push(r(t,n));let a=-1;return(e,t=1)=>{let n=e?t:0;if(n!==a){a=n;for(let e of i)e?.(n)}}}function tr(e){e.surface=u.lens,e.at([0,1.7,.505],-Math.PI/2,()=>{e.panel(`#ffcc72`,0,0,-.7,2.55,1.95),e.quad(`#ffdf90`,[-1.2,.57,-.72],[1.2,.57,-.72],[1.2,.57,1.21],[-1.2,.57,1.21]),e.panel(`#a86a30`,0,.695,1.21,2.41,.26),e.panel(`#fff5bd`,0,.66,1.22,1.85,.115),e.quad(`#ad6838`,[-1.2,-.85,1],[1.2,-.85,1],[1.2,-.85,-.72],[-1.2,-.85,-.72]);for(let t of[-1,1]){let n=t*1.19;e.quad(`#d78434`,[n,-.85,-.72],[n,-.85,1],[n,.85,1],[n,.85,-.72]),e.panel(`#62371f`,t*.58,.29,-.64,.93,.45),e.panel(`#475e63`,t*.58,.29,-.62,.76,.33),e.box(`#493436`,t*.58,-.22,-.41,.82,.72,.14);for(let n of[-1,1])e.panel(`#ce7a2a`,t*.58+.21*n,-.22,-.33,.083,.72);e.panel(`#ffe38d`,t*.58,-.41,-.32,.47,.1),e.box(`#522f20`,n,-.02,1.14,.09,1.74,.092),e.panel(`#ffcf6c`,n,0,1.2,.054,1.43)}e.box(`#633a22`,0,-.8,-.18,2.25,.39,.62),e.box(`#ffcb57`,0,-.86,1,2.47,.078,.44),e.box(`#fffcde`,0,.84,1,2.46,.096,.17),e.box(`#183e4a`,0,-1.14,1.32,1.84,.13,.42),e.panel(`#fff395`,0,-1.12,1.54,1.82,.086);for(let t of[-1,1])e.box(`#ffce61`,t*.79,-1,1.34,.096,.28,.11)}),e.surface=u.aircraft,e.box(`#163345`,-1.04,1.71,-1.35,.095,1.81,1.24),e.surface=u.lens,e.at([-1.1,1.71,-1.35],-Math.PI/2,()=>{e.panel(`#50777c`,0,.31,0,.92,.67),e.panel(`#ffbe3b`,0,-.36,0,1.23,.18)})}function nr(e){let t=e.vertexCount;e.surface=u.navigation;for(let[t,n,r,i]of[[1.34,2.15,1.88,`#ff2006`],[-1.34,2.15,1.88,`#20ff76`],[0,3.78,-6.18,`#ffffff`]])e.quad(i,[t-.1,n-.1,r],[t+.1,n-.1,r],[t+.1,n+.1,r],[t-.1,n+.1,r],[0,0,1024,1024]);let n=e.vertexCount;e.surface=u.cone;let r=(e,t)=>{let n=e*l/12,r=.12+.8*t;return[Math.cos(n)*r,.94-.86*t,3.12+Math.sin(n)*r]};for(let t=0;t<12;t++)e.quad(`#ffffff`,r(t,1),r(t+1,1),r(t+1,0),r(t,0),[0,0,1024,1024]);return r=>{r.frustumCulled=!1;let i=r.geometry,a=i.getAttribute(`paint`),o=e.press.stock,{blending:s,blendSrc:c,blendDst:u}=o;return r.onBeforeRender=()=>{i.drawRange.count===1/0&&(o.blending=5,o.blendSrc=204,o.blendDst=205)},r.onAfterRender=()=>{o.blending=s,o.blendSrc=c,o.blendDst=u},(e,o)=>{let s=e===`heliFar`,c=e===`heliNear`,u=e===`heliWait`;r.renderOrder=c?11:0,i.setDrawRange(s?t:0,s?n-t:c?1/0:u?n:t);let d=o%1<.126||o%1>.24&&o%1<.32;for(let e=t+12;e<n;e++)a.setX(e,+!!d);let f=.5+.5*Math.sin(l*o/4);for(let e=n;e<a.count;e++)a.setX(e,f);a.needsUpdate=!0}}}var rr=`
  if(paint.w==${u.navigation}.) {
    vec3 anchor=position-vec3((uv-.5)*.2,0.);
    vec4 centre=viewMatrix*transform*vec4(anchor,1.);
    float far=smoothstep(18.,75.,-centre.z);
    bool tail=paint.b>.95;
    float size=tail?mix(1.,6.,paint.r):3.+far;
    gl_Position=projectionMatrix*centre;
    vec2 spread=tail?vec2(0.,6.):vec2(4.5*sign(anchor.x),0.);
    gl_Position.xy+=2.*((uv-.5)*size+spread*far)*gl_Position.w/viewport;
  }
  if(paint.w==${u.cone}.) {
    float f=1.-uv.y;
    vec3 shaft=vec3(position.x,0.,position.z-3.12);
    vec3 point=vec3(0.,.94,3.12)+shaft*(.12+3.85*f)/(.12+.8*f);
    point+=vec3(mix(-6.,6.,paint.x),-17.,2.)*f;
    world=(transform*vec4(point,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    norm=mat3(transform)*normalize(shaft);
  }
  if(paint.w>=${u.aircraft}. && paint.w<=${u.cone}.)
    gl_Position.z=min(gl_Position.z,gl_Position.w-.0078);
`,ir=`
  if(kind==${u.aircraft}) {
    float diffuse=.73+.28*dot(n,normalize(vec3(.3,1.,.6)));
    float air=.32*fog+.68*smoothstep(34.,100.,distanceToEye);
    // In the one night's rain its paint shines of itself no more than anything's: what stands wrecked before you is lit by what falls on it.
    if(dp.rain.film>0.) {
      float light; vec3 bounce, shine, glow; vec2 spot;
      illuminate(world,n,eye,distanceToEye,.5,kind,.16,light,bounce,shine,glow,spot);
      vec3 wreck=base*(light+bounce+.06+.13*max(0.,n.y))+shine+glow+vec3(.05,.08,.1)*pow(1.-max(0.,dot(-eye,n)),3.);
      outputInk(mix(wreck,haze,air),1.,air);
      return;
    }
    outputInk(mix(base*diffuse,haze,air),1.,air);
    return;
  }
  if(kind==${u.navigation}) {
    if(base.b>.95 && base.r<.5) discard;
    float r=length(printUV-.5);
    if(r>.54) discard;
    outputInk(base*(1.5-r),1.,0.);
    return;
  }
  if(kind==${u.cone}) {
    if(!gl_FrontFacing) discard;
    float path=printUV.y;
    float strength=smoothstep(0.,.64,path)*(.13+.64*path*path);
    float centre=pow(abs(dot(normalize(n),eye)),.7);
    outputInk(vec3(.8,.96,1.),1.,0.);
    gl_FragColor.a=strength*centre;
    return;
  }
`,L=`#081d25`,ar=`#b8fff2`,or=`#ffe496`,sr=`M5 1H23V3H5Z M13 3H15V5H13Z M1 4H3L5 8H9L11 5H18L23 10V12L20 14H10L8 11L1 9Z M15 7V11H21L17 7Z M11 14H13V16H11Z M17 14H19V16H17Z M8 16H22V18H8Z`,cr=`M3 0H13L16 3V13L13 16H3L0 13V3Z`,lr=`M4 1.6H12L14.4 4V12L12 14.4H4L1.6 12V4Z`,ur=`M9 3L3 9H7L5 14L13 6H9L11 3Z`,dr={todo:{bezel:`#2ec4c7`,recess:`#0a2d33`,bolt:`#94ebe3`},done:{bezel:or,bolt:L}};function ei(e,t){R(e,t)}function R(e,t){let n=dr;e(cr,t?n.done.bezel:n.todo.bezel),t||e(lr,n.todo.recess),e(ur,t?n.done.bolt:n.todo.bolt)}function z(e){return(t,n)=>{e.fillStyle=n,e.fill(new Path2D(t),`evenodd`)}}var ti=e=>28+14*e;function ni(e,t,n=null,r=sr){if(!Number.isInteger(e)||e<1||e>6)throw RangeError(`Expected 1–6 sockets`);let i=ti(e),a=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${i} 22" shape-rendering="crispEdges">`;a+=`<rect width="${i}" height="22" fill="${L}" stroke="${t>=e?or:`#538587`}" stroke-width="2"/>`;let o=(e,t)=>{a+=`<path d="${e}" fill="${t}" fill-rule="evenodd"/>`};a+=`<g transform="translate(2 2)">`,o(r,ar);for(let r=0;r<e;r++)a+=`</g><g transform="translate(${28+r*14} 5) scale(.75)">`,r===n&&r<t&&o(`M-2 -2H18V18H-2Z`,`#ffffff`),R(o,r<t);return{svg:a+`</g></svg>`,width:i,height:22}}function ri(e,t,n,r=24,i=sr){e.save(),e.translate(t,n),e.scale(r/24,r/24),e.translate(-12,-9),e.fillStyle=`#fff5d5`,e.fillRect(-3,-3,30,24),e.fillStyle=L,e.fillRect(-1,-1,26,20),z(e)(i,ar),e.restore()}function ii(e,t,n,r=16,i=!1){e.save(),e.translate(t,n),e.scale(r/16,r/16),e.translate(-8,-8),e.lineWidth=4,e.strokeStyle=`#fff5d5`,e.stroke(new Path2D(cr)),e.lineWidth=1.9,e.strokeStyle=L,e.stroke(new Path2D(cr)),R(z(e),i),e.restore()}var ai=[209,337,504];function oi(e){for(let[t,n]of ai.entries())e.save(),e.scale(2,2),e.translate(0,n),e.beginPath(),e.rect(0,0,56,6),e.clip(),e.translate(0,-6*t),e.fillStyle=L,e.fillRect(0,0,56,18),z(e)(sr,ar),e.translate(24,0),R(z(e),!1),e.translate(16,0),R(z(e),!0),e.restore()}function si(e,t,n,r,i,a=!1){let o=t.length,s=i*(o?22/ti(o):.8);e.surface=a?u.frontage:u.wayOut;let c=`#`+(o*65536+t.filter(Boolean).length*256).toString(16).padStart(6,`0`);e.quad(c,[-i/2,n-s/2,r],[i/2,n-s/2,r],[i/2,n+s/2,r],[-i/2,n+s/2,r],[a?-3072:0,0,1024,1024]),e.surface=u.enamel}function ci(e,t,n){e.surface=u.wayOut,e.quad(t?`#0001ff`:`#0000ff`,[-1.19,n-1.19,0],[1.19,n-1.19,0],[1.19,n+1.19,0],[-1.19,n+1.19,0],[0,0,1024,1024])}var li=`
  if(paint.w==${u.wayOut}. && paint.b>.5) {
    vec4 pivot=viewMatrix*transform*vec4(0.,position.y-(uv.y-.5)*2.38,0.,1.);
    pivot.z+=.22;
    float span=max(2.38*projectionMatrix[1][1]*viewport.y*.5, -pivot.z*16.);
    gl_Position=projectionMatrix*pivot;
    gl_Position.xy+=(uv-.5)*2.*span/viewport;
  }
  if(paint.w==${u.frontage}. && uv.x < -1.) {
    // Minimum angular size in the 180-row print. Pin the bottom to the
    // vault, retaining the depth of its nearest wall.
    vec4 pivot=viewMatrix*transform*vec4(0.,4.45,0.,1.);
    pivot.xyz*=1.-10.6/max(length(pivot.xyz),11.);
    gl_Position=projectionMatrix*pivot;
    float columns=28.+14.*floor(paint.r*255.+.5);
    float scale=max(-pivot.z,abs(position.x)*projectionMatrix[1][1]*viewport.y/columns);
    vec2 grid=viewport*.5;
    gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)*gl_Position.w/grid;
    gl_Position.xy+=vec2((uv.x+2.5)*columns,uv.y*22.)*2.*scale/viewport;
    gl_Position.z=min(gl_Position.z,gl_Position.w-.008);
    printUV.x+=3.;
    ink.w=${u.wayOut}.;
    // Look round twenty-seven: only from before the front; from behind or
    // the side a far board stood on a wall with no door.
    if(dot(cameraPosition-transform[3].xyz,(transform*vec4(0.,0.,1.,0.)).xyz)<0.) gl_Position=vec4(0.,0.,2.,1.);
  }
`,ui=`
  vec3 cutInk(vec2 p) {
    float row=floor(clamp(p.y,0.,17.99))+.5;
    float strip=row<6.?${ai[0]}.:row<12.?${ai[1]}.:${ai[2]}.;
    return texture2D(sheet,vec2(floor(p.x)+.5,512.-strip-mod(row,6.))/512.).rgb;
  }
  vec3 signInk(vec2 uv, vec3 code) {
    vec2 q=vec2(uv.x,1.-uv.y);
    float count=floor(code.r*255.+.5), done=floor(code.g*255.+.5);
    if(code.b>.5) return cutInk(q*16.+vec2(24.+16.*done,0.));
    vec2 p=q*vec2(28.+14.*count,22.);
    vec3 back=vec3(.031,.114,.145);
    if(count>0.) {
      if(min(min(p.y,22.-p.y),min(p.x,28.+14.*count-p.x))<1.)
        return count==done?vec3(1.,.89,.59):vec3(.325,.52,.53);
      if(p.x>=28.) {
        float slot=floor((p.x-28.)/14.);
        vec2 bulb=vec2(mod(p.x-28.,14.),p.y-5.);
        if(bulb.x>=12. || bulb.y<0. || bulb.y>=12.) return back;
        return cutInk(bulb*4./3.+vec2(slot<done?40.:24.,0.));
      }
    }
    p-=2.;
    if(p.x<0. || p.x>=24. || p.y<0. || p.y>=18.) return back;
    return cutInk(p);
  }
`,di=.38;function ea(e,t){let n=I(t/.075)-I((t-.075)/.17),r=I((t-.13)/.1)-I((t-.23)/.15);e.position.set(-.048*n+.014*r,.042*n-.009*r,.019*n),e.rotation.set(.032*n,.026*n,-.127*n+.022*r)}function ta(e,t,n=1){let r=e.geometry.getAttribute(`position`),i=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++){let a=r.getX(e),o=r.getY(e),s=r.getZ(e),c,l;t===`rifle`?(c=(s+.05)/.114,l=(o-.073+.49*a)/.054):t===`hand`?(c=(n*a+.012-.36*o)/.05,l=(o-(n<0?.03:.004)-.18*s)/.056):(c=(n*a+.014)/.063,l=(o-.251+.47*n*a)/.044),i.setXY(e,c,l-16)}}var na=`
  if(kind==15 && printUV.y < -8.) {
    vec2 p=printUV+vec2(0.,16.);
    float u=p.x+.31*p.y;
    float v=p.y-.18*p.x;
    float pool=abs(u+.08)*.84+abs(v-.12)*1.4;
    float streak=max(abs(u+.29)*6.5,abs(v+.36)*1.24);
    float swipe=max(abs(v+.12)*8.,abs(u-.28)*1.25);
    float drops=min(length(p-vec2(.68,.54))*6.,length(p-vec2(-.83,-.4))*8.);
    drops=min(drops,length(p-vec2(.3,-.58))*6.6);
    float bead=length(p-vec2(-.95,.54))*7.;
    float thin=max(abs(u-.14)*11.,abs(v+.42)*1.5);
    float stain=min(min(pool,streak),min(swipe,min(drops,min(bead,thin))));
    if(stain<1.) {
      float wet=stain<.74 ? (.69+.31*step(.25,abs(v+.13))) : .46;
      surface=vec3(.78,.042,.03)*wet*(.62+.35*min(1.4,light))+.17*shine;
    }
  }
`,ra=[209,337,504],ia=224,B=34,V={rounds:[4,15],aid:[19,30],rows:[0,7]},aa={rounds:`#ffb13d`,aid:`#d9fff0`},oa=7,sa=`#0b7038`,ca=e=>`vec3(${[1,3,5].map(t=>(parseInt(e.slice(t,t+2),16)/255).toFixed(3)).join(`,`)})`;function la(e){let t=(t,n,r,i,a)=>{e.fillStyle=t,e.fillRect(n,r,i,a)},n=`#0b171e`,r=`#fff2af`;for(let[i,a]of ra.entries())for(let o=0;o<5;o++){if(e.save(),e.scale(2,2),e.translate(ia+B*o,a),e.beginPath(),e.rect(0,0,B,6),e.clip(),e.translate(0,-6*i),o<4){let e=o>=2;if(t(n,0,e?3:4,34,15),t(`#ffa225`,0,e?3.5:4.5,34,e?3.5:1),!e){for(let e=5.5;e<29;e+=3)t(`#e9ddb8`,e,6.5,2,1.5);t(`#1b3034`,1,14,32,3),t(`#532e1b`,1,17,32,1)}if(o%2==0)e?(t(`#efa044`,2,10,8,8),t(r,2,10,8,2),t(`#ffcf72`,15,10,17,6)):(t(`#a86d34`,2.5,8.5,7.5,8.5),t(r,3,8,7,.5),t(`#855237`,3,10,2,7),t(`#4e3027`,5,11,4,6),t(`#b77535`,11,8.5,1,8.5),t(`#ffcf72`,14,8.5,17.5,5),t(n,22,8.5,1.5,5),t(`#cdbf97`,13.5,13.5,18.5,.5));else for(let n of[2,e?21:19])t(`#ffbf5a`,n,e?10:8.5,e?11:13,e?6:4.5),e||t(r,n,8.5,13,.5)}else{t(n,0,0,34,18),t(`#4eaaaa`,0,0,34,1),t(`#234145`,1,16,32,2),t(`#396061`,14,14,6,4);for(let e of[1,27])t(`#2d585b`,e,2,6,16),t(`#c1fff5`,e,7,6,3),t(`#598a82`,e,10,6,2)}e.restore()}}var ua=`
  float hut=mod(floor((uv.x*512.-${ia}.)/${B}.),10.);
  if(paint.w==${u.frontage}. && uv.x>0. && (hut<2. || (hut>=5. && hut<7.)) && gl_Position.w>110.) {
    vec4 pivot=projectionMatrix*viewMatrix*transform[3];
    vec2 centre=pivot.xy/pivot.w*viewport*.5;
    vec2 pixel=gl_Position.xy/gl_Position.w*viewport*.5;
    float side=sign(pixel.x-centre.x);
    vec2 fit=vec2(side*ceil(side*pixel.x+.35),
                  floor(centre.y+.5)+ceil(max(0.,pixel.y-centre.y)+.9*uv.y));
    if(uv.y==0.) fit.y=floor(centre.y+.5);
    gl_Position.xy=mix(pixel,fit,smoothstep(110.,210.,gl_Position.w))*2./viewport*gl_Position.w;
  }
`,da=`
  vec4 frontage(vec2 uv, float metres, float facing) {
    float row=clamp((1.-uv.y)*18.,0.,17.99);
    float x=uv.x*512.;
    bool aid=x>=564.;
    if(aid) x-=340.;
    if(x>=462.) {
      float c=x-462.;
      if(row<1.) return vec4(.306,.667,.667,1.);
      if(row>=16.) return vec4(.137,.255,.27,1.);
      return c<2. || c>=32. ? vec4(.106,.21,.22,1.) : vec4(.043,.09,.118,1.);
    }
    float y=row<6.?${ra[0]}.:row<12.?${ra[1]}.:${ra[2]}.;
    bool shut=x>=394. && x<462.;
    if(shut) x-=170.;
    // The two signs. Nearly edge-on they are left out: a plate there can resolve as a detached pin light.
    if(x<292. && row<${V.rows[1]}. && facing>=.48) {
      float c=mod(x-${ia}.,${B}.);
      bool mark=metres<65.;
      if(!shut && c>=${V.rounds[0]}. && c<${V.rounds[1]}.) {
        float u=c-${V.rounds[0]}.;
        // 578, 612 (two players of three upright ones: "flames"; "not known till I had been there"): one large cartridge on its side, its rim, its case and its ball, with light between them.
        float h=abs(row-3.5),b=(u-7.)/3.3;
        bool brass=mark && ((u>=.8 && u<1.7 && h<2.2) || (u>=2.1 && u<6.6 && h<1.85) || (b>=0. && b<1. && h<1.65*sqrt(1.-b*b)));
        return vec4(brass?vec3(.043,.09,.118):${ca(aa.rounds)},1.);
      }
      if(aid && c>=${V.aid[0]}. && c<${V.aid[1]}.) {
        vec2 u=vec2(c-${(V.aid[0]+V.aid[1])/2},row-3.5);
        bool cross_=mark && ((abs(u.x)<1.2 && abs(u.y)<2.6) || (abs(u.x)<3.9 && abs(u.y)<.8));
        return vec4(cross_?${ca(sa)}:${ca(aa.aid)},1.);
      }
    }
    if(x<292.) {
      if(metres>118.) x+=68.;
    }
    if(shut) return vec4(.043,.09,.118,step(4.,row));
    return texture2D(sheet,vec2(x,512.-y-mod(row,6.))/512.);
  }
`;function eo(e,t,n,r,i){e.quad(`#ffffff`,[-n/2,0,t],[n/2,0,t],[n/2,r,t],[-n/2,r,t],[(ia+B*i)*2+.1,0,67.8,1024])}function to(e,t=!1,n=!1){(!t||n)&&(e.surface=u.apron,e.quad(t?`#7fb8a4`:`#ffbd60`,[-1,.064,1],[1,.064,1],[1,.064,-1],[-1,.064,-1])),e.surface=u.frontage;for(let r=0;r<4;r++)e.at([0,0,0],r*y/2,()=>{eo(e,r%2?3.4:2.5,r%2?5:6.8,4.77,+!!r+(t?5:0)+(n?10:0))})}function no(e){e.surface=u.frontage;for(let t=0;t<4;t++)e.at([0,0,0],t*y/2,()=>{eo(e,9.92,13.42,8,t===0?4:oa),e.at([8.315,0,8.315],y/4,()=>eo(e,0,4.64,8,oa))}),e.at([-6.56,0,-6.56],t*y/2,()=>{e.panel(`#0b171e`,0,9.5,2.17,4.34,3.2),e.panel(`#4eaaaa`,0,11.6,2.17,4.34,1),e.panel(`#0b171e`,0,12.42,2.17,4.34,.64)})}function ro(e,t,n,r,i={}){let{deck:a,faces:o=1/0}=i,s=new ce;e.frustumCulled=!1,t.fades&&(e.geometry.addGroup(0,n,0),e.geometry.addGroup(n,1/0,1),e.material=[t.stock,t.fades]),e.geometry.setDrawRange(0,n),e.onBeforeRender=(t,i,c)=>{e.worldToLocal(s.setFromMatrixPosition(c.matrixWorld));let l=Math.abs(s.x),u=Math.abs(s.z);a&&s.y>=a.y&&l<9&&u<9&&l+u<15?e.geometry.setDrawRange(0,a.end):l*l+u*u>r*r?e.geometry.setDrawRange(n,l*l+u*u>320**2?0:1/0):l*l+u*u>196&&e.geometry.setDrawRange(0,o)},e.onAfterRender=()=>e.geometry.setDrawRange(0,n)}function io(e,t){let n=e.geometry.getAttribute(`paint`);for(let e=0;e<t;e++)n.setW(e,n.getW(e)+.25)}var ao={shines:.5,gone:.9,far:.905,lost:.935,lives:.95},oo={fog:{near:10,far:34,bank:.246,sharpness:3.84,at:.042,colour:[0,0,0]},interior:!1,ambient:.012,lambert:.024,toward:[.5,.8,-.3],lamp:{reach:9,spread:.14,cap:2.2,wrap:.08},eye:{power:.72,spread:7,from:2,by:16,widens:0},glow:{strength:.055,white:1.85,red:2.9,from:8,by:32},wet:{exponent:63,strength:.41,within:14},mist:{height:.85,sharpness:.65,from:6,by:20,strength:.065,pool:0},sheen:{...k},rain:{film:0,held:0,fill:0},feet:0,dyed:0,roofed:0,current:1};function so(e,t){t.interior!==void 0&&(e.interior=t.interior);for(let n of[`ambient`,`lambert`,`feet`,`dyed`,`roofed`,`current`])t[n]!==void 0&&(e[n]=t[n]);t.toward&&(e.toward=[...t.toward]);for(let n of[`lamp`,`glow`,`wet`,`mist`,`sheen`,`rain`])t[n]&&Object.assign(e[n],t[n]);typeof t.eye==`number`?e.eye.power=t.eye:t.eye&&Object.assign(e.eye,t.eye),Array.isArray(t.fog)?[e.fog.near,e.fog.far]=t.fog:t.fog&&(Object.assign(e.fog,t.fog),t.fog.colour&&(e.fog.colour=[...t.fog.colour]))}var co=`
struct BrochureFog { float near, far, bank, sharpness, at; vec3 colour; };
struct BrochureLamp { float reach, spread, cap, wrap; };
struct BrochureEye { float power, spread, from, by, widens; };
struct BrochureWet { float within, exponent, strength; };
struct BrochureGlow { float strength, red, white, from, by; };
struct BrochureMist { float height, sharpness, from, by, strength, pool; };
struct BrochureSheen { float strength, grazing, from, by; };
struct BrochureRain { float film, held, fill; };
struct BrochureModel {
  bool interior;
  float ambient, lambert, feet, dyed, roofed, current;
  vec3 toward;
  BrochureFog fog;
  BrochureLamp lamp;
  BrochureEye eye;
  BrochureWet wet;
  BrochureGlow glow;
  BrochureMist mist;
  BrochureSheen sheen;
  BrochureRain rain;
};
uniform BrochureModel dp;
float fogAmount(float r) { return smoothstep(dp.fog.near,dp.fog.far,r); }
float mistBank(float y) {
  float h=(y-dp.fog.at)*dp.fog.sharpness;
  return dp.fog.bank*(1.-smoothstep(0.,1.,abs(h)));
}
// Two overlapping banks seen along a world-space bearing. A hard radial
// cut must meet the same air on the last triangle as on the sky.
vec3 horizon(vec3 dir, float clock) {
  if(dp.interior) return vec3(.078*exp(-13.*abs(dir.y-.019)));
  float bend=sin(dot(dir.xz,vec2(6.1,5.2))+clock*.067);
  float drift=sin(dot(dir.xz,vec2(-13.,8.))+clock*.093);
  float bank=mistBank(dir.y-.042*bend-.021*drift);
  float low=mistBank((dir.y+.012+.019*bend)*2.8);
  return vec3(.66,.89,.79)*(bank*(.70+.16*drift)+.32*low);
}
// R226 (the coordinating session's, 2026-12-22; FAR_GROUND): the air as the eye meets it. The lawn is drawn to the far plane,
// 34 m out, some nine rows under the horizon; what is drawn past it (a station, the shelter, a far animal) stood on the
// bare mist of those rows, over a gap. A ray that runs down to the ground meets the ground there too, dark where it is
// near and lost in the mist by the horizon, so what stands out there stands on it.
float farGround(float run) { return mix(${A.near.toFixed(3)},1.,smoothstep(${A.fromMetres.toFixed(1)},${A.toMetres.toFixed(1)},run)); }
vec3 air(vec3 dir, float clock) {
  vec3 mist=horizon(dir,clock);
  if(dp.interior || dir.y>=0.) return mist;
  float run=max(cameraPosition.y,.4)*length(dir.xz)/max(-dir.y,.0001);
  return mist*farGround(run);
}
`,lo=e=>`vec3(`+e.map(e=>e.toFixed(4)).join(`,`)+`)`,uo=`
${co}
uniform vec4 lamps[16];
uniform int lampCount, deckCount;
uniform float deckY;
int lightCount(float height) {
  return min(height,cameraPosition.y)>=deckY ? deckCount : lampCount;
}
uniform vec4 falloff[16];
uniform float arcOn;
uniform vec4 tint[16];
uniform vec2 viewport;
uniform float time;
const vec3 signal=${lo(N.signal)};
float luma(vec3 c){ return dot(c,${lo(N.luma)}); }
vec3 copy(float x) {
  return ${lo(N.paper[0])}*x+${lo(N.paper[1])}*x*x;
}
// The 4x4 ordered threshold at this pixel, over 0 to 1.
float bayer(){
  const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 p=ivec2(gl_FragCoord.xy)%4;
  return (d[p.x+4*p.y]+.5)/16.;
}
vec3 screen(vec3 color,float gradient){
  float stepper=bayer();
  float peak=max(color.r,max(color.g,color.b));
  // The darkest steps are broken up: cut clean, the light you carry lay on a black window as a disc with an edge (playtest two-1, 1262).
  if(peak<.031*mix(.7,1.3,stepper)) return vec3(0.);
  stepper=mix(.5,stepper,max(gradient*smoothstep(.03,.10,peak),.7*(1.-smoothstep(.07,.13,peak))));
  // A warm light that runs over the top keeps its warmth: cut off at white in all three, the night's last step took it for the sky's and laid a blue blot
  // on whatever a lamp shone on (playtest far-2, 122, 153, 163).
  color=min(color,mix(vec3(1.),vec3(1.,.96,.74),smoothstep(1.05,1.3,color.r/max(color.b,.001))));
  return floor(clamp(color,0.,1.)*${N.levels}.+stepper)/${N.levels}.;
}
vec3 screen(vec3 color){ return screen(color,0.); }
float vignette(vec2 spot) {
  return 1.-${N.vignette.strength}*smoothstep(${N.vignette.from},${N.vignette.to},length(spot));
}
// Integrate a compact lens glow along the visible part of the ray. The
// same light reaches the fog behind a bulb even where no mesh intervenes.
// Project from the shaded point back along the eye ray. Reuse the
// surface-to-source vector and squared distance from the direct term.
vec3 vapour(int i, vec3 delta, float rr, vec3 eye, float origin, float limit) {
  float projection=dot(delta,eye);
  float along=origin+projection;
  float core=1.-max(0.,rr-projection*projection)*falloff[i].w;
  if(core<=0. || along<0. || along>limit+.56) return vec3(0.);
  float front=smoothstep(0.,.37,along)*(1.-smoothstep(.05,.56,along-limit));
  return tint[i].rgb*(tint[i].w*front*core*core*(1.-smoothstep(dp.glow.from,dp.glow.by,along)));
}
void illuminate(vec3 world, vec3 n, vec3 eye, float distanceToEye, float wet, int kind, float reflective,
                out float light, out vec3 bounce, out vec3 shine, out vec3 glow, out vec2 spot) {
  float lambert=max(0.,dot(n,normalize(dp.toward)));
  light=dp.interior?.036+.081*lambert:dp.ambient+dp.lambert*lambert;
  bounce=vec3(0.); shine=vec3(0.); glow=vec3(0.);
  bool water=kind==${u.water} || kind==${u.pond} || kind==${u.brook};
  float crest=0.;
  if(water) crest=sin(world.z*21.+world.x*2.+time*2.)+
                  .72*sin(world.z*32.-world.x*3.7-time)+.49*sin(world.x*7.+world.z*9.);
  float closeUp=.77*(1.-smoothstep(.59,.91,distanceToEye));
  int count=lightCount(world.y);
  // Look round twenty-four (edited by look; the held pieces' cost): a held piece (LOOK_HELD, night.ts) is lit by the first
  // LOOK_HELD lamps only, which the frame sorts nearest the eye first, and by the eye's light and the muzzle's flash.
  #ifdef LOOK_HELD
  count=min(count,LOOK_HELD);
  #endif
  for(int i=0;i<count;i++){
    vec3 delta=lamps[i].xyz-world;
    float rr=dot(delta,delta);
    glow+=vapour(i,delta,rr,eye,distanceToEye,distanceToEye);
    vec4 shape=falloff[i];
    float cone=max(0.,1.-rr*shape.x);
    if(cone==0. && !water && !dp.interior) continue;
    float power=lamps[i].w;
    vec3 col=tint[i].rgb;
    float direct=shape.y*cone*cone/(1.+shape.z*rr);
    float wrap=dp.lamp.wrap+.21;
    if(dp.interior) {
      float f=max(0.,1.-sqrt(rr)/dp.lamp.reach);
      direct=abs(power)*f*f/(1.+dp.lamp.spread*rr);
      wrap=dp.lamp.wrap;
    }
    float cosine=max(0.,dot(n,delta)*inversesqrt(max(.0001,rr)));
    float lit=min(dp.lamp.cap,direct)*mix(wrap,1.,cosine);
    lit*=1.-closeUp*(1.-smoothstep(.4,1.2,rr));
    if(col.b==1. && col.r==1.) light+=lit;
    else bounce+=col*lit;
    // Pools of water break the long vertical reflection of each fixture.
    // Follow the far bank beyond the wet walk reflection, broken by wavelets.
    if(water && rr<1024. && dot(delta.xz,eye.xz)>0.) {
      vec2 dir=eye.xz/max(length(eye.xz),.001);
      float across=dot(delta.xz,vec2(-dir.y,dir.x));
      float range=dot(delta.xz,dir);
      float miss=delta.y+range*eye.y/max(length(eye.xz),.001);
      float column=abs(across+.34*crest)/(.12+.042*range);
      float band=abs(miss+crest*1.8)/(1.1+.18*range);
      float sparkle=smoothstep(-.22,.82,crest);
      shine+=col*(.145*abs(power)*sparkle*min(1.,shape.y*4.))*exp(-column*column-band*band);
    }
    if(wet>0. && cone>0. && rr<dp.wet.within*dp.wet.within) {
      vec3 h=normalize(normalize(delta)-eye);
      shine+=col*wet*pow(max(h.y,0.),dp.wet.exponent)*min(3.,abs(power))*dp.wet.strength*cone*min(1.,shape.y*4.);
    }
  }
  spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
  float narrow=dp.eye.spread*mix(.12,1.,smoothstep(0.,max(.001,dp.eye.widens),distanceToEye));
  float torch=dp.eye.power*exp(-dot(spot,spot)*narrow)*(max(0.,dot(-eye,n))+reflective)*(1.-smoothstep(dp.eye.from,dp.eye.by,distanceToEye));
  if(!dp.interior) {
    // The low edge of the existing eye light returns from paving and mud.
    // Keep it attached to the sight, even where a run has no working lamp.
    vec2 aim=spot+vec2(.035,.195);
    float pool=max(0.,1.-dot(aim,aim)*narrow*.45);
    float fill=dp.eye.power*pool*pool*(.39+.72*max(0.,dot(-eye,n))+reflective);
    float low=max(torch*.75,fill*(1.-smoothstep(dp.eye.from,min(10.,dp.eye.by),distanceToEye)));
    torch=mix(torch,low,smoothstep(.59,.91,distanceToEye));
    torch*=1.-.8*smoothstep(.09,.37,bounce.r-bounce.b);
  }
  light+=torch+dp.feet*max(n.y,0.)*(1.-smoothstep(0.,4.,distanceToEye));
}
const vec3 skylight=vec3(.52,.70,.80);
// What a wet surface gives back: the cold sky along the edges that turn from you, broken by grain (0 to 1), the light you carry,
// and the nearest lamps, sharp. The night's hides and what stands in the rain with them share it (R265).
vec3 wetSheen(vec3 world, vec3 n, vec3 eye, float torch, float grain){
  float facing=clamp(dot(-eye,n),0.,1.), side=1.-facing, sky=max(0.,n.y);
  vec3 wet=skylight*(.295*side*side*(.24+sky)+.083*sky*sky);
  wet+=vec3(.75,.91,1.)*pow(facing,39.)*.23*torch;
  for(int i=0;i<min(5,lightCount(world.y));i++) {
    vec3 delta=lamps[i].xyz-world;
    float rr=dot(delta,delta);
    float q=1.-rr*falloff[i].x;
    if(q>0.){
      float h=max(0.,dot(normalize(normalize(delta)-eye),n));
      wet+=tint[i].rgb*(.25*pow(h,34.)+.38*pow(h,119.))*q*min(1.,falloff[i].y);
    }
  }
  float strip=smoothstep(.3,.86,reflect(eye,n).y);
  return wet+skylight*(strip*(.101+.118*smoothstep(.28,.86,grain))+.035*sky);
}
`;function es(e,t,n=!1){e.traverse(e=>{if(!(e instanceof D))return;let r=e.geometry.getAttribute(`paint`),i=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++){let a=r.getW(e);a!==u.print&&a!==u.ad&&a!==u.number&&(n&&i.setY(e,-1),i.setX(e,a===u.scotchlite?a:t))}})}function ts(e,t=!1){let n=!1;return r=>{n!==r&&(n=r,e.traverse(e=>{if(!(e instanceof D))return;let r=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++)r.setY(e,n===!0?-2:n||t?-1:1);r.needsUpdate=!0}))}}var ns=`
  int coat=int(printUV.x+.5);
  bool dyed=${d};
  if(dyed) coat=${u.pelt};
  if(coat>=${u.pelt} && coat<=${u.spoor}) {
    bool cloth=coat==${u.uniform} || coat==${u.scotchlite};
    float grain=cloth ? .72+.34*dirt : .89+.16*texture2D(scales,(local.zy+local.x*.43)/1.65).r;
    if(fold) grain*=clamp(dirt*1.36,.44,1.08);
    // Hollow cheeks and mud rubbed into the low, forward-facing planes.
    float mud=(1.-smoothstep(.16,.49,world.y))*(.42+.28*sin(local.x*18.+local.y*5.));
    float rim=pow(1.-clamp(dot(-eye,n),0.,1.),3.);
    float pool=max(0.,light-dp.ambient-dp.lambert*max(0.,dot(n,normalize(dp.toward))));
    float key=min(.93,pool*(cloth?1.26:1.22));
    // Some hide sees the diffuser even when the overhanging brow
    // blocks direct light. Preserve colour on low and distant animals.
    if(coat==${u.pelt}) {
      float wrap=0.;
      for(int i=0;i<16;i++) if(lamps[i].w>0.) {
        float f=max(0.,1.-length(lamps[i].xyz-world)/dp.lamp.reach);
        wrap=max(wrap,f*f*min(lamps[i].w,11.));
      }
      float farSide=smoothstep(11.,24.,distanceToEye);
      key=max(key,min(.42+.22*farSide,wrap*(.38+.18*farSide)));
      // The throat and tail flag of a hatchling occupy barely a pixel.
      // Preserve the pale band across a low, wet surface in a pool.
      if(kind==${u.tooth} || flush) mud*=.13;
      if(kind==${u.tooth}) key+=.22*smoothstep(0.,.45,wrap);
    }
    float fill=(cloth?.15:.11)*smoothstep(0.,.14,pool);
    if(coat==${u.spoor}) {
      mud=0.;
      key=min(1.,pool*2.1);
    }
    // The prone uniform, steel and wet ground take a glancing beam.
    // Keep the reflection below the direct light ceiling and let it
    // disappear completely outside the original torch and lamp pools.
    if(printUV.y<-.5) {
      float caught=smoothstep(.0001,.004,pool);
      mud*=.28;
      key=max(key,(coat==${u.spoor}?.71:.63)*caught);
      if(coat==${u.scotchlite}) key=max(key,.84*caught);
    }
    if(coat==${u.scotchlite}) key+=(printUV.y<-.5?.14:.48)*smoothstep(0.,.07,pool);
    if(coat==${u.talon}) key*=.85;
    vec3 skin=mix(base,vec3(luma(base)),cloth?.17:.22)*vec3(.89,.92,.84);
    // A flatter ground under paint. Lift the diffuse return across a
    // lamp pool, retaining the black floor, the fog and the red display.
    if(dyed && !flush && kind!=${u.pin} && kind!=${u.tooth}) {
      skin=base*vec3(.97,1.,.94);
      grain=mix(grain,1.,.63);
      key*=1.15+.83*smoothstep(9.,20.,distanceToEye);
    }
    if(flush) skin=signal*(.82+.45*luma(base));
    if(kind==${u.pin}) skin=vec3(1.3,1.29,.96);
    if(kind==${u.tooth}) skin*=1.16;
    // Pale exposed teeth and rubbed hems catch an oblique light. No
    // self-lit body when the lamp goes out. A flare colours the dim side.
    paint=skin*grain*(key+fill+rim*key*.33)*(1.-mud);
    // The rolled flank faces the low sky. Keep its cold reflection
    // on the upper facets when a dead walk lamp leaves black paving.
    if(coat==${u.pelt} && printUV.y<-.5 && printUV.y>-1.5) {
      float wetSide=(.38+.62*smoothstep(-.35,.72,n.y))*smoothstep(9.,16.,distanceToEye);
      paint=max(paint,haze*(.64+1.94*luma(skin))*wetSide);
    }
    // At twenty metres the prone jacket is four print rows high.
    // Carry the lamp return across adjacent facets before the fog pass.
    if(printUV.y < -1.5) {
      float glint=smoothstep(8.,19.,distanceToEye)*smoothstep(.001,.03,pool);
      paint+=skin*glint*(cloth?1.57:.49);
      if(kind==${u.pin}) paint=vec3(.04)*key;
    }
    bounce*=.56+.44*base;
    stock=.14+.86*luma(base);
    if(coat==${u.talon} && kind==${u.lit}) paint=vec3(.96,.94,.71);
    if(coat==${u.talon} && kind==${u.enamelRed}) paint=vec3(.16,.055,.034);
  }
`;function rs(e){let t=Math.max(1,Math.ceil(e/64)),n=new Float32Array(64*t*16),r=new x(n,256,t,w,te);return{picture:r,set(e,t){t.toArray(n,e*16)},none(e){n.fill(0,e*16,e*16+15),n[e*16+15]=1},from(e){let{elements:t}=e.matrixWorld,n=t[12],r=t[13],i=t[14];return(e,t)=>(e.copy(t),e.elements[12]-=n,e.elements[13]-=r,e.elements[14]-=i,e)},told(){r.needsUpdate=!0},dispose(){r.dispose()}}}var H=256,U={meadow:0,seed:1,scrub:2,shell:3,ochre:4},is=function(){let e=new Uint8Array(H*H*4).fill(128);for(let t=3;t<e.length;t+=4)e[t]=U.shell;if(typeof document>`u`)return e;let t=document.createElement(`canvas`);t.width=t.height=H;let n=t.getContext(`2d`);for(let[t,r]of[[`M-10 2L-6 0L0 0L-5 -8L2 -4L3 -12L6 -3L11 -5L6 2L1 4Z`,`M0 0L3 -12L4 -1L11 -5L5 2Z`],[`M-14 2L-4 -3L2 0L-3 -11L3 -9L6 -2L14 -3L10 3L3 5Z`,`M-12 1L-4 -3L2 0L-3 -11L4 -3L3 2L14 -3L7 3Z`],[`M-10 1L-6 -3L1 -5L7 -2L8 1L3 4L-4 4ZM11 5L15 4L14 7Z`,`M-9 1L-4 -3L2 -4L5 -1L1 2ZM11 4L15 3L14 5Z`]].entries()){let i=b(212);n.fillStyle=`#808080`,n.fillRect(0,0,H,H);for(let e=0;e<4;e++)for(let t=0;t<4;t++){n.save(),n.translate(64*t+18+28*i(),64*e+15+31*i());let a=.57+.53*i();n.scale(i()>.5?a:-a,a),n.rotate(.91*(i()-.5));for(let i=0;i<2;i++){n.fillStyle=i?`#eeeeee`:`#222222`;let a=i?`M-10 0L2 -3L9 0L-1 1Z`:`M-9 0L7 -1L4 2L-2 3Z`;n.fill(new Path2D((t+e*3)%3==1?a:r[i]))}n.restore()}let a=n.getImageData(0,0,H,H).data;for(let n=0;n<e.length;n+=4)e[n+t]=a[n]}return e}();function as(e,t,n){let r=24*e,i=24*t,a=is.slice(),o=new Uint8Array(H*H);for(let n=0;n<=Math.min(255,2*(t+12));n++)for(let r=0;r<=Math.min(255,2*(e+12));r++){let i=r-12,o=n-12,s=Math.min(i,o,e*2-i,t*2-o),c=Math.sin(.29*i+.42*o)+.67*Math.cos(.49*i-.28*o)+.36*Math.sin(.67*o+.83*i),l=Math.cos(.46*i-.24*o)+.78*Math.sin(.31*o+.25*i)+.26*Math.sin(.82*o),u=.56+.69*Math.sin(.48*i+.31*o)+.74*Math.cos(.34*i-.59*o),d=c>.42?U.seed:l<-.55?U.scrub:U.meadow,f=s<Math.min(1.35,3.4*u)-2.4?U.shell:d;a[(r+H*n)*4+3]=f}for(let{asset:e,at:t}of n){let n=e===`ground.forest`?3:e===`ground.water`?2:+(e===`ground.ridge`);if(!n)continue;let r=Math.round(t.x/12)+12,i=Math.round(t.z/12)+12;for(let e=-3;e<=3;e++)for(let t=-3;t<=3;t++){let s=r+e+H*(i+t),c=n===3?2.47:n===2?1.72:1.82,l=.34*Math.sin(.76*(r+e)+1.29*(i+t));o[s]>=n||e*e+t*t>(c+l)**2||(o[s]=n,a[s*4+3]=n===3?U.scrub:n===2?U.shell:U.ochre)}}return{data:a,width:H,height:H,w:r,d:i}}function os(e,t,n,r){let i=as(e,t,[]),{data:a}=i,o=(e,t)=>(e+12+H*(t+12))*4+3,s=(e,t)=>e+12>=0&&e+12<H&&t+12>=0&&t+12<H;for(let r=0;r<=2*t;r++)for(let i=0;i<=2*e;i++){if(!s(i,r))continue;let c=Math.floor(i/2+1.1*Math.sin(.31*i+.47*r)),l=Math.floor(r/2+1.1*Math.cos(.43*i-.29*r)),u=n(Math.max(0,Math.min(e-1,c)),Math.max(0,Math.min(t-1,l))),d=o(i,r),f=a[d];a[d]=u===null||f===U.shell?U.shell:u===`plain`?f===U.meadow?U.ochre:f===U.seed?U.scrub:U.ochre:u===`high`?f===U.meadow?U.scrub:f===U.seed?U.meadow:f:u===`forest`?f===U.seed?U.meadow:U.scrub:u===`shore`&&f===U.scrub?U.shell:f}let c={open:0,ridge:1,water:2,forest:3},l=new Uint8Array(H*H);for(let i=0;i<t;i++)for(let t=0;t<e;t++){let e=c[r(t,i)];if(e===0||n(t,i)===null)continue;let u=2*t+1,d=2*i+1;for(let t=-3;t<=3;t++)for(let n=-3;n<=3;n++){if(!s(u+t,d+n))continue;let r=o(u+t,d+n),i=e===3?2.47:e===2?1.72:1.82,c=.34*Math.sin(.76*(u+t+12)+1.29*(d+n+12));l[(r-3)/4]>=e||t*t+n*n>(i+c)**2||(l[(r-3)/4]=e,a[r]=e===3?U.scrub:e===2?U.shell:U.ochre)}}return i}var ss=`
  uniform vec2 site;
  #ifndef NIGHT
    uniform vec2 origin;
  #endif
  float plot(ivec2 p) {
    #ifdef NIGHT
      p=clamp(p,ivec2(0),ivec2(127));
    #else
      p=clamp(p+12,ivec2(0),ivec2(255));
    #endif
    return floor(texelFetch(lawn,p,0).a*255.+.5);
  }
  vec3 ground(vec2 p) {
    #ifndef NIGHT
      p+=origin;
    #endif
    // Shallow bends break long straight boundaries, retaining the same
    // cut and the same unfaded colour on either side at every distance.
    vec2 q=(p+1.58*sin(p.yx*.21+.065*p.xy)+.73*sin(p.xy*.38-.29*p.yx))/12.;
    ivec2 cell=ivec2(floor(q));
    vec2 f=fract(q);
    vec4 plots=vec4(plot(cell),plot(cell+ivec2(1,0)),plot(cell+ivec2(0,1)),plot(cell+1));
    vec4 w=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(1.-f.yy,f.yy);
    vec4 cover=vec4(
      dot(w,vec4(equal(plots,plots.xxxx))),dot(w,vec4(equal(plots,plots.yyyy))),
      dot(w,vec4(equal(plots,plots.zzzz))),dot(w,vec4(equal(plots,plots.wwww))));
    float best=max(max(cover.x,cover.y),max(cover.z,cover.w));
    float kind=cover.x==best?plots.x:cover.y==best?plots.y:cover.z==best?plots.z:plots.w;
    vec3 c=kind==0.?vec3(.49,.80,.45):kind==1.?vec3(.65,.846,.397):
           kind==2.?vec3(.321,.754,.519):kind==3.?vec3(.99,.868,.583):vec3(.904,.681,.345);
    #ifdef NIGHT
      return c;
    #else
      vec2 uv=p/24.;
      vec3 detail=texture2D(lawn,uv).rgb-.502;
      float stamp=kind<2.?detail.r:kind==2.?detail.g:detail.b;
      vec2 t=floor(uv);
      float tile=fract(.351*t.x+.723*t.y+.173*t.x*t.y)-.5;
      float rim=best<.556?.056:best<.60?-.028:0.;
      return c+vec3(.27,.21,.165)*stamp+tile*.043+rim*vec3(1.,.93,.51);
    #endif
  }
`,cs=[`gallimimus`,`stegosaurus`,`triceratops`,`diplodocus`,`dilophosaurus`,`velociraptor`,`tyrannosaurus`],W=200;function ls(e){return W+cs.indexOf(e)}function us(e,t){let n=cs.filter(e=>t.includes(e)).map(ls),r=b(Math.imul(e^e>>>16,0x9e3779b1));for(let e=n.length-1;e>0;e--){let t=Math.floor(r()*(e+1)),i=n[e];n[e]=n[t],n[t]=i}return n}function ds(e,t=!1){let n=e>=W&&e<W+cs.length?e-W:6;return[736+n%3*52,174+Math.floor(n/3)*78+(t?12:0),52,t?52:78]}function ec(i,a){for(let[o,u]of cs.entries()){let[d,f,p,m]=ds(W+o);i.save(),i.translate(d,f),i.beginPath(),i.rect(0,0,p,m),i.clip(),i.fillStyle=[e,r,`#a43354`,`#015d88`,`#704279`,`#186057`,e][o],i.fillRect(0,0,p,m),i.fillStyle=n;for(let e of[2,72])i.fillRect(0,e,p,3);i.translate(0,12);function g(e,t,n=0){i.fillStyle=t,i.fill(new Path2D(e)),n&&(i.lineJoin=`round`,i.lineWidth=n,i.strokeStyle=h,i.stroke(new Path2D(e)))}function _(e,t,n,r){i.fillStyle=r,i.beginPath(),i.arc(e,t,n,0,l),i.fill()}function v(e,t){_(e,t,5.6,h),_(e,t,4.2,c),_(e+1.5,t,2.8,h),_(e+2,t-1,1,c)}_(26,26,25,c),_(26,26,23,n),i.save(),i.translate(26,26);for(let e=0;e<12;e++)i.rotate(l/12),g(`M-3 -22L0 -6L3 -22Z`,s);switch(i.restore(),u){case`gallimimus`:g(`M7 46L20 30Q5 7 25 11Q39 7 39 23L29 32L24 49Z`,`#f59537`,2.8),g(`M19 20L7 10L22 13L13 5L27 11L32 6L33 13Z`,e,2),g(`M30 24L39 20Q50 21 47 30L34 35L29 31Z`,c,2.4),g(`M31 27Q38 30 47 26L34 31Z`,h),v(28,21);break;case`stegosaurus`:g(`M3 30L4 14L13 19L15 4L25 13L33 7L37 26Z`,e,3),g(`M2 35Q11 14 30 24Q42 21 43 32L49 38Q41 46 29 40L14 47Z`,`#65c27a`,3),g(`M25 34Q36 39 48 36Q41 44 25 34`,h),v(35,31);break;case`triceratops`:g(`M29 32L13 44L5 36L8 29L2 22L7 15L6 9L18 4L24 10L31 6L34 26Z`,e,2.5),g(`M12 41L17 20Q35 13 42 30L49 35L40 43L27 39L22 47Z`,t,2.6),g(`M14 22L27 2L26 23ZM28 22L45 4L38 25ZM39 32L48 24L46 34Z`,c,2),v(27,29);break;case`diplodocus`:g(`M8 43Q23 35 14 20Q10 6 27 8L42 13Q50 22 39 24L28 23Q34 38 26 50Z`,`#50c6c4`,3),g(`M24 18Q30 21 43 18Q38 24 24 18`,h),g(`M20 23L26 25Q33 42 24 48L19 47Q26 36 20 23`,c),v(24,15);break;case`dilophosaurus`:g(`M20 44L7 48L8 37L1 32L8 24L3 14L16 15L17 2L28 11L39 3L37 16L49 13L44 24L50 37L38 36L39 47Z`,`#ed4e2b`,2.5),g(`M11 37L23 29L6 31L19 26L10 18L25 24L22 10L33 25L45 22L33 33Z`,s),g(`M15 41L20 19Q28 12 38 23L48 27L44 34L30 34L24 47Z`,r,2),v(28,24);break;case`velociraptor`:g(`M6 43L13 25L2 20L12 18L4 9L17 14L14 5L28 14Q34 12 39 21L50 24L47 31L28 29L44 39L29 40L20 47Z`,`#27add6`,2.6),g(`M6 19L22 22L35 27L48 26L39 30L21 27Z`,c),g(`M24 29L45 31L41 35L38 32L34 35L32 32Z`,h),v(28,20);break;case`tyrannosaurus`:i.save(),i.scale(.119,.119),a(i),i.restore()}g(`M0 67L9 58L12 65L26 60L31 68L49 57L52 66Z`,h),g(`M5 30L10 35L8 52ZM36 41L39 40L38 55ZM42 -11L45 -12L44 4Z`,`#452c2588`),i.restore()}}function G(e,t,n){e.fillStyle=t,e.fill(new Path2D(n))}function tc(e,t,n,r){e.strokeStyle=t,e.lineWidth=r,e.stroke(new Path2D(n))}function nc(e){e.fillStyle=`#453f32`,e.fillRect(0,0,128,128);for(let t=0;t<8;t++)for(let n=-1;n<5;n++){let r=n*32+t%2*16,i=t*16;e.fillStyle=`#fff1bd`,e.fillRect(r,i,30,14),e.fillStyle=[`#dbc08b`,`#ffe2ad`,`#e9cc98`,`#e2c38e`,`#efdaa1`][(t*3+(n+4)%4)%5],e.fillRect(r+1,i+1,29,13),e.fillStyle=`#857454`,e.fillRect(r+1,i+13,29,1),e.fillRect(r+29,i+2,1,11)}tc(e,`#715845`,`M0 93l9-6 5 1 8-9 6-1 4-8 12-5m-22 14 2 6-4 7M112 48l-9 12 1 9-7 6m6-15-7-2-8-11`,1.6),G(e,`#473e33`,`M82 16l14 1-4 7-3-4ZM96 81h7l-7 6ZM95 104v8h-9Z`),G(e,`#33433dd9`,`M48 101l5-6 19 1 6-7 6 2 3 7 16 1 6 6-1 4-12 1-6 6-15 1-9-8-19-1-8-4Z`),tc(e,`#acb198`,`M43 104l12 1 6-3h12m4 7h14l6-3h9M68 98h8l6-4`,1.4);let t=(t,n,r)=>{for(let[i,a]of t)e.save(),e.translate(i,a),G(e,`#282725`,n),tc(e,`#fceeb9`,r,1),e.restore()};t([[0,0],[5,1.75],[10,3.5]],`M81 78l-1-9-14-35 12 22 6 13Z`,`M84 67L72 46`),t([[0,0],[-3,7]],`M60 9l-13 5-11 9 14-5 9-6Z`,`M57 14L44 21`),t([[0,0],[6,-3],[11,1],[16,5]],`M38 55l1-9 5-8-2 10Z`,`M41 50l3-8`)}var K={paving:[{box:[64,32,98,84],bare:[-64,-32]},{box:[32,2,64,32],bare:[-32,0]},{box:[34,34,64,62],bare:[-32,0]}],enamel:[{box:[31,48,60,69],bare:[64,0]},{box:[86,73,119,85],bare:[-64,0]}]};function rc(){let e=new Uint8Array(65536);function t(t,n,r=0,i=0){let a=[],o=n.filter((e,t)=>t%2),s=Math.min(128,i+Math.max(...o));for(let c=Math.max(0,i+Math.min(...o));c<s;c++){let o=c+.5-i;a.length=0;for(let e=0,t=n.length-2;e<n.length;t=e,e+=2){let i=n[e+1],s=n[t+1];i>o!=s>o&&a.push(r+n[e]+(n[t]-n[e])*(o-i)/(s-i))}a.sort((e,t)=>e-t);for(let n=0;n<a.length;n+=2){let r=Math.min(128,a[n+1]-.5);for(let i=Math.max(0,Math.ceil(a[n]-.5));i<r;i++){let n=4*((127-c)*128+i);e[n]=t>>16,e[n+1]=t>>8,e[n+2]=t,e[n+3]=255}}}}t(7903307,[0,0,128,0,128,128,0,128]),t(0xa3ad58,[0,14,25,16,43,23,73,14,105,17,128,14,128,47,104,52,62,53,53,41,30,38,0,47]),t(5668162,[0,84,12,76,41,75,58,90,89,94,113,84,128,84,128,109,102,112,86,108,62,116,43,112,24,100,0,109]),t(0xc3ad6d,[21,54,38,37,59,40,64,36,87,36,98,44,92,65,73,70,48,79,40,70,24,66]),t(0xe6c782,[30,56,49,46,67,48,79,40,88,48,77,61,51,65,45,60]);for(let[e,n]of[[10,20],[18,63],[58,90],[117,66],[65,30],[110,14],[92,103],[25,110],[47,12],[12,98],[103,57]])t(3824185,[-7,2,0,0,7,1,3,3,-3,5],e,n),t(3824185,[0,0,-5,-5,-1,-3,0,-8,2,-2,6,-4,2,1],e,n),t(0xbed468,[0,1,2,-5,3,0,8,-2,2,2],e,n);return e}function ic(e){e.fillStyle=`#ce0000`,e.fillRect(0,0,128,128),G(e,`#9c0000`,`M0 16l19-3 7-4 24 7 18-4 16 1 19 5 25-2v7l-20 3-26-5-8 1-6 19-1-17-4 4-1 19-2-23-25-2-11 4-5 10-1-12-18-1Z`),G(e,`#810000`,`M0 103l27 4 14-9 5 3 36-4 19 6 27 0v15l-9 1-22-4-40 4-23-1-11-5-23 5Z`);for(let t of[12,76]){e.fillStyle=`#730000`,e.fillRect(t,0,1,128),e.fillStyle=`#ec0000`,e.fillRect(t+1,0,1,128);for(let n of[19,110])e.fillStyle=`#5d0000`,e.fillRect(t+4,n,4,4),e.fillStyle=`#eb0000`,e.fillRect(t+5,n,2,2),G(e,`#7e0000`,`M${t+4} ${n+4}h3l-2 13Z`)}tc(e,`#8b0000`,`M33 63l14-5 8-1 11-5M40 64l14-4M89 76l10 1 16-8M89 80l13-2`,1.4),e.globalCompositeOperation=`lighter`,G(e,`#00ff00`,`M39 22L64 12 89 22 86 57 64 79 42 57ZM64 19L45 26 48 54 64 70 80 54 83 26Z`),G(e,`#00ff00`,`M64 25l4 13 14 0-11 8 4 13-11-8-11 8 4-13-11-8h14Z`),G(e,`#00ff00`,`M8 26h5v5H8ZM115 26h5v5h-5ZM8 65h5v5H8ZM115 65h5v5h-5ZM7 45h24v5H7ZM97 45h24v5H97Z`),e.fillStyle=`#00ff00`,e.font=`900 19px "DejaVu Sans",sans-serif`,e.textAlign=`center`,e.fillText(`SECURITY`,64,100,111);for(let t of[8,96])e.fillRect(t,111,24,4);G(e,`#00ff00`,`M60 111v-4q4-11 8 0v4h3v10H57v-10ZM62 111h4v-5h-4Z`),G(e,`#0000d7`,`M42 78l-4-29 5-4 5 19 2-43 6-4 2 46 4-54 6-2 1 52 5-42 6 2-3 46 10-29 6 1-10 47-9 10-6 27-2-24-14-6-1 19-4-17-9-10-18-27 6-2Z`),G(e,`#000076`,`M34 88l6 1 4 8-7-2ZM78 96l5-6-3 24ZM24 73l4 1 2 6-5-1Z`),e.globalCompositeOperation=`source-over`}var ac=[0,0,440,416],oc=[0,432,1024,240],sc=[468,0,544,88],cc=[454,100,260,312],lc=[736,96,288,64],uc=[736,174,156,236],dc=[0,688,240,108],el=[272,688,486,98],tl=[800,680,188,190],nl=[0,813,512,192];function rl(e,t,n){if(typeof document>`u`){let t=new ie;return t.image={width:e,height:e},t.generateMipmaps=!n,t}let r=document.createElement(`canvas`);r.width=r.height=e,t(r.getContext(`2d`));let i=new se(r);return i.wrapS=i.wrapT=tt,i.generateMipmaps=!n,i.magFilter=n?ae:le,i.minFilter=n?ae:de,i}function q(e,t,n,r,i){e.fillStyle=i,e.beginPath(),e.arc(t,n,r,0,l),e.fill()}function J(e,t,n,r,i,a,o,s=0){e.save(),e.translate(n,r),e.font=`900 120px "DejaVu Sans",sans-serif`,e.transform(i/e.measureText(t).width,0,-s,a/88,0,0),e.fillStyle=o,e.fillText(t,0,0),e.restore()}function il(r){q(r,214,211,203,h),q(r,214,211,195,c),q(r,214,211,180,n),r.save(),r.translate(214,211);for(let e=0;e<17;e++)r.rotate(l/17),r.fillStyle=s,r.fill(new Path2D(`M-16 -179L0 -70 16 -179Z`));r.restore(),r.lineJoin=`round`,r.lineCap=`round`;function a(e,t,n=0,i=h){let a=new Path2D(e);r.fillStyle=t,r.fill(a),n&&(r.lineWidth=n,r.strokeStyle=i,r.stroke(a))}a(`M81 280 Q17 224 80 206 Q7 122 100 138 Q56 40 161 91 Q181 8 217 95 L175 224Z`,e,10),a(`M65 317 Q124 274 91 201 C71 123 150 71 209 101 Q241 107 252 140 C329 128 390 110 416 165 Q448 230 373 243 Q362 327 252 331 L250 387 Q142 409 65 317Z`,t,12),a(`M120 358Q195 309 174 241Q242 292 339 305L246 324L244 386Q187 396 120 358`,c),a(`M165 227 Q261 247 381 213 Q350 279 267 276 Q205 275 165 227Z`,h,7),a(`M200 236L222 251L236 239L260 256L277 237L299 250L315 232L334 239L350 226 Q254 248 200 236`,c,3,c),a(`M150 223 Q161 216 175 219`,t,6),a(`M151 186Q143 127 180 130Q211 133 207 183Z`,c,8),q(r,188,164,17,h),q(r,195,156,5,c),q(r,375,165,9,h),q(r,350,168,6,h);for(let[e,t]of[[122,201],[106,183],[136,259],[104,296],[120,283]])q(r,e,t,6,i);a(`M136 116Q165 74 201 96L164 102Z`,h,6)}function al(e){return[525+e%5*53,807+Math.floor(e/5)*99,53,99]}function ol(t){return rl(t?512:1024,i=>{t&&i.scale(.5,.5);function o([e,t,n,r],a,o){i.save(),i.translate(e,t),i.beginPath(),i.rect(0,0,n,r),i.clip(),i.fillStyle=a,i.fillRect(0,0,n,r),o(n,r),i.restore()}t&&(la(i),oi(i)),o(ac,`transparent`,()=>il(i)),o(oc,e,()=>{i.fillStyle=a,i.fillRect(0,0,1024,13),i.fillStyle=v,i.fillRect(0,222,1024,18),J(i,`CALDERA`,41,200,942,150,v),J(i,`CALDERA`,41,192,942,150,c)}),o(sc,n,()=>J(i,`R E S E R V E`,30,70,484,53,h)),o(cc,c,()=>{i.fillStyle=e,i.fill(new Path2D(`M18 162L130 9L242 162Z`)),J(i,`!`,94,147,72,83,c),i.fillStyle=e,i.fillRect(0,180,260,132),J(i,`KEEP`,12,239,236,52,c),J(i,`OUT`,12,302,236,54,c)}),o(lc,n,()=>{i.fillStyle=h;for(let e=-96;e<288;e+=96)i.fill(new Path2D(`M${e} 64 l48 -64 h48 l-48 64Z`))}),t?ec(i,il):o(uc,e,()=>{i.save(),i.translate(1,9),i.scale(.35,.35),il(i),i.restore(),J(i,`CALDERA`,6,198,144,30,c),J(i,`RESERVE`,24,221,108,17,s)}),o(dc,r,()=>{i.fillStyle=c,i.fill(new Path2D(`M19 44H155V17L223 54L155 94V67H19Z`))}),o(el,h,()=>J(i,`WELCOME!`,20,79,446,60,s,.15)),o(tl,`transparent`,()=>{i.fillStyle=h,i.fill(new Path2D(`M74 174C68 105 17 121 8 42Q49 45 72 83Q62 37 98 5Q122 45 112 86Q134 54 181 49C171 122 116 104 117 175Q95 188 74 174Z`))});for(let e=0;e<10;e++)o(al(e),c,()=>J(i,String(e),0,88,53,76,h));t&&o(nl,`transparent`,()=>{i.strokeStyle=h,i.lineWidth=4,i.stroke(new Path2D(`M0 50L139 102L153 98L195 136L225 39L260 0M225 39L387 104L395 98L512 194M195 136L202 200M387 104L327 175`)),i.fillStyle=`#030e10`,i.fill(new Path2D(`M184 127L200 115L225 39L317 77L282 102L254 99L230 163Z`))})},t)}function sl(e,t){if(e===`grass`&&t){let e=new x(rc(),128,128);return e.wrapS=e.wrapT=tt,e.needsUpdate=!0,e}let n=t?128:256,r=b(327);return rl(n,i=>{if(i.scale(n/128,n/128),t&&e===`wall`)return ic(i);if(t&&e===`path`)return nc(i);let a=e===`wall`;if(i.fillStyle=e===`grass`?`#addb5b`:e===`path`?`#ffdfa2`:a?`#d4d4d4`:`#a3a3a3`,i.fillRect(0,0,128,128),e===`grass`){for(let e=0;e<54;e++){let t=r()*120+4,n=r()*120+4;i.fillStyle=e%2?`#9ccf54`:`#c2e86c`,i.fillRect(t,n,1+r()*3,1),e%4==1&&(i.fillStyle=`#90c950`,i.fill(new Path2D(`M${t} ${n}l-2 -4l3 2l2 -4l-1 6Z`)))}if(!t)return}if(e===`path`)for(let e=0;e<8;e++)for(let t=-1;t<6;t++){let n=t*32+e%2*16,a=e*16;i.fillStyle=`#e8b77b`,i.fillRect(n,a,32,16),i.fillStyle=`#fff1bd`,i.fillRect(n,a,31.5,15.5),i.fillStyle=[`#ffe2ad`,`#ffe9b7`,`#ffdead`,`#ffe3b0`][Math.floor(r()*4)],i.fillRect(n+.65,a+.8,30.85,14.7)}else{if(e===`skin`)for(let e=0;e<32;e++)for(let t=0;t<24;t++){let n=128/24*(t+e%2*.5),a=4*e;q(i,n,a,2.7,`#646464`),q(i,n,a-.6,1.8+r()*.8,`#ededed`)}for(let e=0;e<370;e++){let t=r()*128,n=r()*128,o=1+r()*(a?7:18),s=r()*(a?32:8);i.fillStyle=e%4?`rgba(21,31,25,.10)`:`rgba(255,255,255,.1)`;for(let e of[-128,0])for(let r of[-128,0])i.fillRect(t+e,n+r,o,s),i.fillRect(t+e,n+r,o*.4,s*1.5)}for(let e=0;e<740;e++){let t=r()*128,n=r()*128;i.fillStyle=e%5?`#222c2455`:`#fbfffb66`,i.fillRect(t,n,r()*2+1,r()*1.5+1)}}},t)}function cl(e){e.scale(.25,.25);let t=b(392);e.fillStyle=`#a2d455`,e.fillRect(0,0,512,512);for(let n=0;n<46;n++)q(e,t()*512,t()*512,9+t()*32,n%2?`#aada55`:`#96cf4d`);function n(t,n){let r=new Path2D(t);e.lineJoin=`round`;for(let t=0;t<n.length-1;t++)e.strokeStyle=n[t],e.lineWidth=9*(n.length-1-t),e.stroke(r);e.fillStyle=n.at(-1),e.fill(r)}n(`M88 526 C84 437 181 447 149 393 S91 325 160 292 C231 258 276 292 343 285 S433 362 345 386 C211 418 251 446 175 463 Q143 471 175 526Z`,[`#c5dc69`,`#e2dd79`,`#f4df8f`]);for(let n=0;n<640;n++){let r=t()*512,i=t()*512;e.fillStyle=n%2?`#f6efaf88`:`#618e392c`,e.fillRect(r,i,1+t()*6,1.6)}n(`M83 156 C72 132 94 99 145 104 C215 113 268 34 363 72 C476 114 444 221 374 212 C326 211 296 162 223 171 C141 186 98 197 83 156Z`,[`#87bd46`,`#f5d276`,`#fff4b7`,`#84e4c4`,`#34cdd1`,`#12b0bf`]),n(`M199 135 C228 119 304 70 360 102 S396 167 347 161 S294 115 221 142 Q171 151 199 135Z`,[`#0ca4b9`]);for(let n=0;n<53;n++){let r=112+t()*280,i=135-32*Math.sin((r-174)*.014)+(t()-.5)*45;e.fillStyle=n%3?`#66dfdd`:`#fafae2`,e.fillRect(r,i,t()*20+2,n%3?1.6:2.6)}for(let[n,r]of[[72,150],[201,85],[303,186],[412,95],[434,191],[233,57]])for(let i=0;i<5;i++){let i=n+(t()-.5)*38,a=r+(t()-.5)*24,o=t()*10+4;q(e,i+4,a+3,o,`#387b5577`),q(e,i,a,o,`#a2946a`),q(e,i-2,a-3,o*.87,`#e0c38b`),q(e,i-3,a-5,o*.63,`#ffde9b`)}}function ll(e){return rl(e?128:512,t=>{let n=b(392);if(t.fillStyle=`#808080`,t.fillRect(0,0,512,512),e)return cl(t);for(let e=0;e<100;e++)t.save(),t.translate(8+n()*496,8+n()*496),t.rotate(-.55+.95*n()),t.fillStyle=e%3?`#ababab`:`#545454`,t.fillRect(-4,0,5+n()*7,2.6),e%3==0&&t.fill(new Path2D(`M-3 1L-7 -5L0 -1L3 -6L4 1Z`)),e%4==0&&t.fillRect(-8,5,4,2),t.restore()},e)}var ul=`#0000ff`,dl=`#3d00ff`,eu=`#ff34ff`,Y=`#ff8aff`,X=`#ffffff`,tu=9.54,nu=1.45,ru=5,iu=[3,6,12,9],au=`
  vec3 waterSeed(vec2 cell) {
    vec3 h=fract(cell.xyx*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yxz+33.33);
    return fract((h.xxy+h.yzz)*h.zyx);
  }
  float shoal(vec2 at) {
    vec2 c=floor(at), q=fract(at);
    float s=q.x+q.y>1.?-1.:1.;
    if(s<0.) { c+=1.; q=1.-q; }
    return dot(vec3(1.-q.x-q.y,q),
      vec3(waterSeed(c).x,waterSeed(c+vec2(s,0.)).x,waterSeed(c+vec2(0.,s)).x))-.5;
  }
  float crest(vec2 q,float width,float height,float pixel) {
    float d=height-abs(q.y)-height*max(0.,abs(q.x)/width-.24)/.76;
    return clamp(.5+d/pixel,0.,1.)*clamp(width-abs(q.x)+.5,0.,1.);
  }
  float glints(vec2 p) {
    // Leave stretches of still water between short, broken reflections.
    vec2 size=vec2(37.,26.);
    vec2 at=p/size;
    at.y+=.43*floor(at.x);
    vec3 seed=waterSeed(floor(at));
    vec3 wind=waterSeed(floor(at)+13.);
    vec2 q=(fract(at)-.5)*size-(seed.xy-.5)*vec2(17.,13.);
    float pulse=sin(6.28*wind.y+time*(.8+seed.z));
    q.y+=.5*pulse+.18*(seed.x-.5)*q.x;
    float pixel=clamp(fwidth(p.y),.1,3.);
    float glint=crest(q,2.5+5.5*wind.x+.94*pulse,1.+.45*wind.z,pixel);
    if(wind.z>.93) glint=max(glint,crest(q.yx,4.6,.95,pixel*.5));
    if(wind.y>.5) glint+=.8*crest(q+vec2(12.*wind.z-6.,3.3),2.9,.88,pixel);
    if(wind.x>.72) glint+=.65*crest(q-vec2(4.7,3.),2.,.8,pixel);
    float shine=smoothstep(.06,.74,seed.z)*(.83+.17*pulse);
    return min(glint,1.)*shine;
  }
  vec3 lakeInk(vec2 p,float depth,float mark,float shelf,float wave) {
    // Broad patches in the basin, smaller cuts where the water is thin.
    vec2 w=p+5.*sin(.072*p.yx+.03*p)+1.5*cos(.21*p+.072*p.yx);
    vec2 a=mat2(.85,.53,-.53,.85)*w;
    float drift=shoal(vec2(w.x-.21*w.y,w.y+.31*w.x)/33.);
    float basin=1.35*shoal(a/75.)+.51*drift;
    float beach=1.22*drift+.48*shoal(a/13.);
    // Take the local waterline off the shelf, leaving a clear thread of
    // turquoise even down the middle of a single-square stream.
    float tide=shelf-.27*(mark-.24)*(1.-smoothstep(.08,.48,shelf));
    float level=max(.82*tide,tide+mix(.63*beach-.038,.54*basin,smoothstep(.46,.94,tide)));
    vec3 pool=level<.135 ? vec3(.65,.96,.805) :
              level<.36 ? vec3(.32,.9,.76) :
              level<.585 ? vec3(.12,.825,.77) :
              level<.865 ? vec3(.045,.75,.795) :
              level<1.15 ? vec3(.018,.68,.79) : vec3(.035,.60,.75);
    if(depth<.082*wave-.105*beach-.023) pool=vec3(.96,1.,.85);
    vec3 sand=depth<-.12-basin*.23 ? vec3(.99,.868,.583) : vec3(1.,.93,.68);
    vec3 colour=mix(sand,pool,clamp(.5+depth/max(.001,fwidth(depth)),0.,1.));
    return mix(colour,vec3(.95,1.,.912),glints(p)*smoothstep(.09,.34,tide));
  }
`,ou=e=>[[1,-1],[1,1],[-1,1],[-1,-1]].reduce((t,[n,r],i)=>t|(e(n,0)&&e(0,r)&&e(n,r)?1<<i:0),0),su=e=>[[0,-1],[1,0],[0,1],[-1,0]].reduce((t,[n,r],i)=>t|(e(n,r)?1<<i:0),0);function cu(e,t,n){let r=[0,0,0],i=[0,0,-12],a=[12,0,0],o=[12,0,-12];if(e.surface=u.water,t===15)return e.quad(X,r,i,o,a);let s=[4,0,-4],c=[11,0,-11];function l(t,n,i){t?(e.wash(Y,X,s,r,n,c),e.tri(X,n,o,c)):(e.tri(Y,r,n,s),e.wash(Y,X,s,n,i,c),e.tri(X,i,o,c))}l(t&1<<(n+3)%4,i,[11,0,-12]),l(t&1<<(n+1)%4,a,[12,0,-11])}function lu(e,t,n){let r=t(0),i=t(nu),a=t(ru);for(let t=1;t<r.length;t++)e.surface=u.bank,e.wash(ul,dl,r[t-1],r[t],i[t],i[t-1]),e.surface=u.water,e.wash(dl,eu,i[t-1],i[t],a[t],a[t-1]),e.wash(eu,Y,a[t-1],a[t],n[t],n[t-1])}function uu(e,t){let n=(e,n)=>Array.from({length:14},(r,i)=>{let a=i*y/26,o=e<0?1.01:.67*Math.sin(3*a+t),s=12+e*(tu-n)+Math.sin(2*a)**2*o;return[12-s*Math.cos(a),0,s*Math.sin(a)-12]}),r=n(0,0);for(let t of[-1,1])lu(e,e=>n(t,e),r)}function du(e,t,n,r){let i=t&1<<n,a=t&1<<(n+1)%4,o=e=>9.92+1.82*Math.sin(r+e%4*y/2+1.49),s=o(n+1),c=o(n),l=e=>Array.from({length:6},(t,o)=>{let l=o/5,u=l*y/2;if(i&&a){let t=Math.sin(2*u)**2,n=e===null?12+1.3*t:2.460000000000001+e+(1.7*(e/ru)**3-.33)*t;return[12-n*Math.cos(u),0,n*Math.sin(u)-12]}if(i||a){let t=i?1-l:l,a=((i?s:c)-tu)*(1-t*t*(3-2*t)),o=Math.sin(y*t)**2*(1.17*Math.cos(r+n)+.58*Math.sin(2*y*t+r)),u=e===null?1.4*(1-t*t):Math.min(11.85,tu+a+o*(1-.85*(e/ru)**2))-e;return i?[u,0,-12*t]:[12*t,0,-u]}if(e===null)return[1.4*Math.sin(u),0,-1.4*Math.cos(u)];let d=e+Math.sin(2*u)**2*(.78+.21*Math.cos(r+3*n));return[(s-d)*Math.sin(u),0,-(c-d)*Math.cos(u)]}),u=l(null);lu(e,l,u);for(let t=1;t<u.length;t++)e.tri(Y,[0,0,0],u[t],u[t-1])}function ed(e,t){let n=t&15,r=(t>>>4&7)*1.67,i=t>>>7,a=i?-1:iu.indexOf(n);if(a>=0)return e.at([0,0,0],-a*y/2,()=>uu(e,r+a));for(let t=0;t<4;t++)e.at([0,0,0],-t*y/2,()=>{i&1<<t?cu(e,i,t):du(e,n,t,r)})}var td=7.5,Z=e=>e.toFixed(4),Q=e=>`vec4(${e.box.map(Z).join(`,`)}),vec2(${e.bare.map(Z).join(`,`)})`,nd=`vec3(${[16,8,0].map(e=>Z((nt.colour>>e&255)/255)).join(`,`)})`,rd=new Map;function id(e){let t=rd.get(e);return t||(t=od(e===`breach`),rd.set(e,t)),t}var $=24,ad=`uniform vec4 holes[${$}];uniform float holeDeep[${$}];uniform int holeCount;
      float holeAt(vec2 p){for(int i=0;i<${$};i++){if(i>=holeCount)break;vec4 h=holes[i];if(p.x>h.x&&p.y>h.y&&p.x<h.z&&p.y<h.w)return holeDeep[i];}return 0.;}`;function od(e){let t=e?new ue:new ue(720,480),n=e?sl(`grass`,!0):new x(as(30,20,[]).data,256,256);n.generateMipmaps=!e,n.magFilter=le,n.minFilter=e?ae:de,n.wrapS=n.wrapT=tt,n.needsUpdate=!0;let r,i=new ue,a=(e,t)=>void i.set(e,t),o={sheet:ol(e),pen:ll(e),lawn:n,paving:sl(`path`,e),...e?{patina:sl(`wall`,!0),scales:sl(`skin`,!0)}:{}},s=new ue(320,180),c=Array.from({length:16},()=>new T(0,0,0,0)),l=c.map(()=>new T),d=c.map(()=>new T),h=new ce(1,1,1),v=new ce(-.49,.55,.71).normalize(),y=structuredClone(oo),b={dp:{value:y},falloff:{value:l},tint:{value:d},lampCount:{value:0},deckCount:{value:0},deckY:{value:0},arcOn:{value:0},lamps:{value:c},time:{value:0},viewport:{value:s},...e?{}:{wind:{value:0}}},ee={value:!0},te=`
          attribute float of;
          uniform highp sampler2D places;
          mat4 placeOf(){
            int which=int(of+.5);
            ivec2 its=ivec2((which%64)*4,which/64);
            return mat4(texelFetch(places,its,0),texelFetch(places,its+ivec2(1,0),0),texelFetch(places,its+ivec2(2,0),0),texelFetch(places,its+ivec2(3,0),0));
          }`,C={holes:{value:Array.from({length:$},()=>new T)},holeDeep:{value:new Float32Array($)},holeCount:{value:0}},w=new re({side:2,defines:{...e?{NIGHT:1}:{}},uniforms:{...e?{}:C,...Object.fromEntries(Object.entries(o).map(([e,t])=>[e,{value:t}])),sun:{value:v},wash:{value:h},site:{value:t},origin:{value:i},printInk:ee,...b},vertexShader:`
      attribute vec4 paint, pelt;
      varying vec4 ink, wear;
      varying vec3 world, norm, local;
      varying vec2 st, printUV;
      #ifdef NIGHT
      varying float stands;
      #endif
      uniform vec2 viewport;
      ${p}
      #ifdef MOVES
      ${te}
      #endif
      #ifndef NIGHT
      attribute vec2 sway;
      uniform float time, wind;
      uniform vec2 origin;
      #endif
      void main() {
        mat4 transform=modelMatrix;
        #ifdef MOVES
          transform*=placeOf();
        #endif
        #ifdef USE_INSTANCING
          transform*=instanceMatrix;
        #endif
        world=(transform*vec4(position,1.)).xyz;
        #ifndef NIGHT
          // Each plant to a beat of its own, by where on the island it stands, and all of them more and less as a gust goes over. Its shadow lies still.
          if(sway.x*wind>0.) {
            vec2 root=transform[3].xz+origin;
            float beat=sway.y+dot(root,vec2(.37,.59)), gust=.62+.38*sin(.43*time+dot(world.xz+origin,vec2(.016,-.023)));
            world.xz+=vec2(.8,-.6)*wind*gust*sway.x*length(transform[0].xyz)*(sin(1.25*time+beat)+.42*sin(2.9*time+1.7*beat));
          }
        #endif
        #ifdef NIGHT
          if(paint.w==${u.apron}.) {
            world=(transform*vec4(position.x*9.,position.y,position.z*9.5,1.)).xyz;
          }
          // The island is one 640 m quad. Clip its corners to the local
          // square before projection. Clipping the huge triangles in NDC
          // can otherwise put the turf on top of raised paving at eye height.
          if(paint.w==${u.lawn}.) world.xz=clamp(world.xz,cameraPosition.xz-40.,cameraPosition.xz+40.);
          // Keep one printed pixel of shaft below the opal at 200 m.
          if(paint.w==${u.mast}. && position.y<25.) {
            vec2 offset=world.xz-transform[3].xz;
            float size=max(.001,length(offset));
            float radius=.0038*length(cameraPosition-world);
            world.xz+=offset*max(0.,radius/size-1.);
          }
          // Walkable undergrowth folds under the approaching player. Work
          // per vertex in world metres so a leaf can bend while its stem
          // stays put, including on instanced or scaled clumps.
          if(paint.w==${u.brush}. || paint.w==${u.garden}. || paint.w==${u.sedge}.) {
            // Pen gardens share the plan's surveyed vertices. Fold them
            // below the waist before applying the usual response to a step.
            if(paint.w==${u.garden}.) world.y=mix(transform[3].y,world.y,.33);
            vec2 offset=world.xz-cameraPosition.xz;
            if(paint.w==${u.sedge}.) {
              // 2026-12-23: pressed flat, a fern was a floor of paper shards ("bushes that become big flat paper shards when I am
              // close"). It leans away from you and stays a fern, and nothing of it comes nearer your eye than an arm bent.
              float away=length(offset), height=world.y-uv.x;
              float bends=1.-smoothstep(.45,1.7,away);
              world.y-=height*.42*bends;
              world.xz+=offset/max(.05,away)*min(1.,height*1.6)*max(.34*bends,.62-away);
              if(uv.y<2. && abs(uv.y-1.)>.001) {
                // A reed's blade: half a dot of the picture to each side at the least, square to the look.
                float says=uv.y*16., turn=floor(says)*${Z(Math.PI/32)}, side=fract(says)>.5 ? 1. : -1.;
                vec2 right=vec2(-offset.y,offset.x)/max(.05,away);
                side*=dot(vec2(cos(turn),sin(turn)),right)<0. ? -1. : 1.;
                world.xz+=right*side*max(0.,.58*away*2./(projectionMatrix[1][1]*viewport.y)-.008);
              }
            } else {
            float yieldToStep=1.-smoothstep(.78,2.18,length(offset));
            float height=world.y-transform[3].y;
            world.y-=height*.87*yieldToStep;
            world.xz+=offset*min(1.,height)*.46*yieldToStep;
            }
          }
        #endif
        norm=normalize(mat3(transform)*normal);
        ink=paint; wear=pelt;
        #ifdef USE_INSTANCING_COLOR
          if(paint.w==13.) ink.rgb=instanceColor;
          if(paint.w==${u.display}. || paint.w==${u.flushed}.)
            ink.w=instanceColor.r>0.5 ? ${u.flushed}. : ${u.display}.;
        #endif
        local=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        #ifdef NIGHT
          // How far off the thing itself stands: its foot, for what lies about it no farther than a tree's crown; else this corner.
          stands=distance(world.xz,transform[3].xz)<${Z(td)} ? -(viewMatrix*vec4(transform[3].xyz,1.)).z : gl_Position.w;
        #endif
        #ifndef NIGHT
          // Expand the separation of the flat colours in depth only. These
          // still sit between the recessed lawn and the ink at grade.
          if (paint.w==${u.paddock}.)
            gl_Position.z-=max(0.,.139-6.*(world.y-transform[3].y))*projectionMatrix[2][2];
          // The enamel plate sits across the lintel. Read it upright from any
          // of the four gate orientations, growing only at map distance.
          if (paint.w==${u.gateSign}. || paint.w==${u.number}.) {
            vec4 foot=viewMatrix*transform*vec4(0.,3.1,0.,1.);
            float scale=clamp(.0095/projectionMatrix[1][1],1.,2.6);
            foot.xy+=vec2(position.x,position.y-3.1)*scale;
            foot.z+=4.6+position.z; // relief on the painted day plaques
            gl_Position=projectionMatrix*foot;
          }
        #endif
        // Walked scenes can lay paths and paddocks at the same grade as the meadow.
        if(paint.w==2.) {
          #ifdef NIGHT
            gl_Position.z+=.00006*gl_Position.w;
          #else
            // The plan spans kilometres in depth. A centimetre between the
            // lawn and a fan of smaller tiles can vanish at raster precision.
            // Recess only the lawn in view depth, leaving screen XY alone.
            gl_Position.z-=.19*projectionMatrix[2][2];
          #endif
        }
        st=uv;printUV=uv;
        #ifdef NIGHT
          // A fern's leaf (Cut.frond): how far along its rib, and how far off it; whole (a reed) below -1.
          if(paint.w==${u.sedge}.) { float off=floor(uv.y*.5); printUV=vec2(uv.y-2.*off,(off-101.)*.01); }
        #endif
        ${_}
        #ifdef NIGHT
          if(paint.w==${u.apron}.) local.y=length(cameraPosition.xz-transform[3].xz);
          if(paint.w==16.) {
            gl_Position=vec4(position.xy,1.,1.);
            vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
            world=cameraPosition+ray*mat3(viewMatrix)*38.;
          }
          // Reserve the last sliver of depth for lit buildings. The new
          // z/w increases with range so nearer walls still hide farther ones.
          if(paint.w==${u.frontage}. || paint.w==${u.apron}.) {
            // R226: while both are drawn, the painting lies over the building's own sills and eaves, 0.9 m out.
            if(paint.w==${u.frontage}.) gl_Position.z-=${Z(1.8*N.near*N.far/(N.far-N.near))}/max(1.,gl_Position.w);
            gl_Position.z=min(gl_Position.z,gl_Position.w-.0075);
          }
          // Behind a mast and before the sky, over the house itself while both are drawn.
          if(paint.w==${u.skyline}.) gl_Position.z=min(gl_Position.z-.002*gl_Position.w,gl_Position.w-.0042);
          if(paint.w==${u.farland}.) gl_Position.z=min(gl_Position.z,gl_Position.w-.0042);
          if((paint.w>=${u.wicket}. && paint.w<=${u.beaconWhite}.) || abs(fract(paint.w)-${f})<.02) {
            // Keep perspective and depth tests against nearer walls. Compress
            // only the last metre and beyond, preserving order within the mast.
            gl_Position.z=min(gl_Position.z,gl_Position.w-.005);
          }
          ${ua}
          ${li}
          ${rr}
          // The pad's illuminated fascia crosses the cut on the approach.
          // Keep real XY perspective and let every nearer surface cover it.
          if(paint.w==${u.runwaySign}.) {
            // The wide backing crosses the far plane before its lettering.
            // Recess it as the vertices flatten to keep the letters on top.
            bool backing=paint.r<.1;
            if(backing) gl_Position.z+=.00065*gl_Position.w*smoothstep(20.,32.,gl_Position.w);
            gl_Position.z=min(gl_Position.z,(backing?.99999:.99998)*gl_Position.w);
          }
          // The water and bank stay at grade over the full meadow at grazing angles.
          if(paint.w==${u.water}. || paint.w==${u.bank}.) gl_Position.z-=.0095;
          else if(gl_Position.w>${N.snap.beyondMetres} && paint.w!=2. && paint.w!=3. && paint.w!=${u.stone}. && paint.w!=14. && paint.w!=${u.socket}. && paint.w!=${u.track}. && paint.w!=${u.kerb}. && paint.w!=${u.paving}. && paint.w!=${u.land}.) {
            vec2 grid=viewport*${N.snap.perPixel/2}.;
            gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)/grid*gl_Position.w;
          }
          // Interpolate a second copy of the print in screen space.
          st*=gl_Position.w;
        #endif
      }`,fragmentShader:`
      varying vec4 ink, wear;
      varying vec3 world,norm,local;
      varying vec2 st, printUV;
      uniform sampler2D sheet,lawn,paving,pen;
      uniform vec3 sun;
      #ifndef NIGHT
      uniform float time;
      uniform vec3 wash;
      #endif
      ${g}
      ${ss}
      #ifndef NIGHT
      ${au}
      #endif
      #ifdef NIGHT
      uniform sampler2D patina,scales;
      ${uo}
      ${da}
      ${ui}
      uniform bool printInk;
      // A plate's own marks lie in boxes of it (weathering.ts MARKS), each with a bare place of the same courses 'bare' texels off. A square of the ground or
      // the wall has one of them, or as a rule none (R369; far-5, 483 and 490: "the claw marks on every second slab are one picture repeated: cheap").
      vec3 markedOnce(sampler2D plate, vec2 uv, vec4 a, vec2 bareA, vec4 b, vec2 bareB, vec4 c, vec2 bareC, vec3 upTo) {
        vec2 cell=floor(uv), q=fract(uv), px=vec2(q.x,1.-q.y)*128.;
        float has=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
        vec2 bare=vec2(0.);
        if(all(greaterThanEqual(px,a.xy)) && all(lessThan(px,a.zw)) && has>=upTo.x) bare=bareA;
        if(all(greaterThanEqual(px,b.xy)) && all(lessThan(px,b.zw)) && (has<upTo.x || has>=upTo.y)) bare=bareB;
        if(all(greaterThanEqual(px,c.xy)) && all(lessThan(px,c.zw)) && (has<upTo.y || has>=upTo.z)) bare=bareC;
        return texture2D(plate,uv+vec2(bare.x,-bare.y)/128.).rgb;
      }
      vec3 pavingAt(vec2 at) { return markedOnce(paving,at/6.,${Q(K.paving[0])},${Q(K.paving[1])},${Q(K.paving[2])},vec3(.13,.24,.34)); }
      // One leaf a square of 'p', pointed at both ends and turned as it likes: how far 'p' lies off its rib, or -1 beside it.
      float leafOver(vec2 p, float layer, out vec3 r) {
        vec2 cell=floor(p), q=fract(p)-.5;
        r=fract(sin(vec3(dot(cell,vec2(12.98,78.2)),dot(cell,vec2(39.3,11.1)),dot(cell,vec2(73.1,52.2)))+layer*7.7)*43758.5);
        float a=6.283*r.x, c=cos(a), s=sin(a);
        vec2 d=vec2(c*q.x+s*q.y,c*q.y-s*q.x);
        return .23*(1.-4.6*d.x*d.x)>abs(d.y) ? abs(d.y) : -1.;
      }
      // How far the air has a thing that stands past the last of what is drawn (illumination.ts SAYS).
      float inAir=0.;
      varying float stands;
      bool thing=false;
      void outputInk(vec3 colour, float edge, float gradient) {
        #ifdef STAYS
        // What has its own far shape behind it (town.ts): the last pass takes none of it into the air.
        if (printInk) gl_FragColor=vec4(screen(colour*edge,gradient),${ao.far});
        #else
        // A thing goes into the air as one, by where it stands: each dot by its own distance, a palm came out of the dark as scraps of leaf before its trunk (outside look at 336, row 4). The ground goes by the dot (dark.ts).
        float metres=1./gl_FragCoord.w, gone=metres>dp.fog.far+8.2 ? inAir : smoothstep(17.,33.,stands);
        if (printInk) gl_FragColor=vec4(screen(colour*edge,gradient),metres>dp.fog.far+8.2 || (thing && metres>15.) ? mix(${ao.far},${ao.lost},gone) : 1.);
        #endif
        else {
          gl_FragColor=sRGBTransferEOTF(vec4(colour,1.));
          #include <colorspace_fragment>
        }
      }
      #endif
      #ifndef NIGHT
      ${ad}
      #endif
      void main(){
        int kind=int(ink.w+.5);
        #ifndef NIGHT
          // The lawn over a sunk pen, a wood's floor there, and the island's own land under both (areas/land.ts LOW): not what stands or walks in it.
          if(holeCount>0 && abs(norm.y)>.9 && world.y<.12 && ((world.y>-.5 && (kind==2 || kind==${u.glade})) || (kind==0 && abs(world.y+1.4)<.02)) && holeAt(world.xz)>0.) discard;
        #endif
        bool kerb=kind==${u.kerb}, pavingStrip=kind==${u.paving};
        if(pavingStrip) kind=3;
        bool cornerStone=kind==${u.stone};
        if(cornerStone) kind=3;
        vec3 base=ink.rgb;
        vec3 n=gl_FrontFacing?norm:-norm;
        vec2 coord=st;
        #ifdef NIGHT
          coord=mix(printUV,coord*gl_FragCoord.w,.32);
        #endif
        if(kind==1 || kind==7 || kind==12){
          if (!gl_FrontFacing && ink.r<0.) coord.x=-ink.r-coord.x;
          vec4 decal=texture2D(sheet,coord);
          if(decal.a<.47)discard;
          base=decal.rgb;
        }
        if(kind==${u.paddock}) {
          #ifdef NIGHT
            if(ink.r==0.) base=texture2D(pen,printUV).rgb;
            else base*=.67+.48*texture2D(lawn,world.xz/12.).g;
          #else
            base+=.38*(texture2D(pen,world.xz/24.).r-.502);
          #endif
        }
        #ifdef NIGHT
        if(kind==${u.sedge} && printUV.y>-1.005) {
          // Leaflets either side of the rib, each running to a point; far off, where one is less than a pixel, the leaf is whole.
          float off=abs(printUV.y), run=printUV.x*19.-off*1.1, tooth=abs(fract(run)-.5)*2.;
          if(fwidth(run)<.8 && off>.1 && tooth>1.02-off*off*.95) discard;
          base*=(.72+.5*(1.-tooth))*(off<.09?1.35:1.);
        }
        if(kind==${u.leafage}) {
          // Small leaves lying every way, each at its own angle to the light, over what is a flat clipped face: up close a hedge was a
          // dark board ("big black boxes", 2026-12-23). Where one is less than a pixel it is its own mean tone.
          vec3 faces=abs(n);
          vec2 at=(faces.y>.7?world.xz:vec2(faces.x>faces.z?world.z:world.x,world.y))*13.;
          float near=1.-smoothstep(.3,.9,max(fwidth(at.x),fwidth(at.y)));
          vec3 r, tilt=vec3(.5);
          float tone=.5;
          for(int k=0;k<3;k++) {
            // Each layer turned on the last, or the squares show in rows.
            at=mat2(.75,.51,-.51,.75)*at+vec2(.37,.61);
            float rib=leafOver(at,float(k),r);
            if(rib<0.) continue;
            tilt=r;
            tone=(.74+.5*r.z)*(.8+.2*smoothstep(.0,.05,rib));
          }
          base*=mix(.82,tone,near);
          n=normalize(n+near*1.1*(tilt-.5));
        }
        #endif
        if(kind==2 || kind==${u.glade} || kind==${u.summit} || kind==${u.slope}) {
          #ifdef NIGHT
            // Over land with height the ground has its marks from the last pass (src/game/horror/underfoot.ts), and here only the lawn's own mean colour: one picture laid from above every 12 m was a stretched smear on every slope.
            if(site.x>0.) base=ground(world.xz)*(.48+.64*texture2D(lawn,world.xz/12.).g);
            else if(kind==2) base=vec3(.520,.602,.318);
          #else
            base=ground(world.xz);
            // Keep the same soil and stamps on the crest, with a step
            // in value so its far edge reads against the flat behind it.
            if(kind==${u.summit} || kind==${u.slope}) {
              if(n.y>.92) base+=vec3(.061,.086,.057);
              else if(dot(n,sun)>.27) base+=vec3(.024,.041,.031);
              else base*=vec3(.88,.82,.86);
            }
          #endif
        }
        if(kind==${u.water} || kind==${u.bank} || kind==${u.moat}) {
          // Long crests across the view, broken up along their length. By day they lie by the island's metres: a pool keeps its shore, whichever zone's corner the scene is laid from.
          #ifdef NIGHT
            vec2 lies=world.xz;
          #else
            vec2 lies=world.xz+origin;
          #endif
          vec2 p=vec2(lies.x-lies.y,lies.x+lies.y);
          float curl=sin(.93*p.y-.61*time+.72*sin(.38*p.x+.37*time)+.93*cos(.23*p.y));
          float wave=curl+.54*sin(.64*p.x+.33*p.y+.53*time)+.32*sin(2.3*p.y-.17*p.x-.91*time);
          float flash=smoothstep(1.12,1.68,wave+.32*sin(.27*p.y+.41*p.x));
          bool channel=kind==${u.moat};
          // Let the sandbar continue through cell boundaries. A slow change
          // of width and a cross-current displace the waterline along each
          // bank. The deepest channel is never uncovered.
          float bar=.5+.32*sin(.084*lies.x+.13*lies.y)+.18*cos(.163*lies.x-.091*lies.y);
          float mark=.18+.42*bar;
          float depth=channel?1.:base.r+.017*wave-mark;
          #ifdef NIGHT
            if(!channel) {
              base=mix(vec3(.95,.77,.42),vec3(.11,.67,.67),smoothstep(-.04,.04,depth));
              base+=.26*(1.-smoothstep(.0,.052,abs(depth)));
              base*=1.-.63*smoothstep(0.,.69,depth);
            }
            base+=.32*flash*smoothstep(0.,.25,depth);
          #else
            if(!channel) base=lakeInk(p,depth,mark,ink.g,wave);
            else base+=(.025*wave+.39*flash)*vec3(1.,.64,.51);
          #endif
        }
        #ifdef NIGHT
        if(kind==3) base=pavingAt(world.xz);
        #else
        if(kind==3) base=texture2D(paving,world.xz/6.).rgb;
        #endif
        if(cornerStone) base=ink.rgb*min(1.16,.24+1.02*dot(base,vec3(.299,.587,.114)));
        // An animal of its own (bodies/markings.ts): its markings, its red throat, its pale belly.
        int worn=int(wear.w+.5);
        #ifdef NIGHT
          if(peltSkin(worn).a>0.) base=.6*peltSkin(worn).rgb;
          else if(worn==${m.shines}) base=vec3(.8,1.,.8);
          else if(worn>0) base*=mix(1.,.24,peltMark(wear.xyz,worn));
        #endif
        #ifndef NIGHT
          if(peltSkin(worn).a>0.) base=peltSkin(worn).rgb;
          else if(worn==${m.shines}) base=mix(vec3(.62,1.,.74)/wash,vec3(.78,1.,.87),smoothstep(.55,.95,wash.r));
          else if(worn>0) base=mix(base,peltDark(base),peltMark(wear.xyz,worn));
          if(kind==${u.evening}) base=mix(vec3(1.,.83,.46)/wash,base,smoothstep(.62,.97,wash.b));
          if(kind==${u.flushed}) base=vec3(1.,.09,.03)*(.8+.2*base.g);
          if(kind==${u.mound}) {
            // Level with the lawn it is the lawn; from there to either side by how it lies to the sun.
            float s=dot(n,sun)-.538;
            base=ground(world.xz)*(s>0. ? mix(vec3(1.),vec3(1.21,1.16,1.03),min(1.,s/.4)) : mix(vec3(1.),vec3(.5,.62,.68),min(1.,-s/.84)));
          }
          if(kind==${u.bankside}) {
            float s=dot(normalize(n),sun)-.538;
            base=ground(world.xz)*(s>.13 ? vec3(1.09,1.065,.99) : s>-.12 ? vec3(1.) : s>-.27 ? vec3(.89,.945,.95) : vec3(.79,.885,.9));
          }
          if(kind==${u.shade}) {
            base=mix(ground(world.xz),vec3(.025,.235,.265),.34);
          }
          if(kind==${u.shore}) {
            base=ink.r>.29 ? vec3(.99,.868,.583) : ground(world.xz);
          }
          if(kind==${u.pond}) {
            // A pen's pool and a garden's have the lake's light on them, closer together, and none on their shallows.
            vec2 lies=world.xz+origin;
            base=mix(base,vec3(.95,1.,.912),glints(1.7*vec2(lies.x-lies.y,lies.x+lies.y))*(1.-smoothstep(.12,.4,base.r)));
          }
          if(kind==${u.lagoon}) {
            // Running light on broad shallows and the far reef.
            vec2 lies=world.xz+origin, p=vec2(lies.x-lies.y,lies.x+lies.y);
            float swell=sin(.029*p.y+.74*sin(.032*p.x))+.62*cos(.017*p.x-.014*p.y);
            float reef=sin(.051*p.y+.072*p.x)+.63*sin(.083*p.y-.054*p.x)+.41*cos(.123*p.y+.073*p.x);
            float fleck=sin(.57*p.y-.55*time+.83*sin(.15*p.x)+reef)+.61*cos(.129*p.x+.24*p.y+.32*time+1.4*swell);
            float white=smoothstep(1.41,1.75,fleck+.29*cos(.33*p.y+.034*p.x));
            base+=vec3(.057,.054,.021)*swell+vec3(.43,.32,.21)*white;
            base+=vec3(.016,.072,.032)*smoothstep(.66,1.94,reef);
          }
          vec3 tint=n.y>.77 ? vec3(1.) : dot(n,sun)>.24 ?
            vec3(.99,.98,.95) : vec3(.77,.84,.89);
          gl_FragColor=vec4(base*((kind==1||kind==7||kind==5||kind==12||kind==${u.evening}||kind==${u.slope}||kind==${u.mound}||kind==${u.bankside}||kind==${u.gateSign})?vec3(1.):tint),1.);
        #else
          vec3 ray=world-cameraPosition;
          float distanceToEye=length(ray);
          vec3 eye=normalize(ray);
          float fog=fogAmount(distanceToEye);
          // R226 (FAR_FRONT): a station's own walls (a quarter over their kind) cut the fog out to where its far painting takes over.
          if(abs(fract(ink.w)-.25)<.1) fog*=1.-${Z(1-j.hutFog)}*smoothstep(${Z(j.clearFrom)},${Z(j.clearBy)},distanceToEye);
          // A narrow bank above the ground, with the zenith kept completely black.
          vec3 haze=dp.fog.colour;
          // The land stands dark against the lit air also where it rises over the horizon, as it lies under it (2026-12-25: huts and tanks past the fog hung in the air wherever their ground was a bank).
          bool farland=kind==${u.farland};
          if(farland && distanceToEye<dp.fog.far-1.5) discard;
          if(!dp.interior && (farland || kind==2 || kind==3 || kind==${u.land})) haze+=horizon(eye,time)*farGround(distanceToEye);
          else if(kind==16 || distanceToEye>dp.fog.near) haze+=air(eye,time);
          // R279: a house's own faces (built.house, two fifths over their kind) go black in the fog, as its outline is that takes over from them.
          float gone=smoothstep(95.,210.,distanceToEye);
          if(kind==${u.skyline} || abs(fract(ink.w)-.4)<.05) haze*=mix(.24*smoothstep(25.,40.,distanceToEye),1.,gone);
          else if(kind!=16) haze*=1.-dp.roofed;
          if(abs(fract(ink.w)-${f})<.02) haze=mix(vec3(.05,.063,.067),haze,smoothstep(43.,56.,distanceToEye));
          if(kind==${u.skyline}) {
            // R279: a heart is known by its shape: what is left of a house in the fog is where the lit air stops.
            // It takes over from the house itself where that is all but black, and comes out of the black as the air comes between.
            if(distanceToEye<25.) discard;
            inAir=gone;
            outputInk(haze,1.,gone);
            return;
          }
          if(kind>=${u.wicket} && kind<=${u.beaconWhite}) {
            bool gate=kind==${u.wicket};
            float fade=gate?smoothstep(43.,56.,distanceToEye):smoothstep(215.,245.,distanceToEye);
            if(fade>=1.) discard;
            float sunward=.68+.32*max(0.,dot(n,normalize(dp.toward)));
            float sky=gate?.87:mix(.66,.47,smoothstep(15.,100.,distanceToEye));
            vec3 coat=kind==${u.beaconWhite}?base:base*sunward*sky;
            // The bars of a tall mark hung in the sky where its posts were thinner than a point of the picture (R416): they go sooner.
            inAir=gate?max(fade,.8*smoothstep(33.,50.,distanceToEye)):fade;
            outputInk(mix(coat,haze,fade),1.,fade);
            return;
          }
          if(kind==${u.breath}) {
            // Modulate the portrait itself so mist cannot leak over the steel.
            vec2 pane=vec2(-local.x,.6-local.z)/.34;
            float grain=texture2D(patina,pane*.41).r;
            float plume=length((pane-vec2(.63,-.28))*vec2(.89,1.26));
            float fogged=1.-smoothstep(.19,.66,plume+.16*grain-.13*sin(time*2.513));
            float rim=smoothstep(.65,1.,length(pane));
            vec3 skin=base*(.93+.15*grain-.38*rim);
            outputInk(mix(skin,vec3(.79,.87,.82),fogged*(.52+.26*grain)),1.,0.);
            return;
          }
          ${ir}
          if(kind==${u.wayOut}) {
            if(!gl_FrontFacing) discard;
            float fade=smoothstep(275.,320.,distanceToEye);
            vec3 face=signInk(printUV,ink.rgb);
            inAir=fade;
            outputInk(mix(face,haze,fade+.08*fog*(1.-fade)),1.,fade);
            return;
          }
          if(kind==${u.frontage} || kind==${u.apron}) {
            if(!gl_FrontFacing) discard;
            // Drawn over the near building by "fades", which mixes the two: let through a pixel at a time it was a screen of dots
            // for eleven metres of the walk (2026-12-23).
            float over=kind==${u.frontage}?smoothstep(${Z(j.fromMetres)},${Z(j.toMetres)},distanceToEye):1.;
            if(over<=0.) discard;
            float fade=smoothstep(255.,304.,distanceToEye);
            if(kind==${u.apron}) {
              float r=length(local.xz);
              if(r>=1. || distanceToEye>80.) discard;
              float light=(1.-smoothstep(.25,1.,r))*(1.-smoothstep(42.,80.,distanceToEye))
                          *smoothstep(18.,34.,local.y);
              vec3 pavingStone=pavingAt(world.xz);
              vec3 ground=mix(pavingStone*.05,haze,fog*smoothstep(22.,34.,distanceToEye));
              outputInk(mix(ground,base*(.5+.46*pavingStone),light),1.,light);
              return;
            }
            if(printUV.x>0.) {
              vec4 face=frontage(printUV,distanceToEye,dot(n,-eye));
              if(face.a<.5) discard;
              base=face.rgb;
            }
            vec2 spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
            float air=.12*smoothstep(55.,260.,distanceToEye);
            float near=smoothstep(22.,44.,distanceToEye);
            base*=mix(.73,1.,near);
            outputInk(mix(mix(base*vignette(spot),haze,air),haze,fade),1.,fade);
            gl_FragColor.a=over;
            return;
          }
          if(kind==${u.runwaySign}) {
            if(!gl_FrontFacing || distanceToEye>92.) discard;
            float range=smoothstep(70.,92.,distanceToEye);
            float wear=texture2D(patina,vec2(local.x+local.z,-world.y)/4.).r;
            vec3 glass=base*(.74+.29*wear)*(.64+.36*smoothstep(9.,36.,distanceToEye));
            inAir=range;
            outputInk(mix(glass,haze,range),1.,range);
            return;
          }
          // At the last bay, the post is less than a pixel wide. Leave a
          // dark cut in the mist right up to the camera's far plane.
          bool timber=kind==${u.bankRail};
          thing=kind!=2 && kind!=3 && kind!=${u.land} && kind!=${u.stone} && kind!=${u.paddock} && kind!=${u.paving} && kind!=${u.kerb} && kind!=${u.water} && kind!=${u.bank} && kind!=${u.moat} && kind!=${u.brook} && kind!=${u.pond} && kind!=${u.lip} && kind!=4 && abs(stands*gl_FragCoord.w-1.)<.5;
          if(timber && distanceToEye>=dp.fog.far) {
            outputInk(haze,.12,0.); return;
          }
          if(kind==16 || farland || distanceToEye>=dp.fog.far) {
            int count=lightCount(world.y);
            for(int i=0;i<count;i++) {
              vec3 toLamp=lamps[i].xyz-cameraPosition;
              haze+=vapour(i,toLamp,dot(toLamp,toLamp),eye,0.,dp.fog.far);
            }
            // The land out there goes into it as it always did (farGround).
            if(farland) inAir=.85*smoothstep(${A.fromMetres.toFixed(1)},${A.toMetres.toFixed(1)},distanceToEye);
            outputInk(haze,1.,1.); return;
          }
          vec3 axis=abs(n);
          vec2 face=axis.y>.7?world.xz:vec2(axis.x>axis.z?world.z:world.x,-world.y);
          #ifdef LOOK_HELD
          // The seams and rivets of a painted wall, fast to the world, went over his hands and his guns as he walked (2026-12-31).
          float dirt=.8;
          #else
          // Each thing is worn by itself, told by its ink and its stuff: one crack ran straight on through lintel, sign and door, one stain through a wall and the cabinet before it (outside look at 336, row 6).
          face+=${N.wear.every.toFixed(1)}*fract(sin(vec2(dot(floor(ink.rgb*255.+.5),vec3(.1271,.3117,.0747)),dot(floor(ink.rgb*255.+.5),vec3(.2695,.1833,.4219)))+float(kind)*vec2(.731,.417))*437.585);
          float dirt=markedOnce(patina,face/${N.wear.every}.,${Q(K.enamel[0])},${Q(K.enamel[1])},vec4(0.),vec2(0.),vec3(.2,.38,.38)).r;
          // At touching distance even the middle of a flat panel can
          // cover the view. Pick out a smaller course of seams and rivets.
          if(!dp.interior && axis.y<.7 && distanceToEye<2.3 && kind!=15) {
            float cut=texture2D(patina,face/.94).r;
            dirt*=1.+(cut-.80)*(1.-smoothstep(.9,2.3,distanceToEye));
          }
          #endif
          bool pavingStone=kind==3;
          bool earth=kind==2||kind==${u.paddock}||kind==${u.land};
          bool water=kind==${u.pond}||kind==${u.water}||kind==${u.moat}||kind==${u.brook};
          if(pavingStone||earth||water||kind==${u.bank}) dirt=.74;
          // The sealed service side of the station. Repeat its wayfinding
          // shield between real seams, on both faces of the wall.
          if(kind==${u.security}) {
            // 534 (far-11, 2026-12-27: "the word SECURITY and its shield stand MIRRORED"): the wall's front as it was cut, and not as the hut stands: the huts are turned to their
            // ways since 2026-12-26, and by the world's normal the word ran backwards on every one that stood the other way round.
            vec3 own=cross(dFdx(local),dFdy(local));
            float x=abs(own.x)>abs(own.z)?-sign(own.x)*local.z:sign(own.z)*local.x;
            // The short gun rack has its own UV, one little badge per bay.
            vec2 uv=printUV.x>0.?vec2(printUV.x*3.-.115,(local.y-1.65)/.34+.5):
                                  vec2(x/1.28,(local.y-1.65)/.57+.5);
            if(printUV.x<0.) {
              uv=vec2((gl_FrontFacing?1.:-1.)*(printUV.x+.5)*2.25+.5,(printUV.y-.21)*3.+.5);
              // Wire inside the glass, dark edges where it meets the frame.
              base*=.87+.27*step(.085,fract(printUV.y*8.));
            }
            float band=abs(uv.y-.5);
            base=band<.54?vec3(.065,.26,.29):base;
            if(band<.5) {
              vec2 stamp=vec2((fract(uv.x)-.5)*1.55+.5,uv.y);
              float stencil=abs(stamp.x-.5)<.5?texture2D(patina,stamp).g:0.;
              base=mix(base,uv.y<.37?vec3(1.,.94,.72):vec3(.99,.69,.14),stencil);
              if(abs(fract(uv.x)-.5)>.475) base=vec3(.035);
            } else if(band<.6) base=vec3(.81,.52,.15);
          }
          if(kind==${u.shutter} || kind==${u.hatch}) {
            vec2 palm=vec2((local.x-.14)*2.1+.5,(local.y-1.96)*1.84+.5);
            if(kind==${u.hatch}) palm=vec2((local.x-.31)*2.5+.5,(local.y-1.52)*2.+.5);
            if(all(lessThan(abs(palm-.5),vec2(.5)))) {
              float hand=texture2D(patina,palm).b;
              base=mix(base,vec3(.21,.105,.057),hand);
            }
          }
          bool flush=kind==${u.flushed};
          bool fold=kind==${u.flank}||kind==${u.joint};
          bool animal=kind==4||kind==${u.display}||flush||fold;
          if(animal)dirt=.58+.25*texture2D(scales,(local.zy+local.x*vec2(.63,.37))/2.8).r;
          if(fold && distanceToEye<4.) {
            // A dark valley followed by a taut pale lip. Wrap across the
            // rotating joint, run down and back across the ribs. Coordinates
            // are those of the cut, so the folds travel with an instanced leg.
            float wave=local.z+.32*local.x;
            float rib=local.z+.29*local.y+.13*sin(2.8*local.y+local.z)+.09*abs(local.x);
            float joint=local.y+.08*cos(3.2*wave)+.05*local.x;
            float u=kind==${u.flank}?rib*1.48:joint*3.13;
            float line=fract(u+.06*sin(3.2*u));
            float ridge=smoothstep(.09,.13,line)*(1.-smoothstep(.14,.28,line));
            float valley=1.-smoothstep(.04,.11,line);
            float ends=.78+.22*cos(3.*(kind==${u.flank}?local.y:wave)+floor(u));
            dirt*=1.+(.46*ridge-.6*valley)*ends*(1.-smoothstep(2.,4.,distanceToEye));
          }
          if(kind==10)dirt=.9;
          float stock=luma(base)*(${N.wear.base}+${N.wear.dirt}*dirt);

          // Full strips can overlap at junctions. A lighter value leaves no stripe across the exit.
          // Lift only the upward face at a walking angle. Keep close-ups and tunnel walls unchanged.
          float guide=pavingStrip && n.y>.77 ? smoothstep(-.5,-.18,eye.y) : 0.;
          stock*=1.+.08*guide;
          float scarlet=smoothstep(.40,.62,base.r-max(base.g,base.b));
          if(animal||kind==10)scarlet=0.;
          if(kind==3||kind==2)scarlet=0.;
          float wet=pavingStone?(.11+.89*smoothstep(-.12,.01,base.b-base.r)):0.;
          float light;
          vec3 bounce, shine, glow;
          vec2 spot;
          // R265: in the rain nothing shines of itself but what is lit: the paints that by today's night give back more than falls on
          // them (so that they are found in the dark) give back a share of that.
          float dull=dp.rain.film>0. ? .38 : 1.;
          bool lip=kind==${u.lip};
          float reflective=timber ? .68*dull : kerb||lip ? .95 : kind==${u.track} ? .34 : .16*guide;
          illuminate(world,n,eye,distanceToEye,wet>.01?wet:0.,kind,reflective,light,bounce,shine,glow,spot);
          // Baked pool from the emergency strips, shared across the seam
          // at dome Z +8 / tunnel Z -12. No extra far light or lamp slot.
          if(kind==${u.threshold}||kind==${u.tunnelFloor}) {
            float z=kind==${u.tunnelFloor} ? local.z+20. : local.z;
            vec2 d=vec2(local.x*.83,(z-8.)*.35);
            light+=2.1*exp(-dot(d,d));
          }
          bool wall=kind==${u.cladding}||kind==${u.lab}||kind==${u.dome};
          bool rail=kind==${u.rail}, wire=kind==${u.wire};
          if(kind==${u.fence}||kind==${u.lantern}||wall||rail||wire) {
            // Galvanised clamps at hand height. Keep the fittings larger than
            // two print pixels at 2 m and fade them before they can alias.
            float y=local.y-(rail?1.32:wire?.94:1.64);
            float x=local.x+.37*local.z;
            bool lampPost=kind==${u.lantern};
            float along=abs(local.x)>abs(local.z)?local.z:local.x;
            // 2026-12-23: a straight wall reads its fittings along its own face. By the line above one that stands on its own X had
            // the same point of them all along it, the dark seam: a black band as long as the wall from 5 m in.
            if(kind==${u.cladding}) along=axis.x>axis.z?world.z:world.x;
            if(kind==${u.lab}) along=abs(local.x)>14.?local.z+1.9:abs(local.x)-8.92;
            float u=wall?mod(along+.6,1.2)-.6:lampPost?x:mod(x+.23,.46)-.23;
            float plate=wall?.39:lampPost?.26:.22;
            float coat=stock;
            if(abs(y)<plate) {
              coat=.14;
              if(abs(y)<plate-.031) coat=wall?.48:.75;
              if(wall) {
                if(abs(u)<.026) coat=.068;
                if(abs(y+.17)<.027) coat=.16;
                // A flask on the nursery panels and the torn arch at command.
                if(kind==${u.lab}) {
                  if(abs(u)<.243 && y>-.165 && y<.25) coat=.094;
                  if((abs(u)<.052 && y>.03 && y<.176) || (abs(u)<.082 && abs(y-.164)<.021)
                     || (y>-.107 && y<.049 && abs(u)<.088-y*.77)) coat=.87;
                  if(y>-.077 && y<-.023 && abs(u)<.056-y*.71) coat=.12;
                }
                if(kind==${u.dome}) {
                  if(abs(y)<.159) coat=.08;
                  if(abs(u)>.04 && abs(u)<.26 && (abs(u)>.186 || y>.064) && abs(y)<.127) coat=.93;
                }
              } else if(lampPost) {
                if(abs(y)<.11 || abs(y-.174)<.029) coat=.09;
                if(abs(u)<.018 && abs(y)<.085) coat=.87;
              } else if(abs(y)<.094) coat=fract((u+.7*y)*4.7)<.52?.09:.86;
              vec2 bolt=vec2(abs(u)-(wall?.095:lampPost?.043:.1),abs(y)-plate+.079);
              if(length(bolt)<.04) coat=.06;
              if(length(bolt+vec2(0.,.006))<.026) coat=.97;
            }
            float amount=1.-smoothstep(2.6,5.,distanceToEye);
            if(wall && abs(y)<plate) coat*=.33+.83*dirt;
            stock=mix(stock,coat,amount);
            light+=amount*.13;
          }
          // The same grazing key across foliage, stone and stripped wood.
          if(kind==${u.outcrop}) {
            scarlet=0.;
            light*=1.+.38*max(0.,n.y);
          }
          float gradient=light+luma(bounce);
          #ifdef LOOK_HELD
          // How warm its ink is: his skin, the grip's wood, brass.
          float own=smoothstep(.08,.2,base.r-base.b)*(1.-scarlet);
          #endif
          if(kind==7) light+=.59;
          if(kind==12) light+=1.2;
          if(kind==5) light=2.8;
          // Leave the paper treatment on held kit. Only leaflet and red
          // enamel occur both in the hand and further out in the scene.
          float colour=dp.interior?0.:(kind==15||kind==11?smoothstep(.59,.91,distanceToEye):1.);
          if(kind==15) light+=mix(.41,.20,colour)*dull;
          // Edited by look (round thirty, 2026-12-20, step 5: "bright silver filling the lower right quarter in the dark"):
          // a held piece drawn with LOOK_HELD_TONE (night.ts, PISTOL_HELD.tone) takes that share of its light. Round
          // thirty-one, step 6: taken after the held kit's paper lift just above (+.41 on the leaflet tile the pistol and
          // the glove are cut in), which the tone left whole and which lit them.
          #ifdef LOOK_HELD_TONE
          light*=LOOK_HELD_TONE; bounce*=LOOK_HELD_TONE; shine*=LOOK_HELD_TONE;
          #endif
          if(kind==9) light+=2.06;
          // Galvanised faces hold a sky reflection across the fog bank.
          // The ordinary radial cut still takes the last three metres.
          if(kind==${u.armour}) {
            light+=(.48+.14*n.y+.06*abs(n.z))*(dull<1.?.24:1.);
            fog*=.24+.76*smoothstep(dp.fog.far-3.,dp.fog.far,distanceToEye);
          }
          if(kind==11) light+=.81*dull;
          if(kind==${u.security}||kind==${u.shutter}) light+=.22;
          if(kind==${u.security} && printUV.x<0. && printUV.y>.41) light+=.7;
          if(kind==${u.awning}) light+=.27*dull;
          if(kind==${u.conduit}) {
            float pulse=arcOn;
            base=mix(base,vec3(.63,.39,1.),pulse);
            stock=luma(base);
            light+=.73*pulse;
          }
          if(timber) {
            float dry=1.-smoothstep(9.,16.,distanceToEye);
            // A pale rubbed edge catches the broad falloff of the hand light.
            light+=dp.eye.power*.25*dry*dull;
            fog*=.12;
          }
          vec3 paint=mix(printInk?copy(stock*light):vec3(stock*light),signal*(.018+light*.78)*dirt*1.62,scarlet);
          // Weathered local colour in the pools. Even the park's scarlet
          // roofs print as iron oxide. Reserve pure red for a working light.
          vec3 body=vec3(stock);
          if(colour>0. && !animal) {
            vec3 pigment=mix(vec3(luma(base)),base,cornerStone?1.:dull<1.?.56:.74)*(cornerStone?vec3(.92,.95,.97):vec3(.89,.98,.84));
            pigment=mix(pigment,dull<1.?vec3(.40,.15,.105):vec3(.68,.196,.116),scarlet*.83);
            if(timber && dull<1.) pigment=mix(vec3(luma(pigment)),pigment,.35)*vec3(.86,.98,1.02);
            #ifdef LOOK_HELD
            // At his very eye skin, wood and brass keep their own colour: soured as the world is, his hand before the head that kills him had the hide's blue, and was taken for a loose piece of it (look from outside, version 336).
            pigment=mix(pigment,base*vec3(1.04,.97,.92),own);
            #endif
            float value=stock/max(.015,luma(base));
            paint=mix(paint,pigment*value*min(1.23,light),colour);
            // Branch home/room-art: under the keepers' lamps a coloured light falls on the paint, not on its grey (0 outside).
            body=mix(body,pigment*value,dp.dyed);
            if(kind==11 && scarlet>.65) paint=signal*light*.8;
            if(kind==${u.awning} && base.b>base.r) paint*=vec3(.95,1.57,1.69);
            // High water catches the same luminous air as the silhouette.
            if(kind==${u.brook}) {
              // A stream over stones: short flecks that lie across its run and go with it, and the sky low along it.
              vec2 q=world.xz;
              float bend=sin(q.x*.35+q.y*.22)+.7*sin(q.y*.41-q.x*.17);
              float a=sin(q.x*3.1+q.y*1.7+bend*2.1-time*1.3), b=sin(q.y*5.3-q.x*2.2+bend*1.4+time*.9);
              float c=sin((q.x+q.y)*1.13+time*.4), d=sin(q.x*7.7-q.y*6.1+3.*c);
              float fleck=smoothstep(1.62,2.45,a+b+.8*c+.45*d);
              paint+=vec3(.17,.52,.52)*(.066+.03*a+.02*d)*(1.-smoothstep(.04,.6,-eye.y));
              paint+=vec3(.6,.82,.76)*fleck*(.05+.55*light);
            } else if(water) {
              float swell=sin(world.x*1.61+world.z*.73-.7*time);
              float ripple=sin(world.z*8.9+world.x*.96+time+1.64*swell);
              float white=smoothstep(1.53,1.91,ripple+swell);
              paint+=vec3(.17,.63,.62)*(.12+.095*ripple)*(1.-smoothstep(.04,.45,-eye.y));
              paint+=vec3(.61,.84,.75)*white*(.1+.78*light);
            }
          }
          if(animal) {
            // The night key picks out sky-facing planes and the edge of the
            // silhouette. Local lamps still model the face. No world-Y cutoff
            // across an animal feeding on the ground or standing on a ridge.
            float rim=pow(1.-clamp(dot(-eye,n),0.,1.),2.);
            float key=.18+.13*max(n.y,0.)+.32*rim;
            float grey=luma(base)*min(light+key,1.22)*dirt*1.28;
            #ifdef NIGHT_BODY
            // Lane/actors round ten (NIGHT_BODY): from its colours outward a risen hunter becomes the shape it is past
            // 24 m (FAR_SHAPES): its unlit parts darken and it cuts the fog, so its height reads against the ground's band.
            float away=smoothstep(${Z(M.fromMetres)},${Z(M.fullMetres)},distanceToEye);
            grey*=1.-away*${Z(M.dim)}*(1.-clamp(light,0.,1.));
            fog*=1.-away*${Z(M.clear)};
            #endif
            paint=printInk?copy(grey):vec3(grey);
            if(flush) {
              float catchLight=max(0.,dot(n,vec3(-.68,.4,.6)));
              paint=signal*(.19+.58*catchLight+.35*light+.25*rim)*dirt*(.64+1.8*luma(base));
            }
          }
          if(kind==10)paint=vec3(min(.99,light*1.39+.32));
          // Keep a narrow value range for bone and scales in deep fog.
          // The last few steps of RGB555 otherwise lose the whole animal.
          // Apply the same fog and the same 34 m cut after this key.
          if(animal||kind==10) paint*=1.+(flush?4.5:2.4)*smoothstep(.30,1.,fog);
          if(kind==${u.alarm})paint=signal*(mod(time,1.25)<.625?1.:.35);
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          // Black sky. Only a thin, lit layer of mist hangs around knee height.
          // Over land with height (dp.mist.pool) it fills what lies below it.
          float over=world.y-dp.mist.height;
          float mist=exp(-mix(abs(over),max(0.,over),dp.mist.pool)*dp.mist.sharpness)*smoothstep(dp.mist.from,dp.mist.by,distanceToEye);
          ${ns}
          vec3 low=vec3(.59,.88,.79)*dp.mist.strength*mist;
          // Round eleven, the black meadow: wet lawn at a grazing look catches the mist bank, in its blades.
          if(kind==2 || kind==${u.glade} || kind==${u.summit} || kind==${u.slope}) {
            float grazing=pow(1.-clamp(dot(-eye,n),0.,1.),dp.sheen.grazing);
            // In the grass's own colour, so it reads as wet lawn, not as the river's water.
            low+=vec3(.464,.537,.284)*dp.sheen.strength*grazing*smoothstep(dp.sheen.from,dp.sheen.by,distanceToEye);
          }
          // Bare ground is wet too, in its own colour.
          if(kind==${u.land}) low+=base*dp.sheen.strength*.7*pow(1.-clamp(dot(-eye,n),0.,1.),dp.sheen.grazing)*smoothstep(dp.sheen.from,dp.sheen.by,distanceToEye);
          #ifdef NIGHT_BODY
          // NIGHT_BODY: the mist's light laid on its surface is what gave it the band's own grey; it cuts that too.
          if(animal) low*=1.-smoothstep(${Z(M.fromMetres)},${Z(M.fullMetres)},distanceToEye)*${Z(M.clear)};
          #endif
          if(timber) low*=.12;
          // 2026-12-24 (new-1, new-2: "never saw a fence or a drop, only posts"): the stone along an open drop is level and wet, so that at a walker's look
          // the low sky lies along it out of any lamp, broken by the rain that runs over it; what it ends against is dark. No light of its own: turned
          // up at the sky it gives back what is there, and its side toward the drop a third of that.
          if(lip) {
            float grazing=pow(1.-clamp(dot(-eye,n),0.,1.),1.5);
            vec2 drop=floor(world.xz*30.);
            float hit=step(.978,fract(sin(dot(drop,vec2(12.98,78.23))+floor(time*7.+fract(sin(dot(drop,vec2(39.3,11.1)))*91.7)*7.)*1.7)*43758.5));
            float runs=.82+.18*sin(world.x*7.1+world.z*5.3-time*3.1)*sin(world.x*2.3-world.z*3.7+time*1.3);
            float sky=mix(.34,.20+.62*grazing,smoothstep(.5,.9,n.y));
            low=max(low*.4,base*vec3(.84,.98,1.)*.46*sky*runs+vec3(.30,.36,.37)*hit*smoothstep(.5,.9,n.y));
            fog*=.4;
          }
          vec3 surface=paint+bounce*max(vec3(.121),body)+shine+low;
          // R265: the same rain on everything (illumination.ts wetSheen); the ground's own wet is its highlights' and the print's.
          #ifdef LOOK_HELD
          if(dp.rain.held>0.) surface+=wetSheen(world,n,eye,.4,dirt)*dp.rain.held*(1.-.8*own)+base*mix(skylight,vec3(1.75,1.28,1.02),own)*dp.rain.fill*(.45+.55*max(0.,n.y));
          #else
          if(dp.rain.film>0. && !animal && !water && kind!=${u.land} && world.y>.14 && distanceToEye<18.)
            surface+=wetSheen(world,n,eye,0.,dirt)*dp.rain.film*(1.-smoothstep(9.,18.,distanceToEye))*(1.-smoothstep(.9,1.5,light));
          #endif
          ${na}
          // Backlit indicators. Keep the gaps dark under a torch and
          // lift the filament through the first bank of fog.
          if(kind==${u.lens}) surface=base*(1.+.95*fog);
          if(kind==${u.interlock}) {
            surface=base;
            fog*=.15+.85*smoothstep(dp.fog.far-3.,dp.fog.far,distanceToEye);
          }
          if(kind==${u.counterSign}) surface=base*(1.+2.1*fog);
          if(kind==${u.security} && printUV.x<0. && printUV.y>.41)
            surface=mix(surface,vec3(1.,.73,.36)*(1.+2.1*fog),smoothstep(7.,18.,distanceToEye));
          if(kind==${u.rackGlass}) surface=mix(base,vec3(1.,.79,.44)*1.25,smoothstep(18.,24.,distanceToEye));
          if(kind==${u.socket}) surface=texture2D(sheet,printUV).rgb*(1.+.95*fog);
          // R371: with the lamps' current gone from the keepers' rooms nothing down there shines of itself.
          if(dp.current<1. && (kind==${u.lens} || kind==${u.interlock} || kind==${u.counterSign} || kind==${u.socket} || kind==${u.rackGlass} || kind==5 || kind==7 || kind==9 || kind==12)) surface*=dp.current;
          // Out of doors a pane that burns, burns as far as it is seen: fogged as a wall is, a street lamp was a grey lantern with one bright square in it till one stood under it (outside look at 336, rows 4 and 12).
          if(kind==5 && !dp.interior) { surface=max(surface,vec3(1.,.77,.42)*1.3*smoothstep(4.,9.,distanceToEye)*dp.current); fog*=.12; }
          float edge=vignette(spot);
          // Let silhouettes cut the bank until the very last metres.
          float veil=fog*smoothstep(dp.fog.near+(.53*(dp.fog.far-dp.fog.near)),dp.fog.far,distanceToEye);
          vec3 outInk=(surface*(1.-fog)+glow)*edge+haze*veil;
          // Lane/actors round sixteen, step 5 (PAINTED_NEAR): out of the lamps a painted animal is no darker than its far shape
          // past 24 m (FAR_SHAPES: a dark of its coat), carried in to where its own colours read, its markings and form kept.
          if(dyed && !flush && kind!=${u.pin} && kind!=${u.tooth}) {
            float carried=smoothstep(${Z(rt.fromMetres)},${Z(rt.fullMetres)},distanceToEye);
            float facing=pow(1.-clamp(dot(-eye,n),0.,1.),2.);
            float shade=${Z(rt.shade)}+${Z(1-rt.shade)}*clamp(max(n.y,0.)+facing,0.,1.);
            vec3 farInk=mix(${nd},base,${Z(nt.coatShare)});
            outInk=max(outInk,farInk*shade*carried);
          }
          #ifdef NIGHT_BODY
          if(coat==${u.pelt} && printUV.y> -1.5 && kind!=${u.pin}) {
            float sky=smoothstep(-.32,.65,n.y);
            if(kind==${u.display} || flush) sky=max(sky,1.45);
            // Wet flank during knockdown, then the trailing tail.
            if(printUV.y<-.5) sky*=1.95;
            if(printUV.y>4.5) sky=1.35+sky;
            if(kind==${u.tooth}) sky=1.9;
            outInk=max(outInk,vec3(.23,.27,.28)*sky*smoothstep(8.,15.,distanceToEye));
          }
          #endif
          // The rescuer's wet cap, armbands and pack tape catch the sky
          // above a black walk. Keep the moving elbows distinct from the
          // hunter's cold flank. V=-2 retires the key on landing.
          if((coat==${u.uniform} || coat==${u.scotchlite}) && printUV.y<-.5 && printUV.y>-1.5) {
            float edgeLight=.36+.64*smoothstep(-.53,.64,n.y);
            float tape=coat==${u.scotchlite} ? .93 : .42;
            outInk=max(outInk,base*tape*edgeLight*smoothstep(8.,15.,distanceToEye)*(1.-smoothstep(18.,26.,distanceToEye)));
          }
          // A wet shoulder catches the same amber sky as the eye.
          if(animal && flush && abs(printUV.y-3.)<.5)
            outInk=max(outInk,vec3(.71,.16,.055)*smoothstep(6.,14.,distanceToEye));
          float transition=smoothstep(.05,.23,gradient)*(1.-smoothstep(.45,.82,gradient));
          outputInk(outInk,1.,max(transition,veil));
        #endif
      }`});Object.assign(w.defaultAttributeValues,{pelt:[0,0,0,0],sway:[0,0]}),e||it(w,[u.enamel,u.cap,u.enamelRed,u.skin,u.leaflet,u.brush]);let ie=e?void 0:e=>{let t=w.clone();return t.uniforms={...w.uniforms,places:{value:e}},t.defines={...w.defines,MOVES:1},t.defaultAttributeValues=w.defaultAttributeValues,t},E=e?w.clone():void 0;E&&(E.uniforms=w.uniforms,E.defaultAttributeValues=w.defaultAttributeValues,E.transparent=!0);let se=e=>new re({...e?{defines:{MOVES:1}}:{},transparent:!0,side:2,forceSinglePass:!0,depthWrite:!1,stencilWrite:!0,stencilFunc:514,stencilRef:0,stencilZPass:ne,uniforms:{sun:{value:v},...C,...e?{places:{value:e}}:{}},vertexShader:`
          uniform vec3 sun;
          ${ad}
          #ifdef MOVES
          ${te}
          #endif
          void main(){
            vec2 fall=sun.xz*.49/max(.26,sun.y);
            vec3 p=position;
            #ifdef MOVES
              p=(placeOf()*vec4(p,1.)).xyz;
            #endif
            float deep=0.;
            if(holeCount>0){
              // The pens' places are the scene's metres; a caster's, those of whatever it was set up in: a zone beside the one in view stands at a corner of its own (till 2026-12-29 its shadows lay in the other).
              vec2 on=(modelMatrix*vec4(p,1.)).xz;
              deep=holeAt(on);
              if(deep==0.) deep=holeAt(on-fall*p.y);
            }
            p.xz-=fall*(p.y+deep);
            p.y=.074-deep;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,fragmentShader:`
          void main(){ gl_FragColor=vec4(.025,.235,.265,.34); }`}),O=e?void 0:se();O&&it(O,[0],()=>{let e=.49/Math.max(.26,v.y);return[v.x*e,1,v.z*e]});let et=e?void 0:e=>se(e),k=[],P=Object.values(o).reduce((e,t)=>{let n=t.image.width;return e+(t.generateMipmaps?(4*n*n-1)/3:n*n)*4},0),F=e?new oe:void 0;return F&&(F.setAttribute(`position`,new S([-1,-1,0,3,-1,0,-1,3,0],3)),F.setAttribute(`paint`,new S([0,0,0,16,0,0,0,16,0,0,0,16],4))),{night:e,stock:w,stockAt:ie,fades:E,shadow:O,shadowAt:et,maps:o,lightUniforms:b,setLights:function(t){if(t.sun&&v.set(...t.sun).normalize(),t.wash&&h.set(...t.wash),so(y,t),t.print!==void 0&&(ee.value=t.print),t.viewport&&s.set(...t.viewport),t.time!==void 0&&(b.time.value=t.time),t.wind!==void 0&&b.wind&&(b.wind.value=t.wind),t.lamps&&(k=t.lamps),!e)return;let n=b.time.value,r=Number(Math.sin(n*5.1)+.45*Math.sin(n*37)>.32);b.arcOn.value=r;let i=.78+.22*Math.cos(4*n+1.8),a=k.length>16?k.slice(0,16):k;b.lampCount.value=b.deckCount.value=a.length;let o=a.find(e=>e[5]===`runway`);if(o&&a.some(e=>e[5]===`vault`)){let e=a.filter(e=>e[5]!==`vault`);b.deckCount.value=e.length,b.deckY.value=o[1]-.42,a=e.concat(a.filter(e=>e[5]===`vault`))}c.forEach((e,t)=>{let n=a[t];if(!n){e.set(0,0,0,0);return}let[o,s,c,u,,f]=n;e.set(o,s,c,u);let[p,m,h,g]=function(e){let[t,n,r,i]=ot(e),a=Math.abs(e[3]);return[t,e[5]!==void 0&&a<1?n*a:n,r,i]}(n),_=f===`arc`?r:u<0&&f!==`flare`?i:1,v=u<0?y.glow.red/2.9:y.glow.white/1.85,b=9/(y.lamp.reach*p);l[t].set(b**2,m*_,h*y.lamp.spread/.14,v/(g*g));let x=d[t],S=y.glow.strength*Math.min(4,Math.abs(u))*_;f===`sodium`||f===`tunnel`||f===`door`?x.set(1,.79,.43,S):f===`exit`?x.set(.6,1,.72,S):f===`cold`?x.set(.72,.93,1,S):f===`ember`?x.set(1,.5,.2,S):f===`brood`?x.set(1,.58,.24,S):f===`sky`?x.set(.5,.72,1,S):f===`glass`?x.set(.42,1,.58,S):f===`spit`?x.set(.52,.8,1,S):f===`tube`?x.set(.86,.98,1,S):f===`beam`?x.set(1,.95,.8,S):f===`hall`?x.set(1,.84,.55,S):f===`street`?x.set(1,.84,.54,S):f===`torch`?x.set(1,.76,.48,S):f===`arc`?x.set(.55,.29,1,S):n[6]===void 0?u<0?x.set(...N.signal,S):x.set(1,1,1,S):x.set(...n[6],S)})},setGround:function(i){if(r!==i.data){if(r=i.data,e)for(let e=0;e<128;e++)for(let t=0;t<128;t++)n.image.data[4*(t+e*128)+3]=r[4*(t+12+(e+12)*i.width)+3];else n.image.data=r;t.set(i.w,i.d),n.needsUpdate=!0}},setOrigin:a,setHoles:function(e){let t=C.holeCount.value=Math.min($,e.length);for(let n=0;n<t;n++){let t=e[n];C.holes.value[n].set(t.x0,t.z0,t.x1,t.z1),C.holeDeep.value[n]=t.deep}},atmosphere:function(){if(!F)throw Error(`Only breach scenes use a sky pass`);let e=new D(F,w);return e.frustumCulled=!1,e.renderOrder=10,e},bytes:P}}export{un as $,io as A,ui as B,ts as C,oo as D,uo as E,di as F,tr as G,ei as H,ta as I,dt as J,nr as K,dr as L,no as M,to as N,sa as O,ea as P,sn as Q,ii as R,es as S,co as T,si as U,ri as V,ni as W,en as X,I as Y,nn as Z,ls as _,dc as a,er as at,os as b,nl as c,lt as ct,sc as d,cn as et,lc as f,us as g,el as h,ed as i,ln as it,ro as j,aa as k,al as l,F as lt,cc as m,ou as n,dn as nt,ac as o,st as ot,oc as p,on as q,su as r,rn as rt,uc as s,ct as st,id as t,ut as tt,tl as u,at as ut,ds as v,ao as w,rs as x,as as y,ci as z};