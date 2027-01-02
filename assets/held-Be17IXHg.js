import{C as e,Dn as t,Dt as n,H as r,Nt as i,On as a,c as o,d as s,dt as c,h as l,ir as u,nt as d,rr as f,rt as ee,s as p}from"./three.core-DOPEutGZ.js";import{t as m}from"./three.module-qQ2MbWbw.js";import"./registry-Czis3poG.js";import{a as h,i as g,o as _,r as v,t as y}from"./ownHands-BxzHCHV7.js";import{t as b}from"./press-gljM2jHW.js";import{_ as x,a as S,c as C,d as w,f as T,g as E,h as D,i as te,m as O,o as k,p as A,s as j,u as M,v as N}from"./print-B_MnN7_U.js";import{t as ne}from"./compiled-5vFn6-QR.js";import{ft as re}from"./look-FinBYNbM.js";import{b as P}from"./seat-DcaZUKqO.js";import{c as F,l as ie,r as ae}from"./sheet-BcFOuBXY.js";var I={far:{width:.72,tall:.665,under:.165,tilt:.2},near:{cellsDown:10},notch:.34,seconds:{up:.62,down:.3,lean:.11,turn:.5},reads:.04,pan:1.25,fold:{open:.075,near:.02,shut:1.42},light:{least:.34,most:.66,atFace:.74,lamp:.3,lampMetres:11,colour:.62},fov:26,ink:{up:3,down:1.5}},L=`
  uniform vec2 uView, uPool;
  uniform vec3 uLight;
  uniform vec3 uLamp;
  vec3 nightly(vec3 ink, float more) {
    vec2 p = gl_FragCoord.xy / uView.y - uPool;
    float pool = smoothstep(1.02, .1, length(p * vec2(.82, 1.)));
    ink = mix(vec3(dot(ink, vec3(.30, .59, .11))), ink, uLight.z);
    return ink * (mix(vec3(.86, 1.02, 1.08) * uLight.x, vec3(.97, 1., .98) * uLight.y, pool) * more + uLamp * (.4 + .6 * pool));
  }`,oe=`
  attribute vec2 at;
  uniform vec2 uSize;
  uniform float uFold, uWave, uTime;
  varying vec2 vAt;
  varying vec3 vNormal2;
  void main() {
    vAt = at;
    // Four panels across, bent like a screen: each fold stands toward the eye, then away.
    float wide = uSize.x / 4.;
    float i = min(floor(at.x / wide), 3.);
    float f = at.x - i * wide;
    float side = mod(i, 2.) < .5 ? 1. : -1.;
    float c = cos(uFold), s = sin(uFold);
    float z = side > 0. ? f * s : (wide - f) * s;
    float x = (at.x - uSize.x * .5) * c;
    float y = uSize.y * .5 - at.y;
    // And once down, the middle toward the eye.
    float t = uFold * .45;
    z -= abs(y) * sin(t);
    y *= cos(t);
    // It moves a little in the wind at arm's length.
    z += uWave * (sin(at.x * .011 + uTime * 1.7) + .6 * sin(at.y * .017 - uTime * 1.3 + at.x * .004));
    // A fold is a small round, not an edge.
    float bend = smoothstep(0., 5., min(f, wide - f));
    vNormal2 = normalize(vec3(-side * s * bend, sin(t) * clamp(y / 6., -1., 1.), 1.));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.);
  }`,R=`
  uniform sampler2D uSheet, uMarks, uGuess, uWet;
  uniform vec2 uSize;
  uniform vec4 uGuessAt;
  uniform float uSharp, uDim;
  varying vec2 vAt;
  varying vec3 vNormal2;
  ${L}
  // Ballpoint on a printed sheet: what is under a stroke shows a little through it, and the stroke stays blue on any print.
  vec3 inked(vec3 under, vec3 mark) {
    float laid = clamp((1. - mark.r) / .86, 0., 1.);
    return mix(under, mix(vec3(.10, .27, .93), under * vec3(.14, .34, 1.), .22), laid * .9);
  }
  // And the lead he marks himself with: grey, on any print, and nothing of it blue.
  vec3 leaded(vec3 under, vec3 mark) {
    float laid = clamp((1. - mark.r) / .86, 0., 1.);
    return mix(under, mix(vec3(.085, .09, .10), under * .2, .2), laid * .96);
  }
  float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 uv = vec2(vAt.x / uSize.x, 1. - vAt.y / uSize.y);
    vec3 colour = texture2D(uSheet, uv, uSharp).rgb;
    colour = inked(colour, texture2D(uMarks, uv, -.5).rgb);
    vec2 g = (vAt - uGuessAt.xy) / uGuessAt.z;
    vec3 guess = texture2D(uGuess, vec2(g.x, -g.y) * .5 + .5).rgb;
    colour = leaded(colour, mix(vec3(1.), guess, uGuessAt.w * step(max(abs(g.x), abs(g.y)), .995)));
    vec3 water = texture2D(uWet, uv).rgb;
    colour *= water;
    float relief = dot(normalize(vNormal2), normalize(vec3(-.5, .42, .8))) / .776;
    colour = nightly(colour, mix(1., relief, .85)) * uDim;
    // Rain has gone in at its edges and down its folds, and lies on it in drops that take the sky on one side.
    vec2 in2 = min(vAt, uSize - vAt);
    float fold = min(abs(mod(vAt.x + uSize.x * .125, uSize.x * .25) - uSize.x * .125), abs(vAt.y - uSize.y * .5));
    float ragged = 9. * grain(vAt / 23.) + 6. * grain(vAt.yx / 11.);
    colour *= 1. - .34 * smoothstep(26. + ragged, 4., min(in2.x, in2.y)) - .12 * smoothstep(9. + .5 * ragged, 1., fold);
    float drop = 1. - water.g;
    vec2 slope = vec2(dFdx(drop), dFdy(drop));
    colour += (vec3(.52, .70, .80) + uLamp) * min(.5, 3.2 * max(0., dot(slope, vec2(.62, -.78)))) * smoothstep(0., .02, drop);
    // Its edges are thumbed: never quite straight, and clear past them.
    float edge = min(in2.x, in2.y) - .5 - .9 * grain(vAt / 3.) * grain(vAt.yx / 7.);
    float corner = in2.x + in2.y - 4.5;
    float alpha = clamp(min(edge, corner * .7) / max(fwidth(vAt.x), .0001) + .5, 0., 1.);
    gl_FragColor = vec4(colour * alpha, alpha);
  }`,z=`
  attribute vec4 paint;
  varying vec3 vPaint, vN;
  void main() { vPaint = paint.rgb; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,B=`
  varying vec3 vPaint, vN;
  uniform float uDim;
  ${L}
  void main() {
    vec3 n = normalize(vN);
    float lit = dot(n, normalize(vec3(-.35, .6, .7)));
    float much = .3 + .62 * max(0., lit);
    // His skin keeps its own colour, as it does on the gun (brochure/press.ts): in the paper's cold light his hands were stone.
    float own = smoothstep(.08, .2, vPaint.r - vPaint.b);
    vec3 colour = mix(nightly(vPaint, much), vPaint * vec3(1.08, .96, .87) * dot(nightly(vec3(1.), much), vec3(.33)), own) * uDim;
    // Wet: the sky along what turns away, a lamp in the round of a knuckle.
    float side = 1. - max(0., n.z);
    colour += vec3(.52, .70, .80) * (.2 * side * side * (.3 + max(0., n.y)) + .07 * max(0., n.y)) * (1. - .8 * own);
    colour += uLamp * pow(max(0., dot(n, normalize(vec3(-.3, .7, .6)))), 14.) * .5;
    gl_FragColor = vec4(colour, 1.);
  }`,V=(e,t,n)=>Math.min(n,Math.max(t,e)),se=e=>{let t=V(e,0,1);return t*t*(3-2*t)};function H(i){let{width:o,height:p}=ae,h=document.createElement(`canvas`);h.className=`paper-map`,h.style.cssText=`position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;display:none`,i.after(h);let g=new m({canvas:h,alpha:!0,antialias:!0,premultipliedAlpha:!0});g.setClearColor(new l(0),0);let _=Math.min(8,g.capabilities.getMaxAnisotropy()),v=(e,t)=>{let n=new s(e);return n.colorSpace=``,n.generateMipmaps=t,n.minFilter=t?ee:d,n.magFilter=d,n.anisotropy=t?_:1,n},y=(e,t)=>{let n=document.createElement(`canvas`);n.width=e,n.height=t;let r=n.getContext(`2d`);return r.fillStyle=`#fff`,r.fillRect(0,0,e,t),r},b=y(2048,Math.round(2048*p/o)),x=y(512,512),S=y(1024,Math.round(1024*p/o)),C=v(y(4,4).canvas,!0),w={marks:v(b.canvas,!0),guess:v(x.canvas,!0),wet:v(S.canvas,!1)},T={value:new f(1,1)},E={value:new f(.9,.5)},D={value:1},O={value:new u(I.light.least,I.light.most,I.light.colour)},k={value:new u},A=new a({vertexShader:oe,fragmentShader:R,transparent:!0,premultipliedAlpha:!0,uniforms:{uSheet:{value:C},uMarks:{value:w.marks},uGuess:{value:w.guess},uWet:{value:w.wet},uSize:{value:new f(o,p)},uView:T,uPool:E,uGuessAt:{value:[0,0,1,0]},uFold:{value:0},uWave:{value:0},uTime:{value:0},uLight:O,uLamp:k,uSharp:{value:-.7},uDim:D}}),j=new c(W(o,p),A);j.frustumCulled=!1;let M=new r;M.add(j);let N=new a({vertexShader:z,fragmentShader:B,uniforms:{uView:T,uPool:E,uLight:O,uLamp:k,uDim:D}}),re=[-1,1].map(e=>{let t=ce(e);return t.traverse(e=>{e instanceof c&&([e.material,e.frustumCulled]=[N,!1])}),M.add(t),t}),P=new t;P.add(M);let F=new n(I.fov,1,10,2e4),ie=``,L=!1,V=()=>{let e=Math.min(window.devicePixelRatio,2),t=`${window.innerWidth}x${window.innerHeight}@${e}`;t!==ie&&(ie=t,g.setPixelRatio(e),g.setSize(window.innerWidth,window.innerHeight,!1),T.value.set(window.innerWidth*e,window.innerHeight*e),F.aspect=window.innerWidth/window.innerHeight,F.position.set(0,0,window.innerHeight/2/Math.tan(I.fov*Math.PI/360)),F.updateProjectionMatrix())};return V(),{canvas:h,renderer:g,scene:P,camera:F,held:M,grips:re,textures:w,fit:V,uniforms:A.uniforms,pages:{marks:b,guess:x,wet:S},print(t){let{width:n,height:r}=t,i=new e(null,n,r);i.colorSpace=``,i.minFilter=ee,i.magFilter=d,i.anisotropy=_,i.generateMipmaps=!0,i.source.dataReady=!1,i.needsUpdate=!0,g.initTexture(i);let a=g.getContext(),o=g.properties.get(i).__webglTexture,s=Array.from({length:te(n,r)},()=>new Set),c=e=>void s[Number(e.split(`:`)[0])].add(e);for(let e of t.pieces.keys())c(e);let l=t.told(c);return{texture:i,ink(e){let n=performance.now();for(let r=s.length-1;r>=0;r--)for(let i of s[r]){if(performance.now()-n>e)return!1;let{image:c,x:l,y:u}=t.pieces.get(i);g.state.activeTexture(a.TEXTURE0),g.state.bindTexture(a.TEXTURE_2D,o);for(let e of[a.UNPACK_FLIP_Y_WEBGL,a.UNPACK_PREMULTIPLY_ALPHA_WEBGL])a.pixelStorei(e,!1);a.pixelStorei(a.UNPACK_ALIGNMENT,4),a.texSubImage2D(a.TEXTURE_2D,r,l,u,a.RGBA,a.UNSIGNED_BYTE,c),s[r].delete(i)}return!0},dispose(){l(),i.dispose()}}},ready:ne(g,P,F).then(()=>{L||g.render(P,F)}),dispose(){L=!0;for(let e of[C,w.marks,w.guess,w.wet])e.dispose();j.geometry.dispose();for(let e of re)e.traverse(e=>void(e instanceof c&&e.geometry.dispose()));A.dispose(),N.dispose(),g.dispose(),g.forceContextLoss(),h.remove()}}}function U(e,t,n){let{shape:r}=n[0],i=n[0],{width:a,height:o}=ae,{canvas:s,renderer:c,scene:l,camera:u,held:d,grips:f,fit:ee,uniforms:p,pages:{marks:m,guess:h,wet:g},textures:{marks:_,guess:v,wet:y}}=t,b=n.map(e=>t.print(e));p.uSheet.value=b[0].texture;let te=p.uPool.value,ne=p.uDim,L=p.uLight,oe=p.uLamp,R=!1,z=0,B=!1,H={x:a/2,y:o/2},U={...H},W=0,G=!1,ce=0,K=null,q=()=>B?1:z,le=()=>Math.max(q(),W),ue=()=>document.pointerLockElement===e,de=e=>{if(!R)return;e.preventDefault(),e.stopImmediatePropagation();let t=V(-e.deltaY/(e.deltaMode===1?3:100),-1,1);n.length>1&&t<0&&z===0&&!B?(ce+=-t)>=.9&&K===null&&([K,ce]=[0,0]):(ce=0,(z=V(z+t*I.notch,0,1))<.05&&(z=0),z>.95&&(z=1))},et=t=>{t.button===0&&(G=t.target===e),t.button===2&&R&&(B=!0,t.stopImmediatePropagation())},tt=e=>{e.button===0&&(G=!1),e.button===2&&(B=!1)},nt=e=>{if(!R||q()<I.reads||!(ue()||G))return;e.stopImmediatePropagation();let t=st(Math.max(W,.5)),n=ct(H,le());Object.assign(H,ct({x:n.x+e.movementX*I.pan/t,y:n.y+e.movementY*I.pan/t},le()))},rt=()=>void(B=!1),it=e=>{(R||B)&&e.preventDefault()};window.__paperLook=e=>{if(z=W=e===null?0:e.lean??1,e===null)return;let[t,n]=F(r)({x:e.x*24,z:e.y*24});Object.assign(H,{x:t,y:n}),Object.assign(U,ct(H,le()))},window.addEventListener(`wheel`,de,{passive:!1,capture:!0}),window.addEventListener(`mousedown`,et,!0),window.addEventListener(`mouseup`,tt,!0),window.addEventListener(`mousemove`,nt,!0),window.addEventListener(`contextmenu`,it,!0),window.addEventListener(`blur`,rt);let at=()=>Math.min(I.far.width*window.innerWidth/a,I.far.tall*window.innerHeight/o),ot=()=>window.innerHeight/I.near.cellsDown/(C.k*24),st=e=>at()*(ot()/at())**e,ct=(e,t)=>{let n=st(t),[r,i]=[Math.max(0,a/2-window.innerWidth/(2*n)+26),Math.max(0,o/2-window.innerHeight/(2*n)+26)];return{x:V(e.x,a/2-r,a/2+r),y:V(e.y,o/2-i,o/2+i)}},J=``,lt=``,Y=null,X=null,ut=[],dt=!0,en=e=>{let t=e.hud.map,n=t?.way;if(!t||!n)return;if(i.isle===!0){if(tn(n.isle===void 0?null:k(n.isle)),n.isle===void 0||J===j(n.isle))return;J=j(n.isle);let e=m.canvas.width/a;m.setTransform(e,0,0,e,0,0),S(m,n.isle),_.needsUpdate=!0;return}let o=O(r,t),s=i.printed(),c=o===null?0:D(o),l=o===null?[]:M(r,n).map(([e,t])=>[e-o.x,t-o.y]).filter(([e,t])=>Math.hypot(e,t)<c);X=o&&{...o,...l.length===0?{}:{spares:l}},Y=n.lesson?Y??X:null;let u=`${x(n)}${Y===null?``:`lesson`}${s.words.length}`,d=X===null?[]:E(X),f=dt&&ut.some(e=>d.some(t=>N(e,t)>0));if(dt=!1,u!==J||f){J=u;let e=m.canvas.width/a;m.setTransform(e,0,0,e,0,0);let t=ut=A(m,r,s,n,d);Y!==null&&T(m,r,{...s,words:[...s.words,...t.map(e=>({text:``,of:`pen`,box:e}))]},Y,P.margin),_.needsUpdate=!0}tn(X)},tn=e=>{if(e===null){p.uGuessAt.value=[0,0,1,0];return}let t=`${e.r.toFixed(1)},${e.facing.toFixed(2)},${e.half.toFixed(2)},${e.says??``},${(e.spares??[]).map(e=>e.map(e=>e.toFixed(1))).join(` `)}`;t!==lt&&(lt=t,w(h,h.canvas.width,e),v.needsUpdate=!0),p.uGuessAt.value=[e.x,e.y,D(e),1]},Z=ie(Math.round(a+97)),nn=[],rn=.4,an=e=>{if((rn-=e)>0)return;rn=.25+Z()*.9;let t=g.canvas.width/a;nn.push({x:Z()*a*t,y:Z()*o*t,r:(1.6+Z()*Z()*6)*t}),nn.length>46&&nn.shift(),g.setTransform(1,0,0,1,0,0),g.fillStyle=`#fff`,g.fillRect(0,0,g.canvas.width,g.canvas.height);for(let[e,t]of nn.entries()){let n=Math.min(1,(e+6)/24);g.beginPath(),g.ellipse(t.x,t.y,t.r,t.r*.9,e,0,Math.PI*2),g.fillStyle=`rgba(92,102,102,${(.4*n).toFixed(3)})`,g.fill(),g.strokeStyle=`rgba(84,90,90,${(.24*n).toFixed(3)})`,g.lineWidth=1,g.stroke()}y.needsUpdate=!0},Q=0,on=0,$=0;return{get lean(){return W},frame(e,t){let r=R?I.ink.up:I.ink.down;for(let e of b){let t=performance.now();if(!e.ink(r))break;r-=performance.now()-t}let m=e.entities.find(e=>e.key===`held:map`),h=e.way?.scene!=null;R=!h&&m!==void 0&&m.at.y>=re.way.lift-1e-6;let g=!h&&m!==void 0&&!R;if(R||(z=0),R||(B=!1),Q=V(Q+(R||g?t/I.seconds.up:-t/I.seconds.down),0,1),on=V(on+(g?t/.25:-t/.35),0,1),Q<=0){s.style.display=`none`,W=0,dt=!0;return}ee(),$+=t,W+=(q()-W)*(1-Math.exp(-t/I.seconds.lean)),Math.abs(q()-W)<.004&&(W=q());let _=ct(H,le()),v=1-Math.exp(-t/.045);U.x+=(_.x-U.x)*v,U.y+=(_.y-U.y)*v;let y=Math.abs(_.x-U.x)+Math.abs(_.y-U.y)<.05;y&&Object.assign(U,_);let x=st(W),S=se(W/.75),C=1-(1-Q)**3,w=se((Q-.12)/.88),T=1-S,E=window.innerHeight,D=-E*(I.far.under+(1-C)*.95+on*.6),O=S*(a/2-U.x)*x+T*Math.sin($*.9)*2.2,k=D*(1-S)+S*(U.y-o/2)*x+T*Math.sin($*1.35)*1.8,A=W===1&&y;if(d.position.set(A?Math.round(O):O,A?Math.round(k):k,0),K!==null){let r=K;K=Math.min(1,K+t/I.seconds.turn),r<.5&&K>=.5&&(i=n[(n.indexOf(i)+1)%n.length],p.uSheet.value=b[n.indexOf(i)].texture,J=lt=``,en(e)),K===1&&(K=null)}let j=K===null?1:Math.max(.03,Math.abs(Math.cos(Math.PI*se(K))));d.scale.set(x*j,x,x),d.rotation.set(-(I.far.tilt+on*.75)*(1-S),0,T*.006*Math.sin($*.6)),p.uFold.value=I.fold.shut+(I.fold.open+(I.fold.near-I.fold.open)*S-I.fold.shut)*w,p.uWave.value=1.5*T*w,p.uTime.value=$,p.uSharp.value=-.75+.55*S,ne.value=.985+.015*Math.sin($*11.3)*Math.sin($*3.7),L.value.y=I.light.most+(I.light.atFace-I.light.most)*S,te.set(window.innerWidth/E*.5+.02*Math.sin($*.8),.5-.1*(1-S)+.015*Math.sin($*1.1));let M=a/2*Math.cos(p.uFold.value);f.forEach((e,t)=>{let n=t===0?-1:1;e.position.set(n*(M+S*34),-o*.2-S*40,0),e.rotation.set(0,0,n*.03)});let N=e.camera.at,P=1/0;for(let t of e.lamps)t.on&&(P=Math.min(P,Math.hypot(t.at.x-N.x,t.at.z-N.z)));let F=I.light.lamp*V(1-P/I.light.lampMetres,0,1)**1.5;oe.value.set(1,.7,.4).multiplyScalar(F),en(e),e.rain&&e.room?.below!==!0&&an(t),s.style.display=`block`,c.render(l,u)},dispose(){window.removeEventListener(`wheel`,de,!0),window.removeEventListener(`mousedown`,et,!0),window.removeEventListener(`mouseup`,tt,!0),window.removeEventListener(`mousemove`,nt,!0),window.removeEventListener(`contextmenu`,it,!0),window.removeEventListener(`blur`,rt);for(let e of b)e.dispose();t.dispose()}}}function W(e,t){let[n,r]=[32,12],i=new Float32Array((n+1)*(r+1)*2),a=[];for(let o=0;o<=r;o++)for(let s=0;s<=n;s++){let c=o*(n+1)+s;i[2*c]=s/n*e,i[2*c+1]=o/r*t,o<r&&s<n&&a.push(c,c+n+1,c+1,c+1,c+n+1,c+n+2)}let s=new o;return s.setAttribute(`at`,new p(i,2)),s.setAttribute(`position`,new p(new Float32Array(i.length/2*3),3)),s.setIndex(a),s}var G=1180;function ce(e){let t=b(`breach`),{mesh:n,write:a}=_(t,e),o=e<0?g(`map`):h(g(`map`)),s=new u(e*.42,-.9,.1).normalize().clone().applyQuaternion(o.turn.clone().invert());a(o.pose,s),n.position.copy(o.at),n.quaternion.copy(o.turn);let c=v(t),l=new r;return c.position.copy(o.at),c.quaternion.copy(o.turn).multiply(new i().setFromUnitVectors(new u(0,-1,0),s)).multiply(y),l.add(n,c),l.scale.setScalar(G),l}export{I as HOLD,U as createHeldPaper,H as createPaperStand};