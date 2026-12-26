import{t as e}from"./icons-AN1kMq6Y.js";import{r as t}from"./move-BxIVzUmu.js";import{t as n}from"./crate-look-DaJd34Hm.js";import{Ot as r}from"./pieces-C7qdr7Ag.js";import{n as i}from"./move-CRUZFsRL.js";import{r as a}from"./panels-Du6CBPdK.js";import{i as o,t as s}from"./dayScene-DDhkhZ0A.js";import{t as c}from"./corner-D0BuFELS.js";import{t as l}from"./sound-CFMd14e1.js";import{n as u}from"./packing-CQeEO3ji.js";import{r as d}from"./moveWords-CqloXy1T.js";function f(e,t){if(e)return null;let n=l(),r=c(n),i=s({park:t,dayShare:null,card:!0,morning:!1,framed:null}),a=0,o=e=>{n.play(e?[{sound:`ui.letter`,at:null,volume:1}]:[],null,i),a=requestAnimationFrame(()=>o(!1))};return o(!0),{dispose(){cancelAnimationFrame(a),r.remove(),n.dispose()}}}var p=`
.mv{position:fixed;inset:0;color:#123849;font:15px/1.4 system-ui,sans-serif;overflow:auto;z-index:10}
.mv button{font:700 15px system-ui,sans-serif;color:#123849;background:#ffcb47;border:2px solid #123849;border-radius:8px;padding:7px 12px;cursor:pointer;box-shadow:2px 3px 0 #03263355;display:inline-flex;align-items:center;gap:8px}
.mv button:hover{background:#ffe08a}
.mv .card{position:fixed;left:min(max(50%,622px),calc(100% - 246px));top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 32px));background:#fff8e0;border:3px solid #123849;border-radius:12px;padding:14px 16px;box-shadow:4px 6px 0 #03263366;display:flex;flex-direction:column;gap:10px}
/* Round twenty-three: at 960x540 the last card's sum and button ran past the card's foot; the picture gives way. */
.mv .card .print svg{display:block;width:auto;max-width:100%;height:auto;max-height:calc(100cqh - 300px);margin:0 auto;border-radius:8px}
.mv .card p{margin:0;font-size:16px}
.mv .card p.things{font-size:14px;line-height:1.3;color:#45616a}
.mv .card .go{margin-left:auto}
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
.mv .card.pair .foot{margin:0;padding:8px 0 0;bottom:0}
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
`,m=1500,h=96;function g(s,{at:c,headless:l,photo:g,days:_,evenings:v,council:y,onIsland:b,onBack:x}){let S=c.moved;if(!S)throw Error(`the last card is of a zoo that has moved`);let C=document.createElement(`style`);C.textContent=p,document.head.append(C);let w=document.createElement(`div`);w.className=`sized mv`,g&&(w.style.background=`url(${g.seen}) center/cover no-repeat`);let{councilM:T,startM:E}=i(S.cashM,S.councilM),D=(e,t,n=``)=>`<tr${n}><td>${a(e)}</td><td>${a(t)}</td></tr>`,O=u(c.park),k=d.endThings(O.animals.filter(e=>e.look).length,O.animals.reduce((e,t)=>e+t.casts.length,0)+O.kept.filter(e=>e.kind===`statue`).length,O.gondola,O.drawings,O.shipped),A=x?`<button class="back" data-back="1">${a(d.back)}</button>`:``,j=o(S.heard).map((e,n)=>{let{text:r,print:i,head:o}=`card`in e?e.card:{...e.chat,head:null};return`<div class="card" role="dialog">${n===0?`<p>${a(d.waited(S.waited))}</p>`:``}${i&&i!==`confirmed`?`<div class="print">${t(i,S.month)}</div>`:``}<p>${o?`<b>${a(o)}</b> `:``}${a(r)}</p><div class="foot">${A}<button class="go">${a(d.goOn)}</button></div></div>`}),M=`<div class="card ${g?`pair`:``}" role="dialog">${g?`<div class="photo"><img src="${g.whole}" alt=""></div>`:`<div class="print">${t(`lease`,S.month)}</div>`}
    <div class="told">${S.forced?`<p>${a(d.endForced)}</p>`:``}<p>${a(d.endDays(_.open,_.guests,_.best))}</p>${v?`<p>${a(v)}</p>`:``}<p>${a(d.endGo(O.animals.length+O.ahead.length))}</p>
    <div class="who">${[...O.animals,...O.ahead].map(t=>`<span${t.wood?` style="border-color:${n[r[t.wood]].board};background:${n[r[t.wood]].panel}"`:``}>${e({tool:`pen`,species:t.species})??``}${a(t.name)}</span>`).join(``)}</div>${k?`<p class="things">${a(k)}</p>`:``}
    <table class="sum">${D(d.sum.carried(S.cashM),d.sum.carriedIs)}${D(d.sum.landing(T),y)}${D(d.sum.left(E),d.sum.leftIs,` class="is"`)}</table>
    <div class="foot">${A}<button class="go">${a(d.toIsland)}</button></div></div></div>`;s.append(w);let N=f(l,c.park),P=[...j,M],F=Promise.race([g?Promise.all([g.whole,g.seen].map(e=>{let t=new Image;return t.src=e,t.decode().catch(()=>void 0)})):Promise.resolve(),new Promise(e=>setTimeout(e,m))]),I=P.shift(),L=null,R=e=>{w.innerHTML=e;let t=w.querySelector(`.card`),n=t?.querySelector(`.photo img`);t&&n&&(L?.disconnect(),L=new ResizeObserver(()=>{if(getComputedStyle(t).display===`grid`){n.style.maxWidth=``;return}let e=t.scrollHeight-t.clientHeight,r=n.offsetHeight;e>0&&r>h&&(n.style.maxWidth=`${Math.round(Math.max(h,r-e-2)*1.6)}px`)}),L.observe(t),L.observe(n))};I===M?F.then(()=>R(I)):R(I),w.addEventListener(`click`,e=>{let t=e.target instanceof Element?e.target.closest(`button`):null;if(!t)return;if(t.dataset.back)return B();let n=P.shift();n===void 0?(z(),b()):F.then(()=>R(n))});let z=()=>{L?.disconnect(),N?.dispose(),w.remove(),C.remove(),window.removeEventListener(`keydown`,V)},B=()=>{x&&(z(),x())},V=e=>{e.code===`Escape`&&!e.repeat&&B()};window.addEventListener(`keydown`,V)}export{g as openMove};