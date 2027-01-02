var e={title:`Handbook`,shut:`Close`,search:`Search`,none:`Nothing found`},t=t=>`<button type="button" class="b-ask" data-article="${t}" data-tip="${e.title}" aria-label="${e.title}"><i>?</i></button>`;function n(e,n){let r=e?.lastElementChild,i=r?.previousElementSibling;r&&n&&(i instanceof HTMLElement&&i.classList.contains(`b-ask`)?i.dataset.article!==n&&(i.dataset.article=n):r.insertAdjacentHTML(`beforebegin`,t(n)))}var r=`
.b-ask.b-ask.b-ask{flex:none;width:30px;height:36px;min-height:0;margin:0;padding:0;display:grid;place-items:center;border:0;border-radius:0;background:none;box-shadow:none;color:inherit;cursor:pointer}
.b-ask i{display:grid;place-items:center;box-sizing:border-box;width:19px;height:19px;border:1.5px solid currentColor;border-radius:50%;font:700 13px/1 var(--b-type);font-style:normal}
.b-ask.b-ask.b-ask:hover{background:var(--b-head-over)}
/* In a frame of window.ts the grip stands before the keys, by their order. */
[data-win] :is(.top,.head,.h)>.b-ask{order:2}
/* Beside a button of a window's, for what that one does. */
[data-win] .b-with{grid-column:1/-1;display:flex}[data-win] .b-with>button:first-child{flex:1;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left}
/* On the edge of a tray, after its pages. */
.b-pages .b-ask.b-ask.b-ask{height:26px;background:var(--b-sunk);box-shadow:inset 0 0 0 .5px var(--b-edge);color:var(--b-dim)}.b-pages .b-ask.b-ask.b-ask:hover{color:var(--b-ink)}
`;export{e as i,n,t as r,r as t};