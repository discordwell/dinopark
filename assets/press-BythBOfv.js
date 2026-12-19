import{D as e,Dt as t,H as n,Jn as r,Nn as i,Q as a,R as o,Sn as s,U as c,Yn as l,Z as u,at as d,et as f,hn as p,ht as m,j as h,l as ee,ot as g,p as _,qn as v,s as y,x as b}from"./three.core-B0OI2Xfd.js";import{$ as x,F as S,U as C,X as w}from"./look-DGwt-60A.js";var T=`#136372`,E=`#123849`,D=`#2ec4c7`,te=`#107e96`,O=`#ffb928`,k=`#ffe467`,A=`#ed4034`,ne=`#ff793a`,re=`#ae3537`,j=`#fff5d5`,ie=`#ffdd99`,ae=`#94ebe3`,oe=`#148363`,se=`#a7cf39`,M=Math.PI,N=2*M;function P(e){return()=>(e=Math.imul(1664525,e)+0x3c6ef35f>>>0)/4294967296}function ce(e,t){return[Math.sin(N*e/t),Math.cos(N*e/t)]}var F={enamel:0,print:1,lawn:2,walk:3,hide:4,lit:5,stop:6,ad:7,pin:8,cap:9,tooth:10,enamelRed:11,number:12,skin:13,paddock:14,leaflet:15,sky:16,water:17,bank:18,kerb:19,paving:20,display:21,flushed:22,threshold:23,tunnelFloor:24,brush:25,flank:26,joint:27,fence:28,lantern:29,cladding:30,alarm:31,lab:32,dome:33,rail:34,wire:35,moat:36,lagoon:37,glade:38,summit:39,shore:41,shade:42,slope:43,gateSign:44,outcrop:45,pond:46,security:47,shutter:48,awning:49,conduit:50,hatch:51,pelt:52,uniform:53,scotchlite:54,talon:55,spoor:56,runwaySign:58,garden:59,lens:60,socket:61,frontage:62,apron:63,rackGlass:64,counterSign:65,wayOut:66,aircraft:67,navigation:68,cone:69,track:74},le=class n{press;p=[];c=[];uv=[];matrix=new d;v=new r;surface=F.enamel;constructor(e){this.press=e}get vertexCount(){return this.p.length/3}get night(){return this.press.night}at(t,n,i,a=1,o=0,s=0){let c=this.matrix,l=new d().makeRotationFromEuler(new e(s,n,o,`YXZ`));l.scale(typeof a==`number`?new r(a,a,a):new r(...a)),this.matrix=c.clone().multiply(l.setPosition(...t)),i(),this.matrix=c}point(e,t,n,r){this.v.set(...e).applyMatrix4(this.matrix).toArray(this.p,this.p.length),this.c.push((t>>16)/255,(t>>8&255)/255,(t&255)/255,this.surface),this.uv.push(n/1024,1-r/1024)}tri(e,t,n,r){let i=parseInt(e.slice(1),16);this.point(t,i,0,0),this.point(n,i,0,0),this.point(r,i,0,0)}wash(e,t,n,r,i,a){let o=parseInt(e.slice(1),16),s=parseInt(t.slice(1),16);this.point(n,o,0,0),this.point(r,o,0,0),this.point(i,s,0,0),this.point(n,o,0,0),this.point(i,s,0,0),this.point(a,s,0,0)}quad(e,t,n,r,i,a){let o=parseInt(e.slice(1),16),[s,c,l,u]=a??[0,0,0,0];this.point(t,o,s,c+u),this.point(n,o,s+l,c+u),this.point(r,o,s+l,c),this.point(t,o,s,c+u),this.point(r,o,s+l,c),this.point(i,o,s,c)}label(e,t,n,r,i,a,o=!1,s=!1){let c=this.surface,l=this.c.length;if(this.surface=this.night&&c===F.number?F.number:o?F.ad:F.print,this.quad(`#ffffff`,[t-i/2,n-a/2,r],[t+i/2,n-a/2,r],[t+i/2,n+a/2,r],[t-i/2,n+a/2,r],e),s){let t=(2*e[0]+e[2])/1024;for(let e=l;e<this.c.length;e+=4)this.c[e]=-t}this.surface=c}panel(e,t,n,r,i,a){this.quad(e,[t-i/2,n-a/2,r],[t+i/2,n-a/2,r],[t+i/2,n+a/2,r],[t-i/2,n+a/2,r])}box(e,t,n,r,i,a,o){let s=t-i/2,c=t+i/2,l=n-a/2,u=n+a/2,d=r+o/2,f=r-o/2;this.quad(e,[s,l,d],[c,l,d],[c,u,d],[s,u,d]),this.quad(e,[c,l,f],[s,l,f],[s,u,f],[c,u,f]),this.quad(e,[s,l,f],[s,l,d],[s,u,d],[s,u,f]),this.quad(e,[c,l,d],[c,l,f],[c,u,f],[c,u,d]),this.quad(e,[s,u,d],[c,u,d],[c,u,f],[s,u,f]),this.quad(e,[s,l,f],[c,l,f],[c,l,d],[s,l,d])}lathe(e,t,n=10,r=!0){let i=t.map(([e,t,r,i=0,a=0])=>de(n,(n,o)=>[i+t*n,e,a+r*o]));et(this,i,(t,n)=>typeof e==`string`?e:e(n,t),!1,r)}post(e,t,n,r,i,a,o=i,s=8){this.lathe(e,[[n-a/2,i,i,t,r],[n+a/2,o,o,t,r]],s)}beam(e,n,i,a,o=a){let s=this.matrix,c=new r(...i).sub(new r(...n)),l=c.length(),u=new t().setFromUnitVectors(new r(0,1,0),c.normalize());this.matrix=s.clone().multiply(new d().makeRotationFromQuaternion(u).setPosition(...n)),this.box(e,0,l/2,0,a,l,o),this.matrix=s}disc(e,t,n,r,i,a,o=16,s=0){let c=Array.from({length:o},(e,c)=>{let[l,u]=ce(c,o),d=1+s*(.57*Math.sin(c*6*M/o)+.43*Math.cos(c*10*M/o));return[t+l*i*d,n,r+u*a*d]});for(let i=0;i<o;i++)this.tri(e,[t,n,r],c[i],c[(i+1)%o])}shadowVertices;silhouette;shadowShape(e){let t=new n(this.press);this.night||e(t),this.silhouette=t.p}endShadow(){this.shadowVertices=this.p.length/3}finish(e=!0){let t=new y;t.setAttribute(`position`,new h(this.p,3)),t.setAttribute(`paint`,new h(this.c,4)),t.setAttribute(`uv`,new h(this.uv,2)),t.computeVertexNormals();let n=new g(t,this.press.stock);return e&&!this.night&&(this.silhouette&&(t.userData.silhouette=new h(this.silhouette,3)),t.userData.casts=(this.silhouette?.length??this.p.length)/3,!this.silhouette&&this.shadowVertices!==void 0&&(t.userData.casts=this.shadowVertices)),n}};function ue(e,t={},n=()=>{}){return{root:e,clips:Object.keys(t),setPose:n,clipLength:e=>Object.hasOwn(t,e)?t[e]:0,dispose(){let t=new Set;e.traverse(e=>{e instanceof c&&e.dispose(),e instanceof g&&t.add(e.geometry)});for(let e of t)e.dispose()}}}function de(e,t){return Array.from({length:e},(n,r)=>t(...ce(r,e),r))}function et(e,t,n,r,i){let a=t[0].length;for(let i=1;i<t.length;i++){let o=t[i-1],s=t[i];for(let t=0;t<a;t++){let c=(t+1)%a;r?e.quad(n(i-1,t),o[t],s[t],s[c],o[c]):e.quad(n(i-1,t),o[t],o[c],s[c],s[t])}}if(i)for(let i of[0,t.length-1]){let o=t[i],s=!!i===r;for(let t=1;t<a-1;t++)e.tri(n(Math.max(0,i-1),t),o[0],o[s?t+1:t],o[s?t:t+1])}}function tt(e,t,n,r=8){et(e,t.map(([e,t,n,i,a=0])=>de(r,(r,o)=>[a+n*r,t+i*o,e])),(e,t)=>typeof n==`string`?n:n(e,t),!0,!0)}var I=`#081d25`,nt=`#b8fff2`,rt=`#ffe496`,it=`M5 1H23V3H5Z M13 3H15V5H13Z M1 4H3L5 8H9L11 5H18L23 10V12L20 14H10L8 11L1 9Z M15 7V11H21L17 7Z M11 14H13V16H11Z M17 14H19V16H17Z M8 16H22V18H8Z`,at=`M3 0H13L16 3V13L13 16H3L0 13V3Z`,ot=`M4 1.6H12L14.4 4V12L12 14.4H4L1.6 12V4Z`,st=`M9 3L3 9H7L5 14L13 6H9L11 3Z`;function L(e,t){e(at,t?rt:`#fa3820`),t||e(ot,`#310e15`),e(st,t?I:`#ff5136`)}function R(e){return(t,n)=>{e.fillStyle=n,e.fill(new Path2D(t),`evenodd`)}}var ct=e=>28+14*e;function lt(e,t,n=null){if(!Number.isInteger(e)||e<1||e>6)throw RangeError(`Expected 1–6 sockets`);let r=ct(e),i=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r} 22" shape-rendering="crispEdges">`;i+=`<rect width="${r}" height="22" fill="${I}" stroke="${t>=e?rt:`#538587`}" stroke-width="2"/>`;let a=(e,t)=>{i+=`<path d="${e}" fill="${t}" fill-rule="evenodd"/>`};i+=`<g transform="translate(2 2)">`,a(it,nt);for(let r=0;r<e;r++)i+=`</g><g transform="translate(${28+r*14} 5) scale(.75)">`,r===n&&r<t&&a(`M-2 -2H18V18H-2Z`,`#ffffff`),L(a,r<t);return{svg:i+`</g></svg>`,width:r,height:22}}function ut(e,t,n,r=24){e.save(),e.translate(t,n),e.scale(r/24,r/24),e.translate(-12,-9),e.fillStyle=`#fff5d5`,e.fillRect(-3,-3,30,24),e.fillStyle=I,e.fillRect(-1,-1,26,20),R(e)(it,nt),e.restore()}function dt(e,t,n,r=16,i=!1){e.save(),e.translate(t,n),e.scale(r/16,r/16),e.translate(-8,-8),e.lineWidth=4,e.strokeStyle=`#fff5d5`,e.stroke(new Path2D(at)),e.lineWidth=1.9,e.strokeStyle=I,e.stroke(new Path2D(at)),L(R(e),i),e.restore()}var z=[209,337,504];function en(e){for(let[t,n]of z.entries())e.save(),e.scale(2,2),e.translate(0,n),e.beginPath(),e.rect(0,0,56,6),e.clip(),e.translate(0,-6*t),e.fillStyle=I,e.fillRect(0,0,56,18),R(e)(it,nt),e.translate(24,0),L(R(e),!1),e.translate(16,0),L(R(e),!0),e.restore()}function tn(e,t,n,r,i,a=!1){let o=t.length,s=i*(o?22/ct(o):.8);e.surface=a?F.frontage:F.wayOut;let c=`#`+(o*65536+t.filter(Boolean).length*256).toString(16).padStart(6,`0`);e.quad(c,[-i/2,n-s/2,r],[i/2,n-s/2,r],[i/2,n+s/2,r],[-i/2,n+s/2,r],[a?-3072:0,0,1024,1024]),e.surface=F.enamel}function nn(e,t,n){e.surface=F.wayOut,e.quad(t?`#0001ff`:`#0000ff`,[-1.19,n-1.19,0],[1.19,n-1.19,0],[1.19,n+1.19,0],[-1.19,n+1.19,0],[0,0,1024,1024])}var rn=`
  if(paint.w==${F.wayOut}. && paint.b>.5) {
    vec4 pivot=viewMatrix*transform*vec4(0.,position.y-(uv.y-.5)*2.38,0.,1.);
    pivot.z+=.22;
    float span=max(2.38*projectionMatrix[1][1]*viewport.y*.5, -pivot.z*16.);
    gl_Position=projectionMatrix*pivot;
    gl_Position.xy+=(uv-.5)*2.*span/viewport;
  }
  if(paint.w==${F.frontage}. && uv.x < -1.) {
    // Minimum angular size in the 180-row print. Pin the bottom to the
    // vault, retaining the depth of its nearest wall.
    vec4 pivot=viewMatrix*transform*vec4(0.,4.45,0.,1.);
    pivot.xyz*=1.-10.6/max(length(pivot.xyz),11.);
    gl_Position=projectionMatrix*pivot;
    float columns=28.+14.*floor(paint.r*255.+.5);
    float scale=max(-pivot.z,10.2*projectionMatrix[1][1]*viewport.y*.5/columns);
    vec2 grid=viewport*.5;
    gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)*gl_Position.w/grid;
    gl_Position.xy+=vec2((uv.x+2.5)*columns,uv.y*22.)*2.*scale/viewport;
    gl_Position.z=min(gl_Position.z,gl_Position.w-.008);
    printUV.x+=3.;
    ink.w=${F.wayOut}.;
  }
`,an=`
  vec3 cutInk(vec2 p) {
    float row=floor(clamp(p.y,0.,17.99))+.5;
    float strip=row<6.?${z[0]}.:row<12.?${z[1]}.:${z[2]}.;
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
`;function on(e){let t=new o,n=new Map;for(let{key:t,asset:r}of e){let e=0;r.root.traverseVisible(r=>{if(!(r instanceof g))return;let i=t===`person.guest`?r.name:t+`#`+e++,a=n.get(i)??[];a.push(r),n.set(i,a)})}let r=new d,i=new _(0,0,0),a=new _(1,0,0),s=Array.from(n.values(),e=>{let{geometry:n,material:r}=e[0],i=e.reduce((e,t)=>e+(t instanceof c?t.count:1),0),a=new c(n,r,i);return a.name=e[0].name,e.forEach((e,t)=>{e.userData.skin&&a.setColorAt(t,new _().setHex(e.userData.skin,f))}),t.add(a),{mesh:a,sources:e}});function l(){for(let{asset:t}of e)t.root.updateMatrixWorld(!0);for(let{mesh:e,sources:t}of s){let n=0;for(let o of t)if(o instanceof c)for(let t=0;t<o.count;t++)o.getMatrixAt(t,r),e.setMatrixAt(n++,r.premultiply(o.matrixWorld));else o.userData.flushed!==void 0&&(e.setColorAt(n,o.userData.flushed?a:i),e.instanceColor.needsUpdate=!0),e.setMatrixAt(n++,o.matrixWorld);cn(e)}}return l(),{root:t,update:l,dispose(){for(let{mesh:e}of s)e.dispose()}}}function sn(e){return on(e.map(e=>({key:`pack`,asset:e})))}function cn(e){e.instanceMatrix.needsUpdate=!0,e.boundingBox=null,e.computeBoundingSphere()}function ln(e,t){return t?{...e,lights:t,make(n,r){let i=e.make(n,r);if(r!==`breach`)return i;let{root:a,setPose:o}=i;return a.userData.lights=t(null,0),i.setPose=(e,n)=>{o(e,n),a.userData.lights=t(e,n)},i}}:e}function un(e,t=e.userData.lights??[]){if(!t.length)return[];e.updateWorldMatrix(!0,!1);let n=new r;return t.map(([t,r,i,a,o,s])=>(n.set(t,r,i).applyMatrix4(e.matrixWorld),s?[n.x,n.y,n.z,a,o,s]:o?[n.x,n.y,n.z,a,o]:[n.x,n.y,n.z,a]))}function dn([,e,,t,n,r]){let i=Math.abs(t);return i?r===`runway`?[5.4,.98,.086,1.15]:r===`flare`?[7.1,2.12,.048,.18]:r===`sodium`?[6.6,1.29,.076,1.65]:r===`torch`?[Math.hypot(e,6.5),1.1,.05,.66]:r===`arc`?[3.6,.69,.12,.61]:n===`walk`||e===6.07&&t>0?[10.4,1.86*i/11,.014,2.35]:n===`live`||n===`fault`||t===-7&&e>=9?[13.5,1.58,.006,2.5]:n===`shelter`?[4.5,.77,.12,.96]:n===`staffed`?[5.4,.86,.08,1.31]:n===`command`?[7,.96,.06,2.3]:n===`fence`?i<1?[4.8,.73,.09,1.19]:[7.7,1.12,.038,1.65]:i<1?[3.5,i,.17,.7]:[Math.min(9,4+.6*i),Math.min(1.72,.52+.14*i),.048,1.57]:[1,0,0,1]}var er={fog:{near:10,far:34,bank:.246,sharpness:3.84,at:.042,colour:[0,0,0]},interior:!1,ambient:.012,lambert:.024,toward:[.5,.8,-.3],lamp:{reach:9,spread:.14,cap:2.2,wrap:.08},eye:{power:.72,spread:7,from:2,by:16},glow:{strength:.055,white:1.85,red:2.9,from:8,by:32},wet:{exponent:63,strength:.41,within:14},mist:{height:.85,sharpness:.65,from:6,by:20,strength:.065},sheen:{...S},feet:0};function tr(e,t){t.interior!==void 0&&(e.interior=t.interior);for(let n of[`ambient`,`lambert`,`feet`])t[n]!==void 0&&(e[n]=t[n]);t.toward&&(e.toward=[...t.toward]);for(let n of[`lamp`,`glow`,`wet`,`mist`,`sheen`])t[n]&&Object.assign(e[n],t[n]);typeof t.eye==`number`?e.eye.power=t.eye:t.eye&&Object.assign(e.eye,t.eye),Array.isArray(t.fog)?[e.fog.near,e.fog.far]=t.fog:t.fog&&(Object.assign(e.fog,t.fog),t.fog.colour&&(e.fog.colour=[...t.fog.colour]))}var nr=`
struct BrochureFog { float near, far, bank, sharpness, at; vec3 colour; };
struct BrochureLamp { float reach, spread, cap, wrap; };
struct BrochureEye { float power, spread, from, by; };
struct BrochureWet { float within, exponent, strength; };
struct BrochureGlow { float strength, red, white, from, by; };
struct BrochureMist { float height, sharpness, from, by, strength; };
struct BrochureSheen { float strength, grazing, from, by; };
struct BrochureModel {
  bool interior;
  float ambient, lambert, feet;
  vec3 toward;
  BrochureFog fog;
  BrochureLamp lamp;
  BrochureEye eye;
  BrochureWet wet;
  BrochureGlow glow;
  BrochureMist mist;
  BrochureSheen sheen;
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
`,B=e=>`vec3(`+e.map(e=>e.toFixed(4)).join(`,`)+`)`,rr=`
${nr}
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
const vec3 signal=${B(x.signal)};
float luma(vec3 c){ return dot(c,${B(x.luma)}); }
vec3 copy(float x) {
  return ${B(x.paper[0])}*x+${B(x.paper[1])}*x*x;
}
vec3 screen(vec3 color,float gradient){
  const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 p=ivec2(gl_FragCoord.xy)%4;
  float stepper=(d[p.x+4*p.y]+.5)/16.;
  float peak=max(color.r,max(color.g,color.b));
  if(peak<.031) return vec3(0.);
  stepper=mix(.5,stepper,gradient*smoothstep(.03,.10,peak));
  return floor(clamp(color,0.,1.)*${x.levels}.+stepper)/${x.levels}.;
}
vec3 screen(vec3 color){ return screen(color,0.); }
float vignette(vec2 spot) {
  return 1.-${x.vignette.strength}*smoothstep(${x.vignette.from},${x.vignette.to},length(spot));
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
  bool water=kind==${F.water} || kind==${F.pond};
  float crest=0.;
  if(water) crest=sin(world.z*21.+world.x*2.+time*2.)+
                  .72*sin(world.z*32.-world.x*3.7-time)+.49*sin(world.x*7.+world.z*9.);
  float closeUp=.77*(1.-smoothstep(.59,.91,distanceToEye));
  int count=lightCount(world.y);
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
  float torch=dp.eye.power*exp(-dot(spot,spot)*dp.eye.spread)*(max(0.,dot(-eye,n))+reflective)*(1.-smoothstep(dp.eye.from,dp.eye.by,distanceToEye));
  if(!dp.interior) {
    // The low edge of the existing eye light returns from paving and mud.
    // Keep it attached to the sight, even where a run has no working lamp.
    vec2 aim=spot+vec2(.035,.195);
    float pool=max(0.,1.-dot(aim,aim)*dp.eye.spread*.45);
    float fill=dp.eye.power*pool*pool*(.39+.72*max(0.,dot(-eye,n))+reflective);
    float low=max(torch*.75,fill*(1.-smoothstep(dp.eye.from,min(10.,dp.eye.by),distanceToEye)));
    torch=mix(torch,low,smoothstep(.59,.91,distanceToEye));
    torch*=1.-.8*smoothstep(.09,.37,bounce.r-bounce.b);
  }
  light+=torch+dp.feet*max(n.y,0.)*(1.-smoothstep(0.,4.,distanceToEye));
}
`;function ir(e,t,n=!1){e.traverse(e=>{if(!(e instanceof g))return;let r=e.geometry.getAttribute(`paint`),i=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++){let a=r.getW(e);a!==F.print&&a!==F.ad&&a!==F.number&&(n&&i.setY(e,-1),i.setX(e,a===F.scotchlite?a:t))}})}function ar(e,t=!1){let n=!1;return r=>{n!==r&&(n=r,e.traverse(e=>{if(!(e instanceof g))return;let r=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++)r.setY(e,n?-2:t?-1:1);r.needsUpdate=!0}))}}var or=`
  int coat=int(printUV.x+.5);
  if(coat>=${F.pelt} && coat<=${F.spoor}) {
    bool cloth=coat==${F.uniform} || coat==${F.scotchlite};
    float grain=cloth ? .72+.34*dirt : .89+.16*texture2D(scales,(local.zy+local.x*.43)/1.65).r;
    if(fold) grain*=clamp(dirt*1.36,.44,1.08);
    // Hollow cheeks and mud rubbed into the low, forward-facing planes.
    float mud=(1.-smoothstep(.16,.49,world.y))*(.42+.28*sin(local.x*18.+local.y*5.));
    float rim=pow(1.-clamp(dot(-eye,n),0.,1.),3.);
    float pool=max(0.,light-dp.ambient-dp.lambert*max(0.,dot(n,normalize(dp.toward))));
    float key=min(.93,pool*(cloth?1.26:1.22));
    // Some hide sees the diffuser even when the overhanging brow
    // blocks direct light. Preserve colour on low and distant animals.
    if(coat==${F.pelt}) {
      float wrap=0.;
      for(int i=0;i<16;i++) if(lamps[i].w>0.) {
        float f=max(0.,1.-length(lamps[i].xyz-world)/dp.lamp.reach);
        wrap=max(wrap,f*f*min(lamps[i].w,11.));
      }
      float farSide=smoothstep(11.,24.,distanceToEye);
      key=max(key,min(.42+.22*farSide,wrap*(.38+.18*farSide)));
      // The throat and tail flag of a hatchling occupy barely a pixel.
      // Preserve the pale band across a low, wet surface in a pool.
      if(kind==${F.tooth} || flush) mud*=.13;
      if(kind==${F.tooth}) key+=.22*smoothstep(0.,.45,wrap);
    }
    float fill=(cloth?.15:.11)*smoothstep(0.,.14,pool);
    if(coat==${F.spoor}) {
      mud=0.;
      key=min(1.,pool*2.1);
    }
    // The prone uniform, steel and wet ground take a glancing beam.
    // Keep the reflection below the direct light ceiling and let it
    // disappear completely outside the original torch and lamp pools.
    if(printUV.y<-.5) {
      float caught=smoothstep(.0001,.004,pool);
      mud*=.28;
      key=max(key,(coat==${F.spoor}?.71:.63)*caught);
      if(coat==${F.scotchlite}) key=max(key,.84*caught);
    }
    if(coat==${F.scotchlite}) key+=(printUV.y<-.5?.14:.48)*smoothstep(0.,.07,pool);
    if(coat==${F.talon}) key*=.85;
    vec3 skin=mix(base,vec3(luma(base)),cloth?.17:.22)*vec3(.89,.92,.84);
    if(flush) skin=signal*(.82+.45*luma(base));
    if(kind==${F.pin}) skin=vec3(1.3,1.29,.96);
    if(kind==${F.tooth}) skin*=1.16;
    // Pale exposed teeth and rubbed hems catch an oblique light. No
    // self-lit body when the lamp goes out. A flare colours the dim side.
    paint=skin*grain*(key+fill+rim*key*.33)*(1.-mud);
    // At twenty metres the prone jacket is four print rows high.
    // Carry the lamp return across adjacent facets before the fog pass.
    if(printUV.y < -1.5) {
      float glint=smoothstep(8.,19.,distanceToEye)*smoothstep(.001,.03,pool);
      paint+=skin*glint*(cloth?1.57:.49);
      if(kind==${F.pin}) paint=vec3(.04)*key;
    }
    bounce*=.56+.44*base;
    stock=.14+.86*luma(base);
    if(coat==${F.talon} && kind==${F.lit}) paint=vec3(.96,.94,.71);
    if(coat==${F.talon} && kind==${F.enamelRed}) paint=vec3(.16,.055,.034);
  }
`;function sr(e){e.surface=F.lens,e.at([0,1.7,.505],-Math.PI/2,()=>{e.panel(`#ffcc72`,0,0,-.7,2.55,1.95),e.quad(`#ffdf90`,[-1.2,.57,-.72],[1.2,.57,-.72],[1.2,.57,1.21],[-1.2,.57,1.21]),e.panel(`#a86a30`,0,.695,1.21,2.41,.26),e.panel(`#fff5bd`,0,.66,1.22,1.85,.115),e.quad(`#ad6838`,[-1.2,-.85,1],[1.2,-.85,1],[1.2,-.85,-.72],[-1.2,-.85,-.72]);for(let t of[-1,1]){let n=t*1.19;e.quad(`#d78434`,[n,-.85,-.72],[n,-.85,1],[n,.85,1],[n,.85,-.72]),e.panel(`#62371f`,t*.58,.29,-.64,.93,.45),e.panel(`#475e63`,t*.58,.29,-.62,.76,.33),e.box(`#493436`,t*.58,-.22,-.41,.82,.72,.14);for(let n of[-1,1])e.panel(`#ce7a2a`,t*.58+.21*n,-.22,-.33,.083,.72);e.panel(`#ffe38d`,t*.58,-.41,-.32,.47,.1),e.box(`#522f20`,n,-.02,1.14,.09,1.74,.092),e.panel(`#ffcf6c`,n,0,1.2,.054,1.43)}e.box(`#633a22`,0,-.8,-.18,2.25,.39,.62),e.box(`#ffcb57`,0,-.86,1,2.47,.078,.44),e.box(`#fffcde`,0,.84,1,2.46,.096,.17),e.box(`#183e4a`,0,-1.14,1.32,1.84,.13,.42),e.panel(`#fff395`,0,-1.12,1.54,1.82,.086);for(let t of[-1,1])e.box(`#ffce61`,t*.79,-1,1.34,.096,.28,.11)}),e.surface=F.aircraft,e.box(`#163345`,-1.04,1.71,-1.35,.095,1.81,1.24),e.surface=F.lens,e.at([-1.1,1.71,-1.35],-Math.PI/2,()=>{e.panel(`#50777c`,0,.31,0,.92,.67),e.panel(`#ffbe3b`,0,-.36,0,1.23,.18)})}function cr(e){let t=e.vertexCount;e.surface=F.navigation;for(let[t,n,r,i]of[[1.34,2.15,1.88,`#ff2006`],[-1.34,2.15,1.88,`#20ff76`],[0,3.78,-6.18,`#ffffff`]])e.quad(i,[t-.1,n-.1,r],[t+.1,n-.1,r],[t+.1,n+.1,r],[t-.1,n+.1,r],[0,0,1024,1024]);let n=e.vertexCount;e.surface=F.cone;let r=(e,t)=>{let n=e*N/12,r=.12+.8*t;return[Math.cos(n)*r,.94-.86*t,3.12+Math.sin(n)*r]};for(let t=0;t<12;t++)e.quad(`#ffffff`,r(t,1),r(t+1,1),r(t+1,0),r(t,0),[0,0,1024,1024]);return r=>{r.frustumCulled=!1;let i=r.geometry,a=i.getAttribute(`paint`),o=e.press.stock,{blending:s,blendSrc:c,blendDst:l}=o;return r.onBeforeRender=()=>{i.drawRange.count===1/0&&(o.blending=5,o.blendSrc=204,o.blendDst=205)},r.onAfterRender=()=>{o.blending=s,o.blendSrc=c,o.blendDst=l},(e,o)=>{let s=e===`heliFar`,c=e===`heliNear`,l=e===`heliWait`;r.renderOrder=c?11:0,i.setDrawRange(s?t:0,s?n-t:c?1/0:l?n:t);let u=o%1<.126||o%1>.24&&o%1<.32;for(let e=t+12;e<n;e++)a.setX(e,+!!u);let d=.5+.5*Math.sin(N*o/4);for(let e=n;e<a.count;e++)a.setX(e,d);a.needsUpdate=!0}}}var lr=`
  if(paint.w==${F.navigation}.) {
    vec3 anchor=position-vec3((uv-.5)*.2,0.);
    vec4 centre=viewMatrix*transform*vec4(anchor,1.);
    float far=smoothstep(18.,75.,-centre.z);
    bool tail=paint.b>.95;
    float size=tail?mix(1.,6.,paint.r):3.+far;
    gl_Position=projectionMatrix*centre;
    vec2 spread=tail?vec2(0.,6.):vec2(4.5*sign(anchor.x),0.);
    gl_Position.xy+=2.*((uv-.5)*size+spread*far)*gl_Position.w/viewport;
  }
  if(paint.w==${F.cone}.) {
    float f=1.-uv.y;
    vec3 shaft=vec3(position.x,0.,position.z-3.12);
    vec3 point=vec3(0.,.94,3.12)+shaft*(.12+3.85*f)/(.12+.8*f);
    point+=vec3(mix(-6.,6.,paint.x),-17.,2.)*f;
    world=(transform*vec4(point,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    norm=mat3(transform)*normalize(shaft);
  }
  if(paint.w>=${F.aircraft}. && paint.w<=${F.cone}.)
    gl_Position.z=min(gl_Position.z,gl_Position.w-.0078);
`,ur=`
  if(kind==${F.aircraft}) {
    float diffuse=.73+.28*dot(n,normalize(vec3(.3,1.,.6)));
    float air=.32*fog+.68*smoothstep(34.,100.,distanceToEye);
    outputInk(mix(base*diffuse,haze,air),1.,air);
    return;
  }
  if(kind==${F.navigation}) {
    if(base.b>.95 && base.r<.5) discard;
    float r=length(printUV-.5);
    if(r>.54) discard;
    outputInk(base*(1.5-r),1.,0.);
    return;
  }
  if(kind==${F.cone}) {
    if(!gl_FrontFacing) discard;
    float path=printUV.y;
    float strength=smoothstep(0.,.64,path)*(.13+.64*path*path);
    float centre=pow(abs(dot(normalize(n),eye)),.7);
    outputInk(vec3(.8,.96,1.),1.,0.);
    gl_FragColor.a=strength*centre;
    return;
  }
`,dr=[-1,1],V=e=>Math.min(1,Math.max(0,e));function H(e){let t=V(e);return t*t*(3-2*t)}function ei(e,t,n,r,i,a,o,s,c=0,l=0){t.position.set(0,-r,c),n.position.set(0,-i,l);let u=Math.atan2(c,r),d=Math.atan2(l,i);r=Math.hypot(r,c),i=Math.hypot(i,l);let f=Math.min(r+i,Math.max(Math.abs(r-i)+1e-4,Math.hypot(a,o))),p=Math.atan2(a,o),m=(e,t)=>Math.acos(Math.min(1,(e*e+f*f-t*t)/(2*e*f)));e.rotation.x=u-p-m(r,i),t.rotation.x=d-p+m(i,r)-e.rotation.x,n.rotation.x=s-e.rotation.x-t.rotation.x}var ti=e=>{let t=Math.sin(e*12.9898+4.1414)*43758.5453;return t-Math.floor(t)};function ni(e,t=1){let n=e/t,r=Math.floor(n/C.lookSeconds),i=n-r*C.lookSeconds,a=e=>ti(e)<.33?0:2*ti(e+.5)-1,o=a(r-1)+(a(r)-a(r-1))*H(i/C.snapSeconds),s=.65*Math.sin(N*n/C.shiftSeconds)+.35*Math.sin(N*n/(C.shiftSeconds*1.73)),c=n/C.flickSeconds%1,l=c<.28?Math.sin(N*c/.28)*Math.sin(M*c/.28):0,u=n/C.feintSeconds%1;return{look:o,shift:s,flick:l,feint:u<.08?H(u/.08):u<.3?1-H((u-.08)/.22):0}}function ri(e,t){let n=e-Math.floor(e),r=V((n-t)/(1-t)),i=Math.sin(M*r)**2;return{forward:n<t?1-2*n/t:-Math.cos(M*r),lift:i,swing:r}}var ii=new WeakMap;function ai(e,t,n){let r=ue(e,t,n);return ii.set(r,n),r}function oi(e,t,n,r=1){let i=ii.get(e);i?i(`warn`,t,{metres:n,lift:V(r)}):e.setPose(`warn`,t)}function si(e,t,n,r=.6){let i=ri(e.metres/t+n,r);return{reach:t*r*.5*i.forward,lift:i.lift*e.lift}}function ci(e,t,n){let r=n.map(n=>{let r=new c(n.finish().geometry,e.stock,2);return t.add(r),r}),i=dr.map(()=>{let e=n.map(()=>new o);for(let t=1;t<e.length;t++)e[t-1].add(e[t]);return e});return e=>{i.forEach((t,n)=>{e(dr[n],t),t[0].updateMatrixWorld(!0),r.forEach((e,r)=>e.setMatrixAt(n,t[r].matrixWorld))}),r.forEach(cn)}}function li(e,t){let n=new d,r=1/0;function i(e,a){if(e===t)return;e.updateMatrix();let o=a.clone().multiply(e.matrix);if(e instanceof g){let t=e.geometry.getAttribute(`position`),i=e instanceof c?e.count:1;for(let a=0;a<i;a++){e instanceof c?(e.getMatrixAt(a,n),n.premultiply(o)):n.copy(o);let i=n.elements;for(let e=0;e<t.count;e++)r=Math.min(r,i[1]*t.getX(e)+i[5]*t.getY(e)+i[9]*t.getZ(e)+i[13])}}for(let t of e.children)i(t,o)}i(e,new d),e.position.y-=r}function ui(e,t,n,r,i,a,o,s=1/0){let c=Math.max(1e-8,t.distanceTo(n)),l=Math.min(s,(r*r-i*i+c*c)/(2*c)),u=Math.sqrt(Math.max(0,r*r-l*l));o.subVectors(n,t).normalize(),a.addScaledVector(o,-a.dot(o)).normalize(),e.copy(t).addScaledVector(o,l).addScaledVector(a,u)}function di(e,t,n=!1,r=!1){function i(e,t){let{geometry:i}=e,a=i.getAttribute(`paint`),o=i.getAttribute(`position`),s=[];for(let e=0;e<a.count;e++){if(a.getW(e)!==F.display)continue;let t=o.getX(e),i=o.getY(e),c=Math.max(0,-o.getZ(e)),l=Math.sign(t)*(n?c*(r?1.83:1.21):Math.max(0,i-.12)*(r?.15:.38)),u=n?c*Math.max(0,i*(r?2.1:4.4)-.34):r?Math.max(0,i-.16)*.55:0;s.push({i:e,x:t,y:i,flare:l,rise:u,color:[a.getX(e),a.getY(e),a.getZ(e)]})}if(s.length)return e.userData.flushed=!1,r=>{e.userData.flushed=r;for(let{i:e,x:i,y:c,flare:l,rise:u,color:d}of s)a.setW(e,r?F.flushed:F.display),t&&(o.setXY(e,r?i+l:i,r?c+u:c),n&&(r?a.setXYZ(e,1,.91,.72):a.setXYZ(e,...d)));a.needsUpdate=!0,t&&(o.needsUpdate=!0,i.computeVertexNormals(),i.boundingBox=i.boundingSphere=null)}}let a=e.map(e=>i(e,!1));t&&a.push(i(t,!0));let o=!1;return e=>{if(e!==o){o=e;for(let t of a)t?.(e)}}}var ea=.38;function ta(e,t){let n=H(t/.075)-H((t-.075)/.17),r=H((t-.13)/.1)-H((t-.23)/.15);e.position.set(-.048*n+.014*r,.042*n-.009*r,.019*n),e.rotation.set(.032*n,.026*n,-.127*n+.022*r)}function na(e,t,n=1){let r=e.geometry.getAttribute(`position`),i=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++){let a=r.getX(e),o=r.getY(e),s=r.getZ(e),c,l;t===`rifle`?(c=(s+.05)/.114,l=(o-.073+.49*a)/.054):t===`hand`?(c=(n*a+.012-.36*o)/.05,l=(o-(n<0?.03:.004)-.18*s)/.056):(c=(n*a+.014)/.063,l=(o-.251+.47*n*a)/.044),i.setXY(e,c,l-16)}}var ra=`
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
`,U=[209,337,504],ia=224,aa=34;function oa(e){let t=(t,n,r,i,a)=>{e.fillStyle=t,e.fillRect(n,r,i,a)},n=`#0b171e`,r=`#fff2af`;for(let[i,a]of U.entries())for(let o=0;o<5;o++){if(e.save(),e.scale(2,2),e.translate(ia+aa*o,a),e.beginPath(),e.rect(0,0,aa,6),e.clip(),e.translate(0,-6*i),o<4){let e=o>=2;if(t(n,0,3,34,15),t(`#ffa225`,0,3,34,e?4:2),t(n,11,0,12,7),t(r,13,0,8,5),t(r,15,5,4,1),e&&t(r,12,0,10,7),!e){t(n,16,1,2,3),t(n,15,2,4,1);for(let e=3;e<33;e+=4)t(`#dbc58e`,e,7,2,1);t(`#264349`,1,15,32,2),t(`#532e1b`,1,17,32,1),t(`#713e27`,0,5,34,1)}if(o%2==0)t(`#efa044`,2,e?10:9,8,e?8:9),t(r,2,e?10:9,8,2),t(`#ffcf72`,15,e?10:9,17,6),e||(t(`#855237`,2,11,2,7),t(`#4e3027`,4,12,4,6),t(`#e99434`,11,9,1,9),t(`#edc989`,14,15,18,1),t(n,22,9,2,6),t(`#b77535`,14,14,18,1));else for(let n of[2,e?21:19])t(`#ffbf5a`,n,e?10:9,e?11:13,6),e||t(r,n,9,13,1)}else{t(n,0,0,34,18),t(`#4eaaaa`,0,0,34,1),t(`#234145`,1,16,32,2),t(`#396061`,14,14,6,4);for(let e of[1,27])t(`#2d585b`,e,2,6,16),t(`#c1fff5`,e,7,6,3),t(`#598a82`,e,10,6,2)}e.restore()}}var sa=`
  if(paint.w==${F.frontage}. && uv.x>0. && uv.x<292./512. && gl_Position.w>110.) {
    vec4 pivot=projectionMatrix*viewMatrix*transform[3];
    vec2 centre=pivot.xy/pivot.w*viewport*.5;
    vec2 pixel=gl_Position.xy/gl_Position.w*viewport*.5;
    float side=sign(pixel.x-centre.x);
    vec2 fit=vec2(side*ceil(side*pixel.x+.35),
                  floor(centre.y+.5)+ceil(max(0.,pixel.y-centre.y)+.9*uv.y));
    if(uv.y==0.) fit.y=floor(centre.y+.5);
    gl_Position.xy=mix(pixel,fit,smoothstep(110.,210.,gl_Position.w))*2./viewport*gl_Position.w;
  }
`,ca=`
  vec4 frontage(vec2 uv, float metres, float facing) {
    float row=clamp((1.-uv.y)*18.,0.,17.99);
    float x=uv.x*512.;
    float y=row<6.?${U[0]}.:row<12.?${U[1]}.:${U[2]}.;
    if(x<292.) {
      // A nearly edge-on return has only the strip under the eave.
      // A second white shield here can resolve as a detached pin light.
      if(facing<.48 && row<7.) x=262.;
      // The shield loses its cross before the two panes lose their divider.
      if(metres>118. || (metres>65. && row<5.)) x+=68.;
    }
    return texture2D(sheet,vec2(x,512.-y-mod(row,6.))/512.);
  }
`;function la(e,t,n,r,i){e.quad(`#ffffff`,[-n/2,0,t],[n/2,0,t],[n/2,r,t],[-n/2,r,t],[(ia+aa*i)*2+.1,0,67.8,1024])}function ua(e){e.surface=F.apron,e.quad(`#ffbd60`,[-1,.064,1],[1,.064,1],[1,.064,-1],[-1,.064,-1]),e.surface=F.frontage;for(let t=0;t<4;t++)e.at([0,0,0],t*M/2,()=>{la(e,t%2?3.4:2.5,t%2?5:6.8,4.77,+!!t)})}function da(e){e.surface=F.frontage;for(let t=0;t<4;t++)e.at([0,0,0],t*M/2,()=>{la(e,9.92,13.42,8,4),e.at([8.315,4,8.315],M/4,()=>e.panel(`#1e3d41`,0,0,0,4.64,8))}),e.at([-6.56,0,-6.56],t*M/2,()=>{e.panel(`#193139`,0,9.5,2.17,4.34,3.2),e.panel(`#68b9b9`,0,11.6,2.17,4.34,1),e.panel(`#193139`,0,12.42,2.17,4.34,.64)})}function eo(e,t,n,i){let a=new r;e.frustumCulled=!1,e.geometry.setDrawRange(0,t),e.onBeforeRender=(r,o,s)=>{e.worldToLocal(a.setFromMatrixPosition(s.matrixWorld));let c=Math.abs(a.x),l=Math.abs(a.z);i&&a.y>=i.y&&c<9&&l<9&&c+l<15?e.geometry.setDrawRange(0,i.end):c*c+l*l>n*n?e.geometry.setDrawRange(t,c*c+l*l>320**2?0:1/0):!i&&c*c+l*l>324&&e.geometry.setDrawRange(0,t+6)},e.onAfterRender=()=>e.geometry.setDrawRange(0,t)}var W=256,G={meadow:0,seed:1,scrub:2,shell:3,ochre:4},to=function(){let e=new Uint8Array(W*W*4).fill(128);for(let t=3;t<e.length;t+=4)e[t]=G.shell;if(typeof document>`u`)return e;let t=document.createElement(`canvas`);t.width=t.height=W;let n=t.getContext(`2d`);for(let[t,r]of[[`M-10 2L-6 0L0 0L-5 -8L2 -4L3 -12L6 -3L11 -5L6 2L1 4Z`,`M0 0L3 -12L4 -1L11 -5L5 2Z`],[`M-14 2L-4 -3L2 0L-3 -11L3 -9L6 -2L14 -3L10 3L3 5Z`,`M-12 1L-4 -3L2 0L-3 -11L4 -3L3 2L14 -3L7 3Z`],[`M-10 1L-6 -3L1 -5L7 -2L8 1L3 4L-4 4ZM11 5L15 4L14 7Z`,`M-9 1L-4 -3L2 -4L5 -1L1 2ZM11 4L15 3L14 5Z`]].entries()){let i=P(212);n.fillStyle=`#808080`,n.fillRect(0,0,W,W);for(let e=0;e<4;e++)for(let t=0;t<4;t++){n.save(),n.translate(64*t+18+28*i(),64*e+15+31*i());let a=.57+.53*i();n.scale(i()>.5?a:-a,a),n.rotate(.91*(i()-.5));for(let i=0;i<2;i++){n.fillStyle=i?`#eeeeee`:`#222222`;let a=i?`M-10 0L2 -3L9 0L-1 1Z`:`M-9 0L7 -1L4 2L-2 3Z`;n.fill(new Path2D((t+e*3)%3==1?a:r[i]))}n.restore()}let a=n.getImageData(0,0,W,W).data;for(let n=0;n<e.length;n+=4)e[n+t]=a[n]}return e}();function no(e,t,n){let r=24*e,i=24*t,a=to.slice(),o=new Uint8Array(W*W);for(let n=0;n<=2*(t+12);n++)for(let r=0;r<=2*(e+12);r++){let i=r-12,o=n-12,s=Math.min(i,o,e*2-i,t*2-o),c=Math.sin(.29*i+.42*o)+.67*Math.cos(.49*i-.28*o)+.36*Math.sin(.67*o+.83*i),l=Math.cos(.46*i-.24*o)+.78*Math.sin(.31*o+.25*i)+.26*Math.sin(.82*o),u=.56+.69*Math.sin(.48*i+.31*o)+.74*Math.cos(.34*i-.59*o),d=c>.42?G.seed:l<-.55?G.scrub:G.meadow,f=s<Math.min(1.35,3.4*u)-2.4?G.shell:d;a[(r+W*n)*4+3]=f}for(let{asset:e,at:t}of n){let n=e===`ground.forest`?3:e===`ground.water`?2:+(e===`ground.ridge`);if(!n)continue;let r=Math.round(t.x/12)+12,i=Math.round(t.z/12)+12;for(let e=-3;e<=3;e++)for(let t=-3;t<=3;t++){let s=r+e+W*(i+t),c=n===3?2.47:n===2?1.72:1.82,l=.34*Math.sin(.76*(r+e)+1.29*(i+t));o[s]>=n||e*e+t*t>(c+l)**2||(o[s]=n,a[s*4+3]=n===3?G.scrub:n===2?G.shell:G.ochre)}}return{data:a,width:W,height:W,w:r,d:i}}var ro=`
  uniform vec2 site;
  float plot(ivec2 p) {
    #ifdef NIGHT
      p=clamp(p,ivec2(0),ivec2(127));
    #else
      p=clamp(p+12,ivec2(0),ivec2(255));
    #endif
    return floor(texelFetch(lawn,p,0).a*255.+.5);
  }
  vec3 ground(vec2 p) {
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
`,K=[`gallimimus`,`stegosaurus`,`triceratops`,`diplodocus`,`dilophosaurus`,`velociraptor`,`tyrannosaurus`],q=200;function io(e){return q+K.indexOf(e)}function ao(e,t){let n=K.filter(e=>t.includes(e)).map(io),r=P(Math.imul(e^e>>>16,0x9e3779b1));for(let e=n.length-1;e>0;e--){let t=Math.floor(r()*(e+1)),i=n[e];n[e]=n[t],n[t]=i}return n}function oo(e,t=!1){let n=e>=q&&e<q+K.length?e-q:6;return[736+n%3*52,174+Math.floor(n/3)*78+(t?12:0),52,t?52:78]}function so(e,t){for(let[n,r]of K.entries()){let[i,a,o,s]=oo(q+n);e.save(),e.translate(i,a),e.beginPath(),e.rect(0,0,o,s),e.clip(),e.fillStyle=[A,T,`#a43354`,`#015d88`,`#704279`,`#186057`,A][n],e.fillRect(0,0,o,s),e.fillStyle=O;for(let t of[2,72])e.fillRect(0,t,o,3);e.translate(0,12);function c(t,n,r=0){e.fillStyle=n,e.fill(new Path2D(t)),r&&(e.lineJoin=`round`,e.lineWidth=r,e.strokeStyle=E,e.stroke(new Path2D(t)))}function l(t,n,r,i){e.fillStyle=i,e.beginPath(),e.arc(t,n,r,0,N),e.fill()}function u(e,t){l(e,t,5.6,E),l(e,t,4.2,j),l(e+1.5,t,2.8,E),l(e+2,t-1,1,j)}l(26,26,25,j),l(26,26,23,O),e.save(),e.translate(26,26);for(let t=0;t<12;t++)e.rotate(N/12),c(`M-3 -22L0 -6L3 -22Z`,k);switch(e.restore(),r){case`gallimimus`:c(`M7 46L20 30Q5 7 25 11Q39 7 39 23L29 32L24 49Z`,`#f59537`,2.8),c(`M19 20L7 10L22 13L13 5L27 11L32 6L33 13Z`,A,2),c(`M30 24L39 20Q50 21 47 30L34 35L29 31Z`,j,2.4),c(`M31 27Q38 30 47 26L34 31Z`,E),u(28,21);break;case`stegosaurus`:c(`M3 30L4 14L13 19L15 4L25 13L33 7L37 26Z`,A,3),c(`M2 35Q11 14 30 24Q42 21 43 32L49 38Q41 46 29 40L14 47Z`,`#65c27a`,3),c(`M25 34Q36 39 48 36Q41 44 25 34`,E),u(35,31);break;case`triceratops`:c(`M29 32L13 44L5 36L8 29L2 22L7 15L6 9L18 4L24 10L31 6L34 26Z`,A,2.5),c(`M12 41L17 20Q35 13 42 30L49 35L40 43L27 39L22 47Z`,D,2.6),c(`M14 22L27 2L26 23ZM28 22L45 4L38 25ZM39 32L48 24L46 34Z`,j,2),u(27,29);break;case`diplodocus`:c(`M8 43Q23 35 14 20Q10 6 27 8L42 13Q50 22 39 24L28 23Q34 38 26 50Z`,`#50c6c4`,3),c(`M24 18Q30 21 43 18Q38 24 24 18`,E),c(`M20 23L26 25Q33 42 24 48L19 47Q26 36 20 23`,j),u(24,15);break;case`dilophosaurus`:c(`M20 44L7 48L8 37L1 32L8 24L3 14L16 15L17 2L28 11L39 3L37 16L49 13L44 24L50 37L38 36L39 47Z`,`#ed4e2b`,2.5),c(`M11 37L23 29L6 31L19 26L10 18L25 24L22 10L33 25L45 22L33 33Z`,k),c(`M15 41L20 19Q28 12 38 23L48 27L44 34L30 34L24 47Z`,T,2),u(28,24);break;case`velociraptor`:c(`M6 43L13 25L2 20L12 18L4 9L17 14L14 5L28 14Q34 12 39 21L50 24L47 31L28 29L44 39L29 40L20 47Z`,`#27add6`,2.6),c(`M6 19L22 22L35 27L48 26L39 30L21 27Z`,j),c(`M24 29L45 31L41 35L38 32L34 35L32 32Z`,E),u(28,20);break;case`tyrannosaurus`:e.save(),e.scale(.119,.119),t(e),e.restore()}c(`M0 67L9 58L12 65L26 60L31 68L49 57L52 66Z`,E),c(`M5 30L10 35L8 52ZM36 41L39 40L38 55ZM42 -11L45 -12L44 4Z`,`#452c2588`),e.restore()}}function J(e,t,n){e.fillStyle=t,e.fill(new Path2D(n))}function Y(e,t,n,r){e.strokeStyle=t,e.lineWidth=r,e.stroke(new Path2D(n))}function co(e){e.fillStyle=`#453f32`,e.fillRect(0,0,128,128);for(let t=0;t<8;t++)for(let n=-1;n<5;n++){let r=n*32+t%2*16,i=t*16;e.fillStyle=`#fff1bd`,e.fillRect(r,i,30,14),e.fillStyle=[`#dbc08b`,`#ffe2ad`,`#e9cc98`,`#e2c38e`,`#efdaa1`][(t*3+(n+4)%4)%5],e.fillRect(r+1,i+1,29,13),e.fillStyle=`#857454`,e.fillRect(r+1,i+13,29,1),e.fillRect(r+29,i+2,1,11)}J(e,`#47352966`,`M22 11l11 3 6 11 3 18 13 16 1 8-6-3-8-12-4 1-8-16-4-2-1-11-6-5Z`),J(e,`#34231bba`,`M22 9l8 2 4 8-10 3-5-6ZM24 25l9-3 2 6-8 3ZM27 33l7-2 8 16 9 12-12-10Z`),J(e,`#5e4737aa`,`M47 6l6 7-1 4 6 7-2 1-7-7ZM39 23l15 14-2 2 12 15-23-22Z`),Y(e,`#715845`,`M0 93l9-6 5 1 8-9 6-1 4-8 12-5m-22 14 2 6-4 7M112 48l-9 12 1 9-7 6m6-15-7-2-8-11`,1.6),J(e,`#473e33`,`M82 16l14 1-4 7-3-4ZM96 81h7l-7 6ZM95 104v8h-9Z`),J(e,`#33433dd9`,`M48 101l5-6 19 1 6-7 6 2 3 7 16 1 6 6-1 4-12 1-6 6-15 1-9-8-19-1-8-4Z`),Y(e,`#acb198`,`M43 104l12 1 6-3h12m4 7h14l6-3h9M68 98h8l6-4`,1.4);for(let t of[0,5,10])e.save(),e.translate(t,t*.35),J(e,`#282725`,`M81 78l-1-9-14-35 12 22 6 13Z`),Y(e,`#fceeb9`,`M84 67L72 46`,1),e.restore()}function lo(){let e=new Uint8Array(65536);function t(t,n,r=0,i=0){let a=[],o=n.filter((e,t)=>t%2),s=Math.min(128,i+Math.max(...o));for(let c=Math.max(0,i+Math.min(...o));c<s;c++){let o=c+.5-i;a.length=0;for(let e=0,t=n.length-2;e<n.length;t=e,e+=2){let i=n[e+1],s=n[t+1];i>o!=s>o&&a.push(r+n[e]+(n[t]-n[e])*(o-i)/(s-i))}a.sort((e,t)=>e-t);for(let n=0;n<a.length;n+=2){let r=Math.min(128,a[n+1]-.5);for(let i=Math.max(0,Math.ceil(a[n]-.5));i<r;i++){let n=4*((127-c)*128+i);e[n]=t>>16,e[n+1]=t>>8,e[n+2]=t,e[n+3]=255}}}}t(7903307,[0,0,128,0,128,128,0,128]),t(0xa3ad58,[0,14,25,16,43,23,73,14,105,17,128,14,128,47,104,52,62,53,53,41,30,38,0,47]),t(5668162,[0,84,12,76,41,75,58,90,89,94,113,84,128,84,128,109,102,112,86,108,62,116,43,112,24,100,0,109]),t(0xc3ad6d,[21,54,38,37,59,40,64,36,87,36,98,44,92,65,73,70,48,79,40,70,24,66]),t(0xe6c782,[30,56,49,46,67,48,79,40,88,48,77,61,51,65,45,60]);for(let[e,n]of[[10,20],[18,63],[58,90],[117,66],[65,30],[110,14],[92,103],[25,110],[47,12],[12,98],[103,57]])t(3824185,[-7,2,0,0,7,1,3,3,-3,5],e,n),t(3824185,[0,0,-5,-5,-1,-3,0,-8,2,-2,6,-4,2,1],e,n),t(0xbed468,[0,1,2,-5,3,0,8,-2,2,2],e,n);return e}function uo(e){e.fillStyle=`#ce0000`,e.fillRect(0,0,128,128),J(e,`#9c0000`,`M0 16l19-3 7-4 24 7 18-4 16 1 19 5 25-2v7l-20 3-26-5-8 1-6 19-1-17-4 4-1 19-2-23-25-2-11 4-5 10-1-12-18-1Z`),J(e,`#810000`,`M0 103l27 4 14-9 5 3 36-4 19 6 27 0v15l-9 1-22-4-40 4-23-1-11-5-23 5Z`);for(let t of[12,76]){e.fillStyle=`#730000`,e.fillRect(t,0,1,128),e.fillStyle=`#ec0000`,e.fillRect(t+1,0,1,128);for(let n of[19,110])e.fillStyle=`#5d0000`,e.fillRect(t+4,n,4,4),e.fillStyle=`#eb0000`,e.fillRect(t+5,n,2,2),J(e,`#7e0000`,`M${t+4} ${n+4}h3l-2 13Z`)}Y(e,`#8b0000`,`M33 63l14-5 8-1 11-5M40 64l14-4M89 76l10 1 16-8M89 80l13-2`,1.4),e.globalCompositeOperation=`lighter`,J(e,`#00ff00`,`M39 22L64 12 89 22 86 57 64 79 42 57ZM64 19L45 26 48 54 64 70 80 54 83 26Z`),J(e,`#00ff00`,`M64 25l4 13 14 0-11 8 4 13-11-8-11 8 4-13-11-8h14Z`),J(e,`#00ff00`,`M8 26h5v5H8ZM115 26h5v5h-5ZM8 65h5v5H8ZM115 65h5v5h-5ZM7 45h24v5H7ZM97 45h24v5H97Z`),e.fillStyle=`#00ff00`,e.font=`900 19px "DejaVu Sans",sans-serif`,e.textAlign=`center`,e.fillText(`SECURITY`,64,100,111);for(let t of[8,96])e.fillRect(t,111,24,4);J(e,`#00ff00`,`M60 111v-4q4-11 8 0v4h3v10H57v-10ZM62 111h4v-5h-4Z`),J(e,`#0000d7`,`M42 78l-4-29 5-4 5 19 2-43 6-4 2 46 4-54 6-2 1 52 5-42 6 2-3 46 10-29 6 1-10 47-9 10-6 27-2-24-14-6-1 19-4-17-9-10-18-27 6-2Z`),J(e,`#000076`,`M34 88l6 1 4 8-7-2ZM78 96l5-6-3 24ZM24 73l4 1 2 6-5-1Z`),e.globalCompositeOperation=`source-over`}var es=[0,0,440,416],ts=[0,432,1024,240],ns=[468,0,544,88],rs=[454,100,260,312],is=[736,96,288,64],as=[736,174,156,236],os=[0,688,240,108],ss=[272,688,486,98],cs=[800,680,188,190],ls=[0,813,512,192];function us(e,t,n){if(typeof document>`u`){let t=new i;return t.image={width:e,height:e},t.generateMipmaps=!n,t}let r=document.createElement(`canvas`);r.width=r.height=e,t(r.getContext(`2d`));let o=new ee(r);return o.wrapS=o.wrapT=p,o.generateMipmaps=!n,o.magFilter=n?m:u,o.minFilter=n?m:a,o}function X(e,t,n,r,i){e.fillStyle=i,e.beginPath(),e.arc(t,n,r,0,N),e.fill()}function Z(e,t,n,r,i,a,o,s=0){e.save(),e.translate(n,r),e.font=`900 120px "DejaVu Sans",sans-serif`,e.transform(i/e.measureText(t).width,0,-s,a/88,0,0),e.fillStyle=o,e.fillText(t,0,0),e.restore()}function ds(e){X(e,214,211,203,E),X(e,214,211,195,j),X(e,214,211,180,O),e.save(),e.translate(214,211);for(let t=0;t<17;t++)e.rotate(N/17),e.fillStyle=k,e.fill(new Path2D(`M-16 -179L0 -70 16 -179Z`));e.restore(),e.lineJoin=`round`,e.lineCap=`round`;function t(t,n,r=0,i=E){let a=new Path2D(t);e.fillStyle=n,e.fill(a),r&&(e.lineWidth=r,e.strokeStyle=i,e.stroke(a))}t(`M81 280 Q17 224 80 206 Q7 122 100 138 Q56 40 161 91 Q181 8 217 95 L175 224Z`,A,10),t(`M65 317 Q124 274 91 201 C71 123 150 71 209 101 Q241 107 252 140 C329 128 390 110 416 165 Q448 230 373 243 Q362 327 252 331 L250 387 Q142 409 65 317Z`,D,12),t(`M120 358Q195 309 174 241Q242 292 339 305L246 324L244 386Q187 396 120 358`,j),t(`M165 227 Q261 247 381 213 Q350 279 267 276 Q205 275 165 227Z`,E,7),t(`M200 236L222 251L236 239L260 256L277 237L299 250L315 232L334 239L350 226 Q254 248 200 236`,j,3,j),t(`M150 223 Q161 216 175 219`,D,6),t(`M151 186Q143 127 180 130Q211 133 207 183Z`,j,8),X(e,188,164,17,E),X(e,195,156,5,j),X(e,375,165,9,E),X(e,350,168,6,E);for(let[t,n]of[[122,201],[106,183],[136,259],[104,296],[120,283]])X(e,t,n,6,ae);t(`M136 116Q165 74 201 96L164 102Z`,E,6)}function ec(e){return[525+e%5*53,807+Math.floor(e/5)*99,53,99]}function tc(e){return us(e?512:1024,t=>{e&&t.scale(.5,.5);function n([e,n,r,i],a,o){t.save(),t.translate(e,n),t.beginPath(),t.rect(0,0,r,i),t.clip(),t.fillStyle=a,t.fillRect(0,0,r,i),o(r,i),t.restore()}e&&(oa(t),en(t)),n(es,`transparent`,()=>ds(t)),n(ts,A,()=>{t.fillStyle=ne,t.fillRect(0,0,1024,13),t.fillStyle=re,t.fillRect(0,222,1024,18),Z(t,`CALDERA`,41,200,942,150,re),Z(t,`CALDERA`,41,192,942,150,j)}),n(ns,O,()=>Z(t,`R E S E R V E`,30,70,484,53,E)),n(rs,j,()=>{t.fillStyle=A,t.fill(new Path2D(`M18 162L130 9L242 162Z`)),Z(t,`!`,94,147,72,83,j),t.fillStyle=A,t.fillRect(0,180,260,132),Z(t,`KEEP`,12,239,236,52,j),Z(t,`OUT`,12,302,236,54,j)}),n(is,O,()=>{t.fillStyle=E;for(let e=-96;e<288;e+=96)t.fill(new Path2D(`M${e} 64 l48 -64 h48 l-48 64Z`))}),e?so(t,ds):n(as,A,()=>{t.save(),t.translate(1,9),t.scale(.35,.35),ds(t),t.restore(),Z(t,`CALDERA`,6,198,144,30,j),Z(t,`RESERVE`,24,221,108,17,k)}),n(os,T,()=>{t.fillStyle=j,t.fill(new Path2D(`M19 44H155V17L223 54L155 94V67H19Z`))}),n(ss,E,()=>Z(t,`WELCOME!`,20,79,446,60,k,.15)),n(cs,`transparent`,()=>{t.fillStyle=E,t.fill(new Path2D(`M74 174C68 105 17 121 8 42Q49 45 72 83Q62 37 98 5Q122 45 112 86Q134 54 181 49C171 122 116 104 117 175Q95 188 74 174Z`))});for(let e=0;e<10;e++)n(ec(e),j,()=>Z(t,String(e),0,88,53,76,E));e&&n(ls,`transparent`,()=>{t.strokeStyle=E,t.lineWidth=4,t.stroke(new Path2D(`M0 50L139 102L153 98L195 136L225 39L260 0M225 39L387 104L395 98L512 194M195 136L202 200M387 104L327 175`)),t.fillStyle=`#030e10`,t.fill(new Path2D(`M184 127L200 115L225 39L317 77L282 102L254 99L230 163Z`))})},e)}function Q(e,t){if(e===`grass`&&t){let e=new b(lo(),128,128);return e.wrapS=e.wrapT=p,e.needsUpdate=!0,e}let n=t?128:256,r=P(327);return us(n,i=>{if(i.scale(n/128,n/128),t&&e===`wall`)return uo(i);if(t&&e===`path`)return co(i);let a=e===`wall`;if(i.fillStyle=e===`grass`?`#addb5b`:e===`path`?`#ffdfa2`:a?`#d4d4d4`:`#a3a3a3`,i.fillRect(0,0,128,128),e===`grass`){for(let e=0;e<54;e++){let t=r()*120+4,n=r()*120+4;i.fillStyle=e%2?`#9ccf54`:`#c2e86c`,i.fillRect(t,n,1+r()*3,1),e%4==1&&(i.fillStyle=`#90c950`,i.fill(new Path2D(`M${t} ${n}l-2 -4l3 2l2 -4l-1 6Z`)))}if(!t)return}if(e===`path`)for(let e=0;e<8;e++)for(let t=-1;t<6;t++){let n=t*32+e%2*16,a=e*16;i.fillStyle=`#e8b77b`,i.fillRect(n,a,32,16),i.fillStyle=`#fff1bd`,i.fillRect(n,a,31.5,15.5),i.fillStyle=[`#ffe2ad`,`#ffe9b7`,`#ffdead`,`#ffe3b0`][Math.floor(r()*4)],i.fillRect(n+.65,a+.8,30.85,14.7)}else{if(e===`skin`)for(let e=0;e<32;e++)for(let t=0;t<24;t++){let n=128/24*(t+e%2*.5),a=4*e;X(i,n,a,2.7,`#646464`),X(i,n,a-.6,1.8+r()*.8,`#ededed`)}for(let e=0;e<370;e++){let t=r()*128,n=r()*128,o=1+r()*(a?7:18),s=r()*(a?32:8);i.fillStyle=e%4?`rgba(21,31,25,.10)`:`rgba(255,255,255,.1)`;for(let e of[-128,0])for(let r of[-128,0])i.fillRect(t+e,n+r,o,s),i.fillRect(t+e,n+r,o*.4,s*1.5)}for(let e=0;e<740;e++){let t=r()*128,n=r()*128;i.fillStyle=e%5?`#222c2455`:`#fbfffb66`,i.fillRect(t,n,r()*2+1,r()*1.5+1)}}},t)}function nc(e){e.scale(.25,.25);let t=P(392);e.fillStyle=`#a2d455`,e.fillRect(0,0,512,512);for(let n=0;n<46;n++)X(e,t()*512,t()*512,9+t()*32,n%2?`#aada55`:`#96cf4d`);function n(t,n){let r=new Path2D(t);e.lineJoin=`round`;for(let t=0;t<n.length-1;t++)e.strokeStyle=n[t],e.lineWidth=9*(n.length-1-t),e.stroke(r);e.fillStyle=n.at(-1),e.fill(r)}n(`M88 526 C84 437 181 447 149 393 S91 325 160 292 C231 258 276 292 343 285 S433 362 345 386 C211 418 251 446 175 463 Q143 471 175 526Z`,[`#c5dc69`,`#e2dd79`,`#f4df8f`]);for(let n=0;n<640;n++){let r=t()*512,i=t()*512;e.fillStyle=n%2?`#f6efaf88`:`#618e392c`,e.fillRect(r,i,1+t()*6,1.6)}n(`M83 156 C72 132 94 99 145 104 C215 113 268 34 363 72 C476 114 444 221 374 212 C326 211 296 162 223 171 C141 186 98 197 83 156Z`,[`#87bd46`,`#f5d276`,`#fff4b7`,`#84e4c4`,`#34cdd1`,`#12b0bf`]),n(`M199 135 C228 119 304 70 360 102 S396 167 347 161 S294 115 221 142 Q171 151 199 135Z`,[`#0ca4b9`]);for(let n=0;n<53;n++){let r=112+t()*280,i=135-32*Math.sin((r-174)*.014)+(t()-.5)*45;e.fillStyle=n%3?`#66dfdd`:`#fafae2`,e.fillRect(r,i,t()*20+2,n%3?1.6:2.6)}for(let[n,r]of[[72,150],[201,85],[303,186],[412,95],[434,191],[233,57]])for(let i=0;i<5;i++){let i=n+(t()-.5)*38,a=r+(t()-.5)*24,o=t()*10+4;X(e,i+4,a+3,o,`#387b5577`),X(e,i,a,o,`#a2946a`),X(e,i-2,a-3,o*.87,`#e0c38b`),X(e,i-3,a-5,o*.63,`#ffde9b`)}}function rc(e){return us(e?128:512,t=>{let n=P(392);if(t.fillStyle=`#808080`,t.fillRect(0,0,512,512),e)return nc(t);for(let e=0;e<100;e++)t.save(),t.translate(8+n()*496,8+n()*496),t.rotate(-.55+.95*n()),t.fillStyle=e%3?`#ababab`:`#545454`,t.fillRect(-4,0,5+n()*7,2.6),e%3==0&&t.fill(new Path2D(`M-3 1L-7 -5L0 -1L3 -6L4 1Z`)),e%4==0&&t.fillRect(-8,5,4,2),t.restore()},e)}var $=e=>e.toFixed(4),ic=new Map;function ac(e){let t=ic.get(e);return t||(t=oc(e===`breach`),ic.set(e,t)),t}function oc(e){let t=e?new v:new v(720,480),i=e?Q(`grass`,!0):new b(no(30,20,[]).data,256,256);i.generateMipmaps=!e,i.magFilter=e?m:u,i.minFilter=e?m:a,i.wrapS=i.wrapT=p,i.needsUpdate=!0;let o,c={sheet:tc(e),pen:rc(e),lawn:i,paving:Q(`path`,e),...e?{patina:Q(`wall`,!0),scales:Q(`skin`,!0)}:{}},d=new v(320,180),f=Array.from({length:16},()=>new l(0,0,0,0)),ee=f.map(()=>new l),_=f.map(()=>new l),S=new r(-.49,.55,.71).normalize(),C=structuredClone(er),T={dp:{value:C},falloff:{value:ee},tint:{value:_},lampCount:{value:0},deckCount:{value:0},deckY:{value:0},arcOn:{value:0},lamps:{value:f},time:{value:0},viewport:{value:d}},E={value:!0},D=new s({side:2,defines:{...e?{NIGHT:1}:{}},uniforms:{...Object.fromEntries(Object.entries(c).map(([e,t])=>[e,{value:t}])),sun:{value:S},site:{value:t},printInk:E,...T},vertexShader:`
      attribute vec4 paint;
      varying vec4 ink;
      varying vec3 world, norm, local;
      varying vec2 st, printUV;
      uniform vec2 viewport;
      void main() {
        mat4 transform=modelMatrix;
        #ifdef USE_INSTANCING
          transform*=instanceMatrix;
        #endif
        world=(transform*vec4(position,1.)).xyz;
        #ifdef NIGHT
          if(paint.w==${F.apron}.) {
            world=(transform*vec4(position.x*9.,position.y,position.z*9.5,1.)).xyz;
          }
          // The island is one 640 m quad. Clip its corners to the local
          // square before projection. Clipping the huge triangles in NDC
          // can otherwise put the turf on top of raised paving at eye height.
          if(paint.w==${F.lawn}.) world.xz=clamp(world.xz,cameraPosition.xz-40.,cameraPosition.xz+40.);
          // Walkable undergrowth folds under the approaching player. Work
          // per vertex in world metres so a leaf can bend while its stem
          // stays put, including on instanced or scaled clumps.
          if(paint.w==${F.brush}. || paint.w==${F.garden}.) {
            // Pen gardens share the plan's surveyed vertices. Fold them
            // below the waist before applying the usual response to a step.
            if(paint.w==${F.garden}.) world.y=mix(transform[3].y,world.y,.33);
            vec2 offset=world.xz-cameraPosition.xz;
            float yieldToStep=1.-smoothstep(.78,2.18,length(offset));
            float height=world.y-transform[3].y;
            world.y-=height*.87*yieldToStep;
            world.xz+=offset*min(1.,height)*.46*yieldToStep;
          }
        #endif
        norm=normalize(mat3(transform)*normal);
        ink=paint;
        #ifdef USE_INSTANCING_COLOR
          if(paint.w==13.) ink.rgb=instanceColor;
          if(paint.w==${F.display}. || paint.w==${F.flushed}.)
            ink.w=instanceColor.r>0.5 ? ${F.flushed}. : ${F.display}.;
        #endif
        local=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        #ifndef NIGHT
          // Expand the separation of the flat colours in depth only. These
          // still sit between the recessed lawn and the ink at grade.
          if (paint.w==${F.paddock}.)
            gl_Position.z-=max(0.,.139-6.*(world.y-transform[3].y))*projectionMatrix[2][2];
          // The enamel plate sits across the lintel. Read it upright from any
          // of the four gate orientations, growing only at map distance.
          if (paint.w==${F.gateSign}. || paint.w==${F.number}.) {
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
          if(paint.w==${F.apron}.) local.y=length(cameraPosition.xz-transform[3].xz);
          if(paint.w==16.) {
            gl_Position=vec4(position.xy,1.,1.);
            vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
            world=cameraPosition+ray*mat3(viewMatrix)*38.;
          }
          // Reserve the last sliver of depth for lit buildings. The new
          // z/w increases with range so nearer walls still hide farther ones.
          if(paint.w==${F.frontage}. || paint.w==${F.apron}.)
            gl_Position.z=min(gl_Position.z,gl_Position.w-.0075);
          ${sa}
          ${rn}
          ${lr}
          // The pad's illuminated fascia crosses the cut on the approach.
          // Keep real XY perspective and let every nearer surface cover it.
          if(paint.w==${F.runwaySign}.) {
            // The wide backing crosses the far plane before its lettering.
            // Recess it as the vertices flatten to keep the letters on top.
            bool backing=paint.r<.1;
            if(backing) gl_Position.z+=.00065*gl_Position.w*smoothstep(20.,32.,gl_Position.w);
            gl_Position.z=min(gl_Position.z,(backing?.99999:.99998)*gl_Position.w);
          }
          // The water and bank stay at grade over the full meadow at grazing angles.
          if(paint.w==${F.water}. || paint.w==${F.bank}.) gl_Position.z-=.0095;
          else if(gl_Position.w>${x.snap.beyondMetres} && paint.w!=2. && paint.w!=3. && paint.w!=14. && paint.w!=${F.socket}. && paint.w!=${F.track}. && paint.w!=${F.kerb}. && paint.w!=${F.paving}.) {
            vec2 grid=viewport*${x.snap.perPixel/2}.;
            gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)/grid*gl_Position.w;
          }
          // Interpolate a second copy of the print in screen space.
          st*=gl_Position.w;
        #endif
      }`,fragmentShader:`
      varying vec4 ink;
      varying vec3 world,norm,local;
      varying vec2 st, printUV;
      uniform sampler2D sheet,lawn,paving,pen;
      uniform vec3 sun;
      #ifndef NIGHT
      uniform float time;
      #endif
      ${ro}
      #ifdef NIGHT
      uniform sampler2D patina,scales;
      ${rr}
      ${ca}
      ${an}
      uniform bool printInk;
      void outputInk(vec3 colour, float edge, float gradient) {
        if (printInk) gl_FragColor=vec4(screen(colour*edge,gradient),1.);
        else {
          gl_FragColor=sRGBTransferEOTF(vec4(colour,1.));
          #include <colorspace_fragment>
        }
      }
      #endif
      void main(){
        int kind=int(ink.w+.5);
        bool kerb=kind==${F.kerb}, pavingStrip=kind==${F.paving};
        if(pavingStrip) kind=3;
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
        if(kind==${F.paddock}) {
          #ifdef NIGHT
            if(ink.r==0.) base=texture2D(pen,printUV).rgb;
            else base*=.67+.48*texture2D(lawn,world.xz/12.).g;
          #else
            base+=.38*(texture2D(pen,world.xz/24.).r-.502);
          #endif
        }
        if(kind==2 || kind==${F.glade} || kind==${F.summit} || kind==${F.slope}) {
          #ifdef NIGHT
            vec3 blades=texture2D(lawn,world.xz/12.).rgb;
            if(site.x>0.) base=ground(world.xz)*(.48+.64*blades.g);
            else if(kind==2) base=blades;
          #else
            base=ground(world.xz);
            // Keep the same soil and stamps on the crest, with a step
            // in value so its far edge reads against the flat behind it.
            if(kind==${F.summit} || kind==${F.slope}) {
              if(n.y>.92) base+=vec3(.061,.086,.057);
              else if(dot(n,sun)>.27) base+=vec3(.024,.041,.031);
              else base*=vec3(.88,.82,.86);
            }
          #endif
        }
        if(kind==${F.water} || kind==${F.bank} || kind==${F.moat}) {
          // Long crests across the view, broken up along their length.
          vec2 p=vec2(world.x-world.z,world.x+world.z);
          float curl=sin(.93*p.y-.61*time+.72*sin(.38*p.x+.37*time)+.93*cos(.23*p.y));
          float wave=curl+.54*sin(.64*p.x+.33*p.y+.53*time)+.32*sin(2.3*p.y-.17*p.x-.91*time);
          float flash=smoothstep(1.12,1.68,wave+.32*sin(.27*p.y+.41*p.x));
          bool channel=kind==${F.moat};
          // Let the sandbar continue through cell boundaries. A slow change
          // of width and a cross-current displace the waterline along each
          // bank. The deepest channel is never uncovered.
          float bar=.5+.32*sin(.084*world.x+.13*world.z)+.18*cos(.163*world.x-.091*world.z);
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
            if(!channel) {
              vec3 pool=mix(vec3(.32,.88,.79),vec3(.018,.67,.77),smoothstep(.03,.56,depth));
              vec3 land=base.r<.08?vec3(.83,.57,.278):depth<-.14?vec3(.99,.85,.51):vec3(.92,.68,.34);
              base=depth<0.?land:pool;
              base=mix(base,vec3(1.,.99,.84),1.-smoothstep(.022,.071,abs(depth)));
            }
            base+=smoothstep(.05,.23,depth)*(.025*wave+.39*flash)*vec3(1.,.64,.51);
          #endif
        }
        if(kind==3) base=texture2D(paving,world.xz/6.).rgb;
        #ifndef NIGHT
          if(kind==${F.shade}) {
            base=mix(ground(world.xz),vec3(.025,.235,.265),.34);
          }
          if(kind==${F.shore}) {
            base=ink.r>.29 ? vec3(.99,.868,.583) : ground(world.xz);
          }
          if(kind==${F.lagoon}) {
            // Running light on broad shallows and the far reef.
            vec2 p=vec2(world.x-world.z,world.x+world.z);
            float swell=sin(.029*p.y+.74*sin(.032*p.x))+.62*cos(.017*p.x-.014*p.y);
            float reef=sin(.051*p.y+.072*p.x)+.63*sin(.083*p.y-.054*p.x)+.41*cos(.123*p.y+.073*p.x);
            float fleck=sin(.57*p.y-.55*time+.83*sin(.15*p.x)+reef)+.61*cos(.129*p.x+.24*p.y+.32*time+1.4*swell);
            float white=smoothstep(1.41,1.75,fleck+.29*cos(.33*p.y+.034*p.x));
            base+=vec3(.057,.054,.021)*swell+vec3(.43,.32,.21)*white;
            base+=vec3(.016,.072,.032)*smoothstep(.66,1.94,reef);
          }
          vec3 tint=n.y>.77 ? vec3(1.) : dot(n,sun)>.24 ?
            vec3(.99,.98,.95) : vec3(.77,.84,.89);
          gl_FragColor=vec4(base*((kind==1||kind==7||kind==5||kind==12||kind==${F.slope}||kind==${F.gateSign})?vec3(1.):tint),1.);
        #else
          vec3 ray=world-cameraPosition;
          float distanceToEye=length(ray);
          vec3 eye=normalize(ray);
          float fog=fogAmount(distanceToEye);
          // A narrow bank above the ground, with the zenith kept completely black.
          vec3 haze=dp.fog.colour;
          if(kind==16 || distanceToEye>dp.fog.near) haze+=horizon(eye,time);
          ${ur}
          if(kind==${F.wayOut}) {
            if(!gl_FrontFacing) discard;
            float fade=smoothstep(275.,320.,distanceToEye);
            vec3 face=signInk(printUV,ink.rgb);
            outputInk(mix(face,haze,fade+.08*fog*(1.-fade)),1.,fade);
            return;
          }
          if(kind==${F.frontage} || kind==${F.apron}) {
            if(!gl_FrontFacing) discard;
            float fade=smoothstep(255.,304.,distanceToEye);
            if(kind==${F.apron}) {
              float r=length(local.xz);
              if(r>=1. || distanceToEye>80.) discard;
              float light=(1.-smoothstep(.25,1.,r))*(1.-smoothstep(42.,80.,distanceToEye))
                          *smoothstep(18.,34.,local.y);
              vec3 pavingStone=texture2D(paving,world.xz/6.).rgb;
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
            return;
          }
          if(kind==${F.runwaySign}) {
            if(!gl_FrontFacing || distanceToEye>92.) discard;
            float range=smoothstep(70.,92.,distanceToEye);
            float wear=texture2D(patina,vec2(local.x+local.z,-world.y)/4.).r;
            vec3 glass=base*(.74+.29*wear)*(.64+.36*smoothstep(9.,36.,distanceToEye));
            outputInk(mix(glass,haze,range),1.,range);
            return;
          }
          if(kind==16 || distanceToEye>=dp.fog.far) {
            int count=lightCount(world.y);
            for(int i=0;i<count;i++) {
              vec3 toLamp=lamps[i].xyz-cameraPosition;
              haze+=vapour(i,toLamp,dot(toLamp,toLamp),eye,0.,dp.fog.far);
            }
            outputInk(haze,1.,1.); return;
          }
          vec3 axis=abs(n);
          vec2 face=axis.y>.7?world.xz:vec2(axis.x>axis.z?world.z:world.x,-world.y);
          float dirt=texture2D(patina,face/${x.wear.every}.).r;
          // At touching distance even the middle of a flat panel can
          // cover the view. Pick out a smaller course of seams and rivets.
          if(!dp.interior && axis.y<.7 && distanceToEye<2.3 && kind!=15) {
            float cut=texture2D(patina,face/.94).r;
            dirt*=1.+(cut-.80)*(1.-smoothstep(.9,2.3,distanceToEye));
          }
          bool pavingStone=kind==3;
          bool earth=kind==2||kind==${F.paddock};
          bool water=kind==${F.pond}||kind==${F.water}||kind==${F.moat};
          if(pavingStone||earth||water||kind==${F.bank}) dirt=.74;
          // The sealed service side of the station. Repeat its wayfinding
          // shield between real seams, on both faces of the wall.
          if(kind==${F.security}) {
            float x=axis.x>axis.z?-sign(n.x)*local.z:sign(n.z)*local.x;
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
          if(kind==${F.shutter} || kind==${F.hatch}) {
            vec2 palm=vec2((local.x-.14)*2.1+.5,(local.y-1.96)*1.84+.5);
            if(kind==${F.hatch}) palm=vec2((local.x-.31)*2.5+.5,(local.y-1.52)*2.+.5);
            if(all(lessThan(abs(palm-.5),vec2(.5)))) {
              float hand=texture2D(patina,palm).b;
              base=mix(base,vec3(.21,.105,.057),hand);
            }
          }
          bool flush=kind==${F.flushed};
          bool fold=kind==${F.flank}||kind==${F.joint};
          bool animal=kind==4||kind==${F.display}||flush||fold;
          if(animal)dirt=.58+.25*texture2D(scales,(local.zy+local.x*vec2(.63,.37))/2.8).r;
          if(fold && distanceToEye<4.) {
            // A dark valley followed by a taut pale lip. Wrap across the
            // rotating joint, run down and back across the ribs. Coordinates
            // are those of the cut, so the folds travel with an instanced leg.
            float wave=local.z+.32*local.x;
            float rib=local.z+.29*local.y+.13*sin(2.8*local.y+local.z)+.09*abs(local.x);
            float joint=local.y+.08*cos(3.2*wave)+.05*local.x;
            float u=kind==${F.flank}?rib*1.48:joint*3.13;
            float line=fract(u+.06*sin(3.2*u));
            float ridge=smoothstep(.09,.13,line)*(1.-smoothstep(.14,.28,line));
            float valley=1.-smoothstep(.04,.11,line);
            float ends=.78+.22*cos(3.*(kind==${F.flank}?local.y:wave)+floor(u));
            dirt*=1.+(.46*ridge-.6*valley)*ends*(1.-smoothstep(2.,4.,distanceToEye));
          }
          if(kind==10)dirt=.9;
          float stock=luma(base)*(${x.wear.base}+${x.wear.dirt}*dirt);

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
          float reflective=kerb ? .95 : kind==${F.track} ? .34 : .16*guide;
          illuminate(world,n,eye,distanceToEye,wet>.01?wet:0.,kind,reflective,light,bounce,shine,glow,spot);
          // Baked pool from the emergency strips, shared across the seam
          // at dome Z +8 / tunnel Z -12. No extra far light or lamp slot.
          if(kind==${F.threshold}||kind==${F.tunnelFloor}) {
            float z=kind==${F.tunnelFloor} ? local.z+20. : local.z;
            vec2 d=vec2(local.x*.83,(z-8.)*.35);
            light+=2.1*exp(-dot(d,d));
          }
          bool wall=kind==${F.cladding}||kind==${F.lab}||kind==${F.dome};
          bool rail=kind==${F.rail}, wire=kind==${F.wire};
          if(kind==${F.fence}||kind==${F.lantern}||wall||rail||wire) {
            // Galvanised clamps at hand height. Keep the fittings larger than
            // two print pixels at 2 m and fade them before they can alias.
            float y=local.y-(rail?1.32:wire?.94:1.64);
            float x=local.x+.37*local.z;
            bool lampPost=kind==${F.lantern};
            float along=abs(local.x)>abs(local.z)?local.z:local.x;
            if(kind==${F.lab}) along=abs(local.x)>14.?local.z+1.9:abs(local.x)-8.92;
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
                if(kind==${F.lab}) {
                  if(abs(u)<.243 && y>-.165 && y<.25) coat=.094;
                  if((abs(u)<.052 && y>.03 && y<.176) || (abs(u)<.082 && abs(y-.164)<.021)
                     || (y>-.107 && y<.049 && abs(u)<.088-y*.77)) coat=.87;
                  if(y>-.077 && y<-.023 && abs(u)<.056-y*.71) coat=.12;
                }
                if(kind==${F.dome}) {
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
          if(kind==${F.outcrop}) {
            scarlet=0.;
            light*=1.+.38*max(0.,n.y);
          }
          float gradient=light+luma(bounce);
          if(kind==7) light+=.59;
          if(kind==12) light+=1.2;
          if(kind==5) light=2.8;
          // Leave the paper treatment on held kit. Only leaflet and red
          // enamel occur both in the hand and further out in the scene.
          float colour=dp.interior?0.:(kind==15||kind==11?smoothstep(.59,.91,distanceToEye):1.);
          if(kind==15) light+=mix(.41,.20,colour);
          if(kind==9) light+=2.06;
          if(kind==11) light+=.81;
          if(kind==${F.security}||kind==${F.shutter}) light+=.22;
          if(kind==${F.security} && printUV.x<0. && printUV.y>.41) light+=.7;
          if(kind==${F.awning}) light+=.27;
          if(kind==${F.conduit}) {
            float pulse=arcOn;
            base=mix(base,vec3(.63,.39,1.),pulse);
            stock=luma(base);
            light+=.73*pulse;
          }
          vec3 paint=mix(printInk?copy(stock*light):vec3(stock*light),signal*(.018+light*.78)*dirt*1.62,scarlet);
          // Weathered local colour in the pools. Even the park's scarlet
          // roofs print as iron oxide. Reserve pure red for a working light.
          if(colour>0. && !animal) {
            vec3 pigment=mix(vec3(luma(base)),base,.74)*vec3(.89,.98,.84);
            pigment=mix(pigment,vec3(.68,.196,.116),scarlet*.83);
            float value=stock/max(.015,luma(base));
            paint=mix(paint,pigment*value*min(1.23,light),colour);
            if(kind==11 && scarlet>.65) paint=signal*light*.8;
            if(kind==${F.awning} && base.b>base.r) paint*=vec3(.95,1.57,1.69);
            // High water catches the same luminous air as the silhouette.
            if(water) {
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
            float away=smoothstep(${$(w.fromMetres)},${$(w.fullMetres)},distanceToEye);
            grey*=1.-away*${$(w.dim)}*(1.-clamp(light,0.,1.));
            fog*=1.-away*${$(w.clear)};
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
          if(kind==${F.alarm})paint=signal*(mod(time,1.25)<.625?1.:.35);
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          // Black sky. Only a thin, lit layer of mist hangs around knee height.
          float mist=exp(-abs(world.y-dp.mist.height)*dp.mist.sharpness)*smoothstep(dp.mist.from,dp.mist.by,distanceToEye);
          ${or}
          vec3 low=vec3(.59,.88,.79)*dp.mist.strength*mist;
          // Round eleven, the black meadow: wet lawn at a grazing look catches the mist bank, in its blades.
          if(kind==2 || kind==${F.glade} || kind==${F.summit} || kind==${F.slope}) {
            float grazing=pow(1.-clamp(dot(-eye,n),0.,1.),dp.sheen.grazing);
            // In the grass's own colour, so it reads as wet lawn, not as the river's water.
            vec3 blades=texture2D(lawn,world.xz/12.).rgb;
            low+=blades*(.35+.9*blades.g)*dp.sheen.strength*grazing*smoothstep(dp.sheen.from,dp.sheen.by,distanceToEye);
          }
          #ifdef NIGHT_BODY
          // NIGHT_BODY: the mist's light laid on its surface is what gave it the band's own grey; it cuts that too.
          if(animal) low*=1.-smoothstep(${$(w.fromMetres)},${$(w.fullMetres)},distanceToEye)*${$(w.clear)};
          #endif
          vec3 surface=paint+bounce*max(.121,stock)+shine+low;
          ${ra}
          // Backlit indicators. Keep the gaps dark under a torch and
          // lift the filament through the first bank of fog.
          if(kind==${F.lens}) surface=base*(1.+.95*fog);
          if(kind==${F.counterSign}) surface=base*(1.+2.1*fog);
          if(kind==${F.security} && printUV.x<0. && printUV.y>.41)
            surface=mix(surface,vec3(1.,.73,.36)*(1.+2.1*fog),smoothstep(7.,18.,distanceToEye));
          if(kind==${F.rackGlass}) surface=mix(base,vec3(1.,.79,.49)*2.8,smoothstep(20.5,24.,distanceToEye));
          if(kind==${F.socket}) surface=texture2D(sheet,printUV).rgb*(1.+.95*fog);
          float edge=vignette(spot);
          // Let silhouettes cut the bank until the very last metres.
          float veil=fog*smoothstep(dp.fog.near+(.53*(dp.fog.far-dp.fog.near)),dp.fog.far,distanceToEye);
          vec3 outInk=(surface*(1.-fog)+glow)*edge+haze*veil;
          float transition=smoothstep(.05,.23,gradient)*(1.-smoothstep(.45,.82,gradient));
          outputInk(outInk,1.,max(transition,veil));
        #endif
      }`}),te=e?void 0:new s({transparent:!0,side:2,forceSinglePass:!0,depthWrite:!1,stencilWrite:!0,stencilFunc:514,stencilRef:0,stencilZPass:n,uniforms:{sun:{value:S}},vertexShader:`
          uniform vec3 sun;
          void main(){
            vec3 p=position;
            p.xz-=sun.xz*p.y*.49/max(.26,sun.y);
            p.y=.074;
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          }`,fragmentShader:`
          void main(){ gl_FragColor=vec4(.025,.235,.265,.34); }`}),O=[],k=Object.values(c).reduce((e,t)=>{let n=t.image.width;return e+(t.generateMipmaps?(4*n*n-1)/3:n*n)*4},0),A=e?new y:void 0;return A&&(A.setAttribute(`position`,new h([-1,-1,0,3,-1,0,-1,3,0],3)),A.setAttribute(`paint`,new h([0,0,0,16,0,0,0,16,0,0,0,16],4))),{night:e,stock:D,shadow:te,maps:c,lightUniforms:T,setLights:function(t){if(t.sun&&S.set(...t.sun).normalize(),tr(C,t),t.print!==void 0&&(E.value=t.print),t.viewport&&d.set(...t.viewport),t.time!==void 0&&(T.time.value=t.time),t.lamps&&(O=t.lamps),!e)return;let n=T.time.value,r=Number(Math.sin(n*5.1)+.45*Math.sin(n*37)>.32);T.arcOn.value=r;let i=.78+.22*Math.cos(4*n+1.8),a=O.length>16?O.slice(0,16):O;T.lampCount.value=T.deckCount.value=a.length;let o=a.find(e=>e[5]===`runway`);if(o&&a.some(e=>e[5]===`vault`)){let e=a.filter(e=>e[5]!==`vault`);T.deckCount.value=e.length,T.deckY.value=o[1]-.42,a=e.concat(a.filter(e=>e[5]===`vault`))}f.forEach((e,t)=>{let n=a[t];if(!n){e.set(0,0,0,0);return}let[o,s,c,l,,u]=n;e.set(o,s,c,l);let[d,f,p,m]=dn(n),h=u===`arc`?r:l<0&&u!==`flare`?i:1,g=l<0?C.glow.red/2.9:C.glow.white/1.85,v=9/(C.lamp.reach*d);ee[t].set(v**2,f*h,p*C.lamp.spread/.14,g/(m*m));let y=_[t],b=C.glow.strength*Math.min(4,Math.abs(l))*h;u===`sodium`?y.set(1,.79,.43,b):u===`torch`?y.set(1,.76,.48,b):u===`arc`?y.set(.55,.29,1,b):l<0?y.set(...x.signal,b):y.set(1,1,1,b)})},setGround:function(n){if(o!==n.data){if(o=n.data,e)for(let e=0;e<128;e++)for(let t=0;t<128;t++)i.image.data[4*(t+e*128)+3]=o[4*(t+12+(e+12)*n.width)+3];else i.image.data=o;t.set(n.w,n.d),i.needsUpdate=!0}},atmosphere:function(){if(!A)throw Error(`Only breach scenes use a sky pass`);let e=new g(A,D);return e.frustumCulled=!1,e.renderOrder=10,e},bytes:k}}export{M as $,dr as A,rr as B,V as C,oi as D,ni as E,sr as F,sn as G,ln as H,cr as I,nn as J,cn as K,ir as L,ri as M,ci as N,li as O,di as P,le as Q,ar as R,ai as S,ei as T,un as U,er as V,on as W,tn as X,ut as Y,lt as Z,da as _,de as _t,ls as a,O as at,ea as b,F as bt,ns as c,ue as ct,rs as d,tt as dt,ce as et,ss as f,ae as ft,eo as g,A as gt,no as h,P as ht,as as i,te as it,ui as j,si as k,is as l,k as lt,oo as m,j as mt,os as n,re as nt,ec as o,oe as ot,ao as p,ne as pt,dt as q,es as r,ie as rt,cs as s,E as st,ac as t,D as tt,ts as u,se as ut,ua as v,T as vt,H as w,na as x,ta as y,N as yt,nr as z};