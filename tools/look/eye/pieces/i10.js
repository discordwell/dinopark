// The island three years old: whole, its zones, close by. Then the clock stands no longer and one walk is looked at.
const r=[]; const all=await areas(); const L=all.find(a=>kindOf(a.id)==='landing'), T=all.find(a=>/townroad/.test(a.id)), N=all.find(a=>/woods/.test(a.id));
await lookAt(L.id,L.pens[1].corner,60,2,4); await s('40-near-landing'); if (T?.pens[0]) { await lookAt(T.id,T.pens[0].corner,70,2,3); await s('40-near-townroad') } if (N?.pens[0]) { await lookAt(N.id,N.pens[0].corner,70,2,3); await s('40-near-woods') }
await lookAt(L.id,L.pens[1].corner,24,2,4.4); await s('41-closest'); r.push(JSON.stringify(all).slice(0,900)); return r.join('\n')
