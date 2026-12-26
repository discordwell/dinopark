import{n as e,t}from"./speaksBeside-C9JlmMTm.js";import{r as n}from"./panels-Du6CBPdK.js";var r=`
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
/* A line a click sends away for good: the owner's long ones (two players of 2026-12-22 could not get rid of the towers'). */
.dp-advisor .say.closes{cursor:pointer;padding-right:34px}
.dp-advisor .say.closes::after{content:"\\2715";position:absolute;right:10px;top:6px;font-size:15px}
.dp-advisor .say.closes:hover{border-color:#ffb928}
/* Right clicks over it had taken nothing back while a coaster was drawn (day-2, 2026-12-24). */
.dp-advisor.through,.dp-advisor.through *{pointer-events:none}
/* What he asks for is done somewhere: a click goes there. */
.dp-advisor .say.goes{cursor:pointer}
.dp-advisor .say.goes::after{content:" \\25B8";color:#136372}
.dp-advisor .say.goes:hover{border-color:#ffb928}
@container page (max-width:1100px) or (max-height:620px){
  .dp-advisor .face{width:40px;height:40px}
  .dp-advisor .say{font-size:13px;padding:6px 10px}
  .dp-advisor .say.long{font-size:12.5px}
}
`;function i(r){let i=document.createElement(`div`);i.className=`dp-advisor`,i.setAttribute(`role`,`status`),i.innerHTML=`<div class="face" title="Your advisor from the lab">${e.neutral}</div><div class="say"></div>`,r.append(i);let a=t(i,r),o=i.querySelector(`.say`),s=i.querySelector(`.face`),c=`neutral`,l=``,u=``,d=null,f=0,p=null,m=null,h=null,g=null;o.addEventListener(`click`,()=>{d&&f>=d.from?d=null:m?m():h?h():g?.()});let _=()=>{let t=d&&f<d.until?d:null;d&&!t&&(d=null);let r=t!==null&&f<t.from,a=r?``:t?t.text:l,_=r||t?``:u,v=`${r}:${t!==null}:${a}:${_}`,y=t&&!r?t.face:`neutral`;y!==c&&(c=y,s.innerHTML=e[c]),v!==p&&(p=v,o.innerHTML=(_?`<span class="pic" aria-hidden="true">${_}</span>`:``)+n(a),o.hidden=a===``,i.style.visibility=a===``&&!r?`hidden`:``,o.classList.toggle(`react`,t!==null),o.classList.toggle(`long`,a.length>90),o.classList.toggle(`act`,t===null&&m!==null),o.classList.toggle(`closes`,t===null&&h!==null),o.classList.toggle(`goes`,t===null&&h===null&&m===null&&g!==null))};return{instruct(e,t){l=e.text,u=e.pic??``,((t??null)!==m||!e.go!=!g)&&(p=null),m=t??null,h=e.close??null,g=e.go??null,_()},react(e,t,n=0,r=`neutral`){d={text:e,from:f+n,until:f+n+t,face:r},_()},reacting:()=>d!==null&&f<d.until,reaction:()=>d!==null&&f<d.until?d.text:null,hush(){d=null,_()},through(e){i.classList.toggle(`through`,e)},frame(e){f+=e,_(),i.style.visibility===``&&a(o.textContent??``)},dispose:()=>i.remove()}}export{i as n,r as t};