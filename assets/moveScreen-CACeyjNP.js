import{n as e}from"./icons-Bek19WYm.js";import{r as t}from"./move-CEnxfQwL.js";import{t as n}from"./crate-look-DaJd34Hm.js";import{t as r}from"./theMove-24fnPrmw.js";import{n as i}from"./move-gL9MShnO.js";import{r as a}from"./panels-C-JNbBb_.js";import{i as o,t as s}from"./dayScene-Bh8yZLpj.js";import{t as c}from"./corner-OVWpkeih.js";import{t as l}from"./sound-p7p53gBZ.js";import{n as u}from"./packing-BQcCqVr0.js";import{n as d,r as f}from"./moveWords-DjRNaxH0.js";function p(e,t){if(e)return null;let n=l(),r=c(n),i=s({park:t,dayShare:null,card:!0,morning:!1,framed:null}),a=0,o=e=>{n.play(e?[{sound:`ui.letter`,at:null,volume:1}]:[],null,i),a=requestAnimationFrame(()=>o(!1))};return o(!0),{dispose(){cancelAnimationFrame(a),r.remove(),n.dispose()}}}var m=`
.mv{position:fixed;inset:0;color:#123849;font:15px/1.4 system-ui,sans-serif;overflow:auto;z-index:10}
.mv button{font:700 15px system-ui,sans-serif;color:#123849;background:#ffcb47;border:2px solid #123849;border-radius:8px;padding:7px 12px;cursor:pointer;box-shadow:2px 3px 0 #03263355;display:inline-flex;align-items:center;gap:8px}
.mv button:hover{background:#ffe08a}
.mv .card{position:fixed;left:min(max(50%,622px),calc(100% - 246px));top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 32px));background:#fff8e0;border:3px solid #123849;border-radius:12px;padding:14px 16px;box-shadow:4px 6px 0 #03263366;display:flex;flex-direction:column;gap:10px}
/* Round twenty-three: at 960x540 the last card's sum and button ran past the card's foot; the picture gives way. */
.mv .card .print svg{display:block;width:auto;max-width:100%;height:auto;max-height:calc(100cqh - 300px);margin:0 auto;border-radius:8px}
.mv .card p{margin:0;font-size:16px}
.mv .card p.things{font-size:14px;line-height:1.3;color:#45616a}
.mv .card .go{margin-left:auto}
.mv .card:not(.pair) .foot{margin-top:auto!important}
.mv .card .foot{align-self:stretch;display:flex;align-items:center;gap:10px;position:sticky;bottom:-14px;z-index:1;margin:0 -16px -14px;padding:6px 16px 14px;background:#fff8e0}
.mv button.back{background:none;border-color:transparent;box-shadow:none;font-weight:600;font-size:14px;color:#45616a;text-decoration:underline;padding:7px 4px}
.mv button.back:hover{background:none;color:#123849}
.mv .card .photo{align-self:center;padding:9px 9px 26px;background:#fffdf4;border-radius:3px;box-shadow:0 1px 0 #03263322,2px 5px 12px #03263355;transform:rotate(-1.6deg);animation:mv-photo .6s cubic-bezier(.2,1.1,.4,1) both}
.mv .card .photo img{display:block;width:100%;max-width:min(400px,calc((100cqh - 400px)*1.6));aspect-ratio:1.6;object-fit:cover}
.mv .told{display:flex;flex-direction:column;gap:10px;min-width:0}
/* Where there is room beside it the photograph is as large as what is said: under it, on a small screen, it was the size of a stamp (filmed 2026-12-26). */
@media (min-width:1000px){
.mv .card.pair{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:22px;align-items:center;left:50%;width:min(1040px,calc(100% - 56px));padding:20px 20px 16px 24px}
.mv .card.pair .photo{padding:12px 12px 34px}
.mv .card.pair .photo img{max-width:none}
/* What is scrolled goes under the foot, and not out again below it (2026-12-29, with large words). */
.mv .card.pair .foot{margin:0 0 -16px;padding:8px 0 16px;bottom:-16px}
}
/* It is seen from the first moment: it faded in, and the card stood with an empty space (day-1, 1367). */
@keyframes mv-photo{from{transform:translateY(-26px) rotate(-7deg)}to{transform:rotate(-1.6deg)}}
/* Round twenty-three: the last card's sum, a row at a time, the rule and its answer last. */
.mv .who{display:flex;flex-wrap:wrap;gap:5px 6px;margin:2px 0 6px}
.mv .who span{display:inline-flex;align-items:center;gap:4px;padding:2px 9px 2px 5px;border:2px solid #123849;border-radius:6px;background:#ffe2ad;font:700 13px system-ui,sans-serif;text-transform:uppercase}
.mv .who svg{width:26px;height:21px;flex:none}
.mv .sum{border-collapse:collapse;font-size:16px;line-height:1.25}
.mv .sum td{padding:3px 0;vertical-align:baseline}
.mv .sum td:first-child{font:800 19px Arial,sans-serif;text-align:right;white-space:nowrap;padding-right:12px;font-variant-numeric:tabular-nums}
.mv .sum tr{animation:mv-row .35s ease-out both}
.mv .sum tr:nth-child(2){animation-delay:.7s}
.mv .sum tr.is{animation-delay:1.4s}
.mv .sum tr.is td{border-top:2px solid #123849;padding-top:5px}
.mv .sum tr.is td:first-child{color:#0b6b3a;font-size:22px}
@keyframes mv-row{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
`,h=1500,g=96;function _(s,{at:c,headless:l,photo:_,days:v,council:y,onIsland:b,onBack:x}){let S=c.moved;if(!S)throw Error(`the last card is of a zoo that has moved`);let C=document.createElement(`style`);C.textContent=m,document.head.append(C);let w=document.createElement(`div`);w.className=`sized mv`,_&&(w.style.background=`url(${_.seen}) center/cover no-repeat`);let{councilM:T,startM:E}=i(S.cashM,S.councilM),D=(e,t,n=``)=>`<tr${n}><td>${a(e)}</td><td>${a(t)}</td></tr>`,O=u(c.park),k=f.endThings(O.animals.filter(e=>e.look).length,O.animals.reduce((e,t)=>e+t.casts.length,0)+O.kept.filter(e=>e.kind===`statue`).length,O.garden.length>0,O.gondola,O.drawings,O.shipped),A=x?`<button class="back" data-back="1">${a(f.back)}</button>`:``,j=o(S.heard).map((e,n)=>{let{text:r,print:i,head:o,beside:s}=`card`in e?e.card:{...e.chat,head:null,beside:void 0};return`<div class="card" role="dialog">${n===0?`<p>${a(f.waited(S.waited))}</p>`:``}${i&&i!==`confirmed`?`<div class="print">${t(i,S.month)}</div>`:``}<p>${o?`<b>${a(o)}</b> `:``}${a(r)}</p>${s?`<p><b>${a(d.by)}:</b> ${a(s)}</p>`:``}<div class="foot">${A}<button class="go">${a(f.goOn)}</button></div></div>`}),M=`<div class="card ${_?`pair`:``}" role="dialog">${_?`<div class="photo"><img src="${_.whole}" alt=""></div>`:`<div class="print">${t(`lease`,S.month)}</div>`}
    <div class="told">${S.forced?`<p>${a(f.endForced)}</p>`:``}<p>${a(f.endDays(v.open,v.guests,v.best))}</p><p>${a(f.endGo)}</p>
    <div class="who">${[...O.animals,...O.ahead].map(t=>`<span${t.wood?` style="border-color:${n[r[t.wood]].board};background:${n[r[t.wood]].panel}"`:``}>${e({tool:`pen`,species:t.species})??``}${a(t.name)}</span>`).join(``)}</div>${k?`<p class="things">${a(k)}</p>`:``}
    <table class="sum">${D(f.sum.carried(S.cashM),f.sum.carriedIs)}${D(f.sum.landing(T),y)}${D(f.sum.left(E),f.sum.leftIs,` class="is"`)}</table>
    <div class="foot">${A}<button class="go">${a(f.toIsland)}</button></div></div></div>`;s.append(w);let N=p(l,c.park),P=[...j,M],F=Promise.race([_?Promise.all([_.whole,_.seen].map(e=>{let t=new Image;return t.src=e,t.decode().catch(()=>void 0)})):Promise.resolve(),new Promise(e=>setTimeout(e,h))]),I=P.shift(),L=null,R=0,z=e=>{let t=j.includes(e);t&&!R&&(R=function(e,t,n){return t.reduce((t,r)=>(e.innerHTML=r,Math.max(t,e.querySelector(n)?.offsetHeight??0)),0)}(w,j,`.card`)),w.innerHTML=e,t&&function(e,t,n){let r=e.querySelector(t);r&&n>0&&(r.style.boxSizing=`border-box`,r.style.minHeight=`${n}px`)}(w,`.card`,R);let n=w.querySelector(`.card`),r=n?.querySelector(`.photo img`);n&&r&&(L?.disconnect(),L=new ResizeObserver(()=>{if(getComputedStyle(n).display===`grid`){r.style.maxWidth=``;return}let e=n.scrollHeight-n.clientHeight,t=r.offsetHeight;e>0&&t>g&&(r.style.maxWidth=`${Math.round(Math.max(g,t-e-2)*1.6)}px`)}),L.observe(n),L.observe(r))};I===M?F.then(()=>z(I)):z(I),w.addEventListener(`click`,e=>{let t=e.target instanceof Element?e.target.closest(`button`):null;if(!t)return;if(t.dataset.back)return V();let n=P.shift();n===void 0?(B(),b()):F.then(()=>z(n))});let B=()=>{L?.disconnect(),N?.dispose(),w.remove(),C.remove(),window.removeEventListener(`keydown`,H)},V=()=>{x&&(B(),x())},H=e=>{e.code===`Escape`&&!e.repeat&&V()};window.addEventListener(`keydown`,H)}export{_ as openMove};