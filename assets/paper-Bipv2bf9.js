import{n as e,r as t,t as n}from"./move-BxIVzUmu.js";import{a as r,l as i,r as a,u as o}from"./letters-LXR-v7a7.js";import{n as s,t as c}from"./zoo-ztIGJWZs.js";/* empty css              */function l(l){let u=document.body;if(u.style.cssText=`height:100vh;display:grid;align-content:center;gap:54px;color:#123849;background:#236571;font:16px Arial,sans-serif`,l===`letters`)u.style.gridTemplateColumns=`repeat(3, 352px)`,u.style.justifyContent=`center`,u.innerHTML=[`first`,`shut`,`notice`,`lobby`,`lease`,`resort`].map((n,r)=>{let a=[`founders`,`welfare`,`ministry`,`ministry`,`tourism`,`tourism`][r];return`<article class="letter">${o(a)}
        <div class="seal">${i(a)}</div>
        <div style="left:96px;top:17px;width:216px;height:136px">${t(n)}</div>
        ${n===`lobby`?`<div style="left:25px;top:115px;width:36px;height:36px">`+e+`</div>`:``}
        </article>`}).join(``);else if(l===`calendar`)u.innerHTML=[0,4,8,12].map(e=>`<div style="display:flex;gap:36px;justify-content:center;align-items:center">
      <div style="width:216px">${t(`notice`,e)}</div>
      ${[e,e+1,e+2,e+3].filter(e=>e<=12).map(e=>`<div style="width:132px">`+n(e)+`</div>`).join(``)}
    </div>`).join(``);else if(l===`strip`){let e=[0,.25,.5,.75,1],t=`welfare`;u.innerHTML=e.map(e=>`<div style="display:flex;gap:24px;justify-content:center;align-items:center">
      <article class="strip">${o(t,!0)}<div class="seal">${i(t)}</div>
      <strong>The Animal Welfare Board</strong><div class="demand">Keep every animal fed.</div>
      <div class="guests">${r}224 <span>/ 440</span></div>
      <div class="date">${a(t)}<b>BY DAY</b><span>3</span></div></article>
      <div style="width:150px">${s(e)}</div>
      <div style="width:75px">${s(e)}</div>
      <div style="background:#fff5d5;padding:6px;border-radius:6px;width:48px">${c}</div>
    </div>`).join(``)}}export{l as paper};