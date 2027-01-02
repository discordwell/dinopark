import{F as e,J as t,Nt as n,c as r,dt as i,ir as a,j as o,s,ut as c}from"./three.core-DOPEutGZ.js";import{n as l}from"./coatMix-BqLlQm1x.js";import{a as u}from"./bySize-CIHkHw02.js";var d=`#136372`,f=`#123849`,p=`#2ec4c7`,m=`#107e96`,ee=`#ffb928`,h=`#ffe467`,g=`#ed4034`,_=`#ff793a`,v=`#ae3537`,y=`#fff5d5`,b=`#ffdd99`,x=`#94ebe3`,te=`#148363`,S=`#a7cf39`,C=Math.PI,w=2*C;function T(e){return()=>(e=Math.imul(1664525,e)+0x3c6ef35f>>>0)/4294967296}function E(e,t){return[Math.sin(w*e/t),Math.cos(w*e/t)]}var D={enamel:0,print:1,lawn:2,walk:3,hide:4,lit:5,stop:6,ad:7,pin:8,cap:9,tooth:10,enamelRed:11,number:12,skin:13,paddock:14,leaflet:15,sky:16,water:17,bank:18,kerb:19,paving:20,display:21,flushed:22,threshold:23,tunnelFloor:24,brush:25,flank:26,joint:27,fence:28,lantern:29,cladding:30,alarm:31,lab:32,dome:33,rail:34,wire:35,moat:36,lagoon:37,glade:38,summit:39,shore:41,shade:42,slope:43,gateSign:44,outcrop:45,pond:46,security:47,shutter:48,awning:49,conduit:50,hatch:51,pelt:52,uniform:53,scotchlite:54,talon:55,spoor:56,evening:57,runwaySign:58,garden:59,lens:60,socket:61,frontage:62,apron:63,rackGlass:64,counterSign:65,wayOut:66,aircraft:67,navigation:68,cone:69,track:74,bankRail:75,armour:76,interlock:77,wicket:78,mast:79,beaconWhite:80,breath:81,land:82,brook:83,sedge:84,leafage:85,lip:87,stone:95,mound:96,bankside:97,farland:88,skyline:86},O=.12,k={near:.085,stiff:.13},ne=e=>(t,...n)=>t.grows(()=>e(t,...n)),re=e=>(t,n,r,i,...a)=>t.grows(()=>e(t,n,r,i,...a),[n,r,i]),ie=class t{press;p=[];c=[];uv=[];matrix=new c;v=new a;surface=D.enamel;pelt;sway;growing=null;constructor(e){this.press=e,e.traits&&(this.pelt=[])}get vertexCount(){return this.p.length/3}get night(){return this.press.night}at(e,t,n,r=1,i=0,s=0){let l=this.matrix,u=new c().makeRotationFromEuler(new o(s,t,i,`YXZ`));u.scale(typeof r==`number`?new a(r,r,r):new a(...r)),this.matrix=l.clone().multiply(u.setPosition(...e)),n(),this.matrix=l}grows(e,t=[0,0,0]){if(this.night||this.growing)return e();let[n,r,i]=this.v.set(...t).applyMatrix4(this.matrix).toArray();this.growing={foot:r,beat:(n*.37+i*.59)%w},e(),this.growing=null}rooted(e=0,t=0){this.night||(this.growing={foot:0,beat:(e*.37+t*.59)%w})}inks=null;point(e,t,n,r){let i=this.inks===null?t:this.inks(t);if(this.v.set(...e).applyMatrix4(this.matrix).toArray(this.p,this.p.length),this.c.push((i>>16)/255,(i>>8&255)/255,(i&255)/255,this.surface),this.uv.push(n/1024,1-r/1024),this.pelt?.push(0,0,0),this.growing){this.sway??=Array(2*(this.vertexCount-1)).fill(0);let e=Math.max(0,this.p.at(-2)-this.growing.foot);this.sway.push(k.near*e/(1+k.stiff*e),this.growing.beat)}else this.sway?.push(0,0)}skinned;hideOnce(){let e=this.pelt!==void 0&&!this.skinned;return this.skinned=!0,e}layHide(e){let t=this.pelt.length-3*e.length;e.forEach((e,n)=>e.forEach((e,r)=>this.pelt[t+3*n+r]=e))}crowned=[0,0];behind(){let e=0;for(let t=2;t<this.p.length;t+=3)e=Math.min(e,this.p[t]);return e}facets(e){let t=e=>[this.p[3*e],this.p[3*e+1],this.p[3*e+2]];for(let n=0;n<this.vertexCount;n+=3){let[r,i,a,o]=[0,1,2,3].map(e=>this.c[4*n+e]);e([t(n),t(n+1),t(n+2)],Math.round(r*255)<<16|Math.round(i*255)<<8|Math.round(a*255),o)}}reshape(e,t=0){for(let n=3*t;n<this.p.length;n+=3)e([this.p[n],this.p[n+1],this.p[n+2]]).forEach((e,t)=>this.p[n+t]=e)}tri(e,t,n,r){let i=parseInt(e.slice(1),16);this.point(t,i,0,0),this.point(n,i,0,0),this.point(r,i,0,0)}wash(e,t,n,r,i,a){let o=parseInt(e.slice(1),16),s=parseInt(t.slice(1),16);this.point(n,o,0,0),this.point(r,o,0,0),this.point(i,s,0,0),this.point(n,o,0,0),this.point(i,s,0,0),this.point(a,s,0,0)}quad(e,t,n,r,i,a){let o=parseInt(e.slice(1),16),[s,c,l,u]=a??[0,0,0,0];this.point(t,o,s,c+u),this.point(n,o,s+l,c+u),this.point(r,o,s+l,c),this.point(t,o,s,c+u),this.point(r,o,s+l,c),this.point(i,o,s,c)}frond(e,t,n){let r=parseInt(e.slice(1),16),[i,a,o,s]=n;for(let[e,n,c]of[i,a,o,i,o,s])this.point(e,r,t*1024,1024*(1-(n+2*Math.round(101+100*c))))}reed(e,t,n,r){this.point(n,parseInt(e.slice(1),16),t*1024,1024*(1-r))}label(e,t,n,r,i,a,o=!1,s=!1){let c=this.surface,l=this.c.length;if(this.surface=this.night&&c===D.number?D.number:o?D.ad:D.print,this.quad(`#ffffff`,[t-i/2,n-a/2,r],[t+i/2,n-a/2,r],[t+i/2,n+a/2,r],[t-i/2,n+a/2,r],e),s){let t=(2*e[0]+e[2])/1024;for(let e=l;e<this.c.length;e+=4)this.c[e]=-t}this.surface=c}panel(e,t,n,r,i,a){this.quad(e,[t-i/2,n-a/2,r],[t+i/2,n-a/2,r],[t+i/2,n+a/2,r],[t-i/2,n+a/2,r])}box(e,t,n,r,i,a,o,s=!0){let c=t-i/2,l=t+i/2,u=n-a/2,d=n+a/2,f=r+o/2,p=r-o/2;this.quad(e,[c,u,f],[l,u,f],[l,d,f],[c,d,f]),this.quad(e,[l,u,p],[c,u,p],[c,d,p],[l,d,p]),this.quad(e,[c,u,p],[c,u,f],[c,d,f],[c,d,p]),this.quad(e,[l,u,f],[l,u,p],[l,d,p],[l,d,f]),this.quad(e,[c,d,f],[l,d,f],[l,d,p],[c,d,p]),s&&this.quad(e,[c,u,p],[l,u,p],[l,u,f],[c,u,f])}lathe(e,t,n=10,r=!0){let i=t.map(([e,t,r,i=0,a=0])=>A(n,(n,o)=>[i+t*n,e,a+r*o]));j(this,i,(t,n)=>typeof e==`string`?e:e(n,t),!1,r,()=>t.map(([e,t,r])=>A(n,(n,i)=>[t*n,r*i,e])))}post(e,t,n,r,i,a,o=i,s=8){this.lathe(e,[[n-a/2,i,i,t,r],[n+a/2,o,o,t,r]],s)}beam(e,t,r,i,o=i){let s=this.matrix,l=new a(...r).sub(new a(...t)),u=l.length(),d=new n().setFromUnitVectors(new a(0,1,0),l.normalize());this.matrix=s.clone().multiply(new c().makeRotationFromQuaternion(d).setPosition(...t)),this.box(e,0,u/2,0,i,u,o),this.matrix=s}disc(e,t,n,r,i,a,o=16,s=0){let c=Array.from({length:o},(e,c)=>{let[l,u]=E(c,o),d=1+s*(.57*Math.sin(c*6*C/o)+.43*Math.cos(c*10*C/o));return[t+l*i*d,n,r+u*a*d]});for(let i=0;i<o;i++)this.tri(e,[t,n,r],c[i],c[(i+1)%o])}exact=!1;shadowVertices;silhouette;shadowShape(e){let n=new t(this.press);n.matrix=this.matrix,this.night||e(n),this.silhouette=[...this.silhouette??[],...n.p]}endShadow(){this.shadowVertices=this.p.length/3}finish(t=!0){let n=new r;n.setAttribute(`position`,new e(this.p,3)),n.setAttribute(`paint`,new e(this.c,4)),n.setAttribute(`uv`,new e(this.uv,2)),this.sway&&n.setAttribute(`sway`,new e(this.sway,2)),this.pelt&&(n.userData.pelt=this.pelt,n.userData.crowned=this.crowned,n.userData.half=this.pelt.reduce((e,t,n)=>n%3?e:Math.max(e,t),0)),n.computeVertexNormals();let a=new i(n,this.press.stock);return this.exact&&u(a),t&&!this.night&&(this.silhouette&&(n.userData.silhouette=new e(this.silhouette,3)),n.userData.casts=(this.silhouette?.length??this.p.length)/3,!this.silhouette&&this.shadowVertices!==void 0&&(n.userData.casts=this.shadowVertices)),a}};function ae(e,n={},r=()=>{}){return{root:e,clips:Object.keys(n),setPose:r,clipLength:e=>Object.hasOwn(n,e)?n[e]:0,dispose(){let n=new Set;e.traverse(e=>{e instanceof t&&e.dispose(),e instanceof i&&n.add(e.geometry)});for(let e of n)e.dispose()}}}function A(e,t){return Array.from({length:e},(n,r)=>t(...E(r,e),r))}function j(e,t,n,r,i,a){let o=t[0].length,s=a&&e.hideOnce()?a():void 0;for(let i=1;i<t.length;i++){let a=t[i-1],c=t[i];for(let t=0;t<o;t++){let l=(t+1)%o;if(r?e.quad(n(i-1,t),a[t],c[t],c[l],a[l]):e.quad(n(i-1,t),a[t],a[l],c[l],c[t]),!s)continue;let u=s[i-1],d=s[i],f=r?[d[t],d[l],d[l],u[l]]:[u[l],d[l],d[l],d[t]];e.layHide([u[t],f[0],f[1],u[t],f[2],f[3]])}}if(i)for(let i of[0,t.length-1]){let a=t[i],s=!!i===r;for(let t=1;t<o-1;t++)e.tri(n(Math.max(0,i-1),t),a[0],a[s?t+1:t],a[s?t:t+1])}}function oe(e,t,n,r=8){j(e,t.map(([e,t,n,i,a=0])=>A(r,(r,o)=>[a+n*r,t+i*o,e])),(e,t)=>typeof n==`string`?n:n(e,t),!0,!0,()=>t.map(([e,,t,n])=>A(r,(r,i)=>[t*r,n*i,e])))}var M={none:0,stripes:1,spots:2,back:3,dark:4,throat:5,shines:6,crown:7,pink:8,pale:9},N={gallimimus:{unit:.399,tip:-2.82,rump:-.63,withers:.715,eyes:1.879},stegosaurus:{unit:.951,tip:-4.05,rump:-1.24,withers:1.65,eyes:3.27},triceratops:{unit:1.027,tip:-4,rump:-1.54,withers:1,eyes:2.533},diplodocus:{unit:1.69,tip:-11.92,rump:-3.12,withers:2.41,eyes:12.034},dilophosaurus:{unit:.237,tip:-1.442,rump:-.336,withers:.5,eyes:1.036},velociraptor:{unit:.231,tip:-1.451,rump:-.336,withers:.5,eyes:1.065},tyrannosaurus:{unit:1.18,tip:-7.05,rump:-1.97,withers:1.6,eyes:3.41}},P={throat:[-.62,-.3],chest:[-.1,.55],belly:[-.45,-.25],hips:.9,shoulders:.75,eyes:.42,tip:2.2},F=e=>e?.markings.find(e=>e.n===2)?.what??null,I=(e,t,n,r)=>e.traits&&(t===`tail`||F(e.traits)!==null)?r:n;function L(e,{where:t},n,r,i){let{unit:a,rump:o,withers:s,eyes:c}=n;if(e.throat&&(t===`neck`||t===`trunk`||t===`head`)&&r<P.throat[e.throat-1]&&i>s-P.chest[e.throat-1]*a&&i<c)return e.throat===2?M.throat:M.pink;let l=t===`leg`||t===`foot`;if(e.glow&&!l&&t!==`head`&&r<P.belly[e.glow-1])return e.glow===2?M.shines:M.pale;for(let[n,{what:r,n:u}]of e.markings.entries()){if(r===`mask`){if(t===`head`&&(u===2||Math.abs(i-c)<P.eyes*a)||u===2&&(t===`foot`||t===`tail`&&i<o-P.tip*a))return M.dark;continue}let e=u===2&&t!==`foot`,d=n===0?t===`tail`||r===`back`&&t===`trunk`&&i<o+P.hips*a:(t===`trunk`||t===`neck`)&&Math.abs(i-s)<P.shoulders*a;if((e||d)&&!(l&&r===`back`))return W(r)}return M.none}function R(e,t,n){for(let r of n){let{geometry:n}=r.mesh,{from:i,cut:a=`along`,metres:o=1}=r,c=n.userData.pelt;if(!c)continue;delete n.userData.pelt;let l=c.length/3,u=new Float32Array(l*4),[d,f]=n.userData.crowned??[0,0];for(let e=d;e<f;e++)u[4*e+3]=M.crown;let p=e=>e<l&&(c[3*e]!==0||c[3*e+1]!==0||c[3*e+2]!==0);for(let n=0;n<l;n+=p(n)?6:3){if(!p(n))continue;let s=0,l=0,d=[0,1,2,3,4,5].map(e=>{let[r,u,d]=[c[3*(n+e)],c[3*(n+e)+1],c[3*(n+e)+2]],f=a===`along`?u:-u,p=Math.hypot(r,f);s+=f/(p||1)/6,l+=(d+i)/6;let m=a===`limb`?.3*t.unit/(p||1):1;return[r*m,f*m,d*o+i]}),f=L(e,r,t,s,l);d.forEach((e,r)=>{for(let i=0;i<3;i++)u[4*(n+r)+i]=e[i]/t.unit;u[4*(n+r)+3]=f})}n.setAttribute(`pelt`,new s(u,4))}}var z=`
float peltHash(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float peltMark(vec3 h, int kind){
  float r=length(h.xy), c=h.y/max(r,.001), side=h.x<0.?1.:0.;
  float d, soft;
  if(kind==${M.stripes}) {
    // Bars that lean back as they come down, no two of a length; where the body is thin they close into rings.
    float ring=smoothstep(.62,.34,r);
    float u=h.z*1.15+.19*sin(h.z*1.9)-.17*(1.-c)*(1.-ring)+.06*sin(7.*c+4.*side);
    float bar=floor(u), reach=mix(mix(-.8,.12,peltHash(bar+.31*side)),-3.,ring);
    d=.29*smoothstep(reach,reach+.95,c)-abs(fract(u)-.5);
    if(d<-.45) d=-.45;
    soft=fwidth(u);
  } else if(kind==${M.spots}) {
    vec3 q=h*2.15;
    q.z+=.5*mod(floor(q.x)+floor(q.y),2.);
    vec3 cell=floor(q), at=q-cell-.5;
    float k=dot(cell,vec3(1.,57.,113.));
    at-=.24*(vec3(peltHash(k),peltHash(k+17.),peltHash(k+41.))-.5);
    d=(.37+.05*peltHash(k+5.))*smoothstep(-.75,-.35,c)-length(at);
    soft=max(max(fwidth(h.x),fwidth(h.y)),fwidth(h.z))*2.15;
  } else if(kind==${M.back}) {
    // A saddle with a scalloped hem.
    d=c-(.3+.2*abs(2.*fract(h.z*.95+.2)-1.));
    soft=fwidth(c);
  } else return kind==${M.dark} ? 1. : 0.;
  soft=clamp(soft,.002,.5);
  return smoothstep(-soft*.6,soft*.6,d);
}
// Skin no marking and no coat is on: a throat, pink for one copy and red for two, and the pale belly of one; a is 0 for any other.
vec4 peltSkin(int worn){
  return worn==${M.throat} ? vec4(1.,.13,.1,1.) : worn==${M.pink} ? vec4(1.,.5,.47,1.) : worn==${M.pale} ? vec4(1.,.95,.82,1.) : vec4(0.);
}
// The dark a marking is printed in: the coat's own, gone deep.
vec3 peltDark(vec3 coat){ return mix(vec3(.105,.085,.175),coat,.17); }
`,B={bare:0,body:1,limb:2,head:3,foot:4,grown:7},V=e=>e.toFixed(3),H=`
uniform vec4 ownMarks;
uniform vec2 ownSkin;
uniform vec3 ownSpan;
int wornAt(vec4 pelt){
  int part=int(pelt.w+.5);
  if(part==${B.bare} || part==${B.grown}) return 0;
  float c=pelt.y/max(length(pelt.xy),.001), s=pelt.z;
  bool limb=part==${B.limb} || part==${B.foot}, two=ownSkin.x>1.5;
  if(ownSkin.x>0. && !limb && c<(two?${V(P.throat[1])}:${V(P.throat[0])}) && s>ownSpan.y-(two?${V(P.chest[1])}:${V(P.chest[0])}) && s<ownSpan.z) return two?${M.throat}:${M.pink};
  if(ownSkin.y>0. && !limb && part!=${B.head} && c<(ownSkin.y>1.5?${V(P.belly[1])}:${V(P.belly[0])})) return ownSkin.y>1.5?${M.shines}:${M.pale};
  for(int i=0;i<2;i++){
    int kind=int((i==0?ownMarks.x:ownMarks.z)+.5);
    bool all=(i==0?ownMarks.y:ownMarks.w)>1.5;
    if(kind==0) continue;
    if(kind==${M.dark}) {
      if(part==${B.head} && (all || abs(s-ownSpan.z)<${V(P.eyes)})) return kind;
      if(all && (part==${B.foot} || (part==${B.body} && s<ownSpan.x-${V(P.tip)}))) return kind;
      continue;
    }
    bool little=part==${B.body} && (i==0 ? s<ownSpan.x+(kind==${M.back}?${V(P.hips)}:0.) : abs(s-ownSpan.y)<${V(P.shoulders)});
    if(!(all && part!=${B.foot}) && !little) continue;
    if(limb && kind==${M.back}) continue;
    return kind;
  }
  return 0;
}
`,U=`
vec3 shineOf(float c, float grain, float metres){
  return vec3(.1,.5,.33)*(.35+.65*smoothstep(-.35,-.95,c))*(.6+.4*grain)*(1.-smoothstep(9.,20.,metres));
}
`,W=e=>e===`mask`?M.dark:M[e],G={sand:`#ffb98b`,rust:`#ff383e`,moss:`#a1ef24`,slate:`#a292ff`,ochre:`#ffd211`,ash:`#edf7ff`},K=Object.keys(G),q=100,J=q+D.pelt,se=(K.length+1)*K.length,Y=K.length+se,ce=`coat>=${J} && coat<${J+Y}`,X=e=>e!==null&&Object.hasOwn(G,e)?e:null;function Z(e){let t=l(e);return X(t.body)??X(t.back)}var Q=new WeakMap;function le(e,t,n){return Q.set(e,{part:t,original:n}),t.userData.skin=parseInt(n.slice(1),16),e}function ue(e,t){let n=function(e){let t=l(e),n=K.indexOf(X(t.body)),r=K.indexOf(X(t.back));return n===r?n:K.length+(n+1)*K.length+(r+1)-+(r>n)}(t),r=Q.get(e);if(r){let{part:e,original:n}=r,i=parseInt((Z(t)?G[Z(t)]:n).slice(1),16);if(e.userData.skin===i)return;e.userData.skin=i;let a=e.geometry.getAttribute(`paint`);for(let e=0;e<a.count;e++)a.getW(e)===D.skin&&a.setXYZ(e,(i>>16)/255,(i>>8&255)/255,(i&255)/255);a.needsUpdate=!0}else e.root.traverse(e=>{if(!(e instanceof i))return;let t=e.geometry.getAttribute(`uv`);if(!t)return;let r=t.getX(0),a=(r===D.pelt||r>=J?D.pelt:0)+(n<0?0:q+n);if(r!==a){for(let e=0;e<t.count;e++)t.setX(e,a);t.needsUpdate=!0}})}var $=K.map(e=>{let t=parseInt(G[e].slice(1),16);return`vec3(`+[16,8,0].map(e=>((t>>e&255)/255).toFixed(4)).join(`,`)+`)`}),de=`
float wornTin(float code, bool over){
  if(code<${K.length}. || code>=${Y}.) return code<${Y}. ? code : -1.;
  float pair=code-${K.length}., body=floor(pair/${K.length}.), back=pair-body*${K.length}.;
  if(back>=body) back+=1.;
  return (over ? back : body)-1.;
}
bool wornOver(vec3 normal, vec4 pelt){ return normal.y>.38 || pelt.w==${M.crown}.; }
`,et=J,tt=`
  #ifdef NIGHT
    float code=uv.x-${J}.;
  #else
    float code=uv.x-${q}.;
  #endif
  float worn=wornTin(code,wornOver(normal,pelt));
  if(code>=0. && worn>=0.) {
    if(ink.w!=${D.tooth}. && ink.w!=${D.pin}. && ink.w!=${D.flushed}.) {
      const vec3 tins[${$.length}]=vec3[${$.length}](${$.join(`,`)});
      vec3 colour=tins[int(worn)];
      float l=dot(ink.rgb, vec3(.29,.59,.12));
      ink.rgb=l<.3 ? colour*(.22+.98*l) : l<.65 ? colour : mix(colour,vec3(1.),.62);
    }
  }
`;export{re as A,g as B,p as C,ee as D,m as E,oe as F,d as H,x as I,_ as L,ae as M,h as N,te as O,S as P,y as R,E as S,b as T,w as U,A as V,D as W,W as _,ce as a,O as b,de as c,M as d,F as f,U as g,I as h,et as i,f as j,ne as k,B as l,z as m,Z as n,tt as o,R as p,le as r,ue as s,G as t,N as u,H as v,v as w,C as x,ie as y,T as z};