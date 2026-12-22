// node facts.js : what the physics decided, for the sound and the comment bot -> facts.json
const fs=require('fs'),os=require('os'),path=require('path');(async()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'r3-')),f=d+'/sim.mjs';fs.copyFileSync(__dirname+'/sim.js',f);const{ring,race,clock}=await import(f);
const src=n=>fs.readFileSync(`${__dirname}/scenes/${n}.js`,'utf8'),CL=eval(src('ring').match(/CL=(\[\[.*?\]\]);/)[1]).map(c=>c[1]),NT=[...src('race').matchAll(/\['([A-Z]+)',\(g/g)].map(m=>m[1]);
const seed=(n,re)=>+src(n).match(re)[1],q=ring(20,seed('ring',/SEED=(\d+)/)),r=race(16,seed('race',/RSEED\|\|(\d+)/));const w=r.fin[0],E=r.ft[0],at=(t)=>NT.map((_,i)=>[i,r.F[Math.min(r.F.length-1,Math.round(t*60))][i][1]]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
// finishing order: through the gate first, then by how far down the board they are when the last one goes through
const rank=[...r.fin,...at(99).filter(i=>!r.fin.includes(i))],lead=[];for(let t=2.4;t<E;t+=.1){const l=NT[at(t)[0]];if(!lead.length||lead.at(-1)[1]!==l)lead.push([+t.toFixed(1),l])}
const thin=(H,g)=>{const o=[];for(const[t,v,k]of H){if(o.length&&t-o.at(-1)[0]<g){if(v>o.at(-1)[1])o.at(-1)[1]=+v.toFixed(2);continue}o.push([+t.toFixed(3),+v.toFixed(2),k])}return o};
const cq=clock(q.end,{pre:4.3,from:.45}),cr=clock(E),V=(c,x)=>+c.vid(x).toFixed(3);
// a new leader counts once it has held the lead for a moment, as on the picture
const LD=[];{let c=-1,s=0;for(let t=2.4;t<E;t+=1/30){const b=at(t)[0];if(b!==c){c=b;s=t}else if(t-s>.3&&(!LD.length||LD.at(-1)[1]!==NT[b]))LD.push([s,NT[b]])}}
const H=(c,h)=>thin(h,.03).map(x=>[V(c,x[0]),x[1],x[2]]);
const o={ring:{end:+cq.end.toFixed(3),win:CL[q.win],out:q.outs.map(i=>[CL[i],V(cq,q.tout[i])]),hits:H(cq,q.H.filter(h=>h[0]<q.end+.5))},race:{end:+cr.end.toFixed(3),rank:rank.map(i=>NT[i]),gap:+(r.ft[1]-E).toFixed(3),lead:LD.map(([t,n])=>[+(V(cr,t)+.3).toFixed(2),n]),hits:H(cr,r.H.filter(h=>h[0]<E+.2))}};fs.writeFileSync(__dirname+'/facts.json',JSON.stringify(o));console.log(JSON.stringify({ring:{...o.ring,hits:o.ring.hits.length},race:{...o.race,hits:o.race.hits.length}}))})();
