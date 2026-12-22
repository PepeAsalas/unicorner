/* Writes the redraw page and its pictures into one folder. Usage: node build.js <skins.json> <dir with the "today" pictures and films> <out dir> */
const fs=require('fs'),[,,sk,src,out]=process.argv,D=__dirname+'/',rd=f=>fs.readFileSync(D+f,'utf8');
const ids=['gold','ocean','stripes','zebra','sunset','retro','frost','bee','leopard','shadow'],S={};for(const k of JSON.parse(fs.readFileSync(sk)))if(ids.includes(k.id)){const p=[...new Set(Object.values(k.g))];S[k.id]={leg:k.leg,eye:k.eye,w:k.w,add:k.add,p,i:Object.entries(k.g).map(([q,c])=>q+':'+p.indexOf(c)).join(' ')}}
const eng=`<script>${rd('../home-open/rig.js').replace('return{draw,','return{SRC,draw,')}\nconst mkGround=()=>{${rd('../home-open/ground.js')}\nreturn Ground};\n${rd('trophies.js')}\n${rd('scenes.js')}</script>`;
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/redraw.html',rd('page.html').replace('<!--ENGINE-->',()=>eng).replace('/*SKINS*/{}',()=>JSON.stringify(S)));
for(const f of fs.readdirSync(src))fs.copyFileSync(src+'/'+f,out+'/'+f);console.log(fs.readdirSync(out).join(' '))
