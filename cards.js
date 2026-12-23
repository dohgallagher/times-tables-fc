/* Times Tables FC player cards: 48 sports players (a Rookie and a Star for each sport) and 12 times-table Legends.
   All characters are made up. ES5 only (old iPad). Exposes window.TTC. */
(function(){
var SKIN=['#f8d5b8','#f1c27d','#d9a066','#a86b3c','#6b4226'];
var HAIR=['#2b1a10','#5a3a1a','#a0612a','#e0b562','#c0392b','#111111','#d9d9d9'];
/* sport: [name, card colour, second colour] */
var SPC={football:['Football','#2e9d4a','#1b5e20'],cricket:['Cricket','#5aa0d8','#1f5f99'],tennis:['Tennis','#c96a3f','#7d3a1e'],archery:['Archery','#a8682f','#5c3a17'],
 hockey:['Hockey','#3d6fa8','#1d3b63'],golf:['Golf','#5cae4c','#2d6b25'],tabletennis:['Table tennis','#3ee6ff','#0b1730'],badminton:['Badminton','#2f5f9e','#17325a'],
 bowling:['Bowling','#7e57c2','#3e2a74'],amfootball:['Am. football','#d84315','#6d1f05'],skate:['Skateboarding','#ff7043','#5d1e8c'],slalom:['Slalom','#4fc3f7','#1d5c8a'],
 curling:['Curling','#4f86c1','#22364d'],skijump:['Ski jump','#9c27b0','#4a148c'],bobsleigh:['Bobsleigh','#7fa7c9','#2d4a6c'],javelin:['Javelin','#00897b','#004d40'],
 highjump:['High jump','#e53935','#7f0000'],f1:['F1','#e10600','#15151e'],sprint:['Sprint','#ef6c00','#7a2e00'],hurdles:['Hurdles','#2a7a69','#123d34'],swimming:['Swimming','#039be5','#01579b'],
 hoops:['Basketball','#f57c00','#7f2d00'],longjump:['Long jump','#c0a04a','#5d4513'],diving:['Diving','#26c6da','#00606b']};
/* [id, sport, first name, nickname, surname, rarity 1 Rookie / 2 Star, personality, speciality 1, speciality 2, look "skin hair style hat", shirt] */
var D=[
['fb1','football','Sam','Rocket','Okafor',1,'Always smiling, even in the rain.','Top-corner shots','Never gives up','3 0 buzz -','#e53935'],
['fb2','football','Lucia','The Wall','Fernandes',2,'Calm, brave and very loud!','Diving saves','Cheering the team on','1 0 pony -','#fdd835'],
['cr1','cricket','Arjun','Straight Bat','Patel',1,'Patient. Waits for the right ball.','Straight drives','Quick singles','2 5 short cap','#ffffff'],
['cr2','cricket','Grace','Big Hitter','Mbeki',2,'Loves it when the crowd roars.','Sixes','Brilliant catches','4 5 braids -','#ffffff'],
['te1','tennis','Theo','Topspin','Laurent',1,'Cheerful and bouncy.','Big serves','Chasing every ball','0 3 curly band','#ffffff'],
['te2','tennis','Mei','Ace','Tanaka',2,'Cool, calm and clever.','Drop shots','Aces','1 5 bun -','#f06292'],
['ar1','archery','Robin','Steady','Ashdown',1,'Quiet and careful.','Bullseyes','Deep breaths','0 4 short -','#6d4c41'],
['ar2','archery','Freya','Hawkeye','Lund',2,'Notices everything.','Long shots','Windy days','0 3 braids -','#2e7d32'],
['ho1','hockey','Kofi','Dribbler','Mensah',1,'Fast feet and fast thinking.','Dribbling','Reverse sticks','4 5 buzz -','#1e88e5'],
['ho2','hockey','Isla','Slap Shot','MacLeod',2,'Fearless!','Penalty corners','Top-corner goals','0 4 pony -','#1e88e5'],
['go1','golf','Hamish','Birdie','Grant',1,'Never in a hurry.','Long putts','Smiling in bunkers','0 6 short cap','#81c784'],
['go2','golf','Priya','Eagle','Sharma',2,'Plans every shot.','Long drives','Chip-ins','2 0 long cap','#ce93d8'],
['tt1','tabletennis','Leo','Ping','Chen',1,'Super speedy.','Fast rallies','Spin serves','1 5 spiky -','#e53935'],
['tt2','tabletennis','Zara','Pong','Haddad',2,'Bouncy and brilliant.','Smashes','Edge balls','2 0 long band','#ffb300'],
['bd1','badminton','Amir','Feather','Rahman',1,'Light as a feather on court.','Clever clears','Quick feet','2 5 short -','#ffffff'],
['bd2','badminton','Sofia','Smash','Rossi',2,'Jumps higher than anyone.','Jump smashes','Net shots','1 1 pony band','#e53935'],
['bo1','bowling','Barney','Spare','Jones',1,'Laughs at every wobble.','Spares','Lucky shoes','0 2 curly -','#26a69a'],
['bo2','bowling','Ruby','Strike','Daniels',2,'Loves a big crash of pins!','Strikes','Perfect frames','0 4 bun -','#ec407a'],
['af1','amfootball','Marcus','Boot','Williams',1,'Big, kind and calm.','Field goals','Long kicks','4 5 buzz -','#d84315'],
['af2','amfootball','Jada','Laces','Brooks',2,'Never misses practice.','55-yard kicks','Windy days','3 5 afro -','#1e88e5'],
['sk1','skate','Kai','Ollie','Nakamura',1,'Tries every trick twice.','Ollies','Getting back up','1 5 spiky beanie','#ffd23f'],
['sk2','skate','Billie','Kickflip','Moreau',2,'Creative and cool.','Kickflips','360 flips','0 4 short -','#7e57c2'],
['sl1','slalom','Elsa','Gate','Berg',1,'Loves cold mornings.','Tight turns','Fresh snow','0 3 long beanie','#e53935'],
['sl2','slalom','Luca','Zig-Zag','Bianchi',2,'Quick as a flash.','Fast gates','Never misses a gate','1 1 short helmet','#1e88e5'],
['cu1','curling','Morag','Sweeper','Campbell',1,'Works hard for the team.','Fast sweeping','Cheering','0 4 bun -','#e53935'],
['cu2','curling','Ollie','Button','Fraser',2,'Calm as ice.','Hitting the button','Gentle throws','0 2 short beanie','#1e2a44'],
['sj1','skijump','Nils','Flyer','Johansson',1,'Brave and bright.','Long flights','Soft landings','0 3 short helmet','#ffd23f'],
['sj2','skijump','Anja','Eagle Wings','Novak',2,'Loves being high up.','Big jumps','Perfect landings','0 1 pony helmet','#e91e63'],
['bs1','bobsleigh','Dev','Push','Kapoor',1,'Strong and speedy.','Fast starts','Team spirit','2 5 short helmet','#e53935'],
['bs2','bobsleigh','Tilly','Ice Line','Morgan',2,'Knows every bend.','Hairpins','Perfect lines','0 2 long helmet','#1e88e5'],
['jv1','javelin','Tom','Spear','Okoro',1,'Loves a long run-up.','Long throws','Big shouts','4 5 buzz -','#43a047'],
['jv2','javelin','Hana','Rocket Arm','Kowalski',2,'Strong and smiley.','80-metre throws','Never fouls','0 3 pony -','#e53935'],
['hj1','highjump','Ella','Spring','Walsh',1,'Bouncy all day long.','Springy jumps','Third tries','0 4 curly -','#ffb300'],
['hj2','highjump','Jonah','Sky','Adeyemi',2,'Dreams big.','Higher and higher','Flop jumps','4 5 afro -','#1e88e5'],
['f11','f1','Max','Pit Stop','Hartley',1,'Loves engines and gadgets.','Fast pit stops','Overtaking','0 1 short helmet','#e10600'],
['f12','f1','Aria','Pole','Vega',2,'Cool under pressure.','Pole position','Fastest laps','2 0 long helmet','#00a19c'],
['sp1','sprint','Josh','Lightning','Reid',1,'Bursting with energy.','Fast starts','Big finishes','3 5 short -','#ffd23f'],
['sp2','sprint','Amara','Flash','Diallo',2,'The fastest smile on the track.','100 metres','Dipping at the line','4 5 braids -','#43a047'],
['hu1','hurdles','Finn','Hop','O\'Brien',1,'Never trips twice.','Clean jumps','Keeping the rhythm','0 4 spiky -','#ff8a65'],
['hu2','hurdles','Layla','Leap','Hassan',2,'Graceful and fast.','Smooth hurdles','Strong finishes','2 0 bun -','#7e57c2'],
['sw1','swimming','Noah','Splash','Evans',1,'Happiest in the water.','Big kicks','Tumble turns','1 2 short swim','#1e88e5'],
['sw2','swimming','Maya','Dolphin','Silva',2,'Calm and super quick.','Butterfly','Racing dives','3 0 long swim','#e53935'],
['bk1','hoops','Tyrell','Bounce','Greene',1,'Always bouncing something.','Dribbling','Free throws','4 5 buzz band','#f57c00'],
['bk2','hoops','Nia','Skyhook','Coleman',2,'Sees the pass before anyone else.','Three-pointers','Slam dunks','3 5 afro -','#7e57c2'],
['lj1','longjump','Owen','Leapfrog','Pritchard',1,'Loves sandpits. Always has.','Fast run-ups','Big landings','0 2 spiky -','#43a047'],
['lj2','longjump','Zuri','Kangaroo','Kamau',2,'Quiet, then WHOOSH!','8-metre jumps','Hitting the board','4 5 bun -','#fdd835'],
['dv1','diving','Alfie','Cannonball','Shaw',1,'Loves a splash a bit too much.','Pike dives','Being brave','0 4 short swim','#e53935'],
['dv2','diving','Lin','Ripple','Zhao',2,'Calm at the very top.','Triple somersaults','Tiny splashes','1 5 bun swim','#00897b']];
/* Legends: one for each times table, won by reaching level 5 (Tricky) on that table */
var LG=[
[1,'Captain','One','Any number times 1 stays the same.','2 1 short cap'],
[2,'Double','Dan','Times 2 means double it.','0 3 curly -'],
[3,'Trio','Tess','Count in 3s: 3, 6, 9, 12, 15.','3 0 braids -'],
[4,'Quad','Quinn','Times 4 is double, then double again.','1 5 spiky -'],
[5,'High-Five','Hattie','Times 5 answers end in 5 or 0.','0 4 pony -'],
[6,'Hex','Harper','Times 6 is times 3, then double.','2 2 bun -'],
[7,'Lucky Seven','Sid','7 times 8 is 56. Say 5, 6, 7, 8!','4 6 short -'],
[8,'Octo','Olive','Times 8 is double, double, double.','0 1 long -'],
[9,'Nina','Nines','The digits of a times 9 answer add up to 9.','1 0 bun band'],
[10,'Ten-Toes','Tariq','Times 10: every digit moves up a place.','3 5 buzz -'],
[11,'Eleven','Eli','11 times 4 is 44. Up to 9, the digit repeats!','0 2 curly -'],
[12,'Dozen','Daisy','Times 12 is times 10 plus times 2.','2 3 long -']];
var ORDER=['football','cricket','tennis','archery','hockey','golf','tabletennis','badminton','bowling','amfootball','skate','slalom','curling','skijump','bobsleigh','javelin','highjump','f1','sprint','hurdles','swimming','hoops','longjump','diving'];
var C={},LIST=[];
D.forEach(function(d){var sp=SPC[d[1]],c={id:d[0],sp:d[1],spn:sp[0],first:d[2],nick:d[3],last:d[4],r:d[5],pers:d[6],spec:[d[7],d[8]],look:d[9],shirt:d[10],col:sp[1],col2:sp[2]};
 c.name=c.first+' "'+c.nick+'" '+c.last;var sn=d[1]==='amfootball'?'American football':sp[0].toLowerCase(),race=d[1]==='f1'||d[1]==='sprint'||d[1]==='hurdles'||d[1]==='swimming';
 c.how=c.r===1?'Get full marks in a '+sn+(race?' race':' game'):'Get full marks 3 times in '+sn;C[c.id]=c;});
LG.forEach(function(l){var c={id:'lg'+l[0],sp:'legend',spn:'Times tables',t:l[0],first:l[1],nick:'×'+l[0]+' Legend',last:l[2],r:3,pers:'Coach of the '+l[0]+' times table.',spec:[l[3]],tip:l[3],look:l[4],shirt:'#ffd23f',col:'#ffb300',col2:'#6a1b9a'};
 c.name=l[1]+' '+l[2];c.how='Get the '+l[0]+' times table to level 5';C[c.id]=c;});
for(var i=1;i<=12;i++)LIST.push('lg'+i);
ORDER.forEach(function(sp){D.forEach(function(d){if(d[1]===sp)LIST.push(d[0]);});});

function n1(v){return Math.round(v*10)/10;}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function shade(h,f){var n=parseInt(h.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255;function m(x){return Math.max(0,Math.min(255,Math.round(f<0?x*(1+f):x+(255-x)*f)));}
 return '#'+((1<<24)+(m(r)<<16)+(m(g)<<8)+m(b)).toString(16).slice(1);}
var K=' stroke="#17301f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

/* hair behind the head, and in front of it */
function hairBack(st,h){if(st==='long')return '<path d="M44 70 Q42 128 56 132 L104 132 Q118 128 116 70 Z" fill="'+h+'"'+K+'/>';
 if(st==='braids')return '<path d="M48 80 Q44 118 50 134" fill="none" stroke="'+h+'" stroke-width="11" stroke-linecap="round"/><path d="M112 80 Q116 118 110 134" fill="none" stroke="'+h+'" stroke-width="11" stroke-linecap="round"/>';
 if(st==='pony')return '<path d="M104 54 Q132 58 126 98 Q122 112 112 116 Q122 94 110 70 Z" fill="'+h+'"'+K+'/>';
 if(st==='afro')return '<circle cx="80" cy="66" r="44" fill="'+h+'"'+K+'/>';
 if(st==='bun')return '<circle cx="80" cy="30" r="14" fill="'+h+'"'+K+'/>';
 return '';}
function hairFront(st,h){
 if(st==='buzz')return '<path d="M51 70 Q52 42 80 40 Q108 42 109 70 Q100 56 80 55 Q60 56 51 70 Z" fill="'+h+'" opacity=".9"/>';
 if(st==='short')return '<path d="M49 74 Q46 38 80 36 Q116 38 111 74 Q106 58 96 54 Q84 62 62 56 Q54 62 49 74 Z" fill="'+h+'"'+K+'/>';
 if(st==='spiky')return '<path d="M48 72 L50 46 L60 52 L64 34 L74 46 L82 30 L90 46 L100 34 L102 52 L112 48 L112 72 Q106 58 80 56 Q56 58 48 72 Z" fill="'+h+'"'+K+'/>';
 if(st==='curly'){var s='',a=[[54,52],[64,42],[78,38],[92,40],[104,48],[110,60],[50,64]];a.forEach(function(p){s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="11" fill="'+h+'"'+K+'/>';});return s;}
 if(st==='afro')return '<path d="M48 70 Q50 50 80 50 Q110 50 112 70 Q100 60 80 60 Q60 60 48 70 Z" fill="'+h+'"/>';
 /* long, pony, bun, braids: smooth top with a parting */
 return '<path d="M48 76 Q44 38 80 36 Q116 38 112 76 Q108 54 84 50 Q80 60 58 60 Q50 66 48 76 Z" fill="'+h+'"'+K+'/>';}
function hat(t,c,col){
 if(t==='cap')return '<path d="M48 62 Q48 34 80 34 Q112 34 112 62 Z" fill="'+c+'"'+K+'/><path d="M100 60 Q124 58 132 66 Q116 70 100 66 Z" fill="'+shade(c,-0.25)+'"'+K+'/>';
 if(t==='band')return '<rect x="48" y="50" width="64" height="11" rx="5" fill="#ffffff"'+K+'/><rect x="52" y="53" width="56" height="4" fill="'+col+'"/>';
 if(t==='beanie')return '<path d="M47 64 Q46 28 80 28 Q114 28 113 64 Z" fill="'+c+'"'+K+'/><rect x="45" y="56" width="70" height="12" rx="5" fill="'+shade(c,-0.25)+'"'+K+'/><circle cx="80" cy="24" r="8" fill="#ffffff"'+K+'/>';
 if(t==='helmet')return '<path d="M44 72 Q42 28 80 28 Q118 28 116 72 L104 72 Q104 58 80 56 Q56 58 56 72 Z" fill="'+c+'"'+K+'/><path d="M54 44 Q80 34 106 44" fill="none" stroke="#ffffff" stroke-width="5" opacity=".6"/>';
 if(t==='swim')return '<path d="M46 70 Q44 32 80 32 Q116 32 114 70 Q104 58 80 58 Q56 58 46 70 Z" fill="'+c+'"'+K+'/><rect x="54" y="60" width="22" height="12" rx="6" fill="#80deea"'+K+'/><rect x="84" y="60" width="22" height="12" rx="6" fill="#80deea"'+K+'/><path d="M76 66 H84" stroke="#17301f" stroke-width="3"/>';
 return '';}
/* a small badge in the corner that says which sport */
function prop(sp){var o='<g transform="translate(130 140)"><circle r="20" fill="#ffffff"'+K+'/>';
 var p={football:'<circle r="11" fill="#fff" stroke="#17301f" stroke-width="2.5"/><path d="M0 -5 L5 -1 L3 5 L-3 5 L-5 -1 Z" fill="#17301f"/>',
  cricket:'<path d="M-9 9 L6 -6" stroke="#c58b4a" stroke-width="7" stroke-linecap="round"/><path d="M6 -6 L10 -10" stroke="#17301f" stroke-width="3"/><circle cx="-8" cy="-6" r="5" fill="#c62828"/>',
  tennis:'<circle r="10" fill="#dce775" stroke="#17301f" stroke-width="2"/><path d="M-8 -6 Q0 0 -8 6 M8 -6 Q0 0 8 6" fill="none" stroke="#fff" stroke-width="2"/>',
  archery:'<circle r="13" fill="#ffd23f" stroke="#17301f" stroke-width="2"/><circle r="8" fill="#e53935"/><circle r="3" fill="#ffd23f"/>',
  hockey:'<path d="M-4 -12 L-2 6 Q-2 11 6 10" fill="none" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/><circle cx="8" cy="2" r="4" fill="#fff" stroke="#17301f" stroke-width="2"/>',
  golf:'<path d="M-6 12 V-12 L8 -7 L-6 -2" fill="#e53935" stroke="#17301f" stroke-width="2"/><circle cx="6" cy="8" r="4" fill="#fff" stroke="#17301f" stroke-width="2"/>',
  tabletennis:'<circle cx="-2" cy="-3" r="9" fill="#e53935" stroke="#17301f" stroke-width="2"/><path d="M3 4 L8 11" stroke="#8d6e63" stroke-width="4" stroke-linecap="round"/><circle cx="9" cy="-8" r="3" fill="#fff" stroke="#17301f" stroke-width="1.5"/>',
  badminton:'<path d="M0 6 L-7 -10 L7 -10 Z" fill="#fff" stroke="#17301f" stroke-width="2"/><circle cy="8" r="4" fill="#ffd23f" stroke="#17301f" stroke-width="2"/>',
  bowling:'<path d="M0 -13 Q5 -13 4 -5 Q9 4 5 13 H-5 Q-9 4 -4 -5 Q-5 -13 0 -13 Z" fill="#fff" stroke="#17301f" stroke-width="2"/><path d="M-4 -5 H4" stroke="#e53935" stroke-width="3"/>',
  amfootball:'<ellipse rx="13" ry="8" fill="#8d4a1f" stroke="#17301f" stroke-width="2" transform="rotate(-25)"/><path d="M-4 -2 L4 2 M-2 -4 L-4 0 M2 -1 L0 3" stroke="#fff" stroke-width="1.5" transform="rotate(-25)"/>',
  skate:'<rect x="-14" y="-3" width="28" height="6" rx="3" fill="#ff7043" stroke="#17301f" stroke-width="2"/><circle cx="-8" cy="6" r="3" fill="#17301f"/><circle cx="8" cy="6" r="3" fill="#17301f"/>',
  slalom:'<rect x="-10" y="-12" width="4" height="24" fill="#e53935"/><rect x="6" y="-12" width="4" height="24" fill="#e53935"/><rect x="-6" y="-11" width="12" height="9" fill="#e53935"/>',
  curling:'<ellipse cy="4" rx="12" ry="7" fill="#9aa3ab" stroke="#17301f" stroke-width="2"/><path d="M-4 -2 V-7 H8" fill="none" stroke="#e53935" stroke-width="3"/>',
  skijump:'<path d="M-13 10 L13 -8 M-9 13 L15 -4" stroke="#17301f" stroke-width="3" stroke-linecap="round"/>',
  bobsleigh:'<path d="M-13 4 Q-13 -8 0 -8 Q13 -8 13 4 Z" fill="#e53935" stroke="#17301f" stroke-width="2"/><path d="M-11 9 H11" stroke="#17301f" stroke-width="3"/>',
  javelin:'<path d="M-13 11 L13 -11" stroke="#17301f" stroke-width="3" stroke-linecap="round"/><rect x="-3" y="-3" width="6" height="6" fill="#e53935" transform="rotate(-40)"/>',
  highjump:'<path d="M-12 12 V-6 M12 12 V-6" stroke="#17301f" stroke-width="3"/><path d="M-13 -4 H13" stroke="#e53935" stroke-width="4"/>',
  f1:'<path d="M-14 4 L-8 -3 H6 L14 4 Z" fill="#e10600" stroke="#17301f" stroke-width="2"/><circle cx="-8" cy="6" r="4" fill="#17301f"/><circle cx="8" cy="6" r="4" fill="#17301f"/>',
  sprint:'<path d="M-12 8 Q-4 8 0 0 L10 -8" fill="none" stroke="#17301f" stroke-width="3"/><path d="M-6 -6 L4 -6 M-10 0 L-2 0" stroke="#ef6c00" stroke-width="3" stroke-linecap="round"/>',
  hurdles:'<path d="M-10 12 V-4 M10 12 V-4" stroke="#17301f" stroke-width="3"/><rect x="-12" y="-8" width="24" height="6" fill="#fff" stroke="#17301f" stroke-width="2"/>',
  swimming:'<path d="M-14 2 Q-7 -4 0 2 Q7 8 14 2 M-14 9 Q-7 3 0 9 Q7 15 14 9" fill="none" stroke="#039be5" stroke-width="3"/><circle cx="-2" cy="-8" r="4" fill="#ffd23f" stroke="#17301f" stroke-width="1.5"/>',
  hoops:'<circle r="12" fill="#f2803a" stroke="#17301f" stroke-width="2"/><path d="M-12 0 H12 M0 -12 V12 M-8 -9 Q-1 0 -8 9 M8 -9 Q1 0 8 9" fill="none" stroke="#17301f" stroke-width="1.6"/>',
  longjump:'<path d="M-14 10 H14" stroke="#e0bf79" stroke-width="6"/><path d="M-12 2 Q0 -16 11 1" fill="none" stroke="#17301f" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M5 0 L12 4 L13 -5" fill="none" stroke="#e53935" stroke-width="3" stroke-linecap="round"/>',
  diving:'<path d="M-14 -8 H-3" stroke="#17301f" stroke-width="4"/><path d="M0 -10 Q8 -10 7 2" fill="none" stroke="#e53935" stroke-width="3" stroke-linecap="round"/><path d="M-14 9 Q-7 3 0 9 Q7 15 14 9" fill="none" stroke="#039be5" stroke-width="3"/>',
  legend:'<path d="M0 -12 L3.5 -4 L12 -4 L5 2 L8 11 L0 5 L-8 11 L-5 2 L-12 -4 L-3.5 -4 Z" fill="#ffd23f" stroke="#17301f" stroke-width="2"/>'};
 return o+(p[sp]||'')+'</g>';}
/* the card picture: a 160 x 170 portrait */
function art(id,w,locked){var c=C[id];if(!c)return '';var L=c.look.split(' '),sk=SKIN[+L[0]],hr=HAIR[+L[1]],st=L[2],ht=L[3],uid='c'+id+Math.floor(Math.random()*1e6);
 var s='<svg width="'+w+'" height="'+n1(w*170/160)+'" viewBox="0 0 160 170" aria-hidden="true"><defs><radialGradient id="'+uid+'" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="'+shade(c.col,0.35)+'"/><stop offset="1" stop-color="'+c.col+'"/></radialGradient></defs>';
 s+='<rect width="160" height="170" fill="url(#'+uid+')"/>';
 for(var i=0;i<6;i++)s+='<path d="M'+(i*40-60)+' 170 L'+(i*40+40)+' 0" stroke="#ffffff" stroke-width="10" opacity=".08"/>';
 if(locked){s+='<g opacity=".9"><circle cx="80" cy="74" r="32" fill="'+shade(c.col,-0.45)+'"/><path d="M26 170 Q28 120 80 116 Q132 120 134 170 Z" fill="'+shade(c.col,-0.45)+'"/></g><text x="80" y="88" text-anchor="middle" font-size="40" font-weight="700" fill="#ffffff" font-family="Fredoka,Arial">?</text>';return s+'</svg>';}
 s+=hairBack(st,hr);
 /* shoulders and shirt */
 s+='<path d="M24 172 Q26 122 80 116 Q134 122 136 172 Z" fill="'+c.shirt+'"'+K+'/>';
 s+='<path d="M68 116 L80 132 L92 116" fill="none"'+K+'/>';
 if(c.r===3)s+='<path d="M60 124 Q80 150 100 124" fill="none" stroke="#17301f" stroke-width="2"/><circle cx="80" cy="150" r="8" fill="#bdbdbd"'+K+'/><text x="28" y="160" font-size="20" font-weight="700" fill="#6a1b9a" font-family="Fredoka,Arial">×'+c.t+'</text>';
 else s+='<text x="66" y="158" text-anchor="middle" font-size="14" font-weight="700" fill="'+shade(c.shirt,-0.55)+'" font-family="Fredoka,Arial" opacity=".8">'+esc(c.first.toUpperCase().slice(0,7))+'</text>';
 /* neck, ears, head */
 s+='<rect x="70" y="100" width="20" height="20" fill="'+shade(sk,-0.12)+'"/>';
 s+='<circle cx="49" cy="78" r="7" fill="'+sk+'"'+K+'/><circle cx="111" cy="78" r="7" fill="'+sk+'"'+K+'/>';
 s+='<ellipse cx="80" cy="74" rx="31" ry="34" fill="'+sk+'"'+K+'/>';
 s+=hairFront(st,hr);
 /* face */
 s+='<ellipse cx="68" cy="78" rx="4" ry="5" fill="#17301f"/><ellipse cx="92" cy="78" rx="4" ry="5" fill="#17301f"/><circle cx="69.5" cy="76" r="1.5" fill="#fff"/><circle cx="93.5" cy="76" r="1.5" fill="#fff"/>';
 s+='<circle cx="62" cy="90" r="5" fill="#ff8a80" opacity=".45"/><circle cx="98" cy="90" r="5" fill="#ff8a80" opacity=".45"/>';
 s+=(c.r===2?'<path d="M68 92 Q80 106 92 92 Z" fill="#ffffff" stroke="#17301f" stroke-width="2.5" stroke-linejoin="round"/>':'<path d="M70 93 Q80 101 90 93" fill="none" stroke="#17301f" stroke-width="3" stroke-linecap="round"/>');
 s+=hat(ht,ht==='helmet'||ht==='swim'?c.shirt==='#ffffff'?c.col:c.shirt:shade(c.col,0.1),c.col);
 if(c.r===3)s+='<path d="M56 34 L62 22 L72 30 L80 16 L88 30 L98 22 L104 34 Z" fill="#ffd23f"'+K+'/>';
 s+=prop(c.sp);
 return s+'</svg>';}
/* a whole card: mini (for the album) or big */
var RN=['','Rookie','Star','Legend'];
function card(id,big,locked,extra){var c=C[id];if(!c)return '';var w=big?240:130;
 var h='<div class="pcard r'+c.r+(big?' big':'')+(locked?' locked':'')+'" style="border-color:'+(c.r===3?'#6a1b9a':c.r===2?'#ffb300':'#b0bec5')+'">';
 h+='<div class="pc-top" style="background:'+c.col2+'">'+esc(locked?'?':c.spn)+'<span>'+RN[c.r]+'</span></div>'+art(id,w,locked);
 if(locked)return h+'<div class="pc-name">???</div><div class="pc-how">'+esc(c.how)+(extra?'<br><b>'+esc(extra)+'</b>':'')+'</div></div>';
 h+='<div class="pc-name">'+esc(c.r===3?c.name:c.first+' '+c.last)+'</div><div class="pc-nick">'+esc(c.r===3?c.nick:'"'+c.nick+'"')+'</div>';
 if(big){h+='<p class="pc-pers">'+esc(c.pers)+'</p><div class="pc-spec"><b>'+(c.r===3?'Top tip':'Specialities')+'</b>';c.spec.forEach(function(x){h+='<span>'+esc(x)+'</span>';});h+='</div>';}
 return h+'</div>';}
function speech(id){var c=C[id];if(!c)return '';return c.name.replace(/"/g,'')+'. '+(c.r===3?'Times table legend. '+c.tip:c.spn.replace('Am.','American')+' '+RN[c.r]+'. '+c.pers+' Specialities: '+c.spec.join(', and ')+'.');}
window.TTC={list:LIST,info:function(id){return C[id]||null;},art:art,card:card,speech:speech,sports:ORDER};
})();
