// Pixel footballers, front view, 26x44 art pixels. P.draw(g, spec, x(centre), y(feet), scale, pose{leg,arm,blink,face})
const P=(()=>{const cache={};const sh=(h,k)=>{const n=parseInt(h.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return'#'+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('')};
const INK='#17131f';
function make(s,p){const c=document.createElement('canvas');c.width=30;c.height=48;const g=c.getContext('2d');const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x+2,y+3,w,h)};
 const sk=s.skin,sd=sh(sk,.82),hl=sh(sk,1.1),h=s.hair,hd=h&&sh(h,.72),hh=h&&sh(h,1.25),k=s.kit,kd=sh(k,.8),sht=s.shorts,sk2=s.socks,L=p.leg||0,A=p.arm||0;
 // hair behind
 if(s.style==='long'||s.style==='longband'){R(4,4,18,14,hd);R(5,16,3,3,hd);R(18,16,3,3,hd)}
 if(s.style==='bun'||s.style==='manbun'){R(10,-2,6,3,h);R(11,-2,3,1,hh);R(10,0,6,1,hd)}
 // legs
 const lu=L===1?2:0,ru=L===2?2:0;if(L===3){const bt=s.boots||'#1b1b22';R(-1,29,8,5,sk);R(19,29,8,5,sk);R(-1,33,8,1,sd);R(19,33,8,1,sd);R(4,32,9,4,sk2);R(13,33,9,4,sk2);R(4,35,9,1,sh(sk2,.8));R(13,36,9,1,sh(sk2,.8));R(12,35,5,3,bt);R(8,36,4,2,bt)}else [[8,lu],[14,ru]].forEach(([x,u])=>{R(x,31-u,4,4,sd);R(x,31-u,3,3,sk);R(x,34-u,4,5,sk2);R(x+3,34-u,1,5,sh(sk2,.8));R(x,34-u,4,1,s.sockTop||sk2);R(x-1,39-u,5,2,s.boots||'#1b1b22');R(x-1,39-u,2,1,'#fff')});
 // shorts
 R(7,26,12,5,sht);R(7,30,5,2,sht);R(14,30,5,2,sht);R(17,26,2,6,sh(sht,.82));R(12,29,2,2,sh(sht,.75));
 // body
 R(7,17,12,10,k);R(6,17,14,3,k);
 if(s.pat==='v'){for(let x=8;x<19;x+=4)R(x,17,2,10,s.k2)}if(s.pat==='h'){for(let y=18;y<27;y+=4)R(7,y,12,2,s.k2)}if(s.pat==='sash'){for(let i=0;i<10;i++)R(7+i,17+i,3,1,s.k2)}
 R(17,17,2,10,s.pat?sh(k,.86):kd);if(s.pat==='v')R(18,17,1,10,kd);
 R(10,17,6,1,s.trim||kd);R(11,17,4,1,sd);if(s.trim)R(7,26,12,1,s.pat?k:kd);
 if(s.num){g.fillStyle=s.trim||'#fff';g.font='7px "Jersey 10"';g.textAlign='center';}
 // arms: 0 down, 1 both up, 2 shrug, 3 one hand up
 const arm=(x,dir,up)=>{if(up===1){const u=x+dir*3;R(x+dir,17,3,3,k);R(u,13,3,6,k);R(u,8,3,5,sk);R(u,6,3,2,hl)}else if(up===2){R(x,17,3,5,k);R(x+dir*2,20,3,2,sk);R(x+dir*4,18,2,3,hl)}else{R(x,17,3,5,k);R(x,20,3,1,s.trim||kd);R(x,22,3,4,sk);R(x+(dir>0?2:0),22,1,4,sd);R(x,26,3,2,hl)}};
 if(A<4){arm(4,-1,A===3?1:A);arm(19,1,A===3?0:A)}
 if(A===4){R(4,17,3,5,k);R(19,17,3,5,k);R(5,21,16,2,hl);R(5,23,16,3,sk);R(5,25,16,1,sd);R(7,20,4,2,hl);R(15,23,5,2,hl)}
 if(A===5){const z=p.leg===2?1:0;R(4,17,3,5,k);R(19,17,3,5,k);R(3+z,23,19,3,sk);R(3+z,25,19,1,sd);R(3+z,21,3,3,hl);R(19+z,21,3,3,hl)}
 if(A===6){arm(19,1,1);R(3,17,4,4,k);R(2,20,3,3,sk);R(4,23,4,2,hl)}
 if(A===7){R(4,17,3,5,k);R(19,17,3,5,k);R(2,21,3,5,sk);R(21,21,3,5,sk);R(0,26,5,3,hl);R(21,26,5,3,hl)}
 if(s.glove){[4,19].forEach(x=>A===1?R(x+(x<9?-3:3),5,3,3,s.glove):R(x,25,3,3,s.glove))}
 // head
 R(6,4,14,12,sk);R(7,3,12,14,sk);R(18,5,2,10,sd);R(8,16,10,1,sd);R(10,16,6,2,sd);R(4,9,2,4,sk);R(20,9,2,4,sd);R(4,11,1,1,sd);
 // face
 const ey=9;if(p.face==='none'){}else{if(p.blink){R(9,ey+1,3,1,sd);R(15,ey+1,3,1,sd)}else{R(9,ey,3,2,'#fff');R(15,ey,3,2,'#fff');R(10,ey,2,2,s.eye||'#2a1d18');R(15,ey,2,2,s.eye||'#2a1d18')}
 R(9,7,3,1,s.brow||hd||'#3a2a20');R(15,7,3,1,s.brow||hd||'#3a2a20');if(p.face==='sad'){R(9,8,1,1,sk);R(9,7,1,1,sk);R(8,8,2,1,s.brow||hd||'#3a2a20');R(17,8,2,1,s.brow||hd||'#3a2a20');R(17,7,1,1,sk)}
 R(13,10,1,3,sd);R(12,12,3,1,sd);
 if(s.beard){const b=s.beard;R(6,12,2,3,b);R(18,12,2,3,b);R(7,14,12,3,b);R(9,16,8,1,sh(b,.8));R(10,13,7,1,b)}
 if(s.stubble){R(7,14,12,2,sh(sk,.76));R(8,16,10,1,sh(sk,.7));R(10,13,6,1,sh(sk,.76))}
 if(s.goatee){R(10,13,7,1,s.goatee);R(10,14,1,2,s.goatee);R(16,14,1,2,s.goatee);R(11,16,5,2,s.goatee)}
 if(p.face==='happy'){R(10,14,7,1,'#7a2626');R(11,14,5,1,'#fff');R(11,15,5,1,'#7a2626')}else if(p.face==='sad'){R(11,14,5,1,'#7a3a33');R(10,15,1,1,'#7a3a33');R(16,15,1,1,'#7a3a33')}else R(11,14,5,1,'#8a4238')}
 if(s.teeth&&p.face!=='sad'){R(12,14,1,2,'#fff');R(14,14,1,2,'#fff')}
 // hair front
 const st=s.style;
 if(st==='short'||st==='messy'||st==='quiff'){R(6,2,14,4,h);R(5,3,2,6,h);R(19,3,2,6,hd);R(8,2,6,1,hh);R(7,1,11,1,h);if(st==='messy'){R(7,6,2,1,h);R(11,6,3,1,h);R(16,6,2,1,h);R(5,1,2,1,h)}if(st==='quiff'){R(8,0,9,2,h);R(9,0,5,1,hh)}}
 if(st==='buzz'){R(6,3,14,2,h);R(5,4,2,4,h);R(19,4,2,4,hd);R(7,2,12,1,h)}
 if(st==='tuft'){const z=sh(sk,.8);R(6,3,14,3,z);R(7,2,12,1,z);R(5,4,2,4,z);R(19,4,2,4,sh(sk,.68));R(9,2,8,4,h);R(10,6,6,1,h);R(11,7,4,1,h);R(10,2,4,1,hh)}
 if(st==='bald'){R(7,2,12,1,sk);R(9,3,4,2,hl);R(5,5,1,3,sd)}
 if(st==='bun'){R(6,1,14,4,h);R(5,3,2,5,h);R(19,3,2,5,hd);R(8,1,7,1,hh);R(8,3,1,2,hd);R(12,3,1,2,hd);R(16,3,1,2,hd)}
 if(st==='manbun'){R(6,1,14,4,h);R(5,3,2,9,h);R(19,3,2,9,hd);R(8,1,7,1,hh)}
 if(st==='long'||st==='longband'){R(6,1,14,4,h);R(4,3,3,13,h);R(19,3,3,13,hd);R(8,1,7,1,hh);R(12,1,2,4,hd);if(st==='longband')R(5,5,16,1,s.band||'#fff')}
 if(st==='recede'){R(5,4,2,6,h);R(19,4,2,6,hd);R(8,2,10,2,h);R(9,2,5,1,hh);R(10,4,5,1,h)}
 // outline
 const d=g.getImageData(0,0,30,48),q=d.data,o=[];const on=(x,y)=>x>=0&&y>=0&&x<30&&y<48&&q[(y*30+x)*4+3]>0;for(let y=0;y<48;y++)for(let x=0;x<30;x++)if(!on(x,y)&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)))o.push([x,y]);g.fillStyle=INK;o.forEach(([x,y])=>g.fillRect(x,y,1,1));
 return c}
function get(s,p={}){const k=JSON.stringify([s,p]);return cache[k]||(cache[k]=make(s,p))}
function draw(g,s,x,y,S,p){const c=get(s,p);g.imageSmoothingEnabled=false;g.drawImage(c,Math.round(x-15*S),Math.round(y-45*S),30*S,48*S)}
function sil(g,s,x,y,S,col){const c=get(s,{}),t=document.createElement('canvas');t.width=30;t.height=48;const q=t.getContext('2d');q.drawImage(c,0,0);q.globalCompositeOperation='source-in';q.fillStyle=col;q.fillRect(0,0,30,48);g.imageSmoothingEnabled=false;g.drawImage(t,Math.round(x-15*S),Math.round(y-45*S),30*S,48*S)}
return{draw,sil,sh,get}})();
const W3='#f6f4ee',PPL={
 kane:{skin:'#f0c39e',hair:'#a0703c',style:'short',beard:'#b98650',kit:W3,shorts:'#1c2a55',socks:W3,trim:'#1c2a55'},
 haaland:{skin:'#f7d3b4',hair:'#f0d27a',brow:'#c9a653',style:'bun',kit:'#c8313b',shorts:W3,socks:'#1c2a55',trim:W3,eye:'#3a6ea8'},
 lewa:{skin:'#eebd97',hair:'#4a2f20',style:'quiff',stubble:1,kit:W3,shorts:'#c8313b',socks:W3,trim:'#c8313b',eye:'#3a6ea8'},
 henry:{skin:'#8a5637',brow:'#2a1a14',style:'bald',kit:'#24469c',shorts:W3,socks:'#c8313b',trim:W3},
 r9:{skin:'#b57a52',hair:'#1c1412',style:'tuft',teeth:1,kit:'#f7cf2e',shorts:'#2a57b5',socks:W3,trim:'#1f8f4d'},
 messi:{skin:'#efbf9b',hair:'#6d4326',style:'messy',beard:'#93552c',kit:'#8ec6ea',pat:'v',k2:W3,shorts:'#1b1b22',socks:W3,trim:'#1b1b22'},
 buffon:{skin:'#eabb93',hair:'#2a1d18',style:'messy',stubble:1,kit:'#3f8f5b',shorts:'#3f8f5b',socks:'#3f8f5b',trim:'#f7cf2e',glove:'#f6f4ee'},
 iniesta:{skin:'#f6d6bf',hair:'#5a4334',style:'recede',kit:'#c62f33',shorts:'#1f3670',socks:'#1f3670',trim:'#f7cf2e'},
 ibra:{skin:'#dfa97d',hair:'#241a17',style:'manbun',goatee:'#241a17',kit:'#f7cf2e',shorts:'#2a57b5',socks:'#f7cf2e',trim:'#2a57b5'},
 modric:{skin:'#f3cba9',hair:'#c89b52',brow:'#8a6430',style:'longband',band:'#1b1b22',kit:W3,pat:'v',k2:'#d23a3a',shorts:W3,socks:'#2a57b5',trim:'#d23a3a'},
 totti:{skin:'#ecbe97',hair:'#8a6236',style:'long',stubble:1,kit:'#2f63b8',shorts:W3,socks:'#2f63b8',trim:W3},
 man:{skin:'#8f94ad',style:'bald',kit:'#5c6280',shorts:'#454a66',socks:'#5c6280',trim:'#767c9b',boots:'#2b2f47'},
 mbappe:{skin:'#7d4f33',hair:'#17110f',style:'buzz',kit:'#27408f',shorts:W3,socks:'#c8313b',trim:W3},
 bebeto:{skin:'#dba67c',hair:'#2a1d18',style:'short',kit:'#f7cf2e',shorts:'#2a57b5',socks:W3,trim:'#1f8f4d'},
 milla:{skin:'#5b3826',hair:'#17110f',style:'buzz',kit:'#1f8f4d',shorts:'#d23a3a',socks:'#f7cf2e',trim:'#f7cf2e'},
 kaka:{skin:'#efbf9b',hair:'#3a2519',style:'messy',kit:'#c8313b',pat:'v',k2:'#1b1b22',shorts:W3,socks:'#1b1b22',trim:W3},
 julian:{skin:'#f0c7a4',hair:'#4a2f20',style:'short',kit:'#8ec6ea',pat:'v',k2:W3,shorts:'#1b1b22',socks:W3,trim:'#1b1b22'},
 gundo:{skin:'#d9a27a',hair:'#1c1412',style:'short',beard:'#2a1d18',kit:'#a3264a',pat:'v',k2:'#23418f',shorts:'#23418f',socks:'#23418f',trim:'#f7cf2e'},
 dinho:{skin:'#9a6544',hair:'#17110f',style:'longband',band:W3,teeth:1,kit:'#a3264a',pat:'v',k2:'#23418f',shorts:'#23418f',socks:'#23418f',trim:'#f7cf2e'},
 salah:{skin:'#b9835c',hair:'#17110f',style:'messy',beard:'#1c1412',kit:'#c8313b',shorts:'#c8313b',socks:'#c8313b',trim:W3},
 beckham:{skin:'#f3cba9',hair:'#dcb65e',brow:'#a8822f',style:'quiff',kit:W3,shorts:'#1c2a55',socks:W3,trim:'#d23a3a'},
 zidane:{skin:'#e3b48c',hair:'#3a2519',style:'recede',stubble:1,kit:W3,shorts:W3,socks:W3,trim:'#4a3f8f'},
 dave:{skin:'#f0bd96',hair:'#7a4a2a',style:'recede',beard:'#8a5632',kit:'#7d8794',shorts:'#33405e',socks:'#33405e',trim:'#5d6672',boots:'#efe7d2'},
 ref:{skin:'#eabb93',hair:'#2a1d18',style:'short',kit:'#26262e',shorts:'#26262e',socks:'#26262e',trim:'#f7cf2e'},
 cunado:{skin:'#e8b48c',hair:'#2a1d18',style:'recede',goatee:'#2a1d18',kit:'#e9e2cf',pat:'v',k2:'#7fa3c7',shorts:'#6b5a3e',socks:'#e8b48c',trim:'#7fa3c7',boots:'#7a4a2a'}};
