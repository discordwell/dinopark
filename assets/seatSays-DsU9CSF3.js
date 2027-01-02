function e(e){let t=Object.assign(document.createElement(`div`),{className:`seat-says`}),n=document.createElement(`style`);t.innerHTML=`<b></b><small></small>`,n.textContent=`
.seat-says{position:absolute;inset:0;pointer-events:none}
.seat-says b{position:absolute;left:50%;bottom:20%;translate:-50% 0;font:600 19px/1.3 var(--b-type);color:#fffbea;text-shadow:0 1px 2px #0a2027,0 0 10px #0a2027;opacity:0;transition:opacity .25s}
.seat-says b.on{opacity:1}
.seat-says small{position:absolute;right:18px;bottom:14px;font:600 14px/1.3 var(--b-type);color:#fffbea;text-shadow:0 1px 2px #0a2027,0 0 8px #0a2027;opacity:0;transition:opacity .6s}
.seat-says small.on{opacity:.92}
`,e.append(n,t);let r=e=>t=>{t!==null&&e.textContent!==t&&(e.textContent=t),e.classList.toggle(`on`,t!==null)};return{acts:r(t.querySelector(`b`)),hint:r(t.querySelector(`small`))}}export{e as t};