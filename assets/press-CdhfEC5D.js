import{A as e,En as t,G as n,K as r,P as i,S as a,V as o,c as s,ct as c,et as l,jt as u,lt as d,m as f,nr as p,rr as m,rt as h,s as ee,tr as te,tt as ne,u as re,vt as g,yn as _,zn as ie}from"./three.core-D_9Zd7Es.js";import{n as v}from"./coatMix-Bt8ToQYm.js";import{$ as y,C as b,S as x,T as ae,Tt as oe,_t as S,bt as C,lt as w}from"./look-rm7SyXDJ.js";function T(e,t){return t?{...e,lights:t,make(n=0,r,i){let a=e.make(n,r,i);if(r!==`breach`)return a;let{root:o,setPose:s}=a;return o.userData.lights=t(null,0,n),a.setPose=(e,r)=>{s(e,r),o.userData.lights=t(e,r,n)},a}}:e}function E(e,t=e.userData.lights??[]){if(!t.length)return[];e.updateWorldMatrix(!0,!1);let n=new p;return t.map(([t,r,i,a,o,s])=>(n.set(t,r,i).applyMatrix4(e.matrixWorld),s?[n.x,n.y,n.z,a,o,s]:o?[n.x,n.y,n.z,a,o]:[n.x,n.y,n.z,a]))}function se([,e,,t,n,r]){let i=Math.abs(t);return i?r===`runway`?[5.4,.98,.086,1.15]:r===`flare`?[7.1,2.12,.048,.18]:r===`sodium`||r===`tunnel`||r===`cold`?[6.6,1.29,.076,1.65]:r===`hall`?[11,1.75,.026,.8]:r===`exit`?[9.2,1.95,.03,1.2]:r===`ember`?[5,.8,.1,.8]:r===`brood`?[5.4,1.75,.085,.7]:r===`sky`?[9,1.5,.034,1.5]:r===`tube`?[10,1.6,.03,.7]:r===`beam`?[15,2.1,.012,.9]:r===`street`?[11.5,1.9,.016,1.9]:r===`torch`?[Math.hypot(e,6.5),1.1,.05,.66]:r===`arc`?[3.6,.69,.12,.61]:n===`walk`||e===6.07&&t>0?[10.4,1.86*i/11,.014,2.35]:n===`live`||n===`fault`||t===-7&&e>=9?[13.5,1.58,.006,2.5]:n===`shelter`?[4.5,.77,.12,.96]:n===`staffed`?[5.4,.86,.08,1.31]:n===`command`?[7,.96,.06,2.3]:n===`fence`?i<1?[4.8,.73,.09,1.19]:[7.7,1.12,.038,1.65]:i<1?[3.5,i,.17,.7]:[Math.min(9,4+.6*i),Math.min(1.72,.52+.14*i),.048,1.57]:[1,0,0,1]}var ce=`#136372`,D=`#123849`,le=`#2ec4c7`,O=`#107e96`,k=`#ffb928`,A=`#ffe467`,j=`#ed4034`,ue=`#ff793a`,de=`#ae3537`,M=`#fff5d5`,et=`#ffdd99`,tt=`#94ebe3`,nt=`#148363`,rt=`#a7cf39`,N=Math.PI,P=2*N;function F(e){return()=>(e=Math.imul(1664525,e)+0x3c6ef35f>>>0)/4294967296}function it(e,t){return[Math.sin(P*e/t),Math.cos(P*e/t)]}var I={enamel:0,print:1,lawn:2,walk:3,hide:4,lit:5,stop:6,ad:7,pin:8,cap:9,tooth:10,enamelRed:11,number:12,skin:13,paddock:14,leaflet:15,sky:16,water:17,bank:18,kerb:19,paving:20,display:21,flushed:22,threshold:23,tunnelFloor:24,brush:25,flank:26,joint:27,fence:28,lantern:29,cladding:30,alarm:31,lab:32,dome:33,rail:34,wire:35,moat:36,lagoon:37,glade:38,summit:39,shore:41,shade:42,slope:43,gateSign:44,outcrop:45,pond:46,security:47,shutter:48,awning:49,conduit:50,hatch:51,pelt:52,uniform:53,scotchlite:54,talon:55,spoor:56,runwaySign:58,garden:59,lens:60,socket:61,frontage:62,apron:63,rackGlass:64,counterSign:65,wayOut:66,aircraft:67,navigation:68,cone:69,track:74,bankRail:75,armour:76,interlock:77,wicket:78,mast:79,beaconWhite:80,breath:81,land:82,brook:83,sedge:84,leafage:85,lip:87,stone:95,farland:88,skyline:86},at=.12,ot=class t{press;p=[];c=[];uv=[];matrix=new c;v=new p;surface=I.enamel;pelt;constructor(e){this.press=e,e.traits&&(this.pelt=[])}get vertexCount(){return this.p.length/3}get night(){return this.press.night}at(t,n,r,i=1,a=0,o=0){let s=this.matrix,l=new c().makeRotationFromEuler(new e(o,n,a,`YXZ`));l.scale(typeof i==`number`?new p(i,i,i):new p(...i)),this.matrix=s.clone().multiply(l.setPosition(...t)),r(),this.matrix=s}point(e,t,n,r){this.v.set(...e).applyMatrix4(this.matrix).toArray(this.p,this.p.length),this.c.push((t>>16)/255,(t>>8&255)/255,(t&255)/255,this.surface),this.uv.push(n/1024,1-r/1024),this.pelt?.push(0,0,0)}skinned;hideOnce(){let e=this.pelt!==void 0&&!this.skinned;return this.skinned=!0,e}layHide(e){let t=this.pelt.length-3*e.length;e.forEach((e,n)=>e.forEach((e,r)=>this.pelt[t+3*n+r]=e))}crowned=[0,0];behind(){let e=0;for(let t=2;t<this.p.length;t+=3)e=Math.min(e,this.p[t]);return e}facets(e){let t=e=>[this.p[3*e],this.p[3*e+1],this.p[3*e+2]];for(let n=0;n<this.vertexCount;n+=3){let[r,i,a,o]=[0,1,2,3].map(e=>this.c[4*n+e]);e([t(n),t(n+1),t(n+2)],Math.round(r*255)<<16|Math.round(i*255)<<8|Math.round(a*255),o)}}reshape(e,t=0){for(let n=3*t;n<this.p.length;n+=3)e([this.p[n],this.p[n+1],this.p[n+2]]).forEach((e,t)=>this.p[n+t]=e)}tri(e,t,n,r){let i=parseInt(e.slice(1),16);this.point(t,i,0,0),this.point(n,i,0,0),this.point(r,i,0,0)}wash(e,t,n,r,i,a){let o=parseInt(e.slice(1),16),s=parseInt(t.slice(1),16);this.point(n,o,0,0),this.point(r,o,0,0),this.point(i,s,0,0),this.point(n,o,0,0),this.point(i,s,0,0),this.point(a,s,0,0)}quad(e,t,n,r,i,a){let o=parseInt(e.slice(1),16),[s,c,l,u]=a??[0,0,0,0];this.point(t,o,s,c+u),this.point(n,o,s+l,c+u),this.point(r,o,s+l,c),this.point(t,o,s,c+u),this.point(r,o,s+l,c),this.point(i,o,s,c)}frond(e,t,n){let r=parseInt(e.slice(1),16),[i,a,o,s]=n;for(let[e,n,c]of[i,a,o,i,o,s])this.point(e,r,t*1024,1024*(1-(n+2*Math.round(101+100*c))))}label(e,t,n,r,i,a,o=!1,s=!1){let c=this.surface,l=this.c.length;if(this.surface=this.night&&c===I.number?I.number:o?I.ad:I.print,this.quad(`#ffffff`,[t-i/2,n-a/2,r],[t+i/2,n-a/2,r],[t+i/2,n+a/2,r],[t-i/2,n+a/2,r],e),s){let t=(2*e[0]+e[2])/1024;for(let e=l;e<this.c.length;e+=4)this.c[e]=-t}this.surface=c}panel(e,t,n,r,i,a){this.quad(e,[t-i/2,n-a/2,r],[t+i/2,n-a/2,r],[t+i/2,n+a/2,r],[t-i/2,n+a/2,r])}box(e,t,n,r,i,a,o){let s=t-i/2,c=t+i/2,l=n-a/2,u=n+a/2,d=r+o/2,f=r-o/2;this.quad(e,[s,l,d],[c,l,d],[c,u,d],[s,u,d]),this.quad(e,[c,l,f],[s,l,f],[s,u,f],[c,u,f]),this.quad(e,[s,l,f],[s,l,d],[s,u,d],[s,u,f]),this.quad(e,[c,l,d],[c,l,f],[c,u,f],[c,u,d]),this.quad(e,[s,u,d],[c,u,d],[c,u,f],[s,u,f]),this.quad(e,[s,l,f],[c,l,f],[c,l,d],[s,l,d])}lathe(e,t,n=10,r=!0){let i=t.map(([e,t,r,i=0,a=0])=>L(n,(n,o)=>[i+t*n,e,a+r*o]));ct(this,i,(t,n)=>typeof e==`string`?e:e(n,t),!1,r,()=>t.map(([e,t,r])=>L(n,(n,i)=>[t*n,r*i,e])))}post(e,t,n,r,i,a,o=i,s=8){this.lathe(e,[[n-a/2,i,i,t,r],[n+a/2,o,o,t,r]],s)}beam(e,t,n,r,i=r){let a=this.matrix,o=new p(...n).sub(new p(...t)),s=o.length(),l=new u().setFromUnitVectors(new p(0,1,0),o.normalize());this.matrix=a.clone().multiply(new c().makeRotationFromQuaternion(l).setPosition(...t)),this.box(e,0,s/2,0,r,s,i),this.matrix=a}disc(e,t,n,r,i,a,o=16,s=0){let c=Array.from({length:o},(e,c)=>{let[l,u]=it(c,o),d=1+s*(.57*Math.sin(c*6*N/o)+.43*Math.cos(c*10*N/o));return[t+l*i*d,n,r+u*a*d]});for(let i=0;i<o;i++)this.tri(e,[t,n,r],c[i],c[(i+1)%o])}shadowVertices;silhouette;shadowShape(e){let n=new t(this.press);n.matrix=this.matrix,this.night||e(n),this.silhouette=[...this.silhouette??[],...n.p]}endShadow(){this.shadowVertices=this.p.length/3}finish(e=!0){let t=new s;t.setAttribute(`position`,new i(this.p,3)),t.setAttribute(`paint`,new i(this.c,4)),t.setAttribute(`uv`,new i(this.uv,2)),this.pelt&&(t.userData.pelt=this.pelt,t.userData.crowned=this.crowned,t.userData.half=this.pelt.reduce((e,t,n)=>n%3?e:Math.max(e,t),0)),t.computeVertexNormals();let n=new d(t,this.press.stock);return e&&!this.night&&(this.silhouette&&(t.userData.silhouette=new i(this.silhouette,3)),t.userData.casts=(this.silhouette?.length??this.p.length)/3,!this.silhouette&&this.shadowVertices!==void 0&&(t.userData.casts=this.shadowVertices)),n}};function st(e,t={},n=()=>{}){return{root:e,clips:Object.keys(t),setPose:n,clipLength:e=>Object.hasOwn(t,e)?t[e]:0,dispose(){let t=new Set;e.traverse(e=>{e instanceof r&&e.dispose(),e instanceof d&&t.add(e.geometry)});for(let e of t)e.dispose()}}}function L(e,t){return Array.from({length:e},(n,r)=>t(...it(r,e),r))}function ct(e,t,n,r,i,a){let o=t[0].length,s=a&&e.hideOnce()?a():void 0;for(let i=1;i<t.length;i++){let a=t[i-1],c=t[i];for(let t=0;t<o;t++){let l=(t+1)%o;if(r?e.quad(n(i-1,t),a[t],c[t],c[l],a[l]):e.quad(n(i-1,t),a[t],a[l],c[l],c[t]),!s)continue;let u=s[i-1],d=s[i],f=r?[d[t],d[l],d[l],u[l]]:[u[l],d[l],d[l],d[t]];e.layHide([u[t],f[0],f[1],u[t],f[2],f[3]])}}if(i)for(let i of[0,t.length-1]){let a=t[i],s=!!i===r;for(let t=1;t<o-1;t++)e.tri(n(Math.max(0,i-1),t),a[0],a[s?t+1:t],a[s?t:t+1])}}function lt(e,t,n,r=8){ct(e,t.map(([e,t,n,i,a=0])=>L(r,(r,o)=>[a+n*r,t+i*o,e])),(e,t)=>typeof n==`string`?n:n(e,t),!0,!0,()=>t.map(([e,,t,n])=>L(r,(r,i)=>[t*r,n*i,e])))}function ut(e){let t=new o,n=new Map;for(let{key:t,asset:r}of e){let e=0;r.root.traverseVisible(r=>{if(!(r instanceof d))return;let i=t===`person.guest`?r.name:t+`#`+e++,a=n.get(i)??[];a.push(r),n.set(i,a)})}let i=new c,a=new f(0,0,0),s=new f(1,0,0),l=Array.from(n.values(),e=>{let{geometry:n,material:i}=e[0],a=e.reduce((e,t)=>e+(t instanceof r?t.count:1),0),o=new r(n,i,a);return o.name=e[0].name,e.forEach((e,t)=>{e.userData.skin&&o.setColorAt(t,new f().setHex(e.userData.skin,h))}),t.add(o),{mesh:o,sources:e}});function u(){for(let{asset:t}of e)t.root.updateMatrixWorld(!0);for(let{mesh:e,sources:t}of l){let n=0;for(let o of t)if(o instanceof r)for(let t=0;t<o.count;t++)o.getMatrixAt(t,i),e.setMatrixAt(n++,i.premultiply(o.matrixWorld));else o.userData.flushed!==void 0&&(e.setColorAt(n,o.userData.flushed?s:a),e.instanceColor.needsUpdate=!0),e.setMatrixAt(n++,o.matrixWorld);en(e)}}return u(),{root:t,update:u,dispose(){for(let{mesh:e}of l)e.dispose()}}}function dt(e){return ut(e.map(e=>({key:`pack`,asset:e})))}function en(e){e.instanceMatrix.needsUpdate=!0,e.boundingBox=null,e.computeBoundingSphere()}var tn=[-1,1],nn=e=>Math.min(1,Math.max(0,e));function R(e){let t=nn(e);return t*t*(3-2*t)}function rn(e,t,n,r,i,a,o,s,c=0,l=0){t.position.set(0,-r,c),n.position.set(0,-i,l);let u=Math.atan2(c,r),d=Math.atan2(l,i);r=Math.hypot(r,c),i=Math.hypot(i,l);let f=Math.min(r+i,Math.max(Math.abs(r-i)+1e-4,Math.hypot(a,o))),p=Math.atan2(a,o),m=(e,t)=>Math.acos(Math.min(1,(e*e+f*f-t*t)/(2*e*f)));e.rotation.x=u-p-m(r,i),t.rotation.x=d-p+m(i,r)-e.rotation.x,n.rotation.x=s-e.rotation.x-t.rotation.x}var an=e=>{let t=Math.sin(e*12.9898+4.1414)*43758.5453;return t-Math.floor(t)};function on(e,t=1){let n=e/t,r=Math.floor(n/w.lookSeconds),i=n-r*w.lookSeconds,a=e=>an(e)<.33?0:2*an(e+.5)-1,o=a(r-1)+(a(r)-a(r-1))*R(i/w.snapSeconds),s=.65*Math.sin(P*n/w.shiftSeconds)+.35*Math.sin(P*n/(w.shiftSeconds*1.73)),c=n/w.flickSeconds%1,l=c<.28?Math.sin(P*c/.28)*Math.sin(N*c/.28):0,u=n/w.feintSeconds%1;return{look:o,shift:s,flick:l,feint:u<.08?R(u/.08):u<.3?1-R((u-.08)/.22):0}}function sn(e,t){let n=e-Math.floor(e),r=nn((n-t)/(1-t)),i=Math.sin(N*r)**2;return{forward:n<t?1-2*n/t:-Math.cos(N*r),lift:i,swing:r}}var cn=new WeakMap;function ln(e,t,n){let r=st(e,t,n);return cn.set(r,n),r}function un(e,t,n,r=1){let i=cn.get(e);i?i(`warn`,t,{metres:n,lift:nn(r)}):e.setPose(`warn`,t)}function dn(e,t,n,r=.6){let i=sn(e.metres/t+n,r);return{reach:t*r*.5*i.forward,lift:i.lift*e.lift}}function er(e,t,n){let i=n.map(n=>{let i=new r(n.finish().geometry,e.stock,2);return t.add(i),i}),a=tn.map(()=>{let e=n.map(()=>new o);for(let t=1;t<e.length;t++)e[t-1].add(e[t]);return e});return e=>{a.forEach((t,n)=>{e(tn[n],t),t[0].updateMatrixWorld(!0),i.forEach((e,r)=>e.setMatrixAt(n,t[r].matrixWorld))}),i.forEach(en)}}function tr(e,t){let n=new c,i=1/0;function a(e,o){if(e===t)return;e.updateMatrix();let s=o.clone().multiply(e.matrix);if(e instanceof d){let t=e.geometry.getAttribute(`position`),a=e instanceof r?e.count:1;for(let o=0;o<a;o++){e instanceof r?(e.getMatrixAt(o,n),n.premultiply(s)):n.copy(s);let a=n.elements;for(let e=0;e<t.count;e++)i=Math.min(i,a[1]*t.getX(e)+a[5]*t.getY(e)+a[9]*t.getZ(e)+a[13])}}for(let t of e.children)a(t,s)}a(e,new c),e.position.y-=i}function nr(e,t,n,r,i,a,o,s=1/0){let c=Math.max(1e-8,t.distanceTo(n)),l=Math.min(s,(r*r-i*i+c*c)/(2*c)),u=Math.sqrt(Math.max(0,r*r-l*l));o.subVectors(n,t).normalize(),a.addScaledVector(o,-a.dot(o)).normalize(),e.copy(t).addScaledVector(o,l).addScaledVector(a,u)}function rr(e,t,n){function r(e,t){let{geometry:n}=e,r=n.getAttribute(`paint`),i=n.getAttribute(`position`),a=[],o=[];for(let e=0;e<r.count;e++)if(r.getW(e)===I.display&&(a.push(e),t)){let n=[i.getX(e),i.getY(e),i.getZ(e)];o.push({i:e,raised:n,down:t(...n)})}if(a.length)return e.userData.flushed=!1,s=>{if(e.userData.flushed!==s>0){e.userData.flushed=s>0;for(let e of a)r.setW(e,s?I.flushed:I.display);r.needsUpdate=!0}if(t){for(let{i:e,raised:t,down:n}of o)i.setXYZ(e,n[0]+s*(t[0]-n[0]),n[1]+s*(t[1]-n[1]),n[2]+s*(t[2]-n[2]));i.needsUpdate=!0,n.computeVertexNormals(),n.boundingBox=n.boundingSphere=null}}}let i=e.map(e=>r(e));t&&i.push(r(t,n));let a=-1;return(e,t=1)=>{let n=e?t:0;if(n!==a){a=n;for(let e of i)e?.(n)}}}var z={none:0,stripes:1,spots:2,back:3,dark:4,throat:5,shines:6,crown:7,pink:8,pale:9},ir={gallimimus:{unit:.399,tip:-2.82,rump:-.63,withers:.715,eyes:1.879},stegosaurus:{unit:.951,tip:-4.05,rump:-1.24,withers:1.65,eyes:3.27},triceratops:{unit:1.027,tip:-4,rump:-1.54,withers:1,eyes:2.533},diplodocus:{unit:1.69,tip:-11.92,rump:-3.12,withers:2.41,eyes:12.034},dilophosaurus:{unit:.237,tip:-1.442,rump:-.336,withers:.5,eyes:1.036},velociraptor:{unit:.231,tip:-1.451,rump:-.336,withers:.5,eyes:1.065},tyrannosaurus:{unit:1.18,tip:-7.05,rump:-1.97,withers:1.6,eyes:3.41}},B={throat:[-.62,-.3],chest:[-.1,.55],belly:[-.45,-.25],hips:.9,shoulders:.75,eyes:.42,tip:2.2},ar=e=>e?.markings.find(e=>e.n===2)?.what??null,or=(e,t,n,r)=>e.traits&&(t===`tail`||ar(e.traits)!==null)?r:n;function sr(e,{where:t},n,r,i){let{unit:a,rump:o,withers:s,eyes:c}=n;if(e.throat&&(t===`neck`||t===`trunk`||t===`head`)&&r<B.throat[e.throat-1]&&i>s-B.chest[e.throat-1]*a&&i<c)return e.throat===2?z.throat:z.pink;let l=t===`leg`||t===`foot`;if(e.glow&&!l&&t!==`head`&&r<B.belly[e.glow-1])return e.glow===2?z.shines:z.pale;for(let[n,{what:r,n:u}]of e.markings.entries()){if(r===`mask`){if(t===`head`&&(u===2||Math.abs(i-c)<B.eyes*a)||u===2&&(t===`foot`||t===`tail`&&i<o-B.tip*a))return z.dark;continue}let e=u===2&&t!==`foot`,d=n===0?t===`tail`||r===`back`&&t===`trunk`&&i<o+B.hips*a:(t===`trunk`||t===`neck`)&&Math.abs(i-s)<B.shoulders*a;if((e||d)&&!(l&&r===`back`))return ei(r)}return z.none}function cr(e,t,n){for(let r of n){let{geometry:n}=r.mesh,{from:i,cut:a=`along`,metres:o=1}=r,s=n.userData.pelt;if(!s)continue;delete n.userData.pelt;let c=s.length/3,l=new Float32Array(c*4),[u,d]=n.userData.crowned??[0,0];for(let e=u;e<d;e++)l[4*e+3]=z.crown;let f=e=>e<c&&(s[3*e]!==0||s[3*e+1]!==0||s[3*e+2]!==0);for(let n=0;n<c;n+=f(n)?6:3){if(!f(n))continue;let c=0,u=0,d=[0,1,2,3,4,5].map(e=>{let[r,l,d]=[s[3*(n+e)],s[3*(n+e)+1],s[3*(n+e)+2]],f=a===`along`?l:-l,p=Math.hypot(r,f);c+=f/(p||1)/6,u+=(d+i)/6;let m=a===`limb`?.3*t.unit/(p||1):1;return[r*m,f*m,d*o+i]}),p=sr(e,r,t,c,u);d.forEach((e,r)=>{for(let i=0;i<3;i++)l[4*(n+r)+i]=e[i]/t.unit;l[4*(n+r)+3]=p})}n.setAttribute(`pelt`,new ee(l,4))}}var lr=`
float peltHash(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float peltMark(vec3 h, int kind){
  float r=length(h.xy), c=h.y/max(r,.001), side=h.x<0.?1.:0.;
  float d, soft;
  if(kind==${z.stripes}) {
    // Bars that lean back as they come down, no two of a length; where the body is thin they close into rings.
    float ring=smoothstep(.62,.34,r);
    float u=h.z*1.15+.19*sin(h.z*1.9)-.17*(1.-c)*(1.-ring)+.06*sin(7.*c+4.*side);
    float bar=floor(u), reach=mix(mix(-.8,.12,peltHash(bar+.31*side)),-3.,ring);
    d=.29*smoothstep(reach,reach+.95,c)-abs(fract(u)-.5);
    if(d<-.45) d=-.45;
    soft=fwidth(u);
  } else if(kind==${z.spots}) {
    vec3 q=h*2.15;
    q.z+=.5*mod(floor(q.x)+floor(q.y),2.);
    vec3 cell=floor(q), at=q-cell-.5;
    float k=dot(cell,vec3(1.,57.,113.));
    at-=.24*(vec3(peltHash(k),peltHash(k+17.),peltHash(k+41.))-.5);
    d=(.37+.05*peltHash(k+5.))*smoothstep(-.75,-.35,c)-length(at);
    soft=max(max(fwidth(h.x),fwidth(h.y)),fwidth(h.z))*2.15;
  } else if(kind==${z.back}) {
    // A saddle with a scalloped hem.
    d=c-(.3+.2*abs(2.*fract(h.z*.95+.2)-1.));
    soft=fwidth(c);
  } else return kind==${z.dark} ? 1. : 0.;
  soft=clamp(soft,.002,.5);
  return smoothstep(-soft*.6,soft*.6,d);
}
// Skin no marking and no coat is on: a throat, pink for one copy and red for two, and the pale belly of one; a is 0 for any other.
vec4 peltSkin(int worn){
  return worn==${z.throat} ? vec4(1.,.13,.1,1.) : worn==${z.pink} ? vec4(1.,.5,.47,1.) : worn==${z.pale} ? vec4(1.,.95,.82,1.) : vec4(0.);
}
// The dark a marking is printed in: the coat's own, gone deep.
vec3 peltDark(vec3 coat){ return mix(vec3(.105,.085,.175),coat,.17); }
`,V={bare:0,body:1,limb:2,head:3,foot:4,grown:7},H=e=>e.toFixed(3),ur=`
uniform vec4 ownMarks;
uniform vec2 ownSkin;
uniform vec3 ownSpan;
int wornAt(vec4 pelt){
  int part=int(pelt.w+.5);
  if(part==${V.bare} || part==${V.grown}) return 0;
  float c=pelt.y/max(length(pelt.xy),.001), s=pelt.z;
  bool limb=part==${V.limb} || part==${V.foot}, two=ownSkin.x>1.5;
  if(ownSkin.x>0. && !limb && c<(two?${H(B.throat[1])}:${H(B.throat[0])}) && s>ownSpan.y-(two?${H(B.chest[1])}:${H(B.chest[0])}) && s<ownSpan.z) return two?${z.throat}:${z.pink};
  if(ownSkin.y>0. && !limb && part!=${V.head} && c<(ownSkin.y>1.5?${H(B.belly[1])}:${H(B.belly[0])})) return ownSkin.y>1.5?${z.shines}:${z.pale};
  for(int i=0;i<2;i++){
    int kind=int((i==0?ownMarks.x:ownMarks.z)+.5);
    bool all=(i==0?ownMarks.y:ownMarks.w)>1.5;
    if(kind==0) continue;
    if(kind==${z.dark}) {
      if(part==${V.head} && (all || abs(s-ownSpan.z)<${H(B.eyes)})) return kind;
      if(all && (part==${V.foot} || (part==${V.body} && s<ownSpan.x-${H(B.tip)}))) return kind;
      continue;
    }
    bool little=part==${V.body} && (i==0 ? s<ownSpan.x+(kind==${z.back}?${H(B.hips)}:0.) : abs(s-ownSpan.y)<${H(B.shoulders)});
    if(!(all && part!=${V.foot}) && !little) continue;
    if(limb && kind==${z.back}) continue;
    return kind;
  }
  return 0;
}
`,dr=`
vec3 shineOf(float c, float grain, float metres){
  return vec3(.1,.5,.33)*(.35+.65*smoothstep(-.35,-.95,c))*(.6+.4*grain)*(1.-smoothstep(9.,20.,metres));
}
`,ei=e=>e===`mask`?z.dark:z[e],U={sand:`#ffb98b`,rust:`#ff383e`,moss:`#a1ef24`,slate:`#a292ff`,ochre:`#ffd211`,ash:`#edf7ff`},W=Object.keys(U),ti=100,G=ti+I.pelt,ni=(W.length+1)*W.length,ri=W.length+ni,ii=`coat>=${G} && coat<${G+ri}`,ai=e=>e!==null&&Object.hasOwn(U,e)?e:null;function oi(e){let t=v(e);return ai(t.body)??ai(t.back)}var si=new WeakMap;function ci(e,t,n){return si.set(e,{part:t,original:n}),t.userData.skin=parseInt(n.slice(1),16),e}function li(e,t){let n=function(e){let t=v(e),n=W.indexOf(ai(t.body)),r=W.indexOf(ai(t.back));return n===r?n:W.length+(n+1)*W.length+(r+1)-+(r>n)}(t),r=si.get(e);if(r){let{part:e,original:n}=r,i=parseInt((oi(t)?U[oi(t)]:n).slice(1),16);if(e.userData.skin===i)return;e.userData.skin=i;let a=e.geometry.getAttribute(`paint`);for(let e=0;e<a.count;e++)a.getW(e)===I.skin&&a.setXYZ(e,(i>>16)/255,(i>>8&255)/255,(i&255)/255);a.needsUpdate=!0}else e.root.traverse(e=>{if(!(e instanceof d))return;let t=e.geometry.getAttribute(`uv`);if(!t)return;let r=t.getX(0),i=(r===I.pelt||r>=G?I.pelt:0)+(n<0?0:ti+n);if(r!==i){for(let e=0;e<t.count;e++)t.setX(e,i);t.needsUpdate=!0}})}var ui=W.map(e=>{let t=parseInt(U[e].slice(1),16);return`vec3(`+[16,8,0].map(e=>((t>>e&255)/255).toFixed(4)).join(`,`)+`)`}),di=`
float wornTin(float code, bool over){
  if(code<${W.length}. || code>=${ri}.) return code<${ri}. ? code : -1.;
  float pair=code-${W.length}., body=floor(pair/${W.length}.), back=pair-body*${W.length}.;
  if(back>=body) back+=1.;
  return (over ? back : body)-1.;
}
bool wornOver(vec3 normal, vec4 pelt){ return normal.y>.38 || pelt.w==${z.crown}.; }
`,ea=G,ta=`
  #ifdef NIGHT
    float code=uv.x-${G}.;
  #else
    float code=uv.x-${ti}.;
  #endif
  float worn=wornTin(code,wornOver(normal,pelt));
  if(code>=0. && worn>=0.) {
    if(ink.w!=${I.tooth}. && ink.w!=${I.pin}. && ink.w!=${I.flushed}.) {
      const vec3 tins[${ui.length}]=vec3[${ui.length}](${ui.join(`,`)});
      vec3 colour=tins[int(worn)];
      float l=dot(ink.rgb, vec3(.29,.59,.12));
      ink.rgb=l<.3 ? colour*(.22+.98*l) : l<.65 ? colour : mix(colour,vec3(1.),.62);
    }
  }
`;function na(e){e.surface=I.lens,e.at([0,1.7,.505],-Math.PI/2,()=>{e.panel(`#ffcc72`,0,0,-.7,2.55,1.95),e.quad(`#ffdf90`,[-1.2,.57,-.72],[1.2,.57,-.72],[1.2,.57,1.21],[-1.2,.57,1.21]),e.panel(`#a86a30`,0,.695,1.21,2.41,.26),e.panel(`#fff5bd`,0,.66,1.22,1.85,.115),e.quad(`#ad6838`,[-1.2,-.85,1],[1.2,-.85,1],[1.2,-.85,-.72],[-1.2,-.85,-.72]);for(let t of[-1,1]){let n=t*1.19;e.quad(`#d78434`,[n,-.85,-.72],[n,-.85,1],[n,.85,1],[n,.85,-.72]),e.panel(`#62371f`,t*.58,.29,-.64,.93,.45),e.panel(`#475e63`,t*.58,.29,-.62,.76,.33),e.box(`#493436`,t*.58,-.22,-.41,.82,.72,.14);for(let n of[-1,1])e.panel(`#ce7a2a`,t*.58+.21*n,-.22,-.33,.083,.72);e.panel(`#ffe38d`,t*.58,-.41,-.32,.47,.1),e.box(`#522f20`,n,-.02,1.14,.09,1.74,.092),e.panel(`#ffcf6c`,n,0,1.2,.054,1.43)}e.box(`#633a22`,0,-.8,-.18,2.25,.39,.62),e.box(`#ffcb57`,0,-.86,1,2.47,.078,.44),e.box(`#fffcde`,0,.84,1,2.46,.096,.17),e.box(`#183e4a`,0,-1.14,1.32,1.84,.13,.42),e.panel(`#fff395`,0,-1.12,1.54,1.82,.086);for(let t of[-1,1])e.box(`#ffce61`,t*.79,-1,1.34,.096,.28,.11)}),e.surface=I.aircraft,e.box(`#163345`,-1.04,1.71,-1.35,.095,1.81,1.24),e.surface=I.lens,e.at([-1.1,1.71,-1.35],-Math.PI/2,()=>{e.panel(`#50777c`,0,.31,0,.92,.67),e.panel(`#ffbe3b`,0,-.36,0,1.23,.18)})}function ra(e){let t=e.vertexCount;e.surface=I.navigation;for(let[t,n,r,i]of[[1.34,2.15,1.88,`#ff2006`],[-1.34,2.15,1.88,`#20ff76`],[0,3.78,-6.18,`#ffffff`]])e.quad(i,[t-.1,n-.1,r],[t+.1,n-.1,r],[t+.1,n+.1,r],[t-.1,n+.1,r],[0,0,1024,1024]);let n=e.vertexCount;e.surface=I.cone;let r=(e,t)=>{let n=e*P/12,r=.12+.8*t;return[Math.cos(n)*r,.94-.86*t,3.12+Math.sin(n)*r]};for(let t=0;t<12;t++)e.quad(`#ffffff`,r(t,1),r(t+1,1),r(t+1,0),r(t,0),[0,0,1024,1024]);return r=>{r.frustumCulled=!1;let i=r.geometry,a=i.getAttribute(`paint`),o=e.press.stock,{blending:s,blendSrc:c,blendDst:l}=o;return r.onBeforeRender=()=>{i.drawRange.count===1/0&&(o.blending=5,o.blendSrc=204,o.blendDst=205)},r.onAfterRender=()=>{o.blending=s,o.blendSrc=c,o.blendDst=l},(e,o)=>{let s=e===`heliFar`,c=e===`heliNear`,l=e===`heliWait`;r.renderOrder=c?11:0,i.setDrawRange(s?t:0,s?n-t:c?1/0:l?n:t);let u=o%1<.126||o%1>.24&&o%1<.32;for(let e=t+12;e<n;e++)a.setX(e,+!!u);let d=.5+.5*Math.sin(P*o/4);for(let e=n;e<a.count;e++)a.setX(e,d);a.needsUpdate=!0}}}var ia=`
  if(paint.w==${I.navigation}.) {
    vec3 anchor=position-vec3((uv-.5)*.2,0.);
    vec4 centre=viewMatrix*transform*vec4(anchor,1.);
    float far=smoothstep(18.,75.,-centre.z);
    bool tail=paint.b>.95;
    float size=tail?mix(1.,6.,paint.r):3.+far;
    gl_Position=projectionMatrix*centre;
    vec2 spread=tail?vec2(0.,6.):vec2(4.5*sign(anchor.x),0.);
    gl_Position.xy+=2.*((uv-.5)*size+spread*far)*gl_Position.w/viewport;
  }
  if(paint.w==${I.cone}.) {
    float f=1.-uv.y;
    vec3 shaft=vec3(position.x,0.,position.z-3.12);
    vec3 point=vec3(0.,.94,3.12)+shaft*(.12+3.85*f)/(.12+.8*f);
    point+=vec3(mix(-6.,6.,paint.x),-17.,2.)*f;
    world=(transform*vec4(point,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    norm=mat3(transform)*normalize(shaft);
  }
  if(paint.w>=${I.aircraft}. && paint.w<=${I.cone}.)
    gl_Position.z=min(gl_Position.z,gl_Position.w-.0078);
`,aa=`
  if(kind==${I.aircraft}) {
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
  if(kind==${I.navigation}) {
    if(base.b>.95 && base.r<.5) discard;
    float r=length(printUV-.5);
    if(r>.54) discard;
    outputInk(base*(1.5-r),1.,0.);
    return;
  }
  if(kind==${I.cone}) {
    if(!gl_FrontFacing) discard;
    float path=printUV.y;
    float strength=smoothstep(0.,.64,path)*(.13+.64*path*path);
    float centre=pow(abs(dot(normalize(n),eye)),.7);
    outputInk(vec3(.8,.96,1.),1.,0.);
    gl_FragColor.a=strength*centre;
    return;
  }
`,K=`#081d25`,oa=`#b8fff2`,sa=`#ffe496`,ca=`M5 1H23V3H5Z M13 3H15V5H13Z M1 4H3L5 8H9L11 5H18L23 10V12L20 14H10L8 11L1 9Z M15 7V11H21L17 7Z M11 14H13V16H11Z M17 14H19V16H17Z M8 16H22V18H8Z`,la=`M3 0H13L16 3V13L13 16H3L0 13V3Z`,ua=`M4 1.6H12L14.4 4V12L12 14.4H4L1.6 12V4Z`,da=`M9 3L3 9H7L5 14L13 6H9L11 3Z`,eo={todo:{bezel:`#2ec4c7`,recess:`#0a2d33`,bolt:`#94ebe3`},done:{bezel:sa,bolt:K}};function to(e,t){no(e,t)}function no(e,t){let n=eo;e(la,t?n.done.bezel:n.todo.bezel),t||e(ua,n.todo.recess),e(da,t?n.done.bolt:n.todo.bolt)}function ro(e){return(t,n)=>{e.fillStyle=n,e.fill(new Path2D(t),`evenodd`)}}var io=e=>28+14*e;function ao(e,t,n=null,r=ca){if(!Number.isInteger(e)||e<1||e>6)throw RangeError(`Expected 1–6 sockets`);let i=io(e),a=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${i} 22" shape-rendering="crispEdges">`;a+=`<rect width="${i}" height="22" fill="${K}" stroke="${t>=e?sa:`#538587`}" stroke-width="2"/>`;let o=(e,t)=>{a+=`<path d="${e}" fill="${t}" fill-rule="evenodd"/>`};a+=`<g transform="translate(2 2)">`,o(r,oa);for(let r=0;r<e;r++)a+=`</g><g transform="translate(${28+r*14} 5) scale(.75)">`,r===n&&r<t&&o(`M-2 -2H18V18H-2Z`,`#ffffff`),no(o,r<t);return{svg:a+`</g></svg>`,width:i,height:22}}function oo(e,t,n,r=24,i=ca){e.save(),e.translate(t,n),e.scale(r/24,r/24),e.translate(-12,-9),e.fillStyle=`#fff5d5`,e.fillRect(-3,-3,30,24),e.fillStyle=K,e.fillRect(-1,-1,26,20),ro(e)(i,oa),e.restore()}function so(e,t,n,r=16,i=!1){e.save(),e.translate(t,n),e.scale(r/16,r/16),e.translate(-8,-8),e.lineWidth=4,e.strokeStyle=`#fff5d5`,e.stroke(new Path2D(la)),e.lineWidth=1.9,e.strokeStyle=K,e.stroke(new Path2D(la)),no(ro(e),i),e.restore()}var co=[209,337,504];function lo(e){for(let[t,n]of co.entries())e.save(),e.scale(2,2),e.translate(0,n),e.beginPath(),e.rect(0,0,56,6),e.clip(),e.translate(0,-6*t),e.fillStyle=K,e.fillRect(0,0,56,18),ro(e)(ca,oa),e.translate(24,0),no(ro(e),!1),e.translate(16,0),no(ro(e),!0),e.restore()}function uo(e,t,n,r,i,a=!1){let o=t.length,s=i*(o?22/io(o):.8);e.surface=a?I.frontage:I.wayOut;let c=`#`+(o*65536+t.filter(Boolean).length*256).toString(16).padStart(6,`0`);e.quad(c,[-i/2,n-s/2,r],[i/2,n-s/2,r],[i/2,n+s/2,r],[-i/2,n+s/2,r],[a?-3072:0,0,1024,1024]),e.surface=I.enamel}function es(e,t,n){e.surface=I.wayOut,e.quad(t?`#0001ff`:`#0000ff`,[-1.19,n-1.19,0],[1.19,n-1.19,0],[1.19,n+1.19,0],[-1.19,n+1.19,0],[0,0,1024,1024])}var ts=`
  if(paint.w==${I.wayOut}. && paint.b>.5) {
    vec4 pivot=viewMatrix*transform*vec4(0.,position.y-(uv.y-.5)*2.38,0.,1.);
    pivot.z+=.22;
    float span=max(2.38*projectionMatrix[1][1]*viewport.y*.5, -pivot.z*16.);
    gl_Position=projectionMatrix*pivot;
    gl_Position.xy+=(uv-.5)*2.*span/viewport;
  }
  if(paint.w==${I.frontage}. && uv.x < -1.) {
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
    ink.w=${I.wayOut}.;
    // Look round twenty-seven: only from before the front; from behind or
    // the side a far board stood on a wall with no door.
    if(dot(cameraPosition-transform[3].xyz,(transform*vec4(0.,0.,1.,0.)).xyz)<0.) gl_Position=vec4(0.,0.,2.,1.);
  }
`,ns=`
  vec3 cutInk(vec2 p) {
    float row=floor(clamp(p.y,0.,17.99))+.5;
    float strip=row<6.?${co[0]}.:row<12.?${co[1]}.:${co[2]}.;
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
`,rs=.38;function is(e,t){let n=R(t/.075)-R((t-.075)/.17),r=R((t-.13)/.1)-R((t-.23)/.15);e.position.set(-.048*n+.014*r,.042*n-.009*r,.019*n),e.rotation.set(.032*n,.026*n,-.127*n+.022*r)}function as(e,t,n=1){let r=e.geometry.getAttribute(`position`),i=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++){let a=r.getX(e),o=r.getY(e),s=r.getZ(e),c,l;t===`rifle`?(c=(s+.05)/.114,l=(o-.073+.49*a)/.054):t===`hand`?(c=(n*a+.012-.36*o)/.05,l=(o-(n<0?.03:.004)-.18*s)/.056):(c=(n*a+.014)/.063,l=(o-.251+.47*n*a)/.044),i.setXY(e,c,l-16)}}var os=`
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
`,ss=[209,337,504],cs=224,ls=34,q={rounds:[4,15],aid:[19,30],rows:[0,7]},us={rounds:`#ffb13d`,aid:`#d9fff0`},ds=7,ec=`#0b7038`,tc=e=>`vec3(${[1,3,5].map(t=>(parseInt(e.slice(t,t+2),16)/255).toFixed(3)).join(`,`)})`;function nc(e){let t=(t,n,r,i,a)=>{e.fillStyle=t,e.fillRect(n,r,i,a)},n=`#0b171e`,r=`#fff2af`;for(let[i,a]of ss.entries())for(let o=0;o<5;o++){if(e.save(),e.scale(2,2),e.translate(cs+ls*o,a),e.beginPath(),e.rect(0,0,ls,6),e.clip(),e.translate(0,-6*i),o<4){let e=o>=2;if(t(n,0,e?3:4,34,15),t(`#ffa225`,0,e?3.5:4.5,34,e?3.5:1),!e){for(let e=5.5;e<29;e+=3)t(`#e9ddb8`,e,6.5,2,1.5);t(`#1b3034`,1,14,32,3),t(`#532e1b`,1,17,32,1)}if(o%2==0)e?(t(`#efa044`,2,10,8,8),t(r,2,10,8,2),t(`#ffcf72`,15,10,17,6)):(t(`#a86d34`,2.5,8.5,7.5,8.5),t(r,3,8,7,.5),t(`#855237`,3,10,2,7),t(`#4e3027`,5,11,4,6),t(`#b77535`,11,8.5,1,8.5),t(`#ffcf72`,14,8.5,17.5,5),t(n,22,8.5,1.5,5),t(`#cdbf97`,13.5,13.5,18.5,.5));else for(let n of[2,e?21:19])t(`#ffbf5a`,n,e?10:8.5,e?11:13,e?6:4.5),e||t(r,n,8.5,13,.5)}else{t(n,0,0,34,18),t(`#4eaaaa`,0,0,34,1),t(`#234145`,1,16,32,2),t(`#396061`,14,14,6,4);for(let e of[1,27])t(`#2d585b`,e,2,6,16),t(`#c1fff5`,e,7,6,3),t(`#598a82`,e,10,6,2)}e.restore()}}var rc=`
  float hut=mod(floor((uv.x*512.-${cs}.)/${ls}.),10.);
  if(paint.w==${I.frontage}. && uv.x>0. && (hut<2. || (hut>=5. && hut<7.)) && gl_Position.w>110.) {
    vec4 pivot=projectionMatrix*viewMatrix*transform[3];
    vec2 centre=pivot.xy/pivot.w*viewport*.5;
    vec2 pixel=gl_Position.xy/gl_Position.w*viewport*.5;
    float side=sign(pixel.x-centre.x);
    vec2 fit=vec2(side*ceil(side*pixel.x+.35),
                  floor(centre.y+.5)+ceil(max(0.,pixel.y-centre.y)+.9*uv.y));
    if(uv.y==0.) fit.y=floor(centre.y+.5);
    gl_Position.xy=mix(pixel,fit,smoothstep(110.,210.,gl_Position.w))*2./viewport*gl_Position.w;
  }
`,ic=`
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
    float y=row<6.?${ss[0]}.:row<12.?${ss[1]}.:${ss[2]}.;
    bool shut=x>=394. && x<462.;
    if(shut) x-=170.;
    // The two signs. Nearly edge-on they are left out: a plate there can resolve as a detached pin light.
    if(x<292. && row<${q.rows[1]}. && facing>=.48) {
      float c=mod(x-${cs}.,${ls}.);
      bool mark=metres<65.;
      if(!shut && c>=${q.rounds[0]}. && c<${q.rounds[1]}.) {
        float u=c-${q.rounds[0]}.;
        bool brass=mark && row>=1. && row<6. && mod(u-1.,3.3)<1.7 && u>=1. && u<9.7;
        return vec4(brass?vec3(.043,.09,.118):${tc(us.rounds)},1.);
      }
      if(aid && c>=${q.aid[0]}. && c<${q.aid[1]}.) {
        vec2 u=vec2(c-${(q.aid[0]+q.aid[1])/2},row-3.5);
        bool cross_=mark && ((abs(u.x)<1.2 && abs(u.y)<2.6) || (abs(u.x)<3.9 && abs(u.y)<.8));
        return vec4(cross_?${tc(ec)}:${tc(us.aid)},1.);
      }
    }
    if(x<292.) {
      if(metres>118.) x+=68.;
    }
    if(shut) return vec4(.043,.09,.118,step(4.,row));
    return texture2D(sheet,vec2(x,512.-y-mod(row,6.))/512.);
  }
`;function ac(e,t,n,r,i){e.quad(`#ffffff`,[-n/2,0,t],[n/2,0,t],[n/2,r,t],[-n/2,r,t],[(cs+ls*i)*2+.1,0,67.8,1024])}function oc(e,t=!1,n=!1){(!t||n)&&(e.surface=I.apron,e.quad(t?`#7fb8a4`:`#ffbd60`,[-1,.064,1],[1,.064,1],[1,.064,-1],[-1,.064,-1])),e.surface=I.frontage;for(let r=0;r<4;r++)e.at([0,0,0],r*N/2,()=>{ac(e,r%2?3.4:2.5,r%2?5:6.8,4.77,+!!r+(t?5:0)+(n?10:0))})}function sc(e){e.surface=I.frontage;for(let t=0;t<4;t++)e.at([0,0,0],t*N/2,()=>{ac(e,9.92,13.42,8,t===0?4:ds),e.at([8.315,0,8.315],N/4,()=>ac(e,0,4.64,8,ds))}),e.at([-6.56,0,-6.56],t*N/2,()=>{e.panel(`#0b171e`,0,9.5,2.17,4.34,3.2),e.panel(`#4eaaaa`,0,11.6,2.17,4.34,1),e.panel(`#0b171e`,0,12.42,2.17,4.34,.64)})}function cc(e,t,n,r,i={}){let{deck:a,faces:o=1/0}=i,s=new p;e.frustumCulled=!1,t.fades&&(e.geometry.addGroup(0,n,0),e.geometry.addGroup(n,1/0,1),e.material=[t.stock,t.fades]),e.geometry.setDrawRange(0,n),e.onBeforeRender=(t,i,c)=>{e.worldToLocal(s.setFromMatrixPosition(c.matrixWorld));let l=Math.abs(s.x),u=Math.abs(s.z);a&&s.y>=a.y&&l<9&&u<9&&l+u<15?e.geometry.setDrawRange(0,a.end):l*l+u*u>r*r?e.geometry.setDrawRange(n,l*l+u*u>320**2?0:1/0):l*l+u*u>196&&e.geometry.setDrawRange(0,o)},e.onAfterRender=()=>e.geometry.setDrawRange(0,n)}function lc(e,t){let n=e.geometry.getAttribute(`paint`);for(let e=0;e<t;e++)n.setW(e,n.getW(e)+.25)}var uc={fog:{near:10,far:34,bank:.246,sharpness:3.84,at:.042,colour:[0,0,0]},interior:!1,ambient:.012,lambert:.024,toward:[.5,.8,-.3],lamp:{reach:9,spread:.14,cap:2.2,wrap:.08},eye:{power:.72,spread:7,from:2,by:16,widens:0},glow:{strength:.055,white:1.85,red:2.9,from:8,by:32},wet:{exponent:63,strength:.41,within:14},mist:{height:.85,sharpness:.65,from:6,by:20,strength:.065,pool:0},sheen:{...y},rain:{film:0,held:0,fill:0},feet:0,dyed:0,roofed:0,current:1};function dc(e,t){t.interior!==void 0&&(e.interior=t.interior);for(let n of[`ambient`,`lambert`,`feet`,`dyed`,`roofed`,`current`])t[n]!==void 0&&(e[n]=t[n]);t.toward&&(e.toward=[...t.toward]);for(let n of[`lamp`,`glow`,`wet`,`mist`,`sheen`,`rain`])t[n]&&Object.assign(e[n],t[n]);typeof t.eye==`number`?e.eye.power=t.eye:t.eye&&Object.assign(e.eye,t.eye),Array.isArray(t.fog)?[e.fog.near,e.fog.far]=t.fog:t.fog&&(Object.assign(e.fog,t.fog),t.fog.colour&&(e.fog.colour=[...t.fog.colour]))}var el=`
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
float farGround(float run) { return mix(${b.near.toFixed(3)},1.,smoothstep(${b.fromMetres.toFixed(1)},${b.toMetres.toFixed(1)},run)); }
vec3 air(vec3 dir, float clock) {
  vec3 mist=horizon(dir,clock);
  if(dp.interior || dir.y>=0.) return mist;
  float run=max(cameraPosition.y,.4)*length(dir.xz)/max(-dir.y,.0001);
  return mist*farGround(run);
}
`,tl=e=>`vec3(`+e.map(e=>e.toFixed(4)).join(`,`)+`)`,nl=`
${el}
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
const vec3 signal=${tl(C.signal)};
float luma(vec3 c){ return dot(c,${tl(C.luma)}); }
vec3 copy(float x) {
  return ${tl(C.paper[0])}*x+${tl(C.paper[1])}*x*x;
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
  return floor(clamp(color,0.,1.)*${C.levels}.+stepper)/${C.levels}.;
}
vec3 screen(vec3 color){ return screen(color,0.); }
float vignette(vec2 spot) {
  return 1.-${C.vignette.strength}*smoothstep(${C.vignette.from},${C.vignette.to},length(spot));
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
  bool water=kind==${I.water} || kind==${I.pond} || kind==${I.brook};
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
`;function rl(e,t,n=!1){e.traverse(e=>{if(!(e instanceof d))return;let r=e.geometry.getAttribute(`paint`),i=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++){let a=r.getW(e);a!==I.print&&a!==I.ad&&a!==I.number&&(n&&i.setY(e,-1),i.setX(e,a===I.scotchlite?a:t))}})}function il(e,t=!1){let n=!1;return r=>{n!==r&&(n=r,e.traverse(e=>{if(!(e instanceof d))return;let r=e.geometry.getAttribute(`uv`);for(let e=0;e<r.count;e++)r.setY(e,n===!0?-2:n||t?-1:1);r.needsUpdate=!0}))}}var al=`
  int coat=int(printUV.x+.5);
  bool dyed=${ii};
  if(dyed) coat=${I.pelt};
  if(coat>=${I.pelt} && coat<=${I.spoor}) {
    bool cloth=coat==${I.uniform} || coat==${I.scotchlite};
    float grain=cloth ? .72+.34*dirt : .89+.16*texture2D(scales,(local.zy+local.x*.43)/1.65).r;
    if(fold) grain*=clamp(dirt*1.36,.44,1.08);
    // Hollow cheeks and mud rubbed into the low, forward-facing planes.
    float mud=(1.-smoothstep(.16,.49,world.y))*(.42+.28*sin(local.x*18.+local.y*5.));
    float rim=pow(1.-clamp(dot(-eye,n),0.,1.),3.);
    float pool=max(0.,light-dp.ambient-dp.lambert*max(0.,dot(n,normalize(dp.toward))));
    float key=min(.93,pool*(cloth?1.26:1.22));
    // Some hide sees the diffuser even when the overhanging brow
    // blocks direct light. Preserve colour on low and distant animals.
    if(coat==${I.pelt}) {
      float wrap=0.;
      for(int i=0;i<16;i++) if(lamps[i].w>0.) {
        float f=max(0.,1.-length(lamps[i].xyz-world)/dp.lamp.reach);
        wrap=max(wrap,f*f*min(lamps[i].w,11.));
      }
      float farSide=smoothstep(11.,24.,distanceToEye);
      key=max(key,min(.42+.22*farSide,wrap*(.38+.18*farSide)));
      // The throat and tail flag of a hatchling occupy barely a pixel.
      // Preserve the pale band across a low, wet surface in a pool.
      if(kind==${I.tooth} || flush) mud*=.13;
      if(kind==${I.tooth}) key+=.22*smoothstep(0.,.45,wrap);
    }
    float fill=(cloth?.15:.11)*smoothstep(0.,.14,pool);
    if(coat==${I.spoor}) {
      mud=0.;
      key=min(1.,pool*2.1);
    }
    // The prone uniform, steel and wet ground take a glancing beam.
    // Keep the reflection below the direct light ceiling and let it
    // disappear completely outside the original torch and lamp pools.
    if(printUV.y<-.5) {
      float caught=smoothstep(.0001,.004,pool);
      mud*=.28;
      key=max(key,(coat==${I.spoor}?.71:.63)*caught);
      if(coat==${I.scotchlite}) key=max(key,.84*caught);
    }
    if(coat==${I.scotchlite}) key+=(printUV.y<-.5?.14:.48)*smoothstep(0.,.07,pool);
    if(coat==${I.talon}) key*=.85;
    vec3 skin=mix(base,vec3(luma(base)),cloth?.17:.22)*vec3(.89,.92,.84);
    // A flatter ground under paint. Lift the diffuse return across a
    // lamp pool, retaining the black floor, the fog and the red display.
    if(dyed && !flush && kind!=${I.pin} && kind!=${I.tooth}) {
      skin=base*vec3(.97,1.,.94);
      grain=mix(grain,1.,.63);
      key*=1.15+.83*smoothstep(9.,20.,distanceToEye);
    }
    if(flush) skin=signal*(.82+.45*luma(base));
    if(kind==${I.pin}) skin=vec3(1.3,1.29,.96);
    if(kind==${I.tooth}) skin*=1.16;
    // Pale exposed teeth and rubbed hems catch an oblique light. No
    // self-lit body when the lamp goes out. A flare colours the dim side.
    paint=skin*grain*(key+fill+rim*key*.33)*(1.-mud);
    // The rolled flank faces the low sky. Keep its cold reflection
    // on the upper facets when a dead walk lamp leaves black paving.
    if(coat==${I.pelt} && printUV.y<-.5 && printUV.y>-1.5) {
      float wetSide=(.38+.62*smoothstep(-.35,.72,n.y))*smoothstep(9.,16.,distanceToEye);
      paint=max(paint,haze*(.64+1.94*luma(skin))*wetSide);
    }
    // At twenty metres the prone jacket is four print rows high.
    // Carry the lamp return across adjacent facets before the fog pass.
    if(printUV.y < -1.5) {
      float glint=smoothstep(8.,19.,distanceToEye)*smoothstep(.001,.03,pool);
      paint+=skin*glint*(cloth?1.57:.49);
      if(kind==${I.pin}) paint=vec3(.04)*key;
    }
    bounce*=.56+.44*base;
    stock=.14+.86*luma(base);
    if(coat==${I.talon} && kind==${I.lit}) paint=vec3(.96,.94,.71);
    if(coat==${I.talon} && kind==${I.enamelRed}) paint=vec3(.16,.055,.034);
  }
`,J=256,Y={meadow:0,seed:1,scrub:2,shell:3,ochre:4},ol=function(){let e=new Uint8Array(J*J*4).fill(128);for(let t=3;t<e.length;t+=4)e[t]=Y.shell;if(typeof document>`u`)return e;let t=document.createElement(`canvas`);t.width=t.height=J;let n=t.getContext(`2d`);for(let[t,r]of[[`M-10 2L-6 0L0 0L-5 -8L2 -4L3 -12L6 -3L11 -5L6 2L1 4Z`,`M0 0L3 -12L4 -1L11 -5L5 2Z`],[`M-14 2L-4 -3L2 0L-3 -11L3 -9L6 -2L14 -3L10 3L3 5Z`,`M-12 1L-4 -3L2 0L-3 -11L4 -3L3 2L14 -3L7 3Z`],[`M-10 1L-6 -3L1 -5L7 -2L8 1L3 4L-4 4ZM11 5L15 4L14 7Z`,`M-9 1L-4 -3L2 -4L5 -1L1 2ZM11 4L15 3L14 5Z`]].entries()){let i=F(212);n.fillStyle=`#808080`,n.fillRect(0,0,J,J);for(let e=0;e<4;e++)for(let t=0;t<4;t++){n.save(),n.translate(64*t+18+28*i(),64*e+15+31*i());let a=.57+.53*i();n.scale(i()>.5?a:-a,a),n.rotate(.91*(i()-.5));for(let i=0;i<2;i++){n.fillStyle=i?`#eeeeee`:`#222222`;let a=i?`M-10 0L2 -3L9 0L-1 1Z`:`M-9 0L7 -1L4 2L-2 3Z`;n.fill(new Path2D((t+e*3)%3==1?a:r[i]))}n.restore()}let a=n.getImageData(0,0,J,J).data;for(let n=0;n<e.length;n+=4)e[n+t]=a[n]}return e}();function sl(e,t,n){let r=24*e,i=24*t,a=ol.slice(),o=new Uint8Array(J*J);for(let n=0;n<=2*(t+12);n++)for(let r=0;r<=2*(e+12);r++){let i=r-12,o=n-12,s=Math.min(i,o,e*2-i,t*2-o),c=Math.sin(.29*i+.42*o)+.67*Math.cos(.49*i-.28*o)+.36*Math.sin(.67*o+.83*i),l=Math.cos(.46*i-.24*o)+.78*Math.sin(.31*o+.25*i)+.26*Math.sin(.82*o),u=.56+.69*Math.sin(.48*i+.31*o)+.74*Math.cos(.34*i-.59*o),d=c>.42?Y.seed:l<-.55?Y.scrub:Y.meadow,f=s<Math.min(1.35,3.4*u)-2.4?Y.shell:d;a[(r+J*n)*4+3]=f}for(let{asset:e,at:t}of n){let n=e===`ground.forest`?3:e===`ground.water`?2:+(e===`ground.ridge`);if(!n)continue;let r=Math.round(t.x/12)+12,i=Math.round(t.z/12)+12;for(let e=-3;e<=3;e++)for(let t=-3;t<=3;t++){let s=r+e+J*(i+t),c=n===3?2.47:n===2?1.72:1.82,l=.34*Math.sin(.76*(r+e)+1.29*(i+t));o[s]>=n||e*e+t*t>(c+l)**2||(o[s]=n,a[s*4+3]=n===3?Y.scrub:n===2?Y.shell:Y.ochre)}}return{data:a,width:J,height:J,w:r,d:i}}var cl=`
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
`,ll=[`gallimimus`,`stegosaurus`,`triceratops`,`diplodocus`,`dilophosaurus`,`velociraptor`,`tyrannosaurus`],ul=200;function dl(e){return ul+ll.indexOf(e)}function eu(e,t){let n=ll.filter(e=>t.includes(e)).map(dl),r=F(Math.imul(e^e>>>16,0x9e3779b1));for(let e=n.length-1;e>0;e--){let t=Math.floor(r()*(e+1)),i=n[e];n[e]=n[t],n[t]=i}return n}function tu(e,t=!1){let n=e>=ul&&e<ul+ll.length?e-ul:6;return[736+n%3*52,174+Math.floor(n/3)*78+(t?12:0),52,t?52:78]}function nu(e,t){for(let[n,r]of ll.entries()){let[i,a,o,s]=tu(ul+n);e.save(),e.translate(i,a),e.beginPath(),e.rect(0,0,o,s),e.clip(),e.fillStyle=[j,ce,`#a43354`,`#015d88`,`#704279`,`#186057`,j][n],e.fillRect(0,0,o,s),e.fillStyle=k;for(let t of[2,72])e.fillRect(0,t,o,3);e.translate(0,12);function c(t,n,r=0){e.fillStyle=n,e.fill(new Path2D(t)),r&&(e.lineJoin=`round`,e.lineWidth=r,e.strokeStyle=D,e.stroke(new Path2D(t)))}function l(t,n,r,i){e.fillStyle=i,e.beginPath(),e.arc(t,n,r,0,P),e.fill()}function u(e,t){l(e,t,5.6,D),l(e,t,4.2,M),l(e+1.5,t,2.8,D),l(e+2,t-1,1,M)}l(26,26,25,M),l(26,26,23,k),e.save(),e.translate(26,26);for(let t=0;t<12;t++)e.rotate(P/12),c(`M-3 -22L0 -6L3 -22Z`,A);switch(e.restore(),r){case`gallimimus`:c(`M7 46L20 30Q5 7 25 11Q39 7 39 23L29 32L24 49Z`,`#f59537`,2.8),c(`M19 20L7 10L22 13L13 5L27 11L32 6L33 13Z`,j,2),c(`M30 24L39 20Q50 21 47 30L34 35L29 31Z`,M,2.4),c(`M31 27Q38 30 47 26L34 31Z`,D),u(28,21);break;case`stegosaurus`:c(`M3 30L4 14L13 19L15 4L25 13L33 7L37 26Z`,j,3),c(`M2 35Q11 14 30 24Q42 21 43 32L49 38Q41 46 29 40L14 47Z`,`#65c27a`,3),c(`M25 34Q36 39 48 36Q41 44 25 34`,D),u(35,31);break;case`triceratops`:c(`M29 32L13 44L5 36L8 29L2 22L7 15L6 9L18 4L24 10L31 6L34 26Z`,j,2.5),c(`M12 41L17 20Q35 13 42 30L49 35L40 43L27 39L22 47Z`,le,2.6),c(`M14 22L27 2L26 23ZM28 22L45 4L38 25ZM39 32L48 24L46 34Z`,M,2),u(27,29);break;case`diplodocus`:c(`M8 43Q23 35 14 20Q10 6 27 8L42 13Q50 22 39 24L28 23Q34 38 26 50Z`,`#50c6c4`,3),c(`M24 18Q30 21 43 18Q38 24 24 18`,D),c(`M20 23L26 25Q33 42 24 48L19 47Q26 36 20 23`,M),u(24,15);break;case`dilophosaurus`:c(`M20 44L7 48L8 37L1 32L8 24L3 14L16 15L17 2L28 11L39 3L37 16L49 13L44 24L50 37L38 36L39 47Z`,`#ed4e2b`,2.5),c(`M11 37L23 29L6 31L19 26L10 18L25 24L22 10L33 25L45 22L33 33Z`,A),c(`M15 41L20 19Q28 12 38 23L48 27L44 34L30 34L24 47Z`,ce,2),u(28,24);break;case`velociraptor`:c(`M6 43L13 25L2 20L12 18L4 9L17 14L14 5L28 14Q34 12 39 21L50 24L47 31L28 29L44 39L29 40L20 47Z`,`#27add6`,2.6),c(`M6 19L22 22L35 27L48 26L39 30L21 27Z`,M),c(`M24 29L45 31L41 35L38 32L34 35L32 32Z`,D),u(28,20);break;case`tyrannosaurus`:e.save(),e.scale(.119,.119),t(e),e.restore()}c(`M0 67L9 58L12 65L26 60L31 68L49 57L52 66Z`,D),c(`M5 30L10 35L8 52ZM36 41L39 40L38 55ZM42 -11L45 -12L44 4Z`,`#452c2588`),e.restore()}}function X(e,t,n){e.fillStyle=t,e.fill(new Path2D(n))}function ru(e,t,n,r){e.strokeStyle=t,e.lineWidth=r,e.stroke(new Path2D(n))}function iu(e){e.fillStyle=`#453f32`,e.fillRect(0,0,128,128);for(let t=0;t<8;t++)for(let n=-1;n<5;n++){let r=n*32+t%2*16,i=t*16;e.fillStyle=`#fff1bd`,e.fillRect(r,i,30,14),e.fillStyle=[`#dbc08b`,`#ffe2ad`,`#e9cc98`,`#e2c38e`,`#efdaa1`][(t*3+(n+4)%4)%5],e.fillRect(r+1,i+1,29,13),e.fillStyle=`#857454`,e.fillRect(r+1,i+13,29,1),e.fillRect(r+29,i+2,1,11)}ru(e,`#715845`,`M0 93l9-6 5 1 8-9 6-1 4-8 12-5m-22 14 2 6-4 7M112 48l-9 12 1 9-7 6m6-15-7-2-8-11`,1.6),X(e,`#473e33`,`M82 16l14 1-4 7-3-4ZM96 81h7l-7 6ZM95 104v8h-9Z`),X(e,`#33433dd9`,`M48 101l5-6 19 1 6-7 6 2 3 7 16 1 6 6-1 4-12 1-6 6-15 1-9-8-19-1-8-4Z`),ru(e,`#acb198`,`M43 104l12 1 6-3h12m4 7h14l6-3h9M68 98h8l6-4`,1.4);let t=(t,n,r)=>{for(let[i,a]of t)e.save(),e.translate(i,a),X(e,`#282725`,n),ru(e,`#fceeb9`,r,1),e.restore()};t([[0,0],[5,1.75],[10,3.5]],`M81 78l-1-9-14-35 12 22 6 13Z`,`M84 67L72 46`),t([[0,0],[-3,7]],`M60 9l-13 5-11 9 14-5 9-6Z`,`M57 14L44 21`),t([[0,0],[6,-3],[11,1],[16,5]],`M38 55l1-9 5-8-2 10Z`,`M41 50l3-8`)}var au={paving:[{box:[64,32,98,84],bare:[-64,-32]},{box:[32,2,64,32],bare:[-32,0]},{box:[34,34,64,62],bare:[-32,0]}],enamel:[{box:[31,48,60,69],bare:[64,0]},{box:[86,73,119,85],bare:[-64,0]}]};function ou(){let e=new Uint8Array(65536);function t(t,n,r=0,i=0){let a=[],o=n.filter((e,t)=>t%2),s=Math.min(128,i+Math.max(...o));for(let c=Math.max(0,i+Math.min(...o));c<s;c++){let o=c+.5-i;a.length=0;for(let e=0,t=n.length-2;e<n.length;t=e,e+=2){let i=n[e+1],s=n[t+1];i>o!=s>o&&a.push(r+n[e]+(n[t]-n[e])*(o-i)/(s-i))}a.sort((e,t)=>e-t);for(let n=0;n<a.length;n+=2){let r=Math.min(128,a[n+1]-.5);for(let i=Math.max(0,Math.ceil(a[n]-.5));i<r;i++){let n=4*((127-c)*128+i);e[n]=t>>16,e[n+1]=t>>8,e[n+2]=t,e[n+3]=255}}}}t(7903307,[0,0,128,0,128,128,0,128]),t(0xa3ad58,[0,14,25,16,43,23,73,14,105,17,128,14,128,47,104,52,62,53,53,41,30,38,0,47]),t(5668162,[0,84,12,76,41,75,58,90,89,94,113,84,128,84,128,109,102,112,86,108,62,116,43,112,24,100,0,109]),t(0xc3ad6d,[21,54,38,37,59,40,64,36,87,36,98,44,92,65,73,70,48,79,40,70,24,66]),t(0xe6c782,[30,56,49,46,67,48,79,40,88,48,77,61,51,65,45,60]);for(let[e,n]of[[10,20],[18,63],[58,90],[117,66],[65,30],[110,14],[92,103],[25,110],[47,12],[12,98],[103,57]])t(3824185,[-7,2,0,0,7,1,3,3,-3,5],e,n),t(3824185,[0,0,-5,-5,-1,-3,0,-8,2,-2,6,-4,2,1],e,n),t(0xbed468,[0,1,2,-5,3,0,8,-2,2,2],e,n);return e}function su(e){e.fillStyle=`#ce0000`,e.fillRect(0,0,128,128),X(e,`#9c0000`,`M0 16l19-3 7-4 24 7 18-4 16 1 19 5 25-2v7l-20 3-26-5-8 1-6 19-1-17-4 4-1 19-2-23-25-2-11 4-5 10-1-12-18-1Z`),X(e,`#810000`,`M0 103l27 4 14-9 5 3 36-4 19 6 27 0v15l-9 1-22-4-40 4-23-1-11-5-23 5Z`);for(let t of[12,76]){e.fillStyle=`#730000`,e.fillRect(t,0,1,128),e.fillStyle=`#ec0000`,e.fillRect(t+1,0,1,128);for(let n of[19,110])e.fillStyle=`#5d0000`,e.fillRect(t+4,n,4,4),e.fillStyle=`#eb0000`,e.fillRect(t+5,n,2,2),X(e,`#7e0000`,`M${t+4} ${n+4}h3l-2 13Z`)}ru(e,`#8b0000`,`M33 63l14-5 8-1 11-5M40 64l14-4M89 76l10 1 16-8M89 80l13-2`,1.4),e.globalCompositeOperation=`lighter`,X(e,`#00ff00`,`M39 22L64 12 89 22 86 57 64 79 42 57ZM64 19L45 26 48 54 64 70 80 54 83 26Z`),X(e,`#00ff00`,`M64 25l4 13 14 0-11 8 4 13-11-8-11 8 4-13-11-8h14Z`),X(e,`#00ff00`,`M8 26h5v5H8ZM115 26h5v5h-5ZM8 65h5v5H8ZM115 65h5v5h-5ZM7 45h24v5H7ZM97 45h24v5H97Z`),e.fillStyle=`#00ff00`,e.font=`900 19px "DejaVu Sans",sans-serif`,e.textAlign=`center`,e.fillText(`SECURITY`,64,100,111);for(let t of[8,96])e.fillRect(t,111,24,4);X(e,`#00ff00`,`M60 111v-4q4-11 8 0v4h3v10H57v-10ZM62 111h4v-5h-4Z`),X(e,`#0000d7`,`M42 78l-4-29 5-4 5 19 2-43 6-4 2 46 4-54 6-2 1 52 5-42 6 2-3 46 10-29 6 1-10 47-9 10-6 27-2-24-14-6-1 19-4-17-9-10-18-27 6-2Z`),X(e,`#000076`,`M34 88l6 1 4 8-7-2ZM78 96l5-6-3 24ZM24 73l4 1 2 6-5-1Z`),e.globalCompositeOperation=`source-over`}var cu=[0,0,440,416],lu=[0,432,1024,240],uu=[468,0,544,88],du=[454,100,260,312],ed=[736,96,288,64],td=[736,174,156,236],nd=[0,688,240,108],rd=[272,688,486,98],id=[800,680,188,190],ad=[0,813,512,192];function od(e,t,n){if(typeof document>`u`){let t=new ie;return t.image={width:e,height:e},t.generateMipmaps=!n,t}let r=document.createElement(`canvas`);r.width=r.height=e,t(r.getContext(`2d`));let i=new re(r);return i.wrapS=i.wrapT=_,i.generateMipmaps=!n,i.magFilter=n?g:l,i.minFilter=n?g:ne,i}function Z(e,t,n,r,i){e.fillStyle=i,e.beginPath(),e.arc(t,n,r,0,P),e.fill()}function Q(e,t,n,r,i,a,o,s=0){e.save(),e.translate(n,r),e.font=`900 120px "DejaVu Sans",sans-serif`,e.transform(i/e.measureText(t).width,0,-s,a/88,0,0),e.fillStyle=o,e.fillText(t,0,0),e.restore()}function sd(e){Z(e,214,211,203,D),Z(e,214,211,195,M),Z(e,214,211,180,k),e.save(),e.translate(214,211);for(let t=0;t<17;t++)e.rotate(P/17),e.fillStyle=A,e.fill(new Path2D(`M-16 -179L0 -70 16 -179Z`));e.restore(),e.lineJoin=`round`,e.lineCap=`round`;function t(t,n,r=0,i=D){let a=new Path2D(t);e.fillStyle=n,e.fill(a),r&&(e.lineWidth=r,e.strokeStyle=i,e.stroke(a))}t(`M81 280 Q17 224 80 206 Q7 122 100 138 Q56 40 161 91 Q181 8 217 95 L175 224Z`,j,10),t(`M65 317 Q124 274 91 201 C71 123 150 71 209 101 Q241 107 252 140 C329 128 390 110 416 165 Q448 230 373 243 Q362 327 252 331 L250 387 Q142 409 65 317Z`,le,12),t(`M120 358Q195 309 174 241Q242 292 339 305L246 324L244 386Q187 396 120 358`,M),t(`M165 227 Q261 247 381 213 Q350 279 267 276 Q205 275 165 227Z`,D,7),t(`M200 236L222 251L236 239L260 256L277 237L299 250L315 232L334 239L350 226 Q254 248 200 236`,M,3,M),t(`M150 223 Q161 216 175 219`,le,6),t(`M151 186Q143 127 180 130Q211 133 207 183Z`,M,8),Z(e,188,164,17,D),Z(e,195,156,5,M),Z(e,375,165,9,D),Z(e,350,168,6,D);for(let[t,n]of[[122,201],[106,183],[136,259],[104,296],[120,283]])Z(e,t,n,6,tt);t(`M136 116Q165 74 201 96L164 102Z`,D,6)}function cd(e){return[525+e%5*53,807+Math.floor(e/5)*99,53,99]}function ld(e){return od(e?512:1024,t=>{e&&t.scale(.5,.5);function n([e,n,r,i],a,o){t.save(),t.translate(e,n),t.beginPath(),t.rect(0,0,r,i),t.clip(),t.fillStyle=a,t.fillRect(0,0,r,i),o(r,i),t.restore()}e&&(nc(t),lo(t)),n(cu,`transparent`,()=>sd(t)),n(lu,j,()=>{t.fillStyle=ue,t.fillRect(0,0,1024,13),t.fillStyle=de,t.fillRect(0,222,1024,18),Q(t,`CALDERA`,41,200,942,150,de),Q(t,`CALDERA`,41,192,942,150,M)}),n(uu,k,()=>Q(t,`R E S E R V E`,30,70,484,53,D)),n(du,M,()=>{t.fillStyle=j,t.fill(new Path2D(`M18 162L130 9L242 162Z`)),Q(t,`!`,94,147,72,83,M),t.fillStyle=j,t.fillRect(0,180,260,132),Q(t,`KEEP`,12,239,236,52,M),Q(t,`OUT`,12,302,236,54,M)}),n(ed,k,()=>{t.fillStyle=D;for(let e=-96;e<288;e+=96)t.fill(new Path2D(`M${e} 64 l48 -64 h48 l-48 64Z`))}),e?nu(t,sd):n(td,j,()=>{t.save(),t.translate(1,9),t.scale(.35,.35),sd(t),t.restore(),Q(t,`CALDERA`,6,198,144,30,M),Q(t,`RESERVE`,24,221,108,17,A)}),n(nd,ce,()=>{t.fillStyle=M,t.fill(new Path2D(`M19 44H155V17L223 54L155 94V67H19Z`))}),n(rd,D,()=>Q(t,`WELCOME!`,20,79,446,60,A,.15)),n(id,`transparent`,()=>{t.fillStyle=D,t.fill(new Path2D(`M74 174C68 105 17 121 8 42Q49 45 72 83Q62 37 98 5Q122 45 112 86Q134 54 181 49C171 122 116 104 117 175Q95 188 74 174Z`))});for(let e=0;e<10;e++)n(cd(e),M,()=>Q(t,String(e),0,88,53,76,D));e&&n(ad,`transparent`,()=>{t.strokeStyle=D,t.lineWidth=4,t.stroke(new Path2D(`M0 50L139 102L153 98L195 136L225 39L260 0M225 39L387 104L395 98L512 194M195 136L202 200M387 104L327 175`)),t.fillStyle=`#030e10`,t.fill(new Path2D(`M184 127L200 115L225 39L317 77L282 102L254 99L230 163Z`))})},e)}function ud(e,t){if(e===`grass`&&t){let e=new a(ou(),128,128);return e.wrapS=e.wrapT=_,e.needsUpdate=!0,e}let n=t?128:256,r=F(327);return od(n,i=>{if(i.scale(n/128,n/128),t&&e===`wall`)return su(i);if(t&&e===`path`)return iu(i);let a=e===`wall`;if(i.fillStyle=e===`grass`?`#addb5b`:e===`path`?`#ffdfa2`:a?`#d4d4d4`:`#a3a3a3`,i.fillRect(0,0,128,128),e===`grass`){for(let e=0;e<54;e++){let t=r()*120+4,n=r()*120+4;i.fillStyle=e%2?`#9ccf54`:`#c2e86c`,i.fillRect(t,n,1+r()*3,1),e%4==1&&(i.fillStyle=`#90c950`,i.fill(new Path2D(`M${t} ${n}l-2 -4l3 2l2 -4l-1 6Z`)))}if(!t)return}if(e===`path`)for(let e=0;e<8;e++)for(let t=-1;t<6;t++){let n=t*32+e%2*16,a=e*16;i.fillStyle=`#e8b77b`,i.fillRect(n,a,32,16),i.fillStyle=`#fff1bd`,i.fillRect(n,a,31.5,15.5),i.fillStyle=[`#ffe2ad`,`#ffe9b7`,`#ffdead`,`#ffe3b0`][Math.floor(r()*4)],i.fillRect(n+.65,a+.8,30.85,14.7)}else{if(e===`skin`)for(let e=0;e<32;e++)for(let t=0;t<24;t++){let n=128/24*(t+e%2*.5),a=4*e;Z(i,n,a,2.7,`#646464`),Z(i,n,a-.6,1.8+r()*.8,`#ededed`)}for(let e=0;e<370;e++){let t=r()*128,n=r()*128,o=1+r()*(a?7:18),s=r()*(a?32:8);i.fillStyle=e%4?`rgba(21,31,25,.10)`:`rgba(255,255,255,.1)`;for(let e of[-128,0])for(let r of[-128,0])i.fillRect(t+e,n+r,o,s),i.fillRect(t+e,n+r,o*.4,s*1.5)}for(let e=0;e<740;e++){let t=r()*128,n=r()*128;i.fillStyle=e%5?`#222c2455`:`#fbfffb66`,i.fillRect(t,n,r()*2+1,r()*1.5+1)}}},t)}function dd(e){e.scale(.25,.25);let t=F(392);e.fillStyle=`#a2d455`,e.fillRect(0,0,512,512);for(let n=0;n<46;n++)Z(e,t()*512,t()*512,9+t()*32,n%2?`#aada55`:`#96cf4d`);function n(t,n){let r=new Path2D(t);e.lineJoin=`round`;for(let t=0;t<n.length-1;t++)e.strokeStyle=n[t],e.lineWidth=9*(n.length-1-t),e.stroke(r);e.fillStyle=n.at(-1),e.fill(r)}n(`M88 526 C84 437 181 447 149 393 S91 325 160 292 C231 258 276 292 343 285 S433 362 345 386 C211 418 251 446 175 463 Q143 471 175 526Z`,[`#c5dc69`,`#e2dd79`,`#f4df8f`]);for(let n=0;n<640;n++){let r=t()*512,i=t()*512;e.fillStyle=n%2?`#f6efaf88`:`#618e392c`,e.fillRect(r,i,1+t()*6,1.6)}n(`M83 156 C72 132 94 99 145 104 C215 113 268 34 363 72 C476 114 444 221 374 212 C326 211 296 162 223 171 C141 186 98 197 83 156Z`,[`#87bd46`,`#f5d276`,`#fff4b7`,`#84e4c4`,`#34cdd1`,`#12b0bf`]),n(`M199 135 C228 119 304 70 360 102 S396 167 347 161 S294 115 221 142 Q171 151 199 135Z`,[`#0ca4b9`]);for(let n=0;n<53;n++){let r=112+t()*280,i=135-32*Math.sin((r-174)*.014)+(t()-.5)*45;e.fillStyle=n%3?`#66dfdd`:`#fafae2`,e.fillRect(r,i,t()*20+2,n%3?1.6:2.6)}for(let[n,r]of[[72,150],[201,85],[303,186],[412,95],[434,191],[233,57]])for(let i=0;i<5;i++){let i=n+(t()-.5)*38,a=r+(t()-.5)*24,o=t()*10+4;Z(e,i+4,a+3,o,`#387b5577`),Z(e,i,a,o,`#a2946a`),Z(e,i-2,a-3,o*.87,`#e0c38b`),Z(e,i-3,a-5,o*.63,`#ffde9b`)}}function ef(e){return od(e?128:512,t=>{let n=F(392);if(t.fillStyle=`#808080`,t.fillRect(0,0,512,512),e)return dd(t);for(let e=0;e<100;e++)t.save(),t.translate(8+n()*496,8+n()*496),t.rotate(-.55+.95*n()),t.fillStyle=e%3?`#ababab`:`#545454`,t.fillRect(-4,0,5+n()*7,2.6),e%3==0&&t.fill(new Path2D(`M-3 1L-7 -5L0 -1L3 -6L4 1Z`)),e%4==0&&t.fillRect(-8,5,4,2),t.restore()},e)}var $=e=>e.toFixed(4),tf=e=>`vec4(${e.box.map($).join(`,`)}),vec2(${e.bare.map($).join(`,`)})`,nf=`vec3(${[16,8,0].map(e=>$((ae.colour>>e&255)/255)).join(`,`)})`,rf=new Map;function af(e){let t=rf.get(e);return t||(t=of(e===`breach`),rf.set(e,t)),t}function of(e){let r=e?new te:new te(720,480),o=e?ud(`grass`,!0):new a(sl(30,20,[]).data,256,256);o.generateMipmaps=!e,o.magFilter=l,o.minFilter=e?g:ne,o.wrapS=o.wrapT=_,o.needsUpdate=!0;let c,u={sheet:ld(e),pen:ef(e),lawn:o,paving:ud(`path`,e),...e?{patina:ud(`wall`,!0),scales:ud(`skin`,!0)}:{}},f=new te(320,180),h=Array.from({length:16},()=>new m(0,0,0,0)),ee=h.map(()=>new m),re=h.map(()=>new m),ie=new p(1,1,1),v=new p(-.49,.55,.71).normalize(),y=structuredClone(uc),b={dp:{value:y},falloff:{value:ee},tint:{value:re},lampCount:{value:0},deckCount:{value:0},deckY:{value:0},arcOn:{value:0},lamps:{value:h},time:{value:0},viewport:{value:f}},w={value:!0},T=new t({side:2,defines:{...e?{NIGHT:1}:{}},uniforms:{...Object.fromEntries(Object.entries(u).map(([e,t])=>[e,{value:t}])),sun:{value:v},wash:{value:ie},site:{value:r},printInk:w,...b},vertexShader:`
      attribute vec4 paint, pelt;
      varying vec4 ink, wear;
      varying vec3 world, norm, local;
      varying vec2 st, printUV;
      uniform vec2 viewport;
      ${di}
      void main() {
        mat4 transform=modelMatrix;
        #ifdef USE_INSTANCING
          transform*=instanceMatrix;
        #endif
        world=(transform*vec4(position,1.)).xyz;
        #ifdef NIGHT
          if(paint.w==${I.apron}.) {
            world=(transform*vec4(position.x*9.,position.y,position.z*9.5,1.)).xyz;
          }
          // The island is one 640 m quad. Clip its corners to the local
          // square before projection. Clipping the huge triangles in NDC
          // can otherwise put the turf on top of raised paving at eye height.
          if(paint.w==${I.lawn}.) world.xz=clamp(world.xz,cameraPosition.xz-40.,cameraPosition.xz+40.);
          // Keep one printed pixel of shaft below the opal at 200 m.
          if(paint.w==${I.mast}. && position.y<25.) {
            vec2 offset=world.xz-transform[3].xz;
            float size=max(.001,length(offset));
            float radius=.0038*length(cameraPosition-world);
            world.xz+=offset*max(0.,radius/size-1.);
          }
          // Walkable undergrowth folds under the approaching player. Work
          // per vertex in world metres so a leaf can bend while its stem
          // stays put, including on instanced or scaled clumps.
          if(paint.w==${I.brush}. || paint.w==${I.garden}. || paint.w==${I.sedge}.) {
            // Pen gardens share the plan's surveyed vertices. Fold them
            // below the waist before applying the usual response to a step.
            if(paint.w==${I.garden}.) world.y=mix(transform[3].y,world.y,.33);
            vec2 offset=world.xz-cameraPosition.xz;
            if(paint.w==${I.sedge}.) {
              // 2026-12-23: pressed flat, a fern was a floor of paper shards ("bushes that become big flat paper shards when I am
              // close"). It leans away from you and stays a fern, and nothing of it comes nearer your eye than an arm bent.
              float away=length(offset), height=world.y-uv.x;
              float bends=1.-smoothstep(.45,1.7,away);
              world.y-=height*.42*bends;
              world.xz+=offset/max(.05,away)*min(1.,height*1.6)*max(.34*bends,.62-away);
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
          if(paint.w==${I.display}. || paint.w==${I.flushed}.)
            ink.w=instanceColor.r>0.5 ? ${I.flushed}. : ${I.display}.;
        #endif
        local=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        #ifndef NIGHT
          // Expand the separation of the flat colours in depth only. These
          // still sit between the recessed lawn and the ink at grade.
          if (paint.w==${I.paddock}.)
            gl_Position.z-=max(0.,.139-6.*(world.y-transform[3].y))*projectionMatrix[2][2];
          // The enamel plate sits across the lintel. Read it upright from any
          // of the four gate orientations, growing only at map distance.
          if (paint.w==${I.gateSign}. || paint.w==${I.number}.) {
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
          if(paint.w==${I.sedge}.) { float off=floor(uv.y*.5); printUV=vec2(uv.y-2.*off,(off-101.)*.01); }
        #endif
        ${ta}
        #ifdef NIGHT
          if(paint.w==${I.apron}.) local.y=length(cameraPosition.xz-transform[3].xz);
          if(paint.w==16.) {
            gl_Position=vec4(position.xy,1.,1.);
            vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
            world=cameraPosition+ray*mat3(viewMatrix)*38.;
          }
          // Reserve the last sliver of depth for lit buildings. The new
          // z/w increases with range so nearer walls still hide farther ones.
          if(paint.w==${I.frontage}. || paint.w==${I.apron}.) {
            // R226: while both are drawn, the painting lies over the building's own sills and eaves, 0.9 m out.
            if(paint.w==${I.frontage}.) gl_Position.z-=${$(1.8*C.near*C.far/(C.far-C.near))}/max(1.,gl_Position.w);
            gl_Position.z=min(gl_Position.z,gl_Position.w-.0075);
          }
          // Behind a mast and before the sky, over the house itself while both are drawn.
          if(paint.w==${I.skyline}.) gl_Position.z=min(gl_Position.z-.002*gl_Position.w,gl_Position.w-.0042);
          if(paint.w==${I.farland}.) gl_Position.z=min(gl_Position.z,gl_Position.w-.0042);
          if((paint.w>=${I.wicket}. && paint.w<=${I.beaconWhite}.) || abs(fract(paint.w)-${at})<.02) {
            // Keep perspective and depth tests against nearer walls. Compress
            // only the last metre and beyond, preserving order within the mast.
            gl_Position.z=min(gl_Position.z,gl_Position.w-.005);
          }
          ${rc}
          ${ts}
          ${ia}
          // The pad's illuminated fascia crosses the cut on the approach.
          // Keep real XY perspective and let every nearer surface cover it.
          if(paint.w==${I.runwaySign}.) {
            // The wide backing crosses the far plane before its lettering.
            // Recess it as the vertices flatten to keep the letters on top.
            bool backing=paint.r<.1;
            if(backing) gl_Position.z+=.00065*gl_Position.w*smoothstep(20.,32.,gl_Position.w);
            gl_Position.z=min(gl_Position.z,(backing?.99999:.99998)*gl_Position.w);
          }
          // The water and bank stay at grade over the full meadow at grazing angles.
          if(paint.w==${I.water}. || paint.w==${I.bank}.) gl_Position.z-=.0095;
          else if(gl_Position.w>${C.snap.beyondMetres} && paint.w!=2. && paint.w!=3. && paint.w!=${I.stone}. && paint.w!=14. && paint.w!=${I.socket}. && paint.w!=${I.track}. && paint.w!=${I.kerb}. && paint.w!=${I.paving}. && paint.w!=${I.land}.) {
            vec2 grid=viewport*${C.snap.perPixel/2}.;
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
      ${lr}
      ${cl}
      #ifdef NIGHT
      uniform sampler2D patina,scales;
      ${nl}
      ${ic}
      ${ns}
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
      vec3 pavingAt(vec2 at) { return markedOnce(paving,at/6.,${tf(au.paving[0])},${tf(au.paving[1])},${tf(au.paving[2])},vec3(.13,.24,.34)); }
      // One leaf a square of 'p', pointed at both ends and turned as it likes: how far 'p' lies off its rib, or -1 beside it.
      float leafOver(vec2 p, float layer, out vec3 r) {
        vec2 cell=floor(p), q=fract(p)-.5;
        r=fract(sin(vec3(dot(cell,vec2(12.98,78.2)),dot(cell,vec2(39.3,11.1)),dot(cell,vec2(73.1,52.2)))+layer*7.7)*43758.5);
        float a=6.283*r.x, c=cos(a), s=sin(a);
        vec2 d=vec2(c*q.x+s*q.y,c*q.y-s*q.x);
        return .23*(1.-4.6*d.x*d.x)>abs(d.y) ? abs(d.y) : -1.;
      }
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
        bool kerb=kind==${I.kerb}, pavingStrip=kind==${I.paving};
        if(pavingStrip) kind=3;
        bool cornerStone=kind==${I.stone};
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
        if(kind==${I.paddock}) {
          #ifdef NIGHT
            if(ink.r==0.) base=texture2D(pen,printUV).rgb;
            else base*=.67+.48*texture2D(lawn,world.xz/12.).g;
          #else
            base+=.38*(texture2D(pen,world.xz/24.).r-.502);
          #endif
        }
        #ifdef NIGHT
        if(kind==${I.sedge} && printUV.y>-1.005) {
          // Leaflets either side of the rib, each running to a point; far off, where one is less than a pixel, the leaf is whole.
          float off=abs(printUV.y), run=printUV.x*19.-off*1.1, tooth=abs(fract(run)-.5)*2.;
          if(fwidth(run)<.8 && off>.1 && tooth>1.02-off*off*.95) discard;
          base*=(.72+.5*(1.-tooth))*(off<.09?1.35:1.);
        }
        if(kind==${I.leafage}) {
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
        if(kind==${I.land}) base*=.62+.62*texture2D(lawn,world.xz/12.).g;
        #endif
        if(kind==2 || kind==${I.glade} || kind==${I.summit} || kind==${I.slope}) {
          #ifdef NIGHT
            vec3 blades=texture2D(lawn,world.xz/12.).rgb;
            if(site.x>0.) base=ground(world.xz)*(.48+.64*blades.g);
            else if(kind==2) base=blades;
          #else
            base=ground(world.xz);
            // Keep the same soil and stamps on the crest, with a step
            // in value so its far edge reads against the flat behind it.
            if(kind==${I.summit} || kind==${I.slope}) {
              if(n.y>.92) base+=vec3(.061,.086,.057);
              else if(dot(n,sun)>.27) base+=vec3(.024,.041,.031);
              else base*=vec3(.88,.82,.86);
            }
          #endif
        }
        if(kind==${I.water} || kind==${I.bank} || kind==${I.moat}) {
          // Long crests across the view, broken up along their length.
          vec2 p=vec2(world.x-world.z,world.x+world.z);
          float curl=sin(.93*p.y-.61*time+.72*sin(.38*p.x+.37*time)+.93*cos(.23*p.y));
          float wave=curl+.54*sin(.64*p.x+.33*p.y+.53*time)+.32*sin(2.3*p.y-.17*p.x-.91*time);
          float flash=smoothstep(1.12,1.68,wave+.32*sin(.27*p.y+.41*p.x));
          bool channel=kind==${I.moat};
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
          else if(worn==${z.shines}) base=vec3(.8,1.,.8);
          else if(worn>0) base*=mix(1.,.24,peltMark(wear.xyz,worn));
        #endif
        #ifndef NIGHT
          if(peltSkin(worn).a>0.) base=peltSkin(worn).rgb;
          else if(worn==${z.shines}) base=mix(vec3(.62,1.,.74)/wash,vec3(.78,1.,.87),smoothstep(.55,.95,wash.r));
          else if(worn>0) base=mix(base,peltDark(base),peltMark(wear.xyz,worn));
          if(kind==${I.flushed}) base=vec3(1.,.09,.03)*(.8+.2*base.g);
          if(kind==${I.shade}) {
            base=mix(ground(world.xz),vec3(.025,.235,.265),.34);
          }
          if(kind==${I.shore}) {
            base=ink.r>.29 ? vec3(.99,.868,.583) : ground(world.xz);
          }
          if(kind==${I.lagoon}) {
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
          gl_FragColor=vec4(base*((kind==1||kind==7||kind==5||kind==12||kind==${I.slope}||kind==${I.gateSign})?vec3(1.):tint),1.);
        #else
          vec3 ray=world-cameraPosition;
          float distanceToEye=length(ray);
          vec3 eye=normalize(ray);
          float fog=fogAmount(distanceToEye);
          // R226 (FAR_FRONT): a station's own walls (a quarter over their kind) cut the fog out to where its far painting takes over.
          if(abs(fract(ink.w)-.25)<.1) fog*=1.-${$(1-x.hutFog)}*smoothstep(${$(x.clearFrom)},${$(x.clearBy)},distanceToEye);
          // A narrow bank above the ground, with the zenith kept completely black.
          vec3 haze=dp.fog.colour;
          // The land stands dark against the lit air also where it rises over the horizon, as it lies under it (2026-12-25: huts and tanks past the fog hung in the air wherever their ground was a bank).
          bool farland=kind==${I.farland};
          if(farland && distanceToEye<dp.fog.far-1.5) discard;
          if(!dp.interior && (farland || kind==2 || kind==3 || kind==${I.land})) haze+=horizon(eye,time)*farGround(distanceToEye);
          else if(kind==16 || distanceToEye>dp.fog.near) haze+=air(eye,time);
          // R279: a house's own faces (built.house, two fifths over their kind) go black in the fog, as its outline is that takes over from them.
          float gone=smoothstep(95.,210.,distanceToEye);
          if(kind==${I.skyline} || abs(fract(ink.w)-.4)<.05) haze*=mix(.24*smoothstep(25.,40.,distanceToEye),1.,gone);
          else if(kind!=16) haze*=1.-dp.roofed;
          if(abs(fract(ink.w)-${at})<.02) haze=mix(vec3(.05,.063,.067),haze,smoothstep(43.,56.,distanceToEye));
          if(kind==${I.skyline}) {
            // R279: a heart is known by its shape: what is left of a house in the fog is where the lit air stops.
            // It takes over from the house itself where that is all but black, and comes out of the black as the air comes between.
            if(distanceToEye<25.) discard;
            outputInk(haze,1.,gone);
            return;
          }
          if(kind>=${I.wicket} && kind<=${I.beaconWhite}) {
            bool gate=kind==${I.wicket};
            float fade=gate?smoothstep(43.,56.,distanceToEye):smoothstep(215.,245.,distanceToEye);
            if(fade>=1.) discard;
            float sunward=.68+.32*max(0.,dot(n,normalize(dp.toward)));
            float sky=gate?.87:mix(.66,.47,smoothstep(15.,100.,distanceToEye));
            vec3 coat=kind==${I.beaconWhite}?base:base*sunward*sky;
            outputInk(mix(coat,haze,fade),1.,fade);
            return;
          }
          if(kind==${I.breath}) {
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
          ${aa}
          if(kind==${I.wayOut}) {
            if(!gl_FrontFacing) discard;
            float fade=smoothstep(275.,320.,distanceToEye);
            vec3 face=signInk(printUV,ink.rgb);
            outputInk(mix(face,haze,fade+.08*fog*(1.-fade)),1.,fade);
            return;
          }
          if(kind==${I.frontage} || kind==${I.apron}) {
            if(!gl_FrontFacing) discard;
            // Drawn over the near building by "fades", which mixes the two: let through a pixel at a time it was a screen of dots
            // for eleven metres of the walk (2026-12-23).
            float over=kind==${I.frontage}?smoothstep(${$(x.fromMetres)},${$(x.toMetres)},distanceToEye):1.;
            if(over<=0.) discard;
            float fade=smoothstep(255.,304.,distanceToEye);
            if(kind==${I.apron}) {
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
          if(kind==${I.runwaySign}) {
            if(!gl_FrontFacing || distanceToEye>92.) discard;
            float range=smoothstep(70.,92.,distanceToEye);
            float wear=texture2D(patina,vec2(local.x+local.z,-world.y)/4.).r;
            vec3 glass=base*(.74+.29*wear)*(.64+.36*smoothstep(9.,36.,distanceToEye));
            outputInk(mix(glass,haze,range),1.,range);
            return;
          }
          // At the last bay, the post is less than a pixel wide. Leave a
          // dark cut in the mist right up to the camera's far plane.
          bool timber=kind==${I.bankRail};
          if(timber && distanceToEye>=dp.fog.far) {
            outputInk(haze,.12,0.); return;
          }
          if(kind==16 || farland || distanceToEye>=dp.fog.far) {
            int count=lightCount(world.y);
            for(int i=0;i<count;i++) {
              vec3 toLamp=lamps[i].xyz-cameraPosition;
              haze+=vapour(i,toLamp,dot(toLamp,toLamp),eye,0.,dp.fog.far);
            }
            outputInk(haze,1.,1.); return;
          }
          vec3 axis=abs(n);
          vec2 face=axis.y>.7?world.xz:vec2(axis.x>axis.z?world.z:world.x,-world.y);
          float dirt=markedOnce(patina,face/${C.wear.every}.,${tf(au.enamel[0])},${tf(au.enamel[1])},vec4(0.),vec2(0.),vec3(.2,.38,.38)).r;
          // At touching distance even the middle of a flat panel can
          // cover the view. Pick out a smaller course of seams and rivets.
          if(!dp.interior && axis.y<.7 && distanceToEye<2.3 && kind!=15) {
            float cut=texture2D(patina,face/.94).r;
            dirt*=1.+(cut-.80)*(1.-smoothstep(.9,2.3,distanceToEye));
          }
          bool pavingStone=kind==3;
          bool earth=kind==2||kind==${I.paddock}||kind==${I.land};
          bool water=kind==${I.pond}||kind==${I.water}||kind==${I.moat}||kind==${I.brook};
          if(pavingStone||earth||water||kind==${I.bank}) dirt=.74;
          // The sealed service side of the station. Repeat its wayfinding
          // shield between real seams, on both faces of the wall.
          if(kind==${I.security}) {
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
          if(kind==${I.shutter} || kind==${I.hatch}) {
            vec2 palm=vec2((local.x-.14)*2.1+.5,(local.y-1.96)*1.84+.5);
            if(kind==${I.hatch}) palm=vec2((local.x-.31)*2.5+.5,(local.y-1.52)*2.+.5);
            if(all(lessThan(abs(palm-.5),vec2(.5)))) {
              float hand=texture2D(patina,palm).b;
              base=mix(base,vec3(.21,.105,.057),hand);
            }
          }
          bool flush=kind==${I.flushed};
          bool fold=kind==${I.flank}||kind==${I.joint};
          bool animal=kind==4||kind==${I.display}||flush||fold;
          if(animal)dirt=.58+.25*texture2D(scales,(local.zy+local.x*vec2(.63,.37))/2.8).r;
          if(fold && distanceToEye<4.) {
            // A dark valley followed by a taut pale lip. Wrap across the
            // rotating joint, run down and back across the ribs. Coordinates
            // are those of the cut, so the folds travel with an instanced leg.
            float wave=local.z+.32*local.x;
            float rib=local.z+.29*local.y+.13*sin(2.8*local.y+local.z)+.09*abs(local.x);
            float joint=local.y+.08*cos(3.2*wave)+.05*local.x;
            float u=kind==${I.flank}?rib*1.48:joint*3.13;
            float line=fract(u+.06*sin(3.2*u));
            float ridge=smoothstep(.09,.13,line)*(1.-smoothstep(.14,.28,line));
            float valley=1.-smoothstep(.04,.11,line);
            float ends=.78+.22*cos(3.*(kind==${I.flank}?local.y:wave)+floor(u));
            dirt*=1.+(.46*ridge-.6*valley)*ends*(1.-smoothstep(2.,4.,distanceToEye));
          }
          if(kind==10)dirt=.9;
          float stock=luma(base)*(${C.wear.base}+${C.wear.dirt}*dirt);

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
          bool lip=kind==${I.lip};
          float reflective=timber ? .68*dull : kerb||lip ? .95 : kind==${I.track} ? .34 : .16*guide;
          illuminate(world,n,eye,distanceToEye,wet>.01?wet:0.,kind,reflective,light,bounce,shine,glow,spot);
          // Baked pool from the emergency strips, shared across the seam
          // at dome Z +8 / tunnel Z -12. No extra far light or lamp slot.
          if(kind==${I.threshold}||kind==${I.tunnelFloor}) {
            float z=kind==${I.tunnelFloor} ? local.z+20. : local.z;
            vec2 d=vec2(local.x*.83,(z-8.)*.35);
            light+=2.1*exp(-dot(d,d));
          }
          bool wall=kind==${I.cladding}||kind==${I.lab}||kind==${I.dome};
          bool rail=kind==${I.rail}, wire=kind==${I.wire};
          if(kind==${I.fence}||kind==${I.lantern}||wall||rail||wire) {
            // Galvanised clamps at hand height. Keep the fittings larger than
            // two print pixels at 2 m and fade them before they can alias.
            float y=local.y-(rail?1.32:wire?.94:1.64);
            float x=local.x+.37*local.z;
            bool lampPost=kind==${I.lantern};
            float along=abs(local.x)>abs(local.z)?local.z:local.x;
            // 2026-12-23: a straight wall reads its fittings along its own face. By the line above one that stands on its own X had
            // the same point of them all along it, the dark seam: a black band as long as the wall from 5 m in.
            if(kind==${I.cladding}) along=axis.x>axis.z?world.z:world.x;
            if(kind==${I.lab}) along=abs(local.x)>14.?local.z+1.9:abs(local.x)-8.92;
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
                if(kind==${I.lab}) {
                  if(abs(u)<.243 && y>-.165 && y<.25) coat=.094;
                  if((abs(u)<.052 && y>.03 && y<.176) || (abs(u)<.082 && abs(y-.164)<.021)
                     || (y>-.107 && y<.049 && abs(u)<.088-y*.77)) coat=.87;
                  if(y>-.077 && y<-.023 && abs(u)<.056-y*.71) coat=.12;
                }
                if(kind==${I.dome}) {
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
          if(kind==${I.outcrop}) {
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
          if(kind==${I.armour}) {
            light+=(.48+.14*n.y+.06*abs(n.z))*(dull<1.?.24:1.);
            fog*=.24+.76*smoothstep(dp.fog.far-3.,dp.fog.far,distanceToEye);
          }
          if(kind==11) light+=.81*dull;
          if(kind==${I.security}||kind==${I.shutter}) light+=.22;
          if(kind==${I.security} && printUV.x<0. && printUV.y>.41) light+=.7;
          if(kind==${I.awning}) light+=.27*dull;
          if(kind==${I.conduit}) {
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
            float value=stock/max(.015,luma(base));
            paint=mix(paint,pigment*value*min(1.23,light),colour);
            // Branch home/room-art: under the keepers' lamps a coloured light falls on the paint, not on its grey (0 outside).
            body=mix(body,pigment*value,dp.dyed);
            if(kind==11 && scarlet>.65) paint=signal*light*.8;
            if(kind==${I.awning} && base.b>base.r) paint*=vec3(.95,1.57,1.69);
            // High water catches the same luminous air as the silhouette.
            if(kind==${I.brook}) {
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
            float away=smoothstep(${$(S.fromMetres)},${$(S.fullMetres)},distanceToEye);
            grey*=1.-away*${$(S.dim)}*(1.-clamp(light,0.,1.));
            fog*=1.-away*${$(S.clear)};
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
          if(kind==${I.alarm})paint=signal*(mod(time,1.25)<.625?1.:.35);
          if(kind==6)paint=vec3(1.,.065,.015);
          if(kind==8)paint=vec3(2.);
          // Black sky. Only a thin, lit layer of mist hangs around knee height.
          // Over land with height (dp.mist.pool) it fills what lies below it.
          float over=world.y-dp.mist.height;
          float mist=exp(-mix(abs(over),max(0.,over),dp.mist.pool)*dp.mist.sharpness)*smoothstep(dp.mist.from,dp.mist.by,distanceToEye);
          ${al}
          vec3 low=vec3(.59,.88,.79)*dp.mist.strength*mist;
          // Round eleven, the black meadow: wet lawn at a grazing look catches the mist bank, in its blades.
          if(kind==2 || kind==${I.glade} || kind==${I.summit} || kind==${I.slope}) {
            float grazing=pow(1.-clamp(dot(-eye,n),0.,1.),dp.sheen.grazing);
            // In the grass's own colour, so it reads as wet lawn, not as the river's water.
            vec3 blades=texture2D(lawn,world.xz/12.).rgb;
            low+=blades*(.35+.9*blades.g)*dp.sheen.strength*grazing*smoothstep(dp.sheen.from,dp.sheen.by,distanceToEye);
          }
          // Bare ground is wet too, in its own colour.
          if(kind==${I.land}) low+=base*dp.sheen.strength*.7*pow(1.-clamp(dot(-eye,n),0.,1.),dp.sheen.grazing)*smoothstep(dp.sheen.from,dp.sheen.by,distanceToEye);
          #ifdef NIGHT_BODY
          // NIGHT_BODY: the mist's light laid on its surface is what gave it the band's own grey; it cuts that too.
          if(animal) low*=1.-smoothstep(${$(S.fromMetres)},${$(S.fullMetres)},distanceToEye)*${$(S.clear)};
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
          if(dp.rain.held>0.) surface+=wetSheen(world,n,eye,.4,dirt)*dp.rain.held+base*skylight*dp.rain.fill*(.45+.55*max(0.,n.y));
          #else
          if(dp.rain.film>0. && !animal && !water && kind!=${I.land} && world.y>.14 && distanceToEye<18.)
            surface+=wetSheen(world,n,eye,0.,dirt)*dp.rain.film*(1.-smoothstep(9.,18.,distanceToEye))*(1.-smoothstep(.9,1.5,light));
          #endif
          ${os}
          // Backlit indicators. Keep the gaps dark under a torch and
          // lift the filament through the first bank of fog.
          if(kind==${I.lens}) surface=base*(1.+.95*fog);
          if(kind==${I.interlock}) {
            surface=base;
            fog*=.15+.85*smoothstep(dp.fog.far-3.,dp.fog.far,distanceToEye);
          }
          if(kind==${I.counterSign}) surface=base*(1.+2.1*fog);
          if(kind==${I.security} && printUV.x<0. && printUV.y>.41)
            surface=mix(surface,vec3(1.,.73,.36)*(1.+2.1*fog),smoothstep(7.,18.,distanceToEye));
          if(kind==${I.rackGlass}) surface=mix(base,vec3(1.,.79,.44)*1.25,smoothstep(18.,24.,distanceToEye));
          if(kind==${I.socket}) surface=texture2D(sheet,printUV).rgb*(1.+.95*fog);
          // R371: with the lamps' current gone from the keepers' rooms nothing down there shines of itself.
          if(dp.current<1. && (kind==${I.lens} || kind==${I.interlock} || kind==${I.counterSign} || kind==${I.socket} || kind==${I.rackGlass} || kind==5 || kind==7 || kind==9 || kind==12)) surface*=dp.current;
          float edge=vignette(spot);
          // Let silhouettes cut the bank until the very last metres.
          float veil=fog*smoothstep(dp.fog.near+(.53*(dp.fog.far-dp.fog.near)),dp.fog.far,distanceToEye);
          vec3 outInk=(surface*(1.-fog)+glow)*edge+haze*veil;
          // Lane/actors round sixteen, step 5 (PAINTED_NEAR): out of the lamps a painted animal is no darker than its far shape
          // past 24 m (FAR_SHAPES: a dark of its coat), carried in to where its own colours read, its markings and form kept.
          if(dyed && !flush && kind!=${I.pin} && kind!=${I.tooth}) {
            float carried=smoothstep(${$(oe.fromMetres)},${$(oe.fullMetres)},distanceToEye);
            float facing=pow(1.-clamp(dot(-eye,n),0.,1.),2.);
            float shade=${$(oe.shade)}+${$(1-oe.shade)}*clamp(max(n.y,0.)+facing,0.,1.);
            vec3 farInk=mix(${nf},base,${$(ae.coatShare)});
            outInk=max(outInk,farInk*shade*carried);
          }
          #ifdef NIGHT_BODY
          if(coat==${I.pelt} && printUV.y> -1.5 && kind!=${I.pin}) {
            float sky=smoothstep(-.32,.65,n.y);
            if(kind==${I.display} || flush) sky=max(sky,1.45);
            // Wet flank during knockdown, then the trailing tail.
            if(printUV.y<-.5) sky*=1.95;
            if(printUV.y>4.5) sky=1.35+sky;
            if(kind==${I.tooth}) sky=1.9;
            outInk=max(outInk,vec3(.23,.27,.28)*sky*smoothstep(8.,15.,distanceToEye));
          }
          #endif
          // The rescuer's wet cap, armbands and pack tape catch the sky
          // above a black walk. Keep the moving elbows distinct from the
          // hunter's cold flank. V=-2 retires the key on landing.
          if((coat==${I.uniform} || coat==${I.scotchlite}) && printUV.y<-.5 && printUV.y>-1.5) {
            float edgeLight=.36+.64*smoothstep(-.53,.64,n.y);
            float tape=coat==${I.scotchlite} ? .93 : .42;
            outInk=max(outInk,base*tape*edgeLight*smoothstep(8.,15.,distanceToEye)*(1.-smoothstep(18.,26.,distanceToEye)));
          }
          // A wet shoulder catches the same amber sky as the eye.
          if(animal && flush && abs(printUV.y-3.)<.5)
            outInk=max(outInk,vec3(.71,.16,.055)*smoothstep(6.,14.,distanceToEye));
          float transition=smoothstep(.05,.23,gradient)*(1.-smoothstep(.45,.82,gradient));
          outputInk(outInk,1.,max(transition,veil));
        #endif
      }`});Object.assign(T.defaultAttributeValues,{pelt:[0,0,0,0]});let E=e?T.clone():void 0;E&&(E.uniforms=T.uniforms,E.defaultAttributeValues=T.defaultAttributeValues,E.transparent=!0);let ce=e?void 0:new t({transparent:!0,side:2,forceSinglePass:!0,depthWrite:!1,stencilWrite:!0,stencilFunc:514,stencilRef:0,stencilZPass:n,uniforms:{sun:{value:v}},vertexShader:`
          uniform vec3 sun;
          void main(){
            vec3 p=position;
            p.xz-=sun.xz*p.y*.49/max(.26,sun.y);
            p.y=.074;
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          }`,fragmentShader:`
          void main(){ gl_FragColor=vec4(.025,.235,.265,.34); }`}),D=[],le=Object.values(u).reduce((e,t)=>{let n=t.image.width;return e+(t.generateMipmaps?(4*n*n-1)/3:n*n)*4},0),O=e?new s:void 0;return O&&(O.setAttribute(`position`,new i([-1,-1,0,3,-1,0,-1,3,0],3)),O.setAttribute(`paint`,new i([0,0,0,16,0,0,0,16,0,0,0,16],4))),{night:e,stock:T,fades:E,shadow:ce,maps:u,lightUniforms:b,setLights:function(t){if(t.sun&&v.set(...t.sun).normalize(),t.wash&&ie.set(...t.wash),dc(y,t),t.print!==void 0&&(w.value=t.print),t.viewport&&f.set(...t.viewport),t.time!==void 0&&(b.time.value=t.time),t.lamps&&(D=t.lamps),!e)return;let n=b.time.value,r=Number(Math.sin(n*5.1)+.45*Math.sin(n*37)>.32);b.arcOn.value=r;let i=.78+.22*Math.cos(4*n+1.8),a=D.length>16?D.slice(0,16):D;b.lampCount.value=b.deckCount.value=a.length;let o=a.find(e=>e[5]===`runway`);if(o&&a.some(e=>e[5]===`vault`)){let e=a.filter(e=>e[5]!==`vault`);b.deckCount.value=e.length,b.deckY.value=o[1]-.42,a=e.concat(a.filter(e=>e[5]===`vault`))}h.forEach((e,t)=>{let n=a[t];if(!n){e.set(0,0,0,0);return}let[o,s,c,l,,u]=n;e.set(o,s,c,l);let[d,f,p,m]=se(n),h=u===`arc`?r:l<0&&u!==`flare`?i:1,te=l<0?y.glow.red/2.9:y.glow.white/1.85,ne=9/(y.lamp.reach*d);ee[t].set(ne**2,f*h,p*y.lamp.spread/.14,te/(m*m));let g=re[t],_=y.glow.strength*Math.min(4,Math.abs(l))*h;u===`sodium`||u===`tunnel`?g.set(1,.79,.43,_):u===`exit`?g.set(.6,1,.72,_):u===`cold`?g.set(.72,.93,1,_):u===`ember`?g.set(1,.5,.2,_):u===`brood`?g.set(1,.58,.24,_):u===`sky`?g.set(.5,.72,1,_):u===`tube`?g.set(.86,.98,1,_):u===`beam`?g.set(1,.95,.8,_):u===`hall`?g.set(1,.84,.55,_):u===`street`?g.set(1,.84,.54,_):u===`torch`?g.set(1,.76,.48,_):u===`arc`?g.set(.55,.29,1,_):n[6]===void 0?l<0?g.set(...C.signal,_):g.set(1,1,1,_):g.set(...n[6],_)})},setGround:function(t){if(c!==t.data){if(c=t.data,e)for(let e=0;e<128;e++)for(let n=0;n<128;n++)o.image.data[4*(n+e*128)+3]=c[4*(n+12+(e+12)*t.width)+3];else o.image.data=c;r.set(t.w,t.d),o.needsUpdate=!0}},atmosphere:function(){if(!O)throw Error(`Only breach scenes use a sky pass`);let e=new d(O,T);return e.frustumCulled=!1,e.renderOrder=10,e},bytes:le}}export{or as $,as as A,st as At,ra as B,ce as Bt,us as C,le as Ct,oc as D,k as Dt,sc as E,O as Et,oo as F,ue as Ft,li as G,oi as H,I as Ht,to as I,M as It,ir as J,di as K,uo as L,F as Lt,so as M,rt as Mt,es as N,lt as Nt,is as O,nt as Ot,ns as P,tt as Pt,lr as Q,ao as R,j as Rt,ec as S,it as St,cc as T,et as Tt,ci as U,T as Ut,U as V,P as Vt,ea as W,E as Wt,ar as X,z as Y,cr as Z,rl as _,dt as _t,ad as a,R as at,nl as b,at as bt,uu as c,un as ct,du as d,tn as dt,dr as et,rd as f,nr as ft,sl as g,ut as gt,tu as h,rr as ht,td as i,nn as it,eo as j,A as jt,rs as k,D as kt,ed as l,tr as lt,dl as m,er as mt,nd as n,ur as nt,cd as o,rn as ot,eu as p,sn as pt,V as q,cu as r,ln as rt,id as s,on as st,af as t,ei as tt,lu as u,dn as ut,il as v,en as vt,lc as w,de as wt,uc as x,N as xt,el as y,ot as yt,na as z,L as zt};