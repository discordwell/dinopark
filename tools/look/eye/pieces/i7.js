const r=[]; const all=await areas(); r.push(JSON.stringify(all).slice(0,1500));
const card=async(id,c,half,name,dx=1,dy=1)=>{ await shut(); await lookAt(id,c,half,dx,dy); await s('40-near-'+name); const p=await pageOf(id,c,dx,dy); await e.click(p.x,p.y); await e.run(12); await s('41-card-'+name); r.push(name+': '+(await words()).slice(0,420)); await e.key('Escape'); await e.run(3) };
const L=all.find(a=>kindOf(a.id)==='landing');
await card(L.id,L.pens[0].corner,60,'animal',2.5,2.5);
await card(L.id,(L.b.find(b=>b.kind==='yard')??L.b[0]).corner,60,'yard');
await card(L.id,L.b.find(b=>b.kind==='lab').corner,60,'lab');
const R=all.find(a=>kindOf(a.id)==='resort'); if (R.resorts[0]) await card(R.id,R.resorts[0].corner,80,'hotel'); 
const T=all.find(a=>kindOf(a.id)==='stables'); await card(T.id,T.pens[0].corner,60,'stables-animal',2,2);
const N=all.find(a=>kindOf(a.id)==='hatchery'); if (N?.nursery) await card(N.id,N.nursery.corner,60,'nursery');
const V=all.find(a=>kindOf(a.id)==='aviary'); await lookAt(V.id,cellOf?cellOf(20,12):12*W+20,110); await s('42-near-aviary');
const F=all.find(a=>kindOf(a.id)==='safari'); await lookAt(F.id,12*W+20,110); await s('42-near-safari');
return r.join('\n')
