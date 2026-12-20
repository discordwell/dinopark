// Tested constants, sampling distributions and timing allowances are design judgments (J).
// Calculated scores and distances are derived (D). Trial observations are measured (M).
// All distances on the public graph count 160 m links. Node ids are construction order.
'use strict';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function hash(...xs) {
  let h = 2166136261;
  for (const x of xs) { h = Math.imul(h ^ (x | 0), 16777619); h ^= h >>> 13; }
  return (h ^ h >>> 16) >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const order = (r, a) => a.map(x => [r(), x]).sort((u,v) => u[0]-v[0]).map(v=>v[1]);
const ids = n => Array.from({length:n},(_,i)=>i);
const sum = xs => xs.reduce((a,b)=>a+b,0);
const mean = xs => sum(xs)/xs.length;
const species = [
  {name:'Dryosaurus', land:0, pull:2, force:1, size:1, cost:4},
  {name:'Velociraptor', land:1, pull:6, force:2, size:0, cost:6},
  {name:'Ceratosaurus', land:2, pull:9, force:3, size:3, cost:9},
  {name:'Allosaurus', land:0, pull:12, force:4, size:4, cost:12}
];
function graph(p) {
  const adj = p.xy.map(()=>[]);
  for (const [a,b] of p.edges) {adj[a].push(b);adj[b].push(a);}
  for (const col of adj) col.sort((a,b)=>a-b);
  const paths = adj.map((_,a)=>{
    const seen = []; seen[a]=[a]; const q=[a];
    for(let k=0;k<q.length;k++) for(const b of adj[q[k]]) if(!seen[b]){
      seen[b]=seen[q[k]].concat(b); q.push(b);
    }
    return seen;
  });
  return {adj,paths,d:(a,b)=>paths[a][b].length-1};
}
function proposal(site, index) {
  const r=rng(hash(site,index,11)), n=7+Math.floor(r()*5);
  const p={site,xy:[[0,0]],edges:[]}, style=Math.floor(r()*3);
  const directions=[[0,1],[1,0],[0,-1],[-1,0]];
  while(p.xy.length<n) {
    const places=[];
    for(let a=0;a<p.xy.length;a++) for(const [dx,dy] of directions){
      const [x,y]=p.xy[a], q=[x+dx,y+dy];
      if(Math.max(...q.map(Math.abs))>4 || p.xy.some(v=>v[0]===q[0]&&v[1]===q[1]))continue;
      places.push([a,q]);
    }
    const tips=places.filter(([a])=>a===p.xy.length-1);
    const [a,q]=pick(r,style!==1&&tips.length?tips:places);
    p.edges.push([a,p.xy.length]); p.xy.push(q);
  }
  if(style===2) for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){
    if(Math.abs(p.xy[a][0]-p.xy[b][0])+Math.abs(p.xy[a][1]-p.xy[b][1])===1
      && !p.edges.some(([u,v])=>u===a&&v===b)&&r()<0.8)p.edges.push([a,b]);
  }
  const g=graph(p), slots=order(r,ids(n).slice(1));
  p.door=slots.pop(); p.bunker=pick(r,ids(n));
  const large=pick(r,[2,3]);
  p.pens=slots.slice(0,3).map((v,i)=>({v,s:i===0?large:pick(r,ids(4)),near:Math.floor(r()*3),
    steel:+(r()<0.45),wide:+(r()<0.55)}));
  p.st=order(r,ids(n)).slice(0,1+ +(r()<0.45));
  const uncovered=()=>p.edges.find(([a,b])=>{
    const dist=v=>Math.min(...p.st.map(s=>g.d(v,s)));
    return 80*(dist(a)+dist(b)+1)>500;
  });
  while(uncovered()){
    const e=uncovered(); p.st.push(e.slice().sort((a,b)=>
      Math.min(...p.st.map(s=>g.d(b,s)))-Math.min(...p.st.map(s=>g.d(a,s)))||a-b)[0]);
  }
  p.st.sort((a,b)=>a-b);
  p.tunnel=r()<0.50 ? order(r,[0,1,2]).slice(0,2).sort():[];
  p.flags=ids(3).map(()=>+(r()<0.52));
  return p;
}
const land=(p,v)=> hash(p.site,...p.xy[v],531)%3;
function profile(p,g) {
  const journey=[0], frames=[];
  for(const e of p.pens){
    journey.push(...g.paths[journey.at(-1)][e.v].slice(1));
    const a=p.xy[journey.at(-3)], b=p.xy[journey.at(-2)], c=p.xy[e.v];
    frames.push(+(!!a && (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])===0));
  }
  journey.push(...g.paths[journey.at(-1)][p.door].slice(1));
  const shape=p.edges.length>=p.xy.length?'circuit':g.adj.some(x=>x.length>2)?'fork':'ribbon';
  return {journey,frames,shape};
}
function assess(p) {
  const g=graph(p), {journey,frames,shape}=profile(p,g), risk=sum(p.flags);
  const ps=p.pens.map((e,i)=>{
    const s=species[e.s], fit=+(land(p,e.v)===s.land);
    return {...e,...{fit,pull:s.pull,force:s.force,frame:frames[i]},
      thrill:27+s.pull+12*e.near+9*frames[i]+6*fit-5*e.steel,
      safe:81-13*e.near-3*s.force+12*e.steel+5*e.wide,
      flow:65+11*e.wide-7*e.near+5*fit};
  });
  const thrill=Math.round(mean(ps.map(x=>x.thrill)));
  const safety=Math.round(mean(ps.map(x=>x.safe)));
  const repeat=journey.length-new Set(journey).size;
  const capacity=Math.min(...ps.map(x=>x.flow))-2*repeat+4* +(p.tunnel.length>0);
  const cost=12+2*p.edges.length+sum(ps.map(x=>9+species[x.s].cost+2*x.near+4*x.steel+3*x.wide))
    +12*p.st.length+7* +(p.tunnel.length>0);
  const incidents=[];
  for(let day=0;day<2;day++){
    const draw=(i)=>hash(p.site,day,i,901)%4;
    const load=(x,i)=>x.force+x.near-x.steel-x.wide-x.fit+draw(i);
    const ranked=ids(3).sort((a,b)=>load(ps[b],b)-load(ps[a],a)||a-b);
    const i=ranked[0],v=ps[i].v;
    const need=load(ps[i],i)+Math.min(...p.st.map(s=>g.d(s,v)))+g.d(p.bunker,v)
       - +(p.tunnel.includes(i))-p.flags[1];
    const refund=p.holds?.[day]?10:0;
    const stun=need<=(refund?10:8);
    incidents.push({i,need,method:stun?'stun':'lethal',bill:stun?2:6,refund});
  }
  const bill=sum(incidents.map(x=>x.bill)), lethal=incidents.filter(x=>x.method==='lethal').length;
  const band=Math.max(0,22-2*Math.abs(safety-64));
  const value=2*thrill+capacity+band+4*risk-Math.ceil(cost/3)-bill-sum(incidents.map(x=>x.refund))-4*lethal;
  const legal=cost<=160, ipo=legal && value>=139 && thrill>=51 && capacity>=42;
  return {g,ps,journey,shape,risk,thrill,safety,capacity,cost,bill,incidents,value,legal,ipo,
    contain:ipo && value>=154 && lethal===0};
}
// Stable shuffled order only resolves equally distant faults.
function generate(p,a,seed) {
  const r=rng(hash(seed,71)), {ps,g,risk}=a;
  const alpha=ids(3).sort((i,j)=>species[ps[j].s].size-species[ps[i].s].size||i-j)[0];
  const loose=ps.map((x,i)=>i===alpha || r()<clamp(.18+.12*x.force+.10*x.near-.24*x.steel-.08*x.wide,.12,.88));
  const tie=order(r,[0,1,2]);
  const pairs=[[0,1],[0,2],[1,2]];
  const span=(rally,[i,j])=>{
    const itinerary=(x,y)=>g.paths[p.bunker][rally].concat(g.paths[rally][ps[x].v].slice(1),
      g.paths[ps[x].v][ps[y].v].slice(1),g.paths[ps[y].v][p.door].slice(1));
    const orders=[itinerary(i,j),itinerary(j,i)].sort((a,b)=>a.length-b.length);
    return new Set(orders[0]).size;
  };
  const plans=p.st.flatMap(rally=>pairs.map(faults=>({rally,faults,coverage:span(rally,faults)})));
  const omitted=q=>tie.indexOf(3-q.faults[0]-q.faults[1]);
  plans.sort((x,y)=>y.coverage-x.coverage||g.d(p.bunker,x.rally)-g.d(p.bunker,y.rally)
    ||omitted(x)-omitted(y)||x.rally-y.rally);
  const {rally,faults}=plans[0];
  const other=3-faults[0]-faults[1];
  const posts=order(r,p.st.concat([ps[other].v]));
  const scattered=ids(risk).map(i=>posts[i%posts.length]);
  return {alpha,loose,faults,other,rally,scattered,escort:3-risk,seed};
}
function play(p,a,seed,trace=false) {
  const l=generate(p,a,seed), r=rng(hash(seed,81)), g=a.g;
  let at=p.bunker, escorts=l.escort, ammo=2,hits=0,seconds=0,alive=true;
  const log=[],taken=new Set(), team=l.scattered.slice(), visited=new Set([at]);
  function event(kind,v,sec){seconds+=sec;if(trace)log.push({kind,v,seconds,escorts,ammo});}
  function room(v){
    let found=0;
    for(let i=0;i<team.length;i++)if(team[i]===v){team[i]=-1;escorts++;found++;}
    if(found)event('join '+found,v,40);
    if(p.st.includes(v)&&!taken.has(v)){taken.add(v);ammo=4;event('locker',v,50);}
  }
  function contact(v,prob,big){
    if(r()>=prob)return;
    if(!big&&ammo){ammo--;event('dart',v,24);return;}
    if(r()<(big?.65:.48)){event(big?'yield blind corner':'close gate',v,35);return;}
    hits++;
    if(escorts){escorts--;event('intercept',v,55);}else{alive=false;event('overrun',v,10);}
  }
  function path(to){
    const ways=g.paths[at][to].slice(1).map(v=>({v}));
    if(p.tunnel.length){
      const [u,v]=p.tunnel.map(i=>a.ps[i].v);
      for(const [x,y] of [[u,v],[v,u]]) {
        if(g.d(at,x)+2+g.d(y,to)<ways.length)
          return g.paths[at][x].slice(1).map(v=>({v})).concat([{v:y,under:true}],g.paths[y][to].slice(1).map(v=>({v})));
      }
    }
    return ways;
  }
  function travel(v){
    for(const leg of path(v)){
      if(!alive)return;
      at=leg.v;visited.add(at);
      if(leg.under){event('keeper passage',at,150);contact(at,.20,true);}
      else{
        event('walk',at,74);
        const pen=a.ps.findIndex(x=>x.v===at), near=pen>=0?a.ps[pen].near:0;
        const heat=pen>=0&&l.loose[pen];
        contact(at,.22+.09*near+.07*a.risk,false);
        if(alive)contact(at,.09+.20* +heat+.05*near+.03*a.risk,true);
      }
      if(alive)room(at);
    }
  }
  event('console tears open',at,170);
  contact(at,.48+.07*a.risk,true);
  if(alive)room(at);
  if(alive){travel(l.rally);if(alive)event('unfold contact sheet',at,195);}
  const goals=[...l.faults];
  while(alive&&goals.length){
    goals.sort((i,j)=>path(a.ps[i].v).length-path(a.ps[j].v).length||i-j);
    const i=goals.shift();travel(a.ps[i].v);
    if(alive){event('isolate print '+(i+1),at,230);contact(at,.24+.13*a.ps[i].near+.10* +l.loose[i],true);}
  }
  while(alive&&team.some(v=>v>=0)&&escorts===0){
    const v=team.filter(v=>v>=0).sort((u,v)=>g.d(at,u)-g.d(at,v)||u-v)[0];travel(v);if(alive)room(v);
  }
  if(alive){travel(p.door);if(alive){event('hold door',at,170);contact(at,.30+.05*a.risk,true);}}
  if(alive)event('final headcount',at,60);
  return {alive,seconds,hits,visited:visited.size,log,l};
}
module.exports={hash,rng,pick,ids,sum,mean,species,proposal,assess,generate,play,land};
