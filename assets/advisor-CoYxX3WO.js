import{t as e}from"./advisor-DfZHRNnf.js";import{r as t}from"./panels-CdxLOwjB.js";var n=`
.dp-advisor{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);display:flex;align-items:flex-end;gap:8px;pointer-events:auto;max-width:min(620px,calc(100% - 24px));z-index:4}
.dp-advisor .face{width:52px;height:52px;flex:none}
.dp-advisor .face svg{width:100%;height:100%;display:block}
.dp-advisor .say{position:relative;background:#fff5d5;color:#123849;font:600 15px/1.35 system-ui,sans-serif;padding:9px 14px;border-radius:14px;border:2px solid #123849;box-shadow:2px 3px 0 rgba(6,60,68,.34);margin-bottom:6px;transition:opacity .25s;text-wrap:balance}
.dp-advisor .say::before{content:"";position:absolute;left:-9px;bottom:12px;border:7px solid transparent;border-right-color:#123849;border-left:0}
.dp-advisor .say.react{background:#ffe467}
.dp-advisor .say.long{font-size:14px}
.dp-advisor .say .pic{display:inline-block;width:1.5em;height:1.5em;vertical-align:-.4em;margin-right:6px}
.dp-advisor .say .pic svg{width:100%;height:100%;display:block}
/* An instruction that is also its own button (R75: Series B's line opens the rebuild). */
.dp-advisor .say.act{cursor:pointer;background:#136372;color:#fff5d5}
.dp-advisor .say.act::after{content:" \\25B8"}
.dp-advisor .say.act:hover{border-color:#ffb928}
@media (max-width:1100px),(max-height:620px){
  .dp-advisor .face{width:40px;height:40px}
  .dp-advisor .say{font-size:13px;padding:6px 10px}
  .dp-advisor .say.long{font-size:12.5px}
}
`;function r(n){let r=document.createElement(`div`);r.className=`dp-advisor`,r.setAttribute(`role`,`status`),r.innerHTML=`<div class="face" title="Your advisor from the lab">${e.neutral}</div><div class="say"></div>`,n.append(r);let i=r.querySelector(`.say`),a=r.querySelector(`.face`),o=`neutral`,s=``,c=``,l=null,u=0,d=null,f=null;i.addEventListener(`click`,()=>{l&&u>=l.from?l=null:f&&f()});let p=()=>{let n=l&&u<l.until?l:null;l&&!n&&(l=null);let r=n!==null&&u<n.from,p=r?``:n?n.text:s,m=r||n?``:c,h=`${r}:${n!==null}:${p}:${m}`,g=n&&!r?n.face:`neutral`;g!==o&&(o=g,a.innerHTML=e[o]),h!==d&&(d=h,i.innerHTML=(m?`<span class="pic" aria-hidden="true">${m}</span>`:``)+t(p),i.hidden=p===``,i.classList.toggle(`react`,n!==null),i.classList.toggle(`long`,p.length>90),i.classList.toggle(`act`,n===null&&f!==null))};return{instruct(e,t){s=e.text,c=e.pic??``,(t??null)!==f&&(d=null),f=t??null,p()},react(e,t,n=0,r=`neutral`){l={text:e,from:u+n,until:u+n+t,face:r},p()},hush(){l=null,p()},frame(e){u+=e,p()},dispose:()=>r.remove()}}export{r as n,n as t};