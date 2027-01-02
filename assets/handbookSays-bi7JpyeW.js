import{W as e}from"./fbWords-b-Ht8Dzq.js";function t(e,t){return[...new Set([e,...t.map(e=>e.parts)].flatMap(e=>e.map(e=>e.title)))].map(n=>({title:n,articles:[e,...t.map(e=>e.parts)].flatMap(e=>e.filter(e=>e.title===n).flatMap(e=>e.articles)).map(e=>({...e,text:[e.text,...t.flatMap(t=>t.more[e.id]??[])].join(`

`)}))}))}var n=(...e)=>r(e.join(`

`)),r=e=>e.replaceAll(`'`,`’`),i=(e,t,...n)=>({id:e,title:r(t),text:r(n.join(`

`))}),a=(...e)=>e.map(e=>`- ${e}`).join(`
`),o=(e,...t)=>[e,...t].map(e=>`| ${e.join(` | `)} |`).join(`
`),s=e=>Math.round(e*10)/10,c=e=>e.toLocaleString(`en-US`),l=e=>`${s(e*100)}%`,u=e=>Math.abs(e)<5e-4?``:`${e<0?`−`:`+`}${l(Math.abs(e))}`,d=e=>`${e<0?`−`:`+`}${Math.abs(e)}`,f=e=>`$${e}M`,p=e=>`$${s(e*1e3)}K`,m=[[.25,.01,`a quarter`],[1/3,.035,`a third`],[.5,.01,`half`],[.75,.01,`three quarters`]],h=e=>m.find(([t,n])=>Math.abs(t-e)<n)?.[2]??l(e),g={2:`twice`,3:`three times`},_=e=>g[e]??`${e} times`,v=[`none`,`one`,`two`,`three`,`four`,`five`,`six`,`seven`,`eight`,`nine`],y=e=>v[e]??String(e),b=e=>e===1/0?`for good`:e<2&&Math.round(e*2)%2==1?`${Math.floor(e)||``}½`:String(Math.round(e)),x=e=>e%1==.5?`${Math.floor(e)}½`:String(s(e)),S=e=>`${e} ${e===1?`month`:`months`}`,C=[`gallimimus`,`stegosaurus`,`triceratops`,`diplodocus`,`dilophosaurus`,`velociraptor`,`tyrannosaurus`],w=(...t)=>t.map(t=>e(t).toLowerCase()).join(`, `).replace(/^./,e=>e.toUpperCase());export{d as _,u as a,_ as b,y as c,f as d,S as f,h as g,s as h,t as i,w as l,a as m,x as n,c as o,l as p,i as r,b as s,C as t,n as u,o as v,p as y};