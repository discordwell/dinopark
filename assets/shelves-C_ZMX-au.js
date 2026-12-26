import{n as e}from"./print-DXjAQjMF.js";import{t}from"./fbLook-DpcwP1XV.js";import{r as n}from"./no-BRwkVk6e.js";import{r}from"./panels-Du6CBPdK.js";var i=`
.fb-letter{left:50%;top:50%;transform:translate(-50%,-58%) scale(1.5);width:352px;height:174px;padding:0;border:0;border-radius:0;background:none;box-shadow:1px 5px 0 #03263355;font:16px Arial,sans-serif}
.fb-letter>svg{position:absolute;inset:0;width:100%;height:100%}
.fb-letter>*{position:absolute;white-space:nowrap}
.fb-letter .seal{left:13px;top:9px;width:62px;height:62px}
.fb-letter .seal svg{width:100%;height:100%;display:block}
.fb-letter strong{left:82px;top:22px;font:700 21px Georgia,serif}
.fb-letter .says{left:27px;top:75px;font-size:18px}
/* The landing's line is longer than the card (the seventeenth play: "other." stood off its right edge): it wraps in two. */
.fb-letter .says.wrap{width:300px;white-space:normal;font-size:16px;line-height:1.1;top:70px}
/* The note's paper covers the sheet's two ruled lines from where they start (x 23): from 27 it left their ends
   showing, a stray "=" before "The night took" (stranger U, round twenty-one). */
.fb-letter .note{left:23px;top:98px;font:600 13px Arial,sans-serif;color:#45616a;background:${e};padding:0 4px}
/* A note longer than the room left of the date (the investors' towers) is printed on the letter itself, under its
   number: the sheet is taller (round twenty: the slip under the card read as a sticker beside its button). Round
   twenty-one: art's tall sheet, the whole card; the note under its rule, as brochure.md places it. */
.fb-letter.tall{height:${t.tallLetterPixels}px}
.fb-letter .note.long{left:27px;top:174px;width:300px;white-space:normal;font:700 13px/16px Arial,sans-serif;color:#123849;background:none;padding:0}
.fb-letter .note.why{display:flex;align-items:center;gap:4px;top:95px;font-size:12px;color:#b3261e}
.fb-letter .note.why svg{width:24px;height:18px;flex:none}
.fb-letter .guests{left:27px;top:114px;display:flex;align-items:center;gap:7px;font-weight:800;font-size:30px;font-variant-numeric:tabular-nums}
.fb-letter .guests em{font:600 15px Arial,sans-serif;color:#45616a;font-style:normal}
.fb-letter .guests span{font-size:60%;color:#45616a;font-weight:600}
.fb-letter .guests svg{width:36px;height:32px}
.fb-letter .date{left:253px;top:95px;width:76px;height:59px;transform:rotate(-6deg)}
.fb-letter .date svg{position:absolute;inset:0;width:100%;height:100%}
.fb-letter .date b{position:absolute;left:0;right:0;top:6px;text-align:center;color:#fff5d5;font-size:10px;letter-spacing:.06em}
.fb-letter .date span{position:absolute;left:0;right:0;top:24px;text-align:center;font:800 28px Georgia,serif}
.fb-letter button.go{left:auto;right:-6px;bottom:-34px;font-size:14px;padding:4px 14px}
/* Right of the guests line, not over it (stranger I, 126, 298: A DAY LATE covered the ask's number): on a
   verdict the line is set smaller, so the count and the ask end before the stamp. */
.fb-letter:has(.stamp) .guests{font-size:24px}
.fb-letter .stamp{left:232px;top:96px;padding:2px 10px;border:4px solid currentColor;border-radius:6px;font:900 30px Georgia,serif;letter-spacing:.08em;transform:rotate(-12deg);opacity:.86}
.fb-letter .stamp.met{color:#148363}
.fb-letter .stamp.missed{color:#ed4034}
.fb-letter .stamp.bridge{color:#c86a00;font-size:24px}
.fb-letter .stamp.late{color:#c86a00;font-size:20px}
.fb-letter .stamp small{display:block;font:700 12px Arial,sans-serif;letter-spacing:0;text-align:center}
.fb-letter .rounds{left:auto;right:30px;top:147px;display:flex;gap:2px}
.fb-letter .rounds span{position:relative;width:21px;height:21px}
.fb-letter .rounds span svg{width:100%;height:100%;display:block}
.fb-letter .rounds span.missed{opacity:.35}
.fb-letter .rounds span.missed::after{content:'';position:absolute;left:3px;right:3px;top:9px;height:3px;background:#ed4034;transform:rotate(-35deg)}
.fb-letter .secs{left:14px;right:14px;top:178px;display:flex;flex-direction:column;gap:5px;white-space:normal;background:#fff5d5;border:2px solid #123849;border-radius:4px;padding:7px 9px;box-shadow:1px 3px 0 #03263355}
.fb-letter .sec{display:flex;gap:8px;align-items:center;font-size:12.5px;line-height:1.25;white-space:normal}
.fb-letter .sec svg{width:34px;height:26px;flex:none}
.fb-letter.act{top:24px;transform:translate(-50%,0) scale(1.25);transform-origin:top center}
.fb-letter .secs button.go{position:static;align-self:flex-end;margin-top:2px}
`;function a(e,t,n,r){let i=e.width/2,a=e.height/2,o=t.x-i,s=t.y-a,c=Math.min((i-n)/Math.max(Math.abs(o),1e-6),(a-n)/Math.max(Math.abs(s),1e-6),1);for(;c>0&&r({x:i+o*c,y:a+s*c});)c-=.02;return c=Math.max(0,c),{x:i+o*c,y:a+s*c}}function o(e,t,n,r){return t.some(t=>t.x>n&&t.y>n&&t.x<e.width-n&&t.y<e.height-n&&!r(t))?null:t[0]??null}var s=`.dp-edge{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;padding:0;border:0;background:none;pointer-events:auto;cursor:pointer;filter:drop-shadow(1px 2px 0 #03263355);z-index:3}
.dp-edge[hidden]{display:none}.dp-edge svg{display:block;width:100%;height:100%;overflow:visible}`,c=e=>e.querySelector(`.dp-edge.off:not([hidden])`)!==null,l=`M0 -8L2.2 -2.8L7.8 -2.4L3.5 1.2L4.9 6.7L0 3.7L-4.9 6.7L-3.5 1.2L-7.8 -2.4L-2.2 -2.8Z`;function u(e,t){let n=Object.assign(document.createElement(`button`),{className:`dp-edge`,hidden:!0,ariaLabel:`Show it`}),r=document.createElement(`style`);r.textContent=s,n.addEventListener(`click`,t),e.append(r,n);let i=``;return{show(e,t,r){if(n.hidden=e===null,!e)return;n.classList.toggle(`off`,e.at.x<0||e.at.y<0||e.at.x>innerWidth||e.at.y>innerHeight);let o=e.over?e.at:a({width:innerWidth,height:innerHeight},e.at,t,r),s=e.over?90:Math.atan2(e.at.y-innerHeight/2,e.at.x-innerWidth/2)*180/Math.PI,c=`${e.colour}:${e.icon}:${Math.round(s)}`;c!==i&&(i=c,n.innerHTML=`<svg viewBox="-15 -15 30 30" aria-hidden="true"><path d="M13 -5L22 0L13 5Z" fill="#123849" transform="rotate(${s.toFixed(0)})"/><circle r="12" fill="${e.colour}" stroke="#123849" stroke-width="2.5"/><path d="${e.icon}" fill="#123849"/></svg>`),n.style.left=`${o.x}px`,n.style.top=`${o.y}px`}}}function d(e,t){e.addEventListener(`wheel`,e=>{e.target.closest(`.fb-marks,.line-marks`)&&(e.preventDefault(),t.dispatchEvent(new WheelEvent(`wheel`,e)))},{passive:!1})}var f={animals:`Animals`,rides:`Rides`,garden:`Garden`};function p(e){let t=[`rides`,`garden`].filter(t=>e.some(e=>e.tab===t&&e.tiles.length>0));return t.length?[`animals`,...t]:[]}var m=(e,t)=>p(e).includes(t)?t:`animals`,h=(e,t,n)=>{let i=p(e);if(!i.length)return``;let a=t=>t===`animals`?n:e.some(e=>e.tab===t&&e.tiles.some(e=>e.wanted&&!e.on)),o=n=>n!==t&&e.some(e=>e.tab===n&&e.tiles.some(e=>e.fresh));return`<div class="fb-tabs" role="tablist">${i.map(e=>`<button role="tab" aria-selected="${e===t}" data-action="tab" data-tab="${e}" class="${e===t?`on`:a(e)?`wanted`:``}">${r(f[e])}${o(e)?`<s></s>`:``}</button>`).join(``)}</div>`},g=9,_=e=>{let t=Math.max(...e.split(` `).map(e=>e.length));return`<b${t>g?` style="font-size:${Math.max(9.5,117/t).toFixed(1)}px"`:``}>${r(e)}</b>`},v=e=>e.tiles.map(t=>{let i=t.shut!==void 0&&t.has!==void 0?` style="--has:${Math.floor(Math.max(0,Math.min(1,t.has))*50)*2}%"`:``;return`${t.under?`<i>${r(t.under)}</i>`:``}<button class="dp-tile${t.on?` on`:t.wanted?` wanted`:``}${i?` saving`:``}"${i} data-action="shelf" data-id="${r(t.id)}" ${t.shut===void 0?``:n(t.shut)} title="${r(t.title??t.name)}">${t.fresh?`<em>${r(t.fresh)}</em>`:``}${t.icon}<span class="nm">${e.small?`<b>${r(t.name)}</b>`:_(t.name)}<span class="sub"><span class="pr">${r(t.price)}</span></span></span></button>`}).join(``),y=`
.fb-tabs{display:flex;gap:3px}
.fb-tabs button{position:relative;flex:1 1 0;min-width:0;padding:5px 0;font-size:12px;letter-spacing:-.02em}
.fb-tabs button s{position:absolute;right:-3px;top:-4px;width:11px;height:11px;border-radius:50%;background:#ed4034;border:2px solid var(--ink)}
.fb-pal .dp-tile{position:relative}
.fb-pal .dp-tile em{position:absolute;right:-5px;top:-7px;padding:0 4px;border-radius:6px;background:#ed4034;color:#fff8e0;border:1.5px solid var(--ink);font:800 9px/11px system-ui,sans-serif}
.fb-tabs button.wanted{box-shadow:inset 0 0 0 3px var(--gold);animation:fb-want 1.6s ease-in-out infinite}
.fb-pal .dp-tile svg{width:36px;height:36px;flex:none}
.fb-pal .dp-tiles.small{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.fb-pal .small>i{grid-column:1/-1;font:700 11px system-ui;color:var(--dim);margin-top:2px}
.fb-pal .small .dp-tile{min-height:0;padding:4px 2px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center}
.fb-pal .small .dp-tile svg{width:30px;height:28px}
.fb-pal .small .dp-tile .nm{display:block;width:100%;line-height:1.1}
.fb-pal .small .dp-tile .nm b{display:block;font-size:11px;white-space:nowrap;overflow:visible}
.fb-pal .small .dp-tile .sub{display:block;font-size:11px;justify-content:center;text-align:center}
/* In a small window, or with large words: everything a little smaller, and each name whole. */
@container page (max-width:1100px){
  .fb-pal{width:174px}
  .fb-pal .dp-tile{gap:5px;padding-right:5px}
  .fb-pal .dp-tile .ic,.fb-pal .dp-tile svg{width:28px;height:28px}
  .fb-pal .dp-tile .nm{font-size:12.5px;letter-spacing:-.01em}
  .fb-pal .small .dp-tile .nm b,.fb-pal .small .dp-tile .sub{font-size:10px;letter-spacing:-.04em;text-overflow:clip}
  .fb-tabs button{flex:1 1 auto}
}
`;export{d as a,o as c,h as i,c as l,v as n,l as o,m as r,u as s,y as t,i as u};