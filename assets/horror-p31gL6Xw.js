const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./sheet-C4Ur5FHT.js","./sheet-BcFOuBXY.js","./faces-D69VAECn.js","./faces-DE9NQYEb.js"])))=>i.map(i=>d[i]);
import{c as e,s as t}from"./night-Dm_00lHG.js";import{$ as n,an as r,n as i,on as a,u as o}from"./registry-jGrD2anP.js";import{t as s}from"./asset-names-CdQCnbsw.js";import{n as c}from"./coatMix-BqLlQm1x.js";import{b as l,p as u}from"./genes-D1OCJ85m.js";import{Lt as d,b as f,bt as p,y as m}from"./look-DBnBDfWn.js";import{Bn as h,Kn as g,Rr as _,t as v}from"./moon-B_UHSGNM.js";import{l as y}from"./footprint-rkODyjvT.js";import{_ as b,a as x,b as S,d as C,f as ee,g as w,n as te,o as ne,p as re,r as ie,s as T,t as ae,u as oe,v as se,y as ce}from"./nightBody-DGVIwPl0.js";import{n as E,r as D}from"./species-Cj3_CM7h.js";import{F as O,V as k,W as le,_ as ue,c as A,d as j,f as M,g as de,i as fe,l as N,m as P,p as pe,s as me,t as he,u as ge,v as _e,y as F,z as et}from"./coats-BMABoLNG.js";import{a as tt,d as nt,f as I,h as rt,l as it,m as at,n as ot,o as L,p as st,r as ct,s as R,u as lt}from"./build-CEAn4HIp.js";import{t as ut}from"./throat-B-SA0vCz.js";import{D as dt,E as ft,Y as z,t as pt,w as B}from"./press-Dwv5K-tW.js";import{C as mt,Ct as ht,Dn as gt,F as V,G as _t,H as en,J as tn,Kn as nn,Nn as rn,Nt as H,O as an,On as U,Pn as on,Rt as sn,Tt as cn,U as ln,W as un,a as dn,ar as fn,at as pn,c as mn,cr as hn,ct as gn,d as _n,dt as er,h as tr,i as nr,ir as W,j as rr,jt as ir,k as ar,kt as or,lt as sr,nt as cr,rr as lr,rt as ur,s as dr,tt as fr,ut as G,w as pr,xn as mr}from"./three.core-DOPEutGZ.js";import{n as hr,t as gr}from"./animal-6av5V01Z.js";import{n as _r}from"./planLook-BK9PzyWg.js";import{_ as ei,f as ti}from"./journey-DtZYuGt_.js";import{D as ni,E as ri,b as ii,h as ai,j as oi,l as si,t as ci}from"./ground-Absb9WSc.js";import{t as li}from"./preload-helper-R788qrqa.js";import{Fo as ui,Po as di}from"./pieces-C9xO-80p.js";import{Ho as fi}from"./roomPlace-3D7o9Lck.js";import{t as pi}from"./firstPerson-BRKxFtpM.js";import{c as mi}from"./ownHands-B_R3-qsG.js";import{a as hi}from"./land-BY_-j8z_.js";var gi=40,_i=160,ea=[.075,.012,.01];function ta(e){let t=new en,n=(e,t)=>{let n=new mn;return n.setAttribute(`position`,new V(e.flat(),3)),n.setAttribute(`normal`,new V(e.flatMap(()=>[0,1,0]),3)),n.setAttribute(`flesh`,new V(e.flatMap(()=>[...ea,1.5]),4)),n.setAttribute(`mark`,new V(e.map(()=>0),1)),n.setIndex([...t]),n},r=n([[-.5,0,0],[.5,0,0],[0,1.6,0],[0,0,-.5],[0,0,.5]],[0,1,2,1,0,2,3,4,2,4,3,2]),i=Array.from({length:7},(e,t)=>{let n=t/7*Math.PI*2,r=.5*(.62+.38*Math.sin(t*2.7+.6));return[Math.sin(n)*r,0,Math.cos(n)*r]}),a=n([[0,0,0],...i],i.flatMap((e,t)=>[0,1+t,1+(t+1)%i.length])),o=new tn(r,e,gi),s=new tn(a,e,_i);for(let e of[o,s])e.frustumCulled=!1,e.count=0,t.add(e);let c=[],l=0,u=0,d=new G,f=new H,p=new W,m=new W(0,1,0),h=(e,t,n,r)=>{d.compose(p.set(e.x,t+.012+l%7*.0012,e.z).clone(),f.setFromAxisAngle(m,r),new W(n,1,n)),s.setMatrixAt(l%_i,d),l++,s.count=Math.min(_i,l),s.instanceMatrix.needsUpdate=!0},g=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};return{object:t,burst(e,t,n,r,i){for(let a=0;a<9&&c.length<gi;a++){let o=t.clone().multiplyScalar(.8+2.4*g(r,a)).add(new W((g(r,a+20)-.5)*1.6,.4+1.5*g(r,a+40),(g(r,a+60)-.5)*1.6));c.push({at:e.clone(),v:o,until:i+2,floor:n})}},drip(e,t,n,r){c.length<gi&&c.push({at:e.clone(),v:new W((g(n,1)-.5)*.3,0,(g(n,2)-.5)*.3),until:r+2,floor:t})},frame(e){let t=Math.min(.1,Math.max(0,e-u));u=e;let n=0;for(let r=c.length-1;r>=0;r--){let i=c[r];i.v.y-=9.8*t,i.at.addScaledVector(i.v,t),i.at.y<=i.floor||e>i.until?(i.at.y<=i.floor&&h(i.at,i.floor,.05+.16*g(i.at.x*3.1,r),i.at.z*7),c.splice(r,1)):(d.compose(i.at,f.identity(),p.set(.02,.022,.02)),o.setMatrixAt(n++,d))}o.count=n,o.instanceMatrix.needsUpdate=!0},dispose(){t.removeFromParent(),r.dispose(),a.dispose(),o.dispose(),s.dispose()}}}var na={velociraptor:{skull:{w:.11,top:.13,brow:.2,nape:.02,back:.075,great:1.45,horns:`back`},rump:4,withers:9,neck:[13.2,12,10.8],back:[9.4,2],feather:.36,plate:.29},dilophosaurus:{skull:{w:.16,top:.19,brow:.32,nape:.02,back:.11,great:1.4,horns:`back`},rump:4,withers:9,neck:[13.2,12,10.8],back:[9.4,2],feather:.62,plate:.5},gallimimus:{skull:{w:.08,top:.11,brow:.1,nape:-.1,back:.075,great:1.4,horns:`back`},rump:4,withers:8,neck:[13,11.7,10.4],back:[7.4,2],feather:.4,plate:.38},stegosaurus:{skull:{w:.22,top:.21,brow:.3,nape:-.16,back:.22,great:1.6,horns:`forward`},rump:5,withers:11,neck:[14.2,13,11.9],back:[0,0],feather:.85,plate:0},triceratops:{skull:{w:.5,top:.46,brow:.56,nape:-.05,back:.58,great:1,horns:`forward`},rump:4,withers:9,neck:[10.6,9.6,8.6],back:[9,1.8],feather:1.15,plate:.72},diplodocus:{skull:{w:.38,top:.4,brow:.46,nape:-.18,back:.34,great:1.7,horns:`back`},rump:10,withers:17,neck:[26.4,25.7,24.9],back:[16.6,5.4],feather:1.3,plate:.8}};function ra(e,t,n){let[r,i,,a]=_a(e,t),o=_a(e,Math.max(0,t-.6)),s=_a(e,Math.min(e.length-1,t+.6)),[c,l]=[s[0]-o[0],s[1]-o[1]],u=Math.hypot(c,l)||1;return[i+a*n*c/u,r-a*n*l/u]}function ia(e,t,n){let r=ge[e],{spine:i,hinge:a}=t;if(n===null)return{unit:r.unit,limb:r.unit,ring:e=>_a(i,e)[0]/r.unit,head:e=>e/r.unit};let{rump:o,withers:s}=na[e],c=[0];for(let e=1;e<i.length;e++)c.push(c[e-1]+Math.hypot(i[e][0]-i[e-1][0],i[e][1]-i[e-1][1]));let l=e=>{let t=Math.min(i.length-2,Math.floor(e));return c[t]+(c[t+1]-c[t])*(e-t)},u=Math.max(...i.map(e=>e[2])),d=l(i.length-1)+n,f=[[0,r.tip],[l(o),r.rump],[l(s),r.withers],[d,r.eyes]],p=e=>{let t=e<=f[1][0]?0:e<=f[2][0]?1:2,[n,i]=[f[t],f[t+1]];return(n[1]+(i[1]-n[1])*(e-n[0])/(i[0]-n[0]))/r.unit};return{unit:u,limb:u*1.6,ring:e=>p(l(e)),head:e=>p(l(i.length-1)+(e-a[1]))}}function aa(e,t,n){let r=ct(t);if(r===1||n===`tyrannosaurus`)return e;let{rump:i,withers:a}=na[n],o=tt(r),s=e.spine.map(([t,n,o,s],c)=>{let l=c<i?(i-c)/i:c>a?(c-a)/(e.spine.length-a):0,u=1+(r-1)*Math.max(0,1-1.2*l),d=s*(1+(u-1)*.55);return[t,n+s-d,o*u,d]});return`leg`in e?{...e,spine:s,leg:{...e.leg,thick:e.leg.thick*o}}:{...e,spine:s,rear:{...e.rear,width:e.rear.width*o},front:{...e.front,width:e.front.width*o}}}var oa={1:[[.09,.085,.08],.2],2:[[.2,.18,.16],.85],3:[[.36,.33,.28],.4]},sa={dark:`#000001`,main:`#000002`,light:`#000003`},ca=[.5,.45,.35],la=[.42,.045,.035];function ua(e,t,n,r=!1){e.as(N.grown,()=>t.facets((t,i,a)=>{let o=a===le.tooth,[s,c]=r?[la,-1]:o?[ca.map(e=>e*(.3+.7*((i>>8&255)/255)**2.2)),-1]:oa[i]??oa[2],l=e.wet;r&&(e.wet=1.8);let u=()=>t.map(t=>e.vertex(t,n(t[1],t[2]),s,c)),[d,f,p]=u(),[m,h,g]=u();e.tri(d,f,p),e.tri(h,m,g),e.wet=l}))}function da(e,{kind:t,look:n},r,i,a){if(!n||t===`tyrannosaurus`)return;let{spine:o,at:s,hinge:c}=r,l=na[t],u={...l.skull,...sa},d=()=>new F(pt(`breach`)),f=t=>{let n=d();t(n),n.reshape(([e,t,n])=>[e,t+c[0],n+c[1]]),ua(e,n,()=>[[a,1]])},p=(e,t)=>{let n=0,r=1/0;for(let i=0;i<=o.length-1;i+=.25){let a=_a(o,i),s=(a[0]-t)**2+(a[1]-e)**2;s<r&&(r=s,n=i)}return eo(s,i,n)};for(let{what:r,n:i}of n.crowns)if(!it(t,r)){if(r===`crest`)f(e=>nt(e,u,i));else if(r===`horns`)f(e=>st(e,u,i));else if(r===`frill`)f(e=>I(e,u,i));else if(r===`plates`){let n=[],[r,a]=l.back,s=t===`diplodocus`?13:t===`triceratops`?9:6;at(d(),d(),{trunk:Array.from({length:s},(e,t)=>{let[n,i]=ra(o,r+(a-r)*t/(s-1),1);return[i,n-.08*l.plate]}),tail:[],size:l.plate,wide:.8},u,i,(e,t)=>{let r=d();return n.push({m:r,y:e,z:t}),r});for(let{m:t,y:r,z:i}of n){let n=p(r,i);ua(e,t,()=>n)}}else{let t=d(),n=l.neck.map(e=>{let[t,n,r,i]=_a(o,e);return{at:[0,n,t],w:r,h:i}}),[r,a]=[n[0].at,n[2].at],s=Math.hypot(a[1]-r[1],a[2]-r[2]),c=[0,(a[1]-r[1])/s,(a[2]-r[2])/s];rt(t,{rings:n,back:c,up:[0,-c[2],c[1]],long:l.feather},u,i),ua(e,t,p)}}if(n.throat){let t=d(),[r,,i]=l.neck,a=Math.min(o.length-1,r+.6);ut(t,{line:Array.from({length:5},(e,t)=>ra(o,a+(i-a)*t/4,-1)),deep:l.feather*.55,wide:_a(o,r)[2]*.6},n.throat),ua(e,t,p,!0)}}var K={tail4:0,tail3:1,tail2:2,tail1:3,pelvis:4,chest:5,neck1:6,neck2:7,head:8,thighL:9,shinL:10,metaL:11,toesL:12,thighR:13,shinR:14,metaR:15,toesR:16,upperL:17,foreL:18,upperR:19,foreR:20},fa=[K.tail4,K.tail3,K.tail2,K.tail1,K.pelvis,K.chest,K.neck1,K.neck2,K.head],pa=class{position=[];normal=[];flesh=[];mark=[];skinIndex=[];skinWeight=[];index=[];pelt=[];part=N.bare;lies=null;tone=[.1,.1,.1];wet=1;marked=0;lay(e,t,n,r){let i=this.lies?.unit??1;this.pelt[4*e]=t/i,this.pelt[4*e+1]=n/i,this.pelt[4*e+2]=r}as(e,t){let n=this.part;this.part=e;let r=t();return this.part=n,r}vertex(e,t,n=this.tone,r=this.marked){this.position.push(...e),this.normal.push(0,1,0),this.flesh.push(...n,this.wet),this.mark.push(r),this.pelt.push(0,0,0,this.part);for(let e=0;e<4;e++)this.skinIndex.push(t[e]?.[0]??0),this.skinWeight.push(t[e]?.[1]??0);return this.position.length/3-1}tri(e,t,n){this.index.push(e,t,n)}tube(e,t,n){for(let r=1;r<e;r++)for(let e=0;e<t;e++){let i=(e+1)%t,[a,o,s,c]=[n(r-1,e),n(r-1,i),n(r,i),n(r,e)];this.tri(a,c,o),this.tri(o,c,s)}for(let r=1;r<t-1;r++)this.tri(n(0,0),n(0,r),n(0,r+1)),this.tri(n(e-1,0),n(e-1,r+1),n(e-1,r))}limb(e,t,n=0,r=6,i){let a=t.map(([t,a,o,s],c)=>Array.from({length:r},(l,u)=>{let d=u/r*Math.PI*2,f=this.vertex([n+o*Math.sin(d),-t,a+s*Math.cos(d)],[[e,1]],i?.[c]);return this.lies&&this.lay(f,.3*this.lies.unit*Math.sin(d),.3*this.lies.unit*Math.cos(d),-t/this.lies.limb),f}));for(let e=1;e<t.length;e++)for(let t=0;t<r;t++){let n=(t+1)%r,[i,o,s,c]=[a[e-1][t],a[e-1][n],a[e][n],a[e][t]];this.tri(i,c,o),this.tri(o,c,s)}for(let e=1;e<r-1;e++){this.tri(a[0][0],a[0][e],a[0][e+1]);let n=a[t.length-1];this.tri(n[0],n[e+1],n[e])}}blade(e,t,n,r,i,a=this.marked){let o=this.vertex([t[0]-r[0],t[1]-r[1],t[2]-r[2]],e,i),s=this.vertex([t[0]+r[0],t[1]+r[1],t[2]+r[2]],e,i),c=this.vertex([...n],e,i,a);this.tri(o,s,c),this.tri(s,o,c)}form(e,t,n,r=ha){let i=this.as(N.head,()=>e.map(([e,i,a,o],s)=>r.map(([r,c],l)=>{let u=this.vertex([a*r,i+o*c,e],t,n(s,l));return this.lies&&this.lay(u,a*r,o*c,this.lies.head(e)),u})));this.tube(i.length,r.length,(e,t)=>i[e][t])}horn(e,t,n,r=5,i=-1){let a=e.map(([a,o,s,c],l)=>{let[u,d]=[e[Math.max(0,l-1)],e[Math.min(e.length-1,l+1)]],f=new W(d[0]-u[0],d[1]-u[1],d[2]-u[2]).normalize(),p=new W(0,1,0).cross(f);p.lengthSq()<1e-4&&p.set(1,0,0),p.normalize();let m=f.clone().cross(p);return Array.from({length:r},(e,u)=>{let d=u/r*Math.PI*2,f=new W(a,o,s).addScaledVector(m,c*Math.cos(d)).addScaledVector(p,c*Math.sin(d));return this.vertex([f.x,f.y,f.z],t,n(l),i)})});this.tube(a.length,r,(e,t)=>a[e][t])}sheet(e,t,n){this.tri(e,t,n),this.tri(t,e,n)}geometry(){let e=new mn;return e.setAttribute(`position`,new V(this.position,3)),e.setAttribute(`flesh`,new V(this.flesh,4)),e.setAttribute(`mark`,new V(this.mark,1)),e.setAttribute(`pelt`,new V(this.pelt,4)),e.setAttribute(`skinIndex`,new nn(this.skinIndex,4)),e.setAttribute(`skinWeight`,new V(this.skinWeight,4)),e.setIndex(this.index),e.computeVertexNormals(),e}};function ma(e,t,[n,r,i],a){for(let o of[1,-1]){let s=[[t,1]],c=Array.from({length:6},(t,c)=>{let l=c/6*Math.PI*2;return e.vertex([o*(n-.1*a),r+1.5*a*Math.cos(l),i+1.9*a*Math.sin(l)],s,[.05,.05,.05],-1)}),l=e.wet;e.wet=2.4;let u=Array.from({length:6},(t,c)=>{let l=c/6*Math.PI*2;return e.vertex([o*(n+.35*a),r+.8*a*Math.cos(l),i+.95*a*Math.sin(l)],s,[.035,.028,.02],-1)}),d=e.vertex([o*(n+.75*a),r+.1*a,i+.1*a],s,[.06,.05,.035],-1);e.wet=l;for(let t=0;t<6;t++){let n=(t+1)%6;e.sheet(c[t],c[n],u[t]),e.sheet(c[n],u[n],u[t]),e.sheet(u[t],u[n],d)}}}var ha=[[0,1],[.6,.74],[1,.08],[.72,-.66],[0,-1],[-.72,-.66],[-1,.08],[-.6,.74]],ga=(e,t,n)=>e+(t-e)*n,_a=(e,t)=>{let n=Math.min(e.length-2,Math.max(0,Math.floor(t))),[r,i,a]=[e[n],e[n+1],t-n];return[ga(r[0],i[0],a),ga(r[1],i[1],a),ga(r[2],i[2],a),ga(r[3],i[3],a)]};function eo(e,t,n){if(n<=e[0])return[[t[0],1]];for(let r=1;r<e.length;r++){if(n>e[r])continue;let i=(n-e[r-1])/(e[r]-e[r-1]),a=i*i*(3-2*i);return[[t[r-1],1-a],[t[r],a]]}return[[t[e.length-1],1]]}function to(e,t,n,r,i,a){let o=e=>{let n=t[Math.max(0,e-1)],r=t[Math.min(t.length-1,e+1)],[i,a]=[r[0]-n[0],r[1]-n[1]],o=Math.hypot(i,a)||1;return[a/o,i/o]},s=e=>eo(n,r,e),c=t.map(([t,n,r,c],l)=>{let[u,d]=o(l);return e.as(N.body,()=>i.map(([i,o],f)=>{let p=e.vertex([r*i,n+c*o*d,t-c*o*u],s(l),a(l,f));return e.lies&&e.lay(p,r*i,c*o,e.lies.ring(l)),p}))});e.tube(c.length,i.length,(e,t)=>c[e][t])}function no(e,t){let n=new pa,r=t?aa(e,t.look,t.kind):e;t&&(n.lies=ia(t.kind,r,r.eye[2]));let{coat:i}=r;to(n,r.spine,r.at,fa,ha,(e,t)=>t===0||t===1||t===7?i.back:t===2||t===6?i.flank:i.belly),n.part=N.limb;let{thigh:a,shin:o,meta:s,toes:c,thick:l}=r.leg;for(let[e,t,r,u]of[[K.thighL,K.shinL,K.metaL,K.toesL],[K.thighR,K.shinR,K.metaR,K.toesR]]){n.limb(e,[[-.26*a,-.05*l,.52*l,1.05*l],[.1*a,-.02*l,.68*l,1.34*l],[.52*a,.05*l,.56*l,+l],[.92*a,.1*l,.38*l,.52*l],[1.06*a,.02*l,.27*l,.36*l]],0,7,[i.back,i.flank,i.flank,i.back,i.back]),n.limb(t,[[-.05*o,.02,.33*l,.42*l],[.22*o,-.14*l,.42*l,.62*l],[.62*o,-.04*l,.28*l,.36*l],[1.02*o,0,.21*l,.28*l]],0,6,[i.back,i.flank,i.back,i.back]),n.limb(r,[[-.04*s,-.02,.22*l,.29*l],[.55*s,0,.19*l,.21*l],[1.02*s,0,.28*l,.2*l]],0,6,[i.back,i.back,i.back]),n.part=N.foot;for(let e of[-1,0,1]){let t=e*.42,r=c*(e===0?1:.8),a=.13*l,o=(n,r,i)=>[e*a*1.3+Math.sin(t)*n+i,r,Math.cos(t)*n],s=[n.vertex(o(-.1*r,.02,-a),[[u,1]],i.back),n.vertex(o(-.1*r,.02,a),[[u,1]],i.back),n.vertex(o(0,.27*l,0),[[u,1]],i.back)],d=[n.vertex(o(.78*r,0,-a*.8),[[u,1]],i.back),n.vertex(o(.78*r,0,a*.8),[[u,1]],i.back),n.vertex(o(.74*r,.15*l,0),[[u,1]],i.back)],f=n.vertex(o(1.12*r,.005,0),[[u,1]],[.16,.14,.11]);for(let[e,t]of[[0,1],[1,2],[2,0]])n.tri(s[e],s[t],d[t]),n.tri(s[e],d[t],d[e]),n.tri(d[e],d[t],f)}n.part=N.limb}if(r.arm){let{upper:e,fore:t,claw:a}=r.arm,o=r.arm.thick;for(let[r,s,c]of[[K.upperL,K.foreL,1],[K.upperR,K.foreR,-1]]){n.limb(r,[[-.42*e,0,.3*o,.5*o],[-.2*e,0,.8*o,1.25*o],[.45*e,0,.72*o,.95*o],[1.04*e,0,.46*o,.55*o]],0,5,[i.flank,i.flank,i.flank,i.back]),n.limb(s,[[-.05*t,0,.5*o,.6*o],[.6*t,0,.38*o,.45*o],[1.02*t,0,.3*o,.42*o]],0,5,[i.back,i.back,i.back]);for(let e of[-1,0,1])n.blade([[s,1]],[c*-.1*o,-t,e*.3*o],[c*-.5*o,-t-a,e*.5*o-a*.35],[0,0,.17*o],[.15,.13,.1])}}n.part=N.bare,r.mark.cut(n,r,t?.look),t&&da(n,t,r,fa,K.head);let u=Array.from({length:21},()=>new W);return fa.forEach((e,t)=>{let[n,i]=_a(r.spine,r.at[t]);u[e].set(0,i,n)}),u[K.head].set(0,r.hinge[0],r.hinge[1]),{build:r,geometry:n.geometry(),bind:u}}var ro=(e,t,n)=>Math.min(n,Math.max(t,e)),io=Array.from({length:4},()=>new W);function ao(e,t,n,r,i,a){let o=io[0].copy(t).sub(e),s=Math.max(1e-4,o.length());o.multiplyScalar(1/s);let c=ro((n*n-r*r+s*s)/(2*s),-n,n),l=Math.sqrt(Math.max(0,n*n-c*c)),u=io[1].copy(i).addScaledVector(o,-i.dot(o));u.lengthSq()<1e-6&&u.set(0,0,1),u.normalize(),a.copy(e).addScaledVector(o,c).addScaledVector(u,l)}var oo=Array.from({length:3},()=>new W);function so(e,t,n,r,i){let a=oo[0].copy(e).sub(n),o=Math.max(1e-6,a.length());if(a.multiplyScalar(1/o),o>=r+i){t.copy(e).addScaledVector(a,-r),n.copy(t).addScaledVector(a,-i);return}let s=oo[1].copy(t).sub(n);s.lengthSq()<1e-8&&s.set(0,1,0),s.normalize();let c=ro((i*i+o*o-r*r)/(2*i*o),-1,1);if(s.dot(a)<c){let e=oo[2].copy(s).addScaledVector(a,-s.dot(a));e.lengthSq()<1e-8&&e.set(a.y,-a.x,0),s.copy(a).multiplyScalar(c).addScaledVector(e.normalize(),Math.sqrt(1-c*c))}t.copy(n).addScaledVector(s,i)}var co=new G;function lo(e,t,n,r){let i=io[0].copy(t).sub(n),a=i.length();a>1e-6?i.multiplyScalar(1/a):i.set(0,1,0);let o=io[1].copy(r).addScaledVector(i,-r.dot(i));o.lengthSq()<1e-6&&o.set(1,0,0),o.normalize();let s=io[2].crossVectors(i,o);e.matrixWorld.copy(co.makeBasis(s,i,o)).setPosition(t)}var uo={"animal.velociraptor":{hip:[0,.214,0],back:[-.039,0,-.166],chest:[.484,-.189,.123],head:[.162,.166,.988],skull:[.11,2.561,-.199],bow:[-.752,-.161,.639],tail:[[-.361,-1.298,0],[-.1,-2.478,0],[-.075,-3.32,0],[-.063,-3.794,0]],near:{ankle:[.352,.064,-.045],knee:[-.131,-.092,1],foot:[.09,-.12,1],toes:[-.03,-.17,1]},off:{ankle:[-.277,.064,-.086],knee:[-.077,-.157,1],foot:[-.407,-.129,1],toes:[-.006,-.169,1]},arm:[[.839,.781,-.705],[-.543,-.523,1]]},"animal.dilophosaurus":{hip:[0,.315,0],back:[-.037,0,-.123],chest:[.561,-.197,.143],head:[.256,.295,1.894],skull:[.21,2.262,.043],bow:[-.849,-.258,.461],tail:[[-.277,-1.638,0],[-.101,-2.905,0],[-.087,-3.042,0],[-.1,-3.186,0]],near:{ankle:[.5,.081,-.137],knee:[-.021,-.068,1],foot:[.3,-.07,1],toes:[-.128,-.137,1]},off:{ankle:[-.434,.081,-.142],knee:[.037,-.096,1],foot:[-.255,-.07,1],toes:[.045,-.138,1]},arm:[[.425,.58,-.79],[-.382,-.729,1]]},"animal.gallimimus":{hip:[0,.386,0],back:[-.126,0,-.07],chest:[.052,.217,.037],head:[.021,.846,.007],skull:[.364,3.25,-1.031],bow:[1,.958,.26],tail:[[-.609,-1.052,0],[-.026,-2.019,0],[-.097,-2.795,0],[0,-3.411,0]],near:{ankle:[.346,.061,-.302],knee:[.318,-.39,.34],foot:[-.246,-.045,1],toes:[-.035,-.126,1]},off:{ankle:[-.328,.061,-.322],knee:[-.301,-.386,.36],foot:[.213,-.045,1],toes:[.05,-.125,1]},arm:[[.89,1.22,-1],[-.5,-.477,1]],up:{head:[.447,1.314,1.534],skull:[-.065,.226,-.132],bow:[.831,.28,1]}}},fo=([e,t,n],r)=>new H().setFromEuler(new rr(e,t*r,n*r,`YXZ`)),po=([e,t,n],r)=>new W(e*r,t,n),mo=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],ho=(e,t)=>e.up===void 0||t<=0?e:{...e,head:mo(e.head,e.up.head,t),skull:mo(e.skull,e.up.skull,t),bow:mo(e.bow,e.up.bow,t)};function go({build:e,bind:t},n,r,i,a,o,s=0){let c=ho(r,s),l=new W(1,1,1),u=new G,d=(e,n)=>t[n].clone().sub(t[e]),f=(e,r,i,a=l)=>{n[e].matrixWorld.compose(r,i,a).multiply(u.makeTranslation(-t[e].x,-t[e].y,-t[e].z))},p=e=>e.setY(e.y+o(e.x,e.z)),m=new W(1+.035*a,1+.045*a,1),h=p(po(c.hip,i)),g=fo(c.back,i),_=g.clone().multiply(fo(c.chest,i)),v=d(K.pelvis,K.chest).applyQuaternion(g).add(h);f(K.pelvis,h,g,m),f(K.chest,v,_,m);let y=d(K.chest,K.neck1).applyQuaternion(_).add(v),b=p(po(c.head,i)),[x,S]=[d(K.neck1,K.neck2).length(),d(K.neck2,K.head).length()],C=b.clone().sub(y);C.length()>(x+S)*1.05&&b.copy(y).addScaledVector(C.normalize(),(x+S)*1.05);let ee=new W;ao(y,b,x,S,po(c.bow,i).normalize(),ee);let w=(e,t,n,r,i)=>new H().setFromUnitVectors(d(e,t).normalize().applyQuaternion(i),r.clone().sub(n).normalize()).multiply(i),te=w(K.neck1,K.neck2,y,ee,_);f(K.neck1,y,te),f(K.neck2,ee,w(K.neck2,K.head,ee,b,te)),f(K.head,b,fo(c.skull,i));let ne=[K.tail1,K.tail2,K.tail3,K.tail4],re=d(K.pelvis,K.tail1).applyQuaternion(g).add(h);ne.forEach((e,t)=>{let n=fo(c.tail[t],i);f(e,t===0?re:p(re.clone()),n),t<3&&re.add(d(e,ne[t+1]).applyQuaternion(n))});let{thigh:ie,shin:T,meta:ae}=e.leg;for(let[t,r]of[[K.thighL,1],[K.thighR,-1]]){let a=r===i?c.near:c.off,o=new W(r*e.hipX,-.034*e.hip,.011*e.hip).applyQuaternion(g).add(h),s=p(po(a.ankle,i)),l=po(a.knee,i).normalize(),u=new W,d=s.clone().sub(o),f=(ie+T)*.985;d.length()>f&&s.copy(o).addScaledVector(d.normalize(),f),ao(o,s,ie,T,l,u);let m=po(a.foot,i).normalize(),_=s.clone().addScaledVector(m,ae),v=po(a.toes,i).normalize();lo(n[t],o,u,l),lo(n[t+1],u,s,l),lo(n[t+2],s,_,new W(0,1,0));let y=new W().crossVectors(new W(0,1,0),v).normalize();n[t+3].matrixWorld.makeBasis(y,new W().crossVectors(v,y),v).setPosition(_)}if(e.arm){let{at:r,upper:a,fore:o}=e.arm;for(let[e,s]of[[K.upperL,1],[K.upperR,-1]]){let l=new W(s*r[0],r[1],r[2]).sub(t[K.chest]).applyQuaternion(_).add(v),u=l.clone().addScaledVector(po(c.arm[0],s).normalize().applyQuaternion(new H().setFromEuler(new rr(0,c.chest[1]*i,0))),a),d=u.clone().addScaledVector(po(c.arm[1],s).normalize().applyQuaternion(new H().setFromEuler(new rr(0,c.chest[1]*i,0))),o),f=new W(0,0,1).applyQuaternion(_);lo(n[e],l,u,f),lo(n[e+1],u,d,new W(0,1,0))}}}var _o=Math.PI*2,q=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),es=e=>{let t=q(e);return t*t*(3-2*t)},ts=e=>Math.atan2(Math.sin(e),Math.cos(e)),ns=(e,t)=>1-Math.exp(-e*t),rs=/^(death|save|struggle)/,is=/^(death|knockdown|stun|save|struggle|dartFall|sleep|seize|rise|stunned|hurt|stumble)/,as=()=>({at:new W,yaw:0,from:new W,to:new W,fromYaw:0,toYaw:0,t:1,seconds:.3,swinging:!1,lift:0}),os=e=>({last:-1,heading:NaN,grown:1,perch:0,gape:0,pos:new W,yaw:0,velocity:new W,turn:0,hold:{...S.ease},feet:[as(),as()],head:new W,headFrom:new W,headT:1,aim:new H,aimFrom:new H,aimTo:new H,aimT:1,cock:0,lag:[0,0,0],follow:0,asleep:0,drop:0,roll:0,gives:0,hangs:0,hit:null,seed:w(e),clip:null,since:0}),J=Array.from({length:24},()=>new W),Y=Array.from({length:12},()=>new H),ss=new G,cs=new G,ls=new rr,us=new W(1,1,1),ds=.985,fs=.02,ps=.35,ms=new W(1,0,0),hs=new W(0,1,0);function gs(e,t,n,r,i,a,o,s,c,l,u=()=>0,d=c){let{build:f,bind:p}=e,m=f.hip/.88,h=a.scale.y||1,g=a.rotation.y;cs.copy(a.matrixWorld).invert();let _=n.last<0||c-n.last>.6||c<n.last||n.pos.distanceTo(a.position)>4*m*h,v=_?1/30:c-n.last;n.last=c,(r.clip!==n.clip||_)&&(n.since=c,n.clip=r.clip);let y=J[0].copy(a.position).sub(n.pos).multiplyScalar(1/Math.max(v,.001)).setY(0);(_||v<=0)&&y.set(0,0,0),n.velocity.lerp(y,_?1:ns(9,v)),n.turn+=((_||v<=0?0:ts(g-n.yaw)/Math.max(v,.001))-n.turn)*ns(8,v),n.pos.copy(a.position),n.yaw=g;let b=n.velocity.length()/h,w=uo[r.asset],te=w!==void 0&&r.clip===`sleep`;n.asleep=_?Number(te):q(n.asleep+(te?v/.9:-v/.4));let se=!te&&r.clip!==null&&is.test(r.clip);n.follow=_?Number(se):q(n.follow+(se?v:-v)/.16);let E=es(n.follow),D=C(r,s,l);f.gentle&&!s&&D===`ease`&&b<.4&&(c*.09+n.seed*3)%1<.6&&(D=`feed`);let O=e=>f.holds?.[e]??S[e],{over:k}=r,le=k===void 0?O(D===`ease`&&b>.5?`walk`:D):nc(O(`look`),O(`feed`),k.bend),ue=ns(k===void 0?D===`cry`?18:D===`spring`?26:D===`coil`?9:D===`warn`?2.6:D===`run`?8:3.2:14,v);for(let e of Object.keys(n.hold))n.hold[e]=_?le[e]:n.hold[e]+(le[e]-n.hold[e])*ue;let A=n.hold,j=A.gape;D===`spring`&&(j=.95*es((.6-r.clipTime)/.2)),D===`coil`&&(j=.2*es((.16-r.clipTime)/.14)),D===`feed`&&(j=.05+.16*Math.max(0,Math.sin(c*5.1+n.seed*9))**3);let M=Math.sin(c*(b>2?7:1.7)+n.seed*7)*(1-A.still),de=q((b-.12)/.5),fe=es((b/Math.sqrt(m)-3)/3),N=m*(.75+b/Math.sqrt(m)*.4),P=Math.max(.36+.28*fe,1-.94*m/N),pe=(f.leg.thigh+f.leg.shin)*ds+f.leg.meta,[me,he]=[a.position.x,a.position.z],ge=u(me,he),_e=Math.abs(a.position.y-ge)<.3,F=(e,t)=>_e?q(u(e,t)-ge,-.5,.5):0,et=J[1].copy(n.velocity).setY(0);et.lengthSq()>1e-6&&et.normalize();let tt=ee(r.key);for(let[e,t]of tt>0?[[0,1],[1,-1]]:[[1,-1],[0,1]]){let r=n.feet[e],i=(1-de)*m*(t===tt?.13:-.07),o=J[2].set(t*(f.hipX*(.95-.3*fe)+.015*m),0,A.lean*m+.05*m+i).applyMatrix4(a.matrixWorld);if(o.y=a.position.y+F(o.x,o.z),_&&(r.at.copy(o),r.yaw=g,r.swinging=!1,r.t=1,r.lift=0),r.swinging){r.t=Math.min(1,r.t+v/r.seconds),r.t<.7&&(r.to.copy(o).addScaledVector(et,de*N*h*(1-P)*.5).addScaledVector(n.velocity,r.seconds*(1-r.t)),r.toYaw=g+n.turn*r.seconds*.5);let e=es(r.t);r.at.lerpVectors(r.from,r.to,e),r.at.y=a.position.y+F(r.at.x,r.at.z),r.yaw=r.fromYaw+ts(r.toYaw-r.fromYaw)*e,r.lift=Math.sin(Math.PI*r.t)**.8,r.t>=1&&(r.swinging=!1,r.lift=0,n.drop=1)}else{let t=J[3].copy(o).sub(r.at).setY(0).length()/h,i=n.feet[1-e],s=de>.05?Math.max(.12*m,N*(1-P)*.5):.17*m,c=Math.abs(ts(g-r.yaw))>.55,l=Math.min(1,.5/P),u=i.swinging?Math.max(0,l-i.t):0,d=f.hip*A.h+(a.position.y-r.at.y)/h;(t>.88*Math.sqrt(Math.max(0,pe*pe-d*d))||(t>s||c)&&u===0)&&(r.swinging=!0,r.t=0,r.from.copy(r.at),r.to.copy(o),r.fromYaw=r.yaw,r.toYaw=g,r.seconds=de>.05?q(P*N/Math.max(b,.6),.12,.5):.34,r.seconds*=1+.5*u,i.seconds*=1-.3*u)}}n.drop*=Math.exp(-v*9);let[nt,I]=n.feet,rt=(nt.swinging?-1:0)+ +!!I.swinging;n.roll+=(rt-n.roll)*ns(9,v);let it=r.hurt===`left`?0:r.hurt===`right`?1:null,at=it!==null&&!n.feet[it].swinging&&n.feet[1-it].swinging;n.gives+=(Number(at)-n.gives)*ns(at?22:10,v),at&&(n.feet[1-it].t=Math.min(1,n.feet[1-it].t+.7*v/n.feet[1-it].seconds));let ot=it===0?1:-1,L=0,st=0;if(n.hit){let e=c-n.hit.at;e>1.6||e<0?n.hit=null:(L=Math.exp(-e*7)*Math.min(1,e*24),st=Math.exp(-e*2.6)*Math.min(1,e*14))}let ct=n.hit?.side??1,R=J[4].set(.035*m*n.roll*(1-fe)-.1*m*L*ct,f.hip*A.h+.006*m*M-(.03+.03*fe)*m*n.drop-.2*m*st-ce.gives*m*n.gives,A.lean*m-.12*m*L),lt=-.55*Math.atan2(F(me+Math.sin(g)*.6,he+Math.cos(g)*.6)-F(me-Math.sin(g)*.6,he-Math.cos(g)*.6),1.2)+A.pitch+.02*n.drop-.03*M*.3+.16*L,ut=q(-n.turn*.05,-.16,.16)+.05*n.roll*(1-.5*fe)+.34*L*ct+.12*st*ct-ce.leans*n.gives*ot,dt=lt,ft=k!==void 0&&k.mouth!==!0&&k.foot===void 0?es(k.bend/.35):0;if(ft>0){rc(k,f.eye,a.scale,n);let t=_s(e,J[5].copy(n.head).applyMatrix4(cs),J[6].set(0,0,-1).applyQuaternion(n.aim).applyQuaternion(Y[0].setFromAxisAngle(hs,-g)));R.y+=(t.high-R.y)*ft,R.z+=(t.ahead-R.z)*ft,dt+=(t.pitch-dt)*ft}let z=Y[0].setFromEuler(ls.set(dt,0,ut,`YXZ`));r.clip===`leap`&&(R.y=Math.max(R.y,f.hip*A.h+(i.hip.y-f.hip*A.h)*.55));let pt=0;E>0&&(R.lerp(i.hip,E),z.slerp(i.trunk,E),pt=E*q(1-1.2*Math.abs(J[5].copy(hs).applyQuaternion(z).y)),R.y+=Math.min(0,f.hipX+.68*f.leg.thick-R.y)*pt);let B=r.clip!==null&&rs.test(r.clip)?pt*pt:0,mt=(e,t)=>{if(B===0||!_e)return 0;let n=J[19].set(e,0,t).applyMatrix4(a.matrixWorld),r=(u(n.x,n.z)-ge)/h;return r<-.5?Math.max(r,-1.5):0},ht=s||!f.gentle&&ae.has(D),gt=J[5].set(0,f.hinge[0]+A.up*m,f.hinge[1]+A.ahead*m),V=x(f,D);V!==null&&gt.set(0,V*m-R.y,f.hinge[1]*.92),gt.add(R),V===null&&(gt.y-=.25*m*lt);let _t=oe(D,n.seed,d);gt.x+=_t.x*m,gt.y+=_t.y*m,gt.z+=_t.z*m;let en=Y[1],tn=0;if(ht&&!se){let e=J[6].copy(gt).applyMatrix4(a.matrixWorld),t=o.x-e.x,n=o.z-e.z,r=o.y-.12-e.y;tn=ts(Math.atan2(t,n)-g);let i=q(tn,-2,2);en.setFromEuler(ls.set(-q(Math.atan2(r,Math.hypot(t,n)),-.7,.8),g+i,0,`YXZ`))}else{let e=J[6].set(0,0,1).applyQuaternion(i.skull),t=Math.atan2(e.x,e.z),r=ie[D]??q(-Math.asin(q(e.y,-1,1)),-.12,.3)+.06,a=D===`track`?ne(n.seed,d):(D===`walk`||D===`ease`)&&!f.gentle?re(n.seed,d):D===`stare`||D===`scent`||D===`guard`||D===`call`?0:q(t,-2.4,2.4);en.setFromEuler(ls.set(r,g+a,0,`YXZ`))}let nn=T(D,tn,r.clipTime,n.seed,d);ht&&!se&&nn!==0&&en.multiply(Y[2].setFromAxisAngle(hs,nn));let rn=(c/7.3+n.seed*5)%1;n.cock+=((rn>.62&&D!==`spring`&&D!==`run`?n.seed>.5?.3:-.3:0)*(D===`look`||D===`warn`?1:.4)-n.cock)*ns(16,v),en.multiply(Y[2].setFromEuler(ls.set(0,0,n.cock))),_&&(n.aim.copy(en),n.aimTo.copy(en),n.aimT=1);let H=ht?.05:.12;n.aimT>=1&&n.aimTo.angleTo(en)>H&&(n.aimFrom.copy(n.aim),n.aimT=0),n.aimT<1&&(n.aimTo.copy(en),n.aimT=Math.min(1,n.aimT+v/(.07+.1*q(n.aimFrom.angleTo(n.aimTo)))),n.aim.copy(n.aimFrom).slerp(n.aimTo,es(n.aimT)));let an=J[7].copy(gt).applyMatrix4(a.matrixWorld);if(_||D===`spring`||D===`run`||D===`feed`||b>3.2||E>0)n.head.lerp(an,_?1:ns(D===`feed`?14:40,v)),n.headT=1;else{let e=(.045+.11*de)*m*h,t=n.head.distanceTo(an);if(n.headT>=1&&t>e&&(n.headFrom.copy(n.head),n.headT=0),n.headT<1){n.headT=Math.min(1,n.headT+v/(.11+.02*m));let e=J[8].copy(an).addScaledVector(n.velocity,.06*de);n.head.lerpVectors(n.headFrom,e,es(n.headT))}t>.6*m*h&&n.head.copy(an)}if(k!==void 0){let e=k.mouth===!0&&!_?{at:n.head.clone(),aim:n.aim.clone()}:null;rc(k,k.mouth===!0?[0,...f.mouth??[0,0]]:f.eye,a.scale,n),e!==null&&(n.head.lerpVectors(e.at,n.head.clone(),ns(16,v)),n.aim.slerpQuaternions(e.aim,n.aim.clone(),ns(12,v))),j=k.gape}let U=J[9].copy(n.head).applyMatrix4(cs),on=Y[3].setFromEuler(ls.set(0,-g,0)).multiply(n.aim);if((D===`spring`||k!==void 0)&&E<1&&on.multiply(Y[2].setFromAxisAngle(ms,-.5*j*(1-E))),L>0&&(U.x+=.16*m*L*ct,U.y-=.12*m*L,U.z-=.2*m*L,on.multiply(Y[2].setFromEuler(ls.set(.5*L,.9*L*ct,.5*L*ct))),j=Math.max(j,.5*L)),E>0){let e=J[10].set(0,-f.eye[1],-f.eye[2]).applyQuaternion(i.skull).add(i.eyes);U.lerp(e,E),on.slerp(i.skull,E),j+=(i.gape*.8-j)*E,U.y+=Math.min(0,.13*m-U.y)*pt}let sn=(n,r,i,a=us)=>{let o=t[n];ss.compose(r,i,a),o.matrixWorld.copy(ss).multiply(ac(e)[n])},cn=(e,t,n)=>n.copy(p[t]).sub(p[e]);sn(K.pelvis,R,z);let ln=Y[4].copy(z);E<1&&ln.multiply(Y[2].setFromEuler(ls.set((ps*dt-.02)*(1-E),q(n.turn*.05,-.2,.2)*(1-E),0)));let un=J[11].copy(cn(K.pelvis,K.chest,J[12])).applyQuaternion(z).add(R);sn(K.chest,un,ln,J[13].set(1+.022*M,1+.03*M,1));let dn=J[14].copy(cn(K.chest,K.neck1,J[12])).applyQuaternion(ln).add(un),fn=cn(K.neck1,K.neck2,J[12]).length(),pn=cn(K.neck2,K.head,J[12]).length(),mn=J[15].copy(U).sub(dn),hn=mn.length(),[gn,_n]=[(fn+pn)*.45,(fn+pn)*1.06];if(hn>_n||hn<gn){let e=q(hn,gn,_n);U.copy(dn).addScaledVector(mn,e/Math.max(hn,1e-6)),mn.copy(U).sub(dn),hn=e}let er=q((fn*fn-pn*pn+hn*hn)/(2*hn),-fn,fn),tr=Math.sqrt(Math.max(0,fn*fn-er*er)),nr=J[16].copy(mn).multiplyScalar(1/Math.max(hn,1e-6)),W=J[17].set(0,1,-.6).applyQuaternion(ln);ft>0&&W.lerp(J[12].set(0,0,-1).applyQuaternion(on),.8*ft),W.addScaledVector(nr,-W.dot(nr)).normalize();let rr=J[18].copy(dn).addScaledVector(nr,er).addScaledVector(W,tr),ir=(e,t,n,r,i,a)=>{let o=cn(e,t,J[19]).normalize().applyQuaternion(i),s=J[20].copy(r).sub(n).normalize();return a.setFromUnitVectors(o,s).multiply(i)};sn(K.neck1,dn,ir(K.neck1,K.neck2,dn,rr,ln,Y[5])),sn(K.neck2,rr,ir(K.neck2,K.head,rr,U,Y[5],Y[6])),sn(K.head,U,on),n.gape=q(j,0,1.1);let ar=[7,4.2,2.6];for(let e=0;e<3;e++)n.lag[e]=_?g:n.lag[e]+ts(g-n.lag[e])*ns(ar[e],v);let or=J[21].copy(cn(K.pelvis,K.tail1,J[12])).applyQuaternion(z).add(R);n.hangs+=((r.hurt===`tail`?ce.tail:0)-n.hangs)*(_?1:ns(5,v));let sr=(1-A.still*.8)*(r.hurt===`tail`?.015:.05),cr=[K.tail1,K.tail2,K.tail3,K.tail4];for(let e=0;e<4;e++){let t=e===0?0:q(ts(n.lag[e-1]-g),-.9,.9),r=Math.sin(c*(b>.5?_o*b/Math.max(N,.1)/1:.8)+n.seed*11-e*.7)*sr*(.4+e*.5),i=Y[8].setFromEuler(ls.set(A.tail+n.hangs+.05-.02*e,t+r+.5*L*ct*(e*.4),0,`YXZ`));if(E>0&&i.slerp(Y[9].copy(z).multiply(Y[2].setFromEuler(ls.set(-.05*e,.12*e*(n.seed-.5),0))),E),B>0){let t=J[14].copy(cn(cr[e],e<3?cr[e+1]:cr[2],J[12])).multiplyScalar(e<3?1:-1).applyQuaternion(i),n=t.length(),r=mt(or.x+t.x,or.z+t.z),a=q(((.07-.012*e)*m+r-or.y)/Math.max(n,1e-6),r<0?-.96:-.75,.75),o=Math.hypot(t.x,t.z);if(o>1e-4){let e=J[15].set(t.x/o*Math.sqrt(1-a*a),a,t.z/o*Math.sqrt(1-a*a));i.premultiply(Y[9].setFromUnitVectors(t.multiplyScalar(1/n),e).slerp(Y[10].identity(),1-B))}}sn(cr[e],or,i),e<3&&(or=or.add(cn(cr[e],cr[e+1],J[12]).applyQuaternion(i)))}let{thigh:lr,shin:ur,meta:dr}=f.leg;for(let[e,o,s]of[[0,1,K.thighL],[1,-1,K.thighR]]){let c=n.feet[e],l=J[12].set(o*f.hipX,-.03*m,.01*m).applyQuaternion(z).add(R),u=J[13].copy(c.at);u.y+=(.1+.1*fe)*m*h*c.lift,u.applyMatrix4(cs);let d=c.yaw-g,p=.52+.5*(1-A.h)+.75*c.lift,_=.9*Math.sin(Math.PI*q(c.t*1.15))*Number(c.swinging);if(r.clip===`leap`){let e=q(1-r.clipTime/.625),t=es(e/.35);u.lerp(J[14].set(o*f.hipX,R.y-.42*m+.04*m*o,R.z+(.12+.34*es((e-.3)/.5))*m),t),p=.9,_=.9-1.5*es((e-.3)/.4),c.at.copy(J[15].copy(u).setY(0).applyMatrix4(a.matrixWorld)).setY(a.position.y),c.swinging=!1}if(E>0&&(u.lerp(i.feet[e],E),d*=1-E,p+=(.7-p)*E),B>0){let e=J[15].set(u.x-l.x,0,u.z-l.z),t=(lr+ur+dr)*.62,n=e.length();n>t&&e.multiplyScalar(t/n),e.add(l).setY((.065+(l.y>R.y?.1:0))*m);let r=mt(e.x,e.z);r<0&&e.set(l.x+(e.x-l.x)*.45,Math.max(r,-(lr+ur)*.8),l.z+(e.z-l.z)*.45),u.lerp(e,B)}let v=J[14].set(Math.sin(d),0,Math.cos(d));E>0&&v.lerp(J[15].set(0,0,1).applyQuaternion(z),E).normalize();let y=J[15].set(0,1,0);E>0&&y.lerp(J[16].set(0,1,0).applyQuaternion(z),E).normalize();let b=J[17].copy(u).addScaledVector(y,fs*m),x=J[16].copy(b).addScaledVector(y,Math.cos(p)*dr).addScaledVector(v,-Math.sin(p)*dr);B>0&&(x.y+=(Math.max(.05*m,Math.min(x.y,u.y+.12*m))-x.y)*B),so(l,x,b,(lr+ur)*ds,dr),u.copy(b).addScaledVector(y,-.02*m);let S=J[18];ao(l,x,lr,ur,v,S),lo(t[s],l,S,v),lo(t[s+1],S,x,v),lo(t[s+2],x,b,v);let C=Y[8].setFromRotationMatrix(ss.makeBasis(J[19].crossVectors(y,v).normalize(),y,J[20].crossVectors(J[19],y)));C.multiply(Y[2].setFromAxisAngle(ms,_)),t[s+3].matrixWorld.compose(u,C,us)}if(f.arm){let{at:e,upper:n,fore:r}=f.arm,i=A.arm*(1-E);for(let[a,o]of[[1,K.upperL],[-1,K.upperR]]){let s=J[12].set(a*e[0],e[1],e[2]).sub(J[13].copy(p[K.chest])).applyQuaternion(ln).add(un),c=J[13].set(a*.1,-.62,-.78).lerp(J[14].set(a*.35,-.45,.82),i).normalize().applyQuaternion(ln),l=J[14].copy(s).addScaledVector(c,n),u=J[15].set(-a*.12,-.5,.86).lerp(J[16].set(a*.05,-.1,1),i).normalize().applyQuaternion(ln),d=J[16].copy(l).addScaledVector(u,r),f=J[17].set(0,0,1).applyQuaternion(ln);lo(t[o],s,l,f),lo(t[o+1],l,d,J[17].set(0,1,0).applyQuaternion(ln))}}if(n.asleep>0&&w!==void 0){let i=es(n.asleep);go(e,ec,w,n.seed>.5?1:-1,Math.sin(c*1.15+n.seed*7),(e,t)=>{let n=J[0].set(e,0,t).applyMatrix4(a.matrixWorld);return F(n.x,n.z)/h},r.headUp),n.gape*=1-i;let o=e=>{let{x:n,y:r,z:a}=p[e];ss.copy(t[e].matrixWorld).multiply(tc.makeTranslation(n,r,a)).decompose(J[1],Y[0],J[2]),ss.copy(ec[e].matrixWorld).multiply(tc).decompose(J[3],Y[1],J[4]),J[1].lerp(J[3],i),Y[0].slerp(Y[1],i),J[2].lerp(J[4],i)};for(let e=0;e<21;e++){let n=t[e].matrixWorld;if(i>=1){n.copy(ec[e].matrixWorld);continue}if(e>=K.thighL&&e<=K.toesR)continue;o(e);let{x:r,y:a,z:s}=p[e];n.compose(J[1],Y[0],J[2]).multiply(tc.makeTranslation(-r,-a,-s))}if(i<1)for(let e of[K.thighL,K.thighR]){let[n,r,i,a,s,c]=[J[5],J[6],J[7],J[8],J[9],J[10]];o(e),n.copy(J[1]),s.set(0,0,1).applyQuaternion(Y[0]),o(e+1),r.copy(J[1]),o(e+2),i.copy(J[1]),c.set(0,0,1).applyQuaternion(Y[0]),o(e+3),a.copy(J[1]);let l=Y[2].copy(Y[0]),u=J[11].copy(a);so(n,i,u,(lr+ur)*ds,dr),ao(n,i,lr,ur,J[12].copy(r).sub(J[13].copy(n).add(i).multiplyScalar(.5)),r),lo(t[e],n,r,s),lo(t[e+1],r,i,s),lo(t[e+2],i,u,c),t[e+3].matrixWorld.compose(u,l,us)}}}function _s({build:e,bind:t},n,r){let i=.86*(t[K.neck1].distanceTo(t[K.neck2])+t[K.neck2].distanceTo(t[K.head])),[a,o]=[n.y+r.y*i,n.z+r.z*i],[s,c]=[t[K.chest],t[K.neck1]].map((e,n)=>[e.y-t[[K.pelvis,K.chest][n]].y,e.z-t[[K.pelvis,K.chest][n]].z]),l={high:e.hip,ahead:0,pitch:0},u=1/0;for(let t=0;t<=30;t++){let n=-.25+t*.04,r=n*1.35,[i,d]=[s[0]*Math.cos(n)-s[1]*Math.sin(n)+c[0]*Math.cos(r)-c[1]*Math.sin(r),s[1]*Math.cos(n)+s[0]*Math.sin(n)+c[1]*Math.cos(r)+c[0]*Math.sin(r)],f=q(a-i,.72*e.hip,1.04*e.hip),p=q(o-d,-.3*e.hip,.3*e.hip),m=Math.hypot(a-i-f,o-d-p)+.03*Math.abs(n-.2);m<u&&(u=m,l={high:f,ahead:p,pitch:n})}return l}var ec=Array.from({length:21},()=>new nr),tc=new G,nc=(e,t,n)=>Object.fromEntries(Object.keys(e).map(r=>[r,e[r]+(t[r]-e[r])*n]));function rc(e,t,n,r){let i=J[20].set(e.nose.x,e.nose.y,e.nose.z).normalize(),a=J[21].set(e.crown.x,e.crown.y,e.crown.z),o=J[22].crossVectors(a,i).normalize();r.aim.setFromRotationMatrix(ss.makeBasis(o,a.crossVectors(i,o),i)),r.aimT=r.headT=1;let s=J[23].set(e.side*t[0],t[1],t[2]).multiply(n).applyQuaternion(r.aim);r.head.set(e.eye.x,e.eye.y,e.eye.z).sub(s)}var ic=new WeakMap;function ac(e){let t=ic.get(e);return t||ic.set(e,t=Array.from({length:21},(t,n)=>new G().makeTranslation(-e.bind[n].x,-e.bind[n].y,-e.bind[n].z))),t}var oc=e=>{let t=e.tail+2+e.neck+1;return{pelvis:e.tail,chest:e.tail+1,neck:e.tail+2,head:t-1,legs:t,count:t+12}};function sc(e,t){let n=new pa,r=t?aa(e,t.look,t.kind):e;t&&(n.lies=ia(t.kind,r,null));let i=oc(r),a=Array.from({length:i.head+1},(e,t)=>t),o=t!==void 0&&M(t.look)!==null;to(n,r.spine,r.at,a,r.section,o?(e,t)=>r.tone(r.even,t):r.tone);let s=Array.from({length:i.count},()=>new W);a.forEach(e=>{let[t,n]=_a(r.spine,r.at[e]);s[e].set(0,n,t)}),s[i.head].set(0,r.hinge[0],r.hinge[1]),n.part=N.limb;for(let[e,t]of[[0,r.rear],[2,r.front]])for(let a of[0,1]){let o=i.legs+3*(e+a),{a:s,b:c,sole:l}=cc(t),u=t.width,d=e===0,f=[r.shank[0]*.62,r.shank[1]*.62,r.shank[2]*.62];n.limb(o,[[-.24*s,d?.02:-.02,.28*u,.62*u],[.12*s,d?.08*u:0,.76*u,(d?1.3:1.06)*u],[.55*s,d?.1*u:-.06*u,.74*u,(d?1.08:.94)*u],[1.02*s,d?.1*u:-.1*u,.56*u,.66*u]],0,7,[r.shank,r.shank,r.shank,f]),n.limb(o+1,[[-.08*c,d?.06*u:-.08*u,.58*u,.7*u],[.3*c,0,.6*u,.68*u],[.8*c,0,.5*u,.54*u],[1.04*c,0,.54*u,.58*u]],0,7,[r.shank,r.shank,f,f]),n.part=N.foot;let p=[.12,.11,.095],m=(e,t,r,i,a)=>Array.from({length:8},(s,c)=>{let l=c/8*Math.PI*2;return n.vertex([t*Math.sin(l),e,i+r*Math.cos(l)],[[o+2,1]],a)}),h=[m(1.12*l,.54*u,.6*u,0,f),m(.3*l,.68*u,.8*u,.08*u,f),m(0,.74*u,.9*u,.12*u,p)];if(n.tube(3,8,(e,t)=>h[e][t]),!d){let e=[[o+2,1]],t=[.25,.225,.185],r=n.vertex([0,-.035,.06*u],e,[.19,.17,.14]),i=Array.from({length:9},(r,i)=>{let a=i/9*Math.PI*2+.2,o=.8+.06*(i*5%3);return n.vertex([o*.7*u*Math.sin(a),-.012,.12*u+o*.86*u*Math.cos(a)],e,t)});for(let e=0;e<9;e++)n.sheet(r,i[e],i[(e+1)%9]);for(let t of[-1,0,1]){let r=[.5,.46,.36],i=t*.44*u,a=(.94-.2*t*t)*u;n.sheet(n.vertex([i-.17*u,-.014,a-.02*u],e,r),n.vertex([i+.17*u,-.014,a-.02*u],e,r),n.vertex([i+t*.05*u,-.02,a+.24*u],e,r))}}for(let e of[-1,0,1])n.blade([[o+2,1]],[e*.36*u,.2*l,(.86-.1*e*e)*u],[e*.42*u,.01,(1.16-.16*e*e)*u],[.13*u,0,0],[.26,.24,.19]);n.part=N.limb}return n.part=N.bare,r.cut(n,{head:i.head,back:e=>{for(let t=i.chest;t>0;t--)if(e>=s[t-1].z||t===1){let n=Math.min(1,Math.max(0,(e-s[t-1].z)/(s[t].z-s[t-1].z)));return[[t-1,1-n],[t,n]]}return[[i.pelvis,1]]}},t?.look),t&&da(n,t,r,a,i.head),{build:r,geometry:n.geometry(),bind:s}}var cc=e=>{let t=.83*e.width,n=e.y-t;return{sole:t,a:.55*n,b:.52*n}},lc=()=>({at:new W,yaw:0,from:new W,to:new W,fromYaw:0,toYaw:0,t:1,seconds:.6,swinging:!1,lift:0}),uc=e=>({last:-1,seed:w(e),pos:new W,yaw:0,velocity:new W,turn:0,follow:0,hooves:[lc(),lc(),lc(),lc()],head:new W,skull:new H,up:0,eyed:0,side:1,feeding:0,drop:0,sway:[0,0],lag:[],hit:null}),dc=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),fc=e=>{let t=dc(e);return t*t*(3-2*t)},pc=e=>Math.atan2(Math.sin(e),Math.cos(e)),mc=(e,t)=>1-Math.exp(-e*t),hc=/^(idle|walk|eat|run)$/,gc=13,X=Array.from({length:24},()=>new W),_c=Array.from({length:10},()=>new H),el=new G,tl=new G,nl=new rr,rl=new W(1,1,1);function il(e,t,n,r,i,a,o,s){let{build:c,bind:l}=e,u=oc(c),d=c.hip,f=a.scale.y||1,p=a.rotation.y;tl.copy(a.matrixWorld).invert();let m=n.last<0||s-n.last>.6||s<n.last||n.pos.distanceTo(a.position)>3*d*f,h=m?1/30:s-n.last;n.last=s;let g=X[0].copy(a.position).sub(n.pos).multiplyScalar(1/Math.max(h,.001)).setY(0);(m||h<=0)&&g.set(0,0,0),n.velocity.lerp(g,m?1:mc(6,h)),n.turn+=((m||h<=0?0:pc(p-n.yaw)/Math.max(h,.001))-n.turn)*mc(5,h),n.pos.copy(a.position),n.yaw=p;let _=n.velocity.length()/f,v=r.clip===null||hc.test(r.clip);n.follow=m?Number(!v):dc(n.follow+(v?-h:h)/.35);let y=fc(n.follow),b=dc((_-.1)/.5),x=fc((_/Math.sqrt(d)-1.6)/1.4),S=d*(.72+_/Math.sqrt(d)*.42),C=X[1].copy(n.velocity);C.lengthSq()>1e-6&&C.normalize();let ee=x>.5?3:_/Math.sqrt(d)>.5?2:1,w=n.hooves.filter(e=>e.swinging).length,te=[0,1,2,3].map(e=>{let t=e<2?c.rear:c.front,r=X[2+e].set((e%2?1:-1)*t.x*(1.04-.16*x),0,t.z+(1-b)*d*(e===1||e===2?.07:-.06)).applyMatrix4(a.matrixWorld);return r.y=a.position.y,{i:e,rest:r,off:X[6].copy(r).sub(n.hooves[e].at).setY(0).length()/f}}).sort((e,t)=>t.off-e.off);for(let{i:e,rest:t,off:r}of te){let i=n.hooves[e];if(m||r>1.4*d)i.at.copy(t),i.yaw=p,Object.assign(i,{swinging:!1,t:1,lift:0}),m&&b>0&&i.at.addScaledVector(C,S*f*.3*((e*.26+n.seed)%1-.5));else if(i.swinging){i.t=Math.min(1,i.t+h/i.seconds),i.t<.75&&(i.to.copy(t).addScaledVector(C,b*S*f*.3).addScaledVector(n.velocity,i.seconds*(1-i.t)),i.toYaw=p+n.turn*i.seconds*.5);let e=fc(i.t);i.at.lerpVectors(i.from,i.to,e),i.yaw=i.fromYaw+pc(i.toYaw-i.fromYaw)*e,i.lift=Math.sin(Math.PI*i.t)**.7,i.t>=1&&(i.swinging=!1,i.lift=0,n.drop=1,w--)}else w<ee&&(r>(b>.05?S*.3:.16*d)||Math.abs(pc(p-i.yaw))>.5)&&(i.swinging=!0,i.t=0,i.from.copy(i.at),i.to.copy(t),i.fromYaw=i.yaw,i.toYaw=p,i.seconds=b>.05?dc(.27*S/Math.max(_,.4),.16,.75):.6,w++)}n.drop*=Math.exp(-h*5);let ne=0,re=0;n.hooves.forEach((e,t)=>{ne+=e.lift*(t%2?-1:1),re+=e.lift*(t<2?1:-1)});let ie=Math.sin(s*.23+n.seed*20)*(1-b);n.sway[0]+=(ne+.5*ie-n.sway[0])*mc(4,h),n.sway[1]+=(re-n.sway[1])*mc(4,h);let T=0;if(n.hit){let e=s-n.hit.at;e>1.4||e<0?n.hit=null:T=Math.exp(-e*6)*Math.min(1,e*22)}let ae=n.hit?.side??1,oe=Math.sin(s*(x>.3?4:1.05)+n.seed*7),se=X[7].set(.022*d*n.sway[0]-.05*d*T*ae,d*(.952+.004*oe-.018*n.drop-.03*x-.03*T),0),ce=_c[0].setFromEuler(nl.set(.02+.012*n.sway[1]+.03*n.feeding,dc(n.turn*.08,-.12,.12),-.02*n.sway[0]+.1*T*ae,`YXZ`));y>0&&(se.lerp(i.hip,y),ce.slerp(i.trunk,y)),r.over?.foot!==void 0&&r.over.foot.rears>0&&(ce.premultiply(_c[9].setFromEuler(nl.set(-r.over.foot.rears,0,0))),se.y+=.1*d*Math.sin(r.over.foot.rears));let E=o.x-a.position.x,D=o.z-a.position.z,O=Math.hypot(E,D)/f,k=pc(Math.atan2(E,D)-p),le=v&&(r.key.startsWith(`dear:`)||_<1.6&&O<gc)&&Math.abs(k)<2.7;n.eyed=dc(n.eyed+(le?h/1.1:-h/2.2)),Math.abs(k)>.35&&(n.side=Math.sign(k));let ue=(s/13+n.seed*7)%1,A=Math.max(fc(n.eyed),x,v?fc((ue-.56)/.06)*(1-fc((ue-.86)/.08)):0);n.up+=dc(A-n.up,-h*.9,h*1.1),n.feeding=dc(n.feeding+(r.clip===`eat`?h/1.2:-h/.8));let j=fc(n.feeding)*(1-fc(n.eyed)),M=X[8],{rest:de,walk:fe,feed:N,up:P}=c.head,pe=e=>{let t=de[e]+(fe[e]-de[e])*b;return(t+=(P[e]-t)*fc(n.up))+(N[e]-t)*j},me=Math.max(0,Math.sin(s*1.3+n.seed*9))**6*j;M.set(0,pe(0)+.05*d*me,pe(1)-.04*d*me);let he=fc(n.eyed)*dc(k-n.side*.72,-1.05,1.05),ge=M.z-l[u.neck].z;M.x=Math.sin(he*.62)*ge,M.z=l[u.neck].z+Math.cos(he*.62)*ge,M.x+=Math.sin(s*.31+n.seed*30)*.1*ge*(1-fc(n.eyed))*(1-x),M.applyQuaternion(ce).add(se);let _e=_c[1].setFromEuler(nl.set(pe(2)+.02*oe*j,he,.05*Math.sin(s*.4+n.seed*12)*(1-y),`YXZ`)),F=X[9].copy(i.head);y>0&&(M.lerp(F,y),_e.slerp(i.skull,y)),c.jointed&&(M.copy(F),_e.copy(i.skull));let et=r.over?.mouth===!0,tt=i.neckJoints;if(et){let e={head:new W,aim:new H,headT:1,aimT:1};if(rc(r.over,[0,...c.mouth],a.scale,e),M.copy(e.head).applyMatrix4(tl),_e.setFromRotationMatrix(el.extractRotation(a.matrixWorld)).invert().multiply(e.aim),tt!==null){let e=new W().setFromMatrixPosition(tt[0]),t=F.clone().sub(e),n=M.clone().sub(e),r=n.length()/Math.max(1e-6,t.length()),i=new H().setFromUnitVectors(t.normalize(),n.normalize());tt=tt.map(t=>{let[n,a,o]=[new W,new H,new W];return t.decompose(n,a,o),new G().compose(n.sub(e).applyQuaternion(i).multiplyScalar(r).add(e),a.premultiply(i),o)})}}let nt=X[10].copy(M).applyMatrix4(a.matrixWorld),I=_c[2].setFromRotationMatrix(el.extractRotation(a.matrixWorld)),rt=_c[3].copy(I).multiply(_e),it=y>.5||x>.5?26:et?15:5;n.head.lerp(nt,m||y>.98?1:mc(it,h)),n.skull.slerp(rt,m||y>.98?1:mc(it,h));let at=X[11].copy(n.head).sub(nt),ot=.09*d*f;at.length()>ot&&n.head.copy(nt).addScaledVector(at.normalize(),ot);let L=X[12].copy(n.head).applyMatrix4(tl),st=_c[4].copy(I).invert().multiply(n.skull);T>0&&(L.x-=.09*d*T*ae,st.multiply(_c[5].setFromEuler(nl.set(.1*T,.4*T*ae,.25*T*ae))));let ct=(n,r,i,a=rl)=>{el.compose(r,i,a),t[n].matrixWorld.copy(el).multiply(ol(e)[n])},R=(e,t,n)=>n.copy(l[t]).sub(l[e]);ct(u.pelvis,se,ce);let lt=_c[6].copy(ce).multiply(_c[5].setFromEuler(nl.set(.015*n.sway[1]*(1-y),0,.02*n.sway[0]*(1-y)))),ut=X[13].copy(R(u.pelvis,u.chest,X[14])).applyQuaternion(ce).add(se);if(ct(u.chest,ut,lt,X[14].set(1+.016*oe*(1-y),1+.02*oe*(1-y),1)),tt!==null)for(let n=0;n<c.neck;n++)t[u.neck+n].matrixWorld.copy(tt[n]).multiply(ol(e)[u.neck+n]);else{let e=X[14].copy(R(u.chest,u.neck,X[15])).applyQuaternion(lt).add(ut),t=e.distanceTo(L),n=X[15].set(0,.06,1).normalize().applyQuaternion(lt).multiplyScalar(.36*t).add(e),r=X[16].set(0,.1,-1).normalize().applyQuaternion(st).multiplyScalar(.36*t).add(L),i=(t,i)=>{let a=1-t;return i.copy(e).multiplyScalar(a*a*a).addScaledVector(n,3*a*a*t).addScaledVector(r,3*a*t*t).addScaledVector(L,t*t*t)},a=l[u.head].z-l[u.neck].z;for(let e=0;e<c.neck;e++){let t=(l[u.neck+e].z-l[u.neck].z)/a,n=i(t,X[17]),r=i(Math.min(1,t+.2),X[18]).sub(i(Math.max(0,t-.2),X[19])).normalize(),o=_c[7].copy(lt).slerp(st,t);ct(u.neck+e,n,_c[8].setFromUnitVectors(X[20].set(0,0,1).applyQuaternion(o),r).multiply(o))}}if(ct(u.head,L,st),i.tailJoints!==null)for(let n=0;n<c.tail;n++)t[u.pelvis-1-n].matrixWorld.copy(i.tailJoints[n]).multiply(ol(e)[u.pelvis-1-n]);else{let e=X[14].copy(R(u.pelvis,u.pelvis-1,X[15])).applyQuaternion(ce).add(se),t=_c[7].copy(ce),r=_c[8].copy(i.trunk).invert().multiply(i.tail);for(let a=0;a<c.tail;a++){n.lag[a]=m?p:(n.lag[a]??p)+pc(p-(n.lag[a]??p))*mc(4/(a+1),h);let o=.03*Math.sin(s*(.7+1.4*b)+n.seed*11-a*.6)*(a+1),l=a===0?p:n.lag[a-1];t.multiply(_c[5].setFromEuler(nl.set(.01*a,dc(pc(n.lag[a]-l),-.35,.35)+o*.5+.2*T*ae*.3,0,`YXZ`))),y>0&&t.slerp(_c[9].copy(i.trunk).multiply(_c[5].identity().slerp(r,Math.min(1,.75+.12*a))),y),ct(u.pelvis-1-a,e,t),a<c.tail-1&&e.add(R(u.pelvis-1-a,u.pelvis-2-a,X[15]).applyQuaternion(t))}}n.hooves.forEach((e,n)=>{let o=r.over?.foot;if(n>1&&o!==void 0){let t=X[21].set((n%2?1:-1)*c.front.x,0,c.front.z).applyMatrix4(a.matrixWorld);n===3?e.at.set(t.x+(o.at.x-t.x)*o.out,o.at.y+o.up,t.z+(o.at.z-t.z)*o.out):e.at.set(t.x,a.position.y+2.2*d*f*Math.sin(o.rears)*.4,t.z),Object.assign(e,{yaw:p,swinging:!1,t:1,lift:n===3?Math.min(1,o.up)*.6:.4*Math.min(1,2*o.rears)}),e.at.y-=.13*d*f*e.lift}let s=n<2?c.rear:c.front,{a:l,b:m,sole:h}=cc(s),g=u.legs+3*n,_=X[14].set((n%2?1:-1)*s.x,s.y-d,s.z).applyQuaternion(ce).add(se),v=X[15].copy(e.at);v.y+=.13*d*f*e.lift,v.applyMatrix4(tl);let b=_c[5].setFromEuler(nl.set(.5*e.lift,e.yaw-p,0,`YXZ`));y>0&&(v.lerp(i.feet[n].at,y),b.slerp(i.feet[n].turn,y));let x=X[16].set(0,h,0).applyQuaternion(b).add(v),S=X[17].copy(x).sub(_),C=(l+m)*.995;S.length()>C&&(x.copy(_).addScaledVector(S.normalize(),C),v.copy(x).sub(X[17].set(0,h,0).applyQuaternion(b)));let ee=X[18].set(0,0,n<2?1:-1).applyQuaternion(ce),w=X[19];ao(_,x,l,m,ee,w);let te=X[20].set(0,0,1).applyQuaternion(ce);lo(t[g],_,w,te),lo(t[g+1],w,x,te),t[g+2].matrixWorld.compose(v,b,rl)})}var al=new WeakMap;function ol(e){let t=al.get(e);return t||al.set(e,t=e.bind.map(e=>new G().makeTranslation(-e.x,-e.y,-e.z))),t}var sl=[[0,1],[.46,.84],[.88,.4],[1,-.14],[.76,-.7],[0,-1],[-.76,-.7],[-1,-.14],[-.88,.4],[-.46,.84]],cl=[[0,1],[.62,.86],[1,.22],[.82,-.5],[.4,-1],[-.4,-1],[-.82,-.5],[-1,.22],[-.62,.86]],Z=(e,t=0)=>[e*(1+t),e*(1.06+t*.3),e*(1.04-t*.6)];function ll(e,t,[n,r,i],a,o,s){let c=(e,t,s)=>[n+o*t*a+s,r+t*a,i+e*a],l=[[-.34,.02],[-.44,.42],[-.22,.78],s?[-.05,.7]:[.08,1.12],s?[.12,.52]:[.3,.62],[.36,.28],[.26,0]];for(let n of[1,-1]){let r=e.vertex(c(-.02,.05,n*.09*a),t,[.1,.105,.1],.35),i=e.vertex(c(-.04,.46,n*.05*a),t,[.17,.165,.15],1),o=l.map(([n,r],i)=>e.vertex(c(n,r,0),t,i>1&&i<5?[.33,.31,.27]:[.16,.16,.15],i>1&&i<5?.55:.4));for(let t=0;t<o.length-1;t++){let[a,s]=[o[t],o[t+1]],c=t===0||t===o.length-2?r:i;n>0?e.tri(c,s,a):e.tri(c,a,s)}n>0?(e.tri(r,i,o[1]),e.tri(r,o[5],i)):(e.tri(r,o[1],i),e.tri(r,i,o[5]))}}var ul={hip:1.97,tail:4,neck:2,section:sl,even:0,spine:[[-4.2,-.5,.03,.04],[-3.6,-.52,.09,.11],[-2.95,-.47,.15,.19],[-2.35,-.34,.24,.31],[-1.8,-.15,.37,.46],[-1.25,.03,.58,.68],[-.75,.13,.8,.92],[-.25,.13,.93,1.06],[.3,.03,.96,1.04],[.8,-.13,.86,.9],[1.2,-.29,.66,.72],[1.55,-.44,.45,.53],[1.9,-.55,.33,.4],[2.3,-.62,.26,.31],[2.7,-.64,.22,.26],[2.98,-.62,.2,.22]],at:[.6,1.9,3,4.2,6.6,9.2,11.1,13,15],hinge:[-.61,3],rear:{x:.681,y:1.97,z:-.76,width:.41},front:{x:.59,y:1.48,z:1.18,width:.31},tone:(e,t)=>t===5||t===4||t===6?Z(.4,.12):Z(t===0||t===1||t===9?.15:e%3==1?.2:.29,.02),shank:Z(.23),markInk:5186584,head:{rest:[-.92,2.85,.34],walk:[-.72,3,.16],feed:[-1.42,2.55,.72],up:[-.34,2.95,-.02]},mouth:[-.18,.86],cut(e,{head:t,back:n},r){let i=1+.2*lt(r,`plates`),a=[[t,1]],[o,s]=[-.61,3];e.form([[s-.22,o+0,.18,.2],[s+.06,o+.02,.235,.24],[s+.3,o-.02,.215,.21],[s+.58,o-.1,.15,.15],[s+.8,o-.16,.11,.1],[s+.9,o-.21,.07,.05]],a,(e,t)=>e>3?[.1,.1,.095]:t>2&&t<7?Z(.38,.1):Z(.22),cl),ma(e,t,[.215,o+.08,s+.2],.034),[[-2.5,.5,.05],[-2.05,.66,.05],[-1.6,.86,.06],[-1.1,1.06,.07],[-.55,1.2,.08],[0,1.24,.08],[.55,1.1,.07],[1.02,.88,.06],[1.4,.66,.05],[1.75,.48,.04],[2.1,.36,.03]].forEach(([t,r,a],o)=>{let s=o%2?1:-1,c=_l(ul,t);ll(e,n(t),[s*a,c-.07,t],r*i,s*.2,o===4)});for(let t of[1,-1])for(let[r,i]of[[0,-3.35],[1,-3.8]]){let a=t<0&&r===1,o=a?.42:1;e.horn([[.04*t,-.47,i,.09],[.34*t*o+.02*t,-.33,i-.18*o,.06],[.86*t*o,-.1,i-.5*o,a?.035:.008]],n(i),e=>e===0?[.2,.18,.15]:[.5,.45,.35])}}},dl={places:15,from:-2.18,to:2.18},fl={hip:2.01,tail:4,neck:2,section:sl,even:1,spine:[[-3.95,-.78,.03,.04],[-3.35,-.7,.12,.15],[-2.75,-.52,.22,.29],[-2.15,-.26,.38,.47],[-1.6,-.03,.62,.72],[-1.05,.07,.9,.95],[-.45,.09,1.06,1.1],[.15,.02,1.1,1.12],[.7,-.03,1.02,1.04],[1.15,-.06,.84,.9],[1.5,-.06,.66,.76],[1.75,-.04,.56,.64],[1.98,-.02,.46,.54]],at:[.6,1.7,2.7,3.7,5.4,8.4,10,11,12],hinge:[.03,1.94],rear:{x:.74,y:2.01,z:-1.11,width:.45},front:{x:.71,y:1.92,z:.96,width:.43},tone:(e,t)=>t>3&&t<7?Z(.42,.14):e%2==0&&e>1&&e<11?Z(t===3||t===7?.2:.075):Z(t===3||t===7?.32:.26,.04),shank:Z(.24,.03),markInk:5909527,head:{rest:[-.62,1.92,.3],walk:[-.42,2,.16],feed:[-.98,2.16,.5],up:[-.08,1.98,-.06]},mouth:[-.6,1.72],cut(e,{head:t},n){let r=[[t,1]],i=1+.2*lt(n,`frill`),a=lt(n,`horns`),[o,s]=[.03,1.94];e.form([[s-.3,o+.02,.44,.48],[s+.1,o+.02,.58,.56],[s+.52,o-.06,.52,.5],[s+.86,o-.18,.36,.4],[s+1.26,o-.32,.26,.34],[s+1.56,o-.42,.17,.27],[s+1.78,o-.6,.06,.13]],r,(e,t)=>e>4?[.085,.08,.075]:t>2&&t<7?Z(.34,.12):e===1||e===3?Z(.085):Z(.25,.03),cl);for(let t of[1,-1])e.horn([[.5*t,o-.3,s+.22,.13],[.74*t,o-.5,s+.1,.06],[.84*t,o-.64,s+.02,.012]],r,()=>Z(.3,.1),5);ma(e,t,[.475,o+.03,s+.64],.058);let{places:c,from:l,to:u}=dl,d=(e,t,n=0)=>{let r=t>.6?t*i:t,a=l+(u-l)*e/(c-1),[d,f]=[Math.sin(a),Math.cos(a)];return[1.1*d*r,o+.3+1.2*f*r,s-.2-.86*f*r-.34*Math.abs(d)*r+.34*(1-r)+n]},f=(t,n,i,a=()=>0)=>Array.from({length:c},(o,s)=>e.vertex(d(s,t(s),n),r,i(s),a(s))),p=e=>+(e===3||e===4||e===10||e===11),m=f(()=>.42,.02,()=>Z(.1)),h=f(()=>.76,0,e=>p(e)?[.2,.16,.12]:e%2?Z(.085):Z(.27),p),g=f(e=>e===11?.8:.98,0,()=>Z(.1)),_=f(e=>e===11?.78:.96,-.09,()=>Z(.1)),v=f(()=>.4,-.22,()=>Z(.12));for(let t=0;t<c-1;t++){for(let[n,r]of[[m,h],[h,g],[g,_],[_,v]])e.tri(n[t],r[t],n[t+1]),e.tri(n[t+1],r[t],r[t+1]);if(t!==11&&t!==10){let n=e.vertex(d(t+.5,1.13,-.05),r,Z(.42,.2),-1);e.tri(g[t],n,g[t+1]),e.tri(_[t+1],n,_[t])}}let y=e=>e===0?[.18,.165,.14]:e===1?[.36,.33,.26]:[.56,.51,.4],b=e=>e.map(([e,t,n,r])=>[e*(1+.1*a),o+.32+(t-o-.32)*(1+.24*a),s+.42+(n-s-.42)*(1+.17*a),r*(1+.14*a)]);e.horn(b([[.36,o+.32,s+.42,.19],[.47,o+.55,s+.8,.145],[.6,o+.86,s+1.2,.1],[.7,o+1.3,s+1.56,.012]]),r,y,6),e.horn(b(a?[[-.36,o+.32,s+.42,.19],[-.47,o+.55,s+.8,.145],[-.6,o+.86,s+1.2,.1],[-.7,o+1.3,s+1.56,.012]]:[[-.36,o+.32,s+.42,.19],[-.47,o+.55,s+.8,.145],[-.55,o+.74,s+1.06,.115],[-.56,o+.8,s+1.12,.05]]),r,y,6),e.horn([[0,o+.02,s+1.14,.15],[0,o+.26,s+1.26,.09],[0,o+.44,s+1.27,.015]],r,y,5)}},pl=[.8,.7,.6,.52,.45,.4,.36,.33,.31,.29,.28],ml=[1.1,.9,.74,.6,.48,.38,.29,.21,.145,.08,.02],hl={rump:-3.12,tail:.88,withers:2.41,neck:.93},gl={hip:3.67,tail:11,neck:11,jointed:!0,section:sl,even:0,spine:[...ml.map((e,t)=>[hl.rump-hl.tail*t,0,e*.92,e]).reverse(),[-2.55,.05,1.36,1.5],[-1.75,.02,1.6,1.84],[-.9,-.07,1.7,1.94],[0,-.18,1.7,1.86],[.85,-.24,1.54,1.62],[1.6,-.22,1.28,1.3],...pl.map((e,t)=>[hl.withers+hl.neck*t,0,e*.86,e])],at:[...ml.map((e,t)=>t),12.6,15.4,...pl.map((e,t)=>17+t),27],hinge:[0,hl.withers+hl.neck*10],rear:{x:1.08,y:3.67,z:-1.95,width:.74},front:{x:.942,y:3.24,z:1.88,width:.62},tone:(e,t)=>t>3&&t<7?Z(.31,.08):Z(t<2||t===9?.14:e%4==1?.18:.27,.02),shank:Z(.22),markInk:2832956,head:{rest:[0,0,0],walk:[0,0,0],feed:[0,0,0],up:[0,0,0]},mouth:[-.18,1.28],cut(e,{head:t,back:n}){let r=[[t,1]],i=hl.withers+hl.neck*10;e.form([[i-.3,0,.26,.28],[i+.1,.02,.42,.42],[i+.45,0,.38,.38],[i+.8,-.1,.27,.25],[i+1.15,-.14,.29,.21],[i+1.32,-.18,.2,.12]],r,(e,t)=>t>2&&t<7?Z(.36,.1):Z(e>3?.13:.22),cl),ma(e,t,[.4,.1,i+.34],.06),e.blade(r,[.22,-.3,i+1],[.3,-1,i+1.06],[.03,0,.04],[.1,.12,.085]);for(let t=0;t<9;t++){let r=-2.6+.62*t,i=_l(gl,r);e.blade(n(r),[0,i-.06,r+.12],[0,i+.2,r-.2],[.05,0,.1],Z(.1))}}};function _l({spine:e},t){for(let n=1;n<e.length;n++)if(t<=e[n][0]){let[r,i]=[e[n-1],e[n]],a=(t-r[0])/(i[0]-r[0]);return r[1]+r[3]+(i[1]+i[3]-r[1]-r[3])*a}return 0}var eu=`
${ft}
// R257. paint: the coat the player gave it by day (its a: it has one). In the fog it is one more dark wet hide; where a
// light falls on it, or it stands within a few metres of you, his colour is there under the wet, its darks kept dark.
void wetHide(vec3 base, vec4 paint, float film, vec3 n, vec3 world, vec3 eye, float r, float scale,
             out vec3 c, out vec3 glow, out vec2 spot, out float colour, out float light, out vec3 bounce, out float torch){
  float facing=clamp(dot(-eye,n),0.,1.);
  float sky=max(0.,n.y);
  float side=1.-facing;
  vec3 shine;
  illuminate(world,n,eye,r,0.,4,0.,light,bounce,shine,glow,spot);
  // Grain is locked to the moving piece. A narrow sky reflection breaks
  // on the upper edges. The underside has only the torch to show it.
  float grain=mix(.71+.47*scale,1.,smoothstep(3.,11.,r));
  colour=smoothstep(.06,.59,light+length(bounce));
  torch=exp(-dot(spot,spot)*dp.eye.spread*mix(.12,1.,smoothstep(0.,max(.001,dp.eye.widens),r)))*(1.-smoothstep(2.,dp.eye.by,r));
  float near=1.-smoothstep(3.5,9.,r);
  float known=paint.a*max(smoothstep(.09,.5,light+length(bounce)),.9*near);
  float value=luma(base);
  // R381: a lamp held on it (dp.eye turned up, storm.ts) finds the coat itself under the wet.
  float held=torch*smoothstep(.8,1.8,dp.eye.power);
  vec3 his=mix(vec3(luma(paint.rgb)),paint.rgb,.78+.22*held)*(.03+1.4*value)*(1.-.3*smoothstep(.35,1.1,light+luma(bounce)));
  base=mix(mix(vec3(value),base,.19+.81*colour),his,known);
  c=base*(light+bounce+(.165+.27*sky)*skylight)*grain;
  // A few steps off, the eyes have got used to the dark.
  c+=his*known*near*(.1+.1*facing)*grain;
  vec3 wet=wetSheen(world,n,eye,torch,scale);
  // Water on a painted coat is seen through to the coat, and keeps its own colour: tinted, it would be metal.
  wet*=1.-(.5+.38*held)*known;
  if(dp.interior){
    vec3 cameraN=mat3(viewMatrix)*n;
    float red=max(0.,dot(cameraN,vec3(-.93,.32,-.13)));
    wet+=vec3(.71,.126,.039)*pow(red,3.)*(.31+.83*side);
    wet+=vec3(.19,.23,.26)*pow(max(0.,dot(cameraN,vec3(.88,.41,.18))),4.);
  }
  c+=wet*film*grain*grain;
}
vec3 overAir(vec3 c, vec3 glow, vec2 spot, vec3 eye, float r, float colour){
  // 13 to 25 m in the night's common air (storm.ts). Where that is open one sees farther (FirstPersonView.over), and a body out there is a dark shape before the sky:
  // held to 25 m it had the sky's own colour from there on, and a tyrannosaurus going by at 30 m was a pale place between black trees (R371, 158).
  float f=smoothstep(dp.fog.near+5.,dp.fog.far-1.,r);
  vec3 air=horizon(eye,time)+dp.fog.colour;
  // Beyond the beam the water film loses its fine reflections first.
  c*=1.-.27*smoothstep(10.,19.,r)*(1.-colour);
  // And out there, where the air is open, nothing of the sky's light on its back is made out: it is black before it (R374, 179: its back was as pale as the mist it went by in).
  c*=1.-.6*smoothstep(18.,27.,r)*smoothstep(27.,36.,dp.fog.far)*(1.-colour);
  return mix((c+glow)*vignette(spot),air,f*f*f);
}
`,tu={hide:{ink:`(.25 + y*.35)*mix(vec3(y),paint.rgb,.29)`,coat:``,film:`1.`,grain:`mix(texture2D(scales,st*2.6).r,texture2D(scales,st*.61).r,smoothstep(.9,2.2,r))`},cloth:{ink:`(.2 + y*.42)*mix(vec3(y),paint.rgb,.55)*vec3(.9,.98,1.05)`,coat:`coat=vec4(paint.rgb,.8);`,film:`.3`,grain:`.95`},blood:{ink:`(.5 + .6*y)*vec3(.5,.2,.19)`,coat:`coat=vec4(.46,.035,.03,1.);`,film:`.22`,grain:`.6+.4*texture2D(scales,st*.17).r`}};function nu(e=`hide`){let t=tu[e],n=pt(`breach`),r=Object.values(he).map(e=>new tr(e).convertLinearToSRGB()),i=new U({side:2,uniforms:{...n.lightUniforms,scales:{value:n.maps.scales},swatches:{value:r}},vertexShader:`
      attribute vec4 paint, pelt;
      varying vec3 world, norm, skin;
      varying vec4 ink, coat, wear;
      uniform vec3 swatches[6];
      ${A}
      void main(){
        mat4 part = modelMatrix;
        #ifdef USE_INSTANCING
        part *= instanceMatrix;
        #endif
        world = (part * vec4(position, 1.)).xyz;
        // Both the neck and the articulated links stretch along their axes.
        mat3 axes=mat3(part);
        vec3 size2=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
        norm=normalize(axes*(normal/max(size2,vec3(.000001))));
        skin = position;
        ink = paint;
        if(paint.w<89.) {
          float y = dot(paint.rgb,vec3(.26,.61,.13));
          ink.rgb = ${t.ink};
          if (paint.w==8.) ink.rgb=vec3(.23,.19,.11);
        }
        // A coat of one tin or of two (R278), by the number the day and the kit's own night lay it by.
        float number=uv.x>=${fe}. ? uv.x-${fe}. : uv.x-100.;
        float tin=number>=0. ? wornTin(number,wornOver(normal,pelt)) : -1.;
        coat=vec4(0.);
        if(tin>=0. && (ink.w==90. || ink.w<8. || ink.w==26. || ink.w==27.)) coat=vec4(swatches[int(tin+.5)],1.);
        wear=pelt;
        ${t.coat}
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,fragmentShader:`
      ${eu}
      varying vec3 world, norm, skin;
      varying vec4 ink, coat, wear;
      uniform sampler2D scales;
      ${P}
      ${de}
      void main(){
        vec3 ray=world-cameraPosition;
        float r=length(ray);
        if(r>=dp.fog.far) discard;
        vec3 eye=ray/r;
        vec3 n=normalize(gl_FrontFacing?norm:-norm);
        int tissue=int(ink.w+.5);
        vec2 st=(skin.zy+skin.x*vec2(.75,.28));
        vec3 c, glow, bounce;
        vec2 spot;
        float colour, light, torch;
        float grainAt=${t.grain};
        // What an animal of its own was born with lies on these cuts by the facet (markings.ts), as by day.
        int worn=int(wear.w+.5);
        vec3 own=ink.rgb;
        vec4 his=coat;
        vec4 bare=peltSkin(worn);
        if(bare.a>0.) { own=.42*bare.rgb; his.a=0.; }
        else if(worn>0 && worn<${j.throat}) own*=mix(1.2,.2,peltMark(wear.xyz,worn));
        wetHide(own,his,tissue==92?.21:${t.film},n,world,eye,r,grainAt,c,glow,spot,colour,light,bounce,torch);
        if(tissue==91) c*=.44;
        else if(tissue==92) c=ink.rgb*(.3+.3*torch*(1.-smoothstep(2.5,5.,r))+.3*light+.41*bounce);
        else if(tissue==93 || tissue==94) c=ink.rgb*clamp(.08+torch*1.3+light+length(bounce)*.6,0.,1.);
        else if(tissue==95) c=ink.rgb*(.52+light+.4*bounce);
        else if(tissue==96) {
          // Darker the farther in, and wet: spit on every edge that faces him.
          float in_=smoothstep(.02,.5,skin.z);
          c=ink.rgb*mix(.3,1.12,in_)*(.05+.3*torch*(.2+.8*pow(clamp(dot(-eye,n),0.,1.),2.))+.7*light+.4*bounce)*(.92+.14*grainAt)
            +vec3(.8,.72,.66)*in_*(.34*torch*pow(clamp(dot(-eye,n),0.,1.),14.)+.1*pow(max(0.,n.y),3.));
        }
        if(worn==${j.shines}) c+=shineOf(wear.y/max(length(wear.xy),.001),grainAt,r);
        gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),${B.lives.toFixed(2)});
      }`});return Object.assign(i.defaultAttributeValues,{pelt:[0,0,0,0]}),i}var ru=`#bea77b`,iu=`#394343`,au=`#68746e`;function ou(e,t,n,r){for(let i=0;i<t.length;i++){let a=(i+1)%t.length;e.quad(r(i),t[i],n[i],n[a],t[a])}}function su(e,t,n,r){for(let i=0;i<t.length;i++)e.tri(r,t[i],t[(i+1)%t.length],n)}function cu(e,t,n,r){let i=n?`#726655`:r?`#685345`:`#465458`,a=n?-1:1;for(let n of[-1,1]){let r=t.map(([e,t,r,i])=>{let o=(a,o)=>[n*a*t,r+(i-r)*o,e],s=(i,o)=>[n*i*t,r+a*o,e];if(e<0)return[o(0,1),o(.61,.93),o(.94,.69),o(1,.4),o(.86,.19),o(.61,.06),o(.32,.012),o(0,e>-.06?.12:0)];let c=e<.2?.087:e>.54?-.006:.029;return[o(0,1),o(.61,.93),o(.94,.69),o(1,.23),o(.95,0),s(.73,-.009),s(.54,.004),s(0,c)]});for(let t=1;t<r.length;t++){let n=r[t-1],a=r[t],o=a[0][2];for(let t=0;t<n.length-1;t++){e.surface=90;let r=t===0?iu:t<3?i:o<0?`#62544a`:`#50362f`;t>=4&&o>0&&o<.61&&(e.surface=96,r=o<.2?`#240c11`:t===4?`#68272a`:t===5?`#9e4341`:o>.56?`#853237`:`#4e171e`),e.quad(r,n[t],a[t],a[t+1],n[t+1])}}e.surface=90;let o=r[0],s=r[r.length-1],c=[0,(o[0][1]+o[7][1])/2,o[0][2]-.034];for(let t=0;t<o.length-1;t++)e.tri(t>=4?`#62544a`:iu,o[t],o[t+1],c),t>0&&t<4&&e.tri(iu,s[0],s[t],s[t+1]),t>4&&e.tri(`#422b28`,s[4],s[t],s[t+1]);e.tri(`#454341`,s[0],s[4],s[7])}}function lu(e,t,n,r,i,a,o,s){e.surface=92;let c=k(4,(e,o)=>[t+a*e,n-.012*Math.sign(i),r+a*1.32*o]),l=k(4,(e,c)=>[t*(1-.15*o)+a*.69*e,n+i*(s?.4+.14*c:.43),r+a*.83*c-.003]),u=[t*(1-o),n+i,r-(.13+o)*Math.abs(i)];for(let t=0;t<4;t++){let n=(t+1)%4;e.wash(`#806043`,ru,c[t],c[n],l[n],l[t]),s||e.tri(t<2?`#e3cd9d`:`#c0a37a`,l[t],l[n],u)}s&&e.quad(`#dbc08a`,l[0],l[1],l[2],l[3]),i<0&&r>.54&&(e.surface=96,ou(e,k(4,(e,i)=>[t+1.6*a*e,n+.012,r+2*a*i]),k(4,(e,i)=>[t+.81*a*e,n-.013-.003*i,r+1.06*a*i-.002]),e=>e===0||e===3?`#a64345`:`#62232a`))}function uu(e,t,n,r){let i=n?[43,58,36,52,49,37,68,44]:[41,57,65,48,69,45,73,46,60],a=[.17,.29,.13,.19,.32,.16,.27,.2,.34],o=r?1.23:1;for(let r of[-1,1])i.forEach((i,s)=>{let c=(n?.243:.215)+s*.04+.002*r*(s%3),l=t.findIndex(e=>e[0]>=c),u=t[l-1],d=t[l],f=(c-u[0])/(d[0]-u[0]),p=r*(n?.77:.68)*(u[1]+(d[1]-u[1])*f),m=u[2]+(d[2]-u[2])*f,h=s===(r>0?4:1)+Number(n);lu(e,p,m,c,(n?1:-1)*.001*i*o,o*(.005+i*14e-5),a[s],h)}),n?(lu(e,r*.041,-.104,.546,.055*o,.014,.21,!1),lu(e,r*.016,-.096,.554,.038*o,.011,.1,r>0)):(lu(e,r*.049*o,-.102,.545,(r>0?-.055:-.062)*o,.014,.24,!1),lu(e,r*.018,-.096,.557,(r>0?-.048:-.041)*o,.014,.13,!1))}function du(e,t){e.surface=96;let n=[[.178,.104,-.107,-.061,.04],[.236,.091,-.112,-.086,.029],[.301,.083,-.109,-.097,.038],[.366,.075,-.114,-.094,.031],[.422,.072,-.119,-.108,.024],[.476,.068,-.123,-.109,.018],[.514,.064,-.117,-.116,.015]];for(let r of[-1,1])n.forEach(([n,i,a,o,s],c)=>{let l=r*i*(t?1.1:1),u=[l,a+.022,n],d=[l*.68,a,n+s*.58],f=[l*.24,o-.008,n+s+r*.004],p=[0,o,n+s];for(let t of[!1,!0]){let n=t?.026:-.021,r=[d[0],a+.03,d[2]+n],i=[f[0],o+.023,f[2]+n],s=[0,o+.026,p[2]+n],l=t?c<2?`#551927`:c<5?`#772331`:`#8c3038`:`#3a0e1a`;e.tri(l,u,d,r),e.quad(l,d,f,i,r),e.quad(t?`#551822`:l,f,p,s,i)}})}function fu(e,t){e.surface=96;let n=[[.029,.106,-.107,.006],[.129,.087,-.078,.009],[.205,.074,-.064,.01],[.288,.061,-.072,.009],[.382,.053,-.087,.007],[.441,.048,-.07,.005],[.481,.031,-.079,.004],[.498,.013,-.106,.003]];for(let r of[-1,1]){let i=n.map(([e,n,i,a])=>{let o=.006*Math.sin(16*e),s=(a,s)=>[o+r*n*a*(t?1.15:1),i-s,e];return[s(0,a),s(.14,0),s(.61,.005),s(1,.023),s(.88,.065)]}),a=[`#230911`,`#4e1723`,`#872835`,`#a03940`,`#ab3e46`,`#bb4e4e`,`#a33e42`];for(let t=1;t<i.length;t++){let n=i[t-1],r=i[t],o=a[t-1];for(let i=0;i<4;i++){let a=i===0||i===3?t<3?`#330e18`:`#65222b`:o;e.quad(a,n[i],r[i],r[i+1],n[i+1])}}let o=i.at(-1);for(let t=0;t<4;t++)e.tri(`#8c3036`,o[t],o[t+1],[.006,-.137,.499])}}function pu(e,t,n,r){let i=n?[.61,.39,.18,-.04,-.22]:[.28,.51,.73,.93,1.12],a=(n?.108:.126)+(r?.015:0),o=[`#2d0a11`,`#601824`,`#812634`,`#b64d51`,`#865341`,`#653532`,`#53423d`],s=[.265,.257,.235,.214,.206].map((e,n)=>{let r=i[n],o=(e,n)=>[t*(a+e),-n*Math.sin(r),n*Math.cos(r)];return[o(-.032,.066),o(-.016,.137),o(.007,e-.046),o(-.004,e-.018),o(.003,e),o(.018,e-.008),o(.014,e-.036),o(.037,.109)]});for(let t=1;t<s.length;t++){let n=s[t-1],r=s[t];for(let t=0;t<o.length;t++)e.surface=t<4?96:90,e.quad(o[t],n[t],r[t],r[t+1],n[t+1])}}function mu(e,t){let n=(e,n,r,i)=>k(12,(a,o)=>[(t?1.1:1)*e*a,r+n*o*(1-.52*a*a)+.004*a,i+n*o*.67-.011*o*o]),r=n(.146,.074,-.114,.105),i=n(.113,.059,-.119,.141),a=n(.072,.033,-.115,.127),o=n(.048,.016,-.116,.086);e.surface=96,ou(e,r,i,e=>e===0||e===11?`#5d1922`:`#46151b`),ou(e,i,a,e=>e===2||e===9?`#782332`:`#511420`),ou(e,a,o,()=>`#18060b`),su(e,o,[0,-.113,.041],`#040103`)}function hu(e,t,n){e.at([t*.181,.055,.158],t*1.06,n,[t,1,1])}function gu(e,t,n,r){return k(12,(i,a)=>[e*i,t*a*(1-.32*i*i)+.011*i-.004*a*a,n-r*i*i])}function _u(e,t,n){hu(e,t,()=>{let t=e=>e<3||e>=9,r=gu(.107,.084,-.007,.025),i=gu(.082,.055,.023,.02),a=gu(.068,.042,.047,.025),o=gu(.057,.031,.044,.022),s=gu(.052,.027,.036,.016);e.surface=90,ou(e,r,i,e=>t(e)?`#2b3032`:n?`#5d4939`:`#414d4e`);let c=n?`#72513e`:`#5f6968`,l=n?`#81674f`:`#6a7469`;ou(e,i,a,e=>t(e)?c:l),ou(e,a,o,e=>t(e)?`#342d28`:`#887960`),e.surface=91,ou(e,o,s,()=>`#1c1110`);let u=k(12,(e,t)=>[.034*e,.022*t-.003+.003*e,.045-.005*e*e]),d=k(12,(e,t)=>[.0076*e*Math.abs(e),.021*t-.003,.049-.003*t*t]);e.surface=93,ou(e,s,u,e=>t(e)?`#52280f`:`#844116`);let f=[`#794218`,`#9b5a1c`,`#c88925`,`#e6a936`,`#ffcd5a`,`#ce8022`,`#f4b139`,`#f0a931`,`#dea22f`,`#b6701c`,`#965318`,`#6c3710`];ou(e,u,d,e=>f[e]),e.surface=91,su(e,d,[0,-.002,.05],`#080603`),e.surface=94,su(e,k(5,(e,t)=>[-.008+.006*e,.006+.005*t-.002*e,.05+.001*e]),[-.008,.006,.052],`#fffef3`)}),e.surface=90,O(e,[[-.145,.093,.017,.016,t*.147],[-.016,.131,.07,.055,t*.151],[.122,.13,.079,.051,t*.17],[.187,.112,.057,.034,t*.183],[.299,.042,.014,.014,t*.111]],(e,t)=>t===3||t===4?`#242528`:n?`#735039`:au,7),O(e,[[-.123,-.019,.031,.028,t*.169],[-.009,-.044,.055,.049,t*.19],[.102,-.015,.045,.032,t*.191],[.219,.006,.021,.017,t*.164],[.301,.006,.012,.006,t*.127]],(e,t)=>t===0||t===5?n?`#79614c`:`#57605f`:n?`#5f4a3c`:`#435156`,6)}function ed(e,t,n,r){e.surface=90,e.lathe(e=>e===0||e===5?`#364042`:r?`#594239`:`#4a5657`,[[-.098,.043,.061,n*.164,-.029],[-.012,.061,.128,n*.18,-.045],[.078,.062,.11,n*.171,-.018],[.135,.039,.062,n*.151,.032]],6,!1),r||(t.surface=90,O(t,[[-.151,-.106,.023,.028,n*.117],[-.035,-.115,.067,.099,n*.157],[.07,-.129,.055,.101,n*.151],[.254,-.152,.012,.019,n*.108]],(e,t)=>t===0||t===5?`#424948`:t===2||t===3?`#786856`:`#59554c`,6))}function td(e){let t=new F(e);for(let e of[-1,1])hu(t,e,()=>{let e=gu(.068,.042,.046,.025),n=gu(.045,.028,.054,.012),r=gu(.04,.003,.057,.009);t.surface=90,ou(t,e,n,e=>e<3||e>=9?`#575f58`:`#726857`),ou(t,n,r,e=>e<3||e>=9?au:`#4b5048`),t.surface=91,su(t,r,[0,-.003,.059],`#140e0a`)});let n=t.finish();return n.name=`lids`,n.visible=!1,n}function nd(e,t=!1,n=!1,r){let i=1+.85*lt(r,`crest`),a=1+.3*lt(r,`frill`),o=lt(r,`frill`),s=new F(e),c=new F(e),l=t?[[-.271,.112,-.139,.082],[-.187,.187,-.184,.148],[-.058,.227,-.181,.207],[.117,.208,-.149,.179],[.248,.173,-.112,.136],[.34,.15,-.105,.121],[.495,.14,-.108,.129],[.568,.126,-.105,.102],[.609,.098,-.075,.065],[.616,.078,-.069,.019]]:[[-.264,.093,-.124,.051],[-.158,.176,-.178,.143],[-.032,.211,-.154,.19],[.118,.21,-.125,.169],[.239,.159,-.102,.108],[.353,.132,-.098,.082],[.478,.128,-.114,.086],[.556,.113,-.105,.073],[.602,.083,-.08,.039],[.615,.047,-.047,.015]],u=t?[[-.108,.172,-.064,-.214],[.053,.204,-.078,-.267],[.188,.164,-.111,-.262],[.282,.14,-.103,-.222],[.462,.126,-.103,-.217],[.542,.109,-.106,-.201],[.582,.074,-.097,-.183]]:[[-.105,.149,-.067,-.177],[.067,.183,-.109,-.228],[.196,.135,-.096,-.213],[.312,.124,-.096,-.181],[.462,.109,-.111,-.191],[.538,.099,-.103,-.177],[.575,.063,-.084,-.144]];cu(s,l,!1,t),cu(c,u,!0,t),uu(s,l,!1,t),uu(c,u,!0,t),mu(s,t),du(s,t),fu(c,t);for(let e of[-1,1])pu(s,e,!1,t),pu(c,e,!0,t),ed(s,c,e,t),_u(s,e,t),O(s,[[.206,.065,.036,.028,e*.115],[.337,.055,.018,.021,e*.096],[.509,.069,.022,.02,e*.075],[.571,.049,.013,.01,e*.079]],au,6),s.surface=91,O(s,[[.468,.031,.004,.003,e*.122],[.526,.03,.012,.021,e*.12],[.571,.019,.01,.012,e*.103]],`#090e11`,6),t&&(s.surface=c.surface=90,O(s,[[.137,.019,.031,.032,e*.14],[.249,.063,.027,.046,e*.139],[.364,.089,.025,.034,e*.124],[.538,.08,.023,.03,e*.104]],`#605448`,6),O(s,[[.479,.056,.022,.022,e*.123],[.535,.053,.018,.026,e*.133],[.579,.046,.012,.017,e*.12]],`#161820`,6),O(c,[[-.145,-.123,.021,.052,e*.115],[.018,-.154,.047,.113,e*.173],[.116,-.182,.021,.064,e*.181],[.321,-.176,.007,.012,e*.134]],`#675444`,6));if(s.surface=90,!t&&!n)for(let e=-1;e<=1;e++){let t=.063*e;O(s,[[-.398+.08*Math.abs(e),.069,.003,.006,t*1.5],[-.213,.196,.033,.041,t],[-.04,.18,.037,.049,t],[.113,.142,.023,.022,t*.68]],e===0?`#83352a`:`#412528`,5)}if(n)for(let e of[-1,1]){O(s,[[-.232-.07*(i-1),.176+.09*(i-1),.01,.012*i,(.062+.035*(i-1))*e],[-.068,.201+.06*(i-1),.021,.072*i,(.058+.03*(i-1))*e],[.083,.177+.05*(i-1),.021,.078*i,(.052+.02*(i-1))*e],[.301,.074,.011,.018,.043*e]],`#884127`,6);for(let t=0;t<5;t++){let n=[(.27-.022*t)*(a+.5*o)*e,(.055-.088*t)*a+.05*o,(-.475-.035*t)*(1-.18*o)];s.tri(t%2?`#512324`:`#823029`,[e*.19,.066-.053*t,.03],n,[n[0]-.03*e,n[1]-.122,n[2]+.05]),s.tri(`#461d20`,[e*.19,.066-.053*t,.03],[n[0]-.03*e,n[1]-.122,n[2]+.05],[e*.145,-.172,-.23])}}let d=s.finish(),f=c.finish();r?.markings.length&&rd(d,r),d.add(f);let p=td(e);return d.add(p),{head:d,jaw:f,lids:p}}function rd(e,t){let n=e.geometry.getAttribute(`paint`),r=e.geometry.getAttribute(`position`),i=new Float32Array(n.count*4);for(let e=0;e<n.count;e+=3){if(n.getW(e)!==90)continue;let a=(r.getZ(e)+r.getZ(e+1)+r.getZ(e+2))/3,o=t.markings.find(e=>e.n===2||e.what===`mask`&&Math.abs(a-.17)<.12);if(o)for(let t=e;t<e+3;t++)i.set([r.getX(t)/.21,r.getY(t)/.2,6+r.getZ(t)/.24,o.what===`mask`?j.dark:ue(o.what)],4*t)}e.geometry.setAttribute(`pelt`,new dr(i,4))}var id=new W(0,3.26,0),ad=new W(0,1.27,2.78),od={eye:[.8,.42,.72],mouth:[0,-.3,2.35]},sd={turn:.6,low:.5};function cd(e,t,n){let r=n?{...t,traits:n}:t,i=e.getObjectByName(`skull`),a=i.children[0],o=i.parent,s=o.parent,c=o.children.find(e=>e!==i),{head:l,jaw:u}=nd(t,!0,!1,n),d=new F(r);d.surface=90;let f=`#493632`,p=`#302e32`;O(d,[[-2.49,3.19,.56,.62],[-1.68,3.26,.92,1.08],[-.81,3.37,1.15,1.33],[.08,3.29,1.244,1.49],[.76,3.315,1.22,1.47],[1.29,3.37,1.154,1.38],[1.69,3.54,.99,1.23],[1.94,3.76,.88,1.09],[2.49,4.11,.858,1.034],[2.86,4.29,.761,.963],[3.22,4.42,.574,.714]],(e,t)=>t>=4&&t<=7?`#605048`:t===0||t===11?p:e===6||e===2?`#392f2d`:f,12);for(let e of[-1,1]){for(let t=0;t<2;t++){let n=2.18-.54*t;d.tri(`#23232a`,[.2*e,5.19-.204*t,n],[.461*e,5.12-.216*t,n-.35],[(1+.163*t)*e,3.81-.264*t,n-.18])}O(d,[[1.76,3.45,.054,.03,.859*e],[2.24,3.59,.149,.07,.795*e],[2.57,3.896,.12,.1,.765*e],[2.94,4.14,.04,.069,.62*e]],`#56423b`,7),d.lathe(f,[[2.473,.083,.142,1.057*e,1.38],[2.747,.176,.178,1.011*e,1.431],[3.36,.202,.217,.958*e,1.34]],7),O(d,[[1.31,2.579,.082,.103,1.01*e],[1.65,2.619,.127,.15,.966*e],[1.979,2.541,.078,.087,.817*e]],p,6);for(let t of[-.065,.065])d.lathe(`#25252a`,[[2.218,.011,.01,.78*e+t,1.98],[2.371,.046,.081,.836*e+t,2.13],[2.62,.062,.066,.801*e+t,1.936]],5)}let m=new F(r);if(n){R(r,`tyrannosaurus`,{head:m,neck:d,trunk:d,tail:new F(r)});let e=lt(n,`horns`);e&&st(m,{...L.tyrannosaurus,great:.62},e),ot(d,ct(n),3.3,1.2,2.7)}let h=d.finish();n&&pe(n,ge.tyrannosaurus,[{mesh:h,where:`trunk`,from:0}]);let g=m.vertexCount?m.finish():null;g&&h.add(g);let _=new er(c.geometry,r.stock),v=new en,y=new W,b=new W,x=new H;e.add(v),v.add(h),h.add(l,_);let[S,C,ee]=[new G,new W,new W],[w,te,ne]=[new W,new W,new W],[re,ie,T]=[new H,new H,new W],ae=new G;function oe(t){e.updateWorldMatrix(!0,!1),S.copy(e.matrixWorld).multiply(ae.compose(v.position,v.quaternion,v.scale)).invert(),ne.set(t.nose.x,t.nose.y,t.nose.z).normalize(),te.set(t.crown.x,t.crown.y,t.crown.z),w.crossVectors(te,ne).normalize(),te.crossVectors(ne,w),T.setFromMatrixScale(e.matrixWorld);let[n,r,i]=t.mouth===!0?od.mouth:[t.side*od.eye[0],od.eye[1],od.eye[2]];ee.set(t.eye.x,t.eye.y,t.eye.z).addScaledVector(w,-n*T.x).addScaledVector(te,-r*T.y).addScaledVector(ne,-i*T.z),C.copy(ee).applyMatrix4(S).sub(id),ie.setFromUnitVectors(ee.copy(ad).normalize(),w.copy(C).normalize()),re.setFromRotationMatrix(ae.makeBasis(w.crossVectors(te,ne),te,ne)).premultiply(new H().setFromRotationMatrix(ae.extractRotation(S))),h.quaternion.copy(ie),h.position.copy(id).sub(ee.copy(id).applyQuaternion(ie)),ie.invert(),l.position.copy(C.applyQuaternion(ie)).add(id),l.quaternion.copy(re).premultiply(ie)}return l.scale.set(4.13,4.78,3.99).multiply(i.scale),l.rotation.order=i.rotation.order,(t,n,r,d,f,p=!1)=>{o.visible=!1,v.scale.copy(s.scale),v.quaternion.copy(s.quaternion),v.position.copy(s.position),h.position.copy(o.position),h.quaternion.copy(o.quaternion),_.position.copy(c.position),_.quaternion.copy(c.quaternion),l.position.copy(i.position),l.quaternion.copy(i.quaternion);let m=t.clip===`idle`||t.clip===`walk`||t.clip===`warn`||t.clip===`run`;if(m&&!(f!==void 0&&f>=0)&&!p&&r>.48){let e=Math.sin(1.31*n+d),t=f===void 0?1:z(-f/.32);l.position.y-=(.44+o.position.y)*t,l.rotation.x=gn.lerp(i.rotation.x,.197-o.rotation.x+.008*e,t),l.rotation.y*=1-.46*t}let S=m&&!p?.025:Math.max(.02,a.rotation.x-.16);if(t.over!==void 0&&t.over.foot===void 0?(oe(t.over),S=t.over.gape):t.over!==void 0&&(l.rotation.x+=sd.turn,l.position.y-=sd.low,S=t.over.gape),f!==void 0){let e=z((f+.29)/.255),t=z((f-.385)/.218),r=z((f-.96)/.14)-z((f-1.144)/.151);S=.005+.535*e-.385*t+.266*r-.126*z((f-1.21)/.19),f>2.65&&(S+=(.085+.07*Math.cos(n*2.52))*z((f-2.65)/.54))}if(u.rotation.x=S,f!==void 0&&f>2.45||f===void 0&&t.clip===`eat`){u.updateWorldMatrix(!0,!1);let t=e.matrixWorld.elements[13],n=Math.min(y.set(0,-.201,.542).applyMatrix4(u.matrixWorld).y,y.set(0,-.183,.582).applyMatrix4(u.matrixWorld).y);n<t+.02&&(h.getWorldQuaternion(x),b.set(0,t+.02-n,0).applyQuaternion(x.invert()),l.position.addScaledVector(b,1/Math.max(.001,e.scale.y)))}g&&(g.position.copy(l.position),g.quaternion.copy(l.quaternion),g.scale.copy(i.scale))}}function ld(e,t){let n=e.root.getObjectByName(`neck`),r=e.root.getObjectByName(`head`),i=e.root.getObjectByName(`tail`),a=z((t-.47)/.23),o=z((t-.61)/.28)*(1-z((t-1.13)/.36));if(t>.47&&t<1.02){let n=1-Math.exp(-11*(t-.47));e.setPose(`run`,y.biteSeconds+.47+n/11)}t<1.02&&(n.rotation.x+=.22*(1-a),i.rotation.y*=1-a),o>0&&(n.rotation.x+=o*(2.27-n.rotation.x),r.rotation.x+=o*(-.56-r.rotation.x),i.rotation.x-=.43*o)}var[ud,dd,fd,pd,md]=[new W,new W,new W,new W,new W];function hd(e,t,n,r,i){ud.subVectors(r,n),dd.subVectors(i,n),fd.crossVectors(t,dd);let a=ud.dot(fd);if(Math.abs(a)<1e-12)return null;pd.subVectors(e,n);let o=pd.dot(fd)/a;if(o<0||o>1)return null;md.crossVectors(pd,ud);let s=t.dot(md)/a,c=dd.dot(md)/a;return s<0||o+s>1||c<=0?null:[c,o,s]}function gd(e,t,n){let{position:r}=e.geometry.attributes,i=e.geometry.index,a=e,o=Array.from({length:r.count},(t,n)=>{let i=new W().fromBufferAttribute(r,n);return a.isSkinnedMesh&&a.applyBoneTransform(n,i),i.applyMatrix4(e.matrixWorld)}),s=e=>new W().fromBufferAttribute(r,e),c=null;for(let e=0,a=i?i.count:r.count;e<a;e+=3){let[r,a,l]=[0,1,2].map(t=>i?i.getX(e+t):e+t),u=hd(t,n,o[r],o[a],o[l]);if(u===null||c!==null&&u[0]>=c.metres)continue;let[d,f,p]=u;c={metres:d,at:t.clone().addScaledVector(n,d),cut:s(r).multiplyScalar(1-f-p).addScaledVector(s(a),f).addScaledVector(s(l),p)}}if(c!==null)return c;let[l,u,d]=[0,1/0,0];return o.forEach((e,r)=>{let i=Math.max(0,pd.subVectors(e,t).dot(n)),a=pd.addScaledVector(n,-i).lengthSq();a<u&&([l,u,d]=[r,a,i])}),{metres:d,at:o[l],cut:s(l)}}var _d=48;function ef(e){let t=new mn,n=new dr(new Float32Array(288),3),r=new dr(new Float32Array(288),3),i=new dr(new Float32Array(384),4);t.setAttribute(`position`,n),t.setAttribute(`half_`,r),t.setAttribute(`ink`,i);let a=new U({uniforms:{viewport:{value:e}},vertexShader:`
      attribute vec3 half_;
      attribute vec4 ink;
      uniform vec2 viewport;
      varying vec3 vInk;
      void main() {
        vInk=ink.rgb;
        vec4 centre=viewMatrix*vec4(position,1.);
        vec4 off=viewMatrix*vec4(half_,0.);
        vec4 at=centre+off;
        // Toward you by a hand's width, so its own brow does not put it out.
        at.xyz*=1.-.07/max(.6,-at.z);
        gl_Position=projectionMatrix*at;
        vec4 c=projectionMatrix*centre;
        vec2 px=viewport*.5*(gl_Position.xy/gl_Position.w-c.xy/c.w);
        // Two eyes are two points as far as they are seen at all.
        if(abs(px.x)<1. && dot(half_,half_)>0. && abs(off.x)>.35*length(half_)) gl_Position.x+=(sign(off.x)*1.-px.x)/(viewport.x*.5)*gl_Position.w;
        vec2 grid=viewport*.5;
        gl_Position.xy=(floor(gl_Position.xy/gl_Position.w*grid)+.5)/grid*gl_Position.w;
        gl_PointSize=ink.w<=0.?0.:clamp(floor(ink.w*projectionMatrix[1][1]*viewport.y*.5/gl_Position.w+.5),1.,4.);
        if(ink.w<=0.) gl_Position=vec4(2.,2.,2.,1.);
      }`,fragmentShader:`varying vec3 vInk; void main(){ gl_FragColor=vec4(vInk,1.); }`}),o=new ir(t,a);return o.frustumCulled=!1,o.renderOrder=4,{object:o,set(e){let a=Math.min(_d,e.length);for(let t=0;t<a;t++){let a=e[t],o=a.light[0]>.03&&a.light[1]>.03;for(let[e,s,c]of[[0,a.left,a.right],[1,a.right,a.left]]){let l=t*2+e,u=a.light[e];o?(n.setXYZ(l,(s.x+c.x)/2,(s.y+c.y)/2,(s.z+c.z)/2),r.setXYZ(l,(s.x-c.x)/2,(s.y-c.y)/2,(s.z-c.z)/2)):(n.setXYZ(l,s.x,s.y,s.z),r.setXYZ(l,0,0,0)),i.setXYZW(l,a.ink.r*u,a.ink.g*u,a.ink.b*u,u>.03?a.size:0)}}t.setDrawRange(0,a*2),n.needsUpdate=r.needsUpdate=i.needsUpdate=!0},dispose(){t.dispose(),a.dispose()}}}var tf=e=>e.toFixed(4);function nf(e,t,n){let[r,i]=n?.markings??[],{unit:a,rump:o,withers:s,eyes:c}=ge[t];e.ownMarks.value.set(r?ue(r.what):0,r?.n??0,i?ue(i.what):0,i?.n??0),e.ownSkin.value.set(n?.throat??0,n?.glow??0),e.ownSpan.value.set(o/a,s/a,c/a)}function rf(e){let t={wounds:{value:[new fn,new fn,new fn]},markInk:{value:new tr().setHex(e,pn)},dye:{value:new fn},dyeBack:{value:new fn},ownMarks:{value:new fn},ownSkin:{value:new lr},ownSpan:{value:new W}},n=pt(`breach`);return{material:new U({uniforms:{...n.lightUniforms,scales:{value:n.maps.scales},...t},vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec4 flesh;
      attribute float mark;
      attribute vec4 pelt;
      uniform vec2 viewport;
      varying vec4 vFlesh, vPelt;
      varying float vMark;
      varying vec3 vWorld, vNorm, vBind;
      void main() {
        vBind=position; vFlesh=flesh; vMark=mark; vPelt=pelt;
        vec3 objectNormal=normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vec3 transformed=position;
        #include <skinning_vertex>
        mat4 place=modelMatrix;
        #ifdef USE_INSTANCING
          place=place*instanceMatrix;
        #endif
        vec4 w=place*vec4(transformed,1.);
        vWorld=w.xyz;
        vNorm=mat3(place)*objectNormal;
        gl_Position=projectionMatrix*viewMatrix*w;
        if(gl_Position.w>${tf(p.snap.beyondMetres)}) {
          vec2 grid=viewport*${tf(p.snap.perPixel/2)};
          gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)/grid*gl_Position.w;
        }
      }`,fragmentShader:`
      ${eu}
      uniform sampler2D scales;
      uniform vec4 wounds[3];
      uniform vec3 markInk;
      uniform vec4 dye, dyeBack;
      ${P}
      ${_e}
      ${de}
      varying vec4 vFlesh, vPelt;
      varying float vMark;
      varying vec3 vWorld, vNorm, vBind;
      void main() {
        vec3 ray=vWorld-cameraPosition;
        float r=length(ray);
        vec3 eye=ray/max(r,1e-4);
        // Half the facet, half the round of it: planes that catch a light one at a time, and still a body.
        vec3 facet=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        if(dot(facet,eye)>0.) facet=-facet;
        vec3 n=normalize(mix(normalize(vNorm),facet,.45));
        vec2 st=vBind.zy+vBind.x*vec2(.75,.28);
        float scale=mix(texture2D(scales,st*2.6).r,texture2D(scales,st*.61).r,smoothstep(.9,2.2,r));
        float blot=texture2D(scales,st*.13).r;
        vec3 coat=vFlesh.rgb*(.78+.4*blot);
        coat=mix(coat,markInk*(.75+.4*scale),max(0.,vMark));
        float film=vFlesh.a;
        // What it was born with lies on the hide under the rain: bars and spots gone dark, which is all of them a poor light needs.
        int worn=wornAt(vPelt);
        vec4 bare=peltSkin(worn);
        if(bare.a>0.) coat=.42*bare.rgb*(.7+.6*blot);
        else if(worn>0 && worn!=${j.shines}) { float m=peltMark(vPelt.xyz,worn); coat=mix(coat*1.22,coat*.2,m); film*=1.-.35*m; }
        // Horn, beak and eyes are nobody's to paint (mark below 0). Of two coats the second is its back's, and its crown's.
        bool over=int(vPelt.w+.5)==${N.grown} || vPelt.y>.42*length(vPelt.xy);
        vec4 paint=over && vPelt.w>.5 ? dyeBack : dye;
        if(bare.a>0.) paint.a=0.;
        paint.a*=smoothstep(-.6,-.1,vMark);
        // A night in the open: mud has dried on it in places and run in others.
        float mud=smoothstep(.5,.85,blot);
        paint.rgb=mix(paint.rgb,vec3(.42,.36,.27),.4*mud);
        // A round's place: a dark wet hole that has run down from where it is.
        for(int i=0;i<3;i++) if(wounds[i].w>0.) {
          vec3 d=vBind-wounds[i].xyz;
          d.y=d.y<0.?d.y*.42:d.y*1.35;
          float in_=1.-smoothstep(wounds[i].w*.45,wounds[i].w,length(d)+.05*(blot-.5));
          coat=mix(coat,vec3(.13,.012,.010),in_*.94);
          paint.a*=1.-in_;
          film=mix(film,.55,in_);
        }
        vec3 c, glow, bounce;
        vec2 spot;
        float colour, light, torch;
        wetHide(coat,paint,film,n,vWorld,eye,r,scale,c,glow,spot,colour,light,bounce,torch);
        // A belly that shines: the one light in the dark that is not a lamp, and comes nearer.
        if(worn==${j.shines}) c+=shineOf(vPelt.y/max(length(vPelt.xy),.001),scale,r);
        gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),${B.lives.toFixed(2)});
      }`}),own:t}}var af=_r.light,of=(e,t)=>{let n=document.createElement(`canvas`);return n.width=e,n.height=t,n};function sf({asset:e,variant:t=0,clip:n,clipTime:r=0,coat:a,traits:o}){let c=i(e,s(e).size,t,`builder`,o);return a!==void 0&&me(c,a),n!==void 0&&c.setPose(n,r),c}function cf(e){let{turn:t=0,pitch:n=0,scale:r}=e,i=new gt,a=new ar(af.sun,af.sunIntensity);a.position.set(...af.sunFrom),i.add(new un(af.sky,af.ground,af.skyIntensity),a);let o=sf(e),s=new en;s.setRotationFromEuler(new rr(0,t*Math.PI/180,0)),s.add(o.root),i.add(s),i.updateMatrixWorld(!0);let c=new dn().setFromObject(s,!0),l=n*Math.PI/180,[u,d]=[new W(0,Math.cos(l),-Math.sin(l)),new W(0,Math.sin(l),Math.cos(l))],f=[c.min.x,c.max.x].flatMap(e=>[c.min.y,c.max.y].flatMap(t=>[c.min.z,c.max.z].map(n=>new W(e,t,n)))).map(e=>e.dot(u)),p=2/r,[m,h,g,_]=[c.min.x-p,c.max.x+p,Math.min(...f)-p,Math.max(...f)+p],v=new cn(m,h,_,g,1,2e3);v.position.copy(d).multiplyScalar(1e3),v.up.copy(n>=89?new W(0,0,-1):new W(0,1,0)),v.lookAt(0,0,0);let[y,b]=[Math.max(1,Math.round((h-m)*r)),Math.max(1,Math.round((_-g)*r))];return{width:y,height:b,foot:{x:-m*r,y:_*r},metres:{wide:h-m-2*p,tall:_-g-2*p},forget:()=>o.dispose(),draw(e){pt(`builder`).setLights({sun:[..._r.kitSun],time:_r.pictureWaterSeconds,wind:0});let t=of(y,b),n=t.getContext(`2d`);return n.imageSmoothingQuality=`high`,n.drawImage(ff(e,i,v,y*2,b*2),0,0,y,b),o.dispose(),t}}}function lf(e,t){let n=new Map,r=(e,t)=>{let r=n.get(e);if(r)return r;let i=t();return n.set(e,i),i},i=t=>r(JSON.stringify(t),()=>e(t)),a=new Map;return{take:i,measure:e=>{let t=JSON.stringify(e),n=a.get(t);if(n)return n;let r=cf({...e,scale:1});return r.forget(),a.set(t,r.metres),r.metres},shape:(e,n)=>r(JSON.stringify([e,n]),()=>({...i(e),canvas:t(i(e).canvas,n)}))}}var uf=(e,t)=>{let n=of(e.width,e.height),r=n.getContext(`2d`);return r.drawImage(e,0,0),r.globalCompositeOperation=`source-in`,r.fillStyle=t,r.fillRect(0,0,n.width,n.height),n};async function df(e,t,n){let r=new Map;t(lf(e=>{let t=cf(e);return r.set(JSON.stringify(e),{of:e,posed:t}),{canvas:of(t.width,t.height),scale:e.scale,foot:t.foot}},e=>of(e.width,e.height)));let i=new Map;for(let[t,{of:a,posed:o}]of r)await n(),i.set(t,{canvas:o.draw(e),scale:a.scale,foot:o.foot});await n();let a=function(e){return lf(t=>{let n=cf(t);return{canvas:n.draw(e),scale:t.scale,foot:n.foot}},uf)}(e);return lf(e=>i.get(JSON.stringify(e))??a.take(e),uf)}function ff(e,t,n,r,i){let a=new hn(r,i,{depthBuffer:!0,stencilBuffer:!0,samples:4}),o={target:e.getRenderTarget(),alpha:e.getClearAlpha(),colour:e.getClearColor(new tr)};e.setRenderTarget(a),e.setClearColor(0,0),e.clear(),e.render(t,n);let s=new Uint8Array(r*i*4);e.readRenderTargetPixels(a,0,0,r,i,s),e.setRenderTarget(o.target),e.setClearColor(o.colour,o.alpha),a.dispose();let c=of(r,i),l=new ImageData(r,i);for(let e=0;e<i;e++)for(let t=0;t<r;t++){let n=((i-1-e)*r+t)*4,a=(e*r+t)*4,o=s[n+3];for(let e=0;e<3;e++)l.data[a+e]=o===0?0:Math.min(255,s[n+e]*255/o);l.data[a+3]=o}return c.getContext(`2d`).putImageData(l,0,0),c}var pf={board:{width:1.7,height:.36,up:1.55,out:.02,lean:.22,both:!0},gate:{width:3.3,height:.7,up:4.3,out:.36,lean:0,both:!0}},mf=14;function hf(e,t){let n=e.filter(e=>e.asset===`prop.sign.exhibit`);return t.flatMap(t=>{if(t.kind!==`pen`||t.name===null)return[];let{name:r,front:i}=t,a=e.find(e=>e.key===`pen:${t.id}:gate`),o=e=>i===null?1/0:Math.hypot(e.at.x-i.at.x,e.at.z-i.at.z),s=n.filter(e=>o(e)<mf&&e.variant===D.indexOf(t.species)+1).sort((e,t)=>o(e)-o(t))[0];return[...s?[{name:r,on:`board`,by:s}]:[],...a?[{name:r,on:`gate`,by:a}]:[]]})}function gf(e,t){let n=document.createElement(`canvas`);n.height=64,n.width=Math.round(64*t);let r=n.getContext(`2d`),[i,a]=[n.width,n.height];r.fillStyle=`#2a2417`,r.fillRect(0,0,i,a),r.fillStyle=`#8d7a4c`,r.fillRect(3,3,i-6,a-6);let o=[...e].reduce((e,t)=>Math.imul(e,31)+t.charCodeAt(0)>>>0,7),s=()=>(o=Math.imul(o,1664525)+0x3c6ef35f>>>0)/4294967296;for(let e=0;e<26;e++)r.fillStyle=`rgba(${e%3?`38,44,38`:`168,150,104`},${(.08+.16*s()).toFixed(3)})`,r.fillRect(s()*i,s()*a,4+s()*40,1+s()*5);r.fillStyle=`#241d10`;for(let e of[9,i-9])r.fillRect(e-2,a/2-2,4,4);return r.font=`bold 44px "DejaVu Sans", Verdana, sans-serif`,r.textAlign=`center`,r.textBaseline=`middle`,r.fillStyle=`#17120a`,r.fillText(e,i/2,a/2+2,i-34),r.lineWidth=1.5,r.strokeStyle=`#17120a`,r.strokeText(e,i/2,a/2+2,i-34),n}function _f({name:e,kind:t},n){let r=document.createElement(`canvas`);r.height=128,r.width=Math.round(128*n);let i=r.getContext(`2d`),[a,o]=[r.width,r.height];i.fillStyle=`#ece0b8`,i.fillRect(0,0,a,o),i.fillStyle=`#1d2a2a`,i.textAlign=`center`,i.textBaseline=`middle`;let s=(e,t,n)=>{i.font=`900 ${t}px "Arial Black", "DejaVu Sans", Verdana, sans-serif`,i.fillText(e,a/2,n,a-14)};return t===null?s(e,78,o/2+4):(s(e,76,45),s(t,38,104)),r}function ep(e,t,n=[],r){let i=new en;i.name=`name plates`;let a=pt(`breach`),o=[],s=new or(1,1);o.push(s);let c=new Map,l=(e,t,n)=>u(`${e} ${t.toFixed(1)}${n===void 0?``:` ${n.kind} ${n.home}`}`,n===void 0||n.home===null?0:n.home?1:-1,()=>n===void 0?gf(e,t):_f(n,t)),u=(e,t,n)=>{let r=c.get(e);if(r!==void 0)return r;let i=new _n(n());i.colorSpace=``,i.generateMipmaps=!0,i.minFilter=ur;let s=new U({uniforms:{...a.lightUniforms,face:{value:i},lit:{value:t}},vertexShader:`
        varying vec3 world, norm; varying vec2 at;
        void main() { vec4 w=modelMatrix*vec4(position,1.); world=w.xyz; norm=normalize(mat3(modelMatrix)*normal); at=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,fragmentShader:`
        ${eu}
        uniform sampler2D face; uniform float lit; varying vec3 world, norm; varying vec2 at;
        void main() {
          vec3 ray=world-cameraPosition; float r=length(ray); if(r>=dp.fog.far) discard;
          vec3 eye=ray/r, n=normalize(norm), c, glow, bounce; vec2 spot; float colour, light, torch;
          vec3 brass=texture2D(face,at,-.6).rgb;
          wetHide(brass,vec4(0.),.55,n,world,eye,r,.5,c,glow,spot,colour,light,bounce,torch);
          // A door's board: under its own lamp, or with none, by the hall's.
          if(lit>0.) c=max(c,brass*.92*dp.current);
          // R381: an animal's own picture over a dark door is still told by its colours.
          if(lit<-1.5) c=max(c*.55,brass*.2*dp.current);
          else if(lit<0.) c*=.34;
          gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),1.);
        }`});return o.push(i,s),c.set(e,s),s};for(let{name:n,on:r,by:a}of hf(e,t)){let{width:e,height:t,up:o,out:c,lean:u,both:d}=pf[r],f=l(n,e/t),p=new en;p.position.set(a.at.x,a.at.y,a.at.z),p.rotation.y=a.facing;for(let n of d?[0,Math.PI]:[0]){let r=new er(s,f);r.rotation.set(-u,n,0,`YXZ`),r.position.set(Math.sin(n)*c,o,Math.cos(n)*c),r.scale.set(e,t,1),p.add(r)}i.add(p)}let d=({at:e,facing:t,width:n,height:r},a)=>{let o=new er(s,a);o.position.set(e.x,e.y,e.z),o.rotation.y=t,o.scale.set(n,r,1),i.add(o)};for(let e of n){let n=e.animal===void 0?e.door?.name??t.find(t=>t.id===e.pen)?.name:``;n!=null&&n!==``&&d(e,l(n,e.width/e.height,e.door))}let f=!1,p=n.filter(e=>e.animal!==void 0),m=t.filter(e=>p.some(t=>t.pen===e.id));if(r!==void 0&&p.length>0){let e=(e,n)=>{let r=document.createElement(`canvas`);return r.width=r.height=192,gr(r.getContext(`2d`),n,e,e===null?null:hr(t,e)),r};df(r,t=>m.forEach(n=>void e(n,t)),()=>new Promise(e=>setTimeout(e,30))).then(t=>{if(!f)for(let n of p)d(n,u(`beast ${n.pen} ${n.animal.lit}`,n.animal.lit?1:-2,()=>e(m.find(e=>e.id===n.pen)??null,t)))})}return{object:i,dispose(){f=!0,i.removeFromParent();for(let e of o)e.dispose()}}}var tp=.6;function np(e,t,n,r){let i=r(e.x,e.z);if(Math.abs(t-i)>.4)return{x:0,y:0,z:0};let[a,o]=[n.x-e.x,n.z-e.z],s=1;for(;s>0&&Math.abs(r(e.x+a*s,e.z+o*s)-i)>tp;)s-=1/16;let c=Math.max(0,s);return{x:a*(c-1),y:r(e.x+a*c,e.z+o*c)-t,z:o*(c-1)}}var rp={which:0,sole:new W(0,-.66,.5)},[ip,ap,op,sp,cp,lp,up,dp]=Array.from({length:8},()=>new W),fp=new G,pp=new G,mp=new H;function hp(e,t,n,r){e.getMatrixAt(rp.which,fp),mp.setFromUnitVectors(t.normalize(),n.normalize()),fp.setPosition(0,0,0).premultiply(pp.makeRotationFromQuaternion(mp)).setPosition(r),e.setMatrixAt(rp.which,fp),e.instanceMatrix.needsUpdate=!0}function gp(e,t){let{root:n}=e,r=[];n.traverse(e=>void(e.isInstancedMesh&&r.push(e)));let[i,a,o]=r;if(i===void 0||a===void 0||o===void 0)return;n.updateMatrixWorld(!0),i.getMatrixAt(rp.which,fp),ip.setFromMatrixPosition(fp),a.getMatrixAt(rp.which,fp),ap.setFromMatrixPosition(fp),o.getMatrixAt(rp.which,fp),op.setFromMatrixPosition(fp),dp.copy(rp.sole).applyMatrix4(fp).applyMatrix4(o.matrixWorld),sp.set((t.at.x-dp.x)*t.out,t.up+(t.at.y-dp.y)*t.out,(t.at.z-dp.z)*t.out),sp.add(up.copy(op).applyMatrix4(o.matrixWorld)).applyMatrix4(pp.copy(o.matrixWorld).invert());let s=ip.distanceTo(ap)+ap.distanceTo(op),c=lp.copy(sp).sub(ip);c.length()>s*.995&&sp.copy(ip).addScaledVector(c.normalize(),s*.995),ao(ip,sp,ip.distanceTo(ap),ap.distanceTo(op),new W(0,0,1),cp);let[l,u,d]=[ap.clone().sub(ip),cp.clone().sub(ip),op.clone().sub(ap)];hp(i,l,u,ip),hp(a,d,up.copy(sp).sub(cp),cp),o.getMatrixAt(rp.which,fp),fp.setPosition(0,0,0).premultiply(pp.makeRotationX(.45*Math.min(1,t.up))).setPosition(sp),o.setMatrixAt(rp.which,fp),o.instanceMatrix.needsUpdate=!0}var _p={high:{up:.6,along:.8},ambient:.045,sky:.12,fog:{near:70,far:126},away:52,eye:.35,wet:.12,glow:.016,light:[.205,.268,.33],low:[.078,.13,.2],over:[.016,.026,.054]},em=e=>`vec3(${e.map(e=>e.toFixed(4)).join(`,`)})`,tm=`
      // The air on a bearing: black over him, blue where the land ends, and a little of the warmth of whatever burns there.
      vec3 calmAir(vec3 ray){
        float up=max(0.,ray.y), burns=glowAt(ray), by=max(0.,dot(ray,moonTo));
        vec3 air=mix(${em(_p.low)},${em(_p.over)},smoothstep(0.,.62,pow(up,.7)));
        return air+vec3(.040,.055,.070)*pow(by,5.)+vec3(.105,.062,.026)*burns*burns*exp(-up*9.);
      }
      // A few stars, each in its own place of the sky and as steady.
      float stars(vec3 ray){
        vec2 p=ray.xz/(1.+ray.y)*30., cell=floor(p);
        float one=hash21(cell+3.7);
        if(one<.90) return 0.;
        vec2 at=.25+.5*vec2(hash21(cell+11.3),hash21(cell+29.1));
        return (.35+.65*fract(one*91.))*(1.-smoothstep(.045,.105,distance(fract(p),at)));
      }
      vec3 calmSky(vec3 ray, float clock){
        vec3 air=calmAir(ray);
        if(ray.y<=0.) return air;
        // Cloud in long thin sheets, the moon in it.
        float sheet=smoothstep(.46,.74,heaps(ray.xz/(.30+ray.y)*vec2(.9,1.5)+vec2(clock*.006,clock*.002)));
        air+=vec3(.026,.036,.048)*sheet*(.35+1.6*pow(max(0.,dot(ray,moonTo)),3.));
        return air+vec3(.62,.70,.78)*stars(ray)*(1.-sheet)*smoothstep(.06,.30,ray.y)+.8*moonSky(ray,clock);
      }
      vec3 calmNight(vec3 c, Here h){
        if(h.sky) return c+(1.-h.lamp)*laid(calmSky(h.ray,h.clock));
        // Letters that burn of themselves do so here as on any night (dark.ts).
        vec4 own=texelFetch(frame,ivec2(gl_FragCoord.xy),0);
        float letters=own.a<${((B.gone+B.far)/2).toFixed(4)} ? clamp((${B.gone.toFixed(2)}-own.a)*${(1/(B.gone-B.shines)).toFixed(2)},0.,1.) : 0.;
        float open=1.-smoothstep(.2,.6,h.lie.y-h.at.y), away=1.-exp(-pow(h.r/${_p.away.toFixed(1)},1.7));
        float pool=(1.-smoothstep(.45,.75,h.lay.y))*smoothstep(.87,.98,h.face.y)*smoothstep(-.3,.0,h.at.y-h.lie.x)*(1.-smoothstep(1.5,2.,h.at.y-h.lie.x));
        vec3 seen=c, air=calmAir(vec3(h.ray.x,abs(h.ray.y)*.35,h.ray.z));
        if(pool>0.){
          // Still water has the sky in it, and what burns beyond it.
          vec3 there=calmAir(vec3(h.ray.x,abs(h.ray.y),h.ray.z));
          float lap=bumps(h.at.xz*vec2(.7,2.1)+h.clock*vec2(.05,.11)), burns=glowAt(h.ray);
          seen=mix(seen,c*.6+laid(there*(.75+.5*lap)+vec3(.19,.12,.055)*burns*burns*smoothstep(.45,.7,lap)),pool);
        }
        if(h.r<95.) seen+=(1.-.7*h.lamp)*open*laid(moonOn(h,pool));
        // What is far off goes over into the air there, a lamp's light last.
        return mix(mix(seen,laid(air),away*(1.-.55*h.lamp)),own.rgb*vec3(.68,.75,1.),letters);
      }`,nm=12,rm={from:.3,whole:.8},im=[0,0,0],am=[0,0,190],om={walk:im,steps:im,stream:im,drive:[255,0,0],road:[0,255,0],track:[0,0,255]},sm=8;function cm({land:e},t){let n=e?.bounds??{min:{x:0,z:0},max:{x:1,z:1}},r=Math.round(n.max.x-n.min.x)+1,i=Math.round(n.max.z-n.min.z)+1,a=new Float32Array(r*i).fill(nm),o=new Float32Array(r*i).fill(nm),s=new Uint8Array(r*i*4);for(let t of e?.ways??[])for(let e=1;e<t.at.length;e++){let[c,l]=[t.at[e-1],t.at[e]],u=t.half+nm,d=t.kind===`stream`?o:a,f={at:[c,l]},[p,m]=[Math.max(0,Math.ceil(Math.min(c[0],l[0])-u-n.min.x)),Math.min(r-1,Math.max(c[0],l[0])+u-n.min.x)],[h,g]=[Math.max(0,Math.ceil(Math.min(c[1],l[1])-u-n.min.z)),Math.min(i-1,Math.max(c[1],l[1])+u-n.min.z)];for(let e=h;e<=g;e++)for(let i=p;i<=m;i++){let o=e*r+i,c=ci(f,n.min.x+i,n.min.z+e).d-t.half;c>=d[o]||(d[o]=c,d===a&&s.set([...t.bare===!0?am:om[t.kind],Math.min(255,Math.round(255*t.half/sm))],o*4))}}let c=new Float32Array(r*i);for(let t of e?.ways??[])t.kind!==`stream`&&!oi(t)&&t.at.forEach(([e,a],o)=>{let s=t.at.slice(0,o).reverse().find(([t,n])=>Math.hypot(t-e,n-a)>=4),l=t.at.slice(o+1).find(([t,n])=>Math.hypot(t-e,n-a)>=4);if(s===void 0||l===void 0)return;let u=Math.abs(Math.atan2((e-s[0])*(l[1]-a)-(a-s[1])*(l[0]-e),(e-s[0])*(l[0]-e)+(a-s[1])*(l[1]-a))),d=Math.min(1,(u-rm.from)/(rm.whole-rm.from)),f=t.half+.5;if(d>0)for(let t=Math.max(0,Math.ceil(a-f-n.min.z));t<=Math.min(i-1,a+f-n.min.z);t++)for(let i=Math.max(0,Math.ceil(e-f-n.min.x));i<=Math.min(r-1,e+f-n.min.x);i++)c[t*r+i]=Math.max(c[t*r+i],d)});let l=new Uint16Array(r*i*4),u=pr.toHalfFloat,d=e===void 0?null:v(e).high;for(let e=0,n=0;e<i;e++)for(let s=0;s<r;s++,n++)l[n*4]=u(a[n]),l[n*4+1]=u(o[n]),d!==null&&(l[n*4+3]=u(d[n]>0?d[n]:-c[n])),s>=3&&e>=3&&s<r-3&&e<i-3&&(l[n*4+2]=u((t[n-3]+t[n+3]+t[n-3*r]+t[n+3*r]+t[n-2-2*r]+t[n+2-2*r]+t[n-2+2*r]+t[n+2+2*r])/8-t[n]));let f=new mt(l,r,i,sn,ln);f.magFilter=f.minFilter=cr,f.needsUpdate=!0;let p=new mt(s,r,i,sn);return p.magFilter=p.minFilter=cr,p.needsUpdate=!0,{lay:f,made:p}}var lm={lamp:.5,still:.35,lost:40,fire:.28,town:.7,near:10,whole:24};function um(e,t,n,{land:r,smoke:i=[],town:a}){e.fill(0);let o=(n,r,i,a)=>{let[o,s]=[n-t.x,r-t.z],c=Math.min(1,Math.max(0,(Math.hypot(o,s)-lm.near)/(lm.whole-lm.near)));if(c===0)return;let l=(Math.atan2(o,s)/(2*Math.PI)*24+24)%24,u=i*c*c*(3-2*c);for(let t=Math.ceil(l-3*a);t<=l+3*a;t++)e[(t+24)%24]+=u*Math.exp(-(((t-l)/a)**2))},s=(e,n)=>1+Math.hypot(e-t.x,n-t.z)/lm.lost;for(let e of n.lamps)e.on&&o(e.at.x,e.at.z,lm.lamp/s(e.at.x,e.at.z),.9);for(let e of r?.lamps??[])e.on&&o(e.at.x,e.at.z,lm.still/s(e.at.x,e.at.z),.9);for(let e of i)o(e.at.x,e.at.z,lm.fire*e.strength,1.4);a!==void 0&&n.way?.leaving?.dark!==!0&&o(a.gate.at.x+a.gate.out.x*60,a.gate.at.z+a.gate.out.z*60,lm.town,1.6);for(let t=0;t<24;t++)e[t]=1-Math.exp(-e[t])}var dm=`
      uniform sampler2D layMap, madeMap;
      uniform float glows[24];
      uniform vec3 moonAt; // R424: where the middle of the moon's light lies, and how far the cloud is open, 0 to 1
      uniform vec3 moonTo; // the way to the moon
      uniform float calm; // R444: a calm night, visited (calm.ts), 1; else 0
      // What lies there (underfoot.ts): how much of a light it gives back, 1 in the middle; how smooth and wet it is, 0 to 1; whether water stands on it; and how much of it is a way.
      struct Under { float tone; float film; float pool; float laid; };
      struct Here {
        vec3 at;      // where it is, metres
        vec3 ray;     // the way there, of length 1
        float r;      // how far
        bool sky;     // nothing is drawn there: the air
        bool ground;  // the ground itself, and not what stands on it
        vec3 up;      // which way the ground there faces
        vec3 lie;     // the ground's height there, the roof over it (or -99), how rough it is
        vec3 lay;     // metres out of the nearest way, out of the nearest water, how far it lies under its surroundings
        vec3 face;    // which way what is drawn there faces
        vec2 uv, spot;
        float lamp;   // how far a lamp or the light he carries has it, 0 to 1
        float clock;  // seconds
        Under under;
      };
      vec3 layAt(vec2 xz){ return texture2D(layMap,(xz-earthFrame.xy)*earthFrame.zw).rgb; }
      // What the nearest way is laid with, asphalt, gravel, earth; and metres from its middle to its edge.
      vec4 madeOf(vec2 xz){ return texture2D(madeMap,(xz-earthFrame.xy)*earthFrame.zw)*vec4(1.,1.,1.,${sm.toFixed(1)}); }
      // How high what stands there is, metres; or, below 0, that a way turns there.
      float standsAt(vec2 xz){ return texture2D(layMap,(xz-earthFrame.xy)*earthFrame.zw).a; }
      float glowAt(vec3 dir){
        float a=fract(atan(dir.x,dir.z)/6.2831853)*24.;
        int i=int(floor(a)); float t=a-floor(a); t=t*t*(3.-2.*t);
        return mix(glows[i%24],glows[(i+1)%24],t);
      }
      float metresAt(vec2 uv){ float d=texture2D(depth,uv).r; return near*far/(far-d*(far-near)); }
      vec3 placeAt(vec2 uv){ return origin+metresAt(uv)*(basis*vec3(span*(uv-.5)*vec2(size.x/size.y,1.),-1.)); }
      // Of the two neighbours to each side the nearer in depth, or an edge has the face of neither.
      vec3 faceAt(vec2 uv, vec3 at){
        vec2 p=1./size;
        vec3 l=at-placeAt(uv-vec2(p.x,0.)), r=placeAt(uv+vec2(p.x,0.))-at, d=at-placeAt(uv-vec2(0.,p.y)), u=placeAt(uv+vec2(0.,p.y))-at;
        return normalize(cross(dot(l,l)<dot(r,r)?l:r,dot(d,d)<dot(u,u)?d:u));
      }`,fm=`vec3 stripAt(vec3 dir){ return vec3(.17,.23,.21)*(1.-smoothstep(.02,.42,abs(dir.y))); }`,pm=`
      /*dark:*/
      float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float bumps(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y); }
      float heaps(vec2 p){ return .53*bumps(p)+.27*bumps(p*2.03+7.1)+.13*bumps(p*4.1+3.7)+.07*bumps(p*8.3+1.9); }
      // Light laid on the picture's 32 steps, its run from one to the next broken by the print's threshold, black left black.
      vec3 laid(vec3 light){
        const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p=ivec2(gl_FragCoord.xy)%4;
        return max(vec3(0.),light+((d[p.x+4*p.y]+.5)/16.-.5)*.8/31.*smoothstep(.006,.03,max(light.r,max(light.g,light.b))));
      }
      const vec3 pearl=vec3(.73,.96,1.01);
      // The sky on a bearing: black cloud, the strip under it, and over whatever burns there its light in the wet air and on the cloud's underside.
      vec3 skyFrom(vec3 ray, vec2 bearing){
        float altitude=abs(ray.y);
        if(altitude>=.44) return vec3(0.);
        float burns=glowAt(ray); burns*=burns;
        vec2 at=bearing/(.22+max(-.08,ray.y));
        float cloud=heaps(at*1.32+6.5), scud=bumps(at*2.9+1.5), tear=smoothstep(.36,.64,cloud);
        float gap=.264+.23*(cloud-.49)+.032*(scud-.5);
        float band=1.-smoothstep(.036,max(.125,gap),altitude), core=1.-smoothstep(.01,.14,altitude);
        vec3 ink=mix(vec3(.47,.72,.87),pearl,core);
        vec3 strip=ink*(.181*band+.068*core+.033*(1.-smoothstep(0.,.44,altitude)))*(.765+.43*cloud+.09*(scud-.5));
        // Low over a fire the strip itself is the fire's colour.
        strip=mix(strip,dot(strip,vec3(.3,.59,.11))*vec3(1.50,.98,.55),.8*smoothstep(.16,.66,burns)*(1.-smoothstep(.03,.21,altitude)));
        return strip+vec3(1.32,.86,.46)*.115*burns*exp(-altitude*mix(13.,7.,tear))*(.7+.5*tear);
      }
      // How high the land ends against the sky on a bearing, as the sine over the eye's level: far hills and what grows on them, the same wherever he stands. It ended at one ruled line (outside look at 336, row 4).
      float ridgeAt(vec2 b){
        float hills=.062*heaps(b*2.3+3.1)-.020, wood=smoothstep(.40,.62,bumps(b*3.4+20.7)), crowns=.62*bumps(b*41.+5.)+.38*bumps(b*93.+2.);
        return hills+(.004+.020*wood)*crowns;
      }
      // What the night's own air was over a thing this far off: a lamp's light is seen through it still.
      vec3 airBefore(Here h, float feet){
        float gone=smoothstep(8.,26.,h.r), veil=gone*smoothstep(17.5,26.,h.r), mist=exp(-max(0.,h.at.y-feet-.53)*1.35)*smoothstep(5.,16.,h.r);
        float y=h.ray.y, bend=sin(dot(h.ray.xz,vec2(6.1,5.2))+h.clock*.067), drift=sin(dot(h.ray.xz,vec2(-13.,8.))+h.clock*.093);
        float bank=.32*(1.-smoothstep(0.,1.,abs((y-.025-.042*bend-.021*drift)*2.55))), low=.32*(1.-smoothstep(0.,1.,abs(((y+.012+.019*bend)*2.8-.025)*2.55)));
        vec3 add=vec3(.59,.88,.79)*.095*mist*(1.-gone)+(vec3(.66,.89,.79)*(bank*(.70+.16*drift)+.32*low)+vec3(.003,.006,.009))*veil;
        add=mix(dot(add,vec3(.28,.60,.12))*vec3(.61,.92,1.09),add,.36);
        return min(add,vec3(.134,.185,.209));
      }
      // Rain on open water: short crests that go with the wind, no faster far off than near and there the slower; they stay where they are on the land.
      float crests(vec2 q, vec2 bearing){
        float x=bearing.x*bearing.x;
        vec2 across=vec2(q.x+q.y,q.x-q.y)*.7071;
        float one=mix(bumps(q*vec2(.85,3.6)),bumps(q*vec2(3.6,.85)),x), two=mix(bumps(across*vec2(.83,3.4)),bumps(across*vec2(3.4,.83)),.5+bearing.x*bearing.y);
        return mix(one,two,4.*x*(1.-x));
      }
      vec3 waterOf(Here h, vec2 bearing, float r){
        vec2 q=h.at.xz+.4*vec2(bumps(h.at.xz*.73),bumps(h.at.xz*.94+11.)), wind=vec2(.8,.6)*h.clock;
        float altitude=abs(h.ray.y), swell=bumps(q*.57-wind*.05), out1=smoothstep(7.,18.,r);
        float ripple=mix(crests(q-wind*.30,bearing),crests(q-wind*.08,bearing),out1);
        float shine=mix(smoothstep(.41,.69,ripple*.73+.27*swell),.28+.23*swell,smoothstep(.35,.94,r*span/(size.y*max(.05,altitude))));
        // The crests half as loud as the sheet they break.
        float sheen=.040+.080*shine+.034*swell;
        // Where it begins: it laps on the ground it lies on, a thin broken line.
        float deep=h.at.y-h.lie.x, laps=.045+.03*sin(h.clock*.7+bumps(h.at.xz*.4)*9.);
        float line=(1.-smoothstep(laps,laps+.05+.006*r,deep))*smoothstep(.30,.52,bumps(h.at.xz*1.7-wind*.04));
        // What burns beyond it stands in it, a long broken streak towards him.
        float burns=glowAt(h.ray), streak=.115*burns*burns*smoothstep(.34,.60,ripple*.8+.2*swell)*(1.-smoothstep(.10,.42,altitude));
        return vec3(.72,.97,1.06)*(sheen*smoothstep(.10,.34,altitude)+.11*line)+vec3(1.32,.86,.46)*streak;
      }
      // R424: a moon's light through the one tear of the night, on whatever is not in the shadow of the land or of what stands on it. The rules have the same light and the same shadows (core/breach/moon.ts).
      vec3 moonOn(Here h, float pool){
        // On a calm night (R444) it lies on all the land, a thin cloud going over it.
        float gap=calm>0. ? moonAt.z*(.72+.42*smoothstep(.25,.7,heaps(h.at.xz/46.+h.clock*.012))) : smoothstep(${(_.radius+4).toFixed(1)},${(_.radius-4).toFixed(1)},distance(h.at.xz,moonAt.xy)+6.*(heaps(h.at.xz/9.)-.5))*moonAt.z;
        if(gap<=0.) return vec3(0.);
        // Whoever walks in it has a shadow (storm.ts), and he: from his feet away from the moon, as long as he stands high.
        vec2 off=-normalize(moonTo.xz), v=h.at.xz-origin.xz;
        float tall=(origin.y-lie(origin.xz).r+.12)*.5*length(moonTo.xz)/moonTo.y, across=dot(v,vec2(-off.y,off.x))/.27, along=(dot(v,off)-tall)/(tall+.15);
        if(h.ground) gap*=smoothstep(.45,1.,across*across+along*along);
        for(int i=0;i<count;i++){
          vec2 w=h.at.xz-shadows[i].xy, axis=shadows[i].zw;
          float side=dot(w,normalize(vec2(-axis.y,axis.x)))*widths[i], on=dot(w,axis);
          if(h.ground) gap*=smoothstep(.2,.9,side*side+on*on);
        }
        vec3 from=h.at+vec3(0.,.1,0.)+(h.ground || pool>0. ? h.up*.15 : moonTo*1.2);
        for(int i=1;i<=${_.steps.count};i++){
          float s=${_.steps.near.toFixed(2)}*float(i)+${_.steps.far.toFixed(2)}*float(i*i);
          vec3 q=from+moonTo*s;
          gap*=1.-smoothstep(-.1,.2,lie(q.xz).r+max(0.,standsAt(q.xz))-q.y);
        }
        vec3 n=pool>.5 ? vec3(0.,1.,0.) : h.ground ? h.up : dot(h.face,h.ray)>0. ? -h.face : h.face;
        vec4 loam=texture2D(soil,h.at.xz/4.4), fine=texture2D(soil,h.at.zx/1.7+.011*floor(h.clock*9.));
        float falls=max(0.,dot(n,moonTo)), stone=1.-smoothstep(.05,.4,h.lie.z), bare=1.-smoothstep(.5,.95,h.lie.z);
        float gives=mix(h.ground ? mix(mix(.42+.75*loam.g*loam.r+.2*loam.r,.9,bare),1.1,stone) : .36,.10,pool);
        // A bank's side to the light is bright and its other black: the slope counts twice.
        vec3 light=vec3(.270,.344,.375)*(h.ground ? pow(falls,1.6)*1.5 : falls)*gives;
        // The calm night's is higher and softer: a bank is no brighter than the lawn, and nothing but still water glitters.
        if(calm>0.) return ${em(_p.light)}*(h.ground || pool>0. ? .30+.70*falls : .16+.84*falls)*gives*gap;
        vec3 wave=normalize(vec3((fine.r-.5)*.42,1.,(fine.g-.5)*.42)), between=normalize(moonTo-h.ray);
        if(h.ground || pool>0.) light+=vec3(.42,.49,.52)*pow(max(0.,dot(wave,between)),mix(24.,42.,pool))*mix(.2*stone+.1*bare,1.,pool);
        return light*gap;
      }
      // The moon itself, and the edges of the cloud about it.
      vec3 moonSky(vec3 ray, float clock){
        float to=max(0.,dot(ray,moonTo)), thin=smoothstep(.62,.38,heaps(ray.xz/(.18+max(0.,ray.y))*1.9+vec2(clock*.03,clock*.013)));
        // R439, 651: her face, which one sees in a telescope: the dark seas on her, and her edge a little darker.
        vec3 aside=normalize(cross(vec3(0.,1.,0.),moonTo)); vec2 on=vec2(dot(ray,aside),dot(ray,cross(moonTo,aside)))*34.;
        float face=.62+.38*smoothstep(.36,.56,heaps(on*1.15+vec2(3.1,8.4)))-.12*smoothstep(.5,1.15,length(on));
        // In the telescope (glass, storm.ts) she has an edge, and the light about her is behind her and not before her.
        if(glass>0.) return moonAt.z*mix(vec3(.10,.125,.14)*pow(to,220.)*(.3+thin),vec3(.60,.65,.66)*(1.5*face-.52)*(.55+.45*thin),smoothstep(.99940,.99950,to));
        return moonAt.z*(vec3(.30,.36,.40)*pow(to,40.)*(.2+thin)+vec3(.06,.08,.095)*pow(to,6.)*(.15+thin)+vec3(.60,.65,.66)*face*smoothstep(.99940,.99972,to)*(.25+.75*thin));
      }
      vec3 calmNight(vec3 c, Here h);
      vec3 dark(vec3 c, Here h){
        if(h.r<1.25) return c;
        if(calm>0.) return calmNight(c,h);
        vec2 bearing=h.ray.xz/max(length(h.ray.xz),.0001);
        vec3 light=skyFrom(h.ray,bearing);
        if(moonAt.z>0. && h.sky && h.ray.y>0.) light+=moonSky(h.ray,h.clock);
        // Under the horizon the land goes on, and is darker than the strip it ends at.
        // The letters over the gates burn of themselves, and say so (skyNames.ts): players steer by them. They stand before the strip and before what burns, neither softened nor dulled by how far off they are.
        vec4 own=texelFetch(frame,ivec2(gl_FragCoord.xy),0);
        if(own.a<${((B.gone+B.far)/2).toFixed(4)}) return mix(laid(light),own.rgb*vec3(.68,.75,1.),clamp((${B.gone.toFixed(2)}-own.a)*${(1/(B.gone-B.shines)).toFixed(2)},0.,1.));
        bool beyond=own.a<${((B.lost+B.lives)/2).toFixed(4)}, lives=!beyond && own.a<${((B.lives+1)/2+.01).toFixed(3)};
        float feet=lie(origin.xz).r;
        // Under the horizon the land goes on, and is darker than the strip it ends at.
        float under=ridgeAt(bearing)-h.ray.y;
        vec3 end=light*mix(1.,mix(.40,.60,smoothstep(.085,.004,under)),smoothstep(-.0016,.0016,under));
        if(h.sky){
          vec3 sky=laid(end);
          return c+(1.-h.lamp)*mix(sky,max(sky,airBefore(h,feet)),bolt);
        }
        // And while lightning stands over the land, which lights all of it and throws shadows, nothing is laid on them.
        float keep=max(bolt,h.lamp);
        // From high up all of it lies so much farther out, as sight does.
        float r=h.r*34./far;
        // Under a roof no sky lies on anything.
        float open=1.-smoothstep(.2,.6,h.lie.y-h.at.y);

        // The middle distance stays ink. The first veil lies low over grass, then all of it goes toward the far sky.
        float farRain=smoothstep(23.,68.,r), wet=smoothstep(3.8,12.,r), low=1.-smoothstep(.42,3.4,h.at.y-h.lie.x);
        float sheet=.76+.41*bumps(h.at.xz*.12), drift=smoothstep(18.6,26.,r);
        float meadow=smoothstep(.79,.98,h.lie.z)*smoothstep(.68,2.18,h.lay.x)*smoothstep(.08,2.,h.lay.y);
        vec3 air=light*(.25*drift+.29*farRain)+pearl*low*sheet*(.006*wet+.036*drift+.050*meadow*smoothstep(19.,24.,r)*(1.-farRain));
        vec3 bounce, base=c;
        float stands=0.;
        float channel=smoothstep(.36,1.8,h.lay.z);
        float pool=(1.-smoothstep(.45,.75,h.lay.y))*smoothstep(.87,.98,h.face.y)*smoothstep(-.3,.0,h.at.y-h.lie.x)*(1.-smoothstep(1.5,2.,h.at.y-h.lie.x));
        // Under a wall the land's own picture may have a floor: only what lies gives anything back.
        if(!lives && ((h.ground && h.face.y>.43) || pool>0.)){
          // What marks it is what lies there (underfoot.ts); the stones of a walk have the old wear.
          float stone=1.-smoothstep(.12,.52,h.lie.z), way=h.under.laid, tone=h.under.tone, slope=1.-smoothstep(.90,.965,h.up.y), hard=max(way,stone);
          // The rain stands along a way's two edges, broken where they are not low, and in what is worn down between.
          stands=exp(-pow((h.lay.x+.62)/.42,2.))*smoothstep(.38,.58,heaps(h.at.xz/2.2))+.7*smoothstep(-.5,-1.,h.lay.x)*smoothstep(.55,.70,heaps(h.at.xz/3.4+4.));
          // And where it turns: he sees from afar that it goes on, and which way.
          stands=max(stands,clamp(-standsAt(h.at.xz)*1.3,0.,1.)*smoothstep(.30,.52,heaps(h.at.xz/2.8+1.7)));
          float wetRoad=(.128+.185*h.under.film+.10*h.under.pool)*mix(1.,tone,.75*(1.-h.under.pool))*(.70+.70*min(1.,stands))*(1.-.5*slope*(1.-smoothstep(.3,.76,h.lay.z)))*(1.+.13*channel);
          float paving=(.044+.070*smoothstep(.42,.64,texture2D(soil,h.at.xz/9.3).b))*(1.-.26*slope);
          float grass=mix(.158,.112+.052*dot(h.up.xz,vec2(.8,-.6)),slope)*tone+.035*(1.-slope)*meadow*tone;
          // The dark soil at the foot of a bank.
          float exposure=.22+.78*smoothstep(.15,1.,h.lay.x);
          base*=mix(.29+.47*exposure,1.,max(way,.9*stone));
          bounce=mix(grass*exposure,mix(wetRoad,paving,stone),hard)*mix(vec3(.78,.91,.81),vec3(.66,.95,1.04),hard);
          // A puddle has the strip of sky in it, whole, up to its edge.
          bounce=mix(bounce,light*(.88+.24*bumps(h.at.xz*7.+h.clock*vec2(1.3,.9))),h.under.pool*(1.-stone)*(1.-pool));
          if(pool>0.){ bounce=mix(bounce,waterOf(h,bearing,r),pool); air*=1.-.58*pool; }
          // The ground about him is no lighter than it was: what hides him hides him. Only a way's gutters come nearer, and show him its edge.
          bounce*=smoothstep(3.8,mix(9.,mix(7.2,5.2,min(1.,stands)),way*(1.-stone)),r);
        } else {
          // Rain runs in long dark streaks down stone; only what turns up gives a little of the strip back.
          float upright=1.-smoothstep(.02,.17,abs(h.face.y)), run=bumps(vec2(h.at.x*.94+h.at.z*1.31,h.at.y*.38));
          // The strip is not as bright on every side: a box shows its corner, and its wet lid (outside look at 336, row 11: "flat black cut-outs").
          float glint=(.040+.122*run)*(.60+.52*dot(h.face.xz,vec2(.6,-.8)))*upright+.185*smoothstep(.65,.98,h.face.y);
          bounce=lives ? vec3(0.) : pearl*smoothstep(1.25,1.82,r)*glint*(.64+.25*channel+.19*(1.-smoothstep(.1,1.2,h.lay.x)))*(1.-smoothstep(13.,25.,r));
          base*=1.-.11*upright*channel;
          if(h.ground) bounce*=smoothstep(3.8,5.,r);
        }
        // Far off the ground gives back whatever burns there.
        bounce=mix(bounce,bounce*vec3(1.6,.96,.52),.85*(1.-pool)*smoothstep(.40,.88,glowAt(h.ray))*smoothstep(9.,24.,r));
        // What is drawn ends ${p.far} m before him, by a plane: a tree whose trunk stands past it had the near half of its crown in the sky and nothing under it. So all that stands goes over into the air
        // well before that, the slower the taller it may be; what only stands for a thing farther off (SAYS.far) does not.
        float z=metresAt(h.uv)*34./far, ends=beyond ? clamp((own.a-${B.far.toFixed(3)})*${(1/(B.lost-B.far)).toFixed(1)},0.,1.) : smoothstep(h.ground || pool>0. ? 26. : 17.,33.6,z);
        vec3 seen=max(base,laid((bounce*(1.-.68*drift-.31*farRain)+air)*open));
        seen=mix(seen,laid(end),ends);
        if(moonAt.z>0.) seen+=laid(moonOn(h,pool)*open*(1.-.5*farRain));
        return mix(seen,c+airBefore(h,feet)*open*(1.-bolt),keep);
      }
      /*:dark*/`,mm=p.far*.9,Q={foot:8.5,high:2.3,wide:17,from:400,whole:60,rows:7,cols:5,gap:1.7},hm=.047,gm={beside:2.2,over:1.5,frame:.42,lamps:.3,of:{iron:0,leg:-1,face:-2,frame:-3,lamp:-4},behind:{iron:.09,face:.05,frame:.025}},_m={by:.014,at:[4,7,11,16,23,32,44,60,80],most:.17,from:Q.whole,whole:105},eh=2*Math.tan(p.fovDegrees*Math.PI/360)/p.rows;function th(e,t,n,r){let i=e*eh/t,a=Math.max(0,Math.min(1,(i-.7)/.5)),o=Math.atan2(Math.sin(r-n),Math.cos(r-n)),s=Math.abs(o)>Math.PI/2?o-Math.sign(o)*Math.PI:o;return{scale:Math.max(1,i),turn:n+s*a*a*(3-2*a),behind:Math.abs(o)>Math.PI/2}}var nh=(e,t)=>Math.cos(t-e)<0;function rh(e){let t=e.map(()=>!1),n=[],r=e.map((e,t)=>t).sort((t,n)=>Number(e[t].after??!1)-Number(e[n].after??!1)||e[t].away-e[n].away||t-n);for(let i of r){let r=e[i];n.some(e=>r.says!==void 0&&r.says===e.says||Math.abs(Math.atan2(Math.sin(r.to-e.to),Math.cos(r.to-e.to)))<r.half+e.half+ih.beside&&r.low<e.high+ih.over&&e.low<r.high+ih.over)||(t[i]=!0,n.push(r))}return t}var ih={beside:.012,over:.006,fades:2.5},ah={from:58},oh={size:.55,foot:5.3,from:230,haze:.82},sh={...ei.turns,haze:.5},ch={A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[31,2,4,2,1,17,14],4:[2,6,10,18,31,2,2],5:[31,16,30,1,1,17,14],6:[6,8,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,2,12]};function lh(e,t){let n=e.toUpperCase().replace(/[^A-Z0-9 ]/g,``),r=n.length*(Q.cols+Q.gap)-Q.gap,i=t?.dot??Math.min(Q.high/Q.rows,Q.wide/r),a=r*i,o=Q.rows*i,s=[],c=[],l=(e,t,n,r,i,a)=>{s.push(e,t,i,n,t,i,n,r,i,e,t,i,n,r,i,e,r,i);for(let e=0;e<6;e++)c.push(a)};[...n].forEach((e,t)=>(ch[e]??[]).forEach((e,n)=>{let r=-a/2+t*(Q.cols+Q.gap)*i,s=o-(n+1)*i;for(let n=0;n<Q.cols;n++){if(!(e&16>>n))continue;let a=n;for(;a+1<Q.cols&&e&16>>a+1;)a++;l(r+n*i,s,r+(a+1)*i,s+i*1.02,0,t+1),n=a}}));let{of:u}=gm,d=a/2+gm.beside*i,[f,p,m]=[-gm.over*i,o+gm.over*i,gm.frame*i];l(-d,f,d,p,0,u.face);for(let[e,t,n,r]of[[-d-m,p,d+m,p+m],[-d-m,f-m,d+m,f],[-d-m,f,-d,p],[d,f,d+m,p]])l(e,t,n,r,0,u.frame);for(let e of[-1,1]){let t=e*gm.lamps*a;l(t-.2*i,p+m,t+.2*i,p+1.1*i,0,u.frame),l(t-1.1*i,p+1.1*i,t+1.1*i,p+1.7*i,0,u.frame),l(t-.8*i,p+.7*i,t+.8*i,p+1.15*i,0,u.lamp)}let h=t===void 0?.62*a/2:.8*a/2,g=t===void 0?-.95:-t.legs-.4,_=Math.max(.1,.42*i);for(let e of[-1,1])l(e*h-_,g,e*h+_,f,0,u.iron),t===void 0&&l(e*h-.42,-15,e*h+.42,f,0,u.leg);return{position:new Float32Array(s),lit:new Float32Array(c),width:a,dot:i}}function uh(e,t=()=>-99){let n=new en,r={value:0},i=e.map(({text:e,behind:t,at:i,facing:a,fails:o,hut:s,dark:c,turn:l,ribs:u})=>{let d=e=>{let{position:t,lit:n,dot:r,width:i}=lh(e,l?{dot:sh.dot,legs:sh.foot}:void 0),a=new mn;return a.setAttribute(`position`,new dr(t,3)),a.setAttribute(`lit`,new dr(n,1)),{says:e,dot:r,width:i,geometry:a}},f=d(e),m=t===void 0?f:d(t),{geometry:h}=f,g={value:0},_={value:0},v={value:0},y=new U({side:2,uniforms:{...pt(`breach`).lightUniforms,clock:r,far:g,back:_,hid:v,large:{value:new lr(f.width,Q.rows*f.dot)},dims:{value:s?oh.haze:l?sh.haze:.26},reach:{value:s?oh.from:l?sh.seen:Q.from},tube:{value:c?new W(.03,.036,.042):s?new W(.62,.86,.94):new W(1,.63,.27)},fails:{value:o?1+e.length*7%e.length+Math.floor(e.length/3):-1}},vertexShader:`attribute float lit; varying vec3 world; varying vec2 on; varying float of;
        void main(){
          vec4 w=modelMatrix*vec4(position,1.); of=lit; on=position.xy;
          float behind=lit>.5 || lit<-3.5 ? 0. : lit<-2.5 ? ${gm.behind.frame} : lit<-1.5 ? ${gm.behind.face} : ${gm.behind.iron};
          w.xyz+=normalize(w.xyz-cameraPosition)*behind; world=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
        }`,fragmentShader:`
        ${eu}
        ${fm}
        uniform float clock, far, fails, dims, reach, back, hid; uniform vec3 tube; uniform vec2 large; varying vec3 world; varying vec2 on; varying float of;
        void main() {
          vec3 eye=normalize(world-cameraPosition), air=stripAt(eye);
          float beat=floor(clock*11.), burns=abs(of-fails)<.5 ? step(.62,fract(sin(beat*12.9898)*43758.5453))*.7+.3 : 1.;
          bool letter=of>.5, lamp=of<-3.5, frame=of<-2.5 && !lamp, face=of<-1.5 && of>-2.5, leg=of<-.5 && of>-1.5, iron=!letter && of>-.5;
          // Its legs stand till its gate itself is seen under it.
          if (leg && far<=${(p.far*.94).toFixed(1)} || iron && far>${(p.far*.94).toFixed(1)}) discard;
          const vec3 bare=vec3(.02,.026,.03);
          // The hoods' light runs down the board, and the letters' own lies on it round them.
          vec2 q=on/large; float falls=exp(-pow((abs(q.x)-${gm.lamps.toFixed(2)})/.17,2.))*(.25+.75*clamp(q.y,0.,1.1));
          vec3 c=letter ? mix(tube*(.12+.88*burns),bare,back) : lamp ? mix(tube*1.1,bare,back) : face ? vec3(.013,.017,.018)+tube*(1.-back)*(.022+.085*falls) : frame ? vec3(.050,.058,.060) : bare;
          // The farther, the more of the night's air is before it; the iron is gone first, the board with its letters. What is dark stays darker than the air behind it till it is gone.
          bool lit=(letter || lamp) && back<.5, sign_=letter || lamp || face || frame;
          float haze=lit ? smoothstep(${Q.whole.toFixed(1)}*.4,reach,far)*dims : leg ? .08+.80*smoothstep(${Q.whole.toFixed(1)},reach,far) : sign_ ? .62*smoothstep(${Q.whole.toFixed(1)}*.6,reach,far) : smoothstep(${Q.whole.toFixed(1)}*.4,${Q.whole.toFixed(1)}*1.5,far);
          // It says so to the last pass, which then lays no air on it, and how far it gives way to another (dark.ts).
          gl_FragColor=vec4(screen(mix(c,air,sign_ ? haze : max(haze,hid)),.5),sign_ ? mix(${B.shines.toFixed(2)},${B.gone.toFixed(2)},hid) : 1.);
        }`}),b=new er(h,y);return b.frustumCulled=!1,b.rotation.y=a,b.name=`gate name`,n.add(b),{mesh:b,front:f,rear:m,at:i,facing:a,far:g,back:_,hid:v,hut:s===!0,was:{seen:!1},material:y,foot:s?oh.foot:l?sh.foot:u?ti.ribsFoot:Q.foot,size:s?oh.size:u?.42:1,from:c?ah.from:s?oh.from:l?sh.seen:Q.from,turn:l===!0}}),a=(e,{at:n,foot:r,size:i,turn:a})=>{let[o,s]=[n.x-e.x,n.z-e.z],c=Math.hypot(o,s)||1,l=n.y+r-e.y;if(i!==1||a)return l;let u=Math.min(1,Math.max(0,(c-_m.from)/(_m.whole-_m.from))),d=u===0?0:Math.max(0,..._m.at.filter(e=>e<c-15).map(n=>(t(e.x+o*n/c,e.z+s*n/c)-e.y)/n+_m.by));return Math.max(l,Math.min(c,Q.from)*hm,c*Math.min(_m.most,d)*u*u*(3-2*u))};return{object:n,frame(e,t,o){n.visible=!o;let s=Math.max(0,Math.min(.2,t-r.value));r.value=t;let c=i.filter(({at:t,from:n})=>Math.hypot(t.x-e.x,t.z-e.z)<n),l=rh(c.map(t=>{let{front:n,rear:r,at:i,facing:o,size:s,turn:c,hut:l}=t,[u,d]=[i.x-e.x,i.z-e.z],f=Math.hypot(u,d)||1,p=a(e,t),m=Math.atan2(-u,-d),{says:h,dot:g,width:_}=nh(o,m)?r:n,v=th(f,g*s,o,m),y=s*v.scale/f;return{to:m,half:_/2*y*Math.abs(Math.cos(m-v.turn)),low:p/f,high:p/f+Q.rows*g*y,away:f,after:l,...c&&v.behind?{}:{says:h}}}));for(let e of i){let t=c.indexOf(e),n=t>=0&&!l[t];e.hid.value=!e.was.seen||t<0?Number(n):Math.max(0,Math.min(1,e.hid.value+(n?1:-1)*ih.fades*s)),e.was.seen=t>=0}for(let t of i){let{mesh:n,at:r,facing:i,front:o,rear:s,far:c,back:l,hid:u,size:d,from:f,turn:p}=t,[m,h]=[r.x-e.x,r.z-e.z],g=Math.hypot(m,h)||1,_=a(e,t),v=Math.min(1,mm/g);c.value=g,n.visible=g<f&&u.value<.99,n.position.set(e.x+m*v,e.y+_*v,e.z+h*v);let{dot:y,geometry:b}=nh(i,Math.atan2(-m,-h))?s:o,x=th(g,y*d,i,Math.atan2(-m,-h));n.geometry=b,t.material.uniforms.large.value.set((b===o.geometry?o:s).width,Q.rows*y),n.scale.setScalar(v*d*x.scale),x.behind&&!p&&(n.scale.x*=-1),l.value=x.behind&&p?1:0,n.rotation.y=x.turn}},dispose(){n.removeFromParent();for(let{front:e,rear:t,material:n}of i)e.geometry.dispose(),t.geometry.dispose(),n.dispose()}}}var dh=p.far*.95;function fh({bars:e,blocks:t}){let n=[],r=[],i=[],a=(e,t,a,o)=>{n.push(...e),r.push(...t),i.push(a,o)};for(let{a:t,b:n,thick:r}of e)a(t,n,1,r),a(t,n,-1,r),a(n,t,1,r),a(t,n,1,r),a(n,t,1,r),a(n,t,-1,r);let o=(...e)=>{for(let t=2;t<e.length;t++)for(let n of[e[0],e[t-1],e[t]])a(n,n,0,0)};for(let{at:e,half:[n,r],turn:i,high:a,top:s}of t){let[t,c]=[Math.cos(i),Math.sin(i)],l=(n,r,i)=>[e.x+n*t+i*c,r,e.z-n*c+i*t],u=s===`rock`?.45:1,d=[[-1,-1],[1,-1],[1,1],[-1,1]];if(d.forEach(([e,t],i)=>{let[s,c]=d[(i+1)%4];o(l(e*n,0,t*r),l(s*n,0,c*r),l(s*n*u,a,c*r*u),l(e*n*u,a,t*r*u))}),s!==`roof`)continue;let f=n>=r,p=a*(1+h.roof),[m,g]=f?[l(-n*.9,p,0),l(n*.9,p,0)]:[l(0,p,-r*.9),l(0,p,r*.9)];if(f){for(let e of[-1,1])o(l(-n,a,e*r),l(n,a,e*r),g,m);for(let[e,t]of[[-1,m],[1,g]])o(l(e*n,a,-r),l(e*n,a,r),t)}else{for(let e of[-1,1])o(l(e*n,a,-r),l(e*n,a,r),g,m);for(let[e,t]of[[-1,m],[1,g]])o(l(-n,a,e*r),l(n,a,e*r),t)}}return{position:new Float32Array(n),other:new Float32Array(r),by:new Float32Array(i)}}function ph(e,t){let{position:n,other:r,by:i}=fh(e),a=new mn;a.setAttribute(`position`,new dr(n,3)),a.setAttribute(`other`,new dr(r,3)),a.setAttribute(`by`,new dr(i,2));let o=new U({side:2,uniforms:{...pt(`breach`).lightUniforms,rows:{value:t}},vertexShader:`
      attribute vec3 other; attribute vec2 by; uniform vec2 rows; varying vec3 world; varying float away;
      // Where it is drawn: on its bearing at the edge of what is drawn, from afar higher than it is (standsHigher), its foot on the last of the ground.
      vec3 onSky(vec3 p, out float far) {
        vec2 d=p.xz-cameraPosition.xz; far=max(length(d),.01);
        float k=min(1.,${dh.toFixed(1)}/far), high=p.y*sqrt(max(far/${h.as.toFixed(1)},1.));
        return vec3(cameraPosition.x+d.x*k, p.y<.5 ? cameraPosition.y-1.75 : cameraPosition.y+(high-cameraPosition.y)*k, cameraPosition.z+d.y*k);
      }
      void main() {
        float far, end; vec3 p=onSky(position,far); away=far; world=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        if(by.y>0.) {
          // A bar is as thick as it is from there, and never thinner than a point of the print.
          vec4 q=projectionMatrix*viewMatrix*vec4(onSky(other,end),1.);
          vec2 way=(q.xy/max(q.w,.001)-gl_Position.xy/max(gl_Position.w,.001))*vec2(rows.x/rows.y,1.);
          float k=min(1.,${dh.toFixed(1)}/far), half_=max(.5*by.y*k*projectionMatrix[1][1]/max(gl_Position.w,.001),1.15/rows.y);
          vec2 out_=length(way)<1e-5 ? vec2(1.,0.) : normalize(vec2(-way.y,way.x));
          gl_Position.xy+=out_*by.x*half_*vec2(rows.y/rows.x,1.)*gl_Position.w;
        }
        if(far>${h.far.toFixed(1)}) gl_Position=vec4(0.,0.,2.,1.);
      }`,fragmentShader:`
      ${eu}
      ${fm}
      varying vec3 world; varying float away;
      void main() {
        vec3 eye=normalize(world-cameraPosition), air=stripAt(eye);
        // Blacker than the sky it stands on, and the farther the more of the night's air before it.
        float haze=max(.24*smoothstep(120.,${h.far.toFixed(1)},away),1.-smoothstep(${h.near[0].toFixed(1)},${h.near[1].toFixed(1)},away));
        if(away<${h.near[0].toFixed(1)}) discard;
        gl_FragColor=vec4(screen(mix(vec3(.004,.006,.008),air,haze),.5),${B.far});
      }`}),s=new er(a,o);return s.frustumCulled=!1,s.renderOrder=-2,s.name=`his skyline`,{object:s,frame(e){s.visible=!e},dispose(){s.removeFromParent(),a.dispose(),o.dispose()}}}var mh=p.far*.93,hh=1.7,gh={from:{1:3.5,2:3.74,3:4.46},before:4,high:44};function _h(e,t,n){let r=et(Math.round(Math.abs(e.x)*7+Math.abs(e.z)*13)+101*t),[i,a,o,s,c,l,u]=[.62+.5*r(),.8+.9*r(),t%2==0?1:-1,10+34*r(),.25+.45*r(),.25+.3*r(),6.28*r()];return([e,t,r])=>{let d=Math.max(0,Math.min(1,t/170)),f=1-l*Math.exp(-(((d-c)/.1)**2));return[o*(e*(1+(a-1)*d)*f+s*d*d+5*Math.sin(d*9+u)*d),t*i,r>gh.from[n]?r+gh.before:r]}}function eg(e){let t=nu(),n=new en,r={value:0},i=new U({side:2,uniforms:{...pt(`breach`).lightUniforms,clock:r},vertexShader:`
      attribute vec4 paint; uniform float clock; varying vec3 world, ink; varying float high; varying vec3 lay;
      void main() {
        vec3 p=position; high=clamp(p.y/170.,0.,1.); lay=p; p.z*=.25;
        // It leans with the wind and breathes, the more the higher.
        p.x+=high*high*(5.*sin(clock*.11)+2.4*sin(clock*.29+p.y*.05)); p.y+=high*1.6*sin(clock*.19+p.x*.04);
        vec4 w=modelMatrix*vec4(p,1.); world=w.xyz; ink=paint.rgb; gl_Position=projectionMatrix*viewMatrix*w;
      }`,fragmentShader:`
      ${eu}
      uniform float clock; varying vec3 world, ink; varying float high; varying vec3 lay;
      float spark(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float waft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(spark(i),spark(i+vec2(1.,0.)),f.x),mix(spark(i+vec2(0.,1.)),spark(i+vec2(1.,1.)),f.x),f.y); }
      float licks(vec2 p){ return .62*waft(p)+.38*waft(p*2.3+7.1); }
      void main() {
        vec3 eye=normalize(world-cameraPosition), air=horizon(eye,clock)+dp.fog.colour;
        // Its foot is the fire's, never quite still; above it is soot, darker than the sky it stands on.
        float hot=max(0.,ink.r-max(ink.g,ink.b)), flicker=.86+.09*sin(clock*7.3+world.x*3.)+.05*sin(clock*13.7+world.y*5.);
        vec3 c=ink*(.34+.4*hot*flicker);
        // 516 (playtest far-10, 2026-12-27: "the far fire at the gate looks like cut paper"): its flames are no flat shapes. They run up out of the foot, brightest there, tear at their tips, and never hold an edge.
        if (lay.z>${(gh.before+3).toFixed(1)}) {
          float up=clamp(lay.y/${gh.high.toFixed(1)},0.,1.), n=licks(vec2(lay.x*.11+sin(clock*.7+lay.y*.07)*.35, lay.y*.075-clock*1.5));
          if (n<up*.78-.06) discard;
          float heat=clamp(1.12-up*1.05+(n-.5)*.95,0.,1.);
          vec3 fire=mix(vec3(.3,.03,.006),vec3(.92,.27,.03),smoothstep(.12,.7,heat));
          fire=mix(fire,vec3(1.,.43,.07),smoothstep(.82,1.,heat));
          // A light, and no painted thing with the night's air before it (storm.ts lets it through as one, by its red).
          gl_FragColor=vec4(screen(fire*flicker,.6),${B.far});
          return;
        }
        float haze=mix(.34,.12,smoothstep(0.,.5,high))*(1.-.86*smoothstep(.12,.5,hot));
        gl_FragColor=vec4(screen(mix(c,air,haze),.6),${B.far});
      }`}),a=e.map(({at:e,strength:r},a)=>{let s=new F({night:!0,stock:t});o.smoke(s,r),s.reshape(_h(e,a,r));let c=s.finish(!1),l=new er(c.geometry,i);return l.frustumCulled=!1,l.renderOrder=-1,n.add(l),{mesh:l,at:e}});return{object:n,frame(e,t,i){n.visible=!i,r.value=t;for(let{mesh:t,at:n}of a){let[r,i]=[n.x-e.x,n.z-e.z],a=mh/Math.max(Math.hypot(r,i)||1,mh);t.position.set(e.x+r*a,e.y-hh,e.z+i*a),t.scale.setScalar(a),t.rotation.y=Math.atan2(-r,-i)}},dispose(){n.removeFromParent();for(let{mesh:e}of a)e.geometry.dispose();i.dispose()}}}var tg={earth:{count:30,size:.13,up:5,out:1.2,tones:[[.34,.29,.23],[.85,.79,.67]],hangs:.9,falls:9.8},water:{count:26,size:.08,up:5.2,out:.8,tones:[[.4,.46,.5],[.72,.78,.8]],hangs:1,falls:9.8},stone:{count:22,size:.09,up:2.6,out:2.6,tones:[[.5,.51,.52],[1,1,.97]],hangs:.6,falls:9.8},wood:{count:20,size:.1,up:2.2,out:2,tones:[[.5,.38,.25],[.95,.8,.58]],hangs:.7,falls:9.8},metal:{count:16,size:.05,up:2,out:2.8,tones:[[.6,.5,.3],[.95,.85,.6]],hangs:.35,falls:6},hide:{count:30,size:.08,up:1.5,out:1.7,tones:[[.1,.014,.012],[1,.94,.82]],hangs:.5,falls:5},leaves:{count:20,size:.14,up:1.8,out:1.4,tones:[[.2,.32,.19],[.55,.72,.46]],hangs:1.1,falls:4},rain:{count:0,size:.016,up:0,out:0,tones:[[.8,.86,.9],[1,1,1]],hangs:.14,falls:1.5}},ng=Object.keys(tg),rg=6,ig={every:.5,to:20,long:.32,aside:.04},ag=[.75,.16,.2],og=72,sg=.035;function cg(e){let t=new en,n=([e,t])=>{let n=new mn,r=[[-.5,-.3,.1],[.5,-.2,-.1],[0,.6,0],[.1,-.2,.5],[-.1,-.1,-.5]];return n.setAttribute(`position`,new V(r.flat(),3)),n.setAttribute(`normal`,new V(r.flatMap(()=>[0,1,0]),3)),n.setAttribute(`flesh`,new V(r.flatMap((n,r)=>[...r%2==0?t.map(e=>e*rg):e,.6]),4)),n.setAttribute(`mark`,new V(r.map(()=>0),1)),n.setIndex([0,1,2,1,0,2,3,4,2,4,3,2]),n},r=new Map(ng.map(r=>{let i=new tn(n(tg[r].tones),e,og);return i.frustumCulled=!1,i.visible=!1,t.add(i),[r,{mesh:i,bits:[]}]})),i=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)},[a,o,s,c,l]=[new G,new H,new W,new W(0,1,0),new W(0,0,1)],u=0,d=(e,t)=>{let{bits:n}=r.get(e);n.length>=og&&n.shift(),n.push(t)},f=(e,t,n,r,a,o)=>{let s=tg[e],c=sg*t.distanceTo(n);for(let n=0;n<s.count;n++){let[l,u,f]=[i(a,n)*Math.PI*2,.35+.65*i(a,n+40),i(a,n+80)],p=new W(Math.sin(l)*s.out*f,s.up*u,Math.cos(l)*s.out*f).addScaledVector(r,.35*s.out),m=Math.min(c,s.size*(.6+1.1*i(a,n+120))),h=e=>new W(i(a,n+e)-.5,i(a,n+e+40)-.5,i(a,n+e+80)-.5).normalize();d(e,{at:t.clone(),v:p,born:o,size:new W(m,m*1.6,m),turn:new H().setFromAxisAngle(h(200),2*l),axis:h(400),spin:(i(a,n+160)-.5)*14,floor:e===`earth`||e===`water`?t.y:t.y-3})}};return{object:t,off(e,t,n,r,i){let a=n.clone().multiplyScalar(-1);f(`hide`,e.clone().addScaledVector(a,.03),t,a,r,i)},flown(e,t,n,r,a){let o=new W(e.from.x,e.from.y,e.from.z),s=new W(e.at.x,e.at.y,e.at.z),u=s.clone().sub(o),p=u.length();if(p<1e-6)return;u.multiplyScalar(1/p);let m=u.clone().multiplyScalar(-1).setY(0);if(e.in!==null&&f(e.in,s,o,m,t,n),e.leaves!==void 0&&f(`leaves`,new W(e.leaves.x,e.leaves.y,e.leaves.z),o,u.clone().setY(0).multiplyScalar(.6),t+3,n),!r)return;let[h,g,_]=ag,v=1-a,y=new W().crossVectors(u,c).normalize(),b=o.clone().addScaledVector(u,h).addScaledVector(y,g*v).addScaledVector(c,-_*v),x=s.clone().sub(b),S=x.length();x.multiplyScalar(1/S);let C=new H().setFromUnitVectors(l,x);for(let e=.3,r=0;e<Math.min(ig.to,S);e+=ig.every,r++){let a=new W((i(t,r)-.5)*ig.aside,(i(t,r+50)-.5)*ig.aside,0),o=tg.rain.size*(.5+e/7);d(`rain`,{at:b.clone().addScaledVector(x,e).add(a),v:a.clone().multiplyScalar(9),born:n+.0015*e,size:new W(o,o,ig.long*(.7+.6*i(t,r+90))),turn:C,axis:c,spin:0,floor:-1/0})}},frame(e){let t=Math.min(.1,Math.max(0,e-u));u=e;for(let[n,{mesh:i,bits:c}]of r){let r=tg[n],l=0;for(let n=c.length-1;n>=0;n--){let u=c[n],d=e-u.born;if(d>r.hangs*2||u.at.y<u.floor&&u.v.y<0){c.splice(n,1);continue}d>0&&(u.v.y-=r.falls*t,u.at.addScaledVector(u.v,t));let f=Math.max(0,1-Math.max(0,d-r.hangs*.5)/r.hangs);a.compose(u.at,u.spin===0?u.turn:o.setFromAxisAngle(u.axis,u.spin*d).multiply(u.turn),s.copy(u.size).multiplyScalar(f)),i.setMatrixAt(l++,a)}i.count=l,i.visible=l>0,l>0&&(i.instanceMatrix.needsUpdate=!0)}},dispose(){t.removeFromParent();for(let{mesh:e}of r.values())e.geometry.dispose(),e.dispose()}}}var lg={letters:.26,high:.44,step:.5,top:2.62,longest:2.1,margin:.13,point:.26,thick:.05},ug={half:.065,over:.2,foot:[.62,.17,.3]},dg={middle:2.36,flat:1.72,high:.6,name:{letters:.25,at:.095},kind:{letters:.135,at:-.165},alone:0,longest:1.5,margin:.12,thick:.04,arm:.12},fg={board:[.86,.8,.62],hung:[.6,.56,.44],edge:[.42,.33,.2],post:[.3,.24,.17],stone:[.42,.41,.37],cap:[.62,.2,.13]},pg=`Dinopark Name`,mg=80;function hg(e){let t=document.createElement(`canvas`);t.width=1024,t.height=mg*(e.length+1);let n=t.getContext(`2d`);n.fillStyle=`#000`,n.fillRect(0,0,t.width,t.height),n.fillStyle=`#fff`,n.font=`70px "${pg}", "Arial Black", Arial, sans-serif`,n.letterSpacing=`3px`,n.textBaseline=`alphabetic`;let r=n.measureText(`H`).actualBoundingBoxAscent,i=new Map;return e.forEach((e,a)=>{let o=Math.min(t.width-4,n.measureText(e).width),s=mg*a+(mg+r)/2;n.fillText(e,2,s,t.width-4),i.set(e,{v0:1-(s+3)/t.height,v1:1-(s-r-3)/t.height,u1:(o+4)/t.width,wide:o/r})}),{canvas:t,lines:i}}function gg(e,t=[]){let n=new en;n.name=`signposts`;let r=!1,i=[];return Promise.all([li(()=>import(`./sheet-C4Ur5FHT.js`),__vite__mapDeps([0,1]),import.meta.url),li(()=>import(`./faces-D69VAECn.js`),__vite__mapDeps([2,3]),import.meta.url)]).then(([{loadFaces:e},{FONT:t}])=>e([{family:pg,url:t.url(`LilitaOne`)}])).then(()=>{if(r)return;let a=e=>e.toUpperCase(),{canvas:o,lines:s}=hg([...new Set([...e.flatMap(e=>e.boards.map(e=>e.text)),...t.flatMap(e=>[e.name,...e.kind===null?[]:[e.kind]])].map(a))]),c=[.99,mg*.5/o.height],[l,u,d,f]=[[],[],[],[]],p=(e,t,n,r=[c,c,c])=>e.forEach((e,i)=>{l.push(...e),u.push(...t),f.push(...n),d.push(...r[i])}),m=(e,t,n,r,i,a,o=[c,c,c,c])=>{p([e,t,n],i,a,[o[0],o[1],o[2]]),p([e,n,r],i,a,[o[0],o[2],o[3]])},h=({at:e},t,n,r,i,a,o)=>{let s=[-t[2],0,t[0]],c=(i,a,o)=>[e.x+t[0]*n*i+s[0]*r*a,e.y+o,e.z+t[2]*n*i+s[2]*r*a];for(let[e,n,r,l,u]of[[-1,1,1,1,s],[1,-1,-1,-1,[-s[0],0,-s[2]]],[1,1,1,-1,t],[-1,-1,-1,1,[-t[0],0,-t[2]]]])m(c(e,n,i),c(r,l,i),c(r,l,a),c(e,n,a),u,o);m(c(-1,1,a),c(1,1,a),c(1,-1,a),c(-1,-1,a),[0,1,0],o)};for(let t of e){let e=[Math.cos(t.facing),0,-Math.sin(t.facing)],n=lg.top+lg.high/2+ug.over;h(t,e,ug.foot[0],ug.foot[1],-.25,ug.foot[2],fg.stone),h(t,e,ug.half,ug.half,0,n,fg.post),h(t,e,ug.half*1.5,ug.half*1.5,n-.02,n+.07,fg.cap),t.boards.forEach((e,n)=>{let r=s.get(a(e.text)),i=Math.min(lg.longest,r.wide*lg.letters),[o,c]=[ug.half+lg.margin,ug.half+lg.margin+i],[l,u]=[c+lg.margin*.6,c+lg.margin*.6+lg.point],[d,f,h]=[t.at.y+lg.top-n*lg.step,lg.high/2,lg.thick/2],g=[Math.sin(e.to),0,Math.cos(e.to)];for(let e of[1,-1]){let n=[-g[2]*e,0,g[0]*e],i=(e,r)=>[t.at.x+g[0]*e+n[0]*h,d+r,t.at.z+g[2]*e+n[2]*h],a=f*.5*(lg.letters/.26)*1.18,[s,_]=e>0?[0,r.u1]:[r.u1,0];m(i(0,-f),i(l,-f),i(l,-a),i(0,-a),n,fg.board),m(i(0,a),i(l,a),i(l,f),i(0,f),n,fg.board),m(i(0,-a),i(o,-a),i(o,a),i(0,a),n,fg.board),m(i(c,-a),i(l,-a),i(l,a),i(c,a),n,fg.board),m(i(o,-a),i(c,-a),i(c,a),i(o,a),n,fg.board,[[s,r.v0],[_,r.v0],[_,r.v1],[s,r.v1]]),p([i(l,-f),i(u,0),i(l,f)],n,fg.board)}let _=(e,n,r)=>[t.at.x+g[0]*e-g[2]*h*r,d+n,t.at.z+g[2]*e+g[0]*h*r];m(_(0,f,1),_(l,f,1),_(l,f,-1),_(0,f,-1),[0,1,0],fg.edge),m(_(0,-f,-1),_(l,-f,-1),_(l,-f,1),_(0,-f,1),[0,-1,0],fg.edge);for(let e of[f,-f])m(_(l,e,1),_(u,0,1),_(u,0,-1),_(l,e,-1),[g[0]*.7,Math.sign(e)*.7,g[2]*.7],fg.edge)})}for(let e of t){let t=[Math.sin(e.out),0,Math.cos(e.out)],n=e.flat?[t[2],0,-t[0]]:t,r=(e.kind===null?[{text:e.name,letters:dg.name.letters,at:dg.alone}]:[{text:e.name,...dg.name},{text:e.kind,...dg.kind}]).map(e=>({...e,line:s.get(a(e.text))})).map(e=>({...e,words:Math.min(dg.longest,e.line.wide*e.letters)})),i=Math.max(...r.map(e=>e.words))+dg.margin*2,o=e.flat?dg.flat:dg.middle,[c,l]=[e.at.y+o,dg.high/2],u=e.flat?-i/2:e.from+dg.arm,d=e.flat?{x:e.at.x+t[0]*(e.from+.09),z:e.at.z+t[2]*(e.from+.09)}:e.at,f=e=>({at:{x:d.x+n[0]*e,y:0,z:d.z+n[2]*e}});if(e.post&&h(e,n,.05,.05,-.3,o+l+(e.flat?.05:.2),fg.post),!e.flat){let[t,r]=[e.post?0:e.from-.3,u+i];h(f((t+r)/2),n,(r-t)/2,.028,c+l+.06,c+l+.115,fg.post);for(let e of[u+.12,u+i-.12])h(f(e),n,.014,.014,c+l-.01,c+l+.07,fg.post)}h(f(u+i/2),n,i/2,dg.thick/2,c-l,c+l,fg.hung);for(let e of[1,-1]){let t=[-n[2]*e,0,n[0]*e],a=dg.thick/2+.006,o=(e,r)=>[d.x+n[0]*e+t[0]*a,c+r,d.z+n[2]*e+t[2]*a];for(let{line:n,words:a,letters:s,at:c}of r){let[r,l,d]=[u+(i-a)/2,u+(i+a)/2,s*.59],[f,p]=e>0?[0,n.u1]:[n.u1,0];m(o(r,c-d),o(l,c-d),o(l,c+d),o(r,c+d),t,fg.hung,[[f,n.v0],[p,n.v0],[p,n.v1],[f,n.v1]])}}}let g=new mn;for(let[e,t,n]of[[`position`,l,3],[`normal`,u,3],[`ink`,f,3],[`uv`,d,2]])g.setAttribute(e,new V(t,n));let _=new _n(o);_.colorSpace=``,_.minFilter=ur;let v=new U({side:2,uniforms:{...pt(`breach`).lightUniforms,names:{value:_}},vertexShader:`
        attribute vec3 ink; varying vec3 world, norm, paint; varying vec2 at;
        void main() { vec4 w=modelMatrix*vec4(position,1.); world=w.xyz; norm=normal; paint=ink; at=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,fragmentShader:`
        ${eu}
        uniform sampler2D names; varying vec3 world, norm, paint; varying vec2 at;
        void main() {
          vec3 ray=world-cameraPosition; float r=length(ray); if(r>=dp.fog.far) discard;
          vec3 eye=ray/r, n=normalize(norm), c, glow, bounce; vec2 spot; float colour, light, torch;
          // The letters a little bolder than drawn, so that a small far one closes up dark and not pale.
          float letter=smoothstep(.12,.55,texture2D(names,at,-1.).r);
          // Weather: the paint gone in runs from the top.
          float run=fract(sin(floor(dot(world.xz,vec2(17.3,23.1)))*91.7)*437.5);
          vec3 base=paint*(.94+.06*run)*(1.-.93*letter);
          // As a painted coat is: within a few steps it is known in the dark for what it is (wetSkin.ts).
          wetHide(base,vec4(base,1.),.3,n,world,eye,r,.5,c,glow,spot,colour,light,bounce,torch);
          // Road paint: it gives the light you carry back to you from farther than anything else does, so that a post is read from its path and not from
          // under it (playtest two-2: "finger posts are black on black until you are under them").
          c+=base*.21*smoothstep(.06,.45,clamp(dot(-eye,n),0.,1.))*(1.-smoothstep(9.,21.,r));
          gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),1.);
        }`}),y=new er(g,v);y.name=`signposts`,i.push(g,_,v),n.add(y)}),{object:n,dispose(){r=!0,n.removeFromParent();for(let e of i)e.dispose()}}}var _g=(e,t,n)=>{let r=t.map(({bones:t,at:[r,i,a],w:o,h:s})=>[e.vertex([r+o,i-.45*o,a],t,n,.35),e.vertex([r,i+s,a-.9*s],t,n,1),e.vertex([r-o,i-.45*o,a],t,n,.35)]);for(let t=1;t<r.length;t++)for(let n of[0,1]){let[i,a,o,s]=[r[t-1][n],r[t-1][n+1],r[t][n],r[t][n+1]];e.tri(i,a,o),e.tri(a,s,o)}},e_={...se.velociraptor,skull:{scale:[.62,.72,.76],at:[0,.02,.09]},eye:[.115,.055,.2,.013],arm:{at:[.105,-.16,.6],upper:.19,fore:.19,thick:.045,claw:.075},coat:{back:[.15,.17,.18],flank:[.25,.28,.28],belly:[.42,.37,.3]},mark:{ink:8002834,cut(e,t,n){let r=lt(n,`crest`),i=1+.75*r;for(let t=0;t<(r?4:0);t++){let n=[0,.028,-.028,0][t],i=(.25+.16*r)*(1-.13*t);e.as(N.grown,()=>e.blade([[K.head,1]],[n,.4-.012*t,1.09-.045*t],[2.6*n,.4+i*(.94-.16*t),1.02-.05*t-i*(.5+.17*t)],[.006,.008,.052],t%2?[.11,.1,.09]:[.2,.17,.13],1))}let a=[[K.head,1]],o=[[K.neck2,.6],[K.head,.4]],s=[[K.neck1,.3],[K.neck2,.7]],c=[[K.chest,.25],[K.neck1,.75]];_g(e,[{bones:a,at:[0,.405,1.07],w:.012,h:.004},{bones:a,at:[0,.408,1.02],w:.03,h:.03*i},{bones:a,at:[0,.4,.97],w:.034,h:.05*i},{bones:o,at:[0,.372,.93],w:.034,h:.028*i},{bones:o,at:[0,.335,.885],w:.036,h:.052*i},{bones:s,at:[0,.29,.84],w:.036,h:.03*i},{bones:s,at:[0,.24,.79],w:.036,h:.05*i},{bones:c,at:[0,.195,.73],w:.034,h:.026},{bones:c,at:[0,.17,.66],w:.026,h:.034},{bones:c,at:[0,.155,.58],w:.012,h:.004}],[.12,.1,.09]),e.tone=[.09,.08,.072];for(let[t,n]of[[K.foreL,1],[K.foreR,-1]])for(let r=0;r<4;r++)e.blade([[t,1]],[n*.012,-.03-r*.045,-.015],[n*.03,-.075-r*.05,-.15+r*.022],[0,.02,0]);for(let t=0;t<5;t++){let n=-1.4-t*.12;for(let r of[-1,1])e.blade([[K.tail4,1]],[0,.03,n],[r*(.09-t*.008),.02,n-.16],[0,0,.035])}}}},t_={...se.dilophosaurus,skull:{scale:[.86,1,1.12],at:[0,.03,.14]},eye:[.16,.085,.315,.018],arm:{at:[.15,-.24,.98],upper:.3,fore:.27,thick:.062,claw:.1},coat:{back:[.14,.17,.155],flank:[.24,.27,.235],belly:[.4,.37,.29]},mark:{ink:7154196,cut(){}}},n_={...se.gallimimus,eye:[.09,.05,.1,.02],mouth:[-.08,.5],arm:{at:[.23,-.17,.46],upper:.3,fore:.32,thick:.05,claw:.1},coat:{back:[.13,.14,.14],flank:[.26,.27,.25],belly:[.33,.32,.27]},mark:{ink:6173719,cut(e){let t=[[K.head,1]],[n,r]=[1.07,1.12];e.form([[r-.13,n+0,.05,.062],[r+0,n+.03,.082,.095],[r+.13,n+.012,.076,.082],[r+.25,n-.015,.05,.05],[r+.42,n-.045,.034,.028],[r+.5,n-.07,.014,.012]],t,(e,t)=>e>2?[.075,.07,.065]:t===3||t===4||t===5?[.42,.39,.32]:[.2,.2,.19]),ma(e,K.head,[.08,n+.05,r+.08],.022);let i=[.085,.08,.075];[[1.02,1.03],[.88,.95],[.7,.9],[.52,.85],[.36,.78]].forEach(([t,n],r)=>e.blade([[r<2||r<4?K.neck2:K.neck1,1]],[0,t,n-.05],[.02*(r%2?1:-1),t-.17,n-.17-.02*r],[.03,.02,0],i,.5));for(let[t,n]of[[K.foreL,1],[K.foreR,-1]])for(let r=0;r<5;r++)e.blade([[t,1]],[n*.02,-.02-r*.065,-.02],[n*.055,-.1-r*.06,-.3+r*.035],[0,.035,0],i,.4);for(let t=0;t<6;t++){let n=-1.7-t*.18;for(let r of[-1,1])e.blade([[t<2?K.tail3:K.tail4,1]],[0,.05,n],[r*(.2-t*.012),0,n-.3],[0,0,.06],i,.35)}}}},r_={...se.compy,eye:[.02,.013,.036,.006],arm:{at:[.028,-.03,.12],upper:.045,fore:.045,thick:.012,claw:.018},coat:{back:[.12,.13,.12],flank:[.24,.26,.22],belly:[.3,.3,.24]},mark:{ink:4864534,cut(e){let t=[[K.head,1]],[n,r]=[.112,.255];e.form([[r-.025,n,.012,.015],[r+.012,n+.006,.021,.023],[r+.045,n+.002,.018,.018],[r+.09,n-.006,.01,.011],[r+.115,n-.01,.004,.005]],t,(e,t)=>t===3||t===4||t===5?[.36,.34,.27]:e>2?[.1,.1,.09]:[.19,.2,.17]),ma(e,K.head,[.0195,n+.012,r+.03],.006)}}};function i_(e){let t=pt(`breach`),n=new U({side:2,uniforms:{...t.lightUniforms,sheet:t.stock.uniforms.sheet},vertexShader:`
      uniform float time;
      attribute vec2 uv2;
      varying vec3 world;
      varying vec2 decal;
      varying float pleat;
      void main(){
        vec3 p=position;
        float k=1.-uv.y;
        float gust=sin(time*1.46+modelMatrix[3].x+modelMatrix[3].z*.24-k);
        float u=uv.x;
        float fold=sin(18.*u-1.67*k+gust*.31)+.55*sin(31.*u-.28*k);
        p.x=p.x*(1.-.42*k)+k*(.11*gust-.136*k);
        p.z+=k*(.16+.103*fold+.28*(u-.56)+.18*gust);
        p.y+=k*(.123*fold+.213*u*u);
        p.y-=.55*u*u;
        world=(modelMatrix*vec4(p,1.)).xyz;
        decal=uv2;
        pleat=.63+.29*fold;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,fragmentShader:`
      ${ft}
      uniform sampler2D sheet;
      varying vec3 world;
      varying vec2 decal;
      varying float pleat;
      void main(){
        vec3 ray=world-cameraPosition;
        float d=length(ray);
        if(d>=dp.fog.far)discard;
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec4 tex=texture2D(sheet,decal);
        if(tex.a<.47)discard;
        vec3 bounce,shine,glow;
        float l;
        vec2 spot;
        illuminate(world,n,ray/d,d,0.,1,0.,l,bounce,shine,glow,spot);
        float edge=1.-smoothstep(.19,.72,length(spot));
        float stain=gl_FrontFacing?.48+.46*edge:.24;
        vec3 dye=mix(vec3(luma(tex.rgb)),tex.rgb,.54);
        vec3 c=dye*(.093+l+.51*bounce)*stain*pleat;
        float grazes=1.-abs(dot(n,ray/d));
        c+=vec3(.065,.105,.135)*grazes*grazes*pleat;
        c+=vec3(.124,.047,.021)*pleat*pleat*min(1.,length(bounce));
        float f=fogAmount(d);
        gl_FragColor=vec4(screen(mix(c+glow,horizon(ray/d,time),f*f)),1.);
      }`}),r=new WeakSet;function i(e){if(e.name!==`prop.lamp`||!(e instanceof er)||r.has(e))return;r.add(e);let t=e.geometry,i=t.getAttribute(`paint`),a=i.count-6;if(i.getW(a)!==le.ad)return;let o=t.getAttribute(`position`),s=t.getAttribute(`uv`),c=new or(o.getX(a+2)-o.getX(a),o.getY(a+2)-o.getY(a),11,5);c.translate(.5*(o.getX(a)+o.getX(a+2)),.5*(o.getY(a)+o.getY(a+2)),o.getZ(a));let l=c.getAttribute(`uv`).clone();for(let e=0;e<l.count;e++)l.setXY(e,gn.lerp(s.getX(a),s.getX(a+2),l.getX(e)),gn.lerp(s.getY(a),s.getY(a+2),l.getY(e)));c.setAttribute(`uv2`,l),t.setDrawRange(0,a),e.add(new er(c,n))}let a=!0;return{hang(){if(a)e.traverse(i),a=!1;else for(let t of e.children[1]?.children??[])i(t)},dispose(){n.dispose()}}}var a_=2.1,o_=(e,t,n)=>{let r=Math.sin(Math.floor(e)*127.1+Math.floor(t)*311.7+n*74.7)*43758.5453;return r-Math.floor(r)};function s_(e){let{corners:t}=e;if(t===void 0)return null;let n=g(t),i=(e.pens??[]).filter(e=>e.look!==void 0),o=(e,t)=>i.find(n=>e>=n.x&&e<n.x+n.span&&t>=n.z&&t<n.z+n.span),s=new Map,c=e=>{let t=s.get(e);return t||s.set(e,t=a(ui(e)).soil),t},l=(e,t)=>t<.5?e.floor:t<.8?e.light:e.shade;return{at:(e,t)=>n({x:e,z:t})!==void 0||o(e,t)!==void 0,stone(e,t){let i=n({x:e,z:t}),a=i===void 0?null:di(i.paving);return a===null?null:r(a,i.joins,e-(Math.floor(e/24)+.5)*24,t-(Math.floor(t/24)+.5)*24,o_(e,t,1),o_(e,t,2))},verge(e,t,r){let i=n({x:e,z:t});return i===void 0||i.edge===0||r>a_*(.5+ai(e/2.6,t/2.6))?null:l(c(i.edge),o_(e,t,3))},floor(e,t){let n=o(e,t);return n===void 0?null:l(a({species:n.species,fence:0,ground:n.look.ground,plants:n.look.plants,sign:0,ink:0}).soil,o_(e,t,4))}}}var c_=1,l_=256,u_={paving:0,planks:0,water:0,rock:.3,gravel:.55,earth:.8,mud:.8,grass:1,thicket:1};function d_({land:e,roofs:t=[],corners:n,pens:r}){let i=e?.bounds??{min:{x:0,z:0},max:{x:1,z:1}},a=Math.max(1,Math.round((i.max.x-i.min.x)/c_))+1,o=Math.max(1,Math.round((i.max.z-i.min.z)/c_))+1,s=e===void 0?null:si(e),c=(t,n)=>e.pads.some(e=>t>e.box.min.x&&t<e.box.max.x&&n>e.box.min.z&&n<e.box.max.z),l=new Uint16Array(a*o*4),u=new Float32Array(a*o),d=pr.toHalfFloat(-99),f=`paving`,p=s_({...n===void 0?{}:{corners:n},...r===void 0?{}:{pens:r}}),m=pr.toHalfFloat(1),h=(e,n)=>t.reduce((t,r)=>e>r.min.x&&e<r.max.x&&n>r.min.z&&n<r.max.z&&(t===null||r.top>t)?r.top:t,null);for(let e=0,t=0;e<o;e++)for(let n=0;n<a;n++,t+=4){let[r,o]=[i.min.x+n*c_,i.min.z+e*c_];l[t+1]=d;let h=s===null?0:ri(s,r,o);n%2==0&&e%2==0&&(f=s===null||c(r,o)?`paving`:ni(s,{x:r,z:o},h)),l[t]=pr.toHalfFloat(h),u[t/4]=h,p!==null&&s!==null&&p.at(r,o)&&(p.floor(r,o)!==null||ii(s,r,o,1.7))&&(l[t+3]=m),l[t+2]=e%2==0?pr.toHalfFloat(u_[f]):l[t+2-a*4]}for(let e of t)for(let t=Math.max(0,Math.ceil(e.min.z-i.min.z));t<Math.min(o,e.max.z-i.min.z);t++)for(let n=Math.max(0,Math.ceil(e.min.x-i.min.x));n<Math.min(a,e.max.x-i.min.x);n++){let r=(t*a+n)*4+1;l[r]=pr.toHalfFloat(Math.max(e.top,pr.fromHalfFloat(l[r])))}let g=new mt(l,a,o,sn,ln);g.magFilter=g.minFilter=cr,g.needsUpdate=!0;let _=f_();return{map:{value:g},frame:{value:new fn(i.min.x-c_/2,i.min.z-c_/2,1/(a*c_),1/(o*c_))},soil:{value:_},heights:u,height:(e,t)=>s===null?0:ri(s,e,t),roofOver:h,dispose:()=>(g.dispose(),_.dispose())}}function f_(){let e=l_,t=et(90217),n=t=>(t%e+e)%e,r=n=>{let r=Float32Array.from({length:n*n},()=>t()),i=(e,t)=>r[t%n*n+e%n];return Float32Array.from({length:e*e},(t,r)=>{let[a,o]=[r%e/e*n,Math.floor(r/e)/e*n],[s,c]=[Math.floor(a),Math.floor(o)],[l,u]=[a-s,o-c].map(e=>e*e*(3-2*e));return(i(s,c)*(1-l)+i(s+1,c)*l)*(1-u)+(i(s,c+1)*(1-l)+i(s+1,c+1)*l)*u})},[i,a,o,s]=[r(5),r(13),r(37),r(3)],c=new Float32Array(e*e).fill(.3);for(let r=0;r<5200;r++){let[r,o]=[t()*e,t()*e];if(i[Math.floor(o)*e+Math.floor(r)]*.6+a[Math.floor(o)*e+Math.floor(r)]*.4<.34+t()*.3)continue;let s=.7+(t()-.5)*1.5,l=5+t()*9,u=.55+t()*.45;for(let t=0;t<l;t++){let[i,a]=[n(Math.round(r+Math.cos(s)*t)),n(Math.round(o+Math.sin(s)*t))];c[a*e+i]=u*(.5+.5*t/l);let d=n(a+1)*e+i;c[d]=Math.min(c[d],.12)}}let l=new Uint8Array(e*e*4);for(let t=0;t<e*e;t++){let e=i[t]*.45+a[t]*.35+o[t]*.2;l[t*4]=Math.round(255*e),l[t*4+1]=Math.round(255*c[t]),l[t*4+2]=Math.round(255*Math.max(0,Math.min(1,1-i[t]*.55-s[t]*.45))),l[t*4+3]=255}let u=new mt(l,e,e,sn);return u.wrapS=u.wrapT=mr,u.magFilter=cr,u.minFilter=ur,u.generateMipmaps=!0,u.needsUpdate=!0,u}var p_=`
      uniform sampler2D earthMap;
      uniform vec4 earthFrame;
      vec3 lie(vec2 xz){ return texture2D(earthMap,(xz-earthFrame.xy)*earthFrame.zw).rgb; }
      float keeps(vec2 xz){ return texture2D(earthMap,(xz-earthFrame.xy)*earthFrame.zw).a; }
      vec3 rise(vec2 xz){
        return normalize(vec3(lie(xz-vec2(.8,0.)).r-lie(xz+vec2(.8,0.)).r,1.6,lie(xz-vec2(0.,.8)).r-lie(xz+vec2(0.,.8)).r));
      }`,m_=new Set([`station.security`,`station.checkpoint`,`line.cabin`,`jeep.road`]);function h_(e){let t={at:{value:new fn(0,0,0,1)},half:{value:new W}},n={value:0},r={value:0},i=et(74531),a=[],o=[];for(let e=0;e<5600;e++){let e=[i()*44,i()*11,i()*44];a.push(...e,...e),o.push(0,.077+.201*i())}let c=new mn;c.setAttribute(`position`,new V(a,3)),c.setAttribute(`tip`,new V(o,1));let l=new U({transparent:!0,depthWrite:!1,uniforms:{...pt(`breach`).lightUniforms,roofAt:t.at,roofHalf:t.half,earthMap:e.map,earthFrame:e.frame,feet:n,thins:r},vertexShader:`
      uniform vec4 lamps[16], tint[16];
      uniform int lampCount;
      uniform float time;
      uniform vec4 roofAt;
      uniform vec3 roofHalf;
      uniform float feet, thins;
      ${p_}
      attribute float tip;
      varying vec4 colour;
      void main(){
        float speed=8.+.091*position.z;
        vec3 p=position;
        p.xz=mod(p.xz-cameraPosition.xz+22.,44.)-22.+cameraPosition.xz;
        p.y=mod(p.y-time*speed,11.)+feet;
        float gust=sin(time*1.28+.17*p.z);
        p+=vec3(-.16-.073*gust,1.,.094)*tip;
        p.x-=(p.y-feet)*.146;
        p.z+=(p.y-feet)*.094;
        float d=length(p-cameraPosition);
        vec3 light=vec3(.30,.48,.64);
        for (int i=0;i<min(5,lampCount);i++) {
          vec3 v=p-lamps[i].xyz;
          v.y*=.62;
          float power=max(0.,1.-dot(v,v)/33.);
          light+=tint[i].rgb*.95*power*power;
        }
        float a= .34*smoothstep(.7,2.8,d)*(1.-smoothstep(6.,21.,d))*smoothstep(0.,.36,p.y-feet)*(1.-.72*thins);
        vec2 in2=p.xz-roofAt.xy;
        vec2 under=abs(vec2(in2.x*roofAt.w-in2.y*roofAt.z,in2.x*roofAt.z+in2.y*roofAt.w));
        if(p.y<roofHalf.y && under.x<roofHalf.x && under.y<roofHalf.z) a=0.;
        if(p.y<lie(p.xz).g) a=0.;
        colour=vec4(light,a*(1.-2.67*tip));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:`varying vec4 colour; void main(){gl_FragColor=colour;}`}),u=new fr(c,l);return u.frustumCulled=!1,{drops:u,feet:n,thins:r,shelter(e){if(e===null)return void t.half.value.set(0,0,0);let[n,r,i]=s(e.asset).size;t.at.value.set(e.at.x,e.at.z,Math.sin(e.facing),Math.cos(e.facing)),t.half.value.set(n*e.scale/2,e.at.y+r*e.scale,i*e.scale/2)}}}var g_=.445;function __(e,t){let n=e.degrees*Math.PI/180,{by:r,hz:[i,a,o]}=fi.shakes,s=n*r*(1+2.2*Math.exp(-e.seconds*2.5)),c=2*Math.PI*t,l=360/Math.PI*Math.atan(Math.tan(n)/(2*g_));return{fov:l,eye:{at:e.at,yaw:e.yaw+s*(Math.sin(c*i)+.5*Math.sin(c*a+1)+1.6*Math.sin(c*o)),pitch:e.pitch+s*(Math.sin(c*i*1.13+2)+.6*Math.sin(c*a*.9)),fovDegrees:l,walked:0,hitSecondsAgo:null}}}function e1(e){let t=pi(e,f);return(n,r)=>{t.frame(r?{...r,eyeHeight:r.y}:{x:n.at.x,z:n.at.z,yaw:n.yaw,pitch:n.pitch,eyeHeight:n.at.y},n.walked,0),r===void 0&&n.roll!==void 0&&(e.rotation.z=n.roll,e.updateMatrixWorld())}}var $=1024,t1=$/8,n1=e=>e.toFixed(4),r1=e=>Math.max(0,Math.min(1,e)),i1=(e,t)=>(t&1023)*$+(e&1023);function a1(e,t,n,r){let i=Float32Array.from({length:n*n},()=>(e()-.5)*r),a=e=>e*e*(3-2*e),o=new Float32Array(n+1);for(let e=0;e<$;++e){let r=e*n/$,s=Math.floor(r),c=a(r-s);for(let e=0;e<n;++e)o[e]=i[s*n+e]*(1-c)+i[(s+1)%n*n+e]*c;o[n]=o[0];for(let r=0;r<$;++r){let i=r*n/$,s=Math.floor(i),c=a(i-s);t[e*$+r]+=o[s]*(1-c)+o[s+1]*c}}}function o1(e,t,n){let r=(i,a,o,s,c,l)=>{let u=o;for(let d=s;d>0;){let f=.025+.091*e(),p=u+(e()-.5)*1.35,m=Math.cos(p)*f*t1,h=Math.sin(p)*f*t1,g=c*t1*(.32+.39*e())*Math.min(1,d/(.26*s)),_=g*3+2;for(let e=Math.floor(a+Math.min(0,h)-_);e<=a+Math.max(0,h)+_;e++)for(let r=Math.floor(i+Math.min(0,m)-_);r<=i+Math.max(0,m)+_;r++){let o=r1(((r-i)*m+(e-a)*h)/(m*m+h*h)),s=r-i-m*o,c=e-a-h*o,l=i1(r,e),u=Math.sqrt(s*s+c*c)-g+2.8*n[l];u<.6?t[l]=Math.min(t[l],.025+Math.max(0,u)*.29):u<1.9&&c+s*.5<0&&t[l]>.28?t[l]=Math.max(t[l],.77+n[l]):u<g+1.5&&(t[l]=Math.min(t[l],.26+.08*u+n[l]))}i+=m,a+=h,d-=f,u+=(e()-.5)*.72+.16*(o-u),l&&e()<.092&&r(i,a,p+(e()<.5?-1:1)*1.15,.12+e()*s*.42,c*.65,l-1)}};for(let t=0;t<39;t++)r($*e(),$*e(),e()*6.28,.6+e()*2.7,.024+e()*.025,2)}function s1(e,t,n,r,i){for(let a=0;a<n;a++){let n=e()*$,a=e()*$,o=e()*Math.PI,s=Math.cos(o),c=Math.sin(o),l=(r+(i-r)*e()**2)*.5*t1,u=1+e()*.9,d=.94+e()*.55,f=e()-.5,p=.3+e()*.56;for(let e=Math.floor(a-l*1.4);e<=a+l*1.7;e++)for(let r=Math.floor(n-l*1.4);r<=n+l*1.6;r++){let i=(r-n)/l,o=(e-a)/l,m=i1(r,e),h=i*s+o*c,g=(o*s-i*c)*u,_=Math.max(Math.abs(h),Math.abs(g),Math.abs(h+g)/d,Math.abs(h-g)*.72),v=-o*.78-i*.43;_<.94?t[m]=p*((v>f+h*.35?1.16:.64)+.44*v)+(_>.62&&v>.36?.29:0):_+.28*v<1.14&&(t[m]*=.26)}}}function c1(e,t,n){for(let r=0;r<178;++r){let r=Math.floor(e()*$),i=t1*(.34+e()*2.4),a=e()*$,o=0,s=t1*(.018+.055*e()),c=e()<.5?-1:1;for(let l=0;l<i;++l){o=o*.94+(e()-.5)*.14,a+=o;let u=Math.min(1,l*7/i,(1-l/i)*5);for(let e=Math.floor(a-s*3);e<a+s*3;++e){let i=i1(e,r+l),o=(c*(e-a)/s+n[i])/(.5+u*.5);t[i]+=u*(.37*r1(1-Math.abs(o-1.21)*1.85)-.52*r1(1.18-Math.abs(o)))}}}}var l1={apart:.13,long:2.6,rows:8,high:.36,most:14,from:17,by:27};function u1(e,t){let n=$/l1.rows,r=$/l1.long,i=$/512;for(let e=0;e<$*$;++e)t[e*4+2]=70;let a=(e,r,i,a,o,s)=>{for(let c=0;c<i;++c){let l=c/i,u=r+a*i*l*l,d=Math.max(.5,o/2*(1-l**1.6));for(let r=Math.ceil(u-d-.5);r<=u+d;++r){let i=4*i1(r,e*n+c);t[i+2]=Math.min(255,Math.round(128*s*(.34+.95*l)*(r>u?1.12:.88))),t[i+3]=255}}};for(let t=0;t<l1.rows;++t){for(let r=0;r<190;++r)a(t,e()*$,n*(.1+.2*e()),(e()-.5)*1.5,2.2*i,.55+.35*e());for(let o=0;o<11;++o){let o=e()*$,s=.8+.5*e(),c=.42+.46*e();for(let l=5+Math.floor(e()*7);l>0;--l){let l=(e()-.5)*2;a(t,o+l*.028*r,n*c*(1-.4*Math.abs(l))*(.75+.25*e()),l*.62+(e()-.5)*.3,(2.6+e()*1.6)*i,s*(.8+.45*e()))}}}}function d1(){let e=et(44471),t=new Uint8Array($*$*4),n=new Uint8Array($*$*4),r=()=>new Float32Array($*$),i=r(),a=r(),o=r(),s=r(),c=r(),l=r();a1(e,a,7,.61),a1(e,a,15,.34),a1(e,a,36,.23),a1(e,a,86,.12),a1(e,s,53,.36),a1(e,s,118,.47),a1(e,s,248,.47),a1(e,c,17,.23),a1(e,c,65,.2);for(let t=0;t<$*$;++t){let n=e()-.5;i[t]=.48+.43*s[t]+.48*n+(e()<.082?.4:0),o[t]=.21+.38*n,c[t]+=.44+.39*s[t]+.21*n}o1(e,i,s),s1(e,o,62e3,.019,.071),s1(e,o,2900,.068,.114),s1(e,c,3800,.014,.062),s1(e,c,745,.086,.162),c1(e,l,s);for(let e=0;e<$*$;++e){let r=a[e]+.09*s[e]-.192,u=r1(.5+34*r),d=.42*r1(1-Math.abs(r+.052)*36)-.34*r1(1-Math.abs(r+.014)*48);t[4*e]=Math.round(255*r1(i[e]+d)),t[4*e+1]=Math.round(255*u),t[4*e+2]=Math.round(255*r1(o[e])),t[4*e+3]=Math.round(255*r1(.5+s[e])),n[4*e]=Math.round(255*r1(c[e])),n[4*e+1]=Math.round(255*r1(.5+l[e]))}return u1(et(448),n),{size:$,ways:t,wild:n}}var f1=null;function p1(){let{ways:e,wild:t}=f1??=d1(),n=e=>{let t=new mt(e,$,$,sn);return t.wrapS=t.wrapT=mr,t.magFilter=cr,t.minFilter=ur,t.generateMipmaps=!0,t.anisotropy=8,t.needsUpdate=!0,t},[r,i]=[n(e),n(t)];return{uniforms:{wayMap:{value:r},wildMap:{value:i}},dispose:()=>(r.dispose(),i.dispose())}}var m1=`/*under:*/
uniform sampler2D wayMap, wildMap;

// Each vertex of a triangular grid supplies a different piece of the drawing.
// Keep the translations out of the gradients, including across the triangle edges.
vec2 groundKey(vec2 cell) {
  vec3 q = fract(cell.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
struct Pieces { vec2 a, b, c; vec3 weight; };
Pieces pieces(vec2 p) {
  vec2 t = mat2(1., 0., -.57735, 1.1547) * p / 3.7;
  vec2 cell = floor(t), f = fract(t);
  float upper = step(1., f.x + f.y);
  vec3 w = vec3(abs(1. - f.x - f.y), mix(f, 1. - f.yx, upper));
  w *= w * w;
  return Pieces(groundKey(cell + upper), groundKey(cell + vec2(1,0)),
                groundKey(cell + vec2(0,1)), w / dot(w, vec3(1)));
}
vec4 tileOf(sampler2D picture, Pieces tile, vec2 p, vec2 dx, vec2 dy) {
  const float unit = 1. / 8.;
  return textureGrad(picture, p * unit + tile.a, dx * unit, dy * unit) * tile.weight.x
       + textureGrad(picture, p * unit + tile.b, dx * unit, dy * unit) * tile.weight.y
       + textureGrad(picture, p * unit + tile.c, dx * unit, dy * unit) * tile.weight.z;
}

// Project earth on an inclined plane. U follows the contour, V climbs the bank.
// The two neighbouring bearings share the stone and runoff drawings.
void hillside(vec3 p, vec3 dx, vec3 dy, float angle, bool byWay, inout vec4 way, out vec2 soil) {
  vec2 out_ = vec2(cos(angle), sin(angle));
  vec3 u = vec3(-out_.y, 0., out_.x);
  vec3 v = vec3(-out_.x * .64279, .76604, -out_.y * .64279);
  vec2 st = vec2(dot(p,u), dot(p,v));
  Pieces tile = pieces(st);
  vec2 ds = vec2(dot(dx,u), dot(dx,v)), dt = vec2(dot(dy,u), dot(dy,v));
  if (byWay) way = tileOf(wayMap, tile, st, ds, dt);
  soil = tileOf(wildMap, tile, st, ds, dt).rg;
}

float soft(vec2 p) {
  vec2 i = floor(p), w = fract(p);
  w = w * w * (3. - 2. * w);
  return mix(mix(groundKey(i).x, groundKey(i + vec2(1., 0.)).x, w.x), mix(groundKey(i + vec2(0., 1.)).x, groundKey(i + 1.).x, w.x), w.y);
}
float straysAt(vec2 p) { return .44 * (soft(p * 1.3) - .5) + .56 * (soft(p * .41 + 9.) - .5); }
// Grass: the look comes in over it, through one row after another, till what it has met lets nothing more through. How much light it met, and how much of the look it stopped.
vec2 grassAt(vec3 at, vec3 ray, float r, vec3 up, float pointy, float thin) {
  // So fast the look nears the ground, however that lies.
  float falls = max(.03, -ray.y - dot(up.xz, ray.xz) / max(.3, up.y)), goes = ${n1(l1.high)} / falls, had = 0., lit = 0.;
  if (thin <= 0. || layAt(at.xz).x < -.6 - goes) return vec2(0.);
  vec3 eye = at - ray * r;
  float x = max(0., log2(goes / ${n1(l1.apart*4.5)})), many = floor(x), gone = x - many, every = ${n1(l1.apart)} * exp2(many), t = max(.35, r - goes);
  vec2 way = abs(ray.xz), turn = mix(vec2(-1.), vec2(1.), step(vec2(0.), ray.xz)), line = (floor((eye.xz + ray.xz * t) / every * turn) + 1.) * turn;
  vec2 dt = every / max(way, vec2(1e-4)), to = (line * every - eye.xz) / (ray.xz + turn * 1e-5);
  for (int i = 0; i < ${l1.most}; i++) {
    bool one = to.x < to.y;
    t = one ? to.x : to.y;
    if (t >= r || had > .96) break;
    float index = one ? line.x : line.y, side = one ? way.x : way.y;
    if (one) { to.x += dt.x; line.x += turn.x; } else { to.y += dt.y; line.y += turn.y; }
    vec2 q = eye.xz + ray.xz * t;
    vec3 by = layAt(q);
    float grown = min(by.x > 1.1 ? by.x : by.x + straysAt(q), by.y - .9);
    if (grown < 0. || by.x > 2.2 && lie(q).z < .9) continue;
    float key = groundKey(vec2(index * every * 7.7, one ? 21. : 89.)).x, high = (.50 + .75 * soft(q / 1.7 + 5.)) * smoothstep(-.05, .5, grown), v = (r - t) * falls / ${n1(l1.high)} / max(.05, high);
    if (v > .97) continue;
    float px = pointy * t;
    vec4 g = textureGrad(wildMap, vec2((one ? q.y : q.x) / ${n1(l1.long)} + key * 7., (floor(key * ${l1.rows}.) + v) / ${l1.rows}.), vec2(px / ${n1(l1.long)} / max(.3, side), 0.), vec2(0., px / ${n1(l1.high*l1.rows)}));
    // Near by a blade has an edge; far off it is a share of a point of the picture.
    float a = mix(g.a, smoothstep(.30, .62, g.a), 1. - smoothstep(.006, .022, px)) * smoothstep(.12, .42, side);
    if (mod(index, 2.) > .5) a *= 1. - gone;
    lit += (1. - had) * a * g.b * 2.;
    had += (1. - had) * a;
  }
  return vec2(lit, had);
}

// Box-filter the two edges of a wheel mark independently so a thin line loses
// contrast, not width, when seen obliquely.
float stripOf(float x, float radius, float pixel) {
  return clamp(.5 + (radius - x) / pixel, 0., 1.) - clamp(.5 + (-radius - x) / pixel, 0., 1.);
}

// At most 30 reads. Six for the path and its cross-section, six per projection
// (one on the flat, three on banks) and one per grass intersection.
Under underAt(vec3 at, vec3 ray, float r, vec3 up, float pointy) {
  vec2 p = at.xz;
  vec4 made = madeOf(p);
  vec3 lay = layAt(p);
  // What no way lays and no grass covers: the floor of a yard or a pen, dug out, gravel or mud by how rough it is (earth.ts ROUGH), and the bed of a stream.
  float rough = lie(p).z, dug = smoothstep(1.6, 2.6, lay.x) * (1. - smoothstep(.84, .95, rough)), wash = 1. - smoothstep(.5, 1.2, lay.y), bare = max(dug, wash);
  if (bare > 0.) {
    made = mix(made, dug > wash && rough < .68 ? vec4(0., 1., 0., 3.) : vec4(0., 0., 1., 3.), bare);
    lay.x = mix(lay.x, -1.5, bare);
  }
  float pixel = pointy * r, facing = max(.03, -dot(up, ray));
  // Principal axes of a pixel projected onto this surface, in metres.
  vec3 crossRay = cross(up, ray);
  vec3 side = normalize(dot(crossRay, crossRay) > 1e-7 ? crossRay : cross(up, vec3(0.,0.,1.)));
  vec3 dx = pixel * side, dy = (pixel / facing) * cross(side, up);
  Pieces tile = pieces(p);
  // The road's marks go over into their mean sooner than their size asks for: sharp to the last dot, all of it glittered as he walked.
  float eased = mix(1., 2., smoothstep(2.5, 9., r));
  // Each picture is read only where what it shows may lie.
  float large = soft(p / 9.7 + 3.) * .6 + soft(p / 23. + 17.) * .4, held = smoothstep(.36, .58, soft(p * .83 + vec2(at.y * .8, 2.)) * .6 + large * .4);
  bool byWay = lay.x < 1.7;
  vec4 way = byWay ? tileOf(wayMap, tile, p, dx.xz * eased, dy.xz * eased) : vec4(.48, .15, .33, .5);
  vec2 soil = made.b > 0. && byWay ? tileOf(wildMap, tile, p, dx.xz, dy.xz).rg : vec2(.43, .5);
  float slope = 1. - smoothstep(.825, .966, up.y);
  if (slope > 0. && held < 1.) {
    const float turn = .78539816;
    float sector = atan(up.z, up.x) / turn;
    float a = floor(sector) * turn;
    vec4 wayA = way, wayB = way;
    vec2 soilA, soilB;
    hillside(at, dx, dy, a, byWay, wayA, soilA);
    hillside(at, dx, dy, a + turn, byWay, wayB, soilB);
    float blend = smoothstep(.08, .92, fract(sector));
    way = mix(way, mix(wayA, wayB, blend), slope);
    soil = mix(soil, mix(soilA, soilB, blend), slope);
  }
  float grit = way.a - .5;
  float low = dot(tile.weight, vec3(tile.a.x, tile.b.x, tile.c.x));
  float basin = .37 * (way.g - .15) + .13 * (low - .5);
  // No way was ever laid with a ruler: its edge wanders by a boot's length, and the grass with it.
  float strays = straysAt(p), edge = lay.x + strays + .47 * grit + .41 * basin;
  float coverage = clamp(made.r + made.g + made.b, 0., 1.);
  float halfWay = made.a;
  // The signed distance field turns both wheel marks around corners.
  // The map is bilinear at metre intervals. Either side of a narrow path is
  // more reliable than the rounded bottom of its distance field.
  vec2 delta = .5 * vec2(layAt(p+vec2(1.45,0)).x - layAt(p-vec2(1.45,0)).x,
                         layAt(p+vec2(0,1.45)).x - layAt(p-vec2(0,1.45)).x);
  vec2 across = delta / max(.38, length(delta));
  vec2 footprints = vec2(dot(dx.xz,across),dot(dy.xz,across));
  float cut = max(pixel, length(footprints));
  // Feet scuff a little loose earth onto the margin of the track.
  float verge = edge - .15 * made.b;
  float road = coverage * (1. - smoothstep(-.04 - cut * .5, .12 + cut * .5, verge));
  float centre = halfWay + lay.x;
  float narrow = 1. - smoothstep(.84, 1.32, halfWay);
  centre = mix(centre, max(abs(delta.x),abs(delta.y)), narrow);
  float offset = centre - min(.86, halfWay * .54) + .117 * basin + .051 * grit;
  float worn = clamp(.85 - .64 * basin + .55 * grit, .41, 1.);
  float wheel = stripOf(offset, .144, cut + .052) * worn;
  float lip = stripOf(offset - .173, .026, cut + .045) + stripOf(offset + .173, .026, cut + .045);
  float streak = stripOf(offset + .045, .019, cut + .02);
  float levelGround = smoothstep(.975, .998, up.y);

  // The edge breaks up into loose chips. Through the polished rubber marks the
  // tar stays dark, with a bright wet line on either side and water in the dips.
  float chip = max(.06, 1.16 + 4.45 * (way.b - .33) + .86 * grit + .46 * basin);
  float rim = smoothstep(-.46, -.13, edge + .45 * (way.r - .47));
  float tar = max(.04, 1.17 + 3.95 * (way.r - .47) + .58 * grit);
  float seal = clamp(.65 + .35 * basin + 2.24 * (way.r - .47) - .58 * wheel + .40 * lip + .44 * streak, 0., 1.);
  float pool = way.g * levelGround;
  vec3 asphalt = vec3(tar * (1. - .54 * wheel + .17 * lip + .29 * streak), seal, pool);
  vec3 gravel = vec3(chip * (1. - .39 * wheel + .13 * lip), clamp(.32 + 1.35 * (way.b - .33) - .14 * wheel, .04, .82), .22 * pool);
  asphalt = mix(asphalt, gravel * vec3(.79,.65,0.), rim);

  // Softer soil has a darker, narrower rut with a broken ridge of wet mud.
  float clod = max(.065, 1.42 + 3.91 * (soil.r - .428));
  float rut = stripOf(offset + .089 * grit, .102, cut + .093) * (.49 + .62 * worn);
  vec3 track = vec3(clod * (.99 - .025 * narrow - .56 * rut + .39 * lip),
                    clamp(.628 - .116 * narrow + 2.02 * (soil.r - .42) - .31 * rut + .50 * lip, .04, .92),
                    rut * (.20 + .80 * way.g) * levelGround);
  vec3 path = (made.r * asphalt + made.g * gravel + made.b * track) / max(.001, coverage);
  // In a jeep's beam the whole of it was a mottle.
  path.xy = mix(vec2(1.05, .5), path.xy, vec2(.78, .75));

  // Where the roots have washed out, expose the runs in the bank.
  float bank = max(.05, clod * (.582 + slope * .95 * (soil.g - .43)));
  // Damp, sheltered hollows under the banks reflect less diffuse light.
  float hollow = smoothstep(.16, .77, lay.z);
  // Under and between the blades the wet mat, dark; from afar the mean of both. A bank shows its earth where no grass holds on.
  float thin = 1. - smoothstep(${n1(l1.from)}, ${n1(l1.by)}, r);
  vec2 leaf = grassAt(at, ray, r, up, pointy, thin);
  float mat_ = .50 + .30 * soft(p * 3.1), over = leaf.y * thin;
  float grass = mix(1.12, (leaf.x * 1.16 + (1. - leaf.y) * mat_) * 1.24, thin) * (.80 + .42 * large);
  float lawn = mix(grass, bank, slope * (1. - held) * (1. - over)) * (1. - .25 * hollow);
  float laid_ = road * (1. - over);
  return Under(mix(lawn, path.x, laid_), mix(.16 * slope * (1. - held), path.y, laid_), path.z * laid_, laid_);
}
/*:under*/`,h1={bank:.32,colour:[.003,.006,.009]},g1=(e,t)=>({bank:e?h1.bank:0,colour:[0,1,2].map(n=>(e?h1.colour[n]:0)+n0.air[n]*t)}),_1=({opening:e})=>e?.beat===`door`||e?.beat===`tunnel`,e0={power:.61,inside:.19,spread:11,from:1,by:13,widens:5},t0=({hands:e})=>e?.lamp===void 0?0:e.lamp.on?Math.min(1,.3+e.lamp.seconds/.16):Math.max(0,1-e.lamp.seconds/.12),n0={ambient:.16,lambert:.62,air:[.05,.075,.095],clears:75,wide:1.6,long:2.8,toHim:.5},r0=9,i0=14;function a0(e,t,n){let r=mi.beam,i=(e,t)=>e+(t-e)*n;return{power:Math.max(e.power+2.2*t,i(e.power,r.power)),spread:i(e.spread,r.spread)-6*t,from:i(e0.from,r.from),by:Math.max(i(e.by,r.by),e.by+6*t),widens:i(e0.widens,1.5)}}var o0=`
      uniform sampler2D depth;
      uniform vec2 size;
      uniform float near, far, span;
      uniform mat3 basis;
      uniform vec3 origin;
      uniform vec4 lamps[16];
      uniform int lampCount;
      flat varying vec4 seen[4];
      void corner(){
        const vec2 by[5]=vec2[5](vec2(0.),vec2(2.5,0.),vec2(-2.5,0.),vec2(0.,2.5),vec2(0.,-2.5));
        for(int i=0;i<16;i++){
          float all_=0.;
          if(i<lampCount){
            vec3 to=(lamps[i].xyz-origin)*basis;
            for(int k=0;k<5;k++){
              vec2 at=to.xy/max(.01,-to.z)/span*vec2(size.y/size.x,1.)+.5+by[k]/size;
              bool out_=to.z>-.01 || any(lessThan(at,vec2(0.))) || any(greaterThan(at,vec2(1.)));
              all_+=out_ || near*far/(far-textureLod(depth,at,0.).r*(far-near))>-to.z-.85 ? .2 : 0.;
            }
          }
          seen[i/4][i%4]=all_;
        }
      }`,s0=`
      uniform float halo, glassy[16];
      flat varying vec4 seen[4];
      vec3 halos(vec3 eye, float limit){
        vec3 sum=vec3(0.);
        for(int i=0;i<lampCount;i++){
          vec3 delta=lamps[i].xyz-origin;
          float along=dot(delta,eye), core=1.-max(0.,dot(delta,delta)-along*along)*falloff[i].w;
          if(core<=0. || along<0. || along>limit+.56) continue;
          sum+=tint[i].rgb*(halo*glassy[i]*min(4.,abs(lamps[i].w))*seen[i/4][i%4]*smoothstep(0.,.37,along)*(1.-smoothstep(.05,.56,along-limit))*core*core*(1.-smoothstep(6.,23.,along)));
        }
        return sum;
      }`;function c0(n){let{lightUniforms:r}=pt(`breach`),i=structuredClone(r.dp.value),a={value:1},o={value:!1},s=n.scenery.calm===!0,c={value:+!!s},l=s?_p.high:_.high,u=s?null:i_(n.root),f=d_(n.scenery),m=n.scenery.land!==void 0,{lay:h,made:g}=cm(n.scenery,f.heights),v=p1(),y={value:new Float32Array(24)},b={value:0},x={value:new W},S={value:new W},{drops:C,feet:ee,thins:w,shelter:te}=h_(f);n.root.add(C);let ne={value:!1},re={value:!1},ie={value:0},T={value:0},ae={value:0},oe={value:0},se={value:new sr},ce={value:new W},E={value:Array.from({length:i0},()=>new fn)},D={value:new Float32Array(i0)},O={value:0},k={value:0},le={value:new Float32Array(16)},ue={value:0},A={value:new Float32Array(16)};return{ground:f,clear(){O.value=0},shade(e,t,n,r){if(O.value>=i0)return;let{x:i,z:a}=e.position,o=e.rotation.y;r!==void 0&&(i+=Math.sin(r.way)*r.half,a+=Math.cos(r.way)*r.half,n=r.half+n*.5,t=Math.max(t,r.wide),o=r.way),E.value[O.value].set(i,a,Math.sin(o)/n,Math.cos(o)/n),D.value[O.value++]=1/t},lamps(e,{interior:t,view:r}){let{x:i,y:a,z:o}=n.camera.position,s=t?33:41+p.overMetres*(r.over??0),c=e.length;for(;c>0;){let[t,n,r]=e[c-1];if((t-i)**2+(n-a)**2+(r-o)**2<=s*s)break;c--}let l=c===e.length?e:e.slice(0,c);for(let e=0;e<A.value.length;e++)A.value[e]=l[e]?.[6]===void 0?0:1;for(let e=0;e<le.value.length;e++)le.value[e]=l[e]?.[5]===`hall`?0:1;return l.map(e=>e.length===4&&e[3]===d.power?[e[0],e[1],e[2],e[3]*.22]:e)},light:(e,{interior:t,below:n,feet:r,flash:i,view:a})=>(k.value=a.scope===void 0?t0(a):0,n?{...e,lamp:dt.lamp,glow:dt.glow,wet:dt.wet,rain:{film:.12,held:.45,fill:.14},...k.value>0?{eye:a0({power:e0.power,spread:e0.spread,by:e0.by},i,k.value)}:typeof e.eye==`object`?{eye:{...e.eye,from:e0.from,widens:e0.widens}}:{}}:{...e,fog:{near:8+9*(a.over??0)+n0.clears*(a.sky??0),far:26+p.overMetres*(a.over??0),at:.025,sharpness:2.55,...g1(t||_1(a),a.sky??0)},ambient:globalThis.__fpLit===!0?.75:(m?.027:.013)+(a.sky===void 0?.026*Math.max(0,(a.over??0)-1):n0.ambient*a.sky),lambert:(m?.085:.029)+(a.sky===void 0?.07*Math.max(0,(a.over??0)-1):n0.lambert*a.sky),mist:{height:r+.53,sharpness:1.35,strength:t||_1(a)?m?.095:.14:0,from:5,by:16,pool:+!!m},lamp:{cap:t?.74:1.4,wrap:t?.025:-.11,reach:t?6.4:9.3,spread:t?.22:.12},glow:{strength:0,from:6,by:23},wet:{strength:.56,exponent:76},rain:{film:t?.16:.5,held:t?.5:.85,fill:t?.1:.2},eye:a0({power:t?e0.inside:e0.power,spread:e0.spread,by:e0.by},i,k.value),...s&&!t?{fog:{near:_p.fog.near,far:_p.fog.far,at:.025,sharpness:2.55,...g1(!1,0)},ambient:_p.ambient,lambert:_p.sky,wet:{strength:.56*_p.wet,exponent:76},rain:{film:0,held:0,fill:.05},mist:{height:r+.53,sharpness:1.35,strength:0,from:5,by:16,pool:0},eye:a0({power:e0.power*_p.eye,spread:e0.spread,by:e0.by},0,k.value)}:{}}),frame({interior:e,below:t,feet:i,view:c,seconds:d}){u?.hang();let{x:p,z:m}=n.camera.position;C.visible=!e&&(c.rain||f.roofOver(p,m)!==null),ee.value=Math.max(i,n.camera.position.y-7.5),re.value=t,ie.value=c.scope===void 0?0:Math.min(1,.12+c.scope.seconds/fi.finds),ae.value=c.over??0,oe.value=t?0:c.sky??0,w.value=Math.min(1,Math.max(0,(ae.value-.9)/.8)),T.value=d%60,b.value=d,um(y.value,n.camera.position,c,n.scenery),x.value.set(c.moon?.at.x??0,c.moon?.at.z??0,c.moon?.open??0),c.moon!==void 0&&S.value.set(-Math.sin(c.moon.yaw)*l.along,l.up,-Math.cos(c.moon.yaw)*l.along),te(function(e,t){let n=e=>(e.at.x-t.x)**2+(e.at.z-t.z)**2;return e.reduce((e,t)=>m_.has(t.asset)&&(e===null||n(t)<n(e))?t:e,null)}(c.entities,n.camera.position)),o.value=_1(c),ne.value=e||o.value,ue.value=t?0:e?.014:s?_p.glow:.074,n.camera.updateWorldMatrix(!0,!1),ce.value.setFromMatrixPosition(n.camera.matrixWorld),se.value.setFromMatrix4(n.camera.matrixWorld),a.value=2*n.camera.projectionMatrixInverse.elements[5];for(let t=0;t<r.lampCount.value;t++){let n=r.tint.value[t],i=r.falloff.value[t];o.value&&n.x===1&&n.z===1?(n.set(.61,.81,.88,n.w*.54),i.y*=.9):n.x===1&&n.z===1&&!e&&n.set(1,.64,.32,n.w)}},grade:{uniforms:{indoors:ne,passage:o,buried:re,glass:ie,over:ae,bolt:oe,rainClock:T,earthMap:f.map,earthFrame:f.frame,soil:f.soil,layMap:{value:h},madeMap:{value:g},...v.uniforms,glows:y,moonAt:x,moonTo:S,calm:c,clock:b,count:O,shadows:E,widths:D,basis:se,origin:ce,span:a,textureWear:{value:pt(`breach`).maps.patina},lamps:r.lamps,lampCount:r.lampCount,tint:r.tint,falloff:r.falloff,...e,dyed:A,lantern:k,halo:ue,glassy:le},corner:o0,glsl:`
      uniform bool indoors, passage, buried;
      ${p_}
      uniform mat3 basis;
      uniform vec3 origin;
      uniform float span, over, rainClock, lantern, bolt, glass;
      uniform int count, lampCount;
      uniform sampler2D textureWear, soil;
      uniform vec4 lamps[16], tint[16];
      uniform vec4 falloff[16];
      uniform float dyed[16];
      uniform vec4 shadows[${i0}];
      uniform float widths[${i0}];
      uniform float clock;
      ${dm}
      ${m1}
      ${pm}
      ${tm}
      ${t}
      ${s0}
      // The light through a grate on what it falls on: concrete and gravel, for a tunnel has nothing else.
      vec3 grateFalls(vec3 at, vec3 eye, vec3 face){
        vec3 sum=vec3(0.), n=dot(face,eye)>0. ? -face : face;
        bool lies=n.y>.7;
        float wear=texture2D(textureWear,lies ? at.xz/3.1 : vec2(at.x+at.z,at.y)/3.1).r, stone=(lies ? .37 : .43)*(.35+.85*wear);
        for(int i=0;i<grateCount;i++) {
          vec2 away=abs(at.xz-grateAt[i].xy)-grateAt[i].zw;
          if(at.y>grateLie[i].x || max(away.x,away.y)>3.) continue;
          sum+=grateInk*stone*throughGrate(i,at+n*.02)*max(0.,dot(n,grateTo));
          if(!lies || at.y>grateLie[i].z+.3) continue;
          // The rain has wetted the floor there, and the opening stands in it.
          vec3 up=reflect(eye,normalize(vec3(0.,1.,0.)+.035*vec3(sin(at.x*31.+clock*5.)+sin(at.z*23.-clock*7.),0.,sin(at.z*29.+clock*6.)+sin(at.x*19.+clock*4.))));
          vec2 on=at.xz+up.xz*(grateLie[i].x-at.y)/max(.05,up.y)-grateAt[i].xy, in_=grateAt[i].zw-abs(on);
          if(min(in_.x,in_.y)>0.) sum+=grateInk*(1.-smoothstep(0.,1.1,max(away.x,away.y)))*(.03+.4*pow(1.-clamp(up.y,0.,1.),3.))*grateBars(i,on,.05)*(1.-grateShut(i,on/grateAt[i].zw));
        }
        return sum;
      }
      // The light through a grate in the wet air under it, as far as the eye's way goes through it: in a few steps, their beginning broken by the print's own threshold.
      vec3 shafts(vec3 ray, float metres){
        vec3 sum=vec3(0.);
        for(int i=0;i<grateCount;i++) {
          vec4 lie_=grateLie[i];
          vec2 lean=grateTo.xz/grateTo.y*(lie_.x-lie_.z), c=grateAt[i].xy, h=grateAt[i].zw;
          vec3 lo=vec3(min(c-h,c-h-lean),lie_.z).xzy, hi=vec3(max(c+h,c+h-lean),lie_.x-.02).xzy;
          vec3 a=(lo-origin)/ray, b=(hi-origin)/ray, n=min(a,b), f=max(a,b);
          float t0=max(0.,max(n.x,max(n.y,n.z))), t1=min(metres,min(f.x,min(f.y,f.z)));
          if(t1<=t0) continue;
          const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
          ivec2 q=ivec2(gl_FragCoord.xy)%4;
          float s=0., first=(d[q.x+4*q.y]+.5)/16.;
          for(int k=0;k<${r0};k++) s+=throughGrate(i,origin+ray*mix(t0,t1,(float(k)+first)/${r0}.));
          sum+=grateInk*(s/${r0}.*min(3.,(t1-t0)*length(ray)));
        }
        return sum*${hi.grate.air.toFixed(3)};
      }
      vec3 grade(vec3 lit, vec2 uv, vec2 spot, float metres) {
        vec3 ray = basis * vec3(span * spot,-1.);
        float r = length(ray)*metres;
        float edge = smoothstep(.27,1.04,length(spot));
        float y = dot(lit, vec3(.28,.60,.12));
        // Bare earth in the light you carry is brown, and is not a lamp: it stays cold.
        float amber = smoothstep(.075,.21,lit.r-lit.b);
        // Within walls a warm light is warm where it is weak too: told by its strength alone it turned blue at a leaf of the shutter that stood a little off it, a hard edge from top to foot (outside look at 336, row 10).
        if (indoors) amber = max(amber,smoothstep(.10,.46,(lit.r-lit.b)/max(lit.r,.03))*smoothstep(.012,.05,lit.r-lit.b));
        vec3 cold = vec3(.61,.92,1.09);
        vec3 sodium = vec3(1.39,1.,.62);
        // R381: in the beam of a hand lamp things have the colour they have by day.
        // As wide as the light falls (illumination.ts, and its low edge on the ground).
        vec2 low = spot+vec2(.035,.195);
        float aim = lantern*max(exp(-dot(spot,spot)*${mi.beam.spread.toFixed(1)}),smoothstep(0.,.5,1.-dot(low,low)*${(mi.beam.spread*.45).toFixed(2)})), beam = aim*(1.-smoothstep(${mi.beam.from.toFixed(1)},${mi.beam.by.toFixed(1)},r));
        // It is a warm light, less of it at his feet than an eye's own would have there, and more farther off.
        lit *= mix(vec3(1.),vec3(1.13,1.,.76)*clamp(.5+.07*r,.5,1.3),beam);
        y = dot(lit, vec3(.28,.60,.12));
        vec3 c = mix(y*mix(cold,sodium,max(amber,beam)),lit,mix(.36,.9,beam));
        if (buried) {
          c = mix(c,lit,.5)*(1.-.4*edge);
        } else if (indoors) {
          c = mix(c,lit,.12);
          if (passage) {
            c*=.96+.4*smoothstep(5.,11.,r);
            c+=vec3(.04,.078,.09)*smoothstep(6.,14.,r);
          }
          // Where nothing is drawn the night is, and what stands in a gap stands before it: the hole in the shutter was one flat black shape (outside look at 336, row 10).
          if (!passage && metres>far*.985) c += laid(.8*skyFrom(normalize(vec3(ray.x,.3*ray.y,ray.z)),ray.xz/max(length(ray.xz),.0001)));
          c *= (.72+.26*smoothstep(.65,1.23,y))*(1.-.55*edge);
        } else {
          c *= 1.-.19*edge;
          // From over the mist the dark closes in farther off.
          // But not while lightning stands over it (R402): then the land lies there as far as he sees.
          float range = smoothstep(19.+15.*over,32.+26.*over,r)*(1.-bolt);
          c = mix(c, min(c,vec3(.134,.185,.209)), .78*range);
          // 516: but a fire on the sky's edge (smoke.ts) is a light: taken down with the walls and the hills it was a tent of brown paper. By its red, and by where nothing else red stands. The letters over a gate are a third redder than green, a fire more than half: they stay as pale as they were.
          c = mix(c, lit, max(0.,1.-over)*smoothstep(.43,.54,(lit.r-lit.g)/max(lit.r,.05))*smoothstep(.05,.15,lit.r)*step(${(p.far*.88).toFixed(1)},r));
          vec3 pos=origin+metres*ray;
          vec3 here=lie(pos.xz);
          Under under=Under(1.,0.,0.,0.);
          vec3 up=rise(pos.xz);
          float down=-dot(normalize(ray),up);
          // The ground itself, however it lies: wet under the open sky, and dry earth where a roof keeps the sky off it (a floor there is the floor's own).
          float open = here.g<pos.y+.4 ? 1. : 0.;
          // Or what lies as flat within half a metre of it: along a bank's creases the triangles lie a hand off the map, and were taken for things that stand there, thin pale lines across the slope.
          vec3 face=faceAt(uv,pos);
          float off=abs(pos.y-here.r);
          bool lies=(off<.16+.012*r || off<.5 && abs(face.y)>.55) && down>.03 && open+here.b>.5;
          if(lies){
            // What a lamp lights is the lamp's colour, be it grass or trodden earth; what none lights is the sky's.
            // R350: and where a corner of his lies, or under a lamp of his with a colour of its own, the ground keeps its colour: he knows whose corner he is in.
            float warm = .5*beam, his = keeps(pos.xz);
            for(int i=0;i<min(6,lampCount);i++){
              vec3 d=lamps[i].xyz-pos;
              his+=1.6*dyed[i]*max(0.,1.-dot(d,d)*falloff[i].x);
              warm+=max(0.,tint[i].r-tint[i].b)*max(0.,1.-dot(d,d)*falloff[i].x);
            }
            c = mix(y*mix(cold,sodium,smoothstep(0.,.42,warm)),lit,mix(.22,.86,min(1.,his+beam)))*(1.-.19*edge);
            c = mix(c, min(c,vec3(.134,.185,.209)), .78*range);
            // Use the low spots in the same wear map as the paving. A
            // lamp only makes a long streak when it is across the water.
            float patchTone = texture2D(textureWear,pos.xz/17.).r;
            float tooth = texture2D(textureWear,pos.zx/4.3).r;
            float damp = smoothstep(.58,.94,.83*patchTone+.17*tooth);
            float wet = open*smoothstep(.54,.12,down)*(1.-smoothstep(10.,21.,r))*(1.-${(1-_p.wet).toFixed(2)}*calm);
            // What lies there, by its own marks (underfoot.ts); the stones of a walk have theirs from the press.
            under=underAt(pos,ray/length(ray),r,up,span/size.y);
            c *= mix(1.,under.tone,here.b);
            float pool = open*under.pool;
            // Standing water: the sky dimly in it, broken by the rain that falls on it.
            float drops = mix(.55+.9*texture2D(soil,pos.xz/1.9+.013*floor(rainClock*9.)).g,1.,calm);
            c = mix(c,vec3(.012,.021,.027)*drops+.3*c,pool*.75);
            damp = open*mix(damp,mix(.75*under.film,.8*drops,pool),here.b);
            c+=vec3(.043,.074,.091)*(.45*mix(1.,.12+.9*under.film,here.b)+.77*damp)*wet;
            vec3 v=normalize(ray);
            for(int i=0;i<min(4,lampCount);i++){
              vec3 d=lamps[i].xyz-pos;
              float rr=dot(d,d);
              if(rr>120. || rr<.1)continue;
              vec3 h=normalize(normalize(d)-v);
              float crossRay=dot(h.xz,vec2(-v.z,v.x))+.053*(tooth-.5);
              float streak=max(0.,1.-16.*crossRay*crossRay);
              c+=tint[i].rgb*pow(max(0.,dot(h,up)),11.)*streak*streak*damp*.51*(1.-rr/120.);
            }
            for(int i=0;i<count;i++) {
              vec2 v=pos.xz-shadows[i].xy;
              vec2 axis=shadows[i].zw;
              float across=dot(v,normalize(vec2(-axis.y,axis.x)))*widths[i];
              float along=dot(v,axis);
              c*=mix(mix(.34,.06,bolt),1.,smoothstep(.05,.79,across*across+along*along));
            }
          }
          float bank = smoothstep(8.,22.,r) * (1.-smoothstep(.02,.31,abs(ray.y)));
          c += vec3(.018,.026,.038)*bank*(1.-calm);
          // The wet air in it.
          c += aim*vec3(.026,.025,.021)*smoothstep(1.5,9.,r);
          bool sky = metres>far*.985;
          c = dark(c,Here(pos,normalize(ray),r,sky,!sky && lies,up,here,layAt(pos.xz),face,uv,spot,smoothstep(.16,.34,y),clock,under));
        }
        // R439, 651: his eye at a telescope: a round picture in the dark, dimmer toward its edge, a thin light along it where the tube's wall is wet, and the rain's drops on the glass before it, that run down when they are heavy.
        if (glass>0.) {
          float out_=length(spot), rim=${g_.toFixed(3)}*glass;
          for (int i=0;i<7;i++) {
            float n=float(i), age=fract(clock*(.021+.006*n)+n*.37), at=6.28*fract(n*.618+.13*floor(clock*(.021+.006*n)+n*.37));
            vec2 d=spot-vec2(cos(at),sin(at))*(.10+.29*fract(n*.271+.4))+vec2(.004*sin(age*40.),.30*age*age*age);
            float size=.012+.017*fract(n*.73), l=length(d*vec2(1.,.82+.1*age))/size, within=smoothstep(1.,.75,l);
            // It holds what is behind it upside down: light below, darker above, a thin dark line along its upper edge, and one bright point.
            c=mix(c,c*(.8+.55*smoothstep(.5,-.9,d.y/size))+vec3(.02,.028,.032)*smoothstep(.1,-.9,d.y/size),within);
            c*=1.-.38*smoothstep(.2,0.,abs(l-1.))*smoothstep(-.5,.8,d.y/size);
            c+=vec3(.10,.13,.14)*smoothstep(.3,.1,length(d/size-vec2(-.32,.38)));
          }
          c*=1.-.55*smoothstep(rim*.55,rim,out_);
          c+=vec3(.05,.07,.075)*smoothstep(.007,0.,abs(out_-rim-.006))*(.35+.65*smoothstep(-.2,.45,spot.y));
          c*=1.-smoothstep(rim+.004,rim+.016,out_);
        }
        if (grateCount>0) c += laid(shafts(ray,metres)+(r<1.25 ? vec3(0.) : grateFalls(origin+metres*ray,ray/length(ray),faceAt(uv,origin+metres*ray))));
        // Last, in the lamp's own colour: weighed with what it lies on, a weak warm light was turned cold, and green.
        if (halo>0.) c += laid(halos(ray/length(ray),r));
        // Blood on your own hands is dark too.
        float gore = smoothstep(.45,.72,(c.r-max(c.g,c.b))/max(.02,c.r))*(1.-smoothstep(1.1,1.9,metres));
        c *= 1.-.55*gore;
        return max(vec3(0.), c * (1.09 - .16*smoothstep(.63,1.2,y)) - .013);
      }`},dispose(){Object.assign(r.dp.value,i),u?.dispose(),f.dispose(),h.dispose(),g.dispose(),v.dispose(),C.removeFromParent(),C.geometry.dispose(),C.material.dispose()}}}var l0={"animal.velociraptor":e_,"animal.dilophosaurus":t_,"animal.gallimimus":n_,"animal.compy":r_},u0={"animal.stegosaurus":ul,"animal.triceratops":fl,"animal.diplodocus":gl},d0=Object.fromEntries(Object.values(E).map(e=>[e.asset,e.id])),f0=26,p0=15,m0={hunter:.075,limb:.12,large:.085},h0=/^(save|struggle|seize)/,g0={height:.92,near:.1,along:-.35,turn:1.15},_0={metres:34,fromMetres:2.6,spread:24,least:.1,ink:new tr(.68,.66,.36),train:{metres:125,fades:.2,wide:.011,ink:new tr(1,.93,.55)}},ev=9,tv=e=>{let{camera:t,root:r,viewport:i,still:a}=e,o=new en;o.name=`horror`,r.add(o);let d=c0(e),f={night:!0,stock:nu()},[h,g]=[nu(`cloth`),nu(`blood`)],v=ef(i),x=rf(0),S=ta(x.material),C=cg(x.material),ee=e.pens?ep(a,e.pens,e.scenery.namesBelow,e.renderer):null,ne=e.scenery.signposts?gg(e.scenery.signposts,e.scenery.penSigns):null,re=e.scenery.smoke?.length?eg(e.scenery.smoke):null,ie=e.scenery.skyline?ph(e.scenery.skyline,i):null,T=e.scenery.gateNames?.length?uh(e.scenery.gateNames,d.ground.height):null;o.add(v.object,S.object,C.object,...re?[re.object]:[],...T?[T.object]:[],...ie?[ie.object]:[],...ee?[ee.object]:[],...ne?[ne.object]:[]);let ae=new Map,oe=new Map,se=new WeakMap,ce=[],E=new Map,D=new WeakMap,O=new Map,k=new Map,le=new Map,ue=new Set,A=new WeakSet,j=new Map,M=new _t(1,1).scale(1,1,.7);M.setAttribute(`flesh`,new V(Array.from({length:M.attributes.position.count},()=>[.075,.012,.01,.55]).flat(),4)),M.setAttribute(`mark`,new V(Array.from({length:M.attributes.position.count},()=>0),1));let de=new Map,fe=[],N=null,P=0,pe=new Set,ge=new Set,_e=new W,F=new W,et=new G,tt=new G,nt=new G,I=new ht,rt=null,it=new ht,at=a.find(e=>e.asset===`bunker.console`),ot=e=>{e.matrixAutoUpdate=!1,e.frustumCulled=!1,e.visible=!1,o.add(e)},L=(e,t,n)=>{let r=Array.from({length:n},()=>new nr),i=new on(e,t);return i.bindMode=an,i.bind(new rn(r,r.map(()=>new G)),new G),ot(i),i},st=(e,{asset:t,traits:n})=>{let r=se.get(e);if(r)return r;let i=d0[t],a=t+l(n),o=ae.get(a);o||ae.set(a,o=no(l0[t],i&&{kind:i,look:n}));let{material:s,own:c}=rf(o.build.mark.ink);i&&nf(c,i,n);let u=L(o.geometry,s,21),{head:d,jaw:p,lids:m}=o.build.skull?nd(f,!1,t===`animal.dilophosaurus`,n):{head:null,jaw:null,lids:null};d&&ot(d);for(let t of[u,d,p])t&&(t.userData.of=e.root);let h=[];return e.root.traverse(e=>void(e.isInstancedMesh&&h.push(e))),se.set(e,r={asset:t,body:o,mesh:u,bones:u.skeleton.bones,own:c,material:s,head:d,jaw:p,lids:m,foot:h[2]}),ce.push(r),r},ct=(e,{asset:t,foot:r},i)=>{let a=e.root;a.updateMatrixWorld(!0),et.copy(a.matrixWorld).invert();let o=a.getObjectByName(`skull`)??a.getObjectByName(`head`),s=a.getObjectByName(`neck`)?.parent??o.parent,c=(e,t,n,r)=>new W(t,n,r).applyMatrix4(e.matrixWorld).applyMatrix4(et),l=e=>{let t=new H;return tt.multiplyMatrices(et,e.matrixWorld).decompose(new W,t,new W),t},u=Object.hasOwn(m.assets,t)?n(t,a):null,d=[1,0].map(e=>r?(r.getMatrixAt(e,tt),new W(0,...i.gentle?[0,.1]:[-.16,.11]).applyMatrix4(tt).applyMatrix4(r.matrixWorld).applyMatrix4(et)):new W((e?1:-1)*i.hipX,0,0));return d[0].x<d[1].x&&d.reverse(),{hip:c(s,0,0,0),trunk:l(s),eyes:u?u.left.clone().add(u.right).multiplyScalar(.5).applyMatrix4(et):c(o,0,.03,.1),skull:l(o),gape:a.getObjectByName(`mandible`)?.rotation.x??0,feet:[d[0],d[1]]}},R=new tr,lt=e=>N?.coats?.[e]??globalThis.__fpCoats?.[e],ut=(e,t,n)=>{let{body:r,back:i}=c(lt(e)),a=(e,t)=>{let n=t!==null&&Object.hasOwn(he,t);return n&&R.setHex(parseInt(he[t].slice(1),16),pn),e.set(R.r,R.g,R.b,+!!n),n};t.markInk.value.setHex(n,pn),a(t.dye.value,r)&&t.markInk.value.copy(R).multiplyScalar(.62),a(t.dyeBack.value,i)},dt=e=>t=>{t instanceof er&&t.geometry.hasAttribute(`paint`)&&(t.material=e)},[ft,z,pt]=[dt(f.stock),dt(h),dt(g)],B=(e,t)=>{let n=N?.grates?.some(e=>e.shut>0&&Math.hypot(e.at.x-t.x,e.at.z-t.z)<ev)===!0;e?.traverse(e=>n?e.layers.enable(5):e.layers.disable(5))},mt=(e,n)=>{let r=F.copy(t.position).applyMatrix4(et.copy(n.root.matrixWorld).invert()),i=O.get(e.key)??E.get(e.key)?.held;i&&(i.hit={at:P,side:Math.sign(r.x)||1})},gt=(e,n,r,i,a)=>{let o=j.get(e);if(!o)return;j.delete(e);let s=w(`${e}${o.at.x}`),c=new W(o.from.x,o.from.y,o.from.z),l=new W(o.at.x,o.at.y,o.at.z).sub(c).normalize(),u=gd(n,c,l),d=r&&r.visible?gd(r,c,l):null,f=e=>new W().subVectors(e.at,c).addScaledVector(l,-e.metres).length(),p=d!==null&&(f(d)<.001?f(u)>.001||d.metres<u.metres:f(d)<f(u)),{at:m,cut:h}=p?d:u;if(p){let e=new er(M,x.material);e.name=`mark`,e.position.copy(h),e.scale.setScalar(.022/Math.max(1e-6,r.matrixWorld.getMaxScaleOnAxis())),r.add(e)}else{let t=k.get(e)??[],n=new fn(h.x,h.y,h.z,i);k.set(e,t),t.length<3?t.push(n):t[2]=n}C.off(m,t.position,l,s,P),S.burst(m,l.clone().setY(0).normalize(),a,s,P)};function tn(e){let t=e.key===`opening:large`?N?.opening?.bite:void 0;if(!t)return e;let n=t.seconds-y.biteSeconds;return{...e,clip:n<0?`run`:n<y.lookAfterSeconds+.1?`seize`:n<y.lookAfterSeconds+y.lookSeconds?`watch`:`eat`}}function nn(e,n,r,i){let a=tn(e),o=n.root,s=st(n,a),c=O.get(a.key);if(c||O.set(a.key,c=os(a.key)),!i){o.visible=!1,c.last=-1;return}o.visible=!0;let l=ct(n,s,r);if(o.visible=!1,ln(a,o,c,r),gs(s.body,s.bones,c,a,l,I,t.position,pe.has(a.key)||a.key.startsWith(`dear:`)||r.gentle===!0&&a.clip!==`eat`&&I.position.distanceTo(t.position)<p0||a.key===`opening:raptor`||a.key===`opening:large`&&a.clip===`watch`,P,N?.prowls?.[a.key],d.ground.height,N?.hands?.seconds),it.position.setFromMatrixPosition(tt.multiplyMatrices(I.matrixWorld,s.bones[K.pelvis].matrixWorld).multiply(new G().setPosition(s.body.bind[K.pelvis]))),it.rotation.copy(I.rotation),a.clip===`death`&&a.tilt===void 0){let e=np(o.position,o.position.y,it.position,d.ground.height);F.set(e.x,e.y,e.z).multiplyScalar(c.follow),I.position.add(F),it.position.add(F),I.updateMatrixWorld(!0)}if(s.mesh.matrix.copy(I.matrixWorld),s.mesh.matrixWorld.copy(I.matrixWorld),s.mesh.visible=!0,B(s.mesh,I.position),B(s.head,I.position),ut(a.key,s.own,r.mark.ink),s.head&&me({root:s.head},lt(a.key)),nt.multiplyMatrices(I.matrixWorld,s.bones[K.head].matrixWorld),s.head&&s.jaw&&r.skull){let e=s.body.bind[K.head];s.head.visible=!0,s.head.matrix.copy(nt).multiply(tt.makeTranslation(e.x+r.skull.at[0],e.y+r.skull.at[1],e.z+r.skull.at[2])).scale(F.set(...r.skull.scale)),s.head.matrixWorldNeedsUpdate=!0,s.jaw.rotation.x=.004+c.gape,s.lids.visible=a.clip===`sleep`&&c.asleep>.6&&(a.headUp??0)<.2}j.has(a.key)&&(s.head?.updateMatrixWorld(!0),gt(a.key,s.mesh,s.head,(a.hurt===void 0?m0.hunter:m0.limb)*(r.hip/.88),o.position.y));let u=k.get(a.key);s.own.wounds.value.forEach((e,t)=>u?.[t]?e.copy(u[t]):e.set(0,0,0,0)),!r.gentle&&a.clip!==`death`&&a.clip!==`sleep`&&a.clip!==`dartFall`&&un(s,c,nt,I.position.distanceTo(t.position),a.key)}function U(e,n,r,i){let a=n.root,o=E.get(e.key);if(!o){let t=d0[e.asset],i=e.asset+l(e.traits),a=oe.get(i);a||oe.set(i,a=sc(r,{kind:t,look:e.traits}));let{material:s,own:c}=rf(r.markInk);nf(c,t,e.traits),E.set(e.key,o={body:a,material:s,own:c,mesh:L(a.geometry,s,oc(r).count),held:uc(e.key)}),o.mesh.userData.of=n.root}if(!i){a.visible=!1,o.held.last=-1;return}a.visible=!0,a.updateMatrixWorld(!0);let s=sn(a);a.visible=!1,I.position.copy(a.position),I.quaternion.copy(a.quaternion),I.scale.copy(a.scale),I.updateMatrixWorld(!0),il(o.body,o.mesh.skeleton.bones,o.held,e,s,I,t.position,P),o.mesh.matrix.copy(I.matrixWorld),o.mesh.matrixWorld.copy(I.matrixWorld),o.mesh.visible=!0,B(o.mesh,I.position),j.has(e.key)&&gt(e.key,o.mesh,null,m0.large*r.hip,a.position.y);let c=k.get(e.key);o.own.wounds.value.forEach((e,t)=>c?.[t]?e.copy(c[t]):e.set(0,0,0,0)),ut(e.key,o.own,r.markInk)}function sn(e){et.copy(e.matrixWorld).invert();let t=t=>e.getObjectByName(t),[n,r,i,a]=[t(`neck`),t(`head`),t(`tail`),t(`feet`)],o=e=>{let[t,n]=[new W,new H];return tt.multiplyMatrices(et,e.matrixWorld).decompose(t,n,new W),{at:t,turn:n}},[s,c]=[o(n.parent),o(r)],l=e=>e.userData.joints?.map(t=>new G().multiplyMatrices(et,e.matrixWorld).multiply(t))??null;return{hip:s.at,trunk:s.turn,head:c.at,skull:c.turn,tail:o(i).turn,feet:Array.from({length:4},(e,t)=>{let[n,r]=[new W,new H];return a.getMatrixAt(t,tt),new G().multiplyMatrices(et,a.matrixWorld).multiply(tt).decompose(n,r,new W),{at:n,turn:r}}),neckJoints:l(n),tailJoints:l(i)}}function cn(e,t,n,r){if(!k.has(e.key)||e.clip===`death`||!r)return;let i=de.get(e.key);if(i&&i.distanceTo(t.position)<.9)return;de.set(e.key,t.position.clone());let a=k.get(e.key).at(-1);S.drip(F.set(a.x,n*.7,a.z).applyMatrix4(t.matrixWorld).clone(),t.position.y,w(`${e.key}${Math.round(t.position.x*7)}`),P)}function ln(e,t,n,r){let i=n.last<0?0:Math.max(0,P-n.last),a=t.scale.y||1,o=n.follow===0?e.lies:void 0,s=e.over===void 0?o??(n.follow===0&&e.clip!==`leap`&&e.clip!==`attack`?b(t.rotation.y,{x:n.velocity.x/a,z:n.velocity.z/a}):t.rotation.y):t.rotation.y;Number.isNaN(n.heading)||n.last<0||i>.6||e.over!==void 0?n.heading=s:n.heading+=Math.atan2(Math.sin(s-n.heading),Math.cos(s-n.heading))*(1-Math.exp(-i*(n.follow>0||o!==void 0?24:te.body))),I.position.copy(t.position),I.rotation.set(t.rotation.x,n.heading,t.rotation.z,`YXZ`);let c=e.clip!==null&&h0.test(e.clip)?1/u(e.traits):r.grow;if(n.grown=n.last<0?c:n.grown+(c-n.grown)*(1-Math.exp(-i*6)),I.scale.copy(t.scale).multiplyScalar(n.grown),e.key===`opening:raptor`&&at&&e.over===void 0&&N?.opening?.unsaid!==!0){let r=N?.opening?.beat===`dome`&&e.clip!==`run`;n.perch=Math.min(1,Math.max(0,n.perch+(r?n.last<0?1:i/.2:-i/.28)));let a=n.perch*n.perch*(3-2*n.perch),[o,s]=[Math.sin(at.facing),Math.cos(at.facing)],c=F.set(at.at.x+o*g0.near+s*g0.along,at.at.y+g0.height,at.at.z+s*g0.near-o*g0.along);I.rotation.y=n.heading+Math.atan2(Math.sin(at.facing+g0.turn-n.heading),Math.cos(at.facing+g0.turn-n.heading))*a,e.clip===`leap`&&(c.y=Math.max(c.y,t.position.y)),I.position.lerp(c,a)}I.updateMatrixWorld(!0)}function un(e,n,r,i,a){let o=N?.rides?.seat!==void 0&&pe.has(a);if(i>(o?_0.train.metres:_0.metres)||i<_0.fromMetres)return;let{build:s,bind:c}=e.body,l=e=>new W(e*s.eye[0],c[K.head].y+s.eye[1],c[K.head].z+s.eye[2]).applyMatrix4(r),u=l(1),d=l(-1),f=F.copy(t.position).sub(u).normalize(),p=e=>Math.max(0,new W(e*.88,.05,.47).transformDirection(r).dot(f)-.12)/.88,m=5.5+5*n.seed;if((P/m+n.seed*9)%1<.13/m)return;if(o){let e=1-_0.train.fades*Math.min(1,i/_0.train.metres);fe.push({left:u,right:d,light:[e,e],ink:_0.train.ink,size:Math.max(s.eye[3]*1.6,i*_0.train.wide)});return}let h=Math.max(0,-f.dot(_e)),g=(_0.least+(1-_0.least)*Math.exp(-(1-h)*_0.spread))*(1-.72*Math.min(1,Math.max(0,(i-8)/(_0.metres-8))));fe.push({left:u,right:d,light:[g*Math.sqrt(p(1)),g*Math.sqrt(p(-1))],ink:_0.ink,size:s.eye[3]*1.6})}return{entities:e=>e.filter(e=>e.asset!==`fx.blood`&&e.asset!==`fx.tracer`),begin(e,n){N=e,P=n,pe=new Set(e.glints.map(e=>e.key)),ge=new Set(e.struck??[]);for(let e of ue)ge.has(e)||ue.delete(e);for(let[t,r]of(e.flights??[]).entries())A.has(r)||(A.add(r),r.of!==void 0&&j.set(r.of===`headline`?r.of:`actor:${r.of}`,r),C.flown(r,w(`${r.at.x}|${r.at.z}|${t}`),n,e.rain,e.hands?.raised??0));fe=[],d.clear(),rt=(N?.sky??0)<=0?null:rt??N.camera.yaw+Math.PI/2-n0.toHim;for(let e of ce)e.mesh.visible=!1,e.head&&(e.head.visible=!1);for(let e of E.values())e.mesh.visible=!1;t.getWorldDirection(_e)},animal(e,n){let r=n.root,i=l0[e.asset],a=u0[e.asset],[o,,c]=s(e.asset).size,l=r.position.distanceTo(t.position),u=l<f0+p.overMetres*(N?.over??0)+c*e.scale*.61,m=i?.hip??a?.hip??s(e.asset).size[1]*.5;if(ge.has(e.key)&&!ue.has(e.key)&&(ue.add(e.key),le.set(e.key,P),r.updateMatrixWorld(!0),mt(e,n),j.has(e.key)||j.set(e.key,{from:t.position.clone(),at:r.position.clone().setY(r.position.y+m*e.scale)})),u||j.delete(e.key),i){let t=e.key===`opening:small`&&N?.opening?.bite;t&&e.asset===`animal.gallimimus`&&ld(n,N.opening.bite.seconds-y.biteSeconds),nn(t?{...e,clip:`seize`}:e,n,i,u)}else if(a)U(e,n,a,u);else{if(r.visible=u,!u)return;if(e.asset===`animal.apex`){let t=D.get(n);t||D.set(n,t=cd(r,f,e.traits));let i=e.key===`opening:large`&&N?.opening?.bite?N.opening.bite.seconds-y.biteSeconds:void 0;t(e,P,P-(le.get(e.key)??-1/0),6*w(e.key),i,(N?.guardSave?.by??N?.intercept?.by)===e.key),e.over?.foot&&gp(n,e.over.foot)}r.traverseVisible(ft),B(r,r.position);let i=j.get(e.key);if(i){j.delete(e.key);let n=new W(i.at.x,i.at.y,i.at.z),a=n.clone().sub(F.set(i.from.x,i.from.y,i.from.z)).normalize(),o=w(`${e.key}${i.at.x}`);C.off(n,t.position,a,o,P),S.burst(n,a.setY(0).normalize(),r.position.y,o,P)}}u&&l<(rt===null?N?.moon||N?.opening?40:16:150)&&r.position.y-d.ground.height(r.position.x,r.position.z)<.4&&e.scale>0&&d.shade(i?it:r,o*e.scale,c*e.scale*.52,rt===null?N?.moon?{half:s(e.asset).size[1]*e.scale*_.high.along/_.high.up/2,way:N.moon.yaw,wide:.3}:void 0:{half:Math.min(9,s(e.asset).size[1]*e.scale*n0.long),way:rt,wide:n0.wide}),cn(e,r,m,u)},person:(e,t)=>{t.root.traverseVisible(e.asset===`prop.fall`?pt:z),B(t.root,t.root.position)},struck:()=>!0,gazes:()=>[],lamps:d.lamps,light:d.light,frame(e){d.frame(e),re?.frame(t.position,P,N?.room?.below===!0),ie?.frame(N?.room?.below===!0||N?.town!==void 0&&N.way?.leaving!==void 0),T?.frame(t.position,P,N?.room?.below===!0||N?.town!==void 0&&N.way?.leaving!==void 0),v.set(fe),S.frame(P),C.frame(P)},...d.grade?{grade:d.grade}:{},dispose(){o.removeFromParent(),d.dispose(),ee?.dispose(),ne?.dispose(),re?.dispose(),ie?.dispose(),T?.dispose(),v.dispose(),S.dispose(),C.dispose(),x.material.dispose(),M.dispose(),f.stock.dispose(),h.dispose(),g.dispose();for(let e of ce)e.material.dispose(),e.mesh.skeleton.dispose(),e.head?.geometry.dispose(),e.jaw?.geometry.dispose();for(let e of E.values())e.material.dispose(),e.mesh.skeleton.dispose();for(let e of[...ae.values(),...oe.values()])e.geometry.dispose()}}};export{ch as a,eu as c,s_ as i,e1 as n,fm as o,__ as r,nd as s,tv as t};