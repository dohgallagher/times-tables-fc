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
 if(style==='comic')return G(P+'ban','translate(400 96)',Pg(starPts(222,108,16),'#fff59d',st('#111',6))+t+' y="20" font-size="62" fill="#d50000" stroke="#111" stroke-width="2.5" letter-spacing="2" font-family="Bangers,Impact,Arial">ZOOM!</text>',' opacity="0"');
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

/* ---------- jointed figures ----------
   A side-on athlete built from joints, so runs, jumps, dives and throws bend at real elbows and knees.
   Pose: x,y = hips; r = body lean (clockwise); b = spine bend; m = 1 faces right, -1 faces left; s = size.
   a1/a2 = near/far arm (0 = down, + = forwards), e1/e2 = elbow bend; l1/l2 = legs, k1/k2 = knee bend; p = 1 points the toes; h = head tilt. */
function rigPts(q){var m=q.m===undefined?1:q.m,s=q.s||1,D=Math.PI/180,r0=(q.r||0)*D,r1=((q.r||0)+(q.b||0)*(m<0?-1:1))*D;
 function at(o,x,y,r){x*=m;var c=Math.cos(r),n=Math.sin(r);return [o[0]+(x*c-y*n)*s,o[1]+(x*n+y*c)*s];}
 function go(o,a,L,r){a*=D;return at(o,Math.sin(a)*L,Math.cos(a)*L,r);}
 function mid(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
 var hip=[q.x,q.y],wst=at(hip,0,-22,r0),sh=at(wst,0,-25,r1),hd=go(at(sh,0,-5,r1),180-(q.h||0),16,r1),o={hip:hip,wst:wst,sh:sh,hd:hd,hr:((q.r||0)+(q.b||0)*(m<0?-1:1))+(q.h||0)*(m<0?-1:1)},i;
 for(i=1;i<3;i++){var a=q['a'+i]||0,e=q['e'+i]||0,l=q['l'+i]||0,k=q['k'+i]||0,el=go(sh,a,25,r1),ha=go(el,a+e,24,r1),hp=at(hip,i===1?-2:2,0,r0),kn=go(hp,l,32,r0),an=go(kn,l-k,32,r0),to=go(an,l-k+(q.p?8:88),12,r0);
  o['A'+i]=[sh,el,ha];o['L'+i]=[hp,kn,an];o['T'+i]=[an,to];o['V'+i]=[sh,mid(sh,el,.6)];o['S'+i]=[hp,mid(hp,kn,.6)];o['K'+i]=[mid(kn,an,.45),an];}
 o.B=[hip,wst,sh];return o;}
function pD(a){var s='',i;for(i=0;i<a.length;i++)s+=(i?' L':'M')+n1(a[i][0])+' '+n1(a[i][1]);return s;}
/* how each part is drawn: [points, width, colour name]; o = outline */
var RIGP=[['A2',12,'o'],['A2',7,'sk2'],['V2',10,'sh2'],['L2',15,'o'],['L2',9,'sk2'],['K2',9,'so2'],['T2',12,'o'],['T2',7,'bo'],['S2',13,'st2'],
 ['L1',15,'o'],['L1',9,'sk'],['K1',9,'so'],['T1',12,'o'],['T1',7,'bo'],['S1',18,'o'],['S1',13,'st'],['B',30,'o'],['B',24,'sh']];
function rig(P,id,c,q){var o=rigPts(q),w=c.ol?1:0,col={o:c.ol||'none',sk:c.skin,sk2:shade(c.skin,-0.14),sh:c.shirt,sh2:shade(c.shirt,-0.22),st:c.shorts,st2:shade(c.shorts,-0.2),so:c.socks||c.skin,so2:shade(c.socks||c.skin,-0.14),bo:c.boots||'#222222'},s='',S=q.s||1;
 if(c.long){col.sk=col.so=c.long;col.sk2=col.so2=shade(c.long,-0.2);}if(c.sleeve){col.ar=c.sleeve;col.ar2=shade(c.sleeve,-0.22);}
 function p(i,d){var f=col[d[2]];if(d[0].charAt(0)==='A'&&d[2]!=='o'&&c.sleeve)f=d[2]==='sk'?col.ar:col.ar2;return d[2]==='o'&&!w?'':'<path id="'+P+id+'_'+i+'" d="'+pD(o[d[0]])+'" fill="none" stroke="'+f+'" stroke-width="'+n1(d[1]*S)+'" stroke-linecap="round" stroke-linejoin="round"/>';}
 RIGP.forEach(function(d,i){s+=p(i,d);});
 /* head faces right; hair or a hat on top */
 var ol=w?st(c.ol,3):'';s+='<g id="'+P+id+'_h" transform="'+rigHead(o,q)+'">'+C(0,0,14,c.skin,ol)+
  (c.hat==='helmet'?Pa('M-15 4 Q-18 -17 1 -17 Q17 -16 15 -3 L4 -3 L2 5 Z',c.hatc,ol)+Pa('M4 -4 H16 V4 H5Z','#29b6f6',ol):
   c.hat==='swim'?Pa('M-14 0 Q-15 -16 1 -15.5 Q14 -15 14 -4 Q0 -8 -14 0Z',c.hatc,ol):
   c.hat==='band'?Pa('M-14 4 Q-19 -17 1 -17 Q14 -17 13 -6 Q4 -10 -4 -7 Q-9 -2 -10 6Z',c.hair,w?st(c.ol,2):'')+Ln('M-13 -6 L13 -7','#ffffff',4):
   Pa('M-14 4 Q-19 -17 1 -17 Q14 -17 13 -6 Q4 -10 -4 -7 Q-9 -2 -10 6Z',c.hair,w?st(c.ol,2):''))+
  (c.hat==='helmet'?'':C(7,-1,2,'#1b1b1b')+Ln('M6 7 Q9 8 11 6','#7a3b2e',1.6))+'</g>';
 [['A1',12,'o'],['A1',7,'sk'],['V1',10,'sh']].forEach(function(d,i){s+=p('n'+i,d);});
 if(c.num)s+='<text id="'+P+id+'_t" transform="'+rigNum(o,q)+'" text-anchor="middle" font-size="15" font-weight="700" fill="'+(c.shirt2||'#ffffff')+'" font-family="Fredoka,Arial">'+c.num+'</text>';
 return '<g id="'+P+id+'">'+s+'</g>';}
function rigHead(o,q){var s=q.s||1;return 'translate('+n1(o.hd[0])+' '+n1(o.hd[1])+') rotate('+n1(o.hr)+') scale('+n3((q.m===undefined?1:q.m)*s||0.01)+' '+n3(s)+')';}
function rigNum(o,q){return 'translate('+n1((o.wst[0]+o.sh[0])/2)+' '+n1((o.wst[1]+o.sh[1])/2)+') rotate('+n1((q.r||0)+(q.b||0)/2)+') scale('+n3(q.s||1)+') translate(0 5)';}
function rigSet(P,id,q){var o=rigPts(q),i,e;if(!el(P,id))return o;
 for(i=0;i<RIGP.length;i++)if((e=el(P,id+'_'+i)))e.setAttribute('d',pD(o[RIGP[i][0]]));
 ['A1','A1','V1'].forEach(function(n,j){if((e=el(P,id+'_n'+j)))e.setAttribute('d',pD(o[n]));});
 if((e=el(P,id+'_h')))e.setAttribute('transform',rigHead(o,q));if((e=el(P,id+'_t')))e.setAttribute('transform',rigNum(o,q));return o;}
/* move the hips so the lower foot stands on the ground at gy, plus a lift */
function rigGround(q,gy,up){q.y=0;var o=rigPts(q);q.y=gy-Math.max(o.L1[2][1],o.L2[2][1])-5*(q.s||1)-(up||0);return q;}
/* running stride at phase p (1 = two steps) */
function runPose(p,x,gy,s,lean){var a=p*Math.PI*2,n=Math.sin(a),c=Math.cos(a);
 return rigGround({x:x,s:s||1,r:lean===undefined?9:lean,l1:42*n+12,k1:18+72*Math.max(0,c),l2:-42*n+12,k2:18+72*Math.max(0,-c),a1:-46*n,e1:85,a2:46*n,e2:85},gy,Math.abs(c)*7);}
/* pose keyframes: values missing from a frame carry on from the one before */
function kfRig(P,id,fr,cb,hook){var i,k,full=[];for(i=0;i<fr.length;i++){var o={};if(i)for(k in full[i-1][1])if(k!=='e'&&k!=='arc')o[k]=full[i-1][1][k];for(k in fr[i][1])o[k]=fr[i][1][k];full.push([fr[i][0],o]);}
 /* fill keys that first appear later */
 for(i=full.length-2;i>=0;i--)for(k in full[i+1][1])if(k!=='e'&&k!=='arc'&&full[i][1][k]===undefined)full[i][1][k]=k==='m'||k==='s'?1:0;
 var T=full[full.length-1][0];function at(t){for(var i=1;i<full.length;i++)if(t<=full[i][0]||i===full.length-1){var a=full[i-1][1],b=full[i][1],d=full[i][0]-full[i-1][0],p=d>0?Math.min(1,Math.max(0,(t-full[i-1][0])/d)):1,q=b.e==='lin'?p:b.e==='in'?p*p:b.e==='out'?p*(2-p):p*p*(3-2*p),o={},k;
   for(k in b)if(k!=='e'&&k!=='arc')o[k]=a[k]+(b[k]-a[k])*q;if(b.arc)o.y-=b.arc*4*p*(1-p);return o;}return full[0][1];}
 function put(t){var q=at(t),o=rigSet(P,id,q);if(hook)hook(o,q,t);}
 if(reduce){put(T);if(cb)cb();return;}var t0=null,K=TS,gn=gen;function f(ts){if(gn!==gen)return;if(t0===null)t0=ts;var t=Math.min(T,(ts-t0)/K);put(t);if(t<T)raf(f);else if(cb)cb();}raf(f);}
/* a tapering streak behind a moving ball. pts are the ball's last few places */
function comet(P,b,ms,col,w){if(!b||reduce||!document.createElementNS)return;var par=b.parentNode,ps=[],i,hs=[];
 for(i=0;i<3;i++){var e=document.createElementNS('http://www.w3.org/2000/svg','path');e.setAttribute('fill','none');e.setAttribute('stroke',col||'#ffffff');e.setAttribute('stroke-linecap','round');e.setAttribute('opacity',String(0.22+i*0.14));par.insertBefore(e,b);ps.push(e);}
 tick(ms,function(p){var o=trOf(b),m=(b.getAttribute('transform')||'').match(/scale\(([-\d.]+)/),s=m?+m[1]:1;hs.unshift([o.x,o.y]);if(hs.length>10)hs.pop();
  for(i=0;i<3;i++){var L=hs.slice(0,[10,7,4][i]);ps[i].setAttribute('d',L.length>1&&p<1?pD(L):'');ps[i].setAttribute('stroke-width',n1(Math.max(2,(w||18)*s*(0.5+i*0.25))));}},function(){for(i=0;i<3;i++)if(ps[i].parentNode)ps[i].parentNode.removeChild(ps[i]);});}

/* ---------- goalkeeper seen from the front ----------
   x,y = hips, r = body lean. aL/aR = arms (0 down, 90 out to the side, 180 overhead), eL/eR bend the elbows up;
   lL/lR = legs out to the side, kL/kR bend the knees back in. */
function kpPts(q){var s=q.s||1,D=Math.PI/180,r=(q.r||0)*D,c=Math.cos(r),n=Math.sin(r),o={},hip=[q.x,q.y];
 function at(p,x,y){return [p[0]+(x*c-y*n)*s,p[1]+(x*n+y*c)*s];}
 function go(p,a,L,d){a*=D;return at(p,Math.sin(a)*L*d,Math.cos(a)*L);}
 ['L','R'].forEach(function(k){var d=k==='L'?-1:1,S=at(hip,24*d,-52),a=q['a'+k]||0,e=a+(q['e'+k]||0),E=go(S,a,31,d),H=go(E,e,29,d),hp=at(hip,11*d,0),l=q['l'+k]||0,g=l-(q['k'+k]||0),K=go(hp,l,31,d),F=go(K,g,31,d);
  o['A'+k]=[S,E,H];o['G'+k]=[go(H,e,9,d),-e*d+(q.r||0)];o['L'+k]=[hp,K,F];o['T'+k]=[F,at(F,11*d,2)];});
 o.sL=at(hip,-24,-54);o.sR=at(hip,24,-54);o.hL=at(hip,-17,2);o.hR=at(hip,17,2);o.nk=at(hip,0,-58);o.hd=at(hip,0,-80);o.r=q.r||0;o.s=s;o.g=[(o.GL[0][0]+o.GR[0][0])/2,(o.GL[0][1]+o.GR[0][1])/2];return o;}
function kpBody(o){return pD([o.sL,o.sR,o.hR,o.hL])+'Z';}
function kpGl(g,s,d){return 'translate('+n1(g[0][0])+' '+n1(g[0][1])+') rotate('+n1(g[1])+') scale('+n3(s*d)+' '+n3(s)+')';}
function keeperRig(P,O,c,d,q,sk,hr,hk){var o=kpPts(q),S=q.s||1,s='';function L(id,p,w,f){return '<path id="'+P+id+'" d="'+pD(p)+'" fill="none" stroke="'+f+'" stroke-width="'+n1(w*S)+'" stroke-linecap="round" stroke-linejoin="round"/>';}
 function glove(id,g,di){return '<g id="'+P+id+'" transform="'+kpGl(g,S,di)+'">'+R(-9,-12,18,8,'#7cb342',' rx="3"'+st(O,2.5))+Pa('M-9 -4 Q-12 8 -10 14 Q-7 20 -4 14 Q-2 21 1 15 Q4 20 6 13 Q10 16 10 8 L9 -4Z M-9 2 Q-17 2 -14 9 L-9 10Z','#ffffff',st(O,2.5))+'</g>';}
 ['L','R'].forEach(function(k){s+=L('kl'+k+'o',o['L'+k],hk?30:20,O)+L('kt'+k+'o',o['T'+k],hk?22:15,O)+L('kl'+k,o['L'+k],hk?23:13,d)+L('kt'+k,o['T'+k],hk?15:8,hk?d:'#2b2b2b');});
 s+='<path id="'+P+'kbo" d="'+kpBody(o)+'" fill="'+c+'"'+st(O,n1(12*S))+'/><path id="'+P+'kb" d="'+kpBody(o)+'" fill="'+c+'"'+st(c,n1(5*S))+'/>';
 s+='<g id="'+P+'khd" transform="'+kpHd(o)+'">'+(hk?C(0,0,22,hr,st(O,4))+Pa('M-15 -4 H15 V12 Q0 20 -15 12Z',sk)+Ln('M-15 -4 H15 M-15 4 H15 M-13 12 H13 M-7 -4 V16 M7 -4 V16','#dfe6ec',2.4):R(-8,8,16,16,shade(sk,-0.1))+C(0,0,20,sk,st(O,4))+Pa('M-20 -4 Q-18 -24 0 -24 Q18 -24 20 -4 Q10 -12 0 -11 Q-10 -12 -20 -4Z',hr,st(O,3))+C(-7,1,2.6,O)+C(7,1,2.6,O)+Ln('M-6 10 Q0 14 6 10',O,2.5))+'</g>';
 ['L','R'].forEach(function(k){s+=L('ka'+k+'o',o['A'+k],20,O)+L('ka'+k,o['A'+k],13,c);});
 return '<g id="'+P+'kp">'+El(0,0,1,1,'none')+s+glove('kgL',o.GL,-1)+glove('kgR',o.GR,1)+'</g>';}
function kpHd(o){return 'translate('+n1(o.hd[0])+' '+n1(o.hd[1])+') rotate('+n1(o.r*0.8)+') scale('+n3(o.s)+')';}
function kpSet(P,q){var o=kpPts(q);if(!el(P,'kb'))return o;function d(id,p){el(P,id).setAttribute('d',p);}
 ['L','R'].forEach(function(k){d('kl'+k+'o',pD(o['L'+k]));d('kl'+k,pD(o['L'+k]));d('kt'+k+'o',pD(o['T'+k]));d('kt'+k,pD(o['T'+k]));d('ka'+k+'o',pD(o['A'+k]));d('ka'+k,pD(o['A'+k]));el(P,'kg'+k).setAttribute('transform',kpGl(o['G'+k],o.s,k==='L'?-1:1));});
 d('kbo',kpBody(o));d('kb',kpBody(o));el(P,'khd').setAttribute('transform',kpHd(o));return o;}
/* move the keeper so the gloves (both, or just one) meet a point */
function kpReach(q,x,y,hand){q.x=0;q.y=0;var o=kpPts(q),g=hand?o['G'+hand][0]:o.g;q.x=x-g[0];q.y=y-g[1];return q;}
function kpStand(q,gy){q.y=0;var o=kpPts(q);q.y=gy-Math.max(o.LL[2][1],o.LR[2][1])-6*(q.s||1);return q;}
/* pose keyframes for the keeper; hook sees the joints every frame (used to keep a caught ball in the gloves) */
function kpRun(P,fr,cb,hook){kfFn(fr.map(function(f,i){var o={},k;for(k in KP0)o[k]=KP0[k];for(k in f[1])o[k]=f[1][k];return [f[0],o];}),function(q){var o=kpSet(P,q);if(hook)hook(o);},cb);}
var KP0={x:400,y:200,s:0.95,r:0,aL:48,eL:62,aR:48,eR:62,lL:30,kL:44,lR:30,kR:44};
function kpPose(x,gy,o){var q={},k;for(k in KP0)q[k]=KP0[k];q.x=x;for(k in o)q[k]=o[k];return kpStand(q,gy);}

/* ---------- scoring through a round ----------
   Each answer arrives as {ok, s}: s is answer speed, 4 = quick, 3, 2, 1 = slow, 0 = wrong.
   A sport with game:fn works out its whole state from the list of answers, so the scene can always be redrawn. */
/* f is the same speed as a smooth number from 0 (slow) to 1 (quick), for jumps and throws measured in metres */
function SH(x){if(x&&typeof x==='object'){var v=x.ok?Math.max(1,Math.min(4,x.s||2)):0;return {ok:!!x.ok,s:v,f:x.ok?(x.f===undefined?v/4-.08:Math.max(0,Math.min(1,x.f))):0};}return {ok:!!x,s:x?2:0,f:x?.42:0};}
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
/* skateboarding: 10 tricks, quicker answers = harder tricks; landing tricks in a row builds a combo.
   Each trick is [name, points, where (flat = over the stairs, rail, ramp), move, short name] */
var SK_T=[null,
 [['OLLIE',20,'flat','ollie','OL'],['MANUAL',20,'flat','manual','MN'],['ROCK TO FAKIE',20,'ramp','rock','RK']],
 [['SHOVE-IT',35,'flat','shove','SH'],['50-50 GRIND',35,'rail','grind','50'],['MELON GRAB',35,'ramp','grab','ML']],
 [['KICKFLIP',50,'flat','flip','KF'],['BOARDSLIDE',50,'rail','slide','BS'],['HEELFLIP',50,'flat','heel','HF'],['360 AIR',50,'ramp','spin1','360']],
 [['360 FLIP',80,'flat','tre','3F'],['BACKFLIP',80,'ramp','back','BF'],['GRIND FLIP OUT',80,'rail','out','GF'],['540 SPIN',80,'ramp','spin2','540'],['DOUBLE KICKFLIP',80,'flat','dbl','2KF']]];
var SK_B=[['BAIL!','flat','bail'],['STEPPED OFF!','rail','step'],['SLIPPED OUT!','ramp','slip'],['STUCK ON THE RAIL!','rail','stick']];
var skateCalc=turnCalc(10,function(sh,cur,k,i){if(!sh.ok){cur.combo=0;var b=SK_B[i%4];return {pts:0,txt:b[0],chip:['X','#d32f2f'],where:b[1],trick:b[2]};}
 cur.sk=cur.sk||[0,0,0,0,0];var L=SK_T[sh.s],t=L[(cur.sk[sh.s]+++sh.s)%L.length];cur.combo=(cur.combo||0)+1;var m=Math.min(cur.combo,4),p=t[1]*m;
 return {pts:p,txt:t[0]+'! '+p+(m>1?' (x'+m+')':''),chip:[t[4],'#1e88e5'],where:t[2],trick:t[3],mult:m};});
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
var sjCalc=turnCalc(8,function(sh,cur,k,i){var d=sh.ok?Math.round(98+32*sh.f):82+((i*5)%9),nb=d>(cur.best||0);if(nb)cur.best=d;
 return {pts:0,d:d,safe:!sh.ok&&i%2===1,txt:sh.ok?d+' METRES!':(i%2?'SHORT! ':'OOF! ')+d+' m',chip:[String(d),sh.ok?(nb?'#d4a017':'#5c7a99'):'#d32f2f'],best:nb};});
/* javelin: 8 throws, best one counts */
var javCalc=turnCalc(8,function(sh,cur,k,i){var d,foul=false,tx;if(sh.ok)d=Math.round(50+36*sh.f);else if(i%2){foul=true;d=0;}else d=42+(i%5);
 var nb=d>(cur.best||0);if(nb)cur.best=d;tx=foul?'FOUL! NO THROW':sh.ok?d+' METRES!':'BIT SHORT! '+d+' m';
 return {pts:0,d:d,foul:foul,txt:tx,chip:[foul?'F':String(d),foul||!sh.ok?'#d32f2f':nb?'#d4a017':'#5c7a99'],best:nb};});
function sjX(d){var pts=[[70,330],[90,430],[100,500],[110,570],[120,640],[130,700],[140,740]];if(d<=70)return 330;for(var i=1;i<pts.length;i++)if(d<=pts[i][0])return pts[i-1][1]+(pts[i][1]-pts[i-1][1])*(d-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);return 740;}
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
  s+=G(P+'nbg','translate(400 170)',C(0,0,34,'url(#'+P+'net)',' stroke="#ffffff" stroke-width="2"')+Ln('M-30 -14 Q0 -22 30 -14 M-32 6 Q0 14 32 6 M-12 -31 Q-18 0 -12 31 M12 -31 Q18 0 12 31','#ffffff',2),' visibility="hidden"');
  s+=keeperRig(P,O,take?'#f07c27':k.shirt,take?'#c45f16':shade(k.shirt,-0.45),kpPose(400,FGY,{}),take?'#e0a878':k.skin,take?'#6d4326':k.hair);
  /* ball */
  s+=G(P+'puf','translate(392 476)',El(-14,0,12,6,'#c9e8b8')+El(4,-4,14,7,'#dff2d2')+El(16,2,9,5,'#c9e8b8'),' visibility="hidden"');
  s+=G(P+'bsh','translate(392 478) scale(.86)',El(0,0,30,8,'rgba(0,0,0,.25)'));
  s+=G(P+'ball','translate(392 456) scale(.86)',C(0,0,22,'#fff',st(O,4))+Pg('0,-8 8,-2 5,7 -5,7 -8,-2',O)+Ln('M0 -8 V-20 M8 -2 L19 -6 M5 7 L12 17 M-5 7 L-12 17 M-8 -2 L-19 -6',O,3));
  /* taker */
  s+=G(P+'tk','translate(276 510) scale(.8)',takerBold(take?k:penOpp(k),O,P));
  s+=penHud(O,gs);
  s+=banner(P,'bold').replace('translate(400 90)','translate(400 62)').replace('x="-200" y="-48" width="400" height="96"','x="-170" y="-42" width="340" height="84"').replace('font-size="62"','font-size="52"');return s;},
 idle:function(P,f){var kp=el(P,'kp');if(!kp)return false;if(!kp._busy){var bo=Math.abs(Math.sin(f/11));kpSet(P,kpPose(400+Math.sin(f/22)*12,FGY-bo*4,{lL:34-bo*8,kL:52-bo*18,lR:34-bo*8,kR:52-bo*18,aL:48+bo*10,aR:48+bo*10}));}
  var tk=el(P,'tk');if(tk&&!tk._busy)tk.setAttribute('transform','translate(276 '+n1(510+Math.sin(f/18)*2)+') scale(.8)');return true;},
 play:function(P,ok,gb,ga){var L=gb.last,take=L.take,scored=take?ok:!ok;
  var kind=footKind(L,gb.count);footKick(P,scored,footText(L,kind),kind,gb.count);
  if(L.end)later(1750,function(){ban(P,L.me>L.them?'YOU WIN '+L.me+'-'+L.them+'!':'THEY WIN '+L.them+'-'+L.me);});}
});
/* one penalty. kind: top, low, mid, chip (goals); save, hold, post, bar, over (your misses);
   catch, dive, parry, tip, punch, foot (your saves); in, inlow, inmid (they score).
   The keeper reads the shot, steps, pushes off and stretches with both gloves to where the ball will be. */
var FKX=332,FKY=494,FKS=0.72,FGY=262;
function footKick(P,scored,txt,kind,seed){var left=seed%2===0,D=left?-1:1,b=el(P,'ball'),tk=el(P,'tk'),kl=el(P,'kl'),sh=el(P,'bsh'),kp=el(P,'kp'),
  t={bar:[400+D*88,70],hold:[400+D*26,168],inmid:[400-D*96,190],top:[400+D*166,104],low:[400+D*168,234],mid:[400,176],chip:[404,150],save:[400+D*150,190],post:[400+D*204,176],over:[400+D*74,20],
   'catch':[400+D*20,158],dive:[400+D*150,206],parry:[400+D*156,150],tip:[400+D*150,98],punch:[400+D*62,128],foot:[400+D*62,240],'in':[400+D*168,112],inlow:[400+D*168,234]}[kind]||[400,170];
  kp._busy=true;tk._busy=true;var fly=kind==='chip'?860:kind==='over'?520:500,arc=kind==='chip'?170:kind==='over'?90:kind==='low'||kind==='inlow'||kind==='foot'?12:46,BS=0.42,HIT=460+fly;
  var KX=FKX,KY=FKY,KS=FKS;
  function sad(){kf(tk,[[0,{x:KX,y:KY,s:KS,r:0}],[260,{x:KX-2,y:KY+6,s:KS-.02,r:-4}],[800,{x:KX-6,y:KY+8,s:KS-.02,r:-5}]]);kf(el(P,'tal'),[[0,{x:-40,y:-232}],[260,{x:-40,y:-232,r:112}],[900,{x:-40,y:-232,r:118}]]);kf(el(P,'tar'),[[0,{x:42,y:-230}],[260,{x:42,y:-230,r:-128}],[900,{x:42,y:-230,r:-134}]]);}
  /* run-up: two strides, lean in, plant and strike */
  kf(tk,[[0,{x:276,y:510,s:.8}],[180,{x:300,y:502,r:3,s:.77,a:9}],[360,{x:324,y:496,r:5,s:.73,a:9}],[460,{x:KX,y:KY,r:-3,s:KS}],[900,{x:KX,y:KY,r:-5,s:KS}]]);
  kf(kl,[[0,{x:12,y:-104,r:0}],[180,{x:12,y:-104,r:18}],[300,{x:12,y:-104,r:-18}],[400,{x:12,y:-104,r:-42}],[480,{x:12,y:-104,r:kind==='chip'?24:48,e:'in'}],[800,{x:12,y:-104,r:30}],[1100,{x:12,y:-104,r:0}]]);
  /* ---- keeper ---- */
  var ready=kpPose(400,FGY,{}),low=kpPose(400,FGY,{lL:42,kL:70,lR:42,kR:70,aL:42,eL:70,aR:42,eR:70}),held=false;
  function keep(o){if(held)b.setAttribute('transform','translate('+n1(o.g[0])+' '+n1(o.g[1])+') rotate(540) scale('+BS+')');}
  function run(fr){kpRun(P,[[0,ready],[300,low]].concat(fr),null,keep);}
  /* a full-stretch dive to (tx,ty) in direction d: lean and step, drive off the near leg, both arms out, then land on the side */
  function dive(d,tx,ty,o){o=o||{};var up=ty<150,rr=d*(up?52:ty>205?80:70),nr=d<0?'L':'R',fr2=d<0?'R':'L',a={r:rr},c={r:d*24};
   a['a'+nr]=o.one?172:189;a['e'+nr]=4;a['a'+fr2]=196;a['e'+fr2]=2;a['l'+nr]=22;a['k'+nr]=62;a['l'+fr2]=16;a['k'+fr2]=4;
   if(o.one){a['a'+fr2]=100;a['e'+fr2]=30;}
   c['a'+nr]=110;c['e'+nr]=30;c['a'+fr2]=120;c['e'+fr2]=20;c['l'+nr]=46;c['k'+nr]=74;c['l'+fr2]=30;c['k'+fr2]=10;
   var A=kpReach(kpPose(0,0,a),tx,ty,o.one?nr:''),step=kpPose(400+d*26,FGY,c),L={r:d*88,s:.95};
   for(var k in a)if(k!=='r')L[k]=a[k];L['l'+nr]=30;L['k'+nr]=80;L['l'+fr2]=12;L['k'+fr2]=24;L.x=A.x+d*10;L.y=FGY-16;var U={};for(k in L)U[k]=L[k];U.y=FGY-22;
   return [[600,step],[HIT,with_(A,'out')],[HIT+300,with_(L,'in')],[HIT+390,U],[HIT+480,L],[2600,L]];}
  function with_(q,e){var o={},k;for(k in q)o[k]=q[k];o.e=e;return o;}
    if(kind==='catch'||kind==='hold'){var rc=kpReach(kpPose(0,0,{aL:96,eL:80,aR:96,eR:80,lL:26,kL:30,lR:26,kR:30}),t[0],t[1]);rc.y=Math.min(rc.y,kpPose(0,FGY,{}).y);
   rc.aL=rc.aR=116;rc.eL=rc.eR=96;kpReach(rc,t[0],t[1]);if(rc.y>200){t[1]-=rc.y-198;rc.y=198;}
   var hg=kpPose(rc.x,FGY,{aL:20,eL:-120,aR:20,eR:-120,lL:16,kL:18,lR:16,kR:18}),dn=kpPose(rc.x,FGY,{aL:20,eL:-120,aR:20,eR:-120,lL:40,kL:72,lR:40,kR:72});run([[HIT,with_(rc,'out')],[HIT+170,with_(dn,'in')],[HIT+420,hg],[2600,hg]]);}
  else if(kind==='foot'){var wd={r:D*-10,aL:92,eL:14,aR:92,eR:14};wd['l'+(left?'L':'R')]=72;wd['k'+(left?'L':'R')]=6;wd['l'+(left?'R':'L')]=44;wd['k'+(left?'R':'L')]=92;var wq=kpPose(400+D*8,FGY-2,wd),rs=kpPose(400,FGY,{});run([[HIT,with_(wq,'out')],[HIT+260,wq],[HIT+700,rs],[2600,rs]]);}
  else if(kind==='punch'){var pu={r:D*16,lL:10,kL:40,lR:22,kR:50};pu.aL=178;pu.eL=6;pu.aR=178;pu.eR=6;var pq=kpReach(kpPose(0,0,pu),t[0],t[1]+6),pl=kpPose(pq.x,FGY,{lL:36,kL:60,lR:36,kR:60,aL:70,eL:50,aR:70,eR:50}),pr=kpPose(pq.x,FGY,{});run([[640,kpPose(400+D*30,FGY,{lL:44,kL:80,lR:44,kR:80,aL:120,eL:40,aR:120,eR:40})],[HIT,with_(pq,'out')],[HIT+280,with_(pl,'in')],[HIT+520,pr],[2600,pr]]);}
  else if(kind==='over'){var ju=kpReach(kpPose(0,0,{aL:172,eL:6,aR:172,eR:6,lL:8,kL:12,lR:8,kR:12}),400+D*40,76),jr=kpPose(400+D*40,FGY,{});run([[660,low],[HIT,with_(ju,'out')],[HIT+300,with_(kpPose(400+D*40,FGY,{lL:38,kL:64,lR:38,kR:64}),'in')],[HIT+560,jr],[2600,jr]]);}
  else if(kind==='mid'||kind==='chip'||kind==='inmid'||kind==='post'||kind==='bar'){var wx=kind==='bar'||kind==='post'?D:-D;run(kind==='post'?dive(D,t[0]-D*62,t[1]+8):dive(wx,400+wx*142,kind==='bar'?130:206));}
  else if(kind==='top'||kind==='in')run(dive(D,t[0]-D*(kind==='top'?52:46),t[1]+34));
  else if(kind==='low'||kind==='inlow')run(dive(D,t[0]-D*50,t[1]-16));
  else run(dive(D,t[0],t[1],{one:kind==='tip'}));
  /* ---- ball ---- */
  later(460,function(){comet(P,b,fly+120,'#ffffff',30);var pf=el(P,'puf');if(pf){show(pf,true);kf(pf,[[0,{x:392,y:476,s:.3}],[260,{x:384,y:472,s:1.2,e:'out'}]],function(){show(pf,false);});}
   kf(sh,[[0,{x:392,y:478,s:.86}],[fly,{x:t[0],y:FGY-2,s:.4,e:'out'}]]);
   kf(b,[[0,{x:392,y:456,s:.86,r:0}],[fly,{x:t[0],y:t[1],s:BS,r:540,a:arc,e:'out'}]],function(){
    var bx=t[0],by=t[1],B0={x:bx,y:by,s:BS,r:540};function go(fr,cb){kf(b,[[0,B0]].concat(fr),cb);}function shd(x,ms){kf(sh,[[0,{x:bx,y:FGY-2,s:.4}],[ms,{x:x,y:FGY+40,s:.55}]]);}
    if(scored){show(sh,false);/* the net stretches back where the ball hits it, then the ball drops */
     var nb=el(P,'nbg');if(nb){nb.setAttribute('transform','translate('+n1(bx)+' '+n1(by)+') scale(.2)');show(nb,true);kf(nb,[[0,{x:bx,y:by,s:.3}],[110,{x:bx,y:by-2,s:1.15,e:'out'}],[260,{x:bx,y:by,s:.8}],[420,{x:bx,y:by+4,s:.2}]],function(){show(nb,false);});}
     go([[110,{x:bx+D*5,y:by-3,s:BS-.05,r:560,e:'out'}],[430,{x:bx-D*4,y:246,s:BS,r:620,e:'in'}],[560,{x:bx-D*8,y:234,s:BS,r:660,e:'out'}],[680,{x:bx-D*10,y:246,s:BS,r:690,e:'in'}]]);
     kf(el(P,'netg'),[[0,{x:0,y:0,s:1}],[90,{x:0,y:-7}],[220,{x:0,y:3}],[360,{x:0,y:0}]]);ban(P,txt);
     /* arms up, then celebrations take turns: jumps, a knee slide, a spinning leap, a run to the corner */
     kf(el(P,'tal'),[[0,{x:-40,y:-232}],[180,{x:-40,y:-232,r:72,e:'out'}]]);kf(el(P,'tar'),[[0,{x:42,y:-230}],[180,{x:42,y:-230,r:-112,e:'out'}]]);
     kf(tk,[[[0,{x:KX,y:KY,s:KS}],[200,{x:KX,y:KY-34,s:KS,e:'out'}],[380,{x:KX,y:KY,s:KS,e:'in'}],[560,{x:KX,y:KY-30,s:KS,e:'out'}],[740,{x:KX,y:KY,s:KS,e:'in'}]],
      [[0,{x:KX,y:KY,s:KS,r:0}],[180,{x:KX-30,y:KY+10,s:KS,r:-8}],[640,{x:KX-180,y:KY+50,s:KS,r:-14,e:'out'}],[900,{x:KX-196,y:KY+52,s:KS,r:-10}]],
      [[0,{x:KX,y:KY,s:KS,r:0}],[120,{x:KX,y:KY+8,s:KS-.02,r:0}],[340,{x:KX-10,y:KY-56,s:KS,r:-12,e:'out'}],[560,{x:KX-20,y:KY,s:KS,r:8,e:'in'}],[700,{x:KX-20,y:KY+4,s:KS-.01,r:0}]],
      [[0,{x:KX,y:KY,s:KS,r:0}],[200,{x:KX+50,y:KY-10,s:KS-.03,r:6,a:10}],[400,{x:KX+130,y:KY-24,s:KS-.06,r:6,a:12}],[600,{x:KX+220,y:KY-38,s:KS-.09,r:6,a:12}],[820,{x:KX+310,y:KY-52,s:KS-.12,r:4,a:12}]]][seed%4]);return;}
    ban(P,txt);var mine=kind==='catch'||kind==='dive'||kind==='tip'||kind==='foot'||kind==='parry'||kind==='punch';if(mine)cheer(P);sad();
    if(kind==='catch'||kind==='hold'||kind==='dive'){held=true;show(sh,false);return;}
    if(kind==='bar'){kf(el(P,'netg'),[[0,{x:0,y:0}],[60,{x:0,y:-5}],[180,{x:0,y:2}],[260,{x:0,y:0}]]);go([[420,{x:bx-D*24,y:262,s:.48,r:640,e:'in'}],[760,{x:bx-D*40,y:372,s:.64,r:760,a:46,e:'lin'}]]);shd(bx-D*40,760);return;}
    show(sh,false);
    if(kind==='over'){go([[480,{x:bx+D*40,y:-50,s:.34,r:700,e:'out'}]]);return;}
    if(kind==='tip'){go([[420,{x:bx+D*46,y:-40,s:.38,r:700,a:10,e:'out'}]]);return;}
    if(kind==='post'){kf(el(P,'netg'),[[0,{x:0,y:0}],[60,{x:D*4,y:0}],[160,{x:0,y:0}]]);go([[600,{x:bx-D*150,y:380,s:.66,r:300,a:50,e:'out'}]]);return;}
    if(kind==='punch'){go([[520,{x:bx+D*150,y:330,s:.62,r:200,a:110,e:'lin'}],[800,{x:bx+D*220,y:372,s:.68,r:0,a:30,e:'lin'}]]);return;}
    if(kind==='foot'){go([[500,{x:bx+D*250,y:330,s:.58,r:300,a:30,e:'out'}]]);return;}
    /* parried round the post, or your shot pushed away */
    go([[520,{x:bx+D*120,y:300,s:.52,r:200,a:46,e:'out'}],[760,{x:bx+D*170,y:326,s:.56,r:60}]]);});});}
function footKind(L,i){var h=Math.floor(i/2);if(L.take)return L.ok?[null,'chip','mid','low','top'][L.s||2]:['save','bar','hold','post','over'][i%5];
 return L.ok?[null,h%2?'foot':'punch',h%2?'parry':'tip','dive',h%2?'dive':'catch'][L.s||2]:['in','inlow','inmid'][i%3];}
function footText(L,kind){if(L.take)return L.ok?{top:'TOP CORNER!',low:'GOAL!',mid:'DOWN THE MIDDLE!',chip:'CHEEKY CHIP!'}[kind]:{save:'SAVED!',post:'OFF THE POST!',over:'OVER THE BAR!',bar:'OFF THE CROSSBAR!',hold:'KEEPER HOLDS IT!'}[kind];
 return L.ok?{'catch':'WHAT A CATCH!',dive:'DIVING SAVE!',parry:'PUSHED WIDE!',tip:'FINGERTIP SAVE!',punch:'PUNCHED CLEAR!',foot:'SAVED WITH A FOOT!'}[kind]:{'in':'THEY SCORED!',inlow:'INTO THE CORNER!',inmid:'SENT YOU THE WRONG WAY!'}[kind];}
function takerBold(k,O,P){var sk=k.skin;
 function leg(path,cS){return Ln(path,O,26)+Ln(path,cS,18);}
 return El(10,0,86,14,'rgba(0,0,0,.22)')+
 /* standing leg */
 leg('M-14 -104 L-26 -54',sk)+leg('M-26 -54 L-34 -12',k.socks)+Pa('M-50 -16 h28 l4 10 a6 6 0 0 1 -6 6 h-30 a6 6 0 0 1 4 -16z',k.boots,st(O,4))+
 /* kicking leg */
 G(P+'kl','translate(12 -104)',leg('M0 0 L22 46',sk)+leg('M22 46 L34 84',k.socks)+Pa('M22 80 h26 l6 10 a6 6 0 0 1 -6 6 h-28z',k.boots,st(O,4)))+
 Pa('M-40 -152 H40 L46 -100 L8 -96 L2 -108 L-4 -96 L-44 -100 Z',k.shorts,st(O,4))+
 G(P+'tal','translate(-40 -232)',Ln('M0 0 L-38 36 L-60 28',O,24)+Ln('M0 0 L-38 36 L-60 28',sk,16))+G(P+'tar','translate(42 -230)',Ln('M0 0 L32 34 L42 60',O,24)+Ln('M0 0 L32 34 L42 60',sk,16))+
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
  for(k in b){if(k==='e'||k==='arc')continue;var av=a[k]===undefined?0:a[k];o[k]=av+(b[k]-av)*q;}if(b.arc)o.y-=b.arc*4*p*(1-p);return o;}return fr[0][1];}
 if(reduce){fn(at(T));if(cb)cb();return;}var t0=null,k=TS,gn=gen;function f(ts){if(gn!==gen)return;if(t0===null)t0=ts;var t=Math.min(T,(ts-t0)/k);fn(at(t));if(t<T)raf(f);else if(cb)cb();}raf(f);}
/* the batter stands side-on: feet level with the crease, knees bent, both hands on the handle, head turned to the bowler.
   Hands at (hx,hy), bat angle r (0 = blade straight up, 180 = straight down); the arms follow the hands. */
function batSet(P,hx,hy,r){var g=el(P,'btg');if(!g)return;g.setAttribute('transform','translate('+n1(hx)+' '+n1(hy)+') rotate('+n1(r)+')');
 var a=batArms(hx,hy,r);el(P,'ar1').setAttribute('d',a[0]);el(P,'ar2').setAttribute('d',a[1]);el(P,'ar1s').setAttribute('d',a[2]);el(P,'ar2s').setAttribute('d',a[3]);}
/* two-part arm with a real elbow; side picks which way the elbow points */
function armIK(sx,sy,hx,hy,L,side){var dx=hx-sx,dy=hy-sy,d=Math.sqrt(dx*dx+dy*dy)||1,m=2*L-1;if(d>m){L=d/2+.5;}var h=Math.sqrt(Math.max(0,L*L-d*d/4))*side;return [[sx,sy],[(sx+hx)/2-dy/d*h,(sy+hy)/2+dx/d*h],[hx,hy]];}
function batArms(hx,hy,r){var a=r*Math.PI/180,ux=Math.sin(a),uy=-Math.cos(a),n=armIK(2,-150,hx+ux*4,hy+uy*4,33,1),f=armIK(22,-154,hx-ux*8,hy-uy*8,33,1);
 return [pD(n),pD(f),pD([n[0],n[1]]),pD([f[0],f[1]])];}
var BAT0={x:46,y:-92,r:186};
function batterFlat(k,P){var sk=k.skin,sh=k.shirt,dk=shade(k.shirt,-0.25),tr='#f4f1e6',tr2='#ddd8c6',a=batArms(BAT0.x,BAT0.y,BAT0.r);
 function leg(d,c){return Ln(d,c,19);}function pad(x1,y1,x2,y2){var o='',dx=x2-x1,dy=y2-y1,i;o+=Ln('M'+x1+' '+y1+' L'+x2+' '+y2,'#cfd6dc',26)+Ln('M'+x1+' '+y1+' L'+x2+' '+y2,'#ffffff',21);for(i=1;i<4;i++){var x=x1+dx*i/4,y=y1+dy*i/4;o+=Ln('M'+n1(x-9)+' '+n1(y)+' L'+n1(x+9)+' '+n1(y+2),'#cfd6dc',2.5);}return o;}
 return El(14,0,66,11,'rgba(0,0,0,.16)')+
 /* front leg (nearer the bowler), then the back leg */
 leg('M10 -94 L40 -60 L34 -22',tr2)+pad(41,-58,35,-26)+Pa('M22 -20 h22 q14 4 14 11 h-36z','#fff')+
 G('','',Ln('M22 -154 L30 -146',dk,16))+'<path id="'+P+'ar2" d="'+a[1]+'" fill="none" stroke="'+shade(sk,-0.12)+'" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path id="'+P+'ar2s" d="'+a[3]+'" fill="none" stroke="'+dk+'" stroke-width="15" stroke-linecap="round"/>'+
 leg('M-10 -92 L16 -50 L-2 -10',tr)+pad(16,-50,1,-14)+Pa('M-14 -8 h22 q14 4 14 11 h-36z','#fff')+
 Pa('M-26 -96 Q-26 -106 -16 -114 L22 -104 Q20 -88 12 -84 H-16 Q-26 -86 -26 -96Z',tr)+
 /* back and chest, leaning over the ball */
 Pa('M-24 -102 Q-26 -140 -8 -158 Q8 -170 28 -162 Q38 -150 30 -128 Q24 -112 20 -98 Q0 -92 -24 -102Z',sh)+Pa('M-24 -102 Q-26 -140 -8 -158 Q-4 -162 2 -164 Q-10 -140 -6 -98 Q-16 -98 -24 -102Z',dk,' opacity=".55"')+
 Tx(2,-118,esc(k.num),24,k.shirt2,null,' font-weight="700"')+
 /* head turned to look over the front shoulder */
 R(12,-178,14,18,sk)+C(24,-186,17,sk)+Pa('M3 -182 Q0 -208 24 -208 Q44 -208 42 -188 L46 -183 Q34 -182 28 -186 Q22 -178 12 -176 Q4 -176 3 -182Z',shade(k.shirt,-0.45))+Ln('M44 -184 L42 -170 M38 -184 L37 -168 M30 -172 L43 -173','#cfd8dc',2.2)+
 G(P+'btg','translate('+BAT0.x+' '+BAT0.y+') rotate('+BAT0.r+')',R(-5,-18,10,32,'#3a3a3a',' rx="4"')+Pa('M-8 -18 L8 -18 L11 -98 Q0 -106 -11 -98 Z','#e6c48a')+Pa('M-3 -22 L3 -22 L4 -92 L-4 -92Z','#c9a46a')+C(0,6,8.5,'#ffffff',st('#c5ccd3',1.5))+C(0,-6,8.5,'#ffffff',st('#c5ccd3',1.5)))+
 '<path id="'+P+'ar1" d="'+a[0]+'" fill="none" stroke="'+sk+'" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path id="'+P+'ar1s" d="'+a[2]+'" fill="none" stroke="'+shade(sh,-0.12)+'" stroke-width="15" stroke-linecap="round"/>';}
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
  var C0={x:BAT0.x,y:BAT0.y,r:BAT0.r},UP={x:22,y:-142,r:-12};
  bat([[0,C0],[520,C0],[880,UP],[960,UP]]);
  later(560,function(){show(b,true);
   kf(b,[[0,{x:446,y:282,s:.3}],[300,{x:420,y:408,s:.72,e:'lin'}],[470,{x:404,y:420,s:1.15,a:12,e:'lin'}]],function(){
    var x0=404,y0=420;
    if(!ok&&L.out==='bowled'){
     /* comes down too late: the ball goes under the bat and hits the stumps */
     bat([[0,UP],[180,{x:58,y:-112,r:110,e:'in'}],[600,{x:58,y:-104,r:150}],[1100,C0]]);
     kf(b,[[0,{x:x0,y:y0,s:1.15}],[130,{x:446,y:440,s:1.25,e:'lin'}]],function(){
      kf(el(P,'bl1'),[[0,{x:441,y:503,r:0}],[600,{x:380,y:500,r:-300,a:90,e:'out'}]]);kf(el(P,'bl2'),[[0,{x:463,y:503,r:0}],[600,{x:540,y:505,r:320,a:100,e:'out'}]]);
      kf(el(P,'stk'),[[0,{x:452,y:506,r:0}],[120,{x:452,y:506,r:14,e:'out'}],[300,{x:452,y:506,r:10}]]);kf(b,[[0,{x:446,y:440,s:1.25}],[400,{x:490,y:500,s:1.3,a:20,e:'out'}]]);ban(P,L.txt);});return;}
    if(L.out==='lbw'){
     /* plays across the line: the ball hits the front pad and drops */
     bat([[0,UP],[190,{x:58,y:-118,r:128,e:'in'}],[420,{x:10,y:-126,r:228,e:'out'}],[1100,C0]]);
     kf(b,[[0,{x:x0,y:y0,s:1.15}],[90,{x:356,y:462,s:1.2,e:'lin'}],[200,{x:374,y:478,s:1.2,a:8,e:'out'}],[380,{x:390,y:502,s:1.2,a:10,e:'in'}]]);
     later(90,function(){kf(bt,[[0,{x:320,y:500,r:0}],[90,{x:317,y:500,r:-2}],[260,{x:320,y:500,r:0}]]);});
     later(240,function(){kf(bw,[[0,{x:436,y:330,s:1.02}],[180,{x:436,y:306,s:1.02,e:'out'}],[340,{x:436,y:330,s:1.02,e:'in'}],[520,{x:436,y:310,s:1.02,e:'out'}],[680,{x:436,y:330,s:1.02,e:'in'}]]);ban(P,L.txt);});return;}
    /* straight bat: down the line of the ball, then the follow-through */
    var pull=L.pts>=4&&L.dir===1,cut4=L.pts===4&&L.dir===2,hit=pull?{x:56,y:-122,r:104}:cut4?{x:60,y:-120,r:118}:{x:56,y:-126,r:150},
     fin=L.pts===6?(pull?{x:-22,y:-158,r:-118}:{x:16,y:-196,r:-50}):L.pts===4||L.out?(pull?{x:-20,y:-146,r:-100}:cut4?{x:64,y:-150,r:40}:{x:48,y:-184,r:4}):{x:58,y:-118,r:156};
    /* step into the shot (or back for the pull), then settle */
    var sx1=pull?-8:14,sy1=pull?4:-6;if(L.pts!==1&&L.pts!==2)kf(bt,[[0,{x:320,y:500}],[120,{x:320+sx1,y:500+sy1,r:pull?-4:3}],[380,{x:320+sx1,y:500+sy1,r:pull?-7:-2}],[1100,{x:320+sx1,y:500+sy1,r:0}],[1500,{x:320,y:500}]]);
    bat([[0,UP],[120,{x:hit.x,y:hit.y,r:hit.r,e:'in'}],[380,{x:fin.x,y:fin.y,r:fin.r,e:'out'}],[1100,{x:fin.x,y:fin.y,r:fin.r}],[1500,C0]]);
    later(110,function(){
     if(L.out==='caught'){var fd=el(P,'fd');kf(b,[[0,{x:x0,y:y0,s:1.15}],[800,{x:604,y:286,s:.5,a:190,e:'lin'}]],function(){kf(fd,[[0,{x:612,y:338,s:1.15}],[160,{x:612,y:318,s:1.15,e:'out'}],[320,{x:612,y:338,s:1.15,e:'in'}]]);show(b,false);ban(P,L.txt);});
      kf(fd,[[0,{x:612,y:338,s:1.15}],[700,{x:606,y:330,s:1.15}]]);return;}
     if(L.pts===6){var tg=[[420,110],[120,100],[690,104]][L.dir];comet(P,b,900,'#ffffff',14);kf(b,[[0,{x:x0,y:y0,s:1.15}],[900,{x:tg[0],y:tg[1],s:.26,a:130,e:'out'}]],function(){show(b,false);});later(420,function(){cheer(P);ban(P,L.txt);});return;}
     if(L.pts===4){var tx=L.dir===1?-20:820;kf(b,[[0,{x:x0,y:y0,s:1.15}],[260,{x:x0+(tx-x0)*.35,y:352,s:.7,a:18,e:'lin'}],[800,{x:tx,y:300,s:.45,e:'out'}]],function(){show(b,false);});later(300,function(){cheer(P);ban(P,L.txt);});return;}
     /* nudge into a gap and run */
     var gx=L.pts===2?230:356,gy=L.pts===2?340:388;kf(b,[[0,{x:x0,y:y0,s:1.15}],[700,{x:gx,y:gy,s:.7,e:'out'}]]);
     kf(bt,[[0,{x:320,y:500,s:1}],[250,{x:340,y:470,s:.92,e:'in'}],[500,{x:352,y:440,s:.84}],[750,{x:340,y:470,s:.92}],[1000,{x:320,y:500,s:1,e:'out'}]]);ban(P,L.txt);});});});}

add('cricket',{n:'Cricket',pow:['1 run','2 runs','4 runs','6 runs'],q:0.76,head:'Hit a six!',st:'flat',dur:2300,game:crickCalc,len:10,card:crickCard,
 draw:function(P,k,gs){return crickDraw(P,k,gs);},
 idle:function(P,f){var g=el(P,'btg');if(!g)return false;if(!g._busy)batSet(P,BAT0.x,BAT0.y,BAT0.r+Math.sin(f/9)*5);return true;},
 play:function(P,ok,gb){crickPlay(P,ok,gb);}
});
/* a few fading copies that chase a moving ball */
function bowlerFlat(P){return El(0,4,16,4,'rgba(0,0,0,.15)')+Ln('M-2 -24 L-10 -10 L-6 0','#f5f5f5',6)+Ln('M2 -24 L10 -12 L16 -4','#f5f5f5',6)+
 R(-8,-46,16,24,'#ffffff',' rx="5"')+C(0,-52,7,'#a86b3c')+Pa('M-7 -54 Q0 -63 7 -54 Z','#222')+G(P+'arm','translate(0 -46)',Ln('M0 0 L0 -22','#ffffff',5)+C(0,-23,2.5,'#a86b3c'))+Ln('M-4 -44 L-14 -30','#ffffff',5);}

/* =====================================================================
   TENNIS: retro flat, clay court
   ===================================================================== */
/* the shots the opponent sends over: where the ball reaches Thomas (x), and the side he plays it on. He has to run for most of them. */
var TNM=[{x:560,sd:1},{x:176,sd:-1},{x:404,sd:1},{x:262,sd:-1},{x:640,sd:1},{x:120,sd:-1},{x:480,sd:1}],TNY=506;
/* racket hand at (x,y), racket angle r; the arm bends to reach it, and both hands hold on for a backhand */
function tenRk(P,x,y,r,two){var g=el(P,'rk');if(!g)return;g.setAttribute('transform','translate('+n1(x)+' '+n1(y)+') rotate('+n1(r)+')');
 el(P,'ma').setAttribute('d',pD(armIK(30,-190,x,y,40,1)));el(P,'mb').setAttribute('d',two>.05?pD(armIK(-30,-190,-34+(x+34)*two,-124+(y+8+124)*two,40,-1)):'M-30 -190 L-50 -152 L-34 -124');}
function tenLeg(P,a){var l=el(P,'mll'),r=el(P,'mlr');if(l){l.setAttribute('transform','translate(-14 -84) rotate('+n1(a)+')');r.setAttribute('transform','translate(14 -84) rotate('+n1(-a)+')');}}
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
  var ox0=gs.count%2?320:500;s+=G(P+'op','translate('+ox0+' 214) scale(.55)',retroPlayer(P,'#f2e8d5','#24423f','#d9a066'),' data-ox="'+ox0+'"');
  /* net */
  s+=G(P+'mk','',El(0,0,10,4,'#a5522c'),' visibility="hidden"');
  s+=G(P+'bsh','translate(470 214)',El(0,0,10,4,'rgba(0,0,0,.25)'),' visibility="hidden"');
  s+=G(P+'net','',R(84,296,632,36,'url(#'+P+'mesh)')+R(84,294,632,6,cl)+Ln('M400 296 V332',cl,3))+R(78,288,10,48,'#24423f',' rx="3"')+R(712,288,10,48,'#24423f',' rx="3"')+R(84,332,632,3,'rgba(0,0,0,.15)');
  /* Thomas from behind */
  s+=G(P+'me','translate(330 506)',retroMe(k,P));
  s+=G(P+'ball','translate(470 186)',C(0,0,9,'#e6e14a')+Ln('M-6 -4 Q0 2 6 -4',  '#fff',1.5),' visibility="hidden"');
  s+=tenHud(gs);
  s+=banner(P,'retro');return s;},
 idle:function(P,f){var me=el(P,'me'),op=el(P,'op');if(!me)return false;if(!me._busy){me.setAttribute('transform','translate('+n1(330+Math.sin(f/20)*6)+' '+n1(506-Math.abs(Math.sin(f/10))*4)+')');tenLeg(P,Math.sin(f/10)*3);op.setAttribute('transform','translate('+n1(+op.getAttribute('data-ox')+Math.sin(f/24)*8)+' 214) scale(.55)');}return true;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'ball'),sh=el(P,'bsh'),me=el(P,'me'),op=el(P,'op');me._busy=true;show(b,true);show(sh,true);show(el(P,'mk'),false);
  var m0=trOf(me).x,V=TNM[(gb.count*3+(gb.cur.ga||0))%7],sm=L.shot==='smash',vol=L.shot==='volley',air=sm||vol,hx=sm?250+(V.x-120)*.55:V.x,sd=sm?1:V.sd,low=L.shot==='drop'||L.shot==='net',hy=sm?268:vol?352:low?404:372,
   ps=L.shot==='pass',px=hx-(sm?44:sd>0?92:-88)-(ps?sd*96:0),far=Math.abs(px-m0),dir=px<m0?-1:1,my=vol?474:TNY,ox=gb.count%2?500:320,gyB=my-50;
  op.setAttribute('transform','translate('+ox+' 214) scale(.55)');
  kf(el(P,'oprk'),[[0,{x:22,y:-70,r:0}],[120,{x:22,y:-70,r:-40}],[260,{x:22,y:-70,r:70,e:'in'}],[560,{x:22,y:-70,r:0}]]);
  if(air){/* a lob to smash, or a flat ball to volley: both are hit before they bounce */
   kf(b,[[0,{x:ox+30,y:186,s:.6}],[780,{x:hx,y:hy,s:1.1,a:sm?120:30,e:'lin'}]]);kf(sh,[[0,{x:ox+30,y:214,s:.6}],[780,{x:hx,y:gyB,s:1.1,e:'lin'}]]);}
  else{var bx=ox+30+(hx-ox-30)*.78;/* bounces inside the court, then carries on out to him */
   kf(b,[[0,{x:ox+30,y:186,s:.6}],[560,{x:bx,y:430,s:1,a:60,e:'lin'}],[760,{x:hx,y:hy,s:1.1,a:low?10:26,e:'lin'}]]);
   kf(sh,[[0,{x:ox+30,y:214,s:.6}],[560,{x:bx,y:432,s:1,e:'lin'}],[760,{x:hx,y:gyB,s:1.1,e:'lin'}]]);}
  /* run to the ball with real strides, plant, swing, then get back towards the middle */
  var st0=Math.max(2,Math.round(far/46));
  tick(640,function(p){var q=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2,a=Math.sin(p*Math.PI*st0)*(1-Math.pow(p,6))*Math.min(30,8+far*.14);tenLeg(P,a);me.setAttribute('transform','translate('+n1(m0+(px-m0)*q)+' '+n1(TNY+(my-TNY)*q-Math.abs(a)*.28)+') rotate('+n1(dir*Math.min(9,far*.05)*Math.sin(p*Math.PI))+')');},function(){
   tenLeg(P,sd*(low?20:13));
   kf(me,sm?[[0,{x:px,y:my}],[130,{x:px+4,y:my-44,r:-3,e:'out'}],[330,{x:px+8,y:my,r:4,e:'in'}],[700,{x:px+8,y:my}],[1300,{x:px+(330-px)*.7,y:TNY,a:8}]]:
    [[0,{x:px,y:my}],[140,{x:px+sd*8,y:my+(low?12:4),r:sd*(ps?13:low?9:4)}],[380,{x:px+sd*12,y:my+(low?10:3),r:sd*(ps?15:5)}],[700,{x:px+sd*8,y:my}],[1300,{x:px+(330-px)*.7,y:TNY,a:8}]],null);
   later(720,function(){tick(560,function(p){tenLeg(P,Math.sin(p*Math.PI*3)*(1-p)*16);});});});
  /* forehand, two-handed backhand, smash, block volley or a low scoop */
  var F=sm?[[0,{x:56,y:-124,r:40,t:0}],[420,{x:50,y:-226,r:-20,t:0}],[700,{x:44,y:-232,r:-110,t:0}],[790,{x:46,y:-250,r:4,t:0,e:'in'}],[1000,{x:10,y:-130,r:215,t:0,e:'out'}],[1500,{x:56,y:-124,r:40,t:0}]]:
   sd>0?[[0,{x:56,y:-124,r:40,t:0}],[480,{x:74,y:-150,r:vol?40:100,t:0}],[680,{x:78,y:low?-96:-140,r:vol?40:118,t:0}],[800,{x:62,y:low?-84:-132,r:vol?52:low?112:84,t:0,e:'in'}],[1000,{x:vol?58:-6,y:vol?-134:-196,r:vol?46:-70,t:0,e:'out'}],[1500,{x:56,y:-124,r:40,t:0}]]:
   [[0,{x:56,y:-124,r:40,t:0}],[420,{x:-40,y:-140,r:-60,t:1}],[680,{x:-52,y:low?-92:-134,r:vol?-46:-116,t:1}],[800,{x:-52,y:low?-84:-128,r:vol?-52:low?-112:-84,t:1,e:'in'}],[1000,{x:vol?-50:24,y:vol?-134:-196,r:vol?-46:58,t:1,e:'out'}],[1500,{x:56,y:-124,r:40,t:0}]];
  kfFn(F,function(o){tenRk(P,o.x,o.y,o.r,o.t);});
  later(790,function(){
   /* bounce points are inside the singles court (tramlines are out) */
   var T={line:[322,250,50,480,296,170],cross:[505,250,70,520,640,170],smash:[452,264,10,300,478,140],volley:[300,258,40,460,250,180],drop:[420,312,46,520,424,298]}[L.shot]||[505,250,70,520,640,170];
   var wide=(gb.count%2)===0,O2=wide?[572,242,600,150]:[436,204,446,150];
   var gw=L.gw?(L.gw==='you'?'GAME TO YOU!':'GAME TO THEM'):'',fin=L.end?(L.ga>L.gb?'YOU WIN '+L.ga+'-'+L.gb+'!':'THEY WIN '+L.gb+'-'+L.ga):'';
   if(ok){kf(b,[[0,{x:hx,y:hy,s:1.1}],[T[3],{x:T[0],y:T[1],s:.55,a:T[2],e:'lin'}],[T[3]+300,{x:T[4],y:T[5],s:.45,a:L.shot==='drop'?6:20,e:'out'}]],function(){show(b,false);});
    kf(sh,[[0,{x:hx,y:gyB,s:1.1}],[T[3],{x:T[0],y:T[1]+4,s:.55,e:'lin'}],[T[3]+300,{x:T[4],y:T[5]+40,s:.4}]],function(){show(sh,false);});
    var od=L.shot==='line'||L.shot==='volley'?-1:1;var oe=T[4]-ox,om=Math.abs(oe)>60?ox+oe*.62:ox+od*70;od=om<ox?-1:1;kf(op,[[0,{x:ox,y:214,s:.55}],[300,{x:ox+(om-ox)*.6,y:214,s:.55,a:4}],[520,{x:om,y:216,s:.55,r:20*od}],[900,{x:om+4*od,y:218,s:.55,r:24*od}]]);comet(P,b,T[3]+260,'#fdf8c8',11);
    if(L.s>=3)later(T[3]+480,function(){var q=trOf(me);kf(me,[[0,{x:q.x,y:q.y}],[160,{x:q.x,y:q.y-24,e:'out'}],[320,{x:q.x,y:TNY,e:'in'}]]);});
    later(T[3],function(){var mk=el(P,'mk');if(mk){mk.setAttribute('transform','translate('+T[0]+' '+(T[1]+4)+')');show(mk,true);}ban(P,L.txt);cheer(P);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}
   else if(L.shot==='out'){kf(b,[[0,{x:hx,y:hy,s:1.1}],[560,{x:O2[0],y:O2[1],s:.5,a:80,e:'lin'}],[860,{x:O2[2],y:O2[3],s:.42,a:20,e:'out'}]]);kf(sh,[[0,{x:hx,y:gyB,s:1.1}],[560,{x:O2[0],y:O2[1]+4,s:.5,e:'lin'}],[860,{x:O2[2],y:O2[3]+50,s:.4}]]);
    later(560,function(){var mk=el(P,'mk');if(mk){mk.setAttribute('transform','translate('+O2[0]+' '+(O2[1]+4)+')');show(mk,true);}});
    later(600,function(){ban(P,L.txt);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}
   else if(L.shot==='pass'){kf(b,[[0,{x:hx,y:hy,s:1.1}],[420,{x:hx+sd*46,y:530,s:1.4,e:'lin'}]]);kf(sh,[[0,{x:hx,y:gyB,s:1.1}],[420,{x:hx+sd*46,y:548,s:1.4}]]);
    later(400,function(){ban(P,L.txt);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}
   else{kf(b,[[0,{x:hx,y:hy,s:1.1}],[300,{x:400,y:310,s:.8,a:40}],[560,{x:398,y:344,s:.8,e:'in'}],[700,{x:400,y:352,s:.8,a:8}]]);
    kf(sh,[[0,{x:hx,y:gyB,s:1.1}],[300,{x:400,y:338,s:.8}],[560,{x:398,y:350,s:.8}]]);
    later(300,function(){kf(el(P,'net'),[[0,{x:0,y:0}],[80,{x:0,y:-5}],[180,{x:0,y:3}],[300,{x:0,y:0}]]);ban(P,L.txt);if(fin||gw)later(900,function(){ban(P,fin||gw);});});}});}
});
function retroPlayer(P,shirt,shorts,sk){return El(0,4,34,8,'rgba(0,0,0,.18)')+Ln('M-10 -40 L-14 -4 M10 -40 L14 -4',sk,10)+R(-20,-6,14,7,'#fff',' rx="3"')+R(6,-6,14,7,'#fff',' rx="3"')+
 R(-18,-58,36,22,shorts,' rx="5"')+Pa('M-22 -104 Q0 -110 22 -104 L20 -54 H-20 Z',shirt)+Ln('M-20 -98 L-30 -70',sk,9)+
 G(P+'oprk','translate(22 -70)',Ln('M0 0 L12 -18',sk,9)+R(10,-22,5,16,'#3d3d3d')+El(14,-44,12,16,'none',st('#24423f',4)))+C(0,-118,15,sk)+R(-15,-126,30,6,'#fff')+Pa('M-15 -124 Q0 -140 15 -124',  '#5a3a1a');}
function retroMe(k,P){var sk=k.skin;return El(4,0,58,11,'rgba(0,0,0,.18)')+
 G(P+'mll','translate(-14 -84)',Ln('M0 0 L-11 40 L-18 78',sk,15)+Pa('M-31 74 h24 v9 h-26z','#f2e8d5'))+G(P+'mlr','translate(14 -84)',Ln('M0 0 L9 40 L17 78',sk,15)+Pa('M9 74 h24 l3 9 h-27z','#f2e8d5'))+
 Pa('M-30 -118 H30 L34 -78 H-34 Z',k.shorts==='#ffffff'?'#24423f':k.shorts)+
 '<path id="'+P+'mb" d="M-30 -190 L-50 -152 L-34 -124" fill="none" stroke="'+sk+'" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>'+
 Pa('M-32 -200 Q0 -210 32 -200 L34 -116 H-34 Z',k.shirt)+Pa('M-32 -200 Q-20 -204 -10 -206 L-14 -116 H-34 Z','rgba(0,0,0,.12)')+Tx(0,-146,esc(k.num),30,k.shirt2,null,' font-weight="700"')+
 G(P+'rk','translate(56 -124) rotate(40)',R(-4,-20,8,34,'#3d3d3d',' rx="3"')+El(0,-46,20,28,'none',st('#24423f',6))+El(0,-46,15,23,'url(#'+P+'mesh)'))+
 '<path id="'+P+'ma" d="'+pD(armIK(30,-190,56,-124,40,1))+'" fill="none" stroke="'+sk+'" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>'+Ln('M-30 -192 L-34 -184 M30 -192 L34 -184',k.shirt,18)+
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
/* a road that really bends: 48 pixel rows, each pushed sideways by the curve of the track ahead.
   F1S keeps the place on the track, so the car never stops moving between questions. */
var F1S={},F1K=[0,1,1,0,-1.15,-1.15,.95,0,-.9,0,1.2,1.2,-1,0,0,-1.05,1,0],F1L=17,F1N=14;
function f1K(z){var u=z/F1L,i=Math.floor(u),p=u-i,n=F1K.length,a=F1K[((i%n)+n)%n],b=F1K[(((i+1)%n)+n)%n];p=p*p*(3-2*p);return a+(b-a)*p;}
function f1Z(t){return 3/(t+0.06);}
function f1St(P){return F1S[P]||(F1S[P]={pos:0,pan:0,v:.3,ox:0,or:0,dx:[],flip:[],n:[]});}
/* sideways shift of every row, in the scene's pixels */
function f1Bend(S){var dir=0,X=0,z0=f1Z(1),i;for(i=47;i>=0;i--){var t=(i+.5)/48,z=f1Z(t),dz=z-z0;dir+=f1K(S.pos+z)*0.0118*dz;X+=dir*dz;S.dx[i]=X*(5+92*t);z0=z;}}
function f1Dx(S,t){var u=Math.max(0,Math.min(47,t*48-.5)),i=Math.floor(u),b=Math.min(47,i+1);return S.dx[i]+(S.dx[b]-S.dx[i])*(u-i);}
function trackRows(S,P){var s='';for(var i=0;i<48;i++){var gy=56+i,t=i/48,hw=5+t*92,kw=0.8+t*9,y=gy*U,odd=Math.floor(f1Z(t)+S.pos)%2,w=300,cx=80;S.flip[i]=odd;
  function row(k){return R((cx-w)*U,y,w*2*U,U+0.4,k?'#5aa83a':'#4f9a33')+R((cx-hw-kw)*U,y,(hw+kw)*2*U,U+0.4,k?'#e8433a':'#f4f4f4')+R((cx-hw)*U,y,hw*2*U,U+0.4,k?'#686c72':'#61656b')+(k?R((cx-0.3-t*1.4)*U,y,(0.6+t*2.8)*U,U+0.4,'#e8e8e8'):'');}
  s+=G(P+'rw'+i,'translate('+n1(S.dx[i]*U)+' 0)',row(0)+G(P+'ro'+i,'',row(1),odd?'':' visibility="hidden"'));}
 return s;}
/* things beside the track. n = place along the lap; tyre walls line the outside of the bends */
function f1Obj(n){var z=n*3,k=f1K(z),a=Math.abs(k),side=a>.45?(k>0?-1:1):(n%2?1:-1),s='',i,j;
 if(a>.45){for(i=0;i<6;i++)for(j=0;j<3;j++){var c=(i+n)%2?'#e8433a':'#f4f4f4';s+=R(-96+i*32,-22-j*20,30,18,'#1b1b1f')+R(-94+i*32,-20-j*20,26,14,j===1?'#2e2e34':c)+R(-86+i*32,-16-j*20,10,6,'#1b1b1f');}s+=R(-96,-66,190,5,'#d9d9de');}
 else if(n%4===0)s+=R(-5,-60,10,60,'#6b3f1e')+R(-42,-120,84,46,'#2f7d3b')+R(-32,-146,64,30,'#3a9147')+R(-20,-164,40,22,'#46a253')+R(-30,-104,16,10,'#58b765');
 else if(n%4===1)s+=R(-70,-14,8,14,'#777')+R(62,-14,8,14,'#777')+R(-84,-62,168,48,['#1e5bd8','#ffd23f','#8e24aa'][n%3])+R(-84,-62,168,6,'#ffffff')+Tx(0,-28,['GO THOMAS','TT TYRES','TIMES FM'][n%3].replace('THOMAS','GO!'),18,n%3===1?'#1b2838':'#ffffff',"'Press Start 2P',monospace");
 else if(n%4===2)s+=R(-3,-90,6,90,'#cfd8dc')+R(3,-90,44,26,['#43a047','#ffd23f'][n%2])+R(-26,-40,20,40,'#ff7043')+R(-23,-56,14,14,'#d9a066')+R(-25,-60,18,6,'#ffffff');
 else s+=R(-60,-40,120,40,'#4c8f2f')+R(-46,-56,60,20,'#5aa83a')+R(20,-50,30,14,'#5aa83a');
 return [side,s];}
function f1Place(S,n){var z=n*3-S.pos,t=3/z-0.06;if(z<2.3||t<0.005)return null;var o=(5+92*Math.min(1.2,t)),cx=80+f1Dx(S,t),side=S.sd[n%F1N];return 'translate('+n1((cx+side*o*1.55+side*4)*U)+' '+n1((56+48*t)*U)+') scale('+n3(o/62)+')';}
function f1Scenery(S,P){var s='',i,a=Math.ceil((S.pos+2.3)/3);S.sd=[];for(i=a+F1N-1;i>=a;i--){var o=f1Obj(i),sl=i%F1N;S.sd[sl]=o[0];S.n[sl]=i;var p=f1Place(S,i);s+=G(P+'ob'+sl,p||'translate(-900 0)',o[1]);}return '<g id="'+P+'obs">'+s+'</g>';}
/* one frame of the road: rows, scenery, background and the car's own lean */
function f1Road(P){var S=f1St(P),i,e,me=el(P,'me');if(!el(P,'rw0')||!me)return;S.pos+=S.v;f1Bend(S);
 for(i=0;i<48;i++){el(P,'rw'+i).setAttribute('transform','translate('+n1(S.dx[i]*U)+' 0)');var odd=Math.floor(f1Z(i/48)+S.pos)%2;if(odd!==S.flip[i]){S.flip[i]=odd;show(el(P,'ro'+i),odd);}}
 var a=Math.ceil((S.pos+2.3)/3),box=el(P,'obs');for(i=a;i<a+F1N;i++){var sl=i%F1N;e=el(P,'ob'+sl);if(S.n[sl]!==i){var o=f1Obj(i);S.n[sl]=i;S.sd[sl]=o[0];e.innerHTML=o[1];box.insertBefore(e,box.firstChild);}var p=f1Place(S,i);if(p)e.setAttribute('transform',p);}
 var k=f1K(S.pos+5);S.pan=(S.pan+k*S.v*1.6)*0.997;el(P,'bg').setAttribute('transform','translate('+n1(-Math.max(-190,Math.min(190,S.pan*2.2)))+' 0)');
 S.st=(S.st||0)*.9+k*.1;me.setAttribute('transform',f1Me(S));}
function f1Me(S){return 'translate('+n1(290+(S.st||0)*34+S.ox)+' '+n1(386+(S.oy||0)+(Math.floor(S.pos*1.6)%2))+') rotate('+n1((S.st||0)*2.4+S.or)+' 110 80)';}
add('f1',{n:'F1',q:0.8,head:'Grand Prix!',st:'pix',dur:1900,race:1,rivals:3,
 draw:function(P,k,r){var s='',i,S=f1St(P);S.v=.3;S.ox=S.or=S.oy=0;S.k=r.k;f1Bend(S);srand(3);
  var sky=['#4f9fe0','#5ca8e4','#6ab1e8','#79baec','#8ac4ef','#9ccdf2'];for(i=0;i<6;i++)s+=R(0,i*9*U,W,9*U+1,sky[i]);
  s+='<g id="'+P+'bg" transform="translate('+n1(-Math.max(-190,Math.min(190,S.pan*2.2)))+' 0)">';
  s+=Pg('-260,270 -180,190 -90,230 20,160 150,236 260,176 400,240 520,170 640,232 760,150 880,226 980,180 1060,270','#7fb0a0')+Pg('-260,270 -120,216 40,244 200,206 380,250 560,212 740,246 900,204 1060,270','#6a9f86');
  s+=G(P+'cl','',sprite(['...wwww....','.wwwwwwww..','wwwwwwwwwww'],{w:'#ffffff'},U,40,40)+sprite(['....www...','.wwwwwwww.','wwwwwwwwww'],{w:'#ffffff'},U,540,60));
  /* grandstands */
  function stand(x0,x1){var o=R(x0*U,34*U,(x1-x0)*U,2*U,'#8a8f96')+R(x0*U,36*U,(x1-x0)*U,18*U,'#6f757d');for(var y=37;y<53;y+=2)for(var x=x0+1;x<x1-1;x++)if(rnd()<.7)o+=R(x*U,y*U,U,U,pick(['#e53935','#ffd23f','#ffffff','#1e88e5','#ff8a65','#7e57c2','#43a047']));
   for(x=x0;x<x1;x+=6)o+=R(x*U,30*U,U,6*U,'#8a8f96');return o;}
  s+='<g id="'+P+'crowd">'+stand(-44,-2)+stand(2,46)+stand(114,158)+stand(162,204)+'</g>';
  s+=R(-260,52*U,1320,4*U,'#2e7d32')+sprite(['ggg.gggg.ggggg.ggg.gggg','gggggggggggggggggggggggg'],{g:'#2e7d32'},U,46*U,50*U);
  [[6,'#1e5bd8','#ffffff','#e53935'],[150,'#e53935','#ffffff','#1e5bd8']].forEach(function(f){s+=R(f[0]*U,20*U,U,14*U,'#cfd8dc')+R((f[0]+1)*U,20*U,2*U,4*U,f[1])+R((f[0]+3)*U,20*U,2*U,4*U,f[2])+R((f[0]+5)*U,20*U,2*U,4*U,f[3]);});
  s+=R(50*U,40*U,U,16*U,'#9aa0a6')+R(109*U,40*U,U,16*U,'#9aa0a6')+R(50*U,40*U,60*U,7*U,'#f4f4f4')+R(50*U,40*U,14*U,7*U,'#1e5bd8')+R(96*U,40*U,14*U,7*U,'#e53935');
  s+=Tx(80*U,45.6*U,'TT GP',22,'#e53935',"'Press Start 2P',monospace");
  s+='</g>'+trackRows(S,P)+f1Scenery(S,P);
  s+='<g id="'+P+'spd" visibility="hidden">';for(i=0;i<10;i++)s+=G(P+'sl'+i,'',R(0,0,60,4,'#ffffff',' opacity=".75"'));s+='</g>';
  s+=G(P+'fl','',(function(){var o='';for(var y=0;y<3;y++)for(var x=0;x<28;x++)o+=R(x*U*1.2,y*U*1.2,U*1.2,U*1.2,(x+y)%2?'#111':'#fff');return o;})(),' visibility="hidden"');
  s+='<g id="'+P+'cars">';
  var cols=[['#1e88e5','#ffffff'],['#ffc107','#1e5bd8'],['#43a047','#ffffff']];
  var L=[[0.8375,G(P+'me',f1Me(S),G(P+'fire','',R(98,84,24,10,'#ffec27')+R(92,92,36,12,'#ffa300')+R(102,102,16,14,'#ff4d2e'),' visibility="hidden"')+carSprite(k.shirt,k.shirt2,5))]];
  for(i=0;i<3;i++){var d=r.rv[i]-r.me;L.push([f1Depth(d),G(P+'c'+i,f1Pose(d,i,S),carSprite(cols[i][0],cols[i][1],5),f1Depth(d)<1.08?'':' visibility="hidden"')]);}
  L.sort(function(a,b){return a[0]-b[0];});for(i=0;i<L.length;i++)s+=L[i][1];
  s+='</g>';
  s+=G(P+'sm','','',' visibility="hidden"');
  s+=G('','translate(16 14)',R(0,0,150,46,'#1d2b53')+R(4,4,142,38,'none',st('#fff',3))+'<text id="'+P+'hud" x="75" y="33" text-anchor="middle" font-size="20" fill="#ffec27" font-family="\'Press Start 2P\',monospace">P'+r.place+'/4</text>');
  s+=banner(P,'pix');return s;},
 idle:function(P,f,r){if(!el(P,'rw0'))return false;var me=el(P,'me');f1Road(P);if(me&&!me._busy&&r)f1Lay(P,r);return true;},
 play:function(P,ok,r,a){var me=el(P,'me'),S=f1St(P),i;me._busy=true;
  if(!ok){var sm=el(P,'sm'),grass=Math.round(r.k)%2===0,sd=F1_LANE[Math.max(0,r.place-2)]<0?1:-1;sm.innerHTML=sprite(['..gg..gg','.gggggggg','gggggggggg','.gggggg.gg'],{g:grass?'#8a6a3a':'#d0d0d0'},U,0,0);show(sm,true);
   if(grass){/* runs wide over the kerb, bumps along the grass and gathers it up */
    kfFn([[0,{x:0,r:0,y:0,v:.34}],[320,{x:sd*150,r:sd*5,y:0,v:.24}],[420,{x:sd*176,r:-sd*4,y:-6,v:.2}],[520,{x:sd*182,r:sd*4,y:0,v:.18}],[620,{x:sd*176,r:-sd*3,y:-5,v:.18}],[1080,{x:sd*20,r:-sd*5,y:0,v:.26}],[1400,{x:0,r:0,y:0,v:.3}]],function(o){S.ox=o.x;S.or=o.r;S.oy=o.y;S.v=o.v;});
    kf(sm,[[0,{x:300,y:470,s:.1}],[380,{x:380+sd*170,y:466,s:.6}],[900,{x:380+sd*230,y:430,s:2.1}]],function(){show(sm,false);});}
   else{/* locks the brakes: smoke and a wobble */
    kfFn([[0,{x:0,r:0,v:.34}],[140,{x:14,r:4,v:.2}],[300,{x:-16,r:-5,v:.12}],[460,{x:12,r:4,v:.1}],[640,{x:-6,r:-2,v:.14}],[1300,{x:0,r:0,v:.3}]],function(o){S.ox=o.x;S.or=o.r;S.v=o.v;});
    kf(sm,[[0,{x:250,y:470,s:.6}],[800,{x:150,y:400,s:2}]],function(){show(sm,false);});}}
  else{/* foot down: flames, speed lines and a faster road */
   show(el(P,'fire'),true);show(el(P,'spd'),true);kfFn([[0,{y:0,v:.34}],[260,{y:-16,v:.62}],[900,{y:-12,v:.62}],[1400,{y:0,v:.34}]],function(o){S.oy=o.y;S.v=o.v;});
   tick(1100,function(p){show(el(P,'fire'),p<1&&Math.floor(p*40)%3>0);for(var i=0;i<10;i++){var q=(p*2.2+i*.37)%1,x=i%2?1:-1,e=el(P,'sl'+i);if(!e)return;var d=60+q*q*420,yy=250+((i*53)%90)*q+q*q*190;e.setAttribute('transform','translate('+n1(400+x*d-(x<0?60*(.2+q):0))+' '+n1(yy)+') scale('+n3(.2+q)+' '+n3(.4+q)+')');}if(p===1)show(el(P,'spd'),false);});}
  raceRun(P,a,r,1400,function(P,s){f1Lay(P,s);},function(){me._busy=false;S.v=.3;S.ox=S.or=S.oy=0;if(r.fin){var fl=el(P,'fl');fl.setAttribute('transform','translate(316 120)');show(fl,true);}
   var h=el(P,'hud');if(h)h.textContent='P'+r.place+'/4';ban(P,raceText(a,r,ok));if(r.fin||ok)cheer(P);});}
});
/* where a rival car sits when it is d questions ahead of you (negative = behind) */
var F1_LANE=[-0.62,0.62,-0.62];
function f1Depth(d){var t=0.8375-Math.max(-0.35,Math.min(1,d/0.8))*0.72;return t;}
function f1Pose(d,i,S){var t=f1Depth(d),yb=(56+48*t)*U,hw=(5+92*t)*U,cx=(80+f1Dx(S,t))*U,s=(5+92*t)/82;
 var x=cx+F1_LANE[i]*hw-110*s,y=yb-95*s;return 'translate('+n1(x)+' '+n1(y)+') scale('+s.toFixed(3)+')';}
function f1Lay(P,r){var g=el(P,'cars');if(!g)return;var list=[];for(var i=0;i<3;i++){var c=el(P,'c'+i),d=r.rv[i]-r.me;c.setAttribute('transform',f1Pose(d,i,f1St(P)));show(c,f1Depth(d)<1.08);list.push([f1Depth(d),c]);}
 list.push([0.8375,el(P,'me')]);list.sort(function(a,b){return a[0]-b[0];});var od=list.map(function(q){return q[1].id;}).join();if(g._od!==od){g._od=od;for(i=0;i<list.length;i++)g.appendChild(list[i][1]);}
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
  s+=G(P+'gf','translate('+n1(lie.x-40*dir)+' '+n1(lie.y+4)+')',G('','scale('+(1.12*dir)+' 1.12)',golferPix(k,P)));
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
  putt=A.trap==='green'||A.trap==='putt',dir=cup.x>=A.x-4?1:-1,gx=A.x-40*dir,gy=A.y+4,club=el(P,'club'),Bp,txt,mode;
  if(done&&!done.pick){Bp=cup;mode='hole';txt=gName(done.str-done.par);}
  else{var nh={n:h.n,par:h.par,str:h.str+1,good:h.good+(ok?1:0),last:ok};Bp=golfLie(nh);mode=ok?'good':(Bp.trap==='putt'?'lip':'sand');
   txt=done?'NEXT HOLE!':ok?(nh.good>=need-1?'ON THE GREEN!':'GREAT SHOT!'):(mode==='lip'?'JUST MISSED!':A.trap==='sand'?'STILL IN THE SAND!':'IN THE BUNKER!');}
  /* swing: club swings back away from the hole, through the ball, and holds the finish */
  var back=putt?-14:128,thru=putt?-72:-205,T=putt?560:680;
  kf(club,[[0,{x:0,y:-46,r:-42}],[putt?380:480,{x:0,y:-46,r:back,e:'out'}],[putt?440:600,{x:0,y:-46,r:back+(putt?0:6)}],[T,{x:0,y:-46,r:-42,e:'in'}],[T+(putt?200:240),{x:0,y:-46,r:thru,e:'out'}],[1700,{x:0,y:-46,r:thru}],[2100,{x:0,y:-46,r:-42}]]);
  if(!putt)kf(el(P,'wr'),[[0,{x:0,y:25,r:0}],[480,{x:0,y:25,r:78}],[610,{x:0,y:25,r:84}],[T,{x:0,y:25,r:0,e:'in'}],[T+240,{x:0,y:25,r:-70,e:'out'}],[1700,{x:0,y:25,r:-70}],[2100,{x:0,y:25,r:0}]]);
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
function golferPix(k,P){var u=5.5;return sprite(['...hhhh...','..hhhhhh..','...ssss...','...ssss...','..SSSSSS..','.SSSSSSSS.','..SSSSSS..','..SSSSSS..','..SSSSSS..','..pppppp..','..ppp.ppp.','..pp...pp.','..pp...pp.','..bb...bb.'],{h:k.hair,s:k.skin,S:k.shirt,p:'#555b66',b:'#222'},u,-27,-77)+
 /* both hands on the grip: the arms and club swing together from the shoulders, and the wrists hinge */
 G(P+'club','translate(0 -46) rotate(-42)',G(P+'wr','translate(0 25)',R(-1.8,-6,3.6,36,'#cfcfcf')+R(-2.4,-7,4.8,13,'#222222')+R(-3,28,13,6,'#8d8d8d'))+Pg('-11,-2 -5,-6 3,23 -3,26',shade(k.shirt,-0.12))+Pg('11,-2 5,-6 -3,23 3,26',shade(k.shirt,-0.12))+R(-4,17,8,5,k.skin)+R(-4,22,8,6,'#ffffff'));}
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
add('archery',{n:'Archery',pow:['7','8','9','10'],q:0.88,head:'Aim for gold!',st:'ribbon',dur:2400,game:archCalc,len:10,card:archCard,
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
/* zoomed in on the attacking end, so the goal and goalkeeper are as big as they should be next to the players */
function hp(i,j){return {x:612+((i-15)-(j-5))*62,y:388+((i-15)+(j-5))*31};}
function hpts(list){return list.map(function(q){var p=hp(q[0],q[1]);return n1(p.x)+','+n1(p.y);}).join(' ');}
var HOG=130,HOK={x:570,y:372,s:.84};
function hoKp(o){var q={},k,m={lL:26,kL:34,lR:26,kR:34,aL:44,eL:50,aR:44,eR:50,s:HOK.s};for(k in m)q[k]=m[k];for(k in o)q[k]=o[k];var g=q.gy||HOK.y,x=q.x===undefined?HOK.x:q.x;delete q.gy;for(k in KP0)if(q[k]===undefined)q[k]=KP0[k];q.x=x;return kpStand(q,g);}
add('hockey',{n:'Hockey',q:0.86,head:'Shoot!',st:'navy',dur:2200,game:hockCalc,len:10,card:hockCard,
 draw:function(P,k,gs){var s='',i,a;srand(19);
  s+='<defs><pattern id="'+P+'hn" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 0 H13 M0 0 V13" stroke="#fff" stroke-width="1.6" opacity=".8"/></pattern></defs>';
  s+=R(0,0,W,H,'#244a70');
  /* crowd and boards behind the goal line and along the far side */
  s+='<g id="'+P+'crowd">'+crowdDots(300,820,-10,150,17,6,['#ffd23f','#ffffff','#e57373','#64b5f6','#81c784','#ba68c8'])+'</g>';
  s+=Pg(hpts([[2,-1.4],[17.4,-1.4],[17.4,14],[2,14]]),'#3a8f4e');
  var w0=hp(2,-1.4),w1=hp(17.4,-1.4),w2=hp(17.4,14);
  s+=Pg(n1(w0.x)+','+n1(w0.y-34)+' '+n1(w1.x)+','+n1(w1.y-34)+' '+n1(w1.x)+','+n1(w1.y)+' '+n1(w0.x)+','+n1(w0.y),'#17375a')+Ln('M'+n1(w0.x)+' '+n1(w0.y-34)+' L'+n1(w1.x)+' '+n1(w1.y-34),'#8fc3e8',4);
  s+=Pg(hpts([[2,0],[15,0],[15,12],[2,12]]),'#5aa654');
  for(i=2;i<15;i+=2)s+=Pg(hpts([[i,0],[i+1,0],[i+1,12],[i,12]]),'#63ae5c');
  s+=Ln('M'+hpts([[2,0],[15,0],[15,12]]).replace(/ /g,' L'),'#ffffff',4);
  var cir='';for(i=0;i<=24;i++){a=Math.PI/2+i/24*Math.PI;var p=hp(15+Math.cos(a)*5,5+Math.sin(a)*(5+1.4));cir+=(i?' L':'M')+n1(p.x)+' '+n1(p.y);}
  s+=Ln(cir,'#ffffff',4);var sp=hp(12.4,5);s+=El(sp.x,sp.y,8,4,'#ffffff');
  /* goal */
  var g1=hp(15,3.1),g2=hp(15,6.9),b1=hp(16.1,3.1),b2=hp(16.1,6.9),h=HOG,o='#d6e0ea';function Q(){return Array.prototype.map.call(arguments,function(q){return n1(q[0])+','+n1(q[1]);}).join(' ');}
  s+='<g id="'+P+'hnet">'+Pg(Q([g1.x,g1.y],[g2.x,g2.y],[b2.x,b2.y],[b1.x,b1.y]),'#3f7f49')+Pg(Q([b1.x,b1.y-h*.82],[b2.x,b2.y-h*.82],[b2.x,b2.y],[b1.x,b1.y]),'#1d3d5e',' opacity=".55"')+Pg(Q([b1.x,b1.y-h*.82],[b2.x,b2.y-h*.82],[b2.x,b2.y],[b1.x,b1.y]),'url(#'+P+'hn)')+
   Pg(Q([b1.x,b1.y-26],[b2.x,b2.y-26],[b2.x,b2.y],[b1.x,b1.y]),'#2f5f9e')+Pg(Q([g1.x,g1.y-h],[b1.x,b1.y-h*.82],[b2.x,b2.y-h*.82],[g2.x,g2.y-h]),'url(#'+P+'hn)')+Pg(Q([g1.x,g1.y-h],[b1.x,b1.y-h*.82],[b1.x,b1.y],[g1.x,g1.y]),'url(#'+P+'hn)')+'</g>';
  s+=G(P+'hb','translate(620 340)',C(0,0,26,'url(#'+P+'hn)',' stroke="#ffffff" stroke-width="2"')+Ln('M-24 -8 Q0 -14 24 -8 M-24 8 Q0 14 24 8 M-8 -24 Q-13 0 -8 24 M8 -24 Q13 0 8 24','#ffffff',1.6),' visibility="hidden"');
  s+=Ln('M'+n1(g1.x)+' '+n1(g1.y)+' V'+n1(g1.y-h)+' L'+n1(g2.x)+' '+n1(g2.y-h)+' V'+n1(g2.y),'#22313f',14)+Ln('M'+n1(g1.x)+' '+n1(g1.y)+' V'+n1(g1.y-h)+' L'+n1(g2.x)+' '+n1(g2.y-h)+' V'+n1(g2.y),'#ffffff',9);
  s+=keeperRig(P,'#22313f','#ff7043','#ffd23f',hoKp({}),'#e0a878','#33475b',{pads:1});
  s+=G(P+'df','translate('+HO.df.x+' '+HO.df.y+')',hockeyPlayer('#1f2f55','#1f2f55','#1f2f55','#e0a878','#3a2a1a',P+'dstk',true));
  s+=G(P+'me','translate('+HO.me.x+' '+HO.me.y+')',hockeyPlayer(k.shirt,k.shorts==='#ffffff'?shade(k.shirt,-0.2):k.shorts,k.socks,k.skin,k.hair,P+'stk',false,k));
  s+=G(P+'bsh','translate('+(HO.me.x+48)+' '+(HO.me.y+6)+')',El(0,0,8,3,'rgba(0,0,0,.25)'));
  s+=G(P+'ball','translate('+(HO.me.x+48)+' '+(HO.me.y+2)+')',C(0,0,7.5,'#ffffff',st('#9fb3c8',1.5)));
  s+=hockHud(gs);
  s+=banner(P,'navy').replace('translate(400 80)','translate(330 70)');return s;},
 idle:function(P,f){var m=el(P,'me');if(!m)return false;if(!m._busy){var d=el(P,'df');m.setAttribute('transform','translate('+HO.me.x+' '+n1(HO.me.y-Math.abs(Math.sin(f/12))*3)+')');d.setAttribute('transform','translate('+n1(HO.df.x+Math.sin(f/20)*9)+' '+n1(HO.df.y+Math.sin(f/20)*4)+')');var b=Math.abs(Math.sin(f/12));kpSet(P,hoKp({x:HOK.x+Math.sin(f/26)*8,gy:HOK.y+Math.sin(f/26)*-4,lL:26+b*5,kL:34+b*12,lR:26+b*5,kR:34+b*12}));}return true;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'ball'),sh=el(P,'bsh'),m=el(P,'me'),d=el(P,'df'),stk=el(P,'stk'),M=HO.me,M2=HO.m2,DF=HO.df,DD=HO.dd,x0=M2.x+48,y0=M2.y+2,n=gb.count,far=(L.miss==='save'?Math.floor(n/4):n)%2===0,HT=300;m._busy=true;
  function total(){endBan(P,gb,'GOALS: '+gb.cur.total+'!',1000);}
  /* dribble in with little taps of the ball, leaning into each stride */
  function lp(q){return {x:M.x+(M2.x-M.x)*q,y:M.y+(M2.y-M.y)*q};}var p1=lp(.33),p2=lp(.66);
  kf(m,[[0,{x:M.x,y:M.y}],[170,{x:p1.x,y:p1.y,r:5,a:8}],[340,{x:p2.x,y:p2.y,r:2,a:8}],[520,{x:M2.x,y:M2.y,r:4,a:8}],[780,{x:M2.x+8,y:M2.y+2,r:9}],[1100,{x:M2.x+8,y:M2.y+2,r:0}]]);
  kf(b,[[0,{x:M.x+48,y:M.y+2}],[100,{x:p1.x+60,y:p1.y}],[270,{x:p2.x+60,y:p2.y}],[520,{x:x0,y:y0}]]);kf(sh,[[0,{x:M.x+48,y:M.y+6}],[100,{x:p1.x+60,y:p1.y+4}],[270,{x:p2.x+60,y:p2.y+4}],[520,{x:x0,y:y0+4}]]);
  kf(stk,[[0,{x:20,y:-60,r:0}],[90,{x:20,y:-60,r:12}],[180,{x:20,y:-60,r:0}],[260,{x:20,y:-60,r:12}],[350,{x:20,y:-60,r:0}],[520,{x:20,y:-60,r:-10}],[700,{x:20,y:-60,r:L.shot==='low'?-50:100,e:'out'}],[790,{x:20,y:-60,r:20,e:'in'}],[1000,{x:20,y:-60,r:-50,e:'out'}],[1500,{x:20,y:-60,r:0}]]);
  kf(d,[[0,{x:DF.x,y:DF.y}],[600,{x:DD.x,y:DD.y}]]);
  /* where the shot goes: j along the goal line, h above it */
  function gp(i,j,h){var p=hp(i,j);return {x:p.x,y:p.y-h,g:p.y};}
  var tg=ok?{top:gp(15.5,far?3.6:6.4,102),low:gp(15.5,far?3.6:6.4,9),deflect:gp(15.5,far?3.8:6.2,48),post:gp(15.5,far?3.5:6.5,30)}[L.shot]:L.miss==='wide'?gp(15.6,far?1.9:8,16):L.miss==='save'?gp(14.4,far?4:6,far?88:16):null;
  later(480,function(){if(tg){/* keeper sets, then goes for it */
    var D=far?1:-1,lowq=hoKp({lL:38,kL:62,lR:38,kR:62,aL:60,eL:40,aR:60,eR:40}),a=D>0?'R':'L',c=D>0?'L':'R',q,fr;
    if(L.miss==='save'){if(far){q={r:D*32};q['a'+a]=150;q['e'+a]=10;q['a'+c]=92;q['e'+c]=30;q['l'+a]=14;q['k'+a]=40;q['l'+c]=22;q['k'+c]=6;q=hoKp(q);kpReach(q,tg.x,tg.y,a);}
      else{q={r:D*-6};q['l'+a]=66;q['k'+a]=2;q['l'+c]=36;q['k'+c]=88;q['a'+a]=70;q['a'+c]=92;q=hoKp(q);var fo=kpPts(q)['T'+a][0];q.x+=tg.x-fo[0];q.y+=(tg.y+4)-fo[1];}
      fr=[[0,hoKp({})],[260,lowq],[300+HT,q],[300+HT+260,q],[300+HT+620,hoKp({})],[2600,hoKp({})]];}
    else{var W=L.miss==='wide'||L.shot==='low'||L.shot==='top'?D:-D,ga=W>0?'R':'L',gc=W>0?'L':'R';q={r:W*66};q['a'+ga]=184;q['e'+ga]=4;q['a'+gc]=190;q['e'+gc]=0;q['l'+ga]=20;q['k'+ga]=60;q['l'+gc]=14;q['k'+gc]=6;q=hoKp(q);
      var rx=L.shot==='low'?.75:.62,gy=HOK.y-W*26;q.x=HOK.x+W*56*rx;q.y=gy-(L.shot==='top'?74:48);var ld={};for(var kk in q)ld[kk]=q[kk];ld.r=W*88;ld.y=gy-14;ld.x+=W*10;
      fr=[[0,hoKp({})],[260,lowq],[300+HT+40,q],[300+HT+300,ld],[2600,ld]];}
    kpRun(P,fr);}});
  later(780,function(){comet(P,b,460,'#ffffff',12);
   function bulge(x,y){var h=el(P,'hb');h.setAttribute('transform','translate('+n1(x)+' '+n1(y)+') scale(.3)');show(h,true);kf(h,[[0,{x:x,y:y,s:.3}],[110,{x:x+4,y:y,s:1.1,e:'out'}],[380,{x:x,y:y,s:.2}]],function(){show(h,false);});}
   if(ok){var fr,pst=hp(15,far?3.1:6.9),T=L.shot==='post'||L.shot==='deflect'?420:HT;
    fr=L.shot==='post'?[[0,{x:x0,y:y0}],[280,{x:pst.x,y:pst.y-30,e:'lin'}],[T,{x:tg.x-(far?16:-16),y:tg.y}]]:L.shot==='deflect'?[[0,{x:x0,y:y0}],[170,{x:DD.x+34,y:DD.y-6,e:'lin'}],[T,{x:tg.x,y:tg.y,a:14,e:'lin'}]]:[[0,{x:x0,y:y0}],[T,{x:tg.x,y:tg.y,a:L.shot==='top'?14:0,e:'lin'}]];
    kf(sh,[[0,{x:x0,y:y0+4}],[T,{x:tg.x,y:tg.g}]]);
    kf(b,fr,function(){var gy=tg.g-6;bulge(tg.x+6,tg.y);kf(b,[[0,{x:tg.x,y:tg.y}],[90,{x:tg.x+8,y:tg.y+2}],[360,{x:tg.x-2,y:gy,e:'in'}],[460,{x:tg.x-5,y:gy-9,e:'out'}],[560,{x:tg.x-8,y:gy,e:'in'}]]);kf(el(P,'hnet'),[[0,{x:0,y:0}],[80,{x:4,y:-2}],[200,{x:-2,y:1}],[320,{x:0,y:0}]]);ban(P,L.txt);cheer(P);total();});
    kf(d,[[0,{x:DD.x,y:DD.y,r:0}],[260,{x:DD.x+10,y:DD.y+16,r:-24,e:'out'}],[700,{x:DD.x+12,y:DD.y+18,r:-26}]]);
    /* celebrate: jump, fist pump with the stick, or a run away along the circle */
    later(480,function(){kf(stk,[[0,{x:20,y:-60,r:-40}],[200,{x:20,y:-70,r:-150,e:'out'}],[700,{x:20,y:-70,r:-140}]]);kf(m,[[[0,{x:M2.x+8,y:M2.y+2}],[180,{x:M2.x+8,y:M2.y-30,e:'out'}],[340,{x:M2.x+8,y:M2.y+2,e:'in'}],[520,{x:M2.x+8,y:M2.y-24,e:'out'}],[680,{x:M2.x+8,y:M2.y+2,e:'in'}]],[[0,{x:M2.x+8,y:M2.y+2}],[200,{x:M2.x-30,y:M2.y+26,r:-6,a:9}],[400,{x:M2.x-70,y:M2.y+50,r:-6,a:9}],[620,{x:M2.x-112,y:M2.y+74,r:-6,a:9}]],[[0,{x:M2.x+8,y:M2.y+2}],[140,{x:M2.x+10,y:M2.y+10,r:6}],[620,{x:M2.x+80,y:M2.y+62,r:-12,e:'out'}]]][n%3]);});}
   else if(L.miss==='save'){kf(sh,[[0,{x:x0,y:y0+4}],[HT,{x:tg.x,y:tg.g}]]);kf(b,[[0,{x:x0,y:y0}],[HT,{x:tg.x,y:tg.y,e:'lin'}]],function(){ban(P,L.txt);total();show(sh,false);kf(b,far?[[0,{x:tg.x,y:tg.y}],[260,{x:tg.x+40,y:tg.y-60,e:'out'}],[620,{x:tg.x+160,y:tg.y+60,e:'in'}]]:[[0,{x:tg.x,y:tg.y}],[600,{x:tg.x-150,y:tg.y+84,a:22,e:'out'}]]);});}
   else if(L.miss==='wide'){var e2=hp(17.4,far?1:9);kf(sh,[[0,{x:x0,y:y0+4}],[HT,{x:tg.x,y:tg.g}]]);kf(b,[[0,{x:x0,y:y0}],[HT,{x:tg.x,y:tg.y,e:'lin'}],[560,{x:e2.x,y:e2.y-10,e:'lin'}]]);later(HT+20,function(){ban(P,L.txt);total();show(sh,false);});}
   else if(L.miss==='block'){show(sh,false);kf(b,[[0,{x:x0,y:y0}],[170,{x:DD.x+16,y:DD.y-8,e:'lin'}],[560,{x:DD.x-130,y:DD.y+120,a:26,e:'out'}]]);later(180,function(){ban(P,L.txt);total();});kf(d,[[0,{x:DD.x,y:DD.y}],[170,{x:DD.x-6,y:DD.y+6,r:-14}],[500,{x:DD.x,y:DD.y,r:0}]]);}
   else{show(sh,false);var mid={x:DD.x-26,y:DD.y+8};kf(b,[[0,{x:x0,y:y0}],[160,{x:mid.x,y:mid.y,e:'lin'}]],function(){
     kf(d,[[0,{x:DD.x,y:DD.y}],[200,{x:DD.x-80,y:DD.y-30,a:7}],[400,{x:DD.x-160,y:DD.y-64,a:7}],[700,{x:DD.x-290,y:DD.y-118,a:7}]]);kf(b,[[0,{x:mid.x,y:mid.y}],[700,{x:mid.x-300,y:mid.y-122}]]);ban(P,L.txt);total();});}});}
});
var HO={me:{x:112,y:322},m2:{x:246,y:352},df:{x:420,y:286},dd:{x:398,y:318}};

function hockeyPlayer(shirt,shorts,socks,sk,hair,stkId,facing,k){var f=facing?-1:1;
 return El(0,0,40,10,'rgba(0,0,0,.2)')+
 Ln('M-6 -44 L-16 -22 L-24 -4',sk,9)+Ln('M8 -44 L14 -22 L22 -2',sk,9)+Ln('M-16 -24 L-24 -4',socks,10)+Ln('M14 -22 L22 -2',socks,10)+Pa('M-32 -6 h12 v6 h-14z','#222')+Pa('M18 -4 h12 l2 6 h-14z','#222')+
 Pa('M-14 -62 H16 L18 -40 H-16 Z',shorts)+
 Pa('M-16 -104 Q0 -110 18 -104 L20 -60 H-16 Z',shirt)+Pa('M4 -106 Q12 -106 18 -104 L20 -60 H8Z','rgba(0,0,0,.12)')+(k?Tx(1,-76,esc(k.num),18,k.shirt2,null,' font-weight="700"'):'')+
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
  var full=before.length===10,first=!f.half,kn=[];
  if(ok)kn=before.slice();
  else{var n=full?((i*5+fn)%7===3?0:3+((fn*3+games.length*7+f.r.length)%5)):Math.min(before.length-1,Math.max(1,Math.floor(before.length/2)));
   var ord=BORD[(fn+games.length+f.r.length)%3];for(j=0;j<10&&kn.length<n;j++)if(f.st[ord[j]])kn.push(ord[j]);}
  for(j=0;j<kn.length;j++)f.st[kn[j]]=0;f.r.push(kn.length);g.rolls.push(kn.length);
  var down=kn.length===before.length&&before.length>0,strike=first&&down,spare=!first&&down;f.half=first&&!down;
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
 g.fr.forEach(function(fr,ix){var m=[],rack=-1,k;if(ix<9){if(fr.r[0]===10)m=['','X'];else{m.push(fr.r[0]?String(fr.r[0]):'-');if(fr.r.length>1)m.push(fr.r[0]+fr.r[1]===10?'/':fr.r[1]?String(fr.r[1]):'-');}}
  else for(k=0;k<fr.r.length;k++){var v=fr.r[k];if(rack<0&&v===10){m.push('X');}else if(rack>=0&&rack+v===10){m.push('/');rack=-1;}else if(rack>=0){m.push(v?String(v):'-');rack=-1;}else{m.push(v?String(v):'-');rack=v;}}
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
/* skater poses: standing, crouched, grabbing the board, arms up */
var SKPO={A:['....cccc....','...ccccccc..','....ssss....','....ssss....','.....ss.....','...SSSSSS...','..sSSSSSSs..','.s.SSSSSS.s.','...SSSSSS...','...jjjjjj...','...jjjjjj...','...jj..jj...','...jj..jj...','..jj....jj..','..kk....kk..'],
 B:['............','............','............','.....cccc...','....ccccccc.','.....ssss...','.....ssss...','...SSSSSS...','.sSSSSSSSs..','s..SSSSSS.s.','..jjjjjjj...','..jjjjjjjj..','.jj.....jj..','.jj.....jj..','..kk....kk..'],
 C:['............','............','............','............','......cccc..','.....ccccccc','......ssss..','...SSSSsss..','..SSSSSSSs..','.sSSSSSS..s.','.sjjjjjjj.s.','..sjjjjjjjs.','..jj.....jj.','..kk....kk..'],
 D:['.s......s...','.s.cccc.s...','.sccccccc...','.s..ssss.s..','..s.ssss.s..','..SSSSSSSS..','...SSSSSS...','...SSSSSS...','...SSSSSS...','...jjjjjj...','...jjjjjj...','...jj..jj...','...jj..jj...','..jj....jj..','..kk....kk..']};
function skShow(P,w){['A','B','C','D'].forEach(function(k){show(el(P,'sk'+k),k===w);});}
/* rider at (x,y), r turns about the middle of the body, fx = spin as seen from the side */
function skPut(P,o){var e=el(P,'sk');if(e)e.setAttribute('transform','translate('+n1(o.x)+' '+n1(o.y)+') translate(0 -34) rotate('+n1(o.r||0)+') scale('+n3((o.fx===undefined?1:o.fx)*1.25)+' 1.25) translate(0 27)');}
function skRun(P,fr,cb,hook){kfFn(fr.map(function(f){var o={x:0,y:0,r:0,fx:1},k;for(k in f[1])o[k]=f[1][k];return [f[0],o];}),function(o){skPut(P,o);if(hook)hook(o);},cb);}
/* the board turning under the feet: rx = flips, ry = shoves, tl = tilt */
function skBd(P,ms,rx,ry,tl,cb){var b=el(P,'bd');tick(ms,function(p){var a=Math.cos(p*Math.PI*2*rx),c=Math.cos(p*Math.PI*2*ry);b.setAttribute('transform','translate(0 '+n1(4+Math.sin(p*Math.PI)*7)+') rotate('+n1(Math.sin(p*Math.PI)*(tl||0))+') scale('+n3(c||.02)+' '+n3(a||.02)+') translate(0 -4)');},function(){b.setAttribute('transform','');if(cb)cb();});}
function skatePlay(P,gb){var L=gb.last,w=L.where,t=L.trick,bd=el(P,'bd'),sp=el(P,'spk'),good=L.ok;
 function done(){ban(P,L.txt);if(good&&(L.mult>1||L.pts>=80))cheer(P);endBan(P,gb,'TOTAL: '+gb.cur.total+'!',900);if(good){skShow(P,'D');later(700,function(){skShow(P,'A');});}}
 function sparks(ms){show(sp,true);tick(ms,function(p){var o=trOf(el(P,'sk')),cs=sp.childNodes;sp.setAttribute('transform','translate('+n1(o.x-10)+' '+n1(o.y+14)+')');for(var i=0;i<cs.length;i++)cs[i].setAttribute('opacity',Math.random()<.6?'1':'0');if(p===1)show(sp,false);});}
 function fall(x,y,d){/* tumbles, slides and sits up; the board rolls on */
  skShow(P,'B');kf(bd,[[0,{x:0,y:0,r:0}],[420,{x:d*110,y:24,r:d*200}],[700,{x:d*170,y:26,r:d*180}]]);skRun(P,[[0,{x:x,y:y,r:0}],[260,{x:x+d*46,y:438,r:d*70}],[520,{x:x+d*88,y:444,r:d*92,e:'out'}],[900,{x:x+d*92,y:444,r:d*88}]]);later(300,done);}
 if(w==='ramp'){/* up the quarter-pipe, off the top, trick, and back down */
  var rock=t==='rock',top=rock?262:t==='grab'?196:172,mid=t==='slip';
  skShow(P,'B');
  skRun(P,[[0,{x:300,y:380,fx:-1}],[180,{x:236,y:381,fx:-1}],[330,{x:160,y:362,r:28,fx:-1}],[450,{x:106,y:314,r:58,fx:-1}],[540,{x:84,y:268,r:rock?20:74,fx:-1}]],function(){
   if(mid){fall(100,300,1);return;}
   if(rock){sparks(260);skShow(P,'A');skRun(P,[[0,{x:84,y:268,r:20,fx:-1}],[160,{x:70,y:262,r:-6,fx:-1}],[340,{x:84,y:268,r:20,fx:-1}],[520,{x:150,y:356,r:36,fx:-1}],[700,{x:240,y:380,fx:-1}],[1000,{x:330,y:380,fx:-1,e:'out'}]]);later(520,done);return;}
   skShow(P,t==='grab'||t==='spin1'||t==='spin2'?'C':'B');var T=t==='grab'?560:660,turns=t==='spin1'?1:t==='spin2'?1.5:0,fl=t==='back'?1:0;
   tick(T,function(p){var h=4*p*(1-p),x=84+20*p,y=268-(268-top)*h,r=fl?74-360*p*1+(p>.5?0:0):74*(1-p)+(-62)*p*(turns||t==='grab'?1:1),fx=turns?-Math.cos(p*Math.PI*2*turns):t==='grab'?(p<.45?-1:p<.6?-1+(p-.45)/.15*2:1):-1;
    if(fl){r=74-(360+0)*p-0*p;fx=-1;}skPut(P,{x:x,y:y,r:r,fx:Math.abs(fx)<.04?.04:fx});},function(){skShow(P,'B');var f=fl||t==='spin1'?-1:1,r0=fl?74:t==='spin1'?-62:-62;
    if(fl)r0=74;skRun(P,[[0,{x:104,y:268,r:fl?74:62,fx:f}],[120,{x:112,y:322,r:58,fx:f}],[250,{x:166,y:364,r:28,fx:f}],[380,{x:240,y:380,fx:f}],[800,{x:360,y:380,fx:f,e:'out'}]]);later(300,done);});});return;}
 /* push, push, crouch */
 skRun(P,[[0,{x:120,y:366}],[120,{x:150,y:368}],[240,{x:190,y:366}],[340,{x:226,y:368}],[420,{x:250,y:370}]],function(){skShow(P,'B');
  if(w==='flat'){var man=t==='manual',T=man?420:t==='tre'||t==='dbl'?680:600,up=t==='ollie'?70:man?46:118;
   later(60,function(){if(t!=='bail')skShow(P,t==='ollie'||man?'A':'B');
    if(t==='flip')skBd(P,T*.72,1,0,-14);else if(t==='heel')skBd(P,T*.72,-1,0,14);else if(t==='dbl')skBd(P,T*.8,2,0,-10);else if(t==='tre')skBd(P,T*.8,1,1,-12);else if(t==='shove')skBd(P,T*.7,0,.5,-8);else if(t==='bail')skBd(P,T*.6,.6,.2,-20);else kf(bd,[[0,{x:0,y:0,r:0}],[T*.3,{x:0,y:0,r:-22}],[T*.7,{x:0,y:2,r:8}],[T,{x:0,y:0,r:0}]]);});
   skRun(P,[[0,{x:250,y:370}],[60,{x:262,y:372}],[T,{x:560,y:432,arc:up,e:'lin'}]],function(){if(t==='bail'){fall(560,432,1);return;}skShow(P,'B');
    if(man){skShow(P,'A');skRun(P,[[0,{x:560,y:432,r:0}],[90,{x:576,y:432,r:-15}],[480,{x:680,y:432,r:-13,e:'lin'}],[600,{x:712,y:432,r:0}]]);later(260,done);return;}
    skRun(P,[[0,{x:560,y:432}],[90,{x:584,y:436}],[420,{x:690,y:432,e:'out'}]]);later(60,done);});return;}
  /* rail: up onto it, grind or slide down, then off */
  var sl=t==='slide',stuck=t==='stick';later(20,function(){skBd(P,240,t==='out'?1:0,0,-12,function(){if(sl)bd.setAttribute('transform','scale(.34 1.15)');});});
  skRun(P,[[0,{x:250,y:370}],[270,{x:300,y:292,arc:40,e:'out'}]],function(){skShow(P,sl?'D':'B');sparks(stuck?200:480);
   if(stuck){skRun(P,[[0,{x:300,y:292}],[200,{x:360,y:324,r:4,e:'lin'}]],function(){skShow(P,'D');kf(bd,[[0,{x:0,y:0,r:0}],[120,{x:-6,y:-4,r:-30}],[500,{x:-40,y:90,r:-160}]]);skRun(P,[[0,{x:360,y:324,r:4}],[260,{x:450,y:404,r:26,arc:22}],[400,{x:500,y:432,r:10}],[520,{x:530,y:432,r:-6}],[700,{x:556,y:432,r:0}]],function(){done();});});return;}
   skRun(P,[[0,{x:300,y:292}],[480,{x:500,y:398,r:4,e:'lin'}]],function(){
    if(t==='step'){skShow(P,'D');kf(bd,[[0,{x:0,y:0,r:0}],[260,{x:60,y:20,r:-20}],[800,{x:200,y:22,r:-8,e:'out'}]]);skRun(P,[[0,{x:500,y:398}],[200,{x:534,y:426,r:-6,arc:18}],[340,{x:560,y:432,r:8,arc:10}],[480,{x:584,y:432,r:-4,arc:8}],[640,{x:600,y:432}]]);later(320,done);return;}
    bd.setAttribute('transform','');if(t==='out')skBd(P,300,1,0,-14);skRun(P,[[0,{x:500,y:398}],[t==='out'?340:260,{x:600,y:432,arc:t==='out'?74:40}],[t==='out'?420:340,{x:622,y:436}],[700,{x:690,y:432,e:'out'}]]);later(t==='out'?400:320,done);});});});}
add('skate',{n:'Skateboarding',pow:['20','35','50','80'],q:0.7,head:'Land the trick!',st:'pix',dur:2300,game:skateCalc,len:10,card:skateCard,
 draw:function(P,k,gs){var s='',i,x,y;srand(41);
  var sky=['#5ea6e2','#6fb1e7','#80bcec','#93c8f1'];for(i=0;i<4;i++)s+=R(0,i*45,W,46,sky[i]);
  s+=sprite(['..wwww...','wwwwwwww.','.wwwwwwwww'],{w:'#ffffff'},5,90,40)+sprite(['...www..','wwwwwww.'],{w:'#ffffff'},5,560,70);
  function fence(x0,x1,y0){var o=R(x0,y0,x1-x0,70,'none');for(var xx=x0;xx<=x1;xx+=40)o+=R(xx,y0,5,72,'#9aa0a6');o+=R(x0,y0,x1-x0+5,5,'#9aa0a6');for(xx=x0;xx<x1;xx+=10)for(var yy=y0+5;yy<y0+70;yy+=10)o+=R(xx,yy,10,1.5,'#7f878f',' opacity=".6"')+R(xx,yy,1.5,10,'#7f878f',' opacity=".6"');return o;}
  s+=R(0,180,W,100,'#cfd5da')+R(0,180,W,4,'#e2e6e9')+Pa('M260 280 L260 230 L280 230 Q290 270 380 280Z','#b9bfc5')+Pa('M540 280 L540 236 L520 236 Q510 272 430 280Z','#b9bfc5')+fence(0,220,120)+fence(560,800,120);
  function bricks(x0,y0,w,h){var o=R(x0,y0,w,h,'#b5523b');for(var yy=y0;yy<y0+h;yy+=12){o+=R(x0,yy,w,2,'#8a3a28');for(var xx=x0+((yy-y0)/12%2)*14;xx<x0+w;xx+=28)o+=R(xx,yy,2,12,'#8a3a28');}return o;}
  s+=bricks(0,190,230,90)+bricks(560,190,240,90);
  s+=sprite(['.yy.bb.pp','y..yb.bp.p','y..ybb.pp','.yy.b.bp'],{y:'#ffd23f',b:'#29b6f6',p:'#ec407a'},5,610,215)+sprite(['gg.oo','g.go.o','ggg.oo'],{g:'#66bb6a',o:'#ff7043'},5,40,225);
  s+=R(0,280,W,240,'#a7adb3')+R(0,280,W,6,'#c4c9ce');
  s+=Pa('M0 396 L0 276 L74 276 Q92 372 250 396 Z','#c9ced3')+Pa('M74 276 Q92 372 250 396 L238 396 Q84 376 66 276Z','#dfe3e7')+Pa('M800 380 L800 280 L770 280 Q770 360 650 380 Z','#c9ced3')+R(0,272,78,7,'#7d848a')+R(766,276,34,6,'#7d848a');
  /* stairs and rail */
  for(i=0;i<5;i++)s+=R(300+i*36,330+i*18,220-i*36,18,i%2?'#bfc4c9':'#b3b8bd')+R(300+i*36,330+i*18,220-i*36,3,'#d6dadd');
  s+=R(270,330,30,108,'#9ea4aa');
  s+=Ln('M282 300 L520 418','#8d949b',8)+Ln('M282 300 L520 418','#c9ced3',3)+Ln('M320 319 V340 M400 359 V380 M480 399 V420','#8d949b',6);
  s+=R(0,438,W,82,'#9aa0a6')+R(0,438,W,4,'#c4c9ce');s+=bricks(0,486,W,34);
  s+=G(P+'spk','',R(-14,0,5,5,'#ffec27')+R(-24,-6,4,4,'#ffa300')+R(-8,-10,4,4,'#ffec27')+R(-30,4,3,3,'#fff1e8'),' visibility="hidden"');
  s+=G(P+'sk','translate(120 366) scale(1.25)',['A','B','C','D'].map(function(q){return G(P+'sk'+q,'',sprite(SKPO[q],{c:'#1d2b53',s:k.skin,S:k.shirt,j:'#2b4c7e',k:'#111'},4.5,-27,q==='C'?-63.5:-68),q==='A'?'':' visibility="hidden"');}).join('')+G(P+'bd','',R(-34,0,68,8,'#3a2a22',' rx="3"')+R(-28,8,10,8,'#f4f4f4')+R(18,8,10,8,'#f4f4f4')));
  s+=skateHud(gs);
  s+=banner(P,'pix');return s;},
 play:function(P,ok,gb){skatePlay(P,gb);}
});

/* =====================================================================
   SLALOM: pixel art, from above
   ===================================================================== */
var PINE=['....g....','...ggg...','..gwggg..','...ggg...','..ggwgg..','.ggggggg.','..gggwg..','.ggggggg.','ggggwgggg','....t....','....t....'];
function slX(cy){return 453-130*Math.cos(Math.PI*(cy-60)/190);}
add('slalom',{n:'Slalom',pow:['OK','GOOD','FAST','SUPER'],q:0.82,head:'Through the gates!',st:'pix',dur:2100,game:slalomCalc,len:10,card:runCard('Slalom',SL_M),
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
  s+=G(P+'kleg','translate(150 760) rotate(-40) scale(.9)',Ln('M0 0 L0 -250','#1b2838',46)+Ln('M0 0 L0 -250',k.skin,36)+Ln('M0 -150 L0 -240','#1b2838',46)+Ln('M0 -150 L0 -238',k.socks,36)+Ln('M0 0 L0 -70','#1b2838',50)+Ln('M0 0 L0 -68',k.shorts==='#ffffff'?shade(k.shirt,-0.3):k.shorts,40)+Pa('M-24 -244 Q-26 -272 0 -274 L44 -266 Q58 -262 56 -244 Z',k.boots,st('#1b2838',5)));
  s+=G(P+'ball','translate(400 450)',El(0,0,28,42,'#8b4a26',st('#4e2a14',3))+Ln('M0 -26 V26','#ffffff',3)+Ln('M-6 -16 H6 M-6 -8 H6 M-6 0 H6 M-6 8 H6 M-6 16 H6','#ffffff',2.5)+Pa('M-24 -18 Q0 -26 24 -18','none',st('#ffffff',3)));
  s+=afHud(gs);
  s+=banner(P,'bold');return s;},
 play:function(P,ok,gb){var L=gb.last,b=el(P,'ball'),lg=el(P,'kleg'),tx=ok?(L.post?288:[0,400,372,424,400][L.s]):L.miss==='left'?252:L.miss==='right'?548:L.miss==='post'?524:400,ty=ok?150:L.miss==='short'?236:L.miss==='post'?140:120;
  /* two steps in, plant, and the leg swings through the ball */
  kf(lg,[[0,{x:150,y:760,r:-40,s:.9}],[200,{x:236,y:640,r:-44,s:.9,a:14}],[330,{x:276,y:634,r:-56,s:.9}],[480,{x:286,y:636,r:36,s:.9,e:'in'}],[660,{x:300,y:610,r:66,s:.9,e:'out'}],[1000,{x:300,y:626,r:58,s:.9}],[1500,{x:170,y:800,r:10,s:.9}]]);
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
add('curling',{n:'Curling',pow:['+1','+1','+2','+3'],q:0.82,head:'Hit the button!',st:'navy',dur:2200,game:curlCalc,len:8,card:curlCard,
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
add('bobsleigh',{n:'Bobsleigh',pow:['OK','GOOD','FAST','SUPER'],q:0.88,head:'Bobsleigh run!',st:'flat',dur:2100,game:bobCalc,len:10,card:runCard('Bobsleigh',BOB_M),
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

/* ski jump: dusk in the mountains. The hill is one smooth curve, used for the snow, the metre lines and the landing. */
function sjY(x){var u=Math.max(0,Math.min(1,(x-290)/510));return 302+178*(3*u*u-2*u*u*u);}
function sjA(x){return Math.atan2(sjY(x+4)-sjY(x-4),8)*180/Math.PI;}
function sjIn(p){/* in-run: steep, then flattening to the table */var x=-40+340*p,y=70+168*(1-Math.pow(1-p,1.45));return [x,y];}
/* skis follow the feet; a = ski angle, v = how far the tips open into a V */
function sjSkis(P,o,q){var a=q.sa||0,s=q.s||1;[1,2].forEach(function(i){var e=el(P,'ski'+i),f=o['L'+i][2],d=(i===1?1:-1)*(q.v||0);if(e)e.setAttribute('transform','translate('+n1(f[0])+' '+n1(f[1]+3)+') rotate('+n1(a+d)+') scale('+n3(s)+')');});}
var SJT={r:82,b:14,h:-34,l1:128,k1:98,l2:122,k2:96,a1:-14,e1:-6,a2:-10,e2:-6,s:.78,m:1,v:0};
function sjPose(o){var q={},k;for(k in SJT)q[k]=SJT[k];for(k in o)q[k]=o[k];return q;}
/* put the feet (not the hips) at a point */
function sjFeet(q,x,y){q.x=0;q.y=0;var o=rigPts(q);q.x=x-(o.L1[2][0]+o.L2[2][0])/2;q.y=y-5-Math.max(o.L1[2][1],o.L2[2][1]);return q;}
function sjTuck(p){var c=sjIn(p),d=sjIn(p+.01),a=Math.atan2(d[1]-c[1],d[0]-c[0])*180/Math.PI;return sjFeet(sjPose({r:82+a*.8,sa:a}),c[0],c[1]-8);}
add('skijump',{n:'Ski jump',pow:['98 m','105 m','115 m','125 m'],q:0.74,head:'Ski jump!',st:'navy',dur:2400,game:sjCalc,len:8,card:bestCard('Ski jump'),
 draw:function(P,k,gs){var s='',i,x,p,d;srand(77);
  s+='<defs><linearGradient id="'+P+'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27407f"/><stop offset=".55" stop-color="#7d86c4"/><stop offset="1" stop-color="#ffc7a8"/></linearGradient><linearGradient id="'+P+'sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c4dcf3"/></linearGradient><linearGradient id="'+P+'mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3ff"/><stop offset="1" stop-color="#8f9fd0"/></linearGradient></defs>';
  s+=R(0,0,W,H,'url(#'+P+'sky)');for(i=0;i<26;i++)s+=C(rnd()*W,rnd()*120,1+rnd()*1.2,'#ffffff',' opacity=".7"');s+=C(640,214,34,'#ffe9c9')+C(640,214,54,'#ffe9c9',' opacity=".25"');
  /* three ranges of mountains, each with a lit and a shaded side */
  function peak(px,py,w,b,l,dk,cap){return Pg((px-w)+','+b+' '+px+','+py+' '+(px+w)+','+b,l)+Pg(px+','+py+' '+(px+w)+','+b+' '+(px+w*.12)+','+b+' '+(px-w*.08)+','+(py+(b-py)*.45),dk)+(cap?Pg((px-w*.3)+','+n1(py+(b-py)*.3)+' '+px+','+py+' '+(px+w*.3)+','+n1(py+(b-py)*.3)+' '+(px+w*.14)+','+n1(py+(b-py)*.24)+' '+(px+w*.03)+','+n1(py+(b-py)*.36)+' '+(px-w*.12)+','+n1(py+(b-py)*.25),'#ffffff'):'');}
  s+=peak(180,150,190,330,'#9aa6d8','#7f8bc4',1)+peak(420,118,210,340,'#a7b2e0','#8792cb',1)+peak(690,140,220,350,'#9aa6d8','#7f8bc4',1)+peak(560,196,150,350,'#7382bb','#6070ab',1)+peak(300,206,150,350,'#7382bb','#6070ab',1)+peak(800,200,150,360,'#7382bb','#6070ab',1);
  function pine(x,y,z,c){return G('','translate('+n1(x)+' '+n1(y)+') scale('+z+')',R(-3,-6,6,10,'#4a3426')+Pg('-20,-4 20,-4 0,-34',c)+Pg('-16,-22 16,-22 0,-50',shade(c,.1))+Pg('-11,-38 11,-38 0,-62',shade(c,.2))+Pg('-7,-46 3,-56 0,-62','#ffffff',' opacity=".8"'));}
  for(i=0;i<34;i++){x=300+i*15.4;s+=pine(x+rnd()*8,sjY(x)-6-rnd()*16,.62+rnd()*.5,i%2?'#24495a':'#1f3f52');}
  /* landing hill */
  d='M286 520 L286 300';for(x=286;x<=820;x+=12)d+=' L'+x+' '+n1(sjY(x));d+=' L820 520Z';s+=Pa(d,'url(#'+P+'sn)');
  var e='M286 300';for(x=286;x<=820;x+=12)e+=' L'+x+' '+n1(sjY(x));s+=Ln(e,'#ffffff',6);
  d='M286 372';for(x=286;x<=820;x+=16)d+=' L'+x+' '+n1(sjY(x)+62+(x-286)*.02);s+=Pa(d+' L820 520 L286 520Z','#a9c6e6',' opacity=".55"');
  [[430,'90'],[500,'100'],[570,'110'],[640,'120'],[700,'130']].forEach(function(m,ix){var y=sjY(m[0]),c=ix===3?'#e53935':'#1e88e5';s+=Ln('M'+m[0]+' '+n1(y+3)+' L'+(m[0]-20)+' '+n1(y+50),c,5,' opacity=".85"')+R(m[0]-38,y+52,38,22,c,' rx="5"')+Tx(m[0]-19,y+68,m[1],15,'#ffffff',null,' font-weight="700"');});
  /* crowd with flags at the bottom */
  s+='<g id="'+P+'crowd">';for(i=0;i<44;i++){x=470+rnd()*330;var yy=sjY(x)+88+rnd()*26;if(yy>516)yy=500+rnd()*16;s+=C(x,yy,6,pick(CROWD_COLS))+C(x,yy-8,4.5,pick(['#f1c27d','#d9a066','#a86b3c','#f8d5b8']));if(i%7===0)s+=R(x+5,yy-34,2,28,'#eeeeee')+R(x+7,yy-34,18,11,pick(['#e53935','#1e88e5','#ffd23f']));}s+='</g>';
  /* the tower: snow track on steel legs */
  var a1='',a2='';for(i=0;i<=20;i++){p=sjIn(i/20);a1+=(i?' L':'M')+n1(p[0])+' '+n1(p[1]);a2=' L'+n1(p[0])+' '+n1(p[1]+22)+a2;}
  for(i=1;i<9;i++){p=sjIn(i/9);var foot=520;s+=Ln('M'+n1(p[0])+' '+n1(p[1]+18)+' V'+foot,'#4a5878',6);if(i<8){var p2=sjIn((i+1)/9);for(var yb=Math.max(p2[1]+30,300);yb<520;yb+=60)s+=Ln('M'+n1(p[0])+' '+n1(yb-20)+' L'+n1(p2[0])+' '+n1(yb+36),'#5b6b8e',3);}}
  s+=Pg('286,262 306,262 306,520 286,520','#3d4a68');
  s+=Pa(a1+a2+'Z','#e9f2fb',st('#33415f',4))+Ln(a1,'#ffffff',7)+R(290,238,16,24,'#e53935',st('#33415f',3));
  s+=G('','',R(-4,0,3,1,'none'));
  var q=sjTuck(.06),o=rigPts(q);
  ['ski2','ski1'].forEach(function(id){s+=G(P+id,'',Ln('M-44 0 H46 Q56 -1 60 -7','#1b2838',8)+Ln('M-44 0 H46 Q56 -1 60 -7',id==='ski1'?'#ffd23f':'#e0b020',4.5));});
  s+=rig(P,'jp',sideKit(k,{long:k.shorts==='#ffffff'?'#1e2a44':k.shorts,sleeve:k.shirt,shorts:k.shorts==='#ffffff'?'#1e2a44':k.shorts,boots:'#f5f5f5',hat:'helmet',hatc:k.shirt,ol:'#1b2838'}),q);
  s+=G(P+'puf','translate(0 0)',El(0,0,30,12,'#ffffff')+C(-24,-8,13,'#ffffff')+C(6,-13,15,'#f1f7fd')+C(30,-5,11,'#ffffff'),' visibility="hidden"');
  s+=bestHud('navy',gs,'JUMP');
  s+=banner(P,'navy');return s;},
 idle:function(P,f){var j=el(P,'jp');if(!j)return false;if(!j._busy){var q=sjTuck(.06+Math.sin(f/20)*.003);q.r-=8+Math.sin(f/16)*4;var o=rigSet(P,'jp',q);sjSkis(P,o,q);}return true;},
 play:function(P,ok,gb){var L=gb.last,j=el(P,'jp'),pf=el(P,'puf'),hook=function(o,q){sjSkis(P,o,q);};j._busy=true;
  function set(q){hook(rigSet(P,'jp',q),q);}
  tick(620,function(p){set(sjTuck(.06+.88*p*p));},function(){
   /* spring off the table, stretch out over the skis, and hold */
   var tx=sjX(L.d),ty=sjY(tx),T=ok?640+(L.d-98)*9:560,lift=ok?46:20,x0=292,y0=230;
   var tuck=sjTuck(.94),fly=sjPose({r:58,b:-4,h:-26,l1:4,k1:6,l2:0,k2:4,a1:-10,e1:4,a2:-8,e2:4,sa:2,v:7}),bad=!ok&&!L.safe;
   tick(T,function(p){var u=p*p*(3-2*p),x=x0+(tx-x0)*p,y=y0+(ty-9-y0)*Math.pow(p,1.5)-lift*Math.sin(Math.PI*p),m=Math.min(1,p*5),k,q={},ld=Math.max(0,(p-.8)/.2);
    for(k in fly)q[k]=tuck[k]+(fly[k]-tuck[k])*m;q.sa=(tuck.sa+(-6-tuck.sa)*m)+p*16*m;
    if(bad)q.r+=Math.sin(p*22)*9*p+p*22;else{q.r+=(16-58)*ld;q.l1+=(38-4)*ld;q.k1+=(26-6)*ld;q.l2+=(-10)*ld;q.k2+=62*ld;q.a1+=(80)*ld;q.a2+=(-70)*ld;q.v*=1-ld;q.sa+=(sjA(tx)-q.sa)*ld;}
    q.m=1;q.s=.78;if(!bad)q.r+=Math.sin(p*18)*1.4;set(sjFeet(q,x,y));},function(){
    show(pf,true);pf.setAttribute('transform',tf({x:tx,y:ty-4,s:.3}));kf(pf,[[0,{x:tx,y:ty-4,s:.3}],[340,{x:tx-14,y:ty-10,s:bad?1.3:.8,e:'out'}],[560,{x:tx-24,y:ty-6,s:.2}]],function(){show(pf,false);});
    ban(P,L.txt);if(ok&&L.s>=3)cheer(P);endBan(P,gb,'BEST: '+gb.cur.best+' m!',1000);
    if(!bad){/* telemark: one knee low, arms wide, then ride it out */
     var ex=Math.min(tx+130,742);tick(900,function(p){var v=p*(2-p),x=tx+(ex-tx)*v,dn=Math.max(0,1-p*2),a=sjA(x),q=sjPose({r:8+16*dn+a*.4,b:0,h:-10,l1:30+22*dn,k1:24+26*dn,l2:-4+4*dn,k2:30+46*dn,a1:ok?80+70*p:50,e1:10,a2:ok?-70+230*p:-40,e2:10,sa:a,v:0});set(sjFeet(q,x,sjY(x)-6));});}
    else{var c0=sjPose({r:96,l1:40,k1:50,l2:10,k2:70,a1:150,e1:20,a2:100,e2:40,sa:30,v:20,b:0});tick(760,function(p){var v=p*(2-p),x=tx+92*v,q={},k;for(k in c0)q[k]=c0[k];q.r=96+290*v;q.sa=30+300*v;q.x=x;q.y=sjY(x)-24-26*Math.abs(Math.sin(p*Math.PI*2))*(1-p);if(p>.86){q.r=386-20*(p-.86)/.14;}set(q);});}});});}
});

/* ---------- a stadium for the jumps ---------- */
function stadium(P,sky1,sky2){var s='<defs><linearGradient id="'+P+'sk0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+sky1+'"/><stop offset="1" stop-color="'+sky2+'"/></linearGradient><linearGradient id="'+P+'tk0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9573a"/><stop offset="1" stop-color="#e2714c"/></linearGradient></defs>',i;
 s+=R(0,0,W,200,'url(#'+P+'sk0)');
 [[150,60,1],[560,44,.8],[700,86,.6]].forEach(function(c){s+=G('','translate('+c[0]+' '+c[1]+') scale('+c[2]+')',El(0,0,44,15,'#ffffff',' opacity=".85"')+El(-20,-9,20,14,'#ffffff',' opacity=".85"')+El(14,-13,25,18,'#ffffff',' opacity=".85"'));});
 [60,740].forEach(function(x){s+=R(x-4,40,8,120,'#7d8ea3')+R(x-36,18,72,36,'#dfe7ee',' rx="5"');for(var a=0;a<5;a++)for(var b=0;b<2;b++)s+=C(x-26+a*13,28+b*15,4.5,'#fffde7');});
 s+=Pa('M0 128 Q400 96 800 128 V150 Q400 118 0 150Z','#34506f')+Pa('M0 150 Q400 118 800 150 V232 H0Z','#48658a');
 s+=G(P+'crowd','',crowdDots(0,810,146,226,13,4.6,CROWD_COLS));
 s+=R(0,222,W,26,'#17375a');for(i=0;i<5;i++)s+=R(i*164-10,224,154,22,['#1e5bd8','#ffd23f','#e53935','#2e9d4a','#8e24aa'][i],' rx="3"')+Tx(i*164+67,241,['FASTER','HIGHER','STRONGER','TIMES TABLES','GO GO GO'][i],15,i===1?'#1b2838':'#ffffff',null,' font-weight="700"');
 return s+R(0,248,W,40,'#5aa84c')+R(0,248,W,12,'#69b65a');}
function sideKit(k,o){var c={skin:k.skin,hair:k.hair,shirt:k.shirt,shirt2:k.shirt2,shorts:k.shorts==='#ffffff'?'#1e2a44':k.shorts,socks:null,boots:k.boots==='#222222'?'#ffd23f':k.boots,num:k.num,ol:INK},x;for(x in o||{})c[x]=o[x];return c;}
/* high jump: seen along the bar, so you can see daylight between the jumper and the bar.
   The near post is at the front, the far post behind, and the jumper goes over between them. */
var HJX=468,HJG=412;
function hjY(h){return HJG-h*0.95;}
function hjBar(h){var y=hjY(h);return {n:[436,455-h*1.02-y],f:[501,367-h*.88-y],y:y};}
function hjStart(){return runPose(0.12,84,440,.92,4);}
add('highjump',{n:'High jump',q:0.72,head:'High jump!',st:'bold',dur:2400,game:hjCalc,card:hjCard,
 draw:function(P,k,gs){var h=gs.cur.h,b=hjBar(h),s,i;srand(29);s=stadium(P,'#4aa3e0','#c9ecfb');
  s+=R(0,288,W,232,'url(#'+P+'tk0)')+Ln('M0 290 H800','#ffffff',4);
  s+=Ln('M-20 500 Q250 470 420 400','#ffffff',4,' opacity=".6" stroke-dasharray="14 12"')+Pa('M250 520 Q470 420 470 290 L430 290 Q420 400 180 520Z','rgba(255,255,255,.08)');
  /* far post, then the mat */
  s+=El(504,366,16,5,'rgba(0,0,0,.25)')+R(500,160,9,206,'#f5f5f5',st(INK,3))+R(498,170,13,10,'#e53935')+R(498,210,13,10,'#e53935');
  s+=Pg('470,470 744,470 790,378 790,340 540,340','rgba(0,0,0,.18)');
  s+=Pg('458,412 528,334 772,334 738,412','#42a5f5',st(INK,4))+Pg('458,412 738,412 738,462 458,462','#1565c0',st(INK,4))+Pg('738,412 772,334 772,380 738,462','#0d47a1',st(INK,4))+Pg('478,404 536,342 756,342 728,404','#64b5f6')+Ln('M458 437 H738','#ffffff',3,' opacity=".6"');
  s+=G(P+'bar','translate('+HJX+' '+n1(b.y)+')',hjBarArt(b));
  s+=El(84,446,34,7,'rgba(0,0,0,.2)',' id="'+P+'shw"');
  s+=rig(P,'at',sideKit(k),hjStart());
  s+=El(432,458,20,6,'rgba(0,0,0,.25)')+R(427,216,11,242,'#ffffff',st(INK,3.5))+R(425,232,15,12,'#e53935')+R(425,280,15,12,'#e53935')+R(434,455-h*1.02+3,14,5,'#37474f');
  s+=hjHud(gs);
  s+=banner(P,'bold');return s;},
 idle:function(P,f){var a=el(P,'at');if(!a)return false;if(!a._busy){var q=hjStart();q.r=4+Math.sin(f/14)*5;q.a1=-20+Math.sin(f/14)*22;q.a2=20-Math.sin(f/14)*22;rigSet(P,'at',rigGround(q,440));}return true;},
 play:function(P,ok,gb,ga){var L=gb.last,a=el(P,'at'),bar=el(P,'bar'),h=ga.cur.h,by=hjY(h),sw=el(P,'shw'),hit=!ok&&gb.count%2===1;a._busy=true;
  function shd(x,y,r){if(sw){sw.setAttribute('cx',n1(x));sw.setAttribute('cy',n1(y));sw.setAttribute('rx',n1(r));}}
  /* curved run-up, getting quicker and leaning into the bend */
  tick(720,function(p){var e=p*(.55+.45*p),x=84+306*e,g=440-6*e+Math.sin(Math.PI*e)*22;rigSet(P,'at',runPose(.12+e*3.4,x,g,.92,4+Math.sin(Math.PI*e)*7));shd(x,g+6,32);},function(){
   var c=ok?(L.s>=3?36:L.s===2?26:17):(hit?2:12),top=by-c,Q=runPose(.12+3.4,390,434,.92,4);Q.m=1;Q.b=0;
   kfRig(P,'at',[[0,Q],[110,{x:408,y:352,r:-14,m:1,l1:-8,k1:4,l2:62,k2:88,a1:60,e1:60,a2:70,e2:60,b:0,e:'out'}],
    [300,{x:436,y:Math.min(top+52,300),r:24,m:-.4,l1:4,k1:30,l2:44,k2:92,a1:150,e1:20,a2:120,e2:30,b:-6,e:'out'}],
    [470,{x:466,y:top,r:88,m:-1,l1:-22,k1:66,l2:-30,k2:72,a1:20,e1:14,a2:26,e2:14,b:-34,e:'out'}],
    [600,{x:500,y:top+14,r:104,m:-1,l1:14,k1:50,l2:8,k2:54,a1:50,e1:10,a2:60,e2:10,b:-18}],
    [760,{x:552,y:346,r:122,m:-1,l1:58,k1:16,l2:50,k2:20,a1:96,e1:10,a2:80,e2:10,b:4,e:'in'}],
    [850,{x:566,y:366,r:104,l1:62,k1:36,l2:50,k2:44,b:8}],[930,{x:572,y:352,r:98,l1:50,k1:44,l2:42,k2:50}],[1010,{x:576,y:362,r:96,l1:40,k1:44,l2:30,k2:50}],
    ok?[1300,{x:584,y:362,r:-4,l1:88,k1:18,l2:80,k2:26,a1:165,e1:10,a2:150,e2:20,b:0,h:0}]:[1300,{x:584,y:362,r:14,l1:88,k1:60,l2:80,k2:66,a1:30,e1:40,a2:40,e2:40,b:14,h:24}],[1600,{x:584}]],null,function(o,q){shd(q.x,q.x<450?440:372,q.y>330?34:22);});
   if(ok&&L.s===1)later(480,function(){kf(bar,[[0,{x:HJX,y:by}],[90,{x:HJX,y:by-4,r:-2}],[210,{x:HJX,y:by+1,r:2}],[330,{x:HJX,y:by-2,r:-1}],[440,{x:HJX,y:by}]]);});
   if(!ok)later(hit?400:600,function(){kf(bar,[[0,{x:HJX,y:by}],[120,{x:HJX+16,y:by+14,r:12,e:'out'}],[420,{x:HJX+46,y:392,r:58,e:'in'}],[520,{x:HJX+50,y:380,r:54,e:'out'}],[620,{x:HJX+52,y:394,r:60,e:'in'}]]);});
   later(ok?680:720,function(){ban(P,L.txt);if(ok&&L.s>=3)cheer(P);if(L.end)endBan(P,gb,'BEST: '+(gb.cur.best?hm(gb.cur.best):'-'),1000);});});}
});
function hjBarArt(b){var n=b.n,f=b.f,x0=n[0]-HJX,x1=f[0]-HJX,s=Ln('M'+x0+' '+n1(n[1])+' L'+x1+' '+n1(f[1]),INK,12)+Ln('M'+x0+' '+n1(n[1])+' L'+x1+' '+n1(f[1]),'#ffffff',7),i;
 function pt(t){return n1(x0+(x1-x0)*t)+' '+n1(n[1]+(f[1]-n[1])*t);}[[.12,.27],[.42,.57],[.72,.86]].forEach(function(q){s+='<path d="M'+pt(q[0])+' L'+pt(q[1])+'" stroke="#ff1744" stroke-width="7" fill="none"/>';});return s;}

/* javelin: the throwing arm is drawn on its own so the hand really holds the javelin's grip.
   Shoulder is at (12,-94) on the athlete; upper arm and forearm 27 each; the elbow bends down and back */
function jArmPath(ax,ay,ar,hx,hy){var a=ar*Math.PI/180,sx=ax+12*Math.cos(a)+94*Math.sin(a),sy=ay+12*Math.sin(a)-94*Math.cos(a),dx=hx-sx,dy=hy-sy,d=Math.sqrt(dx*dx+dy*dy)||1,L=27;
 if(d>2*L-1){hx=sx+dx/d*(2*L-1);hy=sy+dy/d*(2*L-1);d=2*L-1;}var h=Math.sqrt(Math.max(0,L*L-d*d/4)),mx=(sx+hx)/2,my=(sy+hy)/2,nx=-dy/d,ny=dx/d;if(ny<0){nx=-nx;ny=-ny;}
 return 'M'+n1(sx)+' '+n1(sy)+' L'+n1(mx+nx*h)+' '+n1(my+ny*h)+' L'+n1(hx)+' '+n1(hy);}
function trOf(e){var t=e.getAttribute('transform')||'',m=t.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/),r=t.match(/rotate\(([-\d.]+)/);return {x:m?+m[1]:0,y:m?+m[2]:0,r:r?+r[1]:0};}
function jArmSet(P,held){if(!el(P,'at')||!el(P,'jv')||!el(P,'arm1'))return;var a=trOf(el(P,'at')),j=trOf(el(P,'jv')),hx,hy;
 if(held){hx=j.x;hy=j.y;}else{var ra=a.r*Math.PI/180;hx=a.x+34*Math.cos(ra)+62*Math.sin(ra);hy=a.y+34*Math.sin(ra)-62*Math.cos(ra);}
 var d=jArmPath(a.x,a.y,a.r,hx,hy);el(P,'arm1').setAttribute('d',d);el(P,'arm2').setAttribute('d',d);}
add('javelin',{n:'Javelin',pow:['50 m','60 m','70 m','80 m'],q:0.7,head:'Javelin throw!',st:'comic',dur:2300,game:javCalc,len:8,card:bestCard('Javelin'),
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
    var x0=238,y0=318,tx=245+(dd-40)*10,ty=Math.max(296,345-(tx-340)*0.12),h=dd>52?100:45,T=dd>52?1000:560,r=-24;
    tick(T,function(q){var x=x0+(tx-x0)*q,y=y0+(ty-y0)*q-h*4*q*(1-q),dy=(ty-y0)-h*4*(1-2*q),ang=Math.atan2(dy,tx-x0)*180/Math.PI;
     r=q<.12?-24+(ang+24)*q/.12:ang;j.setAttribute('transform',tf({x:x,y:y,r:r}));},function(){
     if(ok||L.foul){kf(j,[[0,{x:tx,y:ty,r:r}],[90,{x:tx,y:ty,r:r-6}],[180,{x:tx,y:ty,r:r+4}],[260,{x:tx,y:ty,r:r-2}],[330,{x:tx,y:ty,r:r}]]);ban(P,L.txt);endBan(P,gb,'BEST: '+gb.cur.best+' m!',1000);}
     else{kf(j,[[0,{x:tx,y:ty,r:r}],[200,{x:tx+26,y:ty+18,r:6,e:'out'}],[360,{x:tx+40,y:ty+20,r:4,e:'out'}]]);ban(P,L.txt);endBan(P,gb,'BEST: '+gb.cur.best+' m!',1000);}});});});}
});

/* ---------- helpers for the jointed-figure sports ---------- */
/* move the hips so the leading hand is at a point */
function rigHand(q,x,y){q.x=0;q.y=0;var o=rigPts(q);q.x=x-o.A1[2][0];q.y=y-o.A1[2][1];return q;}
function mixPose(a,b,t){var o={},k;for(k in a)o[k]=a[k];for(k in b)o[k]=(a[k]===undefined?(k==='m'||k==='s'?1:0):a[k])+(b[k]-(a[k]===undefined?(k==='m'||k==='s'?1:0):a[k]))*t;return o;}
function clouds(l){return l.map(function(c){return G('','translate('+c[0]+' '+c[1]+') scale('+c[2]+')',El(0,0,44,15,'#ffffff',' opacity=".85"')+El(-20,-9,20,14,'#ffffff',' opacity=".85"')+El(14,-13,25,18,'#ffffff',' opacity=".85"'));}).join('');}

/* =====================================================================
   BASKETBALL: indoor arena, side on
   ===================================================================== */
/* 10 shots. Quicker answers take on harder shots: free throw 1, jump shot 2, slam dunk 2, three-pointer 3 */
var HP_N={free:'FREE THROW! +1',jump:'JUMP SHOT! +2',bank:'OFF THE GLASS! +2',dunk:'SLAM DUNK! +2',wind:'WINDMILL DUNK! +2',three:'THREE-POINTER! +3',deep:'FROM WAY OUT! +3'};
var hoopCalc=turnCalc(10,function(sh,cur,k,i){if(!sh.ok){var m=['block','rim','steal','air'][i%4];return {pts:0,shot:m,txt:{block:'BLOCKED!',rim:'RIMMED OUT!',steal:'STOLEN!',air:'AIR BALL!'}[m],chip:['X','#d32f2f']};}
 cur.n=(cur.n||0)+1;var o=cur.n%2,t=sh.s===4?(o?'three':'deep'):sh.s===3?(o?'dunk':'wind'):sh.s===2?(o?'jump':'bank'):'free',p=[0,1,2,2,3][sh.s];
 return {pts:p,shot:t,txt:HP_N[t],chip:['+'+p,p===3?'#d4a017':'#2e9d4a']};});
function hoopHud(gs){var c=gs.cur,n=nth(c,gs);return hud('bold',12,10,220,[['POINTS '+c.total,24,1],[n?'SHOT '+n+' OF 10':'FULL TIME',17,0]]);}
var HX=646,HYR=214,HG=446;
function hoopMe(f){var b=Math.abs(Math.sin(f/9)),q=rigGround({x:196,s:.9,r:14,l1:30,k1:36,l2:-14,k2:26,a1:26+b*14,e1:44-b*20,a2:-24,e2:60,h:-8},HG+14);return q;}
function hoopDef(f){return rigGround({x:470,s:.92,m:-1,r:10,l1:32,k1:44,l2:-26,k2:30,a1:110+Math.sin(f/8)*16,e1:14,a2:62-Math.sin(f/8)*16,e2:14},HG);}
function hpNet(k){var s='',i,w=22,n=9+k*0;for(i=0;i<=5;i++){var x=-w+i*w*2/5;s+='M'+n1(x)+' 2 L'+n1(x*.55)+' 40 ';}for(i=0;i<5;i++){var a=-w+i*w*2/5,b=a+w*2/5;s+='M'+n1(a)+' 2 L'+n1(b*.78)+' 21 L'+n1(a*.55)+' 40 M'+n1(b)+' 2 L'+n1(a*.78)+' 21 L'+n1(b*.55)+' 40 ';}return Ln(s,'#ffffff',2);}
add('hoops',{n:'Basketball',q:.8,head:'Shoot some hoops!',st:'bold',dur:2300,game:hoopCalc,len:10,pow:['1 pt','2 pts','Dunk','3 pts'],card:function(gs){return turnCard(gs,'Basketball',function(r){return '<b>'+r.total+' points</b> from '+r.t.length+' shots';});},
 draw:function(P,k,gs){var s='',i;srand(83);
  s+='<defs><linearGradient id="'+P+'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141b3c"/><stop offset="1" stop-color="#2f3f7c"/></linearGradient><linearGradient id="'+P+'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9964f"/><stop offset="1" stop-color="#eebb7a"/></linearGradient></defs>';
  s+=R(0,0,W,360,'url(#'+P+'w)');for(i=0;i<5;i++)s+=Pg((60+i*170-14)+',0 '+(60+i*170+14)+',0 '+(60+i*170+90)+',340 '+(60+i*170-90)+',340','#ffffff',' opacity=".05"')+R(60+i*170-24,0,48,12,'#fffde7',' rx="4"');
  s+=G(P+'crowd','',crowdDots(0,810,120,318,18,6.2,CROWD_COLS))+R(0,100,W,222,'#141b3c',' opacity=".42"');
  s+=R(0,322,W,46,'#0f1530');for(i=0;i<4;i++)s+=R(8+i*200,328,184,34,['#e53935','#1e5bd8','#ffd23f','#2e9d4a'][i],' rx="4"')+Tx(100+i*200,352,['DEFENCE!','TIMES TABLES FC','SLAM DUNK','LET\'S GO!'][i],19,i===2?'#1b2838':'#ffffff',null,' font-weight="700"');
  s+=R(0,368,W,152,'url(#'+P+'f)');for(i=0;i<5;i++)s+=Ln('M0 '+(384+i*28)+' H800','#c07f3c',1.5,' opacity=".6"');for(i=0;i<22;i++)s+=Ln('M'+((i*83)%800)+' '+(384+(i%4)*28)+' v28','#c07f3c',1.5,' opacity=".5"');
  /* the key, the free-throw line and the three-point line */
  s+=Pg('420,404 752,404 774,496 398,496','#c8453b',' opacity=".85"')+Ln('M752 404 H420 L398 496 H774','#ffffff',5)+Ln('M286 380 Q214 440 250 520','#ffffff',5)+Ln('M0 380 H800','#ffffff',5);
  /* stand, arm, backboard edge-on, back of the rim */
  s+=El(766,470,60,10,'rgba(0,0,0,.2)')+Pa('M744 470 H800 V420 H764 L764 210 L700 160 L700 178 L744 226Z','#1f4fa8',st(INK,4))+R(700,150,18,34,'#37474f',st(INK,3));
  s+=Pg('682,96 700,84 700,226 682,240','#ffffff',st(INK,4))+Pg('686,176 696,170 696,206 686,212','none',st('#e53935',3));
  s+=El(HX,HYR,28,7,'none',st('#a02c12',5));
  s+=G('','translate(0 0)',El(HX,HG+18,30,6,'rgba(0,0,0,.15)'));
  s+=rig(P,'df',sideKit(penOpp(k)),hoopDef(0));
  var q=hoopMe(0),o=rigPts(q);
  s+=rig(P,'me',sideKit(k),q);
  s+=G(P+'ball','translate('+n1(o.A1[2][0]+6)+' '+n1(o.A1[2][1]+10)+')',C(0,0,15,'#f2803a',st(INK,3))+Ln('M-15 0 H15 M0 -15 V15 M-10 -11 Q-2 0 -10 11 M10 -11 Q2 0 10 11',INK,1.8));
  s+=G(P+'net','translate('+HX+' '+HYR+')',hpNet(0))+'<path id="'+P+'rim" d="M'+(HX-28)+' '+HYR+' Q'+(HX-28)+' '+(HYR+8)+' '+HX+' '+(HYR+8)+' Q'+(HX+28)+' '+(HYR+8)+' '+(HX+28)+' '+HYR+' H684" fill="none" stroke="#ff5722" stroke-width="6" stroke-linecap="round"/>';
  s+=hoopHud(gs);return s+banner(P,'bold');},
 idle:function(P,f){var a=el(P,'me'),b=el(P,'ball');if(!a)return false;if(!a._busy){var q=hoopMe(f),o=rigSet(P,'me',q),h=o.A1[2],d=Math.abs(Math.sin(f/9));b.setAttribute('transform','translate('+n1(h[0]+6)+' '+n1(h[1]+10+(HG+2-h[1]-10)*(1-d))+') rotate('+f*4%360+')');rigSet(P,'df',hoopDef(f));}return true;},
 play:function(P,ok,gb){var L=gb.last,t=L.shot,me=el(P,'me'),b=el(P,'ball'),net=el(P,'net'),n=gb.count;me._busy=true;
  function put(x,y,r){b.setAttribute('transform','translate('+n1(x)+' '+n1(y)+') rotate('+n1(r||0)+')');}
  function hold(o){put((o.A1[2][0]+o.A2[2][0])/2+5,(o.A1[2][1]+o.A2[2][1])/2-9);}
  function say(){ban(P,L.txt);if(ok&&L.s>=3)cheer(P);endBan(P,gb,'TOTAL: '+gb.cur.total+' POINTS!',1000);if(ok)joy();}
  function joy(){later(420,function(){var x=mx;kfRig(P,'me',[[0,rigGround({x:x,s:.9,r:0,a1:30,a2:20,e1:20,e2:20,l1:6,k1:8,l2:-6,k2:8},HG+14)],[200,rigGround({x:x,s:.9,r:-6,a1:160,e1:20,a2:140,e2:30,l1:14,k1:30,l2:-10,k2:40},HG+14,30)],[400,rigGround({x:x,s:.9,r:0,a1:150,e1:40,a2:20,e2:80,l1:10,k1:16,l2:-10,k2:14},HG+14)]]);});}
  function swish(v){/* through the net, then bouncing on the floor */
   tick(420,function(p){net.setAttribute('transform','translate('+HX+' '+HYR+') scale('+n3(1+.18*Math.sin(p*9)*(1-p))+' '+n3(1+(v||.35)*Math.sin(p*Math.PI)*(1-p*.4))+')');});
   kf(b,[[0,{x:HX,y:HYR,r:0}],[90,{x:HX,y:HYR+40,r:20,e:'lin'}],[340,{x:HX-4,y:HG+4,r:60,e:'in'}],[640,{x:HX-40,y:HG+4,r:160,a:62}],[880,{x:HX-70,y:HG+4,r:240,a:26}],[1200,{x:HX-120,y:HG+4,r:360,e:'out'}]]);}
  var mx=196;
  /* dribble from where he stands to x, bouncing the ball in time with the steps */
  function drive(x,ms,cb,hop){tick(ms,function(p){var e=p*p*(3-2*p),q=runPose(p*ms/520,196+(x-196)*e,HG+14,.9,12),d=Math.abs(Math.cos(p*Math.PI*Math.max(1,Math.round(ms/260))));q.a1=30+d*12;q.e1=40;var o=rigSet(P,'me',q),h=o.A1[2];put(h[0]+8,h[1]+10+(HG+2-h[1]-10)*(1-d),p*500);mx=q.x;},cb);}
  /* jump and release at the top; cb gets the ball's position */
  function shoot(x,up,cb,fade){var g=HG+14;kfRig(P,'me',[[0,rigGround({x:x,s:.9,r:10,l1:34,k1:58,l2:14,k2:56,a1:66,e1:70,a2:60,e2:76,h:-14},g)],[130,rigGround({x:x,s:.9,r:6,l1:40,k1:76,l2:20,k2:74,a1:84,e1:84,a2:76,e2:92,h:-16},g)],[310,rigGround({x:x+(fade?-14:8),s:.9,r:fade?-10:2,l1:4,k1:14,l2:-6,k2:20,p:1,a1:138,e1:54,a2:126,e2:66,h:-16},g,up)],[370,rigGround({x:x+(fade?-18:10),s:.9,r:fade?-10:4,l1:2,k1:8,l2:-8,k2:16,p:1,a1:156,e1:10,a2:132,e2:40,h:-14},g,up)]],function(){var q=rigGround({x:x+(fade?-22:12),s:.9,r:2,l1:12,k1:26,l2:-4,k2:22,a1:150,e1:-34,a2:100,e2:40,h:-10},g);
    var tr=trOf(b);cb(tr.x,tr.y);var a=rigGround({x:x+(fade?-18:10),s:.9,r:4,l1:2,k1:8,l2:-8,k2:16,p:1,a1:156,e1:10,a2:132,e2:40,h:-14},g,up);kfRig(P,'me',[[0,a],[240,q],[1000,q]]);},hold);mx=x;}
  function arc(x0,y0,x1,y1,h,ms,cb,r){comet(P,b,ms,'#ffe0b2',20);tick(ms,function(p){put(x0+(x1-x0)*p,y0+(y1-y0)*p-h*4*p*(1-p),-p*(r||500));},cb);}
  function guard(x,ms,up){/* defender closes in with an arm up */
   var a=hoopDef(0),g=HG;kfRig(P,'df',[[0,a],[ms*.6,rigGround({x:x,s:.92,m:-1,r:6,l1:36,k1:60,l2:-10,k2:50,a1:130,e1:10,a2:60,e2:20},g)],[ms,rigGround({x:x-8,s:.92,m:-1,r:4,l1:8,k1:20,l2:-10,k2:30,p:1,a1:172,e1:0,a2:80,e2:20},g,up)],[ms+260,rigGround({x:x-12,s:.92,m:-1,r:8,l1:20,k1:34,l2:-16,k2:24,p:0,a1:60,e1:20,a2:30,e2:20},g)]]);}
  if(t==='three'||t==='deep'){var x3=t==='deep'?96:190;drive(x3,t==='deep'?300:180,function(){guard(x3+118,360,36);shoot(x3,44,function(bx,by){arc(bx,by,HX,HYR-4,t==='deep'?150:130,t==='deep'?620:560,function(){swish(.5);say();});});});return;}
  if(t==='jump'||t==='bank'){drive(t==='bank'?460:390,430,function(){guard(t==='bank'?566:500,340,26);shoot(mx,52,function(bx,by){if(t==='bank')arc(bx,by,674,158,34,330,function(){kf(b,[[0,{x:674,y:158}],[150,{x:HX,y:HYR,e:'in'}]],function(){swish();say();});});else arc(bx,by,HX,HYR-4,84,460,function(){swish();say();});},t==='jump');});return;}
  if(t==='free'){/* stands at the line, bends, and it takes a friendly bounce off the rim */
   kfRig(P,'df',[[0,hoopDef(0)],[340,rigGround({x:548,s:.92,m:-1,r:0,l1:8,k1:8,l2:-8,k2:8,a1:10,e1:16,a2:-8,e2:16},HG)]]);
   drive(380,360,function(){shoot(380,14,function(bx,by){arc(bx,by,HX-24,HYR-16,104,470,function(){kf(b,[[0,{x:HX-24,y:HYR-16}],[150,{x:HX+16,y:HYR-16,a:34}],[270,{x:HX,y:HYR-2,a:12}]],function(){swish();say();});});});});return;}
  if(t==='dunk'||t==='wind'){/* past the defender, take off, and slam it with two hands */
   kfRig(P,'df',[[0,hoopDef(0)],[260,rigGround({x:420,s:.92,m:-1,r:16,l1:40,k1:56,l2:-20,k2:40,a1:80,e1:10,a2:70,e2:10},HG)],[430,rigGround({x:414,s:.92,m:-1,r:-24,l1:40,k1:20,l2:10,k2:30,a1:120,e1:20,a2:100,e2:20},HG)],[640,{x:428,y:HG-14,r:-52,l1:70,k1:40,l2:50,k2:50,a1:-20,e1:10,a2:-30,e2:10}],[1500,{x:428}]]);
   drive(500,470,function(){var w=t==='wind',top=rigHand({s:.9,r:10,l1:48,k1:92,l2:-16,k2:84,p:1,a1:w?150:164,e1:14,a2:w?60:158,e2:20,h:-12},HX-14,HYR-50),hang=rigHand({s:.9,r:-12,l1:26,k1:40,l2:6,k2:60,p:1,a1:158,e1:-10,a2:150,e2:-6,h:0},HX-24,HYR-2),sw=rigHand({s:.9,r:16,l1:-6,k1:30,l2:-20,k2:44,p:1,a1:170,e1:4,a2:164,e2:4,h:0},HX-24,HYR-2);
    var frs=[[0,rigGround({x:500,s:.9,r:14,l1:40,k1:60,l2:-20,k2:30,a1:70,e1:60,a2:70,e2:60},HG+14)]];if(w)frs.push([170,{x:548,y:300,r:4,l1:60,k1:90,l2:-20,k2:70,p:1,a1:-40,e1:10,a2:50,e2:40}]);
    frs.push([w?360:290,top],[w?430:350,hang]);var dun=false;
    kfRig(P,'me',frs,function(){swish(.9);say();var rm=el(P,'rim');tick(500,function(p){rm.setAttribute('transform','translate(0 '+n1(Math.sin(p*22)*4*(1-p))+')');});mx=600;
     kfRig(P,'me',[[0,hang],[200,sw],[340,hang],[600,rigGround({x:590,s:.9,r:10,l1:36,k1:60,l2:10,k2:50,a1:40,e1:30,a2:20,e2:30,p:0},HG+14)]]);},function(o,q,ms){if(w&&ms<430){put(o.A1[2][0]+6,o.A1[2][1]-8,ms);}else if(ms<430)hold(o);});});joy=function(){};return;}
  /* misses */
  function sad(){later(200,function(){kfRig(P,'me',[[0,rigGround({x:mx,s:.9,r:2,a1:20,e1:10,a2:10,e2:10,l1:6,k1:8,l2:-6,k2:8},HG+14)],[300,rigGround({x:mx,s:.9,r:16,a1:150,e1:110,a2:140,e2:120,l1:10,k1:14,l2:-6,k2:12,h:24},HG+14)]]);});}
  if(t==='block'){drive(360,430,function(){guard(452,330,84);shoot(360,40,function(bx,by){tick(90,function(p){put(bx+18*p,by-10*p);},function(){say();sad();kf(b,[[0,{x:bx+18,y:by-10,r:0}],[420,{x:bx-150,y:HG+4,r:-300,a:20}],[760,{x:bx-300,y:HG+4,r:-600,a:70}],[1000,{x:bx-420,y:HG+4,r:-800,a:20}]]);});});});return;}
  if(t==='steal'){var hx,hy;drive(376,430,function(){hx=mx;say();sad();},0);
   kfRig(P,'df',[[0,hoopDef(0)],[250,rigGround({x:452,s:.92,m:-1,r:20,l1:46,k1:50,l2:-30,k2:30,a1:60,e1:10,a2:50,e2:10},HG)],[430,rigGround({x:424,s:.92,m:-1,r:34,l1:60,k1:50,l2:-40,k2:20,a1:36,e1:0,a2:20,e2:10},HG)]],function(){tick(900,function(p){var q=runPose(p*2.2,424-520*p,HG,.92,12);q.m=-1;q.a1=30+Math.abs(Math.sin(p*9))*14;q.e1=40;var o=rigSet(P,'df',q),h=o.A1[2],d=Math.abs(Math.sin(p*11));put(h[0]-8,h[1]+8+(HG+2-h[1]-8)*(1-d),-p*900);});});return;}
  drive(t==='air'?230:260,240,function(){guard(mx+112,340,40);shoot(mx,40,function(bx,by){
   if(t==='rim')arc(bx,by,HX+18,HYR-14,120,540,function(){say();sad();kf(b,[[0,{x:HX+18,y:HYR-14}],[180,{x:HX-26,y:HYR-14,a:30}],[620,{x:HX-120,y:HG+4,a:60,r:-200}],[900,{x:HX-190,y:HG+4,a:50,r:-400}],[1100,{x:HX-240,y:HG+4,a:14,r:-500}]]);});
   else arc(bx,by,HX-52,HYR+70,120,600,function(){say();sad();kf(b,[[0,{x:HX-52,y:HYR+70}],[190,{x:HX-20,y:HG+4,e:'lin',r:80}],[520,{x:HX+40,y:HG+4,a:70,r:200}],[800,{x:HX+90,y:HG+4,a:24,r:300}]]);});});});}
});

/* =====================================================================
   LONG JUMP: side on, sand pit to true scale (8 jumps, the best one counts)
   ===================================================================== */
var ljCalc=turnCalc(8,function(sh,cur,k,i){var foul=!sh.ok&&i%2===0,d=sh.ok?Math.round(600+240*sh.f):foul?0:410+((i*17)%60),nb=d>(cur.best||0);if(nb)cur.best=d;
 return {pts:0,d:d,foul:foul,best:nb,txt:foul?'FOUL! OVER THE LINE':sh.ok?(d>=800?'HUGE! ':'')+hm(d)+'!':'SHORT! '+hm(d),chip:[foul?'F':(d/100).toFixed(1),!sh.ok?'#d32f2f':nb?'#d4a017':'#5c7a99']};});
var LJB=236,LJP=60,LJG=420;
function ljX(d){return LJB+d/100*LJP;}
function ljHud(gs){var c=gs.cur,n=nth(c,gs);return hud('flat',12,10,236,[['BEST '+(c.best?hm(c.best):'-'),24,1],[n?'JUMP '+n+' OF 8':'ALL DONE',17,0]]);}
add('longjump',{n:'Long jump',q:.8,head:'Long jump!',st:'flat',dur:2300,game:ljCalc,len:8,pow:['6 m','6.5 m','7.5 m','8 m'],card:function(gs){return turnCard(gs,'Long jump',function(r){return 'best <b>'+(r.best?hm(r.best):'-')+'</b>';});},
 draw:function(P,k,gs){var s,i,x;srand(41);s=stadium(P,'#6f8fe0','#ffe3c4');
  s+=R(0,288,W,232,'#5aa84c')+R(0,288,W,20,'#67b457');
  s+='<defs><linearGradient id="'+P+'sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dca4"/><stop offset="1" stop-color="#e0bf79"/></linearGradient></defs>';
  /* runway and board */
  s+=Pg('0,384 268,384 258,458 0,458','url(#'+P+'tk0)')+Ln('M0 384 H268 M0 458 H258','#ffffff',4);
  s+=Pg('238,384 252,384 243,458 229,458','#ffffff')+Pg('252,384 258,384 249,458 243,458','#7cb342');
  /* sand with distance lines */
  s+=Pa('M300 376 H792 V470 H290Z','url(#'+P+'sd)',st('#b98f4a',5));for(i=0;i<70;i++)s+=C(300+rnd()*485,382+rnd()*82,1.6,'#c9a45c');
  for(i=2;i<=9;i++){x=ljX(i*100);s+=Ln('M'+x+' 470 L'+(x+5)+' 378',i===8?'#e53935':'#ffffff',i%2?2.5:4,' opacity=".8"')+R(x-18,476,36,26,i===8?'#e53935':'#1e5bd8',' rx="5"')+Tx(x,495,i+'m',17,'#ffffff',null,' font-weight="700"');}
  /* earlier marks and the best flag */
  gs.cur.t.forEach(function(r){if(r.d)s+=El(ljX(r.d)-4,LJG+4,13,5,'#c79f58');});
  if(gs.cur.best){x=ljX(gs.cur.best);s+=Ln('M'+n1(x)+' 384 V340','#ffffff',4)+Pg(n1(x)+',338 '+n1(x+26)+',347 '+n1(x)+',356','#ffd23f',st('#1b2838',2));}
  s+=El(60,LJG+8,26,6,'rgba(0,0,0,.2)',' id="'+P+'shw"');
  s+=rig(P,'at',sideKit(k,{ol:'#24364f'}),runPose(.12,60,LJG+6,.8,4));
  s+=G(P+'sp','',(function(){var o='';for(var j=0;j<18;j++)o+=C(0,0,3+rnd()*4,j%3?'#f3dca4':'#d3ad62');return o;})(),' visibility="hidden"');
  s+=ljHud(gs);return s+banner(P,'flat');},
 idle:function(P,f){var a=el(P,'at');if(!a)return false;if(!a._busy){var b=Math.sin(f/14);rigSet(P,'at',rigGround({x:60+b*4,s:.8,r:4+b*9,l1:22-b*6,k1:14,l2:-20-b*6,k2:14+b*10,a1:-20+b*30,e1:30,a2:20-b*30,e2:30},LJG+6));}return true;},
 play:function(P,ok,gb){var L=gb.last,a=el(P,'at'),sh=el(P,'shw'),sp=el(P,'sp'),g=LJG+6,toe=L.foul?256:ok?238:226;a._busy=true;
  function shd(x,h){if(sh){sh.setAttribute('cx',n1(x));sh.setAttribute('rx',n1(Math.max(12,28-h*.1)));}}
  var xe=toe-22;
  tick(720,function(p){var e=p*(.5+.5*p),q=runPose(.12+e*3.6,60+(xe-60)*e,g,.8,10-6*p);if(p>.86)q.r-=8*(p-.86)/.14;rigSet(P,'at',q);shd(q.x,0);},function(){
   var d=L.foul?470:L.d,land=ljX(d),x0=xe,y0=runPose(.12+3.6,xe,g,.8,-4).y,T=520+(d-400)*.75,h=ok?78+L.s*7:46,x1=land-42,y1=g-34,hang=ok&&L.s>=3;
   var Q0=runPose(.12+3.6,xe,g,.8,-4),TO={r:-4,l1:78,k1:86,l2:-26,k2:10,a1:-50,e1:70,a2:120,e2:50,b:-4,h:-8,p:0},H1={r:-6,l1:-14,k1:46,l2:-22,k2:58,a1:168,e1:10,a2:176,e2:10,b:-16,h:-6,p:0},H2={r:0,l1:-30,k1:60,l2:62,k2:40,a1:120,e1:20,a2:-30,e2:20,b:-6,h:-6,p:0},LD={r:28,l1:78,k1:8,l2:72,k2:12,a1:78,e1:6,a2:72,e2:6,b:18,h:-10,p:0};
   if(!ok&&!L.foul){H1={r:26,l1:50,k1:60,l2:-20,k2:40,a1:150,e1:10,a2:-70,e2:20,b:0,h:0,p:0};H2=H1;LD={r:34,l1:58,k1:40,l2:20,k2:50,a1:110,e1:10,a2:90,e2:10,b:8,h:0,p:0};}
   function pose(p){var K=[[0,Q0],[.14,TO],[.45,H1],[.66,hang?H1:H2],[.9,LD],[1,LD]],i;for(i=1;i<K.length;i++)if(p<=K[i][0]){var u=(p-K[i-1][0])/(K[i][0]-K[i-1][0]);return mixPose(K[i-1][1],K[i][1],u*u*(3-2*u));}return mixPose(LD,{},0);}
   if(L.foul)later(60,function(){});
   tick(T,function(p){var q=pose(p);q.s=.8;q.m=1;q.x=x0+(x1-x0)*p;q.y=y0+(y1-y0)*p-h*4*p*(1-p);rigSet(P,'at',q);shd(q.x,h*4*p*(1-p));},function(){
    ban(P,L.txt);if(ok&&L.s>=3)cheer(P);endBan(P,gb,'BEST: '+(gb.cur.best?hm(gb.cur.best):'-'),1000);
    /* sand spray where the heels land */
    show(sp,true);var c=sp.childNodes,v=[],i;srand(gb.count*7+3);for(i=0;i<c.length;i++)v.push([-40+rnd()*150,60+rnd()*120]);tick(620,function(p){for(var i=0;i<c.length;i++)c[i].setAttribute('transform','translate('+n1(land+v[i][0]*p)+' '+n1(LJG+2-v[i][1]*4*p*(1-p)*.6)+')');sp.setAttribute('opacity',n3(p<.7?1:(1-p)/.3));},function(){show(sp,false);});
    var q0=pose(1);q0.s=.8;q0.m=1;q0.x=x1;q0.y=y1;var sit={x:land-18,y:g-14,r:16,l1:96,k1:70,l2:88,k2:74,a1:50,e1:20,a2:40,e2:20,b:10};
    kfRig(P,'at',[[0,q0],[170,sit],[420,{x:land+6,y:g-16,r:ok?30:40,l1:100,k1:92,l2:90,k2:96,a1:30,e1:10,a2:20,e2:10}],[800,rigGround({x:Math.min(land+36,770),s:.8,r:ok?-4:14,b:0,l1:10,k1:12,l2:-10,k2:12,a1:ok?165:20,e1:ok?10:20,a2:ok?150:10,e2:ok?20:20,h:ok?-8:20,m:1},g)]],null,function(o,q){shd(q.x,0);});});});}
});

/* =====================================================================
   DIVING: the high board, with the pool cut away so you can see under the water
   ===================================================================== */
/* 8 dives. Quicker answers = harder dives and better marks from the three judges. Points = the three marks added up */
var DV=[null,[['STRAIGHT DIVE',0,'layout'],['SWALLOW DIVE',0,'swan']],[['PIKE DIVE',0,'pike'],['SOMERSAULT',1,'tuck']],[['DOUBLE SOMERSAULT',2,'tuck'],['BACK SOMERSAULT',-1,'pike'],['INWARD DOUBLE',-2,'tuck']],[['TRIPLE SOMERSAULT',3,'tuck'],['TWISTING DOUBLE',2,'twist'],['DOUBLE BACK PIKE',-2,'pike']]];
var DVM=[['BELLY FLOP!','belly'],['BACK SPLASH!','back'],['BIG SPLASH!','bomb'],['OVER-ROTATED!','over']];
function mk1(v){return v===10?'10':v.toFixed(1);}
var divCalc=turnCalc(8,function(sh,cur,k,i){var m=[],j,b,d;for(j=0;j<3;j++){b=sh.ok?6+3.7*sh.f+((i*5+j*7)%3-1)*.5:1.5+((i*3+j*5)%4)*.5;m.push(Math.max(0,Math.min(10,Math.round(b*2)/2)));}
 var p=m[0]+m[1]+m[2];cur.dv=cur.dv||[0,0,0,0,0];if(sh.ok){var l=DV[sh.s];d=l[cur.dv[sh.s]++%l.length];}else d=[DVM[i%4][0],0,DVM[i%4][1]];
 cur.top=Math.max(cur.top||0,p);return {pts:p,m:m,dive:d,txt:sh.ok?d[0]+'!':d[0],chip:[String(p),sh.ok?(p>=27?'#d4a017':'#1e88e5'):'#d32f2f']};});
function divHud(gs){var c=gs.cur,n=nth(c,gs);return hud('navy',12,10,206,[['POINTS '+c.total,24,1],[n?'DIVE '+n+' OF 8':'ALL DIVES DONE',17,0]]);}
var DY=172,DW=392;/* board and water levels */
function divStand(o){return mixPose(rigGround({x:236,s:.82,r:0,l1:0,k1:0,l2:0,k2:0,a1:0,e1:4,a2:0,e2:4,b:0,h:0,p:0,m:1},DY+2),o||{},1);}
add('diving',{n:'Diving',q:.8,head:'High diving!',st:'navy',dur:2400,game:divCalc,len:8,pow:['Easy','Good','Hard','Super'],card:function(gs){return turnCard(gs,'Diving',function(r){return '<b>'+r.total+' points</b>, best dive '+(r.top||0)+' out of 30';});},
 draw:function(P,k,gs){var s='',i,x;srand(19);
  s+='<defs><linearGradient id="'+P+'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f2"/><stop offset="1" stop-color="#eaf7fb"/></linearGradient><linearGradient id="'+P+'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35b8e8"/><stop offset="1" stop-color="#0b6fae"/></linearGradient></defs>';
  s+=R(0,0,W,400,'url(#'+P+'w)');for(i=0;i<6;i++)s+=R(20+i*134,24,104,120,'#8fd0ef',' rx="8"'+st('#ffffff',6))+Pg((30+i*134)+',140 '+(70+i*134)+',30 '+(92+i*134)+',30 '+(52+i*134)+',140','#ffffff',' opacity=".25"');
  s+=R(300,176,500,150,'#5b7fa6');for(i=0;i<4;i++)s+=R(300,206+i*34,500,6,'#476a90');s+=G(P+'crowd','',crowdDots(312,800,188,318,22,7,CROWD_COLS));
  s+=R(0,326,W,40,'#1e5bd8');for(i=0;i<2;i++)s+=Tx(350+i*122,353,['SPLASH!','DIVE IN!'][i],18,'#ffffff',null,' font-weight="700"');s+=R(0,366,W,30,'#dfeaf0');
  /* pool, cut away */
  s+=R(262,DW,W-262,H-DW,'url(#'+P+'p)');for(i=0;i<7;i++)s+=Ln('M'+(320+i*72)+' '+(DW+6)+' V520','#ffffff',1.5,' opacity=".18"');for(i=0;i<3;i++)s+=Ln('M262 '+(DW+38+i*36)+' H800','#ffffff',1.5,' opacity=".18"');
  s+=Pa('M0 '+(DW-10)+' H270 V520 H0Z','#cfdde6',st('#8aa4b5',4))+R(0,DW-10,270,12,'#ffffff');for(i=0;i<5;i++)s+=R(12+i*52,DW+20,42,22,'#b7cbd8',' rx="3"');
  /* tower, stairs and the board */
  s+=R(26,DY+16,34,DW-DY-26,'#5e7f9b',st('#33536d',4))+R(120,DY+16,20,DW-DY-26,'#5e7f9b',st('#33536d',4));for(i=0;i<6;i++)s+=Ln('M60 '+(DY+44+i*30)+' H120','#33536d',5);
  s+=R(0,DY+4,262,16,'#e8f0f5',' rx="4"'+st('#33536d',4))+R(150,DY+4,108,7,'#1e88e5')+Ln('M4 '+(DY-44)+' H120 M4 '+(DY-22)+' H120 M20 '+(DY+4)+' V'+(DY-46)+' M70 '+(DY+4)+' V'+(DY-46)+' M118 '+(DY+4)+' V'+(DY-46),'#8aa4b5',4);
  /* three judges with score cards */
  for(i=0;i<3;i++){x=560+i*84;s+=G('','translate('+x+' 384)',R(-17,-44,34,40,['#1b2838','#7b1fa2','#00695c'][i],' rx="10"')+C(0,-56,13,['#d9a066','#f8d5b8','#6b4226'][i])+Pa('M-13 -58 Q-12 -72 0 -71 Q12 -72 13 -58 Q4 -64 -13 -58Z',['#d9d9d9','#5a3a1a','#1b1b1b'][i])+C(-4,-55,1.7,'#1b1b1b')+C(4,-55,1.7,'#1b1b1b')+R(-30,-20,60,20,'#ffffff',' rx="3"'+st('#33536d',2.5)));
   s+=G(P+'j'+i,'translate('+x+' 330)',R(-29,-22,58,40,'#ffd23f',' rx="6"'+st('#1b2838',3.5))+'<text id="'+P+'jt'+i+'" x="0" y="9" text-anchor="middle" font-size="27" font-weight="700" fill="#1b2838" font-family="Fredoka,Arial"></text>',' visibility="hidden"');}
  s+=rig(P,'dv',{skin:k.skin,hair:k.hair,hat:'swim',hatc:k.shirt,shirt:k.skin,shirt2:'none',shorts:k.shorts==='#ffffff'?'#1e2a44':k.shorts,sleeve:k.skin,boots:k.skin,ol:'#24364f'},divStand());
  /* water over the diver, with ripples on top */
  s+=R(270,DW,W-270,H-DW,'#1ba0d8',' opacity=".45"')+G(P+'rip','',Pa('M250 '+(DW+4)+(function(){var o='';for(var j=0;j<20;j++)o+=' q15 '+(j%2?7:-7)+' 30 0';return o;})()+' V'+(DW+10)+' H250Z','#ffffff',' opacity=".75"'));
  s+=G(P+'bub','translate(0 0)',(function(){var o='';for(var j=0;j<16;j++)o+=C(-26+rnd()*52,rnd()*76,2+rnd()*5,'#ffffff',' opacity=".7"');return o;})(),' visibility="hidden"');
  s+=G(P+'sp','',(function(){var o='';for(var j=0;j<26;j++)o+=El(0,0,3+rnd()*4,5+rnd()*7,j%3?'#e6f7ff':'#8fdcf8');return o;})(),' visibility="hidden"');
  s+=Pa('M0 '+(DW-10)+' H270 V'+(DW+2)+' H0Z','#ffffff');
  s+=divHud(gs);return s+banner(P,'navy');},
 idle:function(P,f){var a=el(P,'dv'),r=el(P,'rip');if(!a)return false;r.setAttribute('transform','translate('+n1(Math.sin(f/26)*12)+' '+n1(Math.sin(f/17)*1.5)+')');if(!a._busy){var b=Math.sin(f/18);rigSet(P,'dv',divStand({a1:4+b*5,a2:-4-b*5,h:b*3}));}return true;},
 play:function(P,ok,gb){var L=gb.last,a=el(P,'dv'),sp=el(P,'sp'),bub=el(P,'bub'),d=L.dive,shp=d[2],turns=d[1],i;a._busy=true;
  var xe=ok?452:470,st0=divStand(),G0=DY+2,back=turns<0;
  function splash(n){show(sp,true);var c=sp.childNodes,v=[],i;srand(gb.count*5+1);for(i=0;i<c.length;i++)v.push([(rnd()-.5)*n*150,(.4+rnd()*.6)*n*150]);tick(ok?560:820,function(p){for(var i=0;i<c.length;i++)c[i].setAttribute('transform','translate('+n1(xe+v[i][0]*p)+' '+n1(DW-v[i][1]*4*p*(1-p)*.8)+') scale('+n3(n>.6?1.3:.8)+')');sp.setAttribute('opacity',n3(p<.7?1:(1-p)/.3));},function(){show(sp,false);});}
  function marks(){for(var i=0;i<3;i++)(function(i){later(i*90,function(){var g=el(P,'j'+i),t=el(P,'jt'+i);if(!g)return;t.textContent=mk1(L.m[i]);show(g,true);kf(g,[[0,{x:560+i*84,y:352}],[160,{x:560+i*84,y:306,e:'out'}]]);});})(i);}
  /* bend, swing the arms and spring */
  if(back)st0=divStand({m:-1});
  kfRig(P,'dv',[[0,st0],[170,mixPose(rigGround({x:236,s:.82,r:10,l1:34,k1:62,l2:34,k2:62,a1:-50,e1:0,a2:-56,e2:0,b:6,h:-6,p:0,m:back?-1:1},G0),{},0)],[330,mixPose(rigGround({x:back?246:242,s:.82,r:back?-6:8,l1:0,k1:0,l2:0,k2:0,a1:172,e1:0,a2:168,e2:0,b:0,h:0,p:1,m:back?-1:1},G0,8),{},0)]],function(){
   var m=back?-1:1,x0=back?246:242,y0=rigGround({x:0,s:.82,r:0,l1:0,k1:0,l2:0,k2:0,p:1},G0,8).y,T=ok?760:680,up=ok?58+L.s*3:46,ye=DW-66,twist=shp==='twist';
   /* total rotation: in head first is half a turn (mod whole turns) */
   var R0=back?-6:8,R1;if(ok)R1=turns>0?180+360*(turns-(turns>=1?0:0)):turns<0?-180-360*(-turns-1):176;else R1={belly:92,back:-88,bomb:10,over:236}[shp];
   if(ok&&turns>=1)R1=180+360*(turns-(turns===1?0:1))*(turns===1?1:1);if(turns===3)R1=180+720;if(turns===2)R1=180+360;if(turns===1)R1=180+360*0+360;
   if(back&&ok)R1=-180-360*(turns===-2?1:0);
   var S={layout:{r:0,l1:0,k1:0,l2:0,k2:0,a1:175,e1:0,a2:172,e2:0,b:0,h:0,p:1},swan:{l1:-6,k1:0,l2:-6,k2:0,a1:92,e1:0,a2:-92,e2:0,b:-14,h:-10,p:1},pike:{l1:116,k1:0,l2:114,k2:0,a1:100,e1:0,a2:98,e2:0,b:28,h:10,p:1},tuck:{l1:128,k1:138,l2:126,k2:136,a1:62,e1:30,a2:60,e2:30,b:36,h:26,p:1},twist:{l1:0,k1:0,l2:0,k2:0,a1:120,e1:120,a2:110,e2:130,b:0,h:0,p:1},
     belly:{l1:-14,k1:30,l2:-24,k2:44,a1:120,e1:10,a2:70,e2:10,b:-12,h:-16,p:0},back:{l1:40,k1:20,l2:20,k2:40,a1:110,e1:20,a2:150,e2:20,b:10,h:10,p:0},bomb:{l1:110,k1:120,l2:104,k2:116,a1:60,e1:40,a2:56,e2:40,b:20,h:10,p:0},over:{l1:30,k1:30,l2:6,k2:20,a1:150,e1:20,a2:110,e2:20,b:10,h:0,p:1}}[shp],E=ok?{l1:0,k1:0,l2:0,k2:0,a1:178,e1:0,a2:176,e2:0,b:0,h:0,p:1}:S,A={l1:0,k1:0,l2:0,k2:0,a1:172,e1:0,a2:168,e2:0,b:0,h:0,p:1};
   function q(p){var v;if(p<.16)v=mixPose(A,S,p/.16);else if(p<(ok?.72:1))v=mixPose(S,S,0);else v=mixPose(S,E,Math.min(1,(p-.72)/.14));
    /* spin fastest while tucked, then open out and hold the line */
    var c=!ok?p:turns===0?p*p*(3-2*p):p<.08?p*.4:p>.84?1-(1-p)*.3:.032+(p-.08)/.76*(.952-.032);v.r=R0+(R1-R0)*c;v.m=twist&&p>.16&&p<.72?Math.cos((p-.16)/.56*Math.PI*4):m;if(Math.abs(v.m)<.12)v.m=v.m<0?-.12:.12;v.s=.82;v.x=x0+(xe-x0)*p;v.y=y0+(ye-y0)*p*p-up*4*p*(1-p)*(1-p*.2);return v;}
   tick(T,function(p){rigSet(P,'dv',q(p));},function(){
    ban(P,L.txt);marks();splash(ok?(L.s>=3?.32:.5):1.15);if(ok&&L.s>=3)cheer(P);endBan(P,gb,'TOTAL: '+gb.cur.total+' POINTS!',1200);
    var z=q(1),dx=ok?40:6;later(120,function(){show(bub,true);kf(bub,[[0,{x:xe+dx*.4,y:DW+24}],[900,{x:xe+dx,y:DW+2,e:'lin'}]],function(){show(bub,false);});});
    tick(240,function(p){var v=mixPose(z,{},0);v.x=xe+dx*.5*p;v.y=ye+(ok?150:64)*p*(ok?1:p*(2-p));rigSet(P,'dv',v);},function(){
     /* glide under water, then pop up smiling */
     var v=mixPose(z,{},0);v.r=ok?(back?-180:180):z.r%360;v.x=xe+dx*.5;v.y=ye+(ok?150:64);v.m=m;
     kfRig(P,'dv',[[0,v],[420,{x:xe+dx*1.6,y:DW+40,r:back&&ok?-20:ok?20:0,m:1,l1:20,k1:30,l2:-14,k2:30,a1:120,e1:20,a2:60,e2:20,b:0,h:0}],[700,{x:xe+dx*1.8,y:DW+26,r:0,l1:16,k1:40,l2:-10,k2:30,a1:ok?168:100,e1:ok?10:30,a2:ok?150:80,e2:ok?20:30}],[1000,{y:DW+30}]]);});});});}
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
TTS.info=function(id){var o=SP[id];return o?{id:id,n:o.n,head:o.head,st:o.st,race:!!o.race,rivals:o.rivals||0,game:!!o.game,len:o.len||0,speed:!!o.speed,keep:!!o.keep,pow:o.pow||null}:null;};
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
