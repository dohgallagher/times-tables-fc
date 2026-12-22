/* Times Tables FC: sport scenes. Plain ES5 so it runs on older iPads.
   Each sport draws an 800 x 520 SVG scene and plays a right or wrong answer moment.
   TTS.svg(id, prefix, kit) returns the scene; TTS.play(id, prefix, ok, done) animates it. */
(function(){
'use strict';
var W=800,H=520;
var SP={},ORDER=[];
function add(id,o){o.id=id;SP[id]=o;ORDER.push(id);}

/* ---------- drawing helpers ---------- */
function n1(v){return Math.round(v*10)/10;}
function R(x,y,w,h,f,ex){return '<rect x="'+n1(x)+'" y="'+n1(y)+'" width="'+n1(w)+'" height="'+n1(h)+'" fill="'+f+'"'+(ex||'')+'/>';}
function C(x,y,r,f,ex){return '<circle cx="'+n1(x)+'" cy="'+n1(y)+'" r="'+n1(r)+'" fill="'+f+'"'+(ex||'')+'/>';}
function El(x,y,rx,ry,f,ex){return '<ellipse cx="'+n1(x)+'" cy="'+n1(y)+'" rx="'+n1(rx)+'" ry="'+n1(ry)+'" fill="'+f+'"'+(ex||'')+'/>';}
function Pa(d,f,ex){return '<path d="'+d+'" fill="'+f+'"'+(ex||'')+'/>';}
function Pg(pts,f,ex){return '<polygon points="'+pts+'" fill="'+f+'"'+(ex||'')+'/>';}
function Ln(d,c,w,ex){return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"'+(ex||'')+'/>';}
function G(id,tr,inner,ex){return '<g'+(id?' id="'+id+'"':'')+(tr?' transform="'+tr+'"':'')+(ex||'')+'>'+inner+'</g>';}
function Tx(x,y,t,sz,f,font,ex){return '<text x="'+n1(x)+'" y="'+n1(y)+'" font-size="'+sz+'" fill="'+f+'" font-family="'+(font||"Fredoka,Arial,sans-serif")+'" text-anchor="middle"'+(ex||'')+'>'+t+'</text>';}
function st(c,w){return ' stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"';}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var seed=1;function srand(v){seed=v;}function rnd(){seed=(seed*9301+49297)%233280;return seed/233280;}
function pick(a){return a[Math.floor(rnd()*a.length)];}
/* pixel sprite from text rows; '.' is empty. mirror: rows are left halves to mirror */
function sprite(rows,pal,u,ox,oy,mirror){var s='';for(var y=0;y<rows.length;y++){var r=rows[y];if(mirror){var rev='';for(var i=r.length-1;i>=0;i--)rev+=r.charAt(i);r=r+rev;}var x=0;
 while(x<r.length){var ch=r.charAt(x);if(ch==='.'||!pal[ch]){x++;continue;}var x2=x;while(x2<r.length&&r.charAt(x2)===ch)x2++;s+=R(ox+x*u,oy+y*u,(x2-x)*u+0.4,u+0.4,pal[ch]);x=x2;}}return s;}
function shade(hex,f){var c=hex.replace('#','');if(c.length===3)c=c.charAt(0)+c.charAt(0)+c.charAt(1)+c.charAt(1)+c.charAt(2)+c.charAt(2);var o='#';
 for(var i=0;i<3;i++){var v=parseInt(c.substr(i*2,2),16);v=f<0?Math.round(v*(1+f)):Math.round(v+(255-v)*f);v=Math.max(0,Math.min(255,v));o+=(v<16?'0':'')+v.toString(16);}return o;}

/* ---------- animation ---------- */
var raf=window.requestAnimationFrame||function(f){return setTimeout(function(){f(Date.now());},16);};
var reduce=false;try{reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
function tf(o){return 'translate('+n1(o.x)+' '+n1(o.y)+') rotate('+n1(o.r||0)+') scale('+(o.s===undefined?1:o.s).toFixed(3)+')';}
function el(P,id){return document.getElementById(P+id);}
/* move element from pose a to pose b. pose = {x,y,r,s}; arc lifts the middle of the path */
function anim(e,a,b,ms,arc,cb,ease){if(!e){if(cb)cb();return;}
 function at(p){var o={},k;for(k in b){var av=a[k]===undefined?(k==='s'?1:0):a[k];o[k]=av+(b[k]-av)*p;}if(o.x===undefined)o.x=0;if(o.y===undefined)o.y=0;return o;}
 if(reduce||ms<=0){e.setAttribute('transform',tf(at(1)));if(cb)cb();return;}
 ms*=TS;var t0=null,gn=gen;function f(ts){if(gn!==gen)return;if(t0===null)t0=ts;var p=Math.min(1,(ts-t0)/ms),q=ease==='lin'?p:ease==='in'?p*p:ease==='out'?p*(2-p):(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2);
  var o=at(q);if(arc)o.y-=arc*4*p*(1-p);e.setAttribute('transform',tf(o));if(p<1)raf(f);else if(cb)cb();}raf(f);}
function show(e,on){if(e)e.setAttribute('visibility',on?'visible':'hidden');}
/* TS scales the length of a scene (o.q per sport): under 1 plays quicker, so the result lands soon after the answer */
var TS=1,wait={},gen=0; /* gen: a new number stops every animation from a scene that was cut short */
function n3(v){return Math.round(v*1000)/1000;}
function later(ms,f){var g=gen;return setTimeout(function(){if(g===gen)f();},ms*TS);}
/* keyframes: fr = [[ms,pose],...] starting at 0. A pose may carry a (arc height) to lift the path into that frame. */
function kf(e,fr,cb){if(!e){if(cb)cb();return;}var T=fr[fr.length-1][0];
 function at(t){for(var i=1;i<fr.length;i++)if(t<=fr[i][0]||i===fr.length-1){var a=fr[i-1][1],b=fr[i][1],d=fr[i][0]-fr[i-1][0],p=d>0?Math.min(1,Math.max(0,(t-fr[i-1][0])/d)):1,q=b.e==='lin'?p:b.e==='in'?p*p:b.e==='out'?p*(2-p):p*p*(3-2*p),o={},k;
  for(k in b){if(k==='a'||k==='e')continue;var av=a[k]===undefined?(k==='s'?1:0):a[k];o[k]=av+(b[k]-av)*q;}for(k in a){if(o[k]===undefined&&k!=='a'&&k!=='e')o[k]=a[k];}
  if(o.x===undefined)o.x=0;if(o.y===undefined)o.y=0;if(b.a)o.y-=b.a*4*p*(1-p);return o;}return fr[0][1];}
 if(reduce){e.setAttribute('transform',tf(at(T)));if(cb)cb();return;}
 var t0=null,k=TS,gn=gen;function f(ts){if(gn!==gen)return;if(t0===null)t0=ts;var t=Math.min(T,(ts-t0)/k);e.setAttribute('transform',tf(at(t)));if(t<T)raf(f);else if(cb)cb();}raf(f);}
/* run f(p) every frame for ms */
function tick(ms,f,cb){if(reduce){f(1);if(cb)cb();return;}ms*=TS;var t0=null,gn=gen;function g(ts){if(gn!==gen)return;if(t0===null)t0=ts;var p=Math.min(1,(ts-t0)/ms);f(p);if(p<1)raf(g);else if(cb)cb();}raf(g);}
/* shake a crowd group up and down a few times */
function cheer(P){var c=el(P,'crowd'),n=0;if(!c)return;function up(){if(n++>6){c.setAttribute('transform','');return;}c.setAttribute('transform','translate(0 '+(n%2?-5:0)+')');later(110,up);}up();}

/* ---------- banners, one look per style ---------- */
function banner(P,style){var t='<text id="'+P+'bt" x="0" y="0" text-anchor="middle"';
 if(style==='bold')return G(P+'ban','translate(400 90)',R(-200,-48,400,96,'#ffd23f',' rx="22"'+st('#1b2838',7))+t+' y="22" font-size="62" font-weight="700" fill="#1b2838" font-family="Fredoka,Arial">GOAL!</text>',' opacity="0"');
 if(style==='pix')return G(P+'ban','translate(400 86)',R(-230,-40,460,80,'#1d2b53')+R(-222,-32,444,64,'none',st('#fff',4))+t+' y="16" font-size="30" fill="#ffec27" font-family="\'Press Start 2P\',monospace">GO!</text>',' opacity="0"');
 if(style==='comic')return G(P+'ban','translate(400 96)',Pg(starPts(190,105,16),'#fff59d',st('#111',6))+t+' y="20" font-size="62" fill="#d50000" stroke="#111" stroke-width="2.5" letter-spacing="2" font-family="Bangers,Impact,Arial">ZOOM!</text>',' opacity="0"');
 if(style==='retro')return G(P+'ban','translate(400 80)',R(-190,-40,380,80,'#f2e8d5',' rx="40"')+R(-182,-32,364,64,'none',' rx="32"'+st('#2f6b63',3))+t+' y="17" font-size="44" font-weight="600" fill="#c96a3f" font-family="Fredoka,Arial">WINNER!</text>',' opacity="0"');
 if(style==='ribbon')return G(P+'ban','translate(400 78)',Pg('-230,-22 -190,-22 -190,30 -230,30 -212,4','#d9c39a')+Pg('230,-22 190,-22 190,30 230,30 212,4','#d9c39a')+R(-195,-36,390,72,'#fbf1dc',st('#8a6a3d',4))+t+' y="17" font-size="46" font-weight="700" fill="#3d2b14" font-family="Fredoka,Arial">BULLSEYE!</text>',' opacity="0"');
 if(style==='navy')return G(P+'ban','translate(400 80)',R(-200,-40,400,80,'#23405f',' rx="18"'+st('#8fc3e8',4))+t+' y="17" font-size="46" font-weight="700" fill="#ffffff" font-family="Fredoka,Arial">GOAL!</text>',' opacity="0"');
 if(style==='gloss')return G(P+'ban','translate(400 84)',R(-210,-44,420,88,'#2a2f5c',' rx="16"'+st('#e7c873',7))+R(-196,-34,392,26,'rgba(255,255,255,.12)',' rx="10"')+t+' y="19" font-size="52" font-weight="700" fill="#ffffff" font-family="Fredoka,Arial">STRIKE!</text>',' opacity="0"');
 if(style==='neon')return G(P+'ban','translate(400 70)',R(-180,-38,360,76,'#0b1730',' rx="14"'+st('#ff4fd8',10)+' opacity=".35"')+R(-180,-38,360,76,'#0b1730',' rx="14"'+st('#ff7be3',3))+t+' y="16" font-size="44" font-weight="700" fill="#e9fbff" stroke="#3ee6ff" stroke-width="1.5" font-family="\'Press Start 2P\',Fredoka,monospace">POINT!</text>',' opacity="0"');
 /* soft flat (default) */
 return G(P+'ban','translate(400 82)',R(-196,-40,392,80,'rgba(0,0,0,.18)',' rx="40" transform="translate(4 6)"')+R(-196,-40,392,80,'#ffffff',' rx="40"')+t+' y="18" font-size="50" font-weight="700" fill="#24364f" font-family="Fredoka,Arial">SIX!</text>',' opacity="0"');}
function starPts(rx,ry,n){var p=[];for(var i=0;i<n*2;i++){var a=i/(n*2)*Math.PI*2,k=i%2?0.7:1;p.push(n1(rx*k*Math.cos(a))+','+n1(ry*k*Math.sin(a)));}return p.join(' ');}
/* the first banner of a play is the moment the result is known: the scoreboard and the app update then, never before */
function ban(P,text){var w=wait[P];if(w){wait[P]=null;w(text);}var b=el(P,'ban'),t=el(P,'bt');if(!b)return;t.textContent=text;
 try{if(!t._fs)t._fs=+t.getAttribute('font-size');t.setAttribute('font-size',t._fs);var rc=b.getElementsByTagName('rect')[0],mw=rc?+rc.getAttribute('width')*0.88:262,tw=t.getComputedTextLength();if(tw>mw)t.setAttribute('font-size',n1(t._fs*mw/tw));}catch(e){}b.setAttribute('opacity','1');var tr=b.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)/);var x=+tr[1],y=+tr[2];anim(b,{x:x,y:y,s:.3,r:-8},{x:x,y:y,s:1,r:0},300,0,null,'out');}

/* ---------- shared stadium crowd ---------- */
function crowdDots(x0,x1,y0,y1,step,r,cols,skin){var s='';for(var y=y0;y<y1;y+=step*0.85){for(var x=x0+((y/step)%2)*step/2;x<x1;x+=step){if(rnd()<.12)continue;var c=pick(cols);s+=C(x+rnd()*2,y+r*0.9,r,c)+C(x+rnd()*1.5,y-r*0.4,r*0.62,pick(skin||['#f1c27d','#d9a066','#a86b3c','#f8d5b8']));}}return s;}
var CROWD_COLS=['#e53935','#ffd23f','#ffffff','#1e88e5','#ff8a65','#ab47bc','#26c6da','#66bb6a'];

/* ---------- races ----------
   A race state is {me, rv:[...], n, k, place, fin}. Units are "questions": the finish is at n.
   Full marks finishes 1st; every wrong first try lets one more rival finish ahead. */
var PLACES=['1ST','2ND','3RD','4TH','5TH'];
function raceCalc(n,k,w,rivals){var rv=[],me=k-w,pl=1;for(var j=0;j<rivals;j++){var u=Math.max(0,k-(j+0.5));rv.push(u);if(u>me+1e-9)pl++;}
 return {me:me,rv:rv,n:n,k:k,place:pl,fin:k>=n};}
function raceFix(r,rivals){if(!r)r=raceCalc(10,0,0,rivals);var o={me:r.me,rv:[],n:r.n||10,k:r.k===undefined?r.me:r.k,place:r.place||1,fin:!!r.fin};
 for(var j=0;j<rivals;j++)o.rv.push(r.rv&&r.rv[j]!==undefined?r.rv[j]:0);return o;}
function raceMix(a,b,p){var o={me:a.me+(b.me-a.me)*p,rv:[],n:b.n,k:a.k+(b.k-a.k)*p,place:b.place,fin:b.fin};for(var j=0;j<b.rv.length;j++){o.rv.push(a.rv[j]+(b.rv[j]-a.rv[j])*p);}if(p<1){o.place=1;for(j=0;j<o.rv.length;j++)if(o.rv[j]>o.me+1e-9)o.place++;}return o;}
/* tween a race from state a to state b, calling lay(P,state,frame) every frame */
function raceRun(P,a,b,ms,lay,cb){var t0=null,f=0,gn=gen;ms*=TS;if(reduce){lay(P,b,0);if(cb)cb();return;}
 function step(ts){if(gn!==gen||!el(P,'root')){return;}if(t0===null)t0=ts;var p=Math.min(1,(ts-t0)/ms),q=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;f++;lay(P,raceMix(a,b,q),f,q);if(p<1)raf(step);else if(cb)cb();}raf(step);}
function raceText(a,b,ok){var k=Math.round(b.k);function one(l){return l[k%l.length];}if(b.fin)return PLACES[b.place-1]+' PLACE!';
 if(b.place<a.place)return b.place===1?'IN THE LEAD!':'UP TO '+PLACES[b.place-1]+'!';
 if(ok)return k===1?'GREAT START!':b.n-k<=1.01?'NEARLY THERE!':b.place===1?one(['STILL LEADING!','PULLING AWAY!','FLYING!']):one(['CATCHING UP!','CLOSING IN!','GREAT PACE!']);
 return b.place>a.place?one(['OVERTAKEN!','LOST A PLACE!']):one(['KEEP GOING!','LOST GROUND!']);}
/* confetti over any scene: for winning a game or a race */
function confetti(P){var root=el(P,'root');if(!root||reduce||!document.createElementNS)return;var g=document.createElementNS('http://www.w3.org/2000/svg','g'),ps=[],i,cs=['#e53935','#ffd23f','#1e88e5','#43a047','#ec407a','#ffffff'],h='';
 for(i=0;i<46;i++){ps.push([Math.random()*W,-20-Math.random()*220,380+Math.random()*260,Math.random()*6,12+Math.random()*26]);h+=R(-5,-4,10,8,cs[i%6]);}
 g.innerHTML=h;root.appendChild(g);var c=g.childNodes;
 tick(2400,function(p){for(var i=0;i<c.length;i++){var q=ps[i];c[i].setAttribute('transform','translate('+n1(q[0]+Math.sin(p*7+q[3])*q[4])+' '+n1(q[1]+p*q[2]*1.7)+') rotate('+n1(p*600+q[3]*60)+') scale(1 '+n3(Math.cos(p*16+q[3]))+')');}g.setAttribute('opacity',n3(p<.8?1:(1-p)*5));},function(){if(g.parentNode)g.parentNode.removeChild(g);});}
/* demo race for the gallery when the app does not pass one */
var demo={};
function demoRace(P,ok,rivals){var d=demo[P]||(demo[P]={k:0,w:0});if(d.k>=10){d.k=0;d.w=0;}d.k++;if(!ok)d.w++;return raceCalc(10,d.k,d.w,rivals);}

/* ---------- scoring through a round ----------
   Each answer arrives as {ok, s}: s is answer speed, 4 = quick, 3, 2, 1 = slow, 0 = wrong.
   A sport with game:fn works out its whole state from the list of answers, so the scene can always be redrawn. */
function SH(x){if(x&&typeof x==='object')return {ok:!!x.ok,s:x.ok?Math.max(1,Math.min(4,x.s||2)):0};return {ok:!!x,s:x?2:0};}
/* fixed number of turns; fn(shot, round, turnIndex, answerIndex) returns {pts, txt, chip, ...} */
function turnCalc(len,fn){return function(oks){var rs=[],cur={t:[],total:0},last=null,i;
 for(i=0;i<oks.length;i++){if(cur.t.length>=len){rs.push(cur);cur={t:[],total:0};}var sh=SH(oks[i]),r=fn(sh,cur,cur.t.length,i);r.ok=sh.ok;r.s=sh.s;cur.t.push(r);cur.total+=r.pts||0;last=r;}
 var full=cur.t.length>=len;return {rounds:rs.concat(cur.t.length?[cur]:[]),cur:cur,last:last,len:len,pause:full&&!!last,over:rs.length>0||full,count:oks.length};};}
/* rally sports: first to `to` points, win by two, sudden win at `cap` */
function rallyCalc(to,cap,okFn,noFn){return function(oks){var gs=[],cur={a:0,b:0,t:[]},last=null,i;
 function done(c){return (c.a>=to||c.b>=to)&&Math.abs(c.a-c.b)>=2||c.a>=cap||c.b>=cap;}
 for(i=0;i<oks.length;i++){if(done(cur)){gs.push(cur);cur={a:0,b:0,t:[]};}var sh=SH(oks[i]);if(sh.ok)cur.a++;else cur.b++;
  var r=sh.ok?okFn(sh,i):noFn(sh,i);r.ok=sh.ok;r.s=sh.s;r.end=done(cur);r.a=cur.a;r.b=cur.b;cur.t.push(r);last=r;}
 return {games:gs.concat(cur.t.length?[cur]:[]),cur:cur,last:last,pause:!!(last&&last.end),over:gs.length>0||done(cur),count:oks.length};};}
/* a scoreboard box drawn in each sport's own style. rows: [[text,size,accent]] */
var HUDS={pix:['#1d2b53','#ffffff',3,0,'\'Press Start 2P\',monospace','#ffec27','#ffffff',0.8],bold:['#ffffff','#1b2838',5,16,'Fredoka,Arial','#1b2838','#1b2838',1],
 comic:['#ffffff','#111111',5,4,'Bangers,Impact,Arial','#d50000','#111111',1.1],retro:['#f2e8d5','#2f6b63',3,22,'Fredoka,Arial','#c96a3f','#2f6b63',1],
 ribbon:['#fbf1dc','#8a6a3d',4,6,'Fredoka,Arial','#a8682f','#3d2b14',1],navy:['#23405f','#8fc3e8',4,14,'Fredoka,Arial','#ffd23f','#ffffff',1],
 gloss:['#2a2f5c','#e7c873',4,14,'Fredoka,Arial','#e7c873','#ffffff',1],neon:['#0b1730','#3ee6ff',3,12,'\'Press Start 2P\',monospace','#ff7be3','#e9fbff',0.72],
 flat:['#ffffff','#d5dde5',2,16,'Fredoka,Arial','#e0574f','#24364f',1]};
function hud(stl,x,y,w,rows){var t=HUDS[stl]||HUDS.flat,h=12,i,s='';for(i=0;i<rows.length;i++)h+=rows[i][1]*t[7]*1.3;
 s+=R(0,0,w,h,t[0],' rx="'+t[3]+'"'+st(t[1],t[2]));if(stl==='pix')s+=R(4,4,w-8,h-8,'none',st('#fff',2));
 var yy=8;for(i=0;i<rows.length;i++){var sz=rows[i][1]*t[7];yy+=sz*1.3;s+=Tx(w/2,yy-sz*0.28,rows[i][0],n1(sz),rows[i][2]?t[5]:t[6],t[4],' font-weight="700"');}
 return G('','translate('+x+' '+y+')',s,' data-hud="1"');}
/* a row of little result chips for the HUD: [[text,colour]] */
function chips(stl,x,y,list,max){var t=HUDS[stl]||HUDS.flat,s='',i,o=list.slice(-max);for(i=0;i<o.length;i++)s+=C(i*30,0,13,o[i][1],st(t[1],2))+Tx(i*30,5,o[i][0],13,'#ffffff','Fredoka,Arial',' font-weight="700"');
 return G('','translate('+x+' '+y+')',s,' data-hud="1"');}
function fmt1(v){return (Math.round(v*100)/100).toFixed(2);}
function chipRow(list){var h='<div style="margin:4px 0 8px">';list.forEach(function(c){h+='<span style="display:inline-block;min-width:26px;margin:2px;padding:3px 7px;border-radius:14px;background:'+c[1]+';color:#fff;font-weight:700;font-size:16px">'+esc(c[0])+'</span>';});return h+'</div>';}
function cardP(t){return '<p style="font-size:20px;margin:6px 0">'+t+'</p>';}

/* ---------- scoring for each sport ---------- */
function endBan(P,gb,txt,ms){if(gb&&gb.pause&&txt)later(ms||1300,function(){ban(P,txt);});}
function turnCard(gs,name,line){var h='';gs.rounds.forEach(function(r,i){h+=cardP(name+(gs.rounds.length>1?' '+(i+1):'')+': '+line(r))+chipRow(r.t.map(function(x){return x.chip;}));});return h;}
function nth(t,gs){return t.t.length>=gs.len?null:t.t.length+1;}
function medal(t,th){return t<=th[0]?'GOLD':t<=th[1]?'SILVER':t<=th[2]?'BRONZE':'';}
var MEDC={GOLD:'#d4a017',SILVER:'#9aa4ad',BRONZE:'#b0703c'};
/* archery: 10 arrows, quicker answers land nearer the middle */
var ARC_E=[0,14,28,40,52,64,76,88,100,113,126];
var archCalc=turnCalc(10,function(sh,cur,k,i){var p=sh.ok?[0,7,8,9,10][sh.s]:[6,4,2,5,3,1][i%6],nm=['','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN'];
 var col=p>=9?'#d4a017':p>=7?'#e5533d':p>=5?'#4aa3d8':p>=3?'#2d4059':'#9aa4ad';
 return {pts:p,txt:p===10?'BULLSEYE! 10':sh.ok?nm[p]+'!':'JUST OFF! '+p,chip:[String(p),col],ang:(i*137.5)%360,rad:(ARC_E[10-p]+ARC_E[11-p])/2};});
function archArrows(gs){var o='';gs.cur.t.forEach(function(r){var a=r.ang*Math.PI/180,x=400+Math.cos(a)*r.rad,y=246+Math.sin(a)*r.rad;o+=G('','translate('+n1(x)+' '+n1(y)+')',C(0,0,4,'#3d2b14')+Ln('M0 0 L10 14','#9c6a36',4)+Pa('M8 12 L18 14 L14 22Z','#f2e6cf'));});return o;}
function archHud(gs){var c=gs.cur,n=nth(c,gs);return hud('ribbon',12,10,220,[['SCORE '+c.total,24,1],[n?'ARROW '+n+' OF 10':'ALL ARROWS SHOT',16,0]]);}
function archCard(gs){return turnCard(gs,'Archery',function(r){return '<b>'+r.total+'</b> out of '+r.t.length*10;});}
/* skateboarding: 10 tricks, quicker answers = harder tricks; landing tricks in a row builds a combo */
var SK_T=[null,['OLLIE',20,'ollie','OL'],['SHOVE-IT',35,'shove','SH'],['KICKFLIP',50,'flip','KF'],['360 FLIP',80,'spin','360']];
var skateCalc=turnCalc(10,function(sh,cur,k,i){if(!sh.ok){cur.combo=0;return {pts:0,txt:i%2?'STEPPED OFF!':'BAIL!',chip:['X','#d32f2f'],trick:i%2?'step':'bail'};}
 var t=SK_T[sh.s].slice();if(sh.s===3&&i%2){t=['HEELFLIP',50,'heel','HF'];}cur.combo=(cur.combo||0)+1;var m=Math.min(cur.combo,4),p=t[1]*m;
 return {pts:p,txt:t[0]+'! '+p+(m>1?' (x'+m+')':''),chip:[t[3],'#1e88e5'],trick:t[2],mult:m};});
function skateHud(gs){var c=gs.cur,n=nth(c,gs);return hud('pix',12,10,250,[['SCORE '+c.total,22,1],[(n?'TRICK '+n:'RUN OVER')+((c.combo||0)>1?' COMBO x'+Math.min(c.combo,4):''),16,0]]);}
function skateCard(gs){return turnCard(gs,'Skateboarding',function(r){return '<b>'+r.total+' points</b>';});}
/* slalom and bobsleigh: a timed run. Quicker answers = faster sections; a wrong answer costs time */
var slalomCalc=turnCalc(10,function(sh,cur,k,i){if(!sh.ok)return {pts:4.3,txt:'MISSED GATE! +2s',chip:['+2','#d32f2f']};var t=[0,2.35,2.05,1.8,1.6][sh.s];
 return {pts:t,txt:['','THROUGH!','GOOD GATE!','GREAT GATE!','SUPER FAST!'][sh.s],chip:[t.toFixed(1),sh.s>=3?'#2e9d4a':'#5c7a99']};});
var bobCalc=turnCalc(10,function(sh,cur,k,i){if(!sh.ok)return {pts:6.4,txt:'BUMP! +0.8s',chip:['+0.8','#d32f2f']};var t=[0,5.6,5.35,5.1,4.9][sh.s];
 return {pts:t,txt:['','SAFE CORNER','GOOD CORNER!','FAST CORNER!','PERFECT LINE!'][sh.s],chip:[t.toFixed(1),sh.s>=3?'#2e9d4a':'#5c7a99']};});
var SL_M=[18,21,24],BOB_M=[51,54,57];
function runHud(stl,gs,word,th){var c=gs.cur,n=nth(c,gs),md=n?'':medal(c.total,th);return hud(stl,12,10,236,[['TIME '+fmt1(c.total)+'s',22,1],[n?word+' '+n+' OF 10':md?md+' MEDAL!':'FINISHED',16,0]]);}
function runCard(name,th){return function(gs){return turnCard(gs,name,function(r){var m=r.t.length>=10?medal(r.total,th):'';return '<b>'+fmt1(r.total)+' seconds</b>'+(m?' <span style="color:'+MEDC[m]+';font-weight:700">'+m.toLowerCase()+' medal!</span>':'');});};}
/* ski jump: 8 jumps; quicker answers fly further */
var sjCalc=turnCalc(8,function(sh,cur,k,i){var d=sh.ok?[0,102,110,119,128][sh.s]+((i*7)%7)-3:82+((i*5)%9),nb=d>(cur.best||0);if(nb)cur.best=d;
 return {pts:0,d:d,safe:!sh.ok&&i%2===1,txt:sh.ok?d+' METRES!':(i%2?'SHORT! ':'OOF! ')+d+' m',chip:[String(d),sh.ok?(nb?'#d4a017':'#5c7a99'):'#d32f2f'],best:nb};});
/* javelin: 8 throws, best one counts */
var javCalc=turnCalc(8,function(sh,cur,k,i){var d,foul=false,tx;if(sh.ok)d=[0,57,66,75,84][sh.s]+((i*3)%5)-2;else if(i%2){foul=true;d=0;}else d=42+(i%5);
 var nb=d>(cur.best||0);if(nb)cur.best=d;tx=foul?'FOUL! NO THROW':sh.ok?d+' METRES!':'BIT SHORT! '+d+' m';
 return {pts:0,d:d,foul:foul,txt:tx,chip:[foul?'F':String(d),foul||!sh.ok?'#d32f2f':nb?'#d4a017':'#5c7a99'],best:nb};});
function sjX(d){var pts=[[70,330],[90,430],[100,500],[110,570],[120,640],[130,700],[140,740]];if(d<=70)return 330;for(var i=1;i<pts.length;i++)if(d<=pts[i][0])return pts[i-1][1]+(pts[i][1]-pts[i-1][1])*(d-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);return 740;}
function sjY(x){return x<600?318+(x-300)*0.33:410+(x-620)*0.6;}
function bestHud(stl,gs,word){var c=gs.cur,n=nth(c,gs);return hud(stl,12,10,236,[['BEST '+((c.best||0)?c.best+' m':'-'),24,1],[n?word+' '+n+' OF '+gs.len:'ALL DONE',17,0]]);}
function bestCard(name){return function(gs){return turnCard(gs,name,function(r){return 'best <b>'+(r.best||0)+' m</b>';});};}
/* high jump: the bar goes up 5 cm after each clear; three misses in a row and you are out (or 12 jumps) */
function hm(h){return (h/100).toFixed(2)+' m';}
function hjCalc(oks){var cs=[],cur={h:150,f:0,best:0,t:[],out:false},last=null,i;
 for(i=0;i<oks.length;i++){if(cur.out||cur.t.length>=12){cs.push(cur);cur={h:150,f:0,best:0,t:[],out:false};}
  var sh=SH(oks[i]),r={ok:sh.ok,s:sh.s,h:cur.h};
  if(sh.ok){cur.best=cur.h;cur.h+=5;cur.f=0;r.txt=(sh.s>=3?'EASY! ':sh.s===2?'CLEARED! ':'JUST OVER! ')+hm(r.h);r.chip=[String(r.h),'#2e9d4a'];}
  else{cur.f++;r.fails=cur.f;if(cur.f>=3)cur.out=true;r.txt=cur.out?(cur.best?'OUT! BEST '+hm(cur.best):'OUT!'):'BAR DOWN! TRY '+(cur.f+1)+' OF 3';r.chip=['X','#d32f2f'];}
  cur.t.push(r);r.end=cur.out||cur.t.length>=12;last=r;}
 return {comps:cs.concat(cur.t.length?[cur]:[]),cur:cur,last:last,pause:!!(last&&last.end),over:cs.length>0||cur.out||cur.t.length>=12,count:oks.length};}
function hjHud(gs){var c=gs.cur,done=c.out||c.t.length>=12;return hud('comic',12,10,236,[['BAR '+hm(c.h),26,1],[done?'BEST '+(c.best?hm(c.best):'-'):'BEST '+(c.best?hm(c.best):'-')+'  TRY '+(c.f+1)+'/3',19,0]]);}
function hjCard(gs){var h='';gs.comps.forEach(function(c,i){h+=cardP('High jump'+(gs.comps.length>1?' '+(i+1):'')+': best <b>'+(c.best?hm(c.best):'no height')+'</b>')+chipRow(c.t.map(function(x){return x.chip;}));});return h;}
/* curling: an end of 8 stones; quicker answers finish nearer the button */
var curlCalc=turnCalc(8,function(sh,cur,k,i){if(!sh.ok){var far=i%2===1;return {pts:0,txt:far?'TOO FAR!':'TOO SHORT!',far:far,chip:['0','#d32f2f']};}
 var p=[0,1,1,2,3][sh.s];return {pts:p,txt:p===3?'ON THE BUTTON! +3':p===2?'IN THE RED! +2':'IN THE HOUSE! +1',rad:[0,100,62,30,6][sh.s],ang:(i*137.5)%360,chip:['+'+p,p===3?'#d4a017':'#1e88e5']};});
function curlStone(k,hid){return El(0,10,40,12,'rgba(0,0,0,.15)')+El(0,0,38,20,'#9aa3ab')+El(0,-6,38,18,'#b9c2c9')+El(0,-8,28,12,k.shirt)+G(hid||'','',Pa('M-6 -14 h18 q6 0 6 6 h-24z',shade(k.shirt,-0.3)));}
function curlHud(gs){var c=gs.cur,n=nth(c,gs);return hud('navy',12,10,220,[['POINTS '+c.total,24,1],[n?'STONE '+n+' OF 8':'END OVER',17,0]]);}
function curlCard(gs){return turnCard(gs,'Curling',function(r){return '<b>'+r.total+' points</b> from '+r.t.length+' stones';});}
/* American football: 10 field goals; each one you make moves back 5 yards */
var afCalc=turnCalc(10,function(sh,cur,k,i){var yd=cur.yd||20;if(sh.ok){cur.yd=Math.min(55,yd+5);cur.lng=Math.max(cur.lng||0,yd);
  return {pts:3,yd:yd,post:sh.s===1,txt:sh.s===4?'RIGHT DOWN THE MIDDLE!':sh.s===1?'JUST GOOD!':"IT'S GOOD!",chip:[String(yd),'#2e9d4a']};}
 var m=['left','post','right','short'][i%4];return {pts:0,yd:yd,miss:m,txt:m==='post'?'OFF THE POST!':m==='short'?'FALLS SHORT!':'WIDE '+m.toUpperCase()+'!',chip:['X','#d32f2f']};});
function afHud(gs){var c=gs.cur,n=nth(c,gs);return hud('bold',12,10,250,[['POINTS '+c.total,24,1],[n?'KICK '+n+'/10 · '+(c.yd||20)+' YARDS':'ALL KICKED',16,0]]);}
function afCard(gs){return turnCard(gs,'Field goals',function(r){return '<b>'+r.total+' points</b>'+(r.lng?', longest '+r.lng+' yards':'');});}
/* hockey: 10 shots at goal */
var hockCalc=turnCalc(10,function(sh,cur,k,i){if(sh.ok){var ty=['','post','deflect','low','top'][sh.s];return {pts:1,shot:ty,txt:['','IN OFF THE POST!','DEFLECTED IN!','GOAL!','TOP CORNER!'][sh.s],chip:['G','#2e9d4a']};}
 var m=['tackle','save','wide','block'][i%4];return {pts:0,miss:m,txt:{tackle:'TACKLED!',save:'KEEPER SAVES!',wide:'JUST WIDE!',block:'BLOCKED!'}[m],chip:['X','#d32f2f']};});
function hockHud(gs){var c=gs.cur,n=nth(c,gs);return hud('navy',560,10,228,[['GOALS '+c.total,24,1],[n?'SHOT '+n+' OF 10':'FULL TIME',17,0]]);}
function hockCard(gs){return turnCard(gs,'Hockey',function(r){return '<b>'+r.total+' goal'+(r.total===1?'':'s')+'</b> from '+r.t.length+' shots';});}
/* tennis: points 15-30-40, deuce and advantage; first to 3 games */
var TN=['0','15','30','40'];
function tenScore(c){if(c.pa>=3&&c.pb>=3)return c.pa===c.pb?'DEUCE':c.pa>c.pb?'ADVANTAGE YOU':'ADVANTAGE THEM';return TN[Math.min(c.pa,3)]+'-'+TN[Math.min(c.pb,3)];}
function tenCalc(oks){var ms=[],cur={ga:0,gb:0,pa:0,pb:0,t:[]},last=null,i;function over(c){return c.ga>=3||c.gb>=3;}
 for(i=0;i<oks.length;i++){if(over(cur)){ms.push(cur);cur={ga:0,gb:0,pa:0,pb:0,t:[]};}var sh=SH(oks[i]),r;
  if(sh.ok){cur.pa++;r={shot:['','drop','volley','cross','smash'][sh.s],txt:['','DROP SHOT!','VOLLEY!','CROSS-COURT!','SMASH!'][sh.s]};if(sh.s===3&&i%2){r.shot='line';r.txt='DOWN THE LINE!';}}
  else{cur.pb++;var m=['net','out','pass'][i%3];r={shot:m,txt:m==='net'?'INTO THE NET':m==='out'?(i%2?'WIDE! OUT':'LONG! OUT'):'PASSED YOU!'};}
  r.ok=sh.ok;r.s=sh.s;r.gw=null;
  if(cur.pa>=4&&cur.pa-cur.pb>=2){cur.ga++;r.gw='you';cur.pa=cur.pb=0;}else if(cur.pb>=4&&cur.pb-cur.pa>=2){cur.gb++;r.gw='them';cur.pa=cur.pb=0;}
  r.end=over(cur);r.ga=cur.ga;r.gb=cur.gb;cur.t.push(r);last=r;}
 return {ms:ms.concat(cur.t.length?[cur]:[]),cur:cur,last:last,pause:!!(last&&(last.end||last.gw)),over:ms.length>0||over(cur),count:oks.length};}
function tenHud(gs){var c=gs.cur;return hud('retro',12,10,250,[['GAMES '+c.ga+'-'+c.gb,22,1],[c.ga>=3||c.gb>=3?(c.ga>c.gb?'YOU WIN!':'THEY WIN'):tenScore(c),18,0]]);}
function tenCard(gs){var h='';gs.ms.forEach(function(m,i){var fin=m.ga>=3||m.gb>=3;h+=cardP('Tennis'+(gs.ms.length>1?' match '+(i+1):'')+': you <b>'+m.ga+'</b> games, them <b>'+m.gb+'</b>. '+(fin?(m.ga>m.gb?'You win!':'They win this time.'):'Not finished yet.'));});return h;}
/* table tennis and badminton: first to 11, win by 2 (sudden win at 15) */
var ttCalc=rallyCalc(11,15,function(sh){return {shot:['','edge','push','loop','smash'][sh.s],txt:['','OFF THE EDGE!','GREAT RETURN!','TOPSPIN WINNER!','SMASH!'][sh.s]};},
 function(sh,i){var m=['net','long','miss'][i%3];return {shot:m,txt:m==='net'?'INTO THE NET':m==='long'?'OFF THE END':'MISSED IT!'};});
var bdCalc=rallyCalc(11,15,function(sh){return {shot:['','clear','drop','smash','jump'][sh.s],txt:['','DEEP CLEAR!','DROP SHOT!','SMASH!','JUMP SMASH!'][sh.s]};},
 function(sh,i){var m=['net','out','late'][i%3];return {shot:m,txt:m==='net'?'NET!':m==='out'?'OUT!':'TOO LATE!'};});
function rallyHud(stl,x,gs){var c=gs.cur,fin=gs.last&&gs.last.end&&gs.cur===gs.games[gs.games.length-1]&&(c.a>=11||c.b>=11);
 return hud(stl,x,10,230,[['YOU '+c.a+' - '+c.b+' THEM',stl==='neon'?19:22,1],[fin?(c.a>c.b?'YOU WIN!':'THEY WIN'):'FIRST TO 11',stl==='neon'?17:16,0]]);}
function rallyCard(name){return function(gs){var h='';gs.games.forEach(function(g,i){var fin=(g.a>=11||g.b>=11)&&Math.abs(g.a-g.b)>=2||g.a>=15||g.b>=15;
 h+=cardP(name+(gs.games.length>1?' game '+(i+1):'')+': you <b>'+g.a+'</b> - <b>'+g.b+'</b> them. '+(fin?(g.a>g.b?'You win!':'They win this time.'):'Not finished yet.'));});return h;};}
function rallyEndText(L){return L.a>L.b?'YOU WIN '+L.a+'-'+L.b+'!':'THEY WIN '+L.b+'-'+L.a;}

/* =====================================================================
   FOOTBALL: bold outline cartoon, behind the penalty taker
   ===================================================================== */
/* Penalty shoot-out: 10 answers = 5 kicks each, taking turns. Your kick: right = goal.
   In goal: right = you save it, wrong = they score. */
/* 5 kicks each; if it is level after that, sudden death: one more kick each until someone wins */
function penOver(c){var k=c.me.length+c.them.length;return k>=10&&k%2===0&&penSum(c.me)!==penSum(c.them);}
function penCalc(oks){var so=[],cur={me:[],them:[]},last=null,i;
 for(i=0;i<oks.length;i++){var ok=SH(oks[i]).ok;if(penOver(cur)){so.push(cur);cur={me:[],them:[]};}
  var take=cur.me.length===cur.them.length;if(take)cur.me.push(ok);else cur.them.push(!ok);
  var end=penOver(cur);last={take:take,ok:ok,s:SH(oks[i]).s,end:end,me:penSum(cur.me),them:penSum(cur.them)};}
 var nc=cur;if(penOver(cur)){so.push(cur);nc={me:[],them:[]};}
 var all=so.concat(nc.me.length?[nc]:[]);
 return {so:all,cur:nc,take:nc.me.length===nc.them.length,last:last,pause:!!(last&&last.end),over:so.length>0,count:oks.length};}
function penSum(a){var n=0;for(var i=0;i<a.length;i++)if(a[i])n++;return n;}
function penOpp(k){var light=/^#(f|e|d)/i.test(k.shirt);return {skin:'#a86b3c',hair:'#1b1b1b',shirt:light?'#1e3a8a':'#ffffff',shirt2:light?'#ffffff':'#1e3a8a',shorts:light?'#ffffff':'#1e3a8a',socks:light?'#1e3a8a':'#ffffff',boots:'#1b2838',name:'',num:'9'};}
function penHud(O,gs){var c=gs.cur,sd=c.me.length>=5&&c.them.length>=5,st0=Math.max(0,c.me.length-(c.me.length===c.them.length?4:5));if(!sd)st0=0;
 var s=R(0,0,218,sd?112:86,'#ffffff',' rx="16"'+st(O,5)),rows=[['YOU',c.me,true],['THEM',c.them,false]];
 if(sd)s+=Tx(109,100,'SUDDEN DEATH!',17,'#d32f2f','Fredoka,Arial',' font-weight="700"');
 rows.forEach(function(r,ri){var y=28+ri*34;s+=Tx(38,y+7,r[0],18,O,'Fredoka,Arial',' font-weight="700"');
  for(var i=0;i<5;i++){var x=86+i*26,v=r[1][st0+i];
   if(v===undefined)s+=C(x,y,10,'#e8edf3',st('#9fb0c3',2));
   else if(v)s+=C(x,y,10,r[2]?'#2e9d4a':'#e53935',st(O,2.5));
   else s+=C(x,y,10,'#ffffff',st(O,2.5))+Ln('M'+(x-5)+' '+(y-5)+' L'+(x+5)+' '+(y+5)+' M'+(x+5)+' '+(y-5)+' L'+(x-5)+' '+(y+5),O,3);}});
 var t=gs.take?'YOUR KICK!':'YOU\'RE IN GOAL!';
 return G('','translate(14 12)',s,' data-hud="1"')+G('','translate(586 12)',R(0,0,200,48,'#ffd23f',' rx="14"'+st(O,5))+Tx(100,32,t,gs.take?24:19,O,'Fredoka,Arial',' font-weight="700"'));}
add('football',{n:'Football',q:0.95,head:'Penalty shoot-out!',st:'bold',dur:2200,game:penCalc,
 draw:function(P,k,gs){var O='#1b2838',s='',take=gs.take;srand(11);
  s+='<defs><pattern id="'+P+'net" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 0 H16 M0 0 V16" stroke="#fff" stroke-width="2" opacity=".85"/></pattern></defs>';
  s+=R(0,0,W,215,'#2f6fb8')+R(0,150,W,10,'#3f82cf')+R(0,186,W,8,'#3f82cf');
  s+=R(0,212,W,H-212,'#52ad4c');var bands=[212,236,266,304,352,412,520];for(var i=0;i<bands.length-1;i++)if(i%2)s+=R(0,bands[i],W,bands[i+1]-bands[i],'#5cba55');
  s+=Ln('M0 262 H800',  '#fff',6)+Ln('M92 262 L40 352 H760 L708 262','#fff',6)+Ln('M262 520 Q400 448 538 520','#fff',6)+El(400,416,16,6,'#fff');
  /* goal */
  s+=G(P+'netg','',Pg('184,72 616,72 600,88 200,88','url(#'+P+'net)')+R(200,88,400,168,'url(#'+P+'net)')+Pg('184,72 200,88 200,256 184,262','url(#'+P+'net)')+Pg('616,72 600,88 600,256 616,262','url(#'+P+'net)'));
  s+=Ln('M200 88 H600 M200 88 V256 M600 88 V256 M200 256 H600','#dfe8f3',3);
  s+=R(176,64,16,204,'#fff',st(O,4))+R(608,64,16,204,'#fff',st(O,4))+R(176,60,448,16,'#fff',st(O,4));
  /* keeper */
  s+=G(P+'kp','translate(400 262)',keeperBold(O,take?'#f07c27':k.shirt,take?'#c45f16':shade(k.shirt,-0.3)));
  /* ball */
  s+=G(P+'bsh','translate(392 478)',El(0,0,30,8,'rgba(0,0,0,.25)'));
  s+=G(P+'ball','translate(392 456)',C(0,0,22,'#fff',st(O,4))+Pg('0,-8 8,-2 5,7 -5,7 -8,-2',O)+Ln('M0 -8 V-20 M8 -2 L19 -6 M5 7 L12 17 M-5 7 L-12 17 M-8 -2 L-19 -6',O,3));
  /* taker */
  s+=G(P+'tk','translate(250 512)',takerBold(take?k:penOpp(k),O,P));
  s+=penHud(O,gs);
  s+=banner(P,'bold');return s;},
 idle:function(P,f){var kp=el(P,'kp');if(!kp)return false;if(!kp._busy){var sw=Math.sin(f/22)*14,bo=Math.abs(Math.sin(f/11))*-5;kp.setAttribute('transform','translate('+n1(400+sw)+' '+n1(262+bo)+')');}
  var tk=el(P,'tk');if(tk&&!tk._busy)tk.setAttribute('transform','translate(250 '+n1(512+Math.sin(f/18)*2)+')');return true;},
 play:function(P,ok,gb,ga){var L=gb.last,take=L.take,scored=take?ok:!ok;
  var kind=footKind(L,gb.count);footKick(P,scored,footText(L,kind),kind,gb.count);
  if(L.end)later(1750,function(){ban(P,L.me>L.them?'YOU WIN '+L.me+'-'+L.them+'!':'THEY WIN '+L.them+'-'+L.me);});}
});
/* one penalty. kind: top, low, mid, chip (goals); save, post, over (your misses); catch, dive, tip, foot (your saves); in, inlow (they score) */
function footKick(P,scored,txt,kind,seed){var left=seed%2===0,kp=el(P,'kp'),b=el(P,'ball'),tk=el(P,'tk'),kl=el(P,'kl'),sh=el(P,'bsh'),
  T={bar:[left?310:490,68],hold:[400,176],inmid:[404,160],top:[left?232:568,104],low:[left?236:564,226],mid:[400,170],chip:[404,150],save:[left?236:564,200],post:[left?204:596,150],over:[left?330:470,30],
   catch:[400,168],dive:[left?240:560,196],tip:[left?250:550,96],foot:[left?372:428,240],'in':[left?232:568,110],inlow:[left?238:562,228]}[kind]||[400,170],t=T;
  kp._busy=true;tk._busy=true;var k0=kp.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)/),kx=+k0[1];
  var fly=kind==='chip'?900:kind==='over'?560:520,arc=kind==='chip'?190:kind==='over'?110:70;
  /* the taker's shoulders drop after a miss */
  function sad(){kf(tk,[[0,{x:300,y:500,s:.88,r:0}],[260,{x:298,y:508,s:.86,r:-4}],[800,{x:292,y:510,s:.85,r:-5}]]);}
  /* run-up: two strides, lean in, plant and strike */
  kf(tk,[[0,{x:250,y:512,s:1}],[180,{x:278,y:500,r:3,s:.95,a:10}],[360,{x:304,y:494,r:5,s:.9,a:10}],[460,{x:312,y:492,r:-3,s:.88}],[900,{x:312,y:494,r:-6,s:.88}],[1300,{x:296,y:500,r:0,s:.88}]]);
  kf(kl,[[0,{x:12,y:-104,r:0}],[180,{x:12,y:-104,r:18}],[300,{x:12,y:-104,r:-18}],[400,{x:12,y:-104,r:-38}],[480,{x:12,y:-104,r:kind==='chip'?24:44,e:'in'}],[800,{x:12,y:-104,r:30}],[1100,{x:12,y:-104,r:0}]]);
  /* the keeper: stays big, dives the wrong way, or goes the right way and gets a hand, a fingertip or a foot to it */
  kf(kp,[[0,{x:kx,y:262}],[380,{x:400,y:268}],[470,{x:400,y:270}]],function(){
   if(kind==='catch'||kind==='hold'||kind==='over'||kind==='foot'){var lean=kind==='foot'?(left?-14:14):0;
    kf(kp,[[0,{x:400,y:270,r:0}],[260,{x:400,y:kind==='foot'?274:256,r:lean,e:'out'}],[520,{x:400,y:266,r:lean}]]);return;}
   var wrong=kind==='mid'||kind==='chip'||kind==='post'||kind==='inmid'||kind==='bar',toL=wrong?!left:left,dx=toL?-150:150;if(!wrong&&kind!=='in'&&kind!=='inlow')dx=(t[0]-400)*1.05;if(kind==='in'||kind==='inlow')dx=(t[0]-400)*0.8;
   var dy=kind==='tip'||kind==='in'?-80:kind==='low'||kind==='inlow'||kind==='dive'?-10:-40;
   kf(kp,[[0,{x:400,y:270,r:0}],[420,{x:400+dx,y:262+dy,r:dx<0?-72:72,a:40,e:'out'}],[700,{x:400+dx*1.05,y:300,r:dx<0?-88:88,e:'in'}]]);});
  later(460,function(){
   kf(sh,[[0,{x:392,y:478,s:1}],[fly,{x:t[0],y:258,s:.45,e:'out'}]]);
   kf(b,[[0,{x:392,y:456,s:1,r:0}],[fly,{x:t[0],y:t[1],s:.46,r:540,a:arc,e:'out'}]],function(){
    show(sh,false);var bx=t[0],by=t[1];
    if(scored){kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[380,{x:bx+(left?-8:8),y:246,s:.44,r:620,e:'in'}],[520,{x:bx+(left?-12:12),y:232,s:.44,r:660,e:'out'}],[640,{x:bx+(left?-14:14),y:246,s:.44,r:690,e:'in'}]]);
     kf(el(P,'netg'),[[0,{x:0,y:0,s:1}],[90,{x:0,y:-8}],[220,{x:0,y:3}],[360,{x:0,y:0}]]);ban(P,txt);
     /* celebrations take turns: two jumps, a knee slide, a spinning leap, a run to the corner */
     kf(tk,[[[0,{x:300,y:500,s:.88}],[200,{x:300,y:466,s:.88,e:'out'}],[380,{x:300,y:500,s:.88,e:'in'}],[560,{x:300,y:470,s:.88,e:'out'}],[740,{x:300,y:500,s:.88,e:'in'}]],
      [[0,{x:300,y:500,s:.88,r:0}],[180,{x:270,y:506,s:.88,r:-8}],[640,{x:120,y:548,s:.86,r:-14,e:'out'}],[900,{x:104,y:550,s:.86,r:-10}]],
      [[0,{x:300,y:500,s:.88,r:0}],[120,{x:300,y:508,s:.86,r:0}],[340,{x:290,y:440,s:.88,r:-12,e:'out'}],[560,{x:280,y:500,s:.88,r:8,e:'in'}],[700,{x:280,y:504,s:.87,r:0}]],
      [[0,{x:300,y:500,s:.88,r:0}],[200,{x:350,y:488,s:.85,r:6,a:10}],[400,{x:430,y:474,s:.81,r:6,a:12}],[600,{x:520,y:460,s:.77,r:6,a:12}],[820,{x:620,y:446,s:.73,r:4,a:12}]]][seed%4]);return;}
    if(kind==='bar'){kf(el(P,'netg'),[[0,{x:0,y:0}],[60,{x:0,y:-5}],[180,{x:0,y:2}],[260,{x:0,y:0}]]);kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[420,{x:bx+(left?24:-24),y:262,s:.52,r:640,e:'in'}],[760,{x:bx+(left?40:-40),y:372,s:.7,r:760,a:46,e:'lin'}]]);ban(P,txt);sad();return;}
    if(kind==='catch'||kind==='hold'){if(kind==='hold')sad();kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[160,{x:400,y:196,s:.44,r:560,e:'out'}]]);ban(P,txt);return;}
    if(kind==='over'){kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[500,{x:bx+(left?-40:40),y:-40,s:.36,r:700,e:'out'}]]);ban(P,txt);sad();return;}
    if(kind==='tip'){kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[420,{x:bx+(left?-30:30),y:-30,s:.4,r:640,a:20,e:'out'}]]);ban(P,txt);return;}
    if(kind==='post'){kf(el(P,'netg'),[[0,{x:0,y:0}],[60,{x:left?-4:4,y:0}],[160,{x:0,y:0}]]);kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[600,{x:bx+(left?150:-150),y:380,s:.7,r:300,a:60,e:'out'}]]);ban(P,txt);sad();return;}
    if(kind==='foot'){kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[500,{x:bx+(left?-260:260),y:330,s:.62,r:300,a:30,e:'out'}]]);ban(P,txt);return;}
    kf(b,[[0,{x:bx,y:by,s:.46,r:540}],[500,{x:bx+(left?-190:190),y:330,s:.62,r:200,a:60,e:'out'}],[700,{x:bx+(left?-230:230),y:350,s:.64,r:120}]]);ban(P,txt);});});}
function footKind(L,i){if(L.take)return L.ok?[null,'chip','mid','low','top'][L.s||2]:['save','bar','hold','post','over'][i%5];
 return L.ok?[null,'foot','tip','dive','catch'][L.s||2]:['in','inlow','inmid'][i%3];}
function footText(L,kind){if(L.take)return L.ok?{top:'TOP CORNER!',low:'GOAL!',mid:'DOWN THE MIDDLE!',chip:'CHEEKY CHIP!'}[kind]:{save:'SAVED!',post:'OFF THE POST!',over:'OVER THE BAR!',bar:'OFF THE CROSSBAR!',hold:'KEEPER HOLDS IT!'}[kind];
 return L.ok?{catch:'WHAT A CATCH!',dive:'DIVING SAVE!',tip:'FINGERTIP SAVE!',foot:'SAVED WITH A FOOT!'}[kind]:{'in':'THEY SCORED!',inlow:'INTO THE CORNER!',inmid:'SENT YOU THE WRONG WAY!'}[kind];}
function keeperBold(O,c,d){return El(0,4,60,10,'rgba(0,0,0,.2)')+
 Ln('M-14 -40 L-30 -16 L-34 0','#2b2b2b',18)+Ln('M14 -40 L30 -16 L34 0','#2b2b2b',18)+Ln('M-14 -40 L-30 -16 L-34 0',d,12)+Ln('M14 -40 L30 -16 L34 0',d,12)+
 Pa('M-40 2 h14 v6 h-18z',O)+Pa('M26 2 h14 l4 6 h-18z',O)+
 Pa('M-24 -52 H24 L26 -34 H-26 Z',d,st(O,4))+
 Pa('M-28 -110 Q0 -118 28 -110 L26 -50 H-26 Z',c,st(O,4))+
 Ln('M-26 -104 L-58 -86 L-80 -94','#1b2838',20)+Ln('M26 -104 L58 -86 L80 -94','#1b2838',20)+Ln('M-26 -104 L-58 -86 L-80 -94',c,13)+Ln('M26 -104 L58 -86 L80 -94',c,13)+
 C(-86,-96,13,'#fff',st(O,4))+C(86,-96,13,'#fff',st(O,4))+R(-92,-104,12,6,'#7cb342')+R(80,-104,12,6,'#7cb342')+
 R(-8,-126,16,16,'#e0a878',st(O,4))+C(0,-140,20,'#e0a878',st(O,4))+Pa('M-20 -144 Q-18 -164 0 -164 Q18 -164 20 -144 Q10 -152 0 -151 Q-10 -152 -20 -144Z','#6d4326',st(O,3))+
 C(-7,-140,2.6,O)+C(7,-140,2.6,O)+Ln('M-6 -130 Q0 -126 6 -130',O,2.5);}
function takerBold(k,O,P){var sk=k.skin;
 function leg(path,cS){return Ln(path,O,26)+Ln(path,cS,18);}
 return El(10,0,86,14,'rgba(0,0,0,.22)')+
 /* standing leg */
 leg('M-14 -104 L-26 -54',sk)+leg('M-26 -54 L-34 -12',k.socks)+Pa('M-50 -16 h28 l4 10 a6 6 0 0 1 -6 6 h-30 a6 6 0 0 1 4 -16z',k.boots,st(O,4))+
 /* kicking leg */
 G(P+'kl','translate(12 -104)',leg('M0 0 L22 46',sk)+leg('M22 46 L34 84',k.socks)+Pa('M22 80 h26 l6 10 a6 6 0 0 1 -6 6 h-28z',k.boots,st(O,4)))+
 Pa('M-40 -152 H40 L46 -100 L8 -96 L2 -108 L-4 -96 L-44 -100 Z',k.shorts,st(O,4))+
 Ln('M-40 -232 L-78 -196 L-100 -204',O,24)+Ln('M-40 -232 L-78 -196 L-100 -204',sk,16)+Ln('M42 -230 L74 -196 L84 -170',O,24)+Ln('M42 -230 L74 -196 L84 -170',sk,16)+
 Pa('M-46 -240 Q0 -254 46 -240 L60 -214 L44 -206 L42 -150 H-42 L-44 -206 L-60 -214 Z',k.shirt,st(O,4))+
 Tx(0,-216,esc(k.name),17,k.shirt2,null,' font-weight="700" letter-spacing="1.5"')+Tx(0,-166,k.num,50,k.shirt2,null,' font-weight="700"'+st(O,2))+
 R(-11,-262,22,18,sk,st(O,4))+C(0,-282,27,sk,st(O,4))+Pa('M-27 -284 Q-28 -314 0 -313 Q28 -314 27 -284 Q24 -262 12 -258 Q0 -256 -12 -258 Q-24 -262 -27 -284Z',k.hair,st(O,3))+El(-27,-280,5,8,sk,st(O,3));}

/* =====================================================================
   CRICKET: soft flat vector stadium, behind the batter
   ===================================================================== */
/* Cricket: an innings of 10 balls. Quick right answer = 6, then 4, 2, 1 as answers get slower. Wrong = out, bowled or caught. */
var crickCalc=turnCalc(10,function(sh,cur,k,i){if(sh.ok){var r=[0,1,2,4,6][sh.s];return {pts:r,txt:r===6?'SIX!':r===4?'FOUR!':r===2?'TWO RUNS':'ONE RUN',chip:[String(r),r>=4?'#2e9d4a':'#5c7a99'],dir:i%3};}
 cur.wk=(cur.wk||0)+1;var c=['bowled','caught','lbw'][i%3];return {pts:0,out:c,txt:{bowled:'BOWLED!',caught:'CAUGHT!',lbw:'LBW!'}[c],chip:['W','#d32f2f'],dir:i%3};});
function crickHud(gs){var c=gs.cur,full=c.t.length>=gs.len;
 return hud('flat',12,10,224,[['RUNS '+c.total+((c.wk||0)?'  OUT '+c.wk:''),24,1],[full?'INNINGS OVER':'BALL '+(c.t.length+1)+' OF '+gs.len,17,0]])+chips('flat',30,104,c.t.map(function(r){return r.chip;}),6);}
function crickCard(gs){var h='';gs.rounds.forEach(function(r,i){h+=cardP('Cricket'+(gs.rounds.length>1?' innings '+(i+1):'')+': <b>'+r.total+' runs</b> off '+r.t.length+' ball'+(r.t.length>1?'s':'')+((r.wk||0)?', '+r.wk+' out':', not out!'))+chipRow(r.t.map(function(x){return x.chip;}));});return h;}
/* keyframes that call fn(pose) instead of moving one element */
function kfFn(fr,fn,cb){var T=fr[fr.length-1][0];
 function at(t){for(var i=1;i<fr.length;i++)if(t<=fr[i][0]||i===fr.length-1){var a=fr[i-1][1],b=fr[i][1],d=fr[i][0]-fr[i-1][0],p=d>0?Math.min(1,Math.max(0,(t-fr[i-1][0])/d)):1,q=b.e==='lin'?p:b.e==='in'?p*p:b.e==='out'?p*(2-p):p*p*(3-2*p),o={},k;
  for(k in b){if(k==='e')continue;var av=a[k]===undefined?0:a[k];o[k]=av+(b[k]-av)*q;}return o;}return fr[0][1];}
 if(reduce){fn(at(T));if(cb)cb();return;}var t0=null,k=TS,gn=gen;function f(ts){if(gn!==gen)return;if(t0===null)t0=ts;var t=Math.min(T,(ts-t0)/k);fn(at(t));if(t<T)raf(f);else if(cb)cb();}raf(f);}
/* batter's hands at (hx,hy), bat angle r (0 = blade straight up, 180 = straight down); the arms follow the hands */
function batSet(P,hx,hy,r){var g=el(P,'btg');if(!g)return;g.setAttribute('transform','translate('+n1(hx)+' '+n1(hy)+') rotate('+n1(r)+')');
 el(P,'ar1').setAttribute('d',armD(30,-168,hx,hy,1));el(P,'ar2').setAttribute('d',armD(-24,-166,hx,hy,-1));}
function armD(sx,sy,hx,hy,side){var mx=(sx+hx)/2,my=(sy+hy)/2,dx=hx-sx,dy=hy-sy,L=Math.sqrt(dx*dx+dy*dy)||1,bend=Math.max(0,46-L*0.45)*side;
 return 'M'+sx+' '+sy+' Q'+n1(mx-dy/L*bend*2)+' '+n1(my+dx/L*bend*2)+' '+n1(hx)+' '+n1(hy);}
var BAT0={x:34,y:-112,r:165};
function batterFlat(k,P){var sk=k.skin,sh=k.shirt,dk=shade(k.shirt,-0.25);
 function ap(id){var d=id==='ar1'?armD(30,-168,BAT0.x,BAT0.y,1):armD(-24,-166,BAT0.x,BAT0.y,-1);return '<path id="'+P+id+'" d="'+d+'" fill="none" stroke="'+shade(sh,-0.4)+'" stroke-width="14" stroke-linecap="round"/>';}
 return El(10,2,60,12,'rgba(0,0,0,.16)')+
 Ln('M-10 -92 L-16 -48 L-18 -8',dk,22)+Ln('M14 -92 L22 -50 L26 -8',dk,22)+
 R(-30,-62,26,58,'#ffffff',' rx="9"')+R(12,-64,26,58,'#ffffff',' rx="9"')+Ln('M-26 -50 H-8 M-26 -36 H-8 M-26 -22 H-8 M16 -52 H34 M16 -38 H34 M16 -24 H34','#d5dde5',2)+
 Pa('M-34 -6 h28 v8 h-32z','#fff')+Pa('M10 -6 h28 l4 8 h-32z','#fff')+
 Pa('M-30 -178 Q4 -190 36 -176 L34 -92 H-28 Z',sh)+Pa('M10 -178 Q22 -180 36 -176 L34 -92 H14 Z',dk,' opacity=".5"')+
 ap('ar2')+
 G(P+'btg','translate('+BAT0.x+' '+BAT0.y+') rotate('+BAT0.r+')',R(-6,-14,12,26,'#3a3a3a',' rx="4"')+Pa('M-9 -14 L9 -14 L12 -104 Q0 -112 -12 -104 Z','#e6c48a')+Pa('M-3 -18 L3 -18 L4 -96 L-4 -96Z','#c9a46a')+C(0,0,9,'#ffffff'))+
 ap('ar1')+
 R(-6,-196,16,20,sk)+C(2,-212,22,sk)+Pa('M-20 -214 Q-22 -240 4 -240 Q28 -240 26 -214 L30 -208 Q20 -206 12 -212 Z',shade(k.shirt,-0.45))+Ln('M12 -212 L30 -206 M22 -216 L24 -196 M14 -216 L16 -196','#cfd8dc',2);}
function fielderFlat(){return El(0,4,16,4,'rgba(0,0,0,.15)')+Ln('M-3 -24 L-8 0 M3 -24 L8 0','#f5f5f5',6)+R(-8,-46,16,24,'#ffffff',' rx="5"')+C(0,-52,7,'#d9a066')+Pa('M-7 -54 Q0 -63 7 -54 Z','#5a3a1a')+Ln('M-6 -42 L-14 -30 M6 -42 L14 -30','#ffffff',5);}
function crickDraw(P,k,gs){var s='';srand(5);
  s+='<defs><linearGradient id="'+P+'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcdcf0"/><stop offset="1" stop-color="#eef6fa"/></linearGradient></defs>';
  s+=R(0,0,W,280,'url(#'+P+'sky)');
  [70,730].forEach(function(x){s+=R(x-4,60,8,150,'#8fa3b8')+R(x-34,36,68,40,'#dfe7ee',' rx="6"');for(var i=0;i<3;i++)for(var j=0;j<6;j++)s+=C(x-25+j*10,46+i*11,3.6,'#ffffff');});
  s+=Pa('M0 168 Q400 120 800 168 L800 186 Q400 140 0 186 Z','#34506f')+Pa('M0 186 Q400 140 800 186 L800 272 L0 272 Z','#4d6b90');
  s+=G(P+'crowd','',crowdDots(0,800,178,266,9,2.6,['#e57373','#ffd54f','#ffffff','#64b5f6','#81c784','#ffb74d','#ba68c8']));
  for(var t=0;t<4;t++)s+=Ln('M0 '+(204+t*18)+' Q400 '+(164+t*20)+' 800 '+(204+t*18),'#6a88ad',2);
  s+=R(330,176,140,96,'#2c3f57')+R(0,262,W,12,'#36506f');
  s+=R(0,272,W,H-272,'#5fae4b');
  var vx=400,vy=150;for(var i=-12;i<12;i+=2){var x1=400+i*90,x2=400+(i+1)*90;var f=(272-vy)/(H-vy);s+=Pg(n1(vx+(x1-vx)*f)+',272 '+n1(vx+(x2-vx)*f)+',272 '+x2+','+H+' '+x1+','+H,'#6dbd57');}
  s+=Ln('M0 300 Q400 264 800 300','#fff',3,' opacity=".8"');
  s+=Pg('364,296 436,296 560,520 240,520','#e8d09c')+Pg('364,296 372,296 262,520 240,520','#dcc28a')+Pg('436,296 428,296 538,520 560,520','#dcc28a');
  s+=Ln('M346 312 H454','#fff',2.5)+Ln('M230 470 H570','#fff',3.5)+Ln('M262 470 L250 520 M538 470 L550 520','#fff',3.5);
  s+=R(392,276,3,20,'#e0b878')+R(398.5,276,3,20,'#e0b878')+R(405,276,3,20,'#e0b878')+R(391,274,18,2.5,'#c97c43');
  s+=G(P+'fd','translate(612 338) scale(1.15)',fielderFlat())+G('','translate(190 330) scale(1.05)',fielderFlat());
  s+=G(P+'bw','translate(470 296) scale(.75)',bowlerFlat(P));
  s+=G(P+'stk','translate(452 506)',R(-26,-124,10,124,'#e6c487')+R(-5,-124,10,124,'#e6c487')+R(16,-124,10,124,'#e6c487')+R(-26,-106,10,10,'#d9534f')+R(-5,-106,10,10,'#d9534f')+R(16,-106,10,10,'#d9534f')+El(0,0,40,7,'rgba(0,0,0,.15)'));
  s+=G(P+'bl1','translate(441 503)',R(-16,-130,22,6,'#c97c43',' rx="3"'))+G(P+'bl2','translate(463 503)',R(-16,-130,22,6,'#c97c43',' rx="3"'));
  s+=G(P+'bat','translate(320 500)',batterFlat(k,P));
  s+=G(P+'ball','translate(452 300) scale(.3)',C(0,0,9,'#c0392b')+Ln('M-6 -6 Q0 0 -6 6','#fff',1.5),' visibility="hidden"');
  s+=crickHud(gs);
  s+=banner(P,'flat');return s;}
function crickPlay(P,ok,gb){var L=gb.last,b=el(P,'ball'),bw=el(P,'bw'),g=el(P,'btg'),bt=el(P,'bat');g._busy=true;
  function bat(fr,cb){kfFn(fr,function(o){batSet(P,o.x,o.y,o.r);},cb);}
  kf(bw,[[0,{x:470,y:296,s:.75}],[150,{x:462,y:304,s:.82,a:4}],[300,{x:452,y:314,s:.9,a:4}],[420,{x:444,y:322,s:.97,a:8}],[520,{x:440,y:326,s:1}],[900,{x:436,y:330,s:1.02}]]);
  later(380,function(){kf(el(P,'arm'),[[0,{x:0,y:-46,r:0}],[180,{x:0,y:-46,r:-300,e:'lin'}],[260,{x:0,y:-46,r:-400,e:'out'}]]);});
  /* a high, straight backlift as the bowler lets go */
  var C0={x:BAT0.x,y:BAT0.y,r:BAT0.r},UP={x:46,y:-160,r:24};
  bat([[0,C0],[520,C0],[880,UP],[960,UP]]);
  later(560,function(){show(b,true);
   kf(b,[[0,{x:446,y:282,s:.3}],[300,{x:420,y:408,s:.72,e:'lin'}],[470,{x:404,y:420,s:1.15,a:12,e:'lin'}]],function(){
    var x0=404,y0=420;
    if(!ok&&L.out==='bowled'){
     /* comes down too late: the ball goes under the bat and hits the stumps */
     bat([[0,UP],[180,{x:40,y:-136,r:110,e:'in'}],[600,{x:40,y:-136,r:118}],[1100,C0]]);
     kf(b,[[0,{x:x0,y:y0,s:1.15}],[130,{x:446,y:440,s:1.25,e:'lin'}]],function(){
      kf(el(P,'bl1'),[[0,{x:441,y:503,r:0}],[600,{x:380,y:500,r:-300,a:90,e:'out'}]]);kf(el(P,'bl2'),[[0,{x:463,y:503,r:0}],[600,{x:540,y:505,r:320,a:100,e:'out'}]]);
      kf(el(P,'stk'),[[0,{x:452,y:506,r:0}],[120,{x:452,y:506,r:14,e:'out'}],[300,{x:452,y:506,r:10}]]);kf(b,[[0,{x:446,y:440,s:1.25}],[400,{x:490,y:500,s:1.3,a:20,e:'out'}]]);ban(P,L.txt);});return;}
    if(L.out==='lbw'){
     /* plays across the line: the ball hits the front pad and drops */
     bat([[0,UP],[190,{x:58,y:-132,r:128,e:'in'}],[420,{x:-6,y:-140,r:60,e:'out'}],[1100,C0]]);
     kf(b,[[0,{x:x0,y:y0,s:1.15}],[90,{x:356,y:462,s:1.2,e:'lin'}],[200,{x:374,y:478,s:1.2,a:8,e:'out'}],[380,{x:390,y:502,s:1.2,a:10,e:'in'}]]);
     later(90,function(){kf(bt,[[0,{x:320,y:500,r:0}],[90,{x:317,y:500,r:-2}],[260,{x:320,y:500,r:0}]]);});
     later(240,function(){kf(bw,[[0,{x:436,y:330,s:1.02}],[180,{x:436,y:306,s:1.02,e:'out'}],[340,{x:436,y:330,s:1.02,e:'in'}],[520,{x:436,y:310,s:1.02,e:'out'}],[680,{x:436,y:330,s:1.02,e:'in'}]]);ban(P,L.txt);});return;}
    /* straight bat: down the line of the ball, then the follow-through */
    var hit={x:36,y:-138,r:146},fin=L.pts===6?{x:-8,y:-204,r:-38}:L.pts===4||L.out?{x:8,y:-186,r:-8}:{x:44,y:-130,r:150};
    bat([[0,UP],[120,{x:hit.x,y:hit.y,r:hit.r,e:'in'}],[380,{x:fin.x,y:fin.y,r:fin.r,e:'out'}],[1100,{x:fin.x,y:fin.y,r:fin.r}],[1500,C0]]);
    later(110,function(){
     if(L.out==='caught'){var fd=el(P,'fd');kf(b,[[0,{x:x0,y:y0,s:1.15}],[800,{x:604,y:286,s:.5,a:190,e:'lin'}]],function(){kf(fd,[[0,{x:612,y:338,s:1.15}],[160,{x:612,y:318,s:1.15,e:'out'}],[320,{x:612,y:338,s:1.15,e:'in'}]]);show(b,false);ban(P,L.txt);});
      kf(fd,[[0,{x:612,y:338,s:1.15}],[700,{x:606,y:330,s:1.15}]]);return;}
     if(L.pts===6){var tg=[[420,110],[120,100],[690,104]][L.dir];trailFollow(P,b,6);kf(b,[[0,{x:x0,y:y0,s:1.15}],[900,{x:tg[0],y:tg[1],s:.26,a:130,e:'out'}]],function(){show(b,false);});later(420,function(){cheer(P);ban(P,L.txt);});return;}
     if(L.pts===4){var tx=L.dir===1?-20:820;kf(b,[[0,{x:x0,y:y0,s:1.15}],[260,{x:x0+(tx-x0)*.35,y:352,s:.7,a:18,e:'lin'}],[800,{x:tx,y:300,s:.45,e:'out'}]],function(){show(b,false);});later(300,function(){cheer(P);ban(P,L.txt);});return;}
     /* nudge into a gap and run */
     var gx=L.pts===2?230:356,gy=L.pts===2?340:388;kf(b,[[0,{x:x0,y:y0,s:1.15}],[700,{x:gx,y:gy,s:.7,e:'out'}]]);
     kf(bt,[[0,{x:320,y:500,s:1}],[250,{x:340,y:470,s:.92,e:'in'}],[500,{x:352,y:440,s:.84}],[750,{x:340,y:470,s:.92}],[1000,{x:320,y:500,s:1,e:'out'}]]);ban(P,L.txt);});});});}

add('cricket',{n:'Cricket',q:0.76,head:'Hit a six!',st:'flat',dur:2300,game:crickCalc,len:10,card:crickCard,
 draw:function(P,k,gs){return crickDraw(P,k,gs);},
 idle:function(P,f){var g=el(P,'btg');if(!g)return false;if(!g._busy)batSet(P,BAT0.x,BAT0.y,BAT0.r+Math.sin(f/9)*5);return true;},
 play:function(P,ok,gb){crickPlay(P,ok,gb);}
});
/* a few fading copies that chase a moving ball */
function trailFollow(P,b,n){var par=b.parentNode,cs=[],i;for(i=0;i<n;i++){var c=b.cloneNode(true);c.removeAttribute('id');c.setAttribute('opacity',String(0.5-i*0.07));c.setAttribute('visibility','hidden');par.insertBefore(c,b);cs.push(c);}
 var hist=[];tick(1000,function(){hist.unshift(b.getAttribute('transform'));if(hist.length>n*3)hist.pop();for(var j=0;j<cs.length;j++){var h=hist[(j+1)*3];if(h&&h!==hist[0]){cs[j].setAttribute('transform',h);cs[j].setAttribute('visibility',b.getAttribute('visibility')||'visible');}else cs[j].setAttribute('visibility','hidden');}},function(){for(var j=0;j<cs.length;j++)if(cs[j].parentNode)cs[j].parentNode.removeChild(cs[j]);});}
function bowlerFlat(P){return El(0,4,16,4,'rgba(0,0,0,.15)')+Ln('M-2 -24 L-10 -10 L-6 0','#f5f5f5',6)+Ln('M2 -24 L10 -12 L16 -4','#f5f5f5',6)+
 R(-8,-46,16,24,'#ffffff',' rx="5"')+C(0,-52,7,'#a86b3c')+Pa('M-7 -54 Q0 -63 7 -54 Z','#222')+G(P+'arm','translate(0 -46)',Ln('M0 0 L0 -22','#ffffff',5)+C(0,-23,2.5,'#a86b3c'))+Ln('M-4 -44 L-14 -30','#ffffff',5);}

/* =====================================================================
   TENNIS: retro flat, clay court
   ===================================================================== */
add('tennis',{n:'Tennis',q:0.9,head:'Tennis match!',st:'retro',dur:2300,game:tenCalc,card:tenCard,
 draw:function(P,k,gs){var s='',cl='#f2e8d5';
  s+='<defs><pattern id="'+P+'mesh" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0 H8 M0 0 V8" stroke="#4d6563" stroke-width="1.2"/></pattern></defs>';
  s+=R(0,0,W,H,'#c96a3f')+R(0,0,W,150,'#234b47')+R(0,150,W,46,'#2f6b63')+Ln('M0 150 H800','#4e8f83',4)+Pg('0,140 96,196 0,320','#2a5d57')+Pg('800,140 704,196 800,320','#2a5d57')+Ln('M0 140 L96 196 L0 320','#4e8f83',3)+Ln('M800 140 L704 196 L800 320','#4e8f83',3);
  s+=R(0,196,W,4,'#b85d35');
  function cx(x,y){var t=(492-y)/(492-214);return 400+(x-400)*(1-t*0.47);}
  var ys=[214,492],xs=[66,734],ss=[150,650];
  s+=Pg(cx(66,214)+',214 '+cx(734,214)+',214 734,492 66,492','#cf7146');
  [66,734,150,650].forEach(function(x){s+=Ln('M'+n1(cx(x,214))+' 214 L'+x+' 492',cl,4);});
  s+=Ln('M'+n1(cx(66,214))+' 214 H'+n1(cx(734,214)),cl,4)+Ln('M66 492 H734',cl,5)+Ln('M'+n1(cx(150,270))+' 270 H'+n1(cx(650,270)),cl,3.5)+Ln('M'+n1(cx(150,410))+' 410 H'+n1(cx(650,410)),cl,4)+Ln('M400 270 V410',cl,3.5)+Ln('M400 214 V222 M400 484 V492',cl,4);
  /* opponent */
  s+=G(P+'op','translate(440 214) scale(.55)',retroPlayer(P,'#f2e8d5','#24423f','#d9a066'));
  /* net */
  s+=G(P+'mk','',El(0,0,10,4,'#a5522c'),' visibility="hidden"');
  s+=G(P+'bsh','translate(470 214)',El(0,0,10,4,'rgba(0,0,0,.25)'),' visibility="hidden"');
  s+=G(P+'net','',R(84,296,632,36,'url(#'+P+'mesh)')+R(84,294,632,6,cl)+Ln('M400 296 V332',cl,3))+R(78,288,10,48,'#24423f',' rx="3"')+R(712,288,10,48,'#24423f',' rx="3"')+R(84,332,632,3,'rgba(0,0,0,.15)');
  /* Thomas from behind */
  s+=G(P+'me','translate(300 506)',retroMe(k,P));
  s+=G(P+'ball','translate(470 186)',C(0,0,9,'#e6e14a')+Ln('M-6 -4 Q0 2 6 -4',  '#fff',1.5),' visibility="hidden"');
  s+=tenHud(gs);
  s+=banner(P,'retro');return s;},
 idle:function(P,f){var me=el(P,'me'),op=el(P,'op');if(!me)return false;if(!me._busy){me.setAttribute('transform','translate('+n1(300+Math.sin(f/20)*6)+' '+n1(506-Math.abs(Math.sin(f/10))*4)+')');op.setAttribute('transform','translate('+n1(440+Math.sin(f/24)*10)+' 214) scale(.55)');}return true;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'ball'),sh=el(P,'bsh'),me=el(P,'me'),op=el(P,'op'),rk=el(P,'rk');me._busy=true;show(b,true);show(sh,true);show(el(P,'mk'),false);
  var mx=me.getAttribute('transform').match(/translate\(([-\d.]+)/),m0=+mx[1];
  kf(el(P,'oprk'),[[0,{x:22,y:-70,r:0}],[120,{x:22,y:-70,r:-40}],[260,{x:22,y:-70,r:70,e:'in'}],[560,{x:22,y:-70,r:0}]]);
  /* ball comes over, bounces on the clay and sits up */
  var sm=L.shot==='smash',air=sm||L.shot==='volley',hy=sm?272:372,hx=sm?404:416;
  if(air){/* a lob to smash, or a flat ball to volley: both are hit before they bounce */
   kf(b,[[0,{x:470,y:186,s:.6}],[780,{x:hx,y:hy,s:1.1,a:sm?120:34,e:'lin'}]]);kf(sh,[[0,{x:470,y:214,s:.6}],[780,{x:hx,y:456,s:1.1,e:'lin'}]]);}
  else{kf(b,[[0,{x:470,y:186,s:.6}],[560,{x:418,y:432,s:1,a:60,e:'lin'}],[760,{x:416,y:372,s:1.1,a:30,e:'out'}]]);
   kf(sh,[[0,{x:470,y:214,s:.6}],[560,{x:418,y:434,s:1,e:'lin'}],[760,{x:416,y:456,s:1.1}]]);}
  /* shuffle across, turn and swing */
  kf(me,sm?[[0,{x:m0,y:506}],[260,{x:320,y:500,a:6}],[540,{x:334,y:510,r:-5}],[780,{x:340,y:462,r:-2,e:'out'}],[1000,{x:342,y:506,r:4,e:'in'}],[1400,{x:320,y:506,r:0}]]:[[0,{x:m0,y:506}],[260,{x:316,y:500,a:6}],[480,{x:330,y:506,a:6}],[700,{x:334,y:504,r:-3}],[900,{x:338,y:504,r:3}],[1400,{x:320,y:506,r:0}]]);
  kf(rk,[[0,{x:56,y:-124,r:40}],[500,{x:56,y:-124,r:sm?-100:95}],[700,{x:56,y:-124,r:sm?-120:100}],[L.shot==='pass'?960:sm?800:840,{x:56,y:-124,r:sm?8:-80,e:'in'}],[1000,{x:56,y:-124,r:sm?90:-110,e:'out'}],[1500,{x:56,y:-124,r:40}]]);
  later(790,function(){
   /* bounce points are inside the singles court (tramlines are out) */
   var T={line:[322,250,50,480,296,170],cross:[505,250,70,520,640,170],smash:[452,264,10,300,478,140],volley:[300,258,40,460,250,180],drop:[420,312,46,520,424,298]}[L.shot]||[505,250,70,520,640,170];
   var wide=(gb.count%2)===0,O2=wide?[572,242,600,150]:[436,204,446,150];
   var gw=L.gw?(L.gw==='you'?'GAME TO YOU!':'GAME TO THEM'):'',fin=L.end?(L.ga>L.gb?'YOU WIN '+L.ga+'-'+L.gb+'!':'THEY WIN '+L.gb+'-'+L.ga):'';
   if(ok){kf(b,[[0,{x:hx,y:hy,s:1.1}],[T[3],{x:T[0],y:T[1],s:.55,a:T[2],e:'lin'}],[T[3]+300,{x:T[4],y:T[5],s:.45,a:L.shot==='drop'?6:20,e:'out'}]],function(){show(b,false);});
    kf(sh,[[0,{x:416,y:456,s:1.1}],[T[3],{x:T[0],y:T[1]+4,s:.55,e:'lin'}],[T[3]+300,{x:T[4],y:T[5]+40,s:.4}]],function(){show(sh,false);});
    var od=L.shot==='line'||L.shot==='volley'?-1:1;kf(op,[[0,{x:440,y:214,s:.55}],[300,{x:440+70*od,y:214,s:.55,a:4}],[520,{x:440+(od>0?130:104)*od,y:216,s:.55,r:20*od}],[900,{x:440+(od>0?134:108)*od,y:218,s:.55,r:24*od}]]);
    if(L.s>=3)later(T[3]+120,function(){kf(me,[[0,{x:320,y:506}],[160,{x:320,y:482,e:'out'}],[320,{x:320,y:506,e:'in'}]]);});
    later(T[3],function(){var mk=el(P,'mk');if(mk){mk.setAttribute('transform','translate('+T[0]+' '+(T[1]+4)+')');show(mk,true);}ban(P,L.txt);cheer(P);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}
   else if(L.shot==='out'){kf(b,[[0,{x:416,y:372,s:1.1}],[560,{x:O2[0],y:O2[1],s:.5,a:80,e:'lin'}],[860,{x:O2[2],y:O2[3],s:.42,a:20,e:'out'}]]);kf(sh,[[0,{x:416,y:456,s:1.1}],[560,{x:O2[0],y:O2[1]+4,s:.5,e:'lin'}],[860,{x:O2[2],y:O2[3]+50,s:.4}]]);
    later(560,function(){var mk=el(P,'mk');if(mk){mk.setAttribute('transform','translate('+O2[0]+' '+(O2[1]+4)+')');show(mk,true);}});
    later(600,function(){ban(P,L.txt);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}
   else if(L.shot==='pass'){kf(b,[[0,{x:416,y:372,s:1.1}],[500,{x:250,y:520,s:1.3,e:'lin'}]]);kf(sh,[[0,{x:416,y:456,s:1.1}],[500,{x:250,y:540,s:1.3}]]);
    later(400,function(){ban(P,L.txt);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}
   else{kf(b,[[0,{x:416,y:372,s:1.1}],[300,{x:400,y:310,s:.8,a:40}],[560,{x:398,y:344,s:.8,e:'in'}],[700,{x:400,y:352,s:.8,a:8}]]);
    kf(sh,[[0,{x:416,y:456,s:1.1}],[300,{x:400,y:338,s:.8}],[560,{x:398,y:350,s:.8}]]);
    later(300,function(){kf(el(P,'net'),[[0,{x:0,y:0}],[80,{x:0,y:-5}],[180,{x:0,y:3}],[300,{x:0,y:0}]]);ban(P,L.txt);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}});}
});
function retroPlayer(P,shirt,shorts,sk){return El(0,4,34,8,'rgba(0,0,0,.18)')+Ln('M-10 -40 L-14 -4 M10 -40 L14 -4',sk,10)+R(-20,-6,14,7,'#fff',' rx="3"')+R(6,-6,14,7,'#fff',' rx="3"')+
 R(-18,-58,36,22,shorts,' rx="5"')+Pa('M-22 -104 Q0 -110 22 -104 L20 -54 H-20 Z',shirt)+Ln('M-20 -98 L-30 -70',sk,9)+
 G(P+'oprk','translate(22 -70)',Ln('M0 0 L12 -18',sk,9)+R(10,-22,5,16,'#3d3d3d')+El(14,-44,12,16,'none',st('#24423f',4)))+C(0,-118,15,sk)+R(-15,-126,30,6,'#fff')+Pa('M-15 -124 Q0 -140 15 -124',  '#5a3a1a');}
function retroMe(k,P){var sk=k.skin;return El(10,0,64,12,'rgba(0,0,0,.18)')+
 Ln('M-14 -84 L-26 -44 L-34 -6',sk,15)+Ln('M14 -84 L22 -44 L32 -6',sk,15)+Pa('M-46 -10 h24 v9 h-26z','#f2e8d5')+Pa('M24 -10 h24 l3 9 h-27z','#f2e8d5')+
 Pa('M-30 -118 H30 L34 -78 H-34 Z',k.shorts==='#ffffff'?'#24423f':k.shorts)+
 Pa('M-32 -200 Q0 -210 32 -200 L34 -116 H-34 Z',k.shirt)+Pa('M-32 -200 Q-20 -204 -10 -206 L-14 -116 H-34 Z','rgba(0,0,0,.12)')+
 Ln('M-30 -190 L-46 -150 L-30 -124',sk,13)+Ln('M30 -190 L46 -150 L56 -124',sk,13)+
 G(P+'rk','translate(56 -124) rotate(40)',R(-4,-4,8,34,'#3d3d3d',' rx="3"')+El(0,-34,22,30,'none',st('#24423f',6))+El(0,-34,17,25,'url(#'+P+'mesh)'))+
 R(-8,-216,16,18,sk)+C(0,-232,22,sk)+Pa('M-22 -234 Q-22 -256 0 -256 Q22 -256 22 -234 Q12 -240 0 -240 Q-12 -240 -22 -234Z',k.hair)+R(-23,-246,46,8,'#f2e8d5',' rx="3"');}

/* =====================================================================
   F1: pixel art, behind the car
   ===================================================================== */
var U=5;
function carRows(){return [
 '....MMMMMMMMMMMMMMMMMM',
 '....WWWWWWWWWWWWWWWWWW',
 '....kkkkkkkkkkkkkkkkkk',
 '....kk...........kkkkk',
 'kkkkkkkk........kMMMMM',
 'ktttttkk.......kMMMMMM',
 'ktkkkkkk......kMMMMWMM',
 'ktkkkkkkggggg.kMMMMWMM',
 'ktkkkkkkgddddkMmMMMWMM',
 'ktkkkkkkgddddkMmMMMWMM',
 'ktkkkkkkgggggkmmMMMMMM',
 'ktkkkkkk....kkmmmMMMMM',
 'ktkkkkkk...kddddkmmMMM',
 'ktkkkkkk...kddddkkkkkk',
 'ktkkkkkk...kkkkkkkdrrr',
 'ktkkkkkk.....kdddkkrrr',
 'ktkkkkkk.....kkkkkkkkk',
 'kkkkkkkk.....kdkdkdkdk',
 '.kkkkkk......kkkkkkkkk'];}
function carSprite(main,trim,u){return sprite(carRows(),{k:'#111111',t:'#3a3a3a',d:'#2b2b2b',g:'#777777',M:main,m:shade(main,-0.3),W:trim,r:'#ff4040'},u,0,0,true);}
function trackRows(phase,P){var s='';for(var gy=56;gy<104;gy++){var t=(gy-56)/48,hw=5+t*92,cx=80+Math.pow(1-t,2)*14,kw=0.8+t*9,seg=Math.floor(3/(t+0.06)+phase),y=gy*U;
  s+=R(0,y,W,U+0.4,seg%2?'#5aa83a':'#4f9a33');
  s+=R((cx-hw-kw)*U,y,kw*U,U+0.4,seg%2?'#e8433a':'#f4f4f4')+R((cx+hw)*U,y,kw*U,U+0.4,seg%2?'#e8433a':'#f4f4f4');
  s+=R((cx-hw)*U,y,hw*2*U,U+0.4,seg%2?'#686c72':'#61656b');
  if(seg%2)s+=R((cx-0.3-t*1.4)*U,y,(0.6+t*2.8)*U,U+0.4,'#e8e8e8');}
 return s;}
add('f1',{n:'F1',q:0.8,head:'Grand Prix!',st:'pix',dur:1900,race:1,rivals:3,
 draw:function(P,k,r){var s='',i;srand(3);
  var sky=['#4f9fe0','#5ca8e4','#6ab1e8','#79baec','#8ac4ef','#9ccdf2'];for(i=0;i<6;i++)s+=R(0,i*9*U,W,9*U+1,sky[i]);
  s+=G(P+'cl','',sprite(['...wwww....','.wwwwwwww..','wwwwwwwwwww'],{w:'#ffffff'},U,40,40)+sprite(['....www...','.wwwwwwww.','wwwwwwwwww'],{w:'#ffffff'},U,540,60));
  /* grandstands */
  function stand(x0,x1){var o=R(x0*U,34*U,(x1-x0)*U,2*U,'#8a8f96')+R(x0*U,36*U,(x1-x0)*U,18*U,'#6f757d');for(var y=37;y<53;y+=2)for(var x=x0+1;x<x1-1;x++)if(rnd()<.7)o+=R(x*U,y*U,U,U,pick(['#e53935','#ffd23f','#ffffff','#1e88e5','#ff8a65','#7e57c2','#43a047']));
   for(x=x0;x<x1;x+=6)o+=R(x*U,30*U,U,6*U,'#8a8f96');return o;}
  s+='<g id="'+P+'crowd">'+stand(0,46)+stand(114,160)+'</g>';
  s+=R(0,52*U,W,4*U,'#2e7d32')+sprite(['ggg.gggg.ggggg.ggg.gggg','gggggggggggggggggggggggg'],{g:'#2e7d32'},U,46*U,50*U);
  [[6,'#1e5bd8','#ffffff','#e53935'],[150,'#e53935','#ffffff','#1e5bd8']].forEach(function(f){s+=R(f[0]*U,20*U,U,14*U,'#cfd8dc')+R((f[0]+1)*U,20*U,2*U,4*U,f[1])+R((f[0]+3)*U,20*U,2*U,4*U,f[2])+R((f[0]+5)*U,20*U,2*U,4*U,f[3]);});
  s+=R(50*U,40*U,U,16*U,'#9aa0a6')+R(109*U,40*U,U,16*U,'#9aa0a6')+R(50*U,40*U,60*U,7*U,'#f4f4f4')+R(50*U,40*U,14*U,7*U,'#1e5bd8')+R(96*U,40*U,14*U,7*U,'#e53935');
  s+=Tx(80*U,45.6*U,'TT GP',22,'#e53935',"'Press Start 2P',monospace");
  s+=G(P+'trA','',trackRows(0,P))+G(P+'trB','',trackRows(1,P),' visibility="hidden"');
  s+=G(P+'fl','',(function(){var o='';for(var y=0;y<3;y++)for(var x=0;x<28;x++)o+=R(x*U*1.2,y*U*1.2,U*1.2,U*1.2,(x+y)%2?'#111':'#fff');return o;})(),' visibility="hidden"');
  s+='<g id="'+P+'cars">';
  var cols=[['#1e88e5','#ffffff'],['#ffc107','#1e5bd8'],['#43a047','#ffffff']];
  var L=[[0.8375,G(P+'me','translate(290 386)',carSprite(k.shirt,k.shirt2,5))]];
  for(i=0;i<3;i++){var d=r.rv[i]-r.me;L.push([f1Depth(d),G(P+'c'+i,f1Pose(d,i),carSprite(cols[i][0],cols[i][1],5),f1Depth(d)<1.08?'':' visibility="hidden"')]);}
  L.sort(function(a,b){return a[0]-b[0];});for(i=0;i<L.length;i++)s+=L[i][1];
  s+='</g>';
  s+=G(P+'sm','','',' visibility="hidden"');
  s+=G('','translate(16 14)',R(0,0,150,46,'#1d2b53')+R(4,4,142,38,'none',st('#fff',3))+'<text id="'+P+'hud" x="75" y="33" text-anchor="middle" font-size="20" fill="#ffec27" font-family="\'Press Start 2P\',monospace">P'+r.place+'/4</text>');
  s+=banner(P,'pix');return s;},
 idle:function(P,f,r){var a=el(P,'trA'),b=el(P,'trB');if(!a)return false;var ph=Math.floor(f/4)%2;show(a,ph===0);show(b,ph===1);
  var me=el(P,'me');if(me&&!me._busy)me.setAttribute('transform','translate(290 '+(386+(Math.floor(f/3)%2))+')');return true;},
 play:function(P,ok,r,a){var me=el(P,'me');me._busy=true;
  if(!ok){var sm=el(P,'sm');sm.innerHTML=sprite(['..gg..gg','.gggggggg','gggggggggg','.gggggg.gg'],{g:'#d0d0d0'},U,0,0);show(sm,true);
   anim(sm,{x:250,y:470},{x:180,y:420,s:1.6},700,0,function(){show(sm,false);});
   anim(me,{x:290,y:386,r:0},{x:300,y:386,r:3},90,0,function(){anim(me,{x:300,y:386,r:3},{x:282,y:386,r:-3},90,0,function(){anim(me,{x:282,y:386,r:-3},{x:290,y:386,r:0},90,0);});});}
  else anim(me,{x:290,y:386},{x:290,y:380},200,0,function(){anim(me,{x:290,y:380},{x:290,y:386},300,0);});
  raceRun(P,a,r,1400,function(P,s){f1Lay(P,s);},function(){me._busy=false;if(r.fin){var fl=el(P,'fl');fl.setAttribute('transform','translate(316 120)');show(fl,true);}
   var h=el(P,'hud');if(h)h.textContent='P'+r.place+'/4';ban(P,raceText(a,r,ok));if(r.fin||ok)cheer(P);});}
});
/* where a rival car sits when it is d questions ahead of you (negative = behind) */
var F1_LANE=[-0.62,0.62,-0.62];
function f1Depth(d){var t=0.8375-Math.max(-0.35,Math.min(1,d/0.8))*0.72;return t;}
function f1Pose(d,i){var t=f1Depth(d),yb=(56+48*t)*U,hw=(5+92*t)*U,cx=(80+Math.pow(Math.max(0,1-t),2)*14)*U,s=(5+92*t)/82;
 var x=cx+F1_LANE[i]*hw-110*s,y=yb-95*s;return 'translate('+n1(x)+' '+n1(y)+') scale('+s.toFixed(3)+')';}
function f1Lay(P,r){var g=el(P,'cars');if(!g)return;var list=[];for(var i=0;i<3;i++){var c=el(P,'c'+i),d=r.rv[i]-r.me;c.setAttribute('transform',f1Pose(d,i));show(c,f1Depth(d)<1.08);list.push([f1Depth(d),c]);}
 list.push([0.8375,el(P,'me')]);list.sort(function(a,b){return a[0]-b[0];});for(i=0;i<list.length;i++)g.appendChild(list[i][1]);
 var h=el(P,'hud');if(h)h.textContent='P'+r.place+'/4';}

/* =====================================================================
   GOLF: isometric pixel island
   ===================================================================== */
/* Golf is a real round: each answer is one shot. A hole of par p needs p-1 good shots, so all right = birdie.
   Each wrong answer is a shot into a bunker (or a missed putt). At par+2 shots you pick up and go to the next hole. */
var GPARS=[4,3,5,4,3,4,5,4,3];
var GHOLES=[[[2.5,9.5],[4,4],[9.5,2.5]],[[4,9],[6,6],[8.5,3.5]],[[10,10.2],[1.5,9],[3,2]],[[9.5,9.5],[9,4],[2.5,3]],[[8.5,9],[6.5,6.5],[3.5,4]],
 [[3,10],[9,8],[9,2.5]],[[2,10.5],[11,9],[8.5,2]],[[10,9],[3,8.5],[3.5,2.5]],[[6,10],[4,6],[6,2.5]]];
function golfCalc(oks){var holes=[],h=null,last=null,i;
 function nh(n){return {n:n,par:GPARS[n%9],str:0,good:0,last:null,done:false,pick:false};}
 h=nh(0);
 for(i=0;i<oks.length;i++){var ok=SH(oks[i]).ok;h.str++;if(ok)h.good++;h.last=ok;last=null;
  if(h.good>=h.par-1||h.str>=h.par+2){h.done=true;h.pick=h.good<h.par-1;holes.push(h);last=h;h=nh(h.n+1);}}
 var tot=0;holes.forEach(function(x){tot+=x.str-x.par;});
 return {holes:holes,cur:h,lastDone:last,total:tot,pause:!!last,over:holes.length>=4,count:oks.length};}
function gBez(L,t){var a=L[0],c=L[1],b=L[2],u=1-t;return {i:u*u*a[0]+2*u*t*c[0]+t*t*b[0],j:u*u*a[1]+2*u*t*c[1]+t*t*b[1]};}
function gPos(L,t,lat){var p=gBez(L,t),u=1-t,a=L[0],c=L[1],b=L[2],di=2*u*(c[0]-a[0])+2*t*(b[0]-c[0]),dj=2*u*(c[1]-a[1])+2*t*(b[1]-c[1]),m=Math.sqrt(di*di+dj*dj)||1;
 return {i:Math.max(.8,Math.min(11.2,p.i-dj/m*lat)),j:Math.max(.8,Math.min(11.2,p.j+di/m*lat))};}
function gSide(h,g){return (g+h.n)%2?-1:1;}
function gTk(h,k){var need=h.par-1;return k<=0?0:0.88*Math.min(k,need-1)/(need-1);}
/* where the ball lies for a hole state */
function golfLie(h){var L=GHOLES[h.n%9],need=h.par-1,g=Math.min(h.good,need-1),sd=gSide(h,g),t,lat=0,trap;
 if(h.last===false){if(g<need-1){t=gTk(h,g)+.55*(gTk(h,g+1)-gTk(h,g));lat=sd*1.9;trap='sand';}else{t=.97;lat=sd*.7;trap='putt';}}
 else{t=gTk(h,g);trap=g>=need-1?'green':g===0?'tee':'fair';}
 var p=gPos(L,t,lat),s=iso(p.i,p.j);return {x:s.x,y:s.y,trap:trap};}
function golfCup(h){var L=GHOLES[h.n%9];return iso(L[2][0],L[2][1]);}
function gToPar(v){return v===0?'E':(v>0?'+':'')+v;}
function gName(d){return d<=-2?'EAGLE!':d===-1?'BIRDIE!':d===0?'PAR!':d===1?'BOGEY':d===2?'DOUBLE BOGEY':'NEXT HOLE!';}
function iso(i,j){return {x:400+(i-j)*28,y:96+(i+j)*14};}
add('golf',{n:'Golf',q:0.66,head:'Tee off!',st:'pix',dur:2900,game:golfCalc,
 draw:function(P,k,gs){var s='',i,j,h=gs.cur,L=GHOLES[h.n%9],need=h.par-1;srand(9+h.n*13);
  var smp=[];for(i=0;i<=48;i++)smp.push(gBez(L,0.02+0.92*i/48));
  function dist(a,b){var m=99;for(var q=0;q<smp.length;q++){var di=smp[q].i-a,dj=smp[q].j-b,d=di*di+dj*dj;if(d<m)m=d;}return Math.sqrt(m);}
  s+=R(0,0,W,H,'#4b9db4');for(i=0;i<40;i++)s+=R(rnd()*W,rnd()*H,10,3,'#5aa9bf');
  var N=12,Lc=iso(0,N),Rr=iso(N,0),B=iso(N,N);
  s+=Pg(Lc.x+','+Lc.y+' '+B.x+','+B.y+' '+B.x+','+(B.y+44)+' '+Lc.x+','+(Lc.y+44),'#7a4a25')+Pg(B.x+','+B.y+' '+Rr.x+','+Rr.y+' '+Rr.x+','+(Rr.y+44)+' '+B.x+','+(B.y+44),'#93602f');
  for(i=0;i<70;i++){var u=rnd(),side=rnd()<.5,px=side?Lc.x+(B.x-Lc.x)*u:B.x+(Rr.x-B.x)*u,py=side?Lc.y+(B.y-Lc.y)*u:B.y+(Rr.y-B.y)*u;s+=R(px,py+10+rnd()*30,6,4,side?'#5e3519':'#7a4b20');}
  s+=Pg(Lc.x+','+Lc.y+' '+B.x+','+B.y+' '+B.x+','+(B.y+8)+' '+Lc.x+','+(Lc.y+8),'#3f7f2a')+Pg(B.x+','+B.y+' '+Rr.x+','+Rr.y+' '+Rr.x+','+(Rr.y+8)+' '+B.x+','+(B.y+8),'#4a8d32');
  for(i=0;i<N;i++)for(j=0;j<N;j++){var a=iso(i,j),b=iso(i+1,j),c=iso(i+1,j+1),d=iso(i,j+1),f=dist(i+.5,j+.5)<1.35;var col=f?((i+j)%2?'#7cc152':'#86c95b'):((i+j)%2?'#5b9e3c':'#63a843');
   s+=Pg(a.x+','+a.y+' '+b.x+','+b.y+' '+c.x+','+c.y+' '+d.x+','+d.y,col);}
  var gc=iso(L[2][0],L[2][1]),tee=iso(L[0][0],L[0][1]);s+=El(gc.x,gc.y,96,48,'#93d064')+El(gc.x,gc.y,80,40,'#a5db74')+El(tee.x,tee.y,40,20,'#93d064');
  /* ponds well away from the hole */
  function pond(i0,j0,w,hh){var o='',ii,jj;for(ii=i0;ii<i0+w;ii++)for(jj=j0;jj<j0+hh;jj++){if((ii===i0||ii===i0+w-1)&&(jj===j0||jj===j0+hh-1))continue;var a=iso(ii,jj),b=iso(ii+1,jj),c=iso(ii+1,jj+1),d=iso(ii,jj+1);o+=Pg(a.x+','+a.y+' '+b.x+','+b.y+' '+c.x+','+c.y+' '+d.x+','+d.y,'#4f9fd6');}
   for(ii=0;ii<8;ii++){var p=iso(i0+.6+rnd()*(w-1.2),j0+.6+rnd()*(hh-1.2));o+=R(p.x-8,p.y,16,3,'#8cc8ee');}return o;}
  var cand=[[1,1],[8,8],[1,8],[8,1],[4.5,4.5],[1,4.5],[8,4.5],[4.5,1],[4.5,8]],ponds=[];
  for(i=0;i<cand.length&&ponds.length<2;i++){var pc=cand[(i+h.n)%cand.length],okp=true;for(var ii=0;ii<3;ii++)for(var jj=0;jj<3;jj++)if(dist(pc[0]+ii+.5,pc[1]+jj+.5)<1.9)okp=false;if(okp){ponds.push(pc);s+=pond(pc[0],pc[1],3,3);}}
  /* a bunker where each wrong shot lands */
  for(i=0;i<need-1;i++){var bp=gPos(L,gTk(h,i)+.55*(gTk(h,i+1)-gTk(h,i)),gSide(h,i)*1.9),bs=iso(bp.i,bp.j);s+=El(bs.x,bs.y,30,13,'#e9d39a')+El(bs.x-3,bs.y-2,23,9,'#f2dfab');}
  /* trees */
  var trees=[];for(i=0;i<N;i++){trees.push([i+.5,.4]);trees.push([.4,i+.5]);if(i>5)trees.push([N-.5,i-.5]);if(i<6)trees.push([i+6.5,N-.5]);}
  for(i=0;i<14;i++)trees.push([1+rnd()*10,1+rnd()*10]);
  trees=trees.filter(function(t){if(dist(t[0],t[1])<(t[0]<1||t[1]<1||t[0]>11||t[1]>11?1.3:2.3))return false;for(var q=0;q<ponds.length;q++)if(t[0]>ponds[q][0]-.3&&t[0]<ponds[q][0]+3.3&&t[1]>ponds[q][1]-.3&&t[1]<ponds[q][1]+3.3)return false;return true;});
  trees.sort(function(a,b){return (a[0]+a[1])-(b[0]+b[1]);});
  trees.forEach(function(t,ix){var p=iso(t[0],t[1]);
   if(ix%3===0)s+=R(p.x-3,p.y-10,6,12,'#6b3f1e')+C(p.x,p.y-24,17,'#3f8f3a')+C(p.x-5,p.y-29,9,'#58a84e')+R(p.x+4,p.y-20,6,6,'#2f7a2e');
   else s+=R(p.x-3,p.y-8,6,10,'#6b3f1e')+Pg((p.x-18)+','+(p.y-8)+' '+(p.x+18)+','+(p.y-8)+' '+p.x+','+(p.y-34),'#2f7d3b')+Pg((p.x-14)+','+(p.y-24)+' '+(p.x+14)+','+(p.y-24)+' '+p.x+','+(p.y-48),'#3a9147')+Pg((p.x-9)+','+(p.y-38)+' '+(p.x+9)+','+(p.y-38)+' '+p.x+','+(p.y-58),'#46a253');});
  s+=El(gc.x,gc.y,6,3,'#1b1b1b')+G(P+'flag','',R(gc.x-1.5,gc.y-60,3,60,'#f4f4f4')+Pg((gc.x+1.5)+','+(gc.y-60)+' '+(gc.x+28)+','+(gc.y-52)+' '+(gc.x+1.5)+','+(gc.y-44),k.shirt));
  /* golfer stands beside the ball, facing so the shot goes towards the hole */
  var lie=golfLie(h),dir=gc.x>=lie.x-4?1:-1;
  s+=G(P+'gsh','translate(0 0)',El(0,0,5,2.5,'rgba(0,0,0,.3)'),' visibility="hidden"');
  s+=G(P+'gf','translate('+n1(lie.x-36*dir)+' '+n1(lie.y+4)+')',G('',dir<0?'scale(-1 1)':'',golferPix(k,P)));
  s+=G(P+'ball','translate('+n1(lie.x)+' '+n1(lie.y)+')',R(-4,-4,8,8,'#ffffff')+R(-4,2,8,2,'#cfcfcf'));
  for(i=0;i<5;i++)s+=G(P+'dr'+i,'',R(-3,-3,6,6,'#f2dfab'),' visibility="hidden"');
  s+=G(P+'spl','translate(0 0)',El(0,0,12,5,'none',st('#f2dfab',3))+El(0,0,22,9,'none',st('#e9d39a',2)),' visibility="hidden"');
  /* HUD: hole, par, shot and a scorecard for this nine */
  var PF='\'Press Start 2P\',monospace';
  s+=G('','translate(10 10)',R(0,0,250,84,'#1d2b53')+R(4,4,242,76,'none',st('#fff',3))+Tx(125,38,'HOLE '+(h.n+1)+' PAR '+h.par,16,'#ffec27',PF)+Tx(125,68,'SHOT '+(h.str+1)+'  '+gToPar(gs.total),15,'#ffffff',PF));
  var blk=Math.floor(h.n/9)*9,cs=R(0,0,318,96,'#1d2b53')+R(4,4,310,88,'none',st('#fff',3))+Tx(28,58,'PAR',10,'#c2c3c7',PF)+Tx(28,82,'YOU',10,'#c2c3c7',PF);
  for(i=0;i<9;i++){var hn=blk+i,x=70+i*28,done=gs.holes[hn],col='#ffffff';cs+=Tx(x,30,String(hn+1),11,hn===h.n?'#ffec27':'#8a8fa8',PF)+Tx(x,58,String(GPARS[hn%9]),12,'#c2c3c7',PF);
   if(done){var dd=done.str-done.par;col=dd<0?'#ff5c5c':dd===0?'#ffffff':'#6fb8ff';cs+=Tx(x,84,String(done.str),12,col,PF);}}
  s+=G('','translate(472 10)',cs);
  s+=banner(P,'pix');return s;},
 idle:function(P,f){var fl=el(P,'flag');if(!fl)return false;if(!fl._busy){var r=fl.getElementsByTagName('rect')[0],x=+r.getAttribute('x'),y=+r.getAttribute('y')+8;fl.setAttribute('transform','translate('+n1(x)+' '+n1(y)+') skewY('+n1(Math.sin(f/9)*5)+') translate('+n1(-x)+' '+n1(-y)+')');}return true;},
 play:function(P,ok,gb,ga){var h=ga.cur,b=el(P,'ball'),sh=el(P,'gsh'),gf=el(P,'gf'),A=golfLie(h),cup=golfCup(h),need=h.par-1,done=gb.lastDone,
  putt=A.trap==='green'||A.trap==='putt',dir=cup.x>=A.x-4?1:-1,gx=A.x-36*dir,gy=A.y+4,club=el(P,'club'),Bp,txt,mode;
  if(done&&!done.pick){Bp=cup;mode='hole';txt=gName(done.str-done.par);}
  else{var nh={n:h.n,par:h.par,str:h.str+1,good:h.good+(ok?1:0),last:ok};Bp=golfLie(nh);mode=ok?'good':(Bp.trap==='putt'?'lip':'sand');
   txt=done?'NEXT HOLE!':ok?(nh.good>=need-1?'ON THE GREEN!':'GREAT SHOT!'):(mode==='lip'?'JUST MISSED!':A.trap==='sand'?'STILL IN THE SAND!':'IN THE BUNKER!');}
  /* swing: club swings back away from the hole, through the ball, and holds the finish */
  var back=putt?18:150,thru=putt?-60:-200,T=putt?560:680;
  kf(club,[[0,{x:12,y:-36,r:-25}],[putt?380:480,{x:12,y:-36,r:back,e:'out'}],[putt?440:600,{x:12,y:-36,r:back+(putt?0:5)}],[T,{x:12,y:-36,r:-25,e:'in'}],[T+(putt?200:220),{x:12,y:-36,r:thru,e:'out'}],[1700,{x:12,y:-36,r:thru}],[2100,{x:12,y:-36,r:-25}]]);
  if(!putt)kf(gf,[[0,{x:gx,y:gy,r:0}],[480,{x:gx,y:gy,r:-4*dir}],[700,{x:gx,y:gy,r:2*dir}],[900,{x:gx,y:gy,r:6*dir}],[1700,{x:gx,y:gy,r:6*dir}],[2100,{x:gx,y:gy,r:0}]]);
  later(T,function(){
   if(putt||mode==='hole'&&putt){var to=mode==='hole'?cup:Bp;
    kf(b,[[0,{x:A.x,y:A.y,s:1}],[800,{x:to.x,y:to.y,s:1,e:'out'}]],function(){
     if(mode==='hole'){kf(b,[[0,{x:cup.x,y:cup.y,s:1}],[160,{x:cup.x,y:cup.y+2,s:.3,e:'in'}]],function(){show(b,false);});flagHop(P);}ban(P,txt);});return;}
   var dx=Bp.x-A.x,dy=Bp.y-A.y,dd=Math.sqrt(dx*dx+dy*dy),arc=Math.min(190,40+dd*.55),land=mode==='good'?.88:1,lx=A.x+dx*land,ly=A.y+dy*land;
   show(sh,true);kf(sh,[[0,{x:A.x,y:A.y+3,s:1}],[1000,{x:lx,y:ly+3,s:1,e:'lin'}]]);
   kf(b,[[0,{x:A.x,y:A.y,s:1}],[1000,{x:lx,y:ly,s:1,a:arc,e:'lin'}]],function(){
    if(mode==='sand'){show(sh,false);var sp=el(P,'spl');show(sp,true);kf(sp,[[0,{x:Bp.x,y:Bp.y,s:.4}],[500,{x:Bp.x,y:Bp.y,s:1.5,e:'out'}]],function(){show(sp,false);});
     for(var i=0;i<5;i++){var d=el(P,'dr'+i);show(d,true);kf(d,[[0,{x:Bp.x,y:Bp.y}],[420,{x:Bp.x+(i-2)*12,y:Bp.y+2,a:26,e:'lin'}]],(function(d){return function(){show(d,false);};})(d));}
     ban(P,txt);return;}
    if(mode==='hole'){kf(sh,[[0,{x:lx,y:ly+3}],[500,{x:cup.x,y:cup.y+3,s:.3,e:'out'}]]);
     kf(b,[[0,{x:lx,y:ly}],[220,{x:lx+(cup.x-lx)*.5,y:ly+(cup.y-ly)*.5,a:10}],[500,{x:cup.x,y:cup.y,s:.3,e:'out'}]],function(){show(b,false);show(sh,false);flagHop(P);});ban(P,txt);return;}
    kf(sh,[[0,{x:lx,y:ly+3}],[500,{x:Bp.x,y:Bp.y+3,e:'out'}]]);
    kf(b,[[0,{x:lx,y:ly}],[220,{x:lx+(Bp.x-lx)*.6,y:ly+(Bp.y-ly)*.6,a:12}],[500,{x:Bp.x,y:Bp.y,e:'out'}]],function(){show(sh,false);ban(P,txt);});});});}
});
function flagHop(P){var fl=el(P,'flag');if(!fl)return;fl._busy=true;kf(fl,[[0,{x:0,y:0}],[150,{x:0,y:-8}],[300,{x:0,y:0}]],function(){fl._busy=false;});}
function golferPix(k,P){var u=5.5;return sprite(['...hhhh...','..hhhhhh..','...ssss...','...ssss...','..SSSSSS..','.SSSSSSSS.','.SSSSSSSS.','.sSSSSSSs.','..SSSSSS..','..pppppp..','..ppp.ppp.','..pp...pp.','..pp...pp.','..bb...bb.'],{h:k.hair,s:k.skin,S:k.shirt,p:'#555b66',b:'#222'},u,-27,-77)+
 G(P+'club','translate(12 -36) rotate(-25)',R(-2,0,4,50,'#bdbdbd')+R(-7,48,14,7,'#8d8d8d'));}
function golfCard(gs){var hs=gs.holes.slice();if(gs.cur.str>0)hs.push(gs.cur);if(!hs.length)return '';
 var td='padding:4px 6px;border:1px solid #c9d6c9;text-align:center;min-width:28px',h='',i,b;
 for(b=0;b<hs.length;b+=9){var part=hs.slice(b,b+9),r1='<tr><th style="'+td+'">Hole</th>',r2='<tr><th style="'+td+'">Par</th>',r3='<tr><th style="'+td+'">You</th>';
  part.forEach(function(x){var d=x.str-x.par,c=!x.done?'#888':d<0?'#d32f2f':d===0?'#17301f':'#1565c0';r1+='<td style="'+td+'">'+(x.n+1)+'</td>';r2+='<td style="'+td+'">'+x.par+'</td>';
   r3+='<td style="'+td+';color:'+c+';font-weight:700">'+(x.done&&d<0?'<span style="border:2px solid #d32f2f;border-radius:50%;padding:0 6px">'+x.str+'</span>':x.done?x.str:'…')+'</td>';});
  h+='<table style="border-collapse:collapse;margin:6px auto;background:#fff;font-size:17px">'+r1+'</tr>'+r2+'</tr>'+r3+'</tr></table>';}
 var bird=0,par=0;gs.holes.forEach(function(x){if(x.str<x.par)bird++;else if(x.str===x.par)par++;});
 return '<p style="font-size:20px;margin:6px 0">Golf scorecard: <b>'+gToPar(gs.total)+'</b> after '+gs.holes.length+' hole'+(gs.holes.length===1?'':'s')+(bird?', '+bird+' birdie'+(bird>1?'s':''):'')+'</p>'+h;}

/* =====================================================================
   ARCHERY: soft cartoon, first person
   ===================================================================== */
add('archery',{n:'Archery',q:0.88,head:'Aim for gold!',st:'ribbon',dur:2400,game:archCalc,len:10,card:archCard,
 draw:function(P,k,gs){var s='';srand(21);
  s+='<defs><linearGradient id="'+P+'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0ee"/><stop offset="1" stop-color="#e4f3fa"/></linearGradient>'+
  '<linearGradient id="'+P+'mdw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5dd7f"/><stop offset="1" stop-color="#8cc157"/></linearGradient></defs>';
  s+=R(0,0,W,340,'url(#'+P+'sky)');
  [[110,70,1],[660,60,1.1],[470,150,.7]].forEach(function(c){s+=G('','translate('+c[0]+' '+c[1]+') scale('+c[2]+')',El(0,12,74,16,'#fff')+C(-26,2,22,'#fff')+C(8,-8,30,'#fff')+C(40,4,20,'#fff'),' opacity=".9"');});
  s+=Pa('M0 300 Q140 240 300 280 Q470 230 620 270 Q720 250 800 270 V360 H0Z','#c4e3b4')+Pa('M0 320 Q200 280 420 312 Q600 290 800 306 V360 H0Z','#a7d397');
  function pine(x,y,sc){return G('','translate('+x+' '+y+') scale('+sc+')',R(-6,-10,12,26,'#7b5134')+Pg('-44,0 44,0 0,-60','#4c9a5e')+Pg('-36,-34 36,-34 0,-90','#5aab6b')+Pg('-26,-64 26,-64 0,-116','#67b877'));}
  function oak(x,y,sc){return G('','translate('+x+' '+y+') scale('+sc+')',Pa('M-12 0 L-8 -90 Q-30 -110 -40 -120 L-30 -124 L-4 -104 L4 -130 L12 -128 L8 -96 Q24 -110 36 -116 L40 -110 Q20 -96 12 -84 L14 0Z','#8b5a3c')+C(-50,-150,46,'#5daa4f')+C(10,-176,56,'#6dba5d')+C(58,-140,42,'#5daa4f')+C(-14,-128,40,'#78c468')+C(30,-196,26,'#86cf74'));}
  s+=pine(200,330,.9)+pine(610,330,.95)+oak(70,350,1.2)+oak(760,350,1.15);
  s+=Pa('M0 360 Q200 330 400 340 Q600 330 800 352 V520 H0Z','url(#'+P+'mdw)');
  for(var i=0;i<16;i++){var gx=rnd()*800,gy=380+rnd()*130;s+=Ln('M'+n1(gx)+' '+n1(gy)+' l-6 -12 M'+n1(gx)+' '+n1(gy)+' l0 -15 M'+n1(gx)+' '+n1(gy)+' l6 -12','#7cb046',2.5);}
  /* target */
  s+=El(400,388,130,18,'rgba(60,90,40,.25)')+Ln('M330 330 L300 388 M470 330 L500 388','#a06a3a',14)+R(394,110,12,30,'#a06a3a')+Ln('M400 330 V378','#a06a3a',12);
  var rings=[[126,'#f4f4ef'],[100,'#2d4059'],[76,'#4aa3d8'],[52,'#e5533d'],[28,'#ffd23f']],tg='';rings.forEach(function(r){tg+=C(400,246,r[0],r[1],st('#3a3a3a',2.5));});
  tg+=Ln('M400 226 V266 M380 246 H420','#2d4059',3)+C(400,246,10,'none',st('#2d4059',3))+'<g id="'+P+'hits">'+archArrows(gs)+'</g>';
  s+=G(P+'tgt','',tg);
  s+=G(P+'fly','translate(400 440)',Ln('M0 0 V40','#9c6a36',5)+Pg('-5,0 5,0 0,-12','#9aa4ad'),' visibility="hidden"');
  /* bow */
  s+=G(P+'bow','translate(0 0)','<path id="'+P+'str" d="M30 520 L400 448 L770 520" fill="none" stroke="#555" stroke-width="2"/>'+
   Pa('M20 512 Q60 470 200 470 Q330 470 380 452 L420 452 Q470 470 600 470 Q740 470 780 512 L770 520 Q730 486 600 484 Q470 484 420 468 L380 468 Q330 484 200 484 Q70 486 30 520Z','#a8682f',st('#6e3f18',3))+
   Pa('M60 498 Q120 476 200 474','none',st('#d79a5c',3))+R(380,448,40,24,'#6e3f18',' rx="5"')+Ln('M386 450 V470 M394 450 V470 M402 450 V470 M410 450 V470','#4e2a0e',2))+
  G(P+'arw','translate(0 0)',R(395,410,10,130,'#c48a4c')+Pg('400,392 412,416 388,416','#a9b4bd',st('#6f7b84',2))+Pa('M395 500 L380 530 L395 520Z','#f2e6cf')+Pa('M405 500 L420 530 L405 520Z','#f2e6cf'));
  s+=archHud(gs);
  s+=banner(P,'ribbon');return s;},
 idle:function(P,f){var bw=el(P,'bow');if(!bw)return false;if(!bw._busy){var y=Math.sin(f/30)*3,x=Math.sin(f/47)*4;bw.setAttribute('transform','translate('+n1(x)+' '+n1(y)+')');el(P,'arw').setAttribute('transform','translate('+n1(x)+' '+n1(y)+')');}return true;},
 play:function(P,ok,gb){var L=gb.last,a=el(P,'arw'),f=el(P,'fly'),bw=el(P,'bow'),str=el(P,'str'),ang=L.ang*Math.PI/180,hx=400+Math.cos(ang)*L.rad,hy=246+Math.sin(ang)*L.rad;bw._busy=true;if(gb.cur.t.length===1)el(P,'hits').innerHTML='';
  /* draw the string back slowly, hold and steady the aim */
  tick(560,function(p){var q=p*(2-p),pull=q*40;a.setAttribute('transform','translate(0 '+n1(pull)+')');bw.setAttribute('transform','translate(0 '+n1(q*4)+')');str.setAttribute('d','M30 520 L400 '+n1(448+pull)+' L770 520');},function(){
   tick(260,function(p){var w=Math.sin(p*Math.PI*3)*2*(1-p);a.setAttribute('transform','translate('+n1(w)+' 40)');bw.setAttribute('transform','translate('+n1(w)+' 4)');},function(){
    /* release: the string snaps forward and wobbles, the arrow flies and shrinks */
    show(a,false);show(f,true);
    tick(360,function(p){var y=448+40*Math.cos(p*Math.PI*4)*(1-p);str.setAttribute('d','M30 520 L400 '+n1(y)+' L770 520');bw.setAttribute('transform','translate(0 '+n1(4*(1-p))+')');});
    kf(f,[[0,{x:400,y:430,s:2.4,r:0}],[150,{x:400+(hx-400)*0.5,y:430+(hy-430)*0.5,s:.9,r:4,a:22,e:'out'}],[380,{x:hx,y:hy,s:.4,r:-2,a:10}]],function(){show(f,false);
     var h=el(P,'hits');if(h)h.innerHTML+=G(P+'stuck','translate('+n1(hx)+' '+n1(hy)+')',C(0,0,4,'#3d2b14')+Ln('M0 0 L10 14','#9c6a36',4)+Pa('M8 12 L18 14 L14 22Z','#f2e6cf'));
     kf(el(P,'tgt'),[[0,{x:0,y:0}],[60,{x:0,y:-4}],[160,{x:0,y:2}],[260,{x:0,y:0}]]);
     var sk=el(P,'stuck');tick(500,function(p){sk.setAttribute('transform','translate('+n1(hx)+' '+n1(hy)+') rotate('+n1(Math.sin(p*Math.PI*8)*10*(1-p))+')');});
     ban(P,L.txt);if(L.pts>=9)cheer(P);endBan(P,gb,'SCORE: '+gb.cur.total+'!',1100);later(700,function(){a.setAttribute('transform','translate(0 0)');show(a,true);bw._busy=false;});});});});}
});

/* =====================================================================
   HOCKEY: isometric flat vector
   ===================================================================== */
function hp(i,j){return {x:300+(i-j)*40,y:30+(i+j)*20};}
function hpts(list){return list.map(function(q){var p=hp(q[0],q[1]);return n1(p.x)+','+n1(p.y);}).join(' ');}
add('hockey',{n:'Hockey',q:0.86,head:'Shoot!',st:'navy',dur:2200,game:hockCalc,len:10,card:hockCard,
 draw:function(P,k,gs){var s='',i;
  s+='<defs><pattern id="'+P+'hn" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0 H7 M0 0 V7" stroke="#fff" stroke-width="1.1" opacity=".8"/></pattern></defs>';
  s+=R(0,0,W,H,'#244a70');
  s+=Pg(hpts([[-2,-2],[17,-2],[17,12],[-2,12]]),'#2c5a85')+Pg(hpts([[-1,-1],[16,-1],[16,11],[-1,11]]),'#3a8f4e');
  s+=Pg(hpts([[0,0],[15,0],[15,10],[0,10]]),'#5aa654');
  for(i=0;i<15;i+=2)s+=Pg(hpts([[i,0],[i+1,0],[i+1,10],[i,10]]),'#62ad5b');
  s+=Ln('M'+hpts([[0,0],[15,0],[15,10],[0,10],[0,0]]).replace(/ /g,' L'),'#e8f3e6',3);
  s+=Ln('M'+hpts([[7.5,0],[7.5,10]]).replace(' ',' L'),'#e8f3e6',3);
  var cir='';for(i=0;i<=24;i++){var a=Math.PI/2+i/24*Math.PI,ci=15+Math.cos(a)*4.5,cj=5+Math.sin(a)*4.5;var p=hp(ci,cj);cir+=(i?' L':'M')+n1(p.x)+' '+n1(p.y);}
  s+=Ln(cir,'#e8f3e6',3);var sp=hp(11.6,5);s+=El(sp.x,sp.y,6,3,'#e8f3e6');
  /* goal on the far end line */
  var g1=hp(15,4),g2=hp(15,6),b1=hp(16,4),b2=hp(16,6);
  s+='<g id="'+P+'hnet">'+Pg(n1(g1.x)+','+n1(g1.y-46)+' '+n1(b1.x)+','+n1(b1.y-40)+' '+n1(b2.x)+','+n1(b2.y-40)+' '+n1(g2.x)+','+n1(g2.y-46),'url(#'+P+'hn)');
  s+=Pg(n1(b1.x)+','+n1(b1.y-40)+' '+n1(b2.x)+','+n1(b2.y-40)+' '+n1(b2.x)+','+n1(b2.y)+' '+n1(b1.x)+','+n1(b1.y),'url(#'+P+'hn)');
  s+=Pg(n1(b1.x)+','+n1(b1.y-12)+' '+n1(b2.x)+','+n1(b2.y-12)+' '+n1(b2.x)+','+n1(b2.y)+' '+n1(b1.x)+','+n1(b1.y),'#2f5f9e');
  s+=Pg(n1(g1.x)+','+n1(g1.y-46)+' '+n1(b1.x)+','+n1(b1.y-40)+' '+n1(b1.x)+','+n1(b1.y)+' '+n1(g1.x)+','+n1(g1.y),'url(#'+P+'hn)')+'</g>';
  s+=Ln('M'+n1(g1.x)+' '+n1(g1.y)+' V'+n1(g1.y-46)+' L'+n1(g2.x)+' '+n1(g2.y-46)+' V'+n1(g2.y),'#ffffff',5)+C(b2.x+4,b2.y-4,6,'#33475b');
  var me=hp(8.6,7.2),df=hp(11.4,4.6);
  s+=G(P+'df','translate('+n1(df.x)+' '+n1(df.y)+')',hockeyPlayer('#1f2f55','#1f2f55','#1f2f55','#e0a878','#3a2a1a',P+'dstk',true));
  s+=G(P+'me','translate('+n1(me.x)+' '+n1(me.y)+')',hockeyPlayer(k.shirt,k.shorts==='#ffffff'?shade(k.shirt,-0.2):k.shorts,k.socks,k.skin,k.hair,P+'stk',false));
  var gk=hp(14.7,5);s+=G(P+'gk','translate('+n1(gk.x)+' '+n1(gk.y)+')',hockeyKeeper());
  s+=G(P+'ball','translate('+n1(me.x+44)+' '+n1(me.y+4)+')',C(0,0,6,'#ffffff',st('#9fb3c8',1)));
  s+=hockHud(gs);
  s+=banner(P,'navy');return s;},
 idle:function(P,f){var m=el(P,'me');if(!m)return false;if(!m._busy){var me=hp(8.6,7.2),df=hp(11.4,4.6),d=el(P,'df');m.setAttribute('transform','translate('+n1(me.x)+' '+n1(me.y-Math.abs(Math.sin(f/12))*3)+')');d.setAttribute('transform','translate('+n1(df.x+Math.sin(f/20)*8)+' '+n1(df.y+Math.sin(f/20)*4)+')');}return true;},
 play:function(P,ok,gb){var L=gb.last,me=hp(8.6,7.2),df=hp(11.4,4.6),gl=hp(15.4,5.2),b=el(P,'ball'),m=el(P,'me'),d=el(P,'df'),stk=el(P,'stk'),m2=hp(10.2,6.5),dd=hp(12,5.4);m._busy=true;
  /* dribble in with little taps of the ball */
  kf(m,[[0,{x:me.x,y:me.y}],[170,{x:me.x+(m2.x-me.x)*.33,y:me.y+(m2.y-me.y)*.33,a:6}],[340,{x:me.x+(m2.x-me.x)*.66,y:me.y+(m2.y-me.y)*.66,a:6}],[520,{x:m2.x,y:m2.y,a:6}]]);
  kf(b,[[0,{x:me.x+44,y:me.y+4}],[100,{x:me.x+(m2.x-me.x)*.33+54,y:me.y+(m2.y-me.y)*.33+2}],[270,{x:me.x+(m2.x-me.x)*.66+54,y:me.y+(m2.y-me.y)*.66+2}],[520,{x:m2.x+46,y:m2.y+4}]]);
  kf(stk,[[0,{x:20,y:-60,r:0}],[90,{x:20,y:-60,r:12}],[180,{x:20,y:-60,r:0}],[260,{x:20,y:-60,r:12}],[350,{x:20,y:-60,r:0}],[520,{x:20,y:-60,r:-10}],[700,{x:20,y:-60,r:-70,e:'out'}],[790,{x:20,y:-60,r:40,e:'in'}],[1200,{x:20,y:-60,r:20}],[1500,{x:20,y:-60,r:0}]]);
  kf(d,[[0,{x:df.x,y:df.y}],[600,{x:dd.x,y:dd.y}]]);
  later(780,function(){var x0=m2.x+46,y0=m2.y+4,gk=el(P,'gk'),g0=hp(14.7,5);
   /* beaten keeper goes the wrong way; on a save they get a pad to it */
   if(ok){var w=gb.count%2?1:-1,g1=hp(14.7,5+w*0.8);kf(gk,[[0,{x:g0.x,y:g0.y,r:0}],[120,{x:g0.x,y:g0.y+2}],[360,{x:g1.x,y:g1.y,r:-w*62,a:10,e:'out'}],[700,{x:g1.x-w*4,y:g1.y+4,r:-w*72}]]);}
   else if(L.miss==='save'){kf(gk,[[0,{x:g0.x,y:g0.y,r:0}],[260,{x:g0.x-12,y:g0.y+4,r:-24,e:'out'}],[700,{x:g0.x-10,y:g0.y+4,r:-20}],[1000,{x:g0.x,y:g0.y,r:0}]]);
    kf(b,[[0,{x:x0,y:y0}],[300,{x:g0.x-22,y:g0.y-6,e:'lin'}],[760,{x:g0.x-190,y:g0.y+74,a:16,e:'out'}]]);later(300,function(){ban(P,L.txt);endBan(P,gb,'GOALS: '+gb.cur.total+'!',1000);});return;}
   if(ok){var gy={top:-36,low:-6,deflect:-16,post:-22}[L.shot],pst=hp(15,4),fr=L.shot==='post'?[[0,{x:x0,y:y0}],[300,{x:pst.x+4,y:pst.y-22,e:'out'}],[460,{x:gl.x-10,y:gl.y+gy}]]:L.shot==='deflect'?[[0,{x:x0,y:y0}],[220,{x:dd.x+40,y:dd.y-4}],[440,{x:gl.x-10,y:gl.y+gy,e:'out'}]]:[[0,{x:x0,y:y0}],[L.shot==='top'?300:380,{x:gl.x-10,y:gl.y+gy,a:L.shot==='top'?20:0,e:'out'}]];
    kf(b,fr,function(){kf(el(P,'hnet'),[[0,{x:0,y:0}],[80,{x:5,y:-2}],[200,{x:-2,y:1}],[320,{x:0,y:0}]]);ban(P,L.txt);cheer(P);endBan(P,gb,'GOALS: '+gb.cur.total+'!',1000);});
    kf(d,[[0,{x:dd.x,y:dd.y,r:0}],[260,{x:dd.x+10,y:dd.y+14,r:-28,e:'out'}],[700,{x:dd.x+12,y:dd.y+16,r:-30}]]);
    kf(m,[[0,{x:m2.x,y:m2.y}],[300,{x:m2.x,y:m2.y-26,e:'out'}],[500,{x:m2.x,y:m2.y,e:'in'}]]);}
   else if(L.miss==='wide'){var wp=hp(15.4,3.2);kf(b,[[0,{x:x0,y:y0}],[380,{x:wp.x+10,y:wp.y-6,e:'out'}],[700,{x:wp.x+60,y:wp.y-30}]],function(){ban(P,L.txt);endBan(P,gb,'GOALS: '+gb.cur.total+'!',1000);});}
   else if(L.miss==='block'){kf(b,[[0,{x:x0,y:y0}],[200,{x:dd.x+20,y:dd.y-4,e:'lin'}],[560,{x:dd.x-120,y:dd.y+60,e:'out'}]],function(){ban(P,L.txt);endBan(P,gb,'GOALS: '+gb.cur.total+'!',1000);});kf(d,[[0,{x:dd.x,y:dd.y}],[200,{x:dd.x+4,y:dd.y+2}],[400,{x:dd.x,y:dd.y}]]);}
   else{var mid={x:dd.x+28,y:dd.y+6};kf(b,[[0,{x:x0,y:y0}],[200,{x:mid.x,y:mid.y,e:'lin'}]],function(){
     kf(d,[[0,{x:dd.x,y:dd.y}],[700,{x:dd.x-260,y:dd.y-80}]]);kf(b,[[0,{x:mid.x,y:mid.y}],[700,{x:mid.x-300,y:mid.y-86}]]);ban(P,L.txt);endBan(P,gb,'GOALS: '+gb.cur.total+'!',1000);});}});}
});
/* goalkeeper in pads, kickers and helmet */
function hockeyKeeper(){var O='#22313f';return El(0,1,20,6,'rgba(0,0,0,.2)')+R(-12,-20,10,20,'#ffd23f',' rx="3"'+st(O,1.5))+R(2,-20,10,20,'#ffd23f',' rx="3"'+st(O,1.5))+Pa('M-13 -44 Q0 -50 13 -44 L12 -18 H-12 Z','#ff7043',st(O,1.5))+
 Ln('M-12 -40 L-22 -28','#ff7043',7)+Ln('M12 -40 L22 -28','#ff7043',7)+R(-29,-34,11,14,'#ffd23f',' rx="3"'+st(O,1.5))+R(18,-34,11,14,'#ffd23f',' rx="3"'+st(O,1.5))+C(0,-54,9,'#33475b',st(O,1.5))+Ln('M-6 -54 H6 M-6 -50 H6','#cfd8dc',1.5);}
function hockeyPlayer(shirt,shorts,socks,sk,hair,stkId,facing){var f=facing?-1:1;
 return El(0,0,40,10,'rgba(0,0,0,.2)')+
 Ln('M-6 -44 L-16 -22 L-24 -4',sk,9)+Ln('M8 -44 L14 -22 L22 -2',sk,9)+Ln('M-16 -24 L-24 -4',socks,10)+Ln('M14 -22 L22 -2',socks,10)+Pa('M-32 -6 h12 v6 h-14z','#222')+Pa('M18 -4 h12 l2 6 h-14z','#222')+
 Pa('M-14 -62 H16 L18 -40 H-16 Z',shorts)+
 Pa('M-16 -104 Q0 -110 18 -104 L20 -60 H-16 Z',shirt)+Pa('M4 -106 Q12 -106 18 -104 L20 -60 H8Z','rgba(0,0,0,.12)')+
 Ln('M-14 -98 L-4 -76 L16 -62',sk,8)+Ln('M16 -98 L22 -74 L20 -62',sk,8)+
 G(stkId,'translate(20 -60)',Ln('M0 0 L'+(f*30)+' 52','#2b2b2b',6)+Ln('M'+(f*16)+' 28 L'+(f*22)+' 38','#ffd23f',6)+Pa('M'+(f*30)+' 52 q'+(f*14)+' 6 '+(f*6)+' 14 l'+(-f*8)+' -4z','#2b2b2b'))+
 R(-5,-118,10,10,sk)+C(0,-126,12,sk)+Pa('M-12 -128 Q-12 -142 0 -142 Q12 -142 12 -128 Q6 -134 0 -133 Q-6 -134 -12 -128Z',hair);}

/* =====================================================================
   SWIMMING: bold outline cartoon, side view. A whole round is one race.
   ===================================================================== */
var SW_Y=[217,367,442],SW_C=[['#ef6c8b','#a86b3c'],['#ffd23f','#f8d5b8'],['#26c6da','#6b4226']],SW_ME=292,SW_S=0.95;
function swX(u,r){return 70+u/r.n*600+(u-r.k)*34;}
/* side-on freestyle swimmer facing right; arms, legs and splashes are animated by swimPose */
function swimmer(id,cap,sk,O){return G(id+'wk','',El(-150,4,34,5,'#ffffff',' opacity=".5"')+El(-190,4,22,4,'#ffffff',' opacity=".35"'))+
 G(id+'bd','',
  G(id+'lg','',Ln('M-92 4 L-126 0',O,11)+Ln('M-92 4 L-126 0',sk,6)+Ln('M-92 8 L-126 14',O,11)+Ln('M-92 8 L-126 14',sk,6))+
  Pa('M-96 2 Q-60 -12 -20 -9 Q12 -7 30 -1 L30 12 Q-10 15 -60 13 Q-84 11 -96 9Z',sk,st(O,3))+
  Pa('M-44 -9 Q-24 -11 -10 -8 L-10 12 Q-26 14 -44 12Z','#1b3a52',st(O,3))+
  '<path id="'+id+'a2" d="M14 0 L40 20 L66 28" fill="none" stroke="'+O+'" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>'+
  G(id+'hd','',C(40,-6,17,sk,st(O,3))+Pa('M24 -10 Q26 -28 42 -26 Q56 -24 57 -10Z',cap,st(O,3))+R(38,-12,18,8,'#22313f',' rx="4"')+C(52,-8,3,'#9be7ff'))+
  /* waterline: the lower half sits under a sheet of water */
  R(-130,6,200,22,'#3aa6da',' opacity=".55"')+
  '<path id="'+id+'a1" d="M14 0 L20 -30 L46 -44" fill="none" stroke="'+O+'" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<path id="'+id+'a1s" d="M14 0 L20 -30 L46 -44" fill="none" stroke="'+sk+'" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')+
 G(id+'sp','',C(-128,-4,7,'#ffffff')+C(-136,6,5,'#ffffff')+C(-120,-10,4,'#ffffff'))+
 G(id+'bw','',Pa('M58 4 q10 -10 20 2 q-8 -2 -20 6Z','#ffffff',' opacity=".8"'));}
/* stroke phase t (0..1 per arm cycle). Recovery arm swings over the water with a bent elbow; the pulling arm is faint under the water. */
function armPath(a,ang,over){var sx=14,sy=0,L=28,ex=sx+Math.sin(ang)*L,ey=sy-Math.cos(ang)*L,bend=over?-0.5:0.25,hx=ex+Math.sin(ang+bend)*L,hy=ey-Math.cos(ang+bend)*L;
 return 'M'+sx+' '+sy+' L'+n1(ex)+' '+n1(ey)+' L'+n1(hx)+' '+n1(hy);}
function swimPose(P,id,f,speed){var g1=el(P,id+'a1');if(!g1)return;var t=(f*speed/60)%1,ang=-1.4+t*2*Math.PI,ang2=ang+Math.PI;
 function set(i,a){var n=((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI),over=n<Math.PI*0.5||n>Math.PI*1.55;var d=armPath(null,n,over);
  if(i===1){el(P,id+'a1').setAttribute('d',d);el(P,id+'a1s').setAttribute('d',d);var vis=over?'visible':'hidden';show(el(P,id+'a1'),over);show(el(P,id+'a1s'),over);}
  else{el(P,id+'a2').setAttribute('d',d);}}
 set(1,ang);set(2,ang2);
 var roll=Math.sin(t*2*Math.PI)*2.2;el(P,id+'bd').setAttribute('transform','translate(0 '+n1(roll)+')');
 /* breathe to the side every other stroke */
 var br=Math.max(0,Math.sin(t*Math.PI*2-0.6))*(Math.floor(f*speed/60)%2?1:0);el(P,id+'hd').setAttribute('transform','rotate('+n1(-br*12)+' 40 -6)');
 var k=Math.sin(f*speed/60*Math.PI*6)*4;el(P,id+'lg').setAttribute('transform','translate(0 '+n1(k*0.5)+')');
 var sp=el(P,id+'sp');sp.setAttribute('transform','translate('+n1(-k)+' '+n1(Math.abs(k)*-0.6)+') scale(1)');sp.setAttribute('opacity',n1(0.45+Math.abs(k)/8));
 el(P,id+'wk').setAttribute('transform','translate('+n1(-(f*speed*0.6)%30)+' 0)');
 el(P,id+'bw').setAttribute('opacity',speed>2?'1':'0.6');}
function swLay(P,r,f,moving){var me=el(P,'me');if(!me)return;var sp=moving?3.4:(r.k<=0||r.fin?0:1.2);
 me.setAttribute('transform','translate('+n1(swX(r.me,r))+' '+SW_ME+') scale('+SW_S+')');if(sp)swimPose(P,'m',f,sp);
 for(var j=0;j<3;j++){el(P,'r'+j).setAttribute('transform','translate('+n1(swX(r.rv[j],r))+' '+SW_Y[j]+') scale('+SW_S+')');if(sp)swimPose(P,'s'+j,f+j*7,sp*(0.95+j*0.04));}
 var h=el(P,'hud');if(h)h.textContent=PLACES[r.place-1];}
add('swimming',{n:'Swimming',q:0.82,head:'Swim race!',st:'bold',dur:1900,race:1,rivals:3,
 draw:function(P,k,r){var O='#1b3a52',s='',i,j;srand(4);
  s+='<defs><linearGradient id="'+P+'wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ccdec"/><stop offset="1" stop-color="#2a9bd3"/></linearGradient></defs>';
  s+=R(0,0,W,180,'#dbe8f0')+R(0,0,W,24,'#c9dbe6')+R(150,24,26,140,'#eef4f8',st('#aac2d2',2))+R(620,24,26,140,'#eef4f8',st('#aac2d2',2));
  s+='<g id="'+P+'crowd">';for(i=0;i<4;i++)s+=R(230,62+i*22,360,9,'#5d9fd0',' rx="3"');for(i=0;i<40;i++){var cx=240+rnd()*340,cy=56+Math.floor(rnd()*4)*22;s+=C(cx,cy,6,pick(CROWD_COLS),st(O,1.5))+C(cx,cy-9,4.5,pick(['#f1c27d','#d9a066','#a86b3c','#f8d5b8']),st(O,1.5));}s+='</g>';
  s+=R(0,160,W,22,'#eef4f8',st('#aac2d2',2));
  s+=R(0,180,W,300,'url(#'+P+'wat)');
  for(i=0;i<4;i++)s+=Ln('M40 '+(217+i*75+16)+' H740','#1f78ad',6,' opacity=".35"');
  s+='<g id="'+P+'wv">';for(i=0;i<26;i++){var wx=rnd()*900-50,wy=190+rnd()*280;s+=Ln('M'+n1(wx)+' '+n1(wy)+' q12 -6 24 0 t24 0','#e8fbff',3,' opacity=".5"');}s+='</g>';
  function rope(y){var o='';for(var x=0;x<800;x+=14){var c=x<120||x>680?'#e53935':(Math.floor(x/14)%2?'#ffffff':'#1e5bd8');o+=El(x+7,y,7,5.5,c,st(O,1.5));}return o;}
  /* walls: start on the left, finish touch pads on the right */
  s+=R(0,180,40,300,'#e9f2f7',st('#aac2d2',2))+R(760,180,40,300,'#e9f2f7',st('#aac2d2',2));
  for(i=0;i<4;i++){s+=R(752,192+i*75,10,52,'#ffd23f',st(O,2));s+=Tx(20,224+i*75,String(i+1),22,'#1b3a52','Fredoka,Arial',' font-weight="700"');}
  var sw=[];for(j=0;j<3;j++)sw.push(G(P+'r'+j,'translate('+n1(swX(r.rv[j],r))+' '+SW_Y[j]+') scale('+SW_S+')',swimmer(P+'s'+j,SW_C[j][0],SW_C[j][1],O)));
  s+=sw[0]+rope(255)+G(P+'me','translate('+n1(swX(r.me,r))+' '+SW_ME+') scale('+SW_S+')',swimmer(P+'m',k.shirt,k.skin,O))+rope(330)+sw[1]+rope(405)+sw[2];
  s+=R(0,480,W,40,'#eef4f8')+Ln('M0 480 H800','#aac2d2',3);for(i=0;i<8;i++)s+=Ln('M'+(i*110)+' 480 L'+(i*110-30)+' 520','#cddbe5',2);
  s+=G('','translate(20 22)',R(0,0,120,56,'#ffd23f',' rx="16"'+st(O,5))+'<text id="'+P+'hud" x="60" y="40" text-anchor="middle" font-size="32" font-weight="700" fill="'+O+'" font-family="Fredoka,Arial">'+PLACES[r.place-1]+'</text>');
  s+=banner(P,'bold');return s;},
 idle:function(P,f,r){var me=el(P,'me'),w=el(P,'wv');if(!me)return false;if(w)w.setAttribute('transform','translate('+(-(f%48))+' 0)');if(!me._busy)swLay(P,r,f,false);return true;},
 play:function(P,ok,r,a){var me=el(P,'me');me._busy=true;
  raceRun(P,a,r,1300,function(P,s,f){swLay(P,s,f,true);},function(){me._busy=false;ban(P,raceText(a,r,ok));if(r.fin||ok)cheer(P);});}
});

/* =====================================================================
   100m SPRINT: pixel art, side view. A whole round is one race.
   ===================================================================== */
var RUN_A=['...hhh....','..hhhhh...','..hssss...','...sss....','..VVVV....','.sVVVVs...','s.VVVV.s..','..VVVV..s.','..PPPP....','..PP.PP...','.ss...ss..','ss.....s..','s......s..','B.......B.','BB.......B'];
var RUN_B=['...hhh....','..hhhhh...','..hssss...','...sss....','..VVVV....','..VVVVs...','..VVVV.s..','.sVVVV....','..PPPP....','...PPP....','...ss.....','...ss.s...','...s..s...','...s.ss...','..BB.B....'];
var RUN_C=['...hhh....','..hhhhh...','..hssss...','...sss....','..VVVV....','..VVVV....','..VsVVs...','..VVsV.s..','..PPPP....','..PPPPP...','..ss..s...','.ss....s..','.s......s.','.B......B.','.BB.....BB'];
var STAND=['...hhh....','..hhhhh...','..hssss...','...sss....','..VVVV....','.sVVVVs...','.sVVVVs...','.sVVVVs...','..PPPP....','..PPPP....','..ss.ss...','..ss.ss...','..s...s...','..s...s...','.BB..BB...'];
function runnerPix(id,vest,shorts,sk,hair,u){var pal={h:hair,s:sk,V:vest,P:shorts,B:'#222222'};
 return G(id+'A','',sprite(RUN_A,pal,u,0,0))+G(id+'B','',sprite(RUN_B,pal,u,0,0),' visibility="hidden"')+G(id+'C','',sprite(RUN_C,pal,u,0,0),' visibility="hidden"')+G(id+'S','',sprite(STAND,pal,u,0,0),' visibility="hidden"');}
/* three-frame run cycle (A, C, B, C); rate = frames per step */
function runFrame(P,id,f,rate,stand){var ph=stand?-1:Math.floor(f/rate)%4;show(el(P,id+'A'),ph===0);show(el(P,id+'C'),ph===1||ph===3);show(el(P,id+'B'),ph===2);show(el(P,id+'S'),ph===-1);}
function stepRun(P,ids,f){ids.forEach(function(id,i){runFrame(P,id,f+i*3,5);});}
var SPR_L=[2,4,1],SPR_C=[['#ffd23f','#1e5bd8','#a86b3c','#222'],['#43a047','#ffd23f','#6b4226','#111'],['#7e57c2','#7e57c2','#f8d5b8','#e0b562']];
function sprX(u,r){return 60+u/r.n*600+(u-r.k)*36;}
function sprLay(P,r,f,moving){var me=el(P,'me');if(!me)return;
 me.setAttribute('transform','translate('+n1(sprX(r.me,r))+' 269)');runFrame(P,'mm',f,moving?3:6,(r.k<=0||r.fin)&&!moving);
 for(var j=0;j<3;j++){var g=el(P,'r'+j);g.setAttribute('transform','translate('+n1(sprX(r.rv[j],r))+' '+(119+SPR_L[j]*50)+')');runFrame(P,'rr'+j,f+j*2,moving?3:6,(r.k<=0||r.fin)&&!moving);}
 var h=el(P,'hud');if(h)h.textContent=PLACES[r.place-1];}
add('sprint',{n:'100m',q:0.82,head:'100m sprint!',st:'pix',dur:1900,race:1,rivals:3,
 draw:function(P,k,r){var s='',i,u=5,x,y;srand(17);
  var sky=['#5ea9e6','#6cb3ea','#7bbcee','#8cc6f1'];for(i=0;i<4;i++)s+=R(0,i*20,W,21,sky[i]);
  s+=R(0,80,W,10,'#8a8f96');s+=R(0,90,W,70,'#6f757d');s+='<g id="'+P+'crowd">';for(y=92;y<156;y+=8)for(x=0;x<W;x+=8)if(rnd()<.75)s+=R(x,y,6,6,pick(['#e53935','#ffd23f','#ffffff','#1e88e5','#ff8a65','#7e57c2','#43a047','#f1c27d']));s+='</g>';
  for(x=0;x<W;x+=100)s+=R(x,70,6,20,'#8a8f96');
  s+=R(660,20,50,24,'#cfd8dc')+R(682,44,6,40,'#9aa0a6');for(i=0;i<4;i++)s+=R(664+i*11,24,8,7,'#fff9c4')+R(664+i*11,34,8,7,'#fff9c4');
  s+=R(0,156,W,10,'#1e5bd8')+R(200,156,200,10,'#e53935')+R(400,156,200,10,'#ffd23f');
  s+=R(0,166,W,26,'#4f9a33')+R(0,192,W,8,'#c85a3c');
  s+=R(0,200,W,300,'#c85a3c');for(i=0;i<6;i++){s+=R(0,200+i*50,W,4,'#f4f4f4');if(i<5)s+=Tx(16,236+i*50,String(i+1),20,'#f4f4f4',"'Press Start 2P',monospace");}
  s+=R(0,500,W,20,'#4f9a33');
  /* distance marks, start line and the finish line */
  for(i=1;i<6;i++)for(y=204;y<500;y+=16)s+=R(60+40+i*100,y,4,8,'rgba(244,244,244,.55)');
  s+=R(100,204,6,296,'#f4f4f4');
  for(y=204;y<500;y+=8)s+=R(700,y,8,8,(y/8)%2?'#111':'#fff')+R(708,y,8,8,(y/8)%2?'#fff':'#111');
  s+=R(712,150,8,54,'#9aa0a6')+R(688,140,56,14,'#111')+Tx(716,151,'FINISH',8,'#ffec27',"'Press Start 2P',monospace");
  var rs=[[3,G(P+'me','translate('+n1(sprX(r.me,r))+' 269)',runnerPix(P+'mm',k.shirt,k.shorts==='#ffffff'?'#1e2a44':k.shorts,k.skin,k.hair,u))]];
  for(i=0;i<3;i++){var L=SPR_C[i];rs.push([SPR_L[i],G(P+'r'+i,'translate('+n1(sprX(r.rv[i],r))+' '+(119+SPR_L[i]*50)+')',runnerPix(P+'rr'+i,L[0],L[1],L[2],L[3],u))]);}
  rs.sort(function(a,b){return a[0]-b[0];});for(i=0;i<rs.length;i++)s+=rs[i][1];
  s+=G('','translate(20 16)',R(0,0,120,46,'#1d2b53')+R(4,4,112,38,'none',st('#fff',3))+'<text id="'+P+'hud" x="60" y="33" text-anchor="middle" font-size="20" fill="#ffec27" font-family="\'Press Start 2P\',monospace">'+PLACES[r.place-1]+'</text>');
  s+=banner(P,'pix');
  return s;},
 idle:function(P,f,r){var me=el(P,'me');if(!me)return false;if(!me._busy)sprLay(P,r,f,false);return true;},
 play:function(P,ok,r,a){var me=el(P,'me');me._busy=true;
  raceRun(P,a,r,1300,function(P,s,f,q){sprLay(P,s,f,true);if(!ok&&q>.12&&q<.6){var u=Math.sin((q-.12)/.48*Math.PI),o=trOf(me);me.setAttribute('transform','translate('+n1(o.x)+' '+n1(o.y+u*7)+') rotate('+n1(u*17)+' 25 60)');}},function(){me._busy=false;ban(P,raceText(a,r,ok));if(r.fin||ok)cheer(P);});}
});

/* =====================================================================
   HURDLES: pixel art, diagonal track. The camera runs with you; one hurdle per question.
   ===================================================================== */
var HD=-0.42,HL=[0,1,3],HME=2,HGAP=320;
/* feet on the middle of lane 0-3 (painted lanes run 400-576 in the slanted track) */
function hpos(d,lane){var x=40+d+lane*34;return {x:x,y:422+lane*44+HD*x};}
function hurdleAt(lane){var a=hpos(0,lane-0.45),b=hpos(0,lane+0.35);return Ln('M'+n1(a.x)+' '+n1(a.y)+' v-34 M'+n1(b.x)+' '+n1(b.y)+' v-34','#4a5a8c',5)+Ln('M'+n1(a.x-10)+' '+n1(a.y)+' h20 M'+n1(b.x-10)+' '+n1(b.y)+' h20','#4a5a8c',5)+Ln('M'+n1(a.x)+' '+n1(a.y-36)+' L'+n1(b.x)+' '+n1(b.y-36),'#ffffff',9)+Ln('M'+n1(a.x+8)+' '+n1(a.y-36+3)+' L'+n1(a.x+16)+' '+n1(a.y-36+6)+' M'+n1(b.x-14)+' '+n1(b.y-36-5)+' L'+n1(b.x-6)+' '+n1(b.y-36-2),'#1e5bd8',9);}
var HMD=330;function hRivalD(r,i){return Math.max(-120,Math.min(760,HMD+(r.rv[i]-r.me)*170));}
/* height of a runner at track position d when the hurdles have scrolled by o */
function hLift(d,o,low){var best=1e9;for(var m=-1;m<3;m++){var h=480-o+HGAP*m+20,dd=d-h;if(Math.abs(dd)<Math.abs(best))best=dd;}var q=1-(best/80)*(best/80);return q>0?q*(low?22:52):0;}
function hLay(P,r,f,o,moving,ok){if(!el(P,'me'))return;
 function put(id,d,lane,low){var p=hpos(d,lane),l=moving?hLift(d,o,low):0;el(P,id).setAttribute('transform','translate('+n1(p.x)+' '+n1(p.y-75-l)+')');return l;}
 var lm=put('me',HMD,HME,!ok);runFrame(P,'m',f,moving?3:5,false);if(lm>8){show(el(P,'mA'),false);show(el(P,'mB'),false);show(el(P,'mC'),true);}
 for(var i=0;i<3;i++){var li=put('r'+i,hRivalD(r,i),HL[i],false);runFrame(P,'q'+i,f+i*2,moving?3:5,false);if(li>8){show(el(P,'q'+i+'A'),false);show(el(P,'q'+i+'B'),false);show(el(P,'q'+i+'C'),true);}}
 for(var L=0;L<4;L++)for(var m=-1;m<3;m++){var g=el(P,'h'+L+'_'+m);if(!g)continue;var dx=480-o+HGAP*m;var down=g._down;
  var lane=L<3?HL[L]+0.05:HME+0.05,b=hpos(0,lane);g.setAttribute('transform','translate('+n1(dx)+' '+n1(dx*HD)+')'+(down?' rotate(70 '+n1(b.x)+' '+n1(b.y)+')':''));}
 var h=el(P,'hud');if(h)h.textContent=PLACES[r.place-1];}
add('hurdles',{n:'Hurdles',q:0.8,head:'Hurdles race!',st:'pix',dur:1900,race:1,rivals:3,
 draw:function(P,k,r){var s='',i,u=5,m;srand(23);
  s+=R(0,0,W,H,'#2a7a69');
  s+='<g id="'+P+'crowd">';for(i=0;i<60;i++){var cx=rnd()*800,cy=20+rnd()*120-cx*0.25;if(cy<8)continue;s+=R(cx,cy,8,8,pick(['#e53935','#ffd23f','#ffffff','#1e88e5','#ff8a65','#7e57c2']));}s+='</g>';
  s+=G('','matrix(1 '+HD+' 0 1 0 0)',R(-100,360,1100,40,'#76a84a')+R(-100,400,1100,186,'#c85a3c')+R(-100,586,1100,50,'#76a84a')+(function(){var o='';for(var l=0;l<5;l++)o+=R(-100,400+l*44,1100,3,'#f4f4f4');for(var t=0;t<14;t++)o+=R(rnd()*900,370+rnd()*20,6,3,'#5f8f38')+R(rnd()*900,596+rnd()*30,6,3,'#5f8f38');return o;})(),' shape-rendering="crispEdges"');
  var runs=[[HL[0],'r0',runnerPix(P+'q0','#ff8a65','#1e2a44','#f1c27d','#e0b562',u),0],[HL[1],'r1',runnerPix(P+'q1','#1e88e5','#e53935','#6b4226','#111',u),1],[HME,'me',runnerPix(P+'m',k.shirt,k.shorts==='#ffffff'?'#1e2a44':k.shorts,k.skin,k.hair,u),-1],[HL[2],'r2',runnerPix(P+'q2','#ffd23f','#1e2a44','#d9a066','#2b1a10',u),2]];
  runs.forEach(function(q,ix){var L=q[3]<0?3:q[3];for(m=-1;m<3;m++)s+=G(P+'h'+L+'_'+m,'translate('+(480+HGAP*m)+' '+n1((480+HGAP*m)*HD)+')',hurdleAt(q[0]+0.05));
   var d=q[3]<0?HMD:hRivalD(r,q[3]),p=hpos(d,q[0]);s+=G(P+q[1],'translate('+n1(p.x)+' '+n1(p.y-75)+')',q[2]);});
  s+=G('','translate(16 14)',R(0,0,120,46,'#1d2b53')+R(4,4,112,38,'none',st('#fff',3))+'<text id="'+P+'hud" x="60" y="33" text-anchor="middle" font-size="20" fill="#ffec27" font-family="\'Press Start 2P\',monospace">'+PLACES[r.place-1]+'</text>');
  s+=banner(P,'pix');return s;},
 idle:function(P,f,r){var me=el(P,'me');if(!me)return false;if(!me._busy)hLay(P,r,f,0,false,true);return true;},
 play:function(P,ok,r,a){var me=el(P,'me');me._busy=true;var n=0;
  raceRun(P,a,r,1400,function(P,s,f,q){var o=q*HGAP;
   if(!ok&&o>150){var g=el(P,'h3_0');if(g)g._down=true;}hLay(P,s,f,o,true,ok);},
   function(){me._busy=false;for(var m=-1;m<3;m++){var g=el(P,'h3_'+m);if(g)g._down=false;}hLay(P,r,0,0,false,true);ban(P,raceText(a,r,ok));if(r.fin||ok)cheer(P);});}
});

/* =====================================================================
   BOWLING: smooth shaded "3D" look, first person
   ===================================================================== */
/* Ten-pin bowling: each answer is one ball. Right on a full rack = strike, right on the second ball = spare.
   Wrong knocks some pins over. Proper scoring: a strike adds the next two balls, a spare adds the next one. */
var BORD=[[0,2,1,4,5,8,9,3,7,6],[0,1,2,4,3,7,6,5,8,9],[2,5,9,4,8,0,1,3,7,6]];
function bowlCalc(oks){var games=[],g={fr:[],rolls:[],done:false},last=null,i;
 for(i=0;i<oks.length;i++){var ok=SH(oks[i]).ok;if(g.done){games.push(g);g={fr:[],rolls:[],done:false};}
  var f=g.fr[g.fr.length-1];if(!f||f.closed){f={r:[],st:[1,1,1,1,1,1,1,1,1,1],closed:false};g.fr.push(f);}
  var fn=g.fr.length,before=[],j;for(j=0;j<10;j++)if(f.st[j])before.push(j);
  var full=before.length===10,kn=[];
  if(ok)kn=before.slice();
  else{var n=full?((i*5+fn)%7===3?0:3+((fn*3+games.length*7+f.r.length)%5)):Math.min(before.length-1,Math.max(1,Math.floor(before.length/2)));
   var ord=BORD[(fn+games.length+f.r.length)%3];for(j=0;j<10&&kn.length<n;j++)if(f.st[ord[j]])kn.push(ord[j]);}
  for(j=0;j<kn.length;j++)f.st[kn[j]]=0;f.r.push(kn.length);g.rolls.push(kn.length);
  var down=kn.length===before.length&&before.length>0,strike=full&&down,spare=!full&&down;
  if(fn<10){if(strike||f.r.length===2)f.closed=true;}
  else{var r=f.r;if(r.length===3||(r.length===2&&r[0]<10&&r[0]+r[1]<10))f.closed=true;else if(down)f.st=[1,1,1,1,1,1,1,1,1,1];}
  if(fn===10&&f.closed)g.done=true;
  last={kn:kn,before:before,ok:ok,strike:strike,spare:spare,full:full,gameEnd:g.done,frame:fn};}
 var all=games.concat(g.fr.length?[g]:[]);all.forEach(function(x){bowlScore(x);});
 if(last&&last.gameEnd)last.total=all[all.length-1].total;
 var cur;if(g.done)cur={frame:1,ball:1,st:[1,1,1,1,1,1,1,1,1,1],fr:[],game:games.length+1,total:0,scores:[]};
 else{var lf=g.fr[g.fr.length-1],open=lf&&!lf.closed;cur={frame:open?g.fr.length:g.fr.length+1,ball:open?lf.r.length+1:1,st:open?lf.st.slice():[1,1,1,1,1,1,1,1,1,1],fr:g.fr,game:games.length+1,total:g.total,scores:g.scores};}
 return {games:all,cur:cur,last:last,pause:!!(last&&last.gameEnd),over:games.length>0||g.done,count:oks.length};}
function bowlScore(g){var r=g.rolls,i=0,tot=0,sc=[],f;
 for(f=0;f<10;f++){if(i>=r.length)break;var add=null;
  if(r[i]===10){if(r[i+2]!==undefined)add=10+r[i+1]+r[i+2];i+=1;}
  else{if(r[i+1]===undefined)break;if(r[i]+r[i+1]===10){if(r[i+2]!==undefined)add=10+r[i+2];}else add=r[i]+r[i+1];i+=2;}
  if(add===null)break;tot+=add;sc.push(tot);}
 g.scores=sc;g.total=tot;
 g.fr.forEach(function(fr,ix){var m=[],rack=0,k;if(ix<9){if(fr.r[0]===10)m=['','X'];else{m.push(fr.r[0]?String(fr.r[0]):'-');if(fr.r.length>1)m.push(fr.r[0]+fr.r[1]===10?'/':fr.r[1]?String(fr.r[1]):'-');}}
  else for(k=0;k<fr.r.length;k++){var v=fr.r[k];if(rack===0&&v===10){m.push('X');}else if(rack>0&&rack+v===10){m.push('/');rack=0;}else if(rack>0){m.push(v?String(v):'-');rack=0;}else{m.push(v?String(v):'-');rack=v;}}
  fr.m=m;});}
add('bowling',{n:'Bowling',head:'Go for a strike!',st:'gloss',dur:2100,game:bowlCalc,
 draw:function(P,k,gs){var s='',i,c=gs.cur;
  s+='<defs><linearGradient id="'+P+'wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8a25e"/><stop offset="1" stop-color="#f0c07c"/></linearGradient>'+
  '<linearGradient id="'+P+'gt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6670"/><stop offset=".5" stop-color="#c9d1d8"/><stop offset="1" stop-color="#5d6670"/></linearGradient>'+
  '<radialGradient id="'+P+'bb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".25" stop-color="'+k.shirt+'"/><stop offset="1" stop-color="'+shade(k.shirt,-0.6)+'"/></radialGradient>'+
  '<radialGradient id="'+P+'pn" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9c9c9"/></radialGradient>'+
  '<linearGradient id="'+P+'wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a2e2e"/><stop offset="1" stop-color="#4e1c1c"/></linearGradient></defs>';
  s+=R(0,0,W,170,'url(#'+P+'wl)');
  s+=R(0,150,W,90,'#2f6f78')+R(0,150,W,8,'#e3c98f')+R(0,232,W,10,'#e3c98f');for(i=0;i<10;i++)s+=R(30+i*80,236,22,4,'#e2584b');
  s+=R(0,242,W,48,'#1c1c22');
  var VY=250;function lx(x,y){return 400+(x-400)*((y-VY)/(H-VY));}
  s+=Pg(n1(lx(-300,290))+',290 '+n1(lx(170,290))+',290 170,520 -300,520','url(#'+P+'wd)')+Pg(n1(lx(630,290))+',290 '+n1(lx(1100,290))+',290 1100,520 630,520','url(#'+P+'wd)');
  s+=Pg(n1(lx(150,290))+',290 '+n1(lx(250,290))+',290 250,520 150,520','url(#'+P+'gt)')+Pg(n1(lx(550,290))+',290 '+n1(lx(650,290))+',290 650,520 550,520','url(#'+P+'gt)');
  s+=Pg(n1(lx(250,290))+',290 '+n1(lx(550,290))+',290 550,520 250,520','url(#'+P+'wd)');
  for(i=1;i<12;i++){var bx=250+i*25;s+=Ln('M'+n1(lx(bx,290))+' 290 L'+bx+' 520','#c98f4f',1,' opacity=".6"');}
  [[-2,420],[-1,410],[0,400],[1,410],[2,420]].forEach(function(a){var x=400+a[0]*50,y=a[1];s+=Pg(n1(lx(x,y))+','+(y-10)+' '+n1(lx(x+8,y))+','+y+' '+n1(lx(x-8,y))+','+y,'#5a3a1a');});
  s+=R(0,290,W,8,'rgba(0,0,0,.25)');
  s+=R(30,180,180,90,'#24262b')+R(590,180,180,90,'#24262b')+R(275,190,250,100,'#121216');
  /* pins still standing (back row drawn first so the head pin is in front) */
  var pins=[[0,0],[-1,1],[1,1],[-2,2],[0,2],[2,2],[-3,3],[-1,3],[1,3],[3,3]];
  for(i=9;i>=0;i--){if(!c.st[i])continue;var p=pins[i],x=400+p[0]*15,y=284-p[1]*4;s+=G(P+'pin'+i,'translate('+x+' '+y+')',El(0,1,6,2,'rgba(0,0,0,.35)')+Pa('M-6 0 Q-9 -14 -4 -20 Q-3 -26 -5 -31 Q0 -38 5 -31 Q3 -26 4 -20 Q9 -14 6 0Z','url(#'+P+'pn)')+R(-4.5,-26,9,2.2,'#e23b3b')+R(-4.5,-22.5,9,2.2,'#e23b3b'));}
  s+=El(400,470,74,16,'rgba(0,0,0,.25)');
  s+=G(P+'ball','translate(400 420)',C(0,0,70,'url(#'+P+'bb)')+Pa('M-50 -20 Q-10 -40 30 -10 Q50 10 20 40','none',st('rgba(255,255,255,.25)',10))+C(-14,-30,8,'#1b1b1b')+C(10,-34,8,'#1b1b1b')+C(-2,-6,9,'#1b1b1b')+El(-26,-36,16,9,'#ffffff',' opacity=".5"'));
  /* the alley's score screen */
  var sb=R(0,0,744,128,'#11142b',' rx="12"'+st('#e7c873',4))+Tx(372,26,'GAME '+c.game+'  ·  FRAME '+Math.min(c.frame,10)+'  ·  BALL '+c.ball,18,'#e7c873','Fredoka,Arial',' font-weight="700"');
  for(i=0;i<10;i++){var fx=12+i*72,fr=c.fr[i],cur=i===c.frame-1;sb+=R(fx,38,70,80,cur?'#2a3170':'#1b1f45',st(cur?'#ffd23f':'#5a6090',2));
   var nb=i<9?2:3,bw=i<9?24:22;for(var j=0;j<nb;j++){var bxx=fx+70-(nb-j)*bw;sb+=R(bxx,38,bw,26,'none',st('#5a6090',1.5));
    var mk=fr&&fr.m?fr.m[j]||'':'';
    if(mk)sb+=Tx(bxx+bw/2,58,mk,18,mk==='X'?'#ff5c5c':mk==='/'?'#ffd23f':'#ffffff','Fredoka,Arial',' font-weight="700"');}
   if(c.scores&&c.scores[i]!==undefined)sb+=Tx(fx+35,100,String(c.scores[i]),22,'#ffffff','Fredoka,Arial',' font-weight="700"');}
  s+=G('','translate(28 10)',sb);
  s+=banner(P,'gloss').replace('translate(400 84)','translate(400 380)');return s;},
 play:function(P,ok,gb,ga){var b=el(P,'ball'),L=gb.last,kn=L.kn,txt;
  if(L.strike)txt='STRIKE!';else if(L.spare)txt='SPARE!';else if(!kn.length)txt='GUTTER BALL!';else txt=kn.length+' PIN'+(kn.length>1?'S':'')+'!';
  var sx=0;kn.forEach(function(i){sx+=[0,-1,1,-2,0,2,-3,-1,1,3][i];});sx=kn.length?sx/kn.length:3.5;
  var ex=ok?402:400+sx*15;
  var path=ok?[[0,{x:400,y:420,s:1,r:0}],[350,{x:430,y:340,s:.5,r:-220,e:'lin'}],[650,{x:420,y:300,s:.28,r:-380,e:'lin'}],[900,{x:ex,y:282,s:.17,r:-480,e:'lin'}]]:
   [[0,{x:400,y:420,s:1,r:0}],[350,{x:400+(ex-400)*.5+8,y:340,s:.5,r:-200,e:'lin'}],[650,{x:ex+6,y:300,s:.28,r:-340,e:'lin'}],[900,{x:ex,y:282,s:.17,r:-480,e:'lin'}]];
  if(!kn.length){var gs=gb.count%2?1:-1;path=[[0,{x:400,y:420,s:1,r:0}],[350,{x:400+gs*70,y:342,s:.44,r:-200,e:'lin'}],[560,{x:400+gs*59,y:312,s:.27,r:-300,e:'lin'}],[900,{x:400+gs*42,y:286,s:.17,r:-460,e:'lin'}]];}
  kf(b,path,function(){show(b,false);
   if(!ok)L.before.forEach(function(i){if(kn.indexOf(i)>=0||(!kn.length))return;var p=el(P,'pin'+i);if(!p)return;var o=trOf(p);kf(p,[[0,{x:o.x,y:o.y,r:0}],[120,{x:o.x,y:o.y,r:5}],[260,{x:o.x,y:o.y,r:-4}],[400,{x:o.x,y:o.y,r:2.5}],[560,{x:o.x,y:o.y,r:0}]]);});
   kn.forEach(function(i,n){later(n*30,function(){var p=el(P,'pin'+i);if(!p)return;var tr=p.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)/),x=+tr[1],y=+tr[2],dx=(x-ex)*3+(Math.random()*30-15),rr=(dx<0?-1:1)*(90+Math.random()*120);
    kf(p,[[0,{x:x,y:y,r:0}],[260,{x:x+dx*0.7,y:y-24-Math.random()*24,r:rr*0.7,e:'out'}],[460,{x:x+dx,y:y-4,r:rr,e:'in'}]],function(){show(p,false);});});});
   ban(P,txt);if(L.strike||L.spare)cheer(P);
   if(L.gameEnd)later(900,function(){ban(P,'TOTAL: '+L.total+'!');});});}
});
function bowlCard(gs){if(!gs.games.length)return '';var h='',td='padding:3px 4px;border:1px solid #c9c9d6;text-align:center;min-width:34px';
 gs.games.forEach(function(g,gi){var r1='',r2='';for(var i=0;i<10;i++){var fr=g.fr[i],m=fr&&fr.m?fr.m.join(' ').replace(/^ /,''):'';r1+='<td style="'+td+';font-weight:700">'+(m||'&nbsp;')+'</td>';r2+='<td style="'+td+'">'+(g.scores[i]!==undefined?g.scores[i]:'&nbsp;')+'</td>';}
  h+='<p style="font-size:20px;margin:8px 0 2px">Bowling game '+(gi+1)+': <b>'+g.total+'</b>'+(g.done?'':' (not finished)')+'</p><table style="border-collapse:collapse;margin:0 auto;background:#fff;font-size:16px"><tr>'+r1+'</tr><tr>'+r2+'</tr></table>';});
 return h;}

/* =====================================================================
   TABLE TENNIS: neon, from above
   ===================================================================== */
add('tabletennis',{n:'Table tennis',head:'Rally!',st:'neon',dur:2000,game:ttCalc,card:rallyCard('Table tennis'),
 draw:function(P,k,gs){var s='';
  s+='<defs><radialGradient id="'+P+'bg" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#14264a"/><stop offset="1" stop-color="#070d1c"/></radialGradient></defs>';
  s+=R(0,0,W,H,'url(#'+P+'bg)');
  s+=R(110,120,580,330,'none',st('#3ee6ff',16)+' opacity=".18"')+R(110,120,580,330,'#1b4d9b',st('#7ff3ff',4));
  s+=R(116,126,568,318,'#1d56ac',' opacity=".6"')+Ln('M110 285 H690','#7ff3ff',2,' opacity=".7"');
  s+=R(394,96,12,378,'#2a3c5c')+R(396,100,8,370,'#44628f')+Ln('M400 100 V470','#e9fbff',2)+R(388,92,24,10,'#61708a',' rx="3"')+R(388,468,24,10,'#61708a',' rx="3"');
  s+='<g id="'+P+'trl"></g>';
  s+=G(P+'me','translate(150 300)',paddle(k.shirt,1));
  s+=G(P+'cp','translate(650 250)',paddle('#ffb300',-1));
  s+=G(P+'ring','',C(0,0,16,'none',st('#3ee6ff',3)),' visibility="hidden"');
  s+=G(P+'ball','translate(640 250)',C(0,0,14,'#ffffff',' opacity=".25"')+C(0,0,8,'#ffffff'));
  s+=rallyHud('neon',12,gs);
  s+=banner(P,'neon');return s;},
 idle:function(P,f){var a=el(P,'me'),b=el(P,'cp');if(!a)return false;if(!a._busy){a.setAttribute('transform','translate(150 '+n1(300+Math.sin(f/14)*8)+')');b.setAttribute('transform','translate(650 '+n1(250+Math.cos(f/16)*8)+')');}return true;},
 play:function(P,ok,gb){var L=gb.last,fin=L.end?rallyEndText(L):'',me=el(P,'me'),cp=el(P,'cp'),b=el(P,'ball');me._busy=true;
  var my=+me.getAttribute('transform').match(/ ([-\d.]+)\)/)[1],cy=+cp.getAttribute('transform').match(/ ([-\d.]+)\)/)[1],ty=ok?300+Math.random()*50:396;
  function ring(x,y){var r=el(P,'ring');r.setAttribute('transform','translate('+n1(x)+' '+n1(y)+')');show(r,true);kf(r,[[0,{x:x,y:y,s:.3}],[320,{x:x,y:y,s:1.6,e:'out'}]],function(){show(r,false);});}
  /* the CPU plays it over; the ball bounces on your side */
  kf(cp,[[0,{x:650,y:cy,r:0}],[100,{x:656,y:250,r:20}],[220,{x:650,y:250,r:-10}]]);
  kf(b,[[0,{x:640,y:250,s:1}],[380,{x:300,y:ty-20,s:1,a:40,e:'lin'}]],function(){ring(300,ty-20);
   if(ok){kf(me,[[0,{x:150,y:my,r:0}],[160,{x:150,y:ty,r:-25}],[240,{x:156,y:ty,r:25,e:'in'}],[500,{x:150,y:ty,r:0}]]);
    var Q={smash:[560,330,10,300],loop:[520,200,70,560],push:[470,360,20,460],edge:[684,180,40,520]}[L.shot]||[520,200,60,560];
    kf(b,[[0,{x:300,y:ty-20,s:1}],[230,{x:172,y:ty,s:1,a:30,e:'lin'}],[230+Q[3],{x:Q[0],y:Q[1],s:1,a:Q[2],e:'lin'}]],function(){ring(Q[0],Q[1]);
     kf(cp,[[0,{x:650,y:250,r:0}],[300,{x:640,y:L.shot==='push'?160:350,r:-25,e:'out'}]]);
     kf(b,[[0,{x:Q[0],y:Q[1],s:1}],[300,{x:L.shot==='edge'?720:860,y:L.shot==='edge'?190:Q[1]-40,s:L.shot==='edge'?.7:1,a:L.shot==='edge'?0:30,e:'lin'}]]);ban(P,L.txt);if(fin)later(900,function(){ban(P,fin);});});}
   else if(L.shot==='net'||L.shot==='long'){kf(me,[[0,{x:150,y:my,r:0}],[160,{x:150,y:ty,r:-25}],[240,{x:156,y:ty,r:25,e:'in'}],[500,{x:150,y:ty,r:0}]]);
    kf(b,[[0,{x:300,y:ty-20,s:1}],[230,{x:172,y:ty,s:1,a:30,e:'lin'}],[L.shot==='net'?430:560,{x:L.shot==='net'?394:760,y:L.shot==='net'?ty-30:230,s:1,a:L.shot==='net'?20:50,e:'lin'}]],function(){
     if(L.shot==='net')kf(b,[[0,{x:394,y:ty-30,s:1}],[260,{x:360,y:ty-20,s:.9,e:'out'}]]);else kf(b,[[0,{x:760,y:230,s:1}],[200,{x:860,y:230,s:1}]]);ban(P,L.txt);if(fin)later(900,function(){ban(P,fin);});});}
   else{kf(me,[[0,{x:150,y:my}],[420,{x:150,y:ty-90,e:'out'}],[600,{x:150,y:ty-70}]]);
    kf(b,[[0,{x:300,y:ty-20,s:1}],[230,{x:172,y:ty,s:1,a:30,e:'lin'}],[420,{x:-30,y:ty+30,s:1,e:'lin'}]],function(){ban(P,L.txt);if(fin)later(900,function(){ban(P,fin);});});}});}
});
function paddle(c,dir){return G('','rotate('+(dir>0?-20:20)+')',R(-8*dir-6,20,12,50,'#d9a066',' rx="5"')+El(0,0,48,52,c,st(shade(c,0.5),12)+' opacity=".25"')+El(0,0,44,48,c,st(shade(c,0.4),3)));}

/* =====================================================================
   BADMINTON: flat vector arena, side view
   ===================================================================== */
add('badminton',{n:'Badminton',q:0.95,head:'Badminton!',st:'navy',dur:2200,game:bdCalc,card:rallyCard('Badminton'),
 draw:function(P,k,gs){var s='',i,O='#22364d';srand(31);
  s+=R(0,0,W,300,'#2d4a6c')+R(0,0,W,80,'#243d5a');for(i=0;i<8;i++)s+=Ln('M'+(i*110)+' 20 L'+(i*110+55)+' 60 L'+(i*110+110)+' 20','#4b6d93',3);s+=Ln('M0 20 H800 M0 60 H800','#4b6d93',4);
  s+=R(40,110,150,60,'#cfe3f3',st('#4b6d93',4))+R(610,110,150,60,'#cfe3f3',st('#4b6d93',4))+Ln('M90 110 V170 M140 110 V170 M660 110 V170 M710 110 V170','#4b6d93',3);
  s+=R(300,90,200,90,'#3a5a80',st('#4b6d93',3))+R(350,150,100,150,'#24384f')+R(380,120,40,12,'#4caf50');
  s+=G(P+'crowd','',(function(){var o='';for(var r=0;r<4;r++)for(var x=10;x<800;x+=38){if(x>290&&x<510)continue;var y=200+r*24;o+=R(x,y+8,30,16,'#3f5f86',' rx="4"');if(rnd()<.6)o+=C(x+15,y-2,7,pick(['#f1c27d','#d9a066','#a86b3c']))+R(x+6,y+5,18,14,pick(['#e57373','#64b5f6','#ffd54f','#81c784','#ba68c8']),' rx="5"');}return o;})());
  s+=R(0,300,W,22,'#5a7aa0')+R(0,322,W,198,'#e0aa6a');
  s+=Pg('20,340 780,340 800,470 0,470','#3f9f6f')+Ln('M20 340 L0 470 M780 340 L800 470 M20 340 H780 M0 470 H800','#ffffff',3)+Ln('M160 340 L130 470 M640 340 L670 470 M14 380 H786 M6 430 H794','#ffffff',2);
  s+=Ln('M400 340 V470','#ffffff',2);
  /* the net runs straight away from us, so we see it edge-on: far post, a thin strip of net with its white tape, near post */
  s+=R(397,270,6,72,'#2f5f9e',' rx="2"')+Pa('M398 272 L402 272 L403 426 L397 426Z','url(#'+P+'bn)')+Ln('M397 426 L398 306','#ffffff',1.5)+Ln('M400 272 L400 380','#ffffff',4)+R(395,376,10,96,'#2f5f9e',' rx="3"')+El(400,472,10,3,'rgba(0,0,0,.2)');
  s+='<defs><pattern id="'+P+'bn" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0 H6 M0 0 V6" stroke="#fff" stroke-width="1" opacity=".8"/></pattern></defs>';
  s+=G(P+'op','translate(600 450)',badPlayer('#ffffff','#22364d','#a86b3c','#2b1a10',-1,P+'ork'));
  s+=G(P+'me','translate(200 450)',badPlayer(k.shirt,k.shorts==='#ffffff'?'#2b4c7e':k.shorts,k.skin,k.hair,1,P+'rk'));
  s+=G(P+'sh','translate(560 300)',Pa('M0 0 L-14 -8 L-14 8Z','#ffffff',st('#8da2b8',1))+C(2,0,4,'#ffffff',st('#8da2b8',1)));
  s+=rallyHud('navy',12,gs);
  s+=banner(P,'navy');return s;},
 idle:function(P,f){var me=el(P,'me'),op=el(P,'op');if(!me)return false;if(!me._busy){me.setAttribute('transform','translate(200 '+n1(450-Math.abs(Math.sin(f/9))*4)+')');op.setAttribute('transform','translate(600 '+n1(450-Math.abs(Math.sin(f/10+1))*4)+')');}return true;},
 play:function(P,ok,gb){var L=gb.last,fin=L.end?rallyEndText(L):'',sh=el(P,'sh'),me=el(P,'me'),op=el(P,'op'),rk=el(P,'rk');me._busy=true;
  /* opponent lifts a high clear; the shuttle turns over at the top */
  kf(el(P,'ork'),[[0,{x:-30,y:-140,r:0}],[120,{x:-30,y:-140,r:-60}],[220,{x:-30,y:-140,r:60,e:'in'}],[500,{x:-30,y:-140,r:0}]]);
  kf(sh,[[0,{x:560,y:300,r:200}],[350,{x:420,y:150,r:180,a:10,e:'out'}],[700,{x:236,y:230,r:120,e:'in'}]]);
  /* step back, jump and smash at the top of the jump */
  var jy=L.shot==='jump'?370:L.shot==='late'?450:404;kf(me,[[0,{x:200,y:450}],[300,{x:180,y:450}],[480,{x:186,y:456}],[700,{x:200,y:jy,e:'out'}],[900,{x:206,y:452,e:'in'}],[980,{x:206,y:458}],[1100,{x:204,y:450}]]);
  kf(rk,[[0,{x:30,y:-140,r:0}],[480,{x:30,y:-140,r:-80}],[640,{x:30,y:-140,r:-100}],[740,{x:30,y:-140,r:120,e:'in'}],[1100,{x:30,y:-140,r:0}]]);
  later(720,function(){
   if(ok){var Q={jump:[690,448,24,260,0],smash:[690,448,24,300,0],drop:[452,444,80,620,60],clear:[744,446,60,700,170]}[L.shot]||[690,448,24,300,0];
    kf(sh,[[0,{x:236,y:230,r:0}],[Q[3],{x:Q[0],y:Q[1],r:Q[2],a:Q[4],e:L.shot==='drop'?'out':'in'}]],function(){ban(P,L.txt);if(L.s>=3)cheer(P);if(fin)later(900,function(){ban(P,fin);});});
    kf(op,[[0,{x:600,y:450,r:0}],[260,{x:650,y:460,r:28,e:'out'}],[700,{x:654,y:462,r:30}]]);}
   else if(L.shot==='out'){kf(sh,[[0,{x:236,y:230,r:0}],[600,{x:840,y:420,r:30,a:120,e:'lin'}]],function(){ban(P,L.txt);if(fin)later(900,function(){ban(P,fin);});});}
   else if(L.shot==='late'){kf(sh,[[0,{x:236,y:230,r:120}],[500,{x:150,y:452,r:160,e:'in'}]],function(){ban(P,L.txt);if(fin)later(900,function(){ban(P,fin);});});}
   else{kf(sh,[[0,{x:236,y:230,r:0}],[260,{x:382,y:330,r:40,e:'lin'}],[300,{x:376,y:334,r:60}],[660,{x:372,y:450,r:90,e:'in'}]],function(){ban(P,L.txt);if(fin)later(900,function(){ban(P,fin);});});}});}
});
function badPlayer(shirt,shorts,sk,hair,f,rkId){return El(0,2,44,8,'rgba(0,0,0,.18)')+
 Ln('M-8 -70 L-18 -36 L-24 -4',sk,10)+Ln('M8 -70 L16 -36 L26 -6',sk,10)+Pa('M-34 -6 h14 v7 h-16z','#ffffff',st('#c9d1d9',1))+Pa('M22 -8 h14 l2 7 h-16z','#ffffff',st('#c9d1d9',1))+
 Pa('M-16 -90 H16 L20 -64 H-20 Z',shorts)+Pa('M-18 -150 Q0 -156 20 -150 L20 -88 H-18 Z',shirt,st('#c9d1d9',1))+
 Ln('M'+(-f*18)+' -146 L'+(-f*34)+' -120 L'+(-f*30)+' -98',sk,8)+
 G(rkId,'translate('+(f*30)+' -140)',Ln('M'+(-f*10)+' -6 L0 0',sk,8)+Ln('M0 0 L'+(f*6)+' -40','#3d3d3d',3)+El(f*9,-60,12,18,'none',st('#3d3d3d',3))+El(f*9,-60,9,15,'#ffffff',' opacity=".3"'))+
 R(-6,-166,12,16,sk)+C(0,-176,15,sk)+Pa('M-15 -178 Q-15 -194 0 -194 Q15 -194 15 -178 Q8 -184 0 -183 Q-8 -184 -15 -178Z',hair);}

/* =====================================================================
   SKATEBOARDING: pixel art skatepark, side view
   ===================================================================== */
var SKATER=['....cccc....','...ccccccc..','....ssss....','....ssss....','.....ss.....','...SSSSSS...','..sSSSSSSs..','.s.SSSSSS.s.','...SSSSSS...','...jjjjjj...','...jjjjjj...','...jj..jj...','...jj..jj...','..jj....jj..','..kk....kk..'];
add('skate',{n:'Skateboarding',q:0.7,head:'Land the trick!',st:'pix',dur:2300,game:skateCalc,len:10,card:skateCard,
 draw:function(P,k,gs){var s='',i,x,y;srand(41);
  var sky=['#5ea6e2','#6fb1e7','#80bcec','#93c8f1'];for(i=0;i<4;i++)s+=R(0,i*45,W,46,sky[i]);
  s+=sprite(['..wwww...','wwwwwwww.','.wwwwwwwww'],{w:'#ffffff'},5,90,40)+sprite(['...www..','wwwwwww.'],{w:'#ffffff'},5,560,70);
  function fence(x0,x1,y0){var o=R(x0,y0,x1-x0,70,'none');for(var xx=x0;xx<=x1;xx+=40)o+=R(xx,y0,5,72,'#9aa0a6');o+=R(x0,y0,x1-x0+5,5,'#9aa0a6');for(xx=x0;xx<x1;xx+=10)for(var yy=y0+5;yy<y0+70;yy+=10)o+=R(xx,yy,10,1.5,'#7f878f',' opacity=".6"')+R(xx,yy,1.5,10,'#7f878f',' opacity=".6"');return o;}
  s+=R(0,180,W,100,'#cfd5da')+R(0,180,W,4,'#e2e6e9')+Pa('M260 280 L260 230 L280 230 Q290 270 380 280Z','#b9bfc5')+Pa('M540 280 L540 236 L520 236 Q510 272 430 280Z','#b9bfc5')+fence(0,220,120)+fence(560,800,120);
  function bricks(x0,y0,w,h){var o=R(x0,y0,w,h,'#b5523b');for(var yy=y0;yy<y0+h;yy+=12){o+=R(x0,yy,w,2,'#8a3a28');for(var xx=x0+((yy-y0)/12%2)*14;xx<x0+w;xx+=28)o+=R(xx,yy,2,12,'#8a3a28');}return o;}
  s+=bricks(0,190,230,90)+bricks(560,190,240,90);
  s+=sprite(['.yy.bb.pp','y..yb.bp.p','y..ybb.pp','.yy.b.bp'],{y:'#ffd23f',b:'#29b6f6',p:'#ec407a'},5,610,215)+sprite(['gg.oo','g.go.o','ggg.oo'],{g:'#66bb6a',o:'#ff7043'},5,40,225);
  s+=R(0,280,W,240,'#a7adb3')+R(0,280,W,6,'#c4c9ce');
  s+=Pa('M0 380 L0 280 L30 280 Q30 360 150 380 Z','#c9ced3')+Pa('M800 380 L800 280 L770 280 Q770 360 650 380 Z','#c9ced3')+R(0,276,34,6,'#7d848a')+R(766,276,34,6,'#7d848a');
  /* stairs and rail */
  for(i=0;i<5;i++)s+=R(300+i*36,330+i*18,220-i*36,18,i%2?'#bfc4c9':'#b3b8bd')+R(300+i*36,330+i*18,220-i*36,3,'#d6dadd');
  s+=R(270,330,30,108,'#9ea4aa');
  s+=Ln('M282 300 L520 418','#8d949b',8)+Ln('M282 300 L520 418','#c9ced3',3)+Ln('M320 319 V340 M400 359 V380 M480 399 V420','#8d949b',6);
  s+=R(0,438,W,82,'#9aa0a6')+R(0,438,W,4,'#c4c9ce');s+=bricks(0,486,W,34);
  s+=G(P+'spk','',R(-14,0,5,5,'#ffec27')+R(-24,-6,4,4,'#ffa300')+R(-8,-10,4,4,'#ffec27')+R(-30,4,3,3,'#fff1e8'),' visibility="hidden"');
  s+=G(P+'sk','translate(120 366) scale(1.25)',sprite(SKATER,{c:'#1d2b53',s:k.skin,S:k.shirt,j:'#2b4c7e',k:'#111'},4.5,-27,-68)+G(P+'bd','',R(-34,0,68,8,'#3a2a22',' rx="3"')+R(-28,8,10,8,'#f4f4f4')+R(18,8,10,8,'#f4f4f4')));
  s+=skateHud(gs);
  s+=banner(P,'pix');return s;},
 play:function(P,ok,gb){var L=gb.last,sk=el(P,'sk'),bd=el(P,'bd'),S=1.25;
  function flip(ms,cb){tick(ms,function(p){bd.setAttribute('transform','translate(0 4) scale(1 '+n3(Math.cos(p*Math.PI*2))+') translate(0 -4) rotate('+n1(Math.sin(p*Math.PI)*-14)+')');},function(){bd.setAttribute('transform','');if(cb)cb();});}
  /* push, push, crouch, ollie onto the rail */
  kf(sk,[[0,{x:120,y:366,s:S}],[120,{x:150,y:368,s:S}],[240,{x:190,y:366,s:S}],[340,{x:226,y:368,s:S}],[420,{x:250,y:370,s:S*0.96}],[700,{x:300,y:292,s:S,a:40,e:'out'}]],function(){
   /* grind down the rail with sparks */
   var sp=el(P,'spk');show(sp,true);
   kf(sk,[[0,{x:300,y:292,s:S,r:0}],[560,{x:500,y:398,s:S,r:4,e:'lin'}]],function(){show(sp,false);
    if(ok){var tr=L.trick,air=tr==='spin'?110:tr==='ollie'?50:70,ms=tr==='spin'?520:380;
     if(tr==='flip')flip(ms);else if(tr==='heel')tick(ms,function(p){bd.setAttribute('transform','translate(0 4) scale(1 '+n3(Math.cos(p*Math.PI*2))+') translate(0 -4) rotate('+n1(Math.sin(p*Math.PI)*14)+')');},function(){bd.setAttribute('transform','');});
     else if(tr==='shove')tick(ms,function(p){bd.setAttribute('transform','scale('+n3(Math.cos(p*Math.PI))+' 1)');},function(){bd.setAttribute('transform','');});
     else if(tr==='spin')tick(ms,function(p){bd.setAttribute('transform','translate(0 4) scale('+n3(Math.cos(p*Math.PI*2))+' '+n3(Math.cos(p*Math.PI*2))+') translate(0 -4)');},function(){bd.setAttribute('transform','');});
     kf(sk,[[0,{x:500,y:398,s:S,r:0}],[ms,{x:640,y:430,s:S,r:tr==='spin'?-360:0,a:air}],[ms+80,{x:660,y:436,s:S*0.92,r:tr==='spin'?-360:0}],[ms+240,{x:700,y:432,s:S,r:tr==='spin'?-360:0}]],function(){ban(P,L.txt);if(L.mult>1||L.pts>=80)cheer(P);endBan(P,gb,'TOTAL: '+gb.cur.total+'!',900);});}
    else if(L.trick==='step'){/* the board shoots away and the skater runs it out */
     kf(bd,[[0,{x:0,y:0,r:0}],[260,{x:60,y:20,r:-20}],[800,{x:260,y:22,r:-8,e:'out'}]]);
     kf(sk,[[0,{x:500,y:398,r:0,s:S}],[200,{x:534,y:424,r:-6,s:S,a:18}],[340,{x:560,y:430,r:8,s:S,a:10}],[480,{x:584,y:430,r:-4,s:S,a:8}],[640,{x:600,y:432,r:0,s:S}]],function(){ban(P,L.txt);endBan(P,gb,'TOTAL: '+gb.cur.total+'!',900);});}
    else{flip(200,function(){kf(bd,[[0,{x:0,y:0,r:0}],[420,{x:140,y:30,r:200}]]);});kf(sk,[[0,{x:500,y:398,r:0,s:S}],[300,{x:570,y:440,r:70,s:S,a:40}],[700,{x:640,y:470,r:95,s:S}]],function(){ban(P,L.txt);endBan(P,gb,'TOTAL: '+gb.cur.total+'!',900);});}});
   tick(560,function(p){if(sp.getAttribute('visibility')==='hidden')return;var x=300+200*p,y=292+106*p;sp.setAttribute('transform','translate('+n1(x-10)+' '+n1(y+20)+')');var cs=sp.childNodes;for(var i=0;i<cs.length;i++)cs[i].setAttribute('opacity',Math.random()<.6?'1':'0');});});
  later(430,function(){flip(260);});}
});

/* =====================================================================
   SLALOM: pixel art, from above
   ===================================================================== */
var PINE=['....g....','...ggg...','..gwggg..','...ggg...','..ggwgg..','.ggggggg.','..gggwg..','.ggggggg.','ggggwgggg','....t....','....t....'];
function slX(cy){return 453-130*Math.cos(Math.PI*(cy-60)/190);}
add('slalom',{n:'Slalom',q:0.82,head:'Through the gates!',st:'pix',dur:2100,game:slalomCalc,len:10,card:runCard('Slalom',SL_M),
 draw:function(P,k,gs){var s='',i;srand(51);
  s+=R(0,0,W,H,'#eef4fb');for(i=0;i<90;i++)s+=R(rnd()*W,rnd()*H,8,3,'#dfe8f3');
  var tp={g:'#2f7d4a',w:'#ffffff',t:'#6b3f1e'};
  for(i=0;i<14;i++){s+=sprite(PINE,tp,6,-10+rnd()*120,i*38-30);s+=sprite(PINE,tp,6,690+rnd()*110,i*38-20);}
  [[150,90],[160,300],[620,140],[640,380]].forEach(function(p,ix){s+=sprite(['.hh.','.ss.','JJJJ','.JJ.','.pp.','.p.p'],{h:pick(['#e53935','#1e88e5','#7e57c2']),s:'#f1c27d',J:pick(['#ffd23f','#ef6c00','#26a69a','#ec407a']),p:'#33475b'},5,p[0],p[1]);});
  s+='<g id="'+P+'crs">';
  var ln='M'+n1(slX(-60))+' -60',cy;for(cy=-40;cy<=900;cy+=20)ln+=' L'+n1(slX(cy))+' '+cy;s+=Ln(ln,'#dde7f2',16);
  /* ski tracks already laid behind the skier, so each run carries on exactly where the last one stopped */
  var t1='',t2='';for(cy=-60;cy<=300;cy+=10){var sa=-Math.atan(130*Math.PI/190*Math.sin(Math.PI*(cy-60)/190))*0.7,ox=5*Math.cos(sa),oy=5*Math.sin(sa);t1+=(t1?' L':'M')+n1(slX(cy)-ox)+' '+n1(cy-oy);t2+=(t2?' L':'M')+n1(slX(cy)+ox)+' '+n1(cy+oy);}
  s+='<path id="'+P+'trk" d="'+t1+'" fill="none" stroke="#b9cbe0" stroke-width="3"/><path id="'+P+'trk2" d="'+t2+'" fill="none" stroke="#b9cbe0" stroke-width="3"/>';
  var gates=[[260,60,'#1e5bd8'],[520,250,'#e53935'],[270,440,'#1e5bd8'],[520,630,'#e53935'],[260,820,'#1e5bd8']];
  gates.forEach(function(g){s+=gate(g[0],g[1],g[2])+gate(g[0]+90,g[1]+6,g[2]);});
  s+='</g>';
  s+=G(P+'sk','translate('+n1(slX(300))+' 300) rotate('+n1(-Math.atan(130*Math.PI/190*Math.sin(Math.PI*240/190))*180/Math.PI*0.7)+')',sprite(['.hhh.','hgggh','.sss.','PJJJP','.JJJ.','.ppp.','.p.p.','k...k','k...k','k...k'],{h:k.shirt2,g:'#29b6f6',s:k.skin,J:k.shirt,P:'#333',p:'#1d2b53',k:'#e53935'},5,-12,-25));
  s+=G(P+'spr','translate(0 0)',sprite(['w.w..w','.wwww.','w.ww.w'],{w:'#ffffff'},6,0,0),' visibility="hidden"');
  s+=runHud('pix',gs,'GATE',SL_M);
  s+=banner(P,'pix');return s;},
 play:function(P,ok,gb){var L=gb.last,c=el(P,'crs'),sk=el(P,'sk'),sp=el(P,'spr'),t1=el(P,'trk'),t2=el(P,'trk2'),d1=t1.getAttribute('d'),d2=t2.getAttribute('d'),last=300,sprayed=0,end=ok?1:0.62;
  /* one run = two gates = one full lap of the course pattern (380), so the next run starts from exactly this picture */
  function pose(q){var cy=300+380*q,x=slX(cy),dx=130*Math.PI/190*Math.sin(Math.PI*(cy-60)/190);
   if(!ok){var u=Math.max(0,Math.min(1,(q-0.28)/0.3));u=u*u*(3-2*u);x+=110*u;dx=dx*(1-u)+u*0.9;}
   return {cy:cy,x:x,r:-Math.atan(dx)*180/Math.PI*0.7};}
  tick((ok?[0,1900,1700,1500,1350][L.s]:1500)*end,function(p){var q=p*end,o=pose(q),cy;c.setAttribute('transform','translate(0 '+n1(-380*q)+')');
   sk.setAttribute('transform',tf({x:o.x,y:300,r:o.r}));
   for(cy=last+10;cy<=o.cy;cy+=10){var oo=pose((cy-300)/380),a=oo.r*Math.PI/180,ox=5*Math.cos(a),oy=5*Math.sin(a);d1+=' L'+n1(oo.x-ox)+' '+n1(cy-oy);d2+=' L'+n1(oo.x+ox)+' '+n1(cy+oy);last=cy;}
   t1.setAttribute('d',d1);t2.setAttribute('d',d2);
   var gt=o.cy>=626?2:o.cy>=436?1:0;if(ok&&gt>sprayed){sprayed=gt;sp.setAttribute('transform','translate('+n1(o.x-50)+' 296)');show(sp,true);later(260,function(){show(sp,false);});}
  },function(){
   var fin=gb.pause?'FINISH! '+fmt1(gb.cur.total)+'s':'';if(ok){ban(P,L.txt);endBan(P,gb,fin,700);return;}
   var o=pose(end);if(gb.count%2){sp.setAttribute('transform','translate('+n1(o.x-30)+' 304)');show(sp,true);kf(sk,[[0,{x:o.x,y:300,r:o.r}],[240,{x:o.x+22,y:312,r:62,e:'out'}],[520,{x:o.x+30,y:316,r:50}]],function(){show(sp,false);ban(P,L.txt);endBan(P,gb,fin,700);});return;}
   sp.setAttribute('transform','translate('+n1(o.x+4)+' 300)');show(sp,true);
   kf(sk,[[0,{x:o.x,y:300,r:o.r}],[220,{x:o.x+30,y:318,r:-75,e:'out'}],[420,{x:o.x+44,y:326,r:-95,e:'out'}]],function(){ban(P,L.txt);endBan(P,gb,fin,700);});});}
});
function gate(x,y,c){return R(x,y,6,46,c)+R(x+30,y,6,46,c)+R(x+6,y+2,24,22,c)+R(x+6,y+2,24,4,shade(c,0.3))+El(x+18,y+50,26,6,'rgba(120,150,190,.25)');}

/* =====================================================================
   AMERICAN FOOTBALL: flat cartoon stadium, field goal
   ===================================================================== */
add('amfootball',{n:'American football',q:0.85,head:'Field goal!',st:'bold',dur:2300,game:afCalc,len:10,card:afCard,
 draw:function(P,k,gs){var s='',i;srand(61);
  s+='<defs><linearGradient id="'+P+'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#82bfe9"/><stop offset="1" stop-color="#d7ecf7"/></linearGradient></defs>';
  s+=R(0,0,W,260,'url(#'+P+'sky)');
  [[120,60],[650,40]].forEach(function(c){s+=G('','translate('+c[0]+' '+c[1]+')',El(0,12,80,16,'#fff')+C(-28,0,24,'#fff')+C(10,-10,32,'#fff')+C(44,2,22,'#fff'),' opacity=".9"');});
  [[80,96,-12],[720,96,12]].forEach(function(f){s+=G('','translate('+f[0]+' '+f[1]+') rotate('+f[2]+')',R(-4,10,8,70,'#5d6d7e')+R(-42,-26,84,40,'#e6edf3',' rx="5"'+st('#5d6d7e',3))+(function(){var o='';for(var r=0;r<3;r++)for(var c=0;c<6;c++)o+=C(-31+c*12.4,-16+r*11,4,'#fffbe0');return o;})());});
  s+=Pa('M0 176 Q400 120 800 176 L800 196 Q400 142 0 196 Z','#2e4a6b')+Pa('M0 196 Q400 142 800 196 L800 300 L0 300 Z','#40648c');
  s+=G(P+'crowd','',crowdDots(0,800,190,292,10,2.8,['#e57373','#ffd54f','#ffffff','#64b5f6','#81c784','#ffb74d']));
  for(i=0;i<3;i++)s+=Ln('M0 '+(222+i*26)+' Q400 '+(172+i*28)+' 800 '+(222+i*26),'#2e4a6b',4);
  s+=R(0,292,W,16,'#2b5d8c');
  s+=R(0,308,W,H-308,'#58a84e');
  s+=Pg('0,318 800,318 800,346 0,346','#e07a2e');
  var VY=230;function px(x,y){return 400+(x-400)*((y-VY)/(H-VY));}
  for(i=0;i<6;i++){var y=346+i*i*6+i*14;s+=Ln('M0 '+y+' H800','#ffffff',3,' opacity=".85"');}
  for(i=-3;i<=3;i+=6)for(var yy=350;yy<520;yy+=14)s+=Ln('M'+n1(px(400+i*40,yy))+' '+yy+' h'+(4+ (yy-346)/14),'#ffffff',3,' opacity=".7"');
  /* goalposts */
  s+=R(390,250,20,80,'#f2c12e',st('#b8860b',2))+R(386,300,28,40,'#e53935',' rx="6"')+R(270,240,260,14,'#f2c12e',st('#b8860b',2))+R(270,60,14,194,'#f2c12e',st('#b8860b',2))+R(516,60,14,194,'#f2c12e',st('#b8860b',2));
  /* referee */
  s+=G(P+'ref','translate(690 340)',El(0,2,22,5,'rgba(0,0,0,.2)')+Ln('M-6 -30 V-2 M6 -30 V-2','#222',8)+R(-12,-62,24,34,'#ffffff')+Ln('M-8 -62 V-28 M0 -62 V-28 M8 -62 V-28','#222',3)+
   G(P+'ra1','translate(-12 -58)',Ln('M0 0 L-6 24','#ffffff',7))+G(P+'ra2','translate(12 -58)',Ln('M0 0 L6 24','#ffffff',7))+C(0,-72,9,'#d9a066')+R(-10,-84,20,7,'#ffffff',' rx="3"'));
  s+=El(400,500,46,10,'#222',' opacity=".5"')+R(380,482,40,16,'#333',' rx="6"');
  s+=G(P+'kleg','translate(200 720) rotate(-30) scale(.76)',Ln('M0 0 L0 -250','#1b2838',46)+Ln('M0 0 L0 -250',k.skin,36)+Ln('M0 -150 L0 -240','#1b2838',46)+Ln('M0 -150 L0 -238',k.socks,36)+Ln('M0 0 L0 -70','#1b2838',50)+Ln('M0 0 L0 -68',k.shorts==='#ffffff'?shade(k.shirt,-0.3):k.shorts,40)+Pa('M-24 -244 Q-26 -272 0 -274 L44 -266 Q58 -262 56 -244 Z',k.boots,st('#1b2838',5)));
  s+=G(P+'ball','translate(400 450)',El(0,0,28,42,'#8b4a26',st('#4e2a14',3))+Ln('M0 -26 V26','#ffffff',3)+Ln('M-6 -16 H6 M-6 -8 H6 M-6 0 H6 M-6 8 H6 M-6 16 H6','#ffffff',2.5)+Pa('M-24 -18 Q0 -26 24 -18','none',st('#ffffff',3)));
  s+=afHud(gs);
  s+=banner(P,'bold');return s;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'ball'),lg=el(P,'kleg'),tx=ok?(L.post?288:[0,400,372,424,400][L.s]):L.miss==='left'?252:L.miss==='right'?548:L.miss==='post'?524:400,ty=ok?150:L.miss==='short'?236:L.miss==='post'?140:120;
  /* two steps in, plant, and the leg swings through the ball */
  kf(lg,[[0,{x:200,y:720,r:-30,s:.76}],[200,{x:240,y:690,r:-38,s:.76,a:10}],[380,{x:286,y:662,r:-48,s:.76,a:10}],[480,{x:300,y:652,r:30,s:.76,e:'in'}],[700,{x:306,y:648,r:70,s:.76,e:'out'}],[1100,{x:300,y:656,r:60,s:.76}],[1500,{x:200,y:780,r:20,s:.76}]]);
  later(470,function(){
   /* end over end: the ball's height squashes as it tumbles */
   tick(900,function(p){var q=p*(2-p),x=400+(tx-400)*q,y=450+(ty-450)*q-60*4*p*(1-p),sc=1+(.28-1)*q,t=Math.abs(Math.cos(p*Math.PI*5));
    b.setAttribute('transform','translate('+n1(x)+' '+n1(y)+') scale('+sc.toFixed(3)+' '+(sc*(0.35+0.65*t)).toFixed(3)+')');},function(){
    if(ok){kf(el(P,'ra1'),[[0,{x:-12,y:-58,r:0}],[200,{x:-12,y:-58,r:160}]]);kf(el(P,'ra2'),[[0,{x:12,y:-58,r:0}],[200,{x:12,y:-58,r:-160}]]);cheer(P);ban(P,L.txt);endBan(P,gb,'POINTS: '+gb.cur.total+'!',1000);kf(b,L.post?[[0,{x:tx,y:ty,s:.28}],[340,{x:tx+60,y:ty+20,s:.2,a:16}]]:[[0,{x:tx,y:ty,s:.28}],[300,{x:tx,y:ty-30,s:.2}]]);}
    else{kf(b,[[0,{x:tx,y:ty,s:.28,r:0}],[500,{x:L.miss==='left'?160:L.miss==='right'?640:L.miss==='post'?600:404,y:L.miss==='short'||L.miss==='post'?330:260,s:.3,r:160,a:30,e:'out'}]]);
     kf(el(P,'ra1'),[[0,{x:-12,y:-58,r:0}],[200,{x:-12,y:-58,r:90}],[400,{x:-12,y:-58,r:60}],[600,{x:-12,y:-58,r:90}]]);ban(P,L.txt);endBan(P,gb,'POINTS: '+gb.cur.total+'!',1000);}});});}
});

/* =====================================================================
   CURLING: clean flat, looking down the ice
   ===================================================================== */
add('curling',{n:'Curling',q:0.82,head:'Hit the button!',st:'navy',dur:2200,game:curlCalc,len:8,card:curlCard,
 draw:function(P,k,gs){var s='',i;
  s+=R(0,0,W,H,'#2a4f7a');
  function ix(x,y){return 400+(x-400)*(0.45+0.55*y/H);}
  s+=Pg(n1(ix(150,0))+',0 '+n1(ix(650,0))+',0 650,520 150,520','#eaf3fa')+Pg(n1(ix(110,0))+',0 '+n1(ix(150,0))+',0 150,520 110,520','#4f86c1')+Pg(n1(ix(650,0))+',0 '+n1(ix(690,0))+',0 690,520 650,520','#4f86c1');
  s+=Pg(n1(ix(70,0))+',0 '+n1(ix(110,0))+',0 110,520 70,520','#8fb6dd')+Pg(n1(ix(690,0))+',0 '+n1(ix(730,0))+',0 730,520 690,520','#8fb6dd');
  for(i=0;i<20;i++){var y=20+i*26;s+=Ln('M'+n1(ix(170,y))+' '+y+' l'+(20+i)+' 4','#d7e6f2',2);}
  s+=Ln('M400 0 V520','#9db7cf',2)+Ln('M'+n1(ix(150,100))+' 100 H'+n1(ix(650,100)),'#9db7cf',3)+Ln('M'+n1(ix(150,330))+' 330 H'+n1(ix(650,330)),'#d9534f',4);
  var hx=400,hy=150,sc=0.62;[[120,'#4f86c1'],[82,'#ffffff'],[46,'#e0574f'],[16,'#ffffff']].forEach(function(r){s+=El(hx,hy,r[0]*sc*1.6,r[0]*sc*0.62,r[1],st('#c8d8e6',1.5));});
  s+=El(400,560,240,80,'#4f86c1')+El(400,560,160,54,'#ffffff');
  gs.cur.t.forEach(function(r){if(!r.ok)return;var a=r.ang*Math.PI/180;s+=G('','translate('+n1(400+Math.cos(a)*r.rad*.99)+' '+n1(150+Math.sin(a)*r.rad*.384)+') scale(.56)',curlStone(k));});
  s+=G(P+'sw1','translate(300 330)',sweeper('#ffffff','#2b4c7e','#f1c27d','#2b1a10',1,P+'br1'));
  s+=G(P+'sw2','translate(500 320)',sweeper(k.shirt,'#1e2a44',k.skin,k.hair,-1,P+'br2'));
  s+=G(P+'st','translate(400 470)',curlStone(k,P+'sth'));
  s+=curlHud(gs);
  s+=banner(P,'navy');return s;},
 idle:function(P,f){var a=el(P,'br1'),b=el(P,'br2');if(!a)return false;var fast=el(P,'sw1')._fast,r=fast?Math.sin(f/1.6)*26:Math.sin(f/9)*8;a.setAttribute('transform','translate(-20 -40) rotate('+n1(r)+')');b.setAttribute('transform','translate(20 -40) rotate('+n1(-r)+')');return true;},
 play:function(P,ok,gb){var L=gb.last,a0=(L.ang||0)*Math.PI/180,tx=ok?400+Math.cos(a0)*L.rad*.99:(L.far?418:392),ty=ok?150+Math.sin(a0)*L.rad*.384:(L.far?40:262),ts=ok?.56:(L.far?.42:.72),st=el(P,'st'),s1=el(P,'sw1'),s2=el(P,'sw2');s1._fast=s2._fast=true;
  /* the stone stays flat on the ice and glides, curling in at the end; only the handle turns as it spins */
  var hd=el(P,'sth');tick(1400,function(p){var th=(1-Math.pow(1-p,2))*Math.PI*1.25;hd.setAttribute('transform','translate(3 0) scale('+n3(Math.cos(th))+' 1) translate(-3 0)');});
  kf(st,[[0,{x:400,y:470,s:1,r:0}],[500,{x:384,y:470-(470-ty)*.55,s:1-(1-ts)*.55,r:0,e:'lin'}],[1000,{x:392+(tx-392)*.4,y:470-(470-ty)*.86,s:1-(1-ts)*.86,r:0,e:'out'}],[1400,{x:tx,y:ty,s:ts,r:0,e:'out'}]],function(){ban(P,L.txt);if(L.pts>=2)cheer(P);endBan(P,gb,'POINTS: '+gb.cur.total+'!',1000);});
  kf(s1,[[0,{x:300,y:330}],[500,{x:316,y:256}],[1100,{x:330,y:180,e:'out'}]]);kf(s2,[[0,{x:500,y:320}],[500,{x:486,y:246}],[1100,{x:470,y:170,e:'out'}]],function(){s1._fast=s2._fast=false;});}
});
function sweeper(shirt,trous,sk,hair,f,brId){return El(0,2,30,7,'rgba(0,0,0,.15)')+Ln('M-6 -34 L-16 -14 L-26 -2 M6 -34 L18 -14 L24 -2',trous,10)+
 Pa('M-14 -82 Q0 -88 14 -82 L12 -34 H-12 Z',shirt,st('#b9c9d9',1.5))+G(brId,'translate('+(f*-20)+' -40)',Ln('M0 -30 L'+(f*20)+' 36','#b07a3c',5)+R(f*20-16,32,32,9,'#2b4c7e',' rx="3"'))+
 Ln('M-10 -76 L'+(f*-8)+' -56 M10 -76 L'+(f*-4)+' -60',shirt,8)+C(0,-94,11,sk)+Pa('M-11 -96 Q-10 -108 0 -108 Q10 -108 11 -96Z',hair);}

/* =====================================================================
   BOBSLEIGH: smooth shaded "3D" look, behind the sled
   ===================================================================== */
/* bobsleigh corners: track centre bends away; curv>0 means a right-hand bend at that point (so the sled rides up the left, outside wall) */
var BOBC=[{n:'RIGHT-HANDER',k:'q',d:1,A:230},{n:'LEFT-HANDER',k:'q',d:-1,A:230},{n:'S-BEND',k:'s',d:1,A:170},{n:'HAIRPIN!',k:'q',d:1,A:330},{n:'LEFT KINK',k:'q',d:-1,A:140},{n:'S-BEND',k:'s',d:-1,A:170},{n:'BIG LEFT',k:'q',d:-1,A:330},{n:'RIGHT KINK',k:'q',d:1,A:140}];
function bobY(t){return 520-298*t;}
function bobHw(t){return 270*(1-t)+27*t;}
function bobCx(c,t){return c.k==='s'?455+c.d*c.A*Math.sin(1.6*Math.PI*t)*0.7:455+c.d*c.A*t*t;}
function bobCurv(c,t){var e=0.02,a=bobCx(c,Math.max(0,t-e)),b=bobCx(c,t),d=bobCx(c,Math.min(1,t+e)),k=(d-2*b+a)/(e*e),m=c.k==='s'?c.A*0.7*Math.pow(1.6*Math.PI,2):2*c.A;return Math.max(-1,Math.min(1,k/m));}
add('bobsleigh',{n:'Bobsleigh',q:0.88,head:'Bobsleigh run!',st:'flat',dur:2100,game:bobCalc,len:10,card:runCard('Bobsleigh',BOB_M),
 draw:function(P,k,gs){var s='',i;srand(71);
  s+='<defs><linearGradient id="'+P+'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f8fae"/><stop offset="1" stop-color="#c9d9e6"/></linearGradient>'+
  '<linearGradient id="'+P+'ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7e3f2"/><stop offset="1" stop-color="#8fbfdc"/></linearGradient>'+
  '<linearGradient id="'+P+'wl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f2f8fc"/><stop offset="1" stop-color="#a9cde3"/></linearGradient>'+
  '<linearGradient id="'+P+'wr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a9cde3"/><stop offset="1" stop-color="#f2f8fc"/></linearGradient>'+
  '<linearGradient id="'+P+'sb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+shade(k.shirt,-0.45)+'"/><stop offset=".45" stop-color="'+shade(k.shirt,0.25)+'"/><stop offset="1" stop-color="'+shade(k.shirt,-0.5)+'"/></linearGradient>'+
  '<radialGradient id="'+P+'hm" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8f9aa3"/></radialGradient></defs>';
  s+=R(0,0,W,200,'url(#'+P+'sky)')+Pa('M0 170 L120 110 L210 150 L330 90 L470 160 L600 100 L800 160 V220 H0Z','#e8f0f6')+R(0,200,W,320,'#f1f6fa');
  function tree(x,y,sc){return G('','translate('+x+' '+y+') scale('+sc+')',R(-5,-8,10,24,'#4a3426')+Pg('-40,0 40,0 0,-46','#2f5d4a')+Pg('-40,0 0,-46 0,0','#244a3b')+Pg('-32,-30 32,-30 0,-76','#386b56')+Pg('-32,-30 0,-76 0,-30','#2b5747')+Pg('-22,-58 22,-58 0,-100','#41785f')+Pa('M-30 -2 Q0 -14 30 -2 L24 -6 Q0 -16 -24 -6Z','#ffffff')+Pa('M-22 -32 Q0 -42 22 -32 L16 -36 Q0 -44 -16 -36Z','#ffffff'));}
  var ts=[[40,260,1.3],[140,230,1],[230,210,.75],[600,215,.8],[690,240,1.1],[770,280,1.4],[320,200,.5],[520,200,.55]];ts.forEach(function(t){s+=tree(t[0],t[1],t[2]);});
  /* this corner's shape: the track bends away left or right, and the outside wall is banked higher */
  var cn=BOBC[gs.count%BOBC.length],Lw=[],Rw=[],Lf=[],Rf=[],q,tt;
  for(q=0;q<=20;q++){tt=q/20;var y=bobY(tt),c=bobCx(cn,tt),h=bobHw(tt),cv=bobCurv(cn,tt),wl=h*(0.6+(cv>0?0.7*cv:0)),wr=h*(0.6+(cv<0?-0.7*cv:0));
   Lw.push(n1(c-h-wl)+' '+n1(y));Lf.push(n1(c-h)+' '+n1(y));Rf.push(n1(c+h)+' '+n1(y));Rw.push(n1(c+h+wr)+' '+n1(y));}
  function rev(a){return a.slice().reverse();}
  s+=Pa('M'+Lw.join(' L')+' L'+rev(Lf).join(' L')+'Z','url(#'+P+'wl)')+Pa('M'+Rw.join(' L')+' L'+rev(Rf).join(' L')+'Z','url(#'+P+'wr)');
  s+=Pa('M'+Lf.join(' L')+' L'+rev(Rf).join(' L')+'Z','url(#'+P+'ice)');
  s+=Ln('M'+Lw.join(' L'),'#ffffff',8)+Ln('M'+Rw.join(' L'),'#ffffff',8)+Ln('M'+Lf.join(' L'),'#a9cde3',3)+Ln('M'+Rf.join(' L'),'#a9cde3',3);
  s+='<g id="'+P+'scr">';for(i=0;i<9;i++){tt=0.05+i*0.09;var sx=bobCx(cn,tt)+(rnd()-0.5)*bobHw(tt)*0.8;s+=Ln('M'+n1(sx)+' '+n1(bobY(tt))+' l'+n1(rnd()*20-10)+' '+n1(10+16*(1-tt)),'#e6f4fb',2,' opacity=".8"');}s+='</g>';
  s+=G('','translate(12 78)',R(0,0,180,40,'#ffffff',' rx="14"'+st('#d5dde5',2))+Tx(90,27,cn.n,19,'#24364f','Fredoka,Arial',' font-weight="700"'));
  s+=G(P+'sled','translate(480 440) scale(.8)',El(0,40,90,14,'rgba(40,80,110,.25)')+Ln('M-50 30 V48 M50 30 V48','#5b6670',6)+
   Pa('M-70 30 Q-74 -40 -40 -80 Q0 -100 40 -80 Q74 -40 70 30 Q0 44 -70 30Z','url(#'+P+'sb)')+Pa('M-50 20 Q-54 -30 -28 -60 Q0 -72 28 -60 Q54 -30 50 20Z','#1d2733')+
   C(0,-46,17,'url(#'+P+'hm)')+C(0,-18,19,'url(#'+P+'hm)')+C(0,12,21,'url(#'+P+'hm)')+R(-22,22,44,14,shade(k.shirt,-0.2),' rx="5"')+Pa('M-60 -10 Q-64 -50 -36 -74','none',st('rgba(255,255,255,.45)',5))+Tx(0,44,k.num,18,'#ffffff',null,' font-weight="700"'));
  s+=runHud('flat',gs,'CORNER',BOB_M);
  s+=banner(P,'flat');return s;},
 idle:function(P,f){var c=el(P,'scr');if(!c)return false;c.setAttribute('transform','translate(0 '+((f*6)%44)+')');return true;},
 play:function(P,ok,gb){var L=gb.last,sl=el(P,'sled'),cn=BOBC[(gb.count-1)%BOBC.length],fin=gb.pause?'FINISH! '+fmt1(gb.cur.total)+'s':'';
  /* follow the bend: the sled rides up the outside wall, higher and quicker for a quick answer; a wrong answer clips the wall and wobbles */
  var bank=ok?[0,0.35,0.6,0.85,1.1][L.s]:1.5,ms=ok?[0,1500,1400,1300,1200][L.s]:1600;
  tick(ms,function(p){var tt=ok?0.94*p:(p<0.45?0.4*p/0.45:0.4+0.1*(p-0.45)/0.55),h=bobHw(tt),cv=bobCurv(cn,tt),env=Math.sin(Math.PI*Math.min(1,tt/0.94));
   var u=-cv*bank*env,r=-u*20;if(!ok&&p>0.45){var w=(p-0.45)/0.55;u=-bobCurv(cn,tt)*(1.5-1.2*w);r=Math.sin(w*Math.PI*3)*18*(1-w);}
   sl.setAttribute('transform',tf({x:bobCx(cn,tt)+u*h,y:bobY(tt)-Math.max(0,Math.abs(u)-0.8)*h*0.25+46*h/270,r:r,s:0.8*h/270}));},
   function(){ban(P,L.txt);endBan(P,gb,fin,500);});}
});

/* =====================================================================
   Comic style: ski jump, high jump, javelin
   ===================================================================== */
function comicBg(P,c1,c2,dot,cx,cy){var s='<defs><pattern id="'+P+'ht" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="3.2" fill="'+dot+'" opacity=".45"/></pattern>'+
 '<pattern id="'+P+'ht2" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.2" fill="#000" opacity=".3"/></pattern></defs>'+R(0,0,W,H,c1);
 for(var i=0;i<28;i++){var a1=i/28*Math.PI*2,a2=(i+.5)/28*Math.PI*2;s+=Pg(cx+','+cy+' '+n1(cx+1000*Math.cos(a1))+','+n1(cy+1000*Math.sin(a1))+' '+n1(cx+1000*Math.cos(a2))+','+n1(cy+1000*Math.sin(a2)),c2);}
 return s+R(0,0,W,H,'url(#'+P+'ht)');}
var INK='#111111';
function comicAthlete(k,pose){var sk=k.skin,o=st(INK,4);
 if(pose==='fly')return Ln('M-46 6 L58 -6 M-46 16 L58 4',INK,7)+Ln('M-46 6 L58 -6 M-46 16 L58 4','#ff5252',3)+
  Pa('M-30 0 Q-10 -18 26 -22 L30 -10 Q0 -2 -28 10Z',k.shirt,o)+Ln('M-30 4 L-44 10',INK,10)+Ln('M-30 4 L-44 10',k.shorts==='#ffffff'?'#1e2a44':k.shorts,6)+
  C(36,-24,12,k.shirt2,o)+R(36,-28,12,6,'#29b6f6',st(INK,2))+Ln('M10 -14 L-10 -2',INK,8)+Ln('M10 -14 L-10 -2',sk,4);
 /* standing / running pose, origin at feet */
 return Ln('M-4 -46 L-14 -22 L-26 -4',INK,13)+Ln('M-4 -46 L-14 -22 L-26 -4',sk,7)+Ln('M6 -46 L18 -24 L12 -2',INK,13)+Ln('M6 -46 L18 -24 L12 -2',sk,7)+
  Pa('M-12 -60 H14 L16 -42 H-14 Z',k.shorts==='#ffffff'?'#1e2a44':k.shorts,o)+Pa('M-14 -100 Q0 -106 16 -100 L16 -58 H-14 Z',k.shirt,o)+Tx(1,-72,k.num,16,k.shirt2,null,' font-weight="700"')+
  (pose==='jav'?'':Ln('M12 -94 L28 -76 L38 -86',INK,11)+Ln('M12 -94 L28 -76 L38 -86',sk,6))+Ln('M-10 -94 L-24 -76 L-20 -62',INK,11)+Ln('M-10 -94 L-24 -76 L-20 -62',sk,6)+
  C(2,-116,14,sk,o)+Pa('M-12 -118 Q-12 -134 2 -134 Q16 -134 16 -118 Q8 -124 2 -123 Q-6 -124 -12 -118Z',k.hair,st(INK,2));}

add('skijump',{n:'Ski jump',q:0.74,head:'Ski jump!',st:'comic',dur:2300,game:sjCalc,len:8,card:bestCard('Ski jump'),
 draw:function(P,k,gs){var s=comicBg(P,'#7b1fa2','#9c27b0','#ce93d8',600,120);
  s+=Pa('M0 250 L120 150 L200 210 L330 110 L470 220 L600 130 L800 240 V520 H0Z','#e1f5fe',st(INK,5))+R(0,250,W,270,'url(#'+P+'ht2)',' opacity=".25"');
  s+=Pa('M-20 90 L300 250 L300 276 L-20 120 Z','#ffffff',st(INK,6))+Pa('M300 250 L330 254 L330 270 L300 276Z','#ff5252',st(INK,4))+Ln('M40 140 V300 M160 200 V320 M260 248 V330',INK,6);
  s+=Pa('M300 300 Q500 330 620 410 Q700 460 820 470 V520 H300Z','#ffffff',st(INK,6))+Pa('M330 320 Q500 350 620 430 Q700 480 820 490 V520 H330Z','#b3e5fc');
  [[430,'90'],[500,'100'],[570,'110'],[640,'K120']].forEach(function(m,ix){var y=sjY(m[0]);s+=Ln('M'+m[0]+' '+n1(y-14)+' L'+(m[0]+10)+' '+n1(y+24),ix===3?'#ff1744':'#1e5bd8',6)+Tx(m[0]+10,y-20,m[1],22,ix===3?'#ff1744':'#1e5bd8','Bangers,Impact,Arial',' stroke="#111" stroke-width="1"');});
  s+=G(P+'jp','translate(30 98) rotate(28)',comicAthlete(k,'fly'));
  s+=G(P+'puf','translate(0 0)',C(0,0,26,'#ffffff',st(INK,4))+C(-28,8,18,'#ffffff',st(INK,4))+C(26,6,20,'#ffffff',st(INK,4)),' visibility="hidden"');
  s+=bestHud('comic',gs,'JUMP');
  s+=banner(P,'comic');return s;},
 play:function(P,ok,gb){var L=gb.last,j=el(P,'jp'),pf=el(P,'puf');
  tick(650,function(q){var e=q*q;j.setAttribute('transform',tf({x:30+270*e,y:98+142*e+(q>.15?Math.sin(q*70)*1.3:0),r:28}));},function(){
   var tx=sjX(L.d),ty=sjY(tx)-26,T=ok?Math.max(700,700+(L.d-100)*12):620;
   tick(T,function(q){var x=300+(tx-300)*q,y=240+(ty-240)*Math.pow(q,1.45)-(ok?34:16)*Math.sin(Math.PI*q),
    r=q<.15?28-16*q/.15:q<.75?12+Math.sin(q*14)*1.5:12+(ok||L.safe?16:40)*(q-.75)/.25;j.setAttribute('transform',tf({x:x,y:y,r:r}));},function(){
    if(ok||L.safe){pf.setAttribute('transform',tf({x:tx+10,y:ty+22,s:.3}));show(pf,true);kf(pf,[[0,{x:tx+10,y:ty+22,s:.3}],[350,{x:tx-10,y:ty+16,s:.75,e:'out'}]],function(){show(pf,false);});
     kf(j,[[0,{x:tx,y:ty,r:28}],[120,{x:Math.min(tx+18,716),y:ty+14,r:30,e:'out'}],[260,{x:Math.min(tx+40,724),y:ty+18,r:26}],[520,{x:Math.min(tx+50,730),y:sjY(Math.min(tx+50,730))-2,r:22,e:'out'}]]);ban(P,L.txt);endBan(P,gb,'BEST: '+gb.cur.best+' m!',1000);}
    else{pf.setAttribute('transform','translate('+tx+' '+(ty+20)+')');show(pf,true);kf(j,[[0,{x:tx,y:ty,r:52}],[260,{x:tx+30,y:ty+12,r:220,a:24}],[520,{x:tx+56,y:ty+28,r:380,a:12,e:'out'}]]);ban(P,L.txt);endBan(P,gb,'BEST: '+gb.cur.best+' m!',1000);}});});}
});

add('highjump',{n:'High jump',q:0.72,head:'High jump!',st:'comic',dur:2200,game:hjCalc,card:hjCard,
 draw:function(P,k,gs){var by=236-(gs.cur.h-150)*0.8,s=comicBg(P,'#ff8f00','#ffb300','#e65100',420,160);
  s+=Pa('M0 250 L0 170 L160 150 L160 130 L640 130 L640 150 L800 170 V250Z','#1565c0',st(INK,5))+R(0,150,W,100,'url(#'+P+'ht2)');
  s+=R(0,250,W,270,'#d84315',st(INK,4))+R(0,250,W,270,'url(#'+P+'ht2)',' opacity=".4"');for(var i=0;i<4;i++)s+=Ln('M0 '+(300+i*56)+' H800','#ffffff',4,' opacity=".7"');
  s+=Pa('M470 360 L760 360 L790 420 L500 420Z','#1e88e5',st(INK,5))+Pa('M470 360 L760 360 L760 330 L470 330Z','#42a5f5',st(INK,5));
  s+=R(470,140,10,220,'#eeeeee',st(INK,3))+R(740,130,10,230,'#eeeeee',st(INK,3));
  s+=G(P+'bar','translate(475 '+n1(by)+')',R(0,-4,270,8,'#ffffff',st(INK,3))+R(40,-4,30,8,'#ff1744')+R(120,-4,30,8,'#ff1744')+R(200,-4,30,8,'#ff1744'));
  s+=G(P+'at','translate(150 400)',comicAthlete(k,'run'));
  s+=hjHud(gs);
  s+=banner(P,'comic');return s;},
 play:function(P,ok,gb,ga){var L=gb.last,a=el(P,'at'),bar=el(P,'bar'),by=236-(ga.cur.h-150)*0.8;
  tick(700,function(q){var e=q*(.55+.45*q);a.setAttribute('transform',tf({x:150+270*e,y:400-10*e+Math.sin(Math.PI*q)*16-Math.abs(Math.sin(q*Math.PI*5))*9,r:-7*Math.sin(Math.PI*q)-(q>.8?(q-.8)*30:0)}));},function(){
   var hy=ok?by-(L.s>=3?30:L.s===2?22:12):by+4;
   kf(a,[[0,{x:420,y:390,r:-6}],[130,{x:442,y:394,r:6,s:.97,e:'out'}],[300,{x:490,y:hy+70,r:50,s:1,e:'out'}],[480,{x:535,y:hy,r:90}],[640,{x:575,y:hy+10,r:112}],
    [880,{x:596,y:300,r:120,e:'in'}],[960,{x:599,y:292,r:121,e:'out'}],[1060,{x:600,y:298,r:122}]],function(){ban(P,L.txt);if(L.end)endBan(P,gb,'BEST: '+(gb.cur.best?hm(gb.cur.best):'-'),1000);});
   if(ok&&L.s===1)later(520,function(){kf(bar,[[0,{x:475,y:by,r:0}],[100,{x:475,y:by-3,r:-1.5}],[220,{x:475,y:by+2,r:1}],[340,{x:475,y:by,r:0}]]);});
   if(!ok)later(470,function(){kf(bar,[[0,{x:475,y:by,r:0}],[160,{x:490,y:by+34,r:6,e:'in'}],[380,{x:520,y:350,r:14,e:'in'}],[460,{x:522,y:336,r:13,e:'out'}],[540,{x:524,y:350,r:14,e:'in'}]]);});});}
});

/* javelin: the throwing arm is drawn on its own so the hand really holds the javelin's grip.
   Shoulder is at (12,-94) on the athlete; upper arm and forearm 27 each; the elbow bends down and back */
function jArmPath(ax,ay,ar,hx,hy){var a=ar*Math.PI/180,sx=ax+12*Math.cos(a)+94*Math.sin(a),sy=ay+12*Math.sin(a)-94*Math.cos(a),dx=hx-sx,dy=hy-sy,d=Math.sqrt(dx*dx+dy*dy)||1,L=27;
 if(d>2*L-1){hx=sx+dx/d*(2*L-1);hy=sy+dy/d*(2*L-1);d=2*L-1;}var h=Math.sqrt(Math.max(0,L*L-d*d/4)),mx=(sx+hx)/2,my=(sy+hy)/2,nx=-dy/d,ny=dx/d;if(ny<0){nx=-nx;ny=-ny;}
 return 'M'+n1(sx)+' '+n1(sy)+' L'+n1(mx+nx*h)+' '+n1(my+ny*h)+' L'+n1(hx)+' '+n1(hy);}
function trOf(e){var t=e.getAttribute('transform')||'',m=t.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/),r=t.match(/rotate\(([-\d.]+)/);return {x:m?+m[1]:0,y:m?+m[2]:0,r:r?+r[1]:0};}
function jArmSet(P,held){if(!el(P,'at')||!el(P,'jv')||!el(P,'arm1'))return;var a=trOf(el(P,'at')),j=trOf(el(P,'jv')),hx,hy;
 if(held){hx=j.x;hy=j.y;}else{var ra=a.r*Math.PI/180;hx=a.x+34*Math.cos(ra)+62*Math.sin(ra);hy=a.y+34*Math.sin(ra)-62*Math.cos(ra);}
 var d=jArmPath(a.x,a.y,a.r,hx,hy);el(P,'arm1').setAttribute('d',d);el(P,'arm2').setAttribute('d',d);}
add('javelin',{n:'Javelin',q:0.7,head:'Javelin throw!',st:'comic',dur:2300,game:javCalc,len:8,card:bestCard('Javelin'),
 draw:function(P,k,gs){var s=comicBg(P,'#00897b','#26a69a','#004d40',600,100);
  s+=Pa('M0 230 Q400 200 800 230 V520 H0Z','#7cb342',st(INK,5))+R(0,230,W,290,'url(#'+P+'ht2)',' opacity=".25"');
  [[300,'40m'],[400,'50m'],[500,'60m'],[600,'70m'],[700,'80m']].forEach(function(m){s+=Pa('M'+m[0]+' 222 Q'+(m[0]+30)+' 380 '+(m[0]-20)+' 520','none',st('#ffffff',5))+Tx(m[0]+4,258,m[1],30,'#ffffff','Bangers,Impact,Arial',st(INK,1.5));});
  s+=R(0,440,240,24,'#d84315',st(INK,4))+Ln('M240 436 V468','#ffffff',6);
  s+=G(P+'at','translate(110 452)',comicAthlete(k,'jav'));
  /* carried above the shoulder, tip up, hand by the ear */
  s+=G(P+'jv','translate(114 332) rotate(-14)',Ln('M-60 0 H70',INK,8)+Ln('M-60 0 H70','#eceff1',4)+Pg('70,-4 90,0 70,4',INK)+R(-6,-4,14,8,'#ff5252',st(INK,2)));
  var ad=jArmPath(110,452,0,114,332);s+='<path id="'+P+'arm1" d="'+ad+'" fill="none" stroke="'+INK+'" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path id="'+P+'arm2" d="'+ad+'" fill="none" stroke="'+k.skin+'" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  s+=bestHud('comic',gs,'THROW');
  s+=banner(P,'comic');return s;},
 play:function(P,ok,gb){var L=gb.last,a=el(P,'at'),j=el(P,'jv'),dd=L.foul?62:L.d;
  var held=true;tick(2200,function(){jArmSet(P,held);});
  tick(560,function(q){var e=q*(.5+.5*q),x=110+80*e,b=Math.abs(Math.sin(q*Math.PI*4))*7;a.setAttribute('transform',tf({x:x,y:452-b,r:3}));j.setAttribute('transform',tf({x:x+4+8*q,y:332-b+6*q,r:-14-8*q}));},function(){
   kf(a,[[0,{x:190,y:452,r:3}],[240,{x:200,y:452,r:-12}],[380,{x:214,y:452,r:16,e:'in'}],[640,{x:L.foul?262:226,y:452,r:4,e:'out'}]]);
   /* withdrawal: arm straight back, then the pull through over the shoulder */
   kf(j,[[0,{x:202,y:338,r:-22}],[240,{x:158,y:352,r:-26}],[380,{x:238,y:318,r:-24,e:'in'}]],function(){held=false;
    var x0=238,y0=318,tx=300+(dd-40)*10,ty=Math.max(296,345-(tx-340)*0.12),h=dd>52?100:45,T=dd>52?1000:560,r=-24;
    tick(T,function(q){var x=x0+(tx-x0)*q,y=y0+(ty-y0)*q-h*4*q*(1-q),dy=(ty-y0)-h*4*(1-2*q),ang=Math.atan2(dy,tx-x0)*180/Math.PI;
     r=q<.12?-24+(ang+24)*q/.12:ang;j.setAttribute('transform',tf({x:x,y:y,r:r}));},function(){
     if(ok||L.foul){kf(j,[[0,{x:tx,y:ty,r:r}],[90,{x:tx,y:ty,r:r-6}],[180,{x:tx,y:ty,r:r+4}],[260,{x:tx,y:ty,r:r-2}],[330,{x:tx,y:ty,r:r}]]);ban(P,L.txt);endBan(P,gb,'BEST: '+gb.cur.best+' m!',1000);}
     else{kf(j,[[0,{x:tx,y:ty,r:r}],[200,{x:tx+26,y:ty+18,r:6,e:'out'}],[360,{x:tx+40,y:ty+20,r:4,e:'out'}]]);ban(P,L.txt);endBan(P,gb,'BEST: '+gb.cur.best+' m!',1000);}});});});}
});

/* =====================================================================
   BEAT THE CLOCK speed games: score as much as you can before time runs out.
   Quicker answers score more. These scenes stay on screen for the whole challenge
   (keep:1): each answer animates in place and the scoreboard updates.
   ===================================================================== */
var SPEED=[],DK='#1b2838';
function addS(id,o){o.id=id;o.speed=1;o.keep=1;o.hudAt=40;SP[id]=o;SPEED.push(id);}
/* points that float up and fade */
function pop(P,x,y,t,col,sz){var g=el(P,'pops');if(!g||!document.createElementNS)return;var e=document.createElementNS('http://www.w3.org/2000/svg','text');
 e.setAttribute('x',n1(x));e.setAttribute('y',n1(y));e.setAttribute('text-anchor','middle');e.setAttribute('font-size',sz||46);e.setAttribute('font-weight','700');e.setAttribute('font-family','Fredoka,Arial');
 e.setAttribute('fill',col||'#ffd23f');e.setAttribute('stroke',DK);e.setAttribute('stroke-width','3');e.setAttribute('paint-order','stroke');e.textContent=t;g.appendChild(e);
 tick(850,function(p){e.setAttribute('transform','translate(0 '+n1(-60*p)+')');e.setAttribute('opacity',n1(p<.6?1:1-(p-.6)/.4));},function(){if(e.parentNode)e.parentNode.removeChild(e);});}
/* running totals from every answer: fn(answer, state, i) returns {pts,...} */
function spCalc(fn){return function(oks){var c={total:0,streak:0,run:0,best:0,hits:0,fire:false,t:[]},last=null,i;
 for(i=0;i<oks.length;i++){var sh=SH(oks[i]),r=fn(sh,c,i);r.ok=sh.ok;r.s=sh.s;c.total+=r.pts||0;if(sh.ok){c.streak++;c.hits++;}else c.streak=0;c.fire=c.streak>=5;c.t.push(r);last=r;}
 return {cur:c,last:last,count:oks.length,pause:false,over:false};};}
var SPD=[0,1,2,2,3];
function spHud(st,gs,a,b){return hud(st,12,10,240,[[a,24,1],[b,17,0]]);}

/* ---------- basketball shot clock (arcade machine) ---------- */
var basketCalc=spCalc(function(sh,c){if(!sh.ok)return {pts:0,kind:'miss'};var f=c.streak>=5,b=SPD[sh.s];return {pts:b*(f?2:1),kind:['','one','two','two','three'][sh.s],fire:f,base:b};});
addS('basket',{n:'Basketball shot clock',head:'Shot clock!',st:'bold',dur:520,game:basketCalc,
 draw:function(P,k,gs){var s='',i,c=gs.cur;srand(5);
  s+=R(0,0,W,H,'#2b1d4e')+Pg('0,0 120,0 170,520 0,520','#3a2766')+Pg('800,0 680,0 630,520 800,520','#3a2766')+Ln('M120 0 L170 520 M680 0 L630 520','#ffd23f',5);
  s+='<g id="'+P+'lights">';for(i=0;i<9;i++)s+=C(140+i*65,18,9,i%2?'#ff5277':'#3ee6ff',st(DK,3));s+='</g>';
  s+=R(320,34,160,34,'#111',' rx="6"'+st(DK,3))+Tx(400,58,'SHOT CLOCK',14,'#ff3d3d','\'Press Start 2P\',monospace');
  s+=R(270,80,260,160,'#ffffff',' rx="10"'+st(DK,6))+R(355,150,90,66,'none',st('#e65100',6));
  s+=Ln('M342 238 A58 13 0 0 1 458 238','#e65100',7);
  s+=G(P+'ball','translate(400 450)',C(0,0,40,'#f57c00',st(DK,5))+Ln('M-40 0 H40 M0 -40 V40',DK,3)+Ln('M-28 -28 Q-10 0 -28 28 M28 -28 Q10 0 28 28',DK,3));
  s+=G(P+'net','',Ln('M344 240 L360 300 H440 L456 240 M362 240 L376 300 M384 240 L392 300 M400 240 V300 M416 240 L408 300 M438 240 L424 300 M352 262 H448 M358 284 H442','#ffffff',3));
  s+=Ln('M342 238 A58 13 0 0 0 458 238','#e65100',7);
  s+=G(P+'fire','',Pa('M346 236 Q336 190 360 170 Q356 200 376 206 Q372 170 400 150 Q396 190 424 204 Q440 176 436 168 Q464 196 454 236 Z','#ff9800',st('#ff3d00',4))+Pa('M366 236 Q362 206 380 196 Q384 216 400 214 Q398 194 416 184 Q426 212 434 236 Z','#ffeb3b'),c.fire?'':' visibility="hidden"');
  s+=spHud('bold',gs,'POINTS '+c.total,c.fire?'ON FIRE! DOUBLE POINTS':'STREAK '+c.streak);
  s+='<g id="'+P+'pops"></g>';return s;},
 idle:function(P,f){var l=el(P,'lights'),fi=el(P,'fire');if(!l)return false;if(f%20===0)l.setAttribute('opacity',(f/20)%2?'1':'.6');if(fi)fi.setAttribute('transform','translate(400 236) scale(1 '+n3(1+Math.sin(f/3)*0.08)+') translate(-400 -236)');return true;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'ball'),n=el(P,'net'),fi=el(P,'fire');show(fi,gb.cur.fire);
  function back(){kf(b,[[0,{x:560,y:520,s:1}],[180,{x:400,y:450,s:1,e:'out'}]]);}
  function swish(){kf(n,[[0,{x:0,y:0}],[80,{x:0,y:8}],[200,{x:0,y:0}]]);var t=L.fire?'+'+L.pts+' ON FIRE!':L.kind==='three'?'+3 SWISH!':L.kind==='two'?'+2':'+1';pop(P,400,150,t,L.fire?'#ff9800':'#ffd23f');}
  if(!ok&&gb.count%3===1){kf(b,[[0,{x:400,y:450,s:1}],[300,{x:300,y:210,s:.5,a:130,e:'lin'}],[640,{x:220,y:540,s:.6,e:'in'}]],back);pop(P,290,190,'AIR BALL!','#ff5252',40);return;}
  if(!ok&&gb.count%3===2){kf(b,[[0,{x:400,y:450,s:1}],[230,{x:452,y:118,s:.5,a:90,e:'lin'}],[330,{x:478,y:200,s:.56,e:'in'}],[640,{x:560,y:540,s:.76,e:'in'}]],back);pop(P,540,150,'OFF THE BOARD!','#ff5252',36);return;}
  if(!ok){kf(b,[[0,{x:400,y:450,s:1}],[240,{x:446,y:222,s:.5,a:150,e:'lin'}],[440,{x:580,y:320,s:.62,a:40}],[640,{x:640,y:540,s:.7}]],back);pop(P,520,200,'RIM OUT!','#ff5252',40);return;}
  var path=L.kind==='three'?[[0,{x:400,y:450,s:1}],[260,{x:400,y:214,s:.5,a:190,e:'lin'}],[380,{x:400,y:300,s:.46}]]:
   L.kind==='two'?[[0,{x:400,y:450,s:1}],[220,{x:440,y:150,s:.5,a:120,e:'lin'}],[300,{x:404,y:214,s:.48}],[400,{x:400,y:300,s:.46}]]:
   [[0,{x:400,y:450,s:1}],[230,{x:444,y:226,s:.5,a:150,e:'lin'}],[310,{x:370,y:212,s:.49,a:20}],[380,{x:400,y:226,s:.48,a:12}],[470,{x:400,y:300,s:.46}]];
  kf(b,path,function(){swish();back();});}});

/* ---------- keepy-uppy ---------- */
var keepyCalc=spCalc(function(sh,c){if(!sh.ok){var lost=c.run;c.run=0;return {pts:0,drop:true,lost:lost};}var a=SPD[sh.s];c.run+=a;if(c.run>c.best)c.best=c.run;return {pts:a,add:a,run:c.run};});
addS('keepy',{n:'Keepy-uppy',head:'Keepy-uppy!',st:'flat',dur:520,game:keepyCalc,
 draw:function(P,k,gs){var s='',i,c=gs.cur,O=DK,sk=k.skin||'#f1c27d';srand(9);
  s+=R(0,0,W,H,'#8fd3f4')+R(0,120,W,130,'#3f5f86')+crowdDots(0,800,132,240,24,7,['#e53935','#ffd23f','#1e88e5','#ffffff','#43a047'])+R(0,240,W,280,'#5cb85c');
  for(i=0;i<6;i++)s+=R(i*140,240,70,280,'#55ad55');s+=Ln('M0 250 H800',  '#ffffff',4);
  s+=El(390,478,70,10,'rgba(0,0,0,.18)');
  /* standing leg, then the kicking leg that swings from the hip */
  s+=Ln('M372 396 L366 470',O,18)+Ln('M372 396 L366 444',sk,11)+Ln('M367 444 L366 468',k.socks||'#e53935',11)+Pa('M352 466 h26 q6 0 6 8 h-32z',k.boots||'#222',st(O,3));
  s+=G(P+'leg','translate(392 396)',Ln('M0 0 L6 72',O,18)+Ln('M0 0 L5 46',sk,11)+Ln('M5 48 L6 70',k.socks||'#e53935',11)+Pa('M-2 68 h28 q6 0 6 8 h-34z',k.boots||'#222',st(O,3)));
  s+=R(356,372,48,32,k.shorts||'#ffffff',' rx="6"'+st(O,4));
  s+=Pa('M352 300 Q380 290 408 300 L410 380 H350 Z',k.shirt,st(O,4))+Tx(380,350,k.num||7,26,k.shirt2||'#fff',null,' font-weight="700"');
  s+=Ln('M354 306 L322 350 L312 372',O,14)+Ln('M354 306 L322 350 L312 372',sk,8)+Ln('M406 306 L438 346 L452 362',O,14)+Ln('M406 306 L438 346 L452 362',sk,8);
  s+=R(372,272,16,22,sk)+C(380,262,24,sk,st(O,4))+Pa('M356 258 Q358 234 380 234 Q404 234 404 258 Q392 246 380 248 Q366 246 356 258Z',k.hair||'#5a3a1a',st(O,3))+C(372,264,3,O)+C(390,264,3,O)+Ln('M372 274 Q381 280 390 274',O,3);
  s+=G(P+'kb','translate(424 448)',C(0,0,19,'#ffffff',st(O,4))+Pg('0,-7 7,-2 4,6 -4,6 -7,-2',O));
  s+=spHud('flat',gs,'TOUCHES '+c.total,'RUN '+c.run+'   BEST '+c.best);
  s+=hud('flat',560,10,228,[[c.run>0?'KEEP IT UP!':'START A RUN!',20,1]]);
  s+='<g id="'+P+'pops"></g>';return s;},
 idle:function(P,f){var b=el(P,'kb'),l=el(P,'leg');if(!b)return false;if(!b._busy){var u=Math.abs(Math.sin(f/14));b.setAttribute('transform','translate(424 '+n1(448-u*10)+')');l.setAttribute('transform','translate(392 396) rotate('+n1(-u*6)+')');}return true;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'kb'),l=el(P,'leg');b._busy=true;
  if(!ok){kf(b,[[0,{x:424,y:448}],[260,{x:470,y:486,a:20}],[420,{x:560,y:478,a:16}],[900,{x:840,y:486}]],function(){later(500,function(){kf(b,[[0,{x:-40,y:448}],[400,{x:424,y:448,e:'out'}]],function(){b._busy=false;});});});
   pop(P,520,380,'DROPPED!','#ff5252',40);if(L.lost>2)later(500,function(){pop(P,400,200,'RUN OF '+L.lost,'#ffffff',34);});return;}
  var n=L.add,h=n===3?150:110,each=Math.round(420/n),fr=[[0,{x:424,y:448}]],lf=[[0,{x:392,y:396,r:0}]],i;
  for(i=0;i<n;i++){var t0=i*each;fr.push([t0+each*0.5,{x:424+(i%2?-8:8),y:448-h,e:'out'}]);fr.push([t0+each,{x:424,y:448,e:'in'}]);lf.push([t0+each*0.25,{x:392,y:396,r:-28}]);lf.push([t0+each*0.6,{x:392,y:396,r:0}]);lf.push([t0+each,{x:392,y:396,r:-4}]);}
  kf(l,lf);kf(b,fr,function(){b._busy=false;});pop(P,560,320,'+'+n+(n===3?' TRIPLE!':''),'#ffd23f');
  if(L.run>=10&&Math.floor(L.run/10)>Math.floor((L.run-n)/10))later(250,function(){pop(P,400,200,L.run+' IN A ROW!','#ffffff',38);});}});

/* ---------- shooting gallery ---------- */
var GALP=[[250,260],[560,225],[410,300],[300,215],[620,300],[170,300],[480,220],[360,265],[650,240]];
var galCalc=spCalc(function(sh,c){var pos=c.hits;if(!sh.ok)return {pts:0,pos:pos};return {pts:[0,3,5,7,10][sh.s],ring:sh.s,pos:pos};});
function galTarget(){return Ln('M0 50 V200','#6d4c41',9)+C(0,0,62,'#ffffff',st(DK,5))+C(0,0,49,'#e53935')+C(0,0,36,'#ffffff')+C(0,0,23,'#e53935')+C(0,0,10,'#ffd23f');}
addS('gallery',{n:'Shooting gallery',head:'Shooting gallery!',st:'retro',dur:480,game:galCalc,
 draw:function(P,k,gs){var s='',i,c=gs.cur,p=GALP[c.hits%GALP.length];
  s+=R(0,0,W,H,'#1d2b53');for(i=0;i<40;i++){srand(i+3);s+=C(rnd()*800,90+rnd()*300,1.5+rnd()*2,'#ffffff',' opacity=".5"');}
  for(i=0;i<10;i++)s+=R(i*80,0,40,86,'#e53935')+R(i*80+40,0,40,86,'#ffffff');for(i=0;i<20;i++)s+=C(i*40+20,86,20,i%2?'#ffffff':'#e53935');
  s+=R(0,128,W,6,'#c9a227')+'<g id="'+P+'ducks">';for(i=-1;i<9;i++)s+=G('','translate('+(i*110)+' 128)',El(0,-18,26,16,'#ffd23f',st(DK,3))+C(18,-34,11,'#ffd23f',st(DK,3))+Pg('27,-36 40,-32 27,-29','#ff9800')+C(21,-37,2.4,DK));s+='</g>';
  s+=G(P+'tg','translate('+p[0]+' '+p[1]+')',galTarget()+'<g id="'+P+'holes"></g>');
  s+=R(0,440,W,80,'#8d5a2b',st(DK,4))+Ln('M0 470 H800 M0 498 H800','#6d4220',3)+R(0,436,W,10,'#c9a227');
  s+=G(P+'cr','translate(400 330)',C(0,0,30,'none',st('#ffffff',4))+Ln('M-44 0 H-14 M14 0 H44 M0 -44 V-14 M0 14 V44','#ffffff',4)+C(0,0,4,'#ff3d3d'));
  s+=spHud('retro',gs,'POINTS '+c.total,'TARGETS HIT '+c.hits);
  s+='<g id="'+P+'pops"></g>';return s;},
 idle:function(P,f){var d=el(P,'ducks'),cr=el(P,'cr');if(!d)return false;d.setAttribute('transform','translate('+((f*1.5)%110)+' 0)');if(cr&&!cr._busy)cr.setAttribute('transform','translate('+n1(400+Math.sin(f/40)*60)+' '+n1(330+Math.sin(f/29)*30)+')');return true;},
 play:function(P,ok,gb){var L=gb.last,cr=el(P,'cr'),tg=el(P,'tg'),p=GALP[L.pos%GALP.length],np=GALP[gb.cur.hits%GALP.length];cr._busy=true;
  var off=ok?[0,42,30,17,0][L.ring]:95,a=(gb.count*2.4),hx=p[0]+Math.cos(a)*off,hy=p[1]+Math.sin(a)*off,c0=trOf(cr);
  kf(cr,[[0,{x:c0.x,y:c0.y}],[150,{x:hx,y:hy,e:'out'}],[200,{x:hx,y:hy,s:1.25}],[260,{x:hx,y:hy,s:1}]],function(){cr._busy=false;});
  later(160,function(){var h=el(P,'holes');if(h&&ok)h.innerHTML+=C(hx-p[0],hy-p[1],5,DK);
   if(!ok){pop(P,hx,hy-40,'MISSED!','#ff5252',36);kf(tg,[[0,{x:p[0],y:p[1],r:0}],[80,{x:p[0],y:p[1],r:6}],[160,{x:p[0],y:p[1],r:-4}],[240,{x:p[0],y:p[1],r:0}]]);return;}
   pop(P,p[0],p[1]-60,'+'+L.pts+(L.ring===4?' BULLSEYE!':''),L.ring===4?'#ffd23f':'#ffffff');
   tick(150,function(q){tg.setAttribute('transform','translate('+p[0]+' '+p[1]+') scale(1 '+n3(Math.max(0.02,1-q))+')');},function(){
    var h2=el(P,'holes');if(h2)while(h2.firstChild)h2.removeChild(h2.firstChild);
    tick(170,function(q){tg.setAttribute('transform','translate('+np[0]+' '+np[1]+') scale(1 '+n3(Math.max(0.02,q))+')');});});});}});

/* ---------- coconut shy ---------- */
var cocoCalc=spCalc(function(sh,c,i){if(!sh.ok)return {pts:0,n:0};var n=[0,1,1,2,3][sh.s];return {pts:n*10,n:n,first:i%3};});
function coconut(){var s=El(0,0,26,24,'#6d4c2f',st(DK,4));for(var i=0;i<7;i++)s+=Ln('M'+(-18+i*6)+' '+(-14+(i%3)*8)+' l4 6','#a1887f',2);return s+C(-6,-6,3,'#3e2a1c')+C(6,-6,3,'#3e2a1c')+C(0,4,3,'#3e2a1c');}
var CX=[250,400,550];
addS('coconut',{n:'Coconut shy',head:'Coconut shy!',st:'ribbon',dur:540,game:cocoCalc,
 draw:function(P,k,gs){var s='',i,c=gs.cur;
  for(i=0;i<10;i++)s+=R(i*80,0,80,420,i%2?'#ffd23f':'#e53935');s+=Pa('M0 0 H800 V60 Q760 90 720 60 Q680 90 640 60 Q600 90 560 60 Q520 90 480 60 Q440 90 400 60 Q360 90 320 60 Q280 90 240 60 Q200 90 160 60 Q120 90 80 60 Q40 90 0 60Z','#2e7d32',st(DK,4));
  s+=Tx(400,46,'COCONUT SHY',36,'#ffd23f','Fredoka,Arial',' font-weight="700"'+st(DK,2));
  s+=R(0,400,W,120,'#d9b26f')+Ln('M0 420 H800','#c49a55',3);
  CX.forEach(function(x,j){s+=R(x-6,300,12,140,'#8d5a2b',st(DK,3))+Pa('M'+(x-20)+' 300 h40 l-8 -14 h-24z','#ffffff',st(DK,3))+G(P+'cn'+j,'translate('+x+' 262) scale(1.4)',coconut());});
  s+=G(P+'cb','translate(400 560)',C(0,0,18,'#f5f5f5',st(DK,4))+Ln('M-12 -8 Q0 0 -12 8 M12 -8 Q0 0 12 8','#e53935',2));
  s+=spHud('ribbon',gs,'POINTS '+c.total,'COCONUTS '+(c.total/10));
  s+='<g id="'+P+'pops"></g>';return s;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'cb'),j;
  if(!ok){kf(b,[[0,{x:400,y:560,s:1.4}],[300,{x:330,y:250,s:.7,a:80,e:'lin'}],[520,{x:310,y:420,s:.7}]],function(){b.setAttribute('transform','translate(400 560)');});later(300,function(){pop(P,330,200,'MISSED!','#ff5252',40);});return;}
  var hits=[];for(j=0;j<L.n;j++)hits.push((L.first+j)%3);var x0=CX[hits[0]];
  kf(b,[[0,{x:400,y:560,s:1.4}],[260,{x:x0,y:262,s:.8,a:60,e:'lin'}],[460,{x:x0+(hits.length>1?120:-40),y:330,s:.7}]],function(){b.setAttribute('transform','translate(400 560)');});
  hits.forEach(function(h,q){var cn=el(P,'cn'+h),x=CX[h];later(260+q*70,function(){kf(cn,[[0,{x:x,y:262,r:0,s:1.4}],[260,{x:x+(q%2?40:-40),y:140,r:200,s:1.1,e:'out'}],[420,{x:x+(q%2?70:-70),y:330,r:400,s:.8,e:'in'}]],function(){
   cn.setAttribute('transform','translate('+x+' 262) scale(0.01)');later(120,function(){kf(cn,[[0,{x:x,y:262,s:.01}],[180,{x:x,y:262,s:1.4,e:'out'}]]);});});});});
  later(300,function(){pop(P,x0,200,'+'+L.pts+(L.n===3?' ALL THREE!':L.n===2?' DOUBLE!':''),'#ffffff');});}});

/* ---------- whack-a-mole ---------- */
var MH=[[250,255,66],[400,255,66],[550,255,66],[215,355,76],[400,355,76],[585,355,76],[170,462,88],[400,462,88],[630,462,88]],MSEQ=[4,0,8,2,6,1,7,3,5,8,1,6,4,2,7,0,5,3];
var moleCalc=spCalc(function(sh,c){var pos=MSEQ[c.hits%MSEQ.length];if(!sh.ok)return {pts:0,pos:pos};return {pts:SPD[sh.s],pos:pos};});
function moleArt(){return El(0,-30,40,46,'#8d6e63',st(DK,4))+El(0,-18,26,24,'#d7ccc8')+C(-13,-44,6,'#ffffff',st(DK,2))+C(13,-44,6,'#ffffff',st(DK,2))+C(-12,-43,3,DK)+C(14,-43,3,DK)+El(0,-28,9,6,'#f48fb1',st(DK,2))+R(-6,-20,12,8,'#ffffff',st(DK,1.5))+Ln('M-30 -56 L-22 -48 M30 -56 L22 -48',DK,3);}
addS('mole',{n:'Whack-a-mole',head:'Whack-a-mole!',st:'bold',dur:520,game:moleCalc,
 draw:function(P,k,gs){var s='',c=gs.cur,h=MH[MSEQ[c.hits%MSEQ.length]],i;
  s+=R(0,0,W,H,'#8fd3f4')+Pa('M0 170 Q200 120 400 160 Q600 120 800 170 V520 H0Z','#7cc04b',st(DK,4));for(i=0;i<16;i++)s+=R(i*50+10,150,10,40,'#c49a55',st(DK,2));s+=Ln('M0 162 H800','#c49a55',6);
  MH.forEach(function(m){s+=El(m[0],m[1],m[2],m[2]*0.34,'#3e2a1c',st(DK,3));});
  s+='<defs><clipPath id="'+P+'mclip"><rect x="-80" y="-140" width="160" height="140"/></clipPath></defs>';
  s+=G(P+'ml','translate('+h[0]+' '+h[1]+') scale('+n3(h[2]/60)+')',G('','',G(P+'mi','',moleArt()),' clip-path="url(#'+P+'mclip)"'));
  MH.forEach(function(m){s+=Pa('M'+(m[0]-m[2])+' '+m[1]+' A'+m[2]+' '+n1(m[2]*0.34)+' 0 0 0 '+(m[0]+m[2])+' '+m[1]+' L'+(m[0]+m[2]+8)+' '+(m[1]+4)+' Q'+m[0]+' '+n1(m[1]+m[2]*0.6)+' '+(m[0]-m[2]-8)+' '+(m[1]+4)+'Z','#6d4c2f',st(DK,3));});
  s+=G(P+'ham','translate(680 200) rotate(30)',R(-6,-10,12,120,'#c58b4a',st(DK,3))+R(-36,-44,72,40,'#e53935',' rx="10"'+st(DK,4))+R(-36,-44,14,40,'#ffd23f',' rx="6"'+st(DK,3)));
  s+=spHud('bold',gs,'POINTS '+c.total,'MOLES BOPPED '+c.hits);
  s+='<g id="'+P+'pops"></g>';return s;},
 idle:function(P,f){var m=el(P,'mi'),hm=el(P,'ham');if(!m)return false;if(!m._busy)m.setAttribute('transform','translate(0 '+n1(Math.abs(Math.sin(f/16))*-6)+')');if(hm&&!hm._busy)hm.setAttribute('transform','translate(680 '+n1(200+Math.sin(f/20)*8)+') rotate(30)');return true;},
 play:function(P,ok,gb){var L=gb.last,ml=el(P,'ml'),mi=el(P,'mi'),hm=el(P,'ham'),h=MH[L.pos],nh=MH[MSEQ[gb.cur.hits%MSEQ.length]],sc=h[2]/60,tx=ok?h[0]:h[0]+(h[0]>400?-110:110);mi._busy=hm._busy=true;
  kf(hm,[[0,{x:680,y:200,r:30}],[140,{x:tx+60,y:h[1]-150,r:40,e:'out'}],[220,{x:tx+50,y:h[1]-60,r:-50,e:'in'}],[320,{x:tx+60,y:h[1]-120,r:10}],[460,{x:680,y:200,r:30}]],function(){hm._busy=false;});
  later(220,function(){
   if(!ok){pop(P,tx,h[1]-90,['MISSED!','HA HA!','TOO SLOW!'][gb.count%3],'#ff5252',38);kf(mi,[[0,{x:0,y:0}],[100,{x:0,y:-16}],[200,{x:0,y:0}],[300,{x:0,y:-12}],[400,{x:0,y:0}]],function(){mi._busy=false;});return;}
   pop(P,h[0],h[1]-110*sc,'+'+L.pts+(L.pts===3?' WHACK!':''),'#ffd23f');
   kf(mi,[[0,{x:0,y:0,s:1}],[60,{x:0,y:20,s:1}],[180,{x:0,y:110,s:1}]],function(){
    ml.setAttribute('transform','translate('+nh[0]+' '+nh[1]+') scale('+n3(nh[2]/60)+')');
    kf(mi,[[0,{x:0,y:110}],[160,{x:0,y:0,e:'out'}]],function(){mi._busy=false;});});});}});

/* ---------- public API ---------- */
var TTS={};
TTS.list=ORDER;
TTS.info=function(id){var o=SP[id];return o?{id:id,n:o.n,head:o.head,st:o.st,race:!!o.race,rivals:o.rivals||0,game:!!o.game,len:o.len||0,speed:!!o.speed,keep:!!o.keep}:null;};
TTS.speed=SPEED;
var busy={},frame=0,loops={},lastRace={},lastGame={},lastK={};
/* swap the scoreboard for the new score part-way through a play */
function hudRefresh(o,P,gb){try{var root=document.getElementById(P+'root');if(!root)return;var d=document.createElement('div');
 d.innerHTML='<svg xmlns="http://www.w3.org/2000/svg">'+o.draw(P+'zz',lastK[P],gb)+'</svg>';
 var nw=d.querySelectorAll('[data-hud]'),od=root.querySelectorAll('[data-hud]'),i;if(nw.length!==od.length)return;
 for(i=0;i<od.length;i++)od[i].parentNode.replaceChild(nw[i],od[i]);}catch(e){}}
TTS.race=function(n,k,w,rivals){return raceCalc(n,k,w,rivals||3);};
TTS.svg=function(id,P,k,cls,race){var o=SP[id]||SP.football,r=null;if(o.race){r=raceFix(race||lastRace[P],o.rivals);lastRace[P]=r;}
 lastK[P]=k;if(o.game){var oks=race&&race.oks?race.oks.slice():(lastGame[P]||[]);lastGame[P]=oks;r=o.game(oks);}
 return '<svg id="'+P+'root" class="'+(cls||'')+'" viewBox="0 0 800 520" role="img" aria-label="'+o.n+' scene">'+o.draw(P,k,r)+'</svg>';};
TTS.busy=function(P){return !!busy[P];};
/* play the right or wrong moment; done() runs once the scene has finished. race: optional race state for race sports */
TTS.play=function(id,P,ok,done,race,onResult){var o=SP[id];if(!o||busy[P]){if(done)done(false);return;}busy[P]=true;TS=o.q||1;
 var gr=null;wait[P]=function(t){if(gr&&!o.speed)hudRefresh(o,P,gr);if(onResult)onResult(t);};
 try{if(o.game){var ob=race&&race.oks?race.oks.slice():(lastGame[P]||[]).concat([{ok:!!ok,s:ok?1+Math.floor(Math.random()*4):0}]);lastGame[P]=ob;var gb=o.game(ob);gr=gb;o.play(P,ok,gb,o.game(ob.slice(0,-1)));if(o.speed)later(o.hudAt,function(){hudRefresh(o,P,gb);});}
  else if(o.race){var a=raceFix(lastRace[P],o.rivals),b=raceFix(race||demoRace(P,ok,o.rivals),o.rivals);if(b.k<a.k)a=raceFix(null,o.rivals);lastRace[P]=b;o.play(P,ok,b,a);}else o.play(P,ok);}catch(e){if(window.console)console.error(e);}
 later(o.dur||1800,function(){busy[P]=false;var w=wait[P];if(w){wait[P]=null;w('');}if(done)done(true);});};
TTS.party=confetti;
/* stop a scene part-way, so a quick next answer never has to wait for it */
TTS.cut=function(P){gen++;busy[P]=false;wait[P]=null;};
/* idle animation loop for scenes that move all the time */
TTS.start=function(id,P){var o=SP[id];if(!o||!o.idle||loops[P])return;loops[P]=1;var n=0;
 function f(){n++;var alive=o.idle(P,n,lastRace[P]);if(alive===false){delete loops[P];return;}raf(f);}raf(f);};
/* game sports (football shoot-out, golf round, bowling game): state and result card from the list of answers */
TTS.game=function(id,oks){var o=SP[id];return o&&o.game?o.game(oks||[]):null;};
TTS.card=function(id,oks){var o=SP[id];if(!o||!o.game||!oks||!oks.length)return '';var gs=o.game(oks);if(o.card)return o.card(gs);
 if(id==='golf')return golfCard(gs);if(id==='bowling')return bowlCard(gs);
 if(id==='football'){var h='';gs.so.forEach(function(x,i){var a=penSum(x.me),b=penSum(x.them);
  var fin=penOver(x),sd=x.me.length>5;h+='<p style="font-size:20px;margin:6px 0">Shoot-out'+(gs.so.length>1?' '+(i+1):'')+': you <b>'+a+'</b> - <b>'+b+'</b> them'+(sd?' after sudden death':'')+'. '+(fin?(a>b?'You win!':'They win this time.'):'Not finished yet.')+'</p>';});return h;}
 return '';};
window.TTS=TTS;
})();
