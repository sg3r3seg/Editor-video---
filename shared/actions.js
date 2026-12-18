/* Action animations (subscribe, like, follow, share, comment, WhatsApp/Discord/Telegram join, football, basketball, goal, live...)
   Ported from the Motion Clips website (sg3r3seg/motionclips-web-, try/actions.html). Pure drawing on a 720x720 virtual canvas. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ActionsLib = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return function createActions(x, getVal) {
    let img = null;
    const c = { width: 720, height: 720 };
    const $ = (id) => ({ value: getVal(id), checked: false, dataset: {} });
    const P={yt:{n:'יוטיוב',c:'#ff2d3d',c2:'#ff8a3d'},tt:{n:'טיקטוק',c:'#fe2c55',c2:'#25f4ee'},ig:{n:'אינסטגרם',c:'#d6249f',c2:'#fa7e1e'},jn:{n:'הצטרפות',c:'#5865f2',c2:'#8ea1ff'},sp:{n:'מיוחדים',c:'#ff2d7a',c2:'#ffd257'},fb:{n:'כדורגל ⚽',c:'#1fae52',c2:'#ffd257'},bb:{n:'כדורסל 🏀',c:'#ff7a18',c2:'#7b4dff'}};
const M={yt:['sub','end','member','like','share','comment'],tt:['follow','like','share','comment','combo'],ig:['follow','like','share','comment'],jn:['wach','wagr','dc','tg'],sp:['goal','live'],fb:['score','pen','hand','yellow','red'],bb:['bscore','three','free','travel','tech']};
const A={follow:['עוקב','עקבו','עוקבים ✓'],sub:['סאב','הירשמו','נרשמת ✓'],like:['לייק','לייק','אהבתי!'],share:['שיתוף','שתפו','שותף ✓'],comment:['תגובה','הגיבו','איזה סרטון! 🔥'],
wach:['ערוץ וואטסאפ','הצטרפו לערוץ','הצטרפת ✓','#1faf54'],wagr:['קבוצת וואטסאפ','הצטרפו לקבוצה','אתם בפנים ✓','#128c7e'],dc:['שרת דיסקורד','כנסו לשרת','ברוכים הבאים!','#5865f2'],combo:['קומבו'],end:['מסך סיום','הירשמו','הירשמו'],goal:['חגיגת יעד','הגענו ל…','תודה רבה!'],live:['עכשיו בלייב','עכשיו בלייב!','כנסו עכשיו'],score:['כמה כמה?','כמה כמה?','תוצאה'],pen:['פנדל','פנדל!','גול!'],hand:['יד','יד!','עבירה'],yellow:['כרטיס צהוב','כרטיס צהוב','אזהרה'],red:['כרטיס אדום','כרטיס אדום','הורחק!'],bscore:['כמה כמה?','כמה כמה?','תוצאה'],three:['שלשה','לשלוש…','שלשה!'],free:['זריקת עונשין','עונשין','נכנס!'],travel:['צעדים','סופרים…','צעדים!'],tech:['עבירה טכנית','שריקה!','עבירה טכנית'],member:['מועדון חברים','הצטרפות למועדון','ברוכים הבאים!'],tg:['טלגרם','הצטרפו בטלגרם','הצטרפת ✓','#229ed9']};
let p = 'yt', a = 'sub';
    function face(X,Y,r,l,z){if(img){x.save();x.beginPath();x.arc(X,Y,r,0,7);x.clip();const W=img.width,H=img.height,m=Math.min(W,H);if(Math.max(W,H)/m<1.2)x.drawImage(img,(W-m)/2,(H-m)/2,m,m,X-r,Y-r,2*r,2*r);else{x.fillStyle='#fff';x.fillRect(X-r,Y-r,2*r,2*r);const k=1.7*r/Math.hypot(W,H)*1.08;x.drawImage(img,X-W*k/2,Y-H*k/2,W*k,H*k)}x.restore()}else txt(l,X,Y+3,z)}
const cl=v=>Math.max(0,Math.min(1,v)),back=v=>{v=cl(v)-1;return Math.max(0,1+v*v*(2.7*v+1.7))};
function rr(X,Y,w,h,r,f){x.beginPath();x.roundRect(X,Y,w,h,r);x.fillStyle=f;x.fill()}
function txt(s,X,Y,z,f='#fff'){x.fillStyle=f;x.font=`800 ${z}px ${$('font').value}`;x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillText(s,X,Y)}
function icon(k,s,f){x.fillStyle=x.strokeStyle=f;x.lineWidth=s*.14;x.lineCap=x.lineJoin='round';x.beginPath();
if(k==='like'){x.moveTo(0,s*.8);x.bezierCurveTo(-s*1.5,-s*.1,-s*.6,-s*1.2,0,-s*.4);x.bezierCurveTo(s*.6,-s*1.2,s*1.5,-s*.1,0,s*.8);x.fill()}
else if(k==='follow'){x.arc(-s*.15,-s*.35,s*.38,0,7);x.fill();x.beginPath();x.arc(-s*.15,s*.75,s*.65,Math.PI,0);x.fill();x.beginPath();x.moveTo(s*.45,-s*.2);x.lineTo(s,-s*.2);x.moveTo(s*.72,-s*.47);x.lineTo(s*.72,s*.07);x.stroke()}
else if(k==='sub'){x.arc(0,-s*.1,s*.55,Math.PI,0);x.lineTo(s*.75,s*.45);x.lineTo(-s*.75,s*.45);x.closePath();x.fill();x.beginPath();x.arc(0,s*.68,s*.17,0,7);x.fill()}
else if(k==='share'){x.moveTo(s*.9,-s*.1);x.lineTo(s*.1,-s*.8);x.lineTo(s*.1,-s*.4);x.quadraticCurveTo(-s*.8,-s*.3,-s*.85,s*.7);x.quadraticCurveTo(-s*.4,s*.15,s*.1,s*.2);x.lineTo(s*.1,s*.6);x.closePath();x.fill()}
else{x.roundRect(-s*.85,-s*.7,s*1.7,s*1.2,s*.35);x.fill();x.beginPath();x.moveTo(-s*.35,s*.4);x.lineTo(-s*.55,s*.9);x.lineTo(s*.15,s*.45);x.fill()}}
const ease=v=>1-Math.pow(1-cl(v),3);
function dot(X,Y,r,f){if(r<=0)return;x.beginPath();x.arc(X,Y,r,0,7);x.fillStyle=f;x.fill()}
function ic(k,X,Y,s,f,rot=0){if(s<=0)return;x.save();x.translate(X,Y);x.rotate(rot);icon(k,s,f);x.restore()}
function pill(Y,w,s,bg,fg,sc=1){if(sc<=0)return;x.save();x.translate(360,Y);x.scale(sc,sc);rr(-w/2,-48,w,96,48,bg);txt(s,0,2,44,fg);x.restore()}
function join(t,d,q,y){pill(y,480,d>0?lbl(2):lbl(1),d>0?'#fff':q.c,d>0?'#111':'#fff',back((t-.3)/.5))}
const cursor=(X,Y)=>{x.save();x.translate(X,Y);x.beginPath();x.moveTo(0,0);x.lineTo(0,66);x.lineTo(17,51);x.lineTo(30,78);x.lineTo(44,71);x.lineTo(31,46);x.lineTo(54,44);x.closePath();x.fillStyle='#fff';x.fill();x.lineWidth=4;x.strokeStyle='#111';x.stroke();x.restore()};
const jsub=(done,unit,none)=>{const v=Math.min(999999999,Math.max(0,Math.floor(+$('mems').value)||0));return v?(v-(done?0:1)).toLocaleString('en-US')+' '+unit:none};
const subCount=(Y,t,done,at)=>{const v=Math.min(999999999,Math.max(0,Math.floor(+$('subs').value)||0));if(!v)return;const k=back((t-.2)/.45),pop=1+.22*Math.sin(cl((t-at)/.35)*Math.PI),fade=1-ease((t-2.65)/.3);if(!k)return;x.save();x.globalAlpha=fade;x.translate(360,Y);x.scale(k*pop,k*pop);rr(-210,-44,420,88,44,'#fff');txt((done?v:Math.round((v-1)*ease((t-.2)/.7))).toLocaleString('en-US')+' מנויים',0,2,42,done?'#e0152b':'#111');x.restore();if(done&&t<at+1){x.save();x.globalAlpha=cl(1-(t-at));x.direction='ltr';x.textAlign='center';x.textBaseline='middle';x.font='800 50px system-ui';x.fillStyle='#ffd257';x.fillText('+1',610,Y-55*ease(t-at));x.restore()}};
const jtx=(s,X,Y,sz,f)=>{x.save();x.direction='ltr';x.textAlign='left';x.textBaseline='middle';x.fillStyle=f;x.font=`800 ${sz}px ${$('font').value}`;x.fillText(s,X,Y,440);x.restore()};
const jav=(X,Y,r,n)=>{dot(X,Y,r,'#fff');if(img)face(X,Y,r*.93,'',1);else{dot(X,Y,r*.93,'#2b2d36');face(X,Y,r*.93,[...n][0]||'',r)}};
const jcard=(t,draw)=>{const k=back(t/.45);if(!k)return;x.save();x.translate(360,270+(1-ease(t/.45))*260);x.scale(k,k);x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=30;rr(-290,-290,580,580,40,'#111');x.shadowBlur=0;x.beginPath();x.roundRect(-290,-290,580,580,40);x.clip();draw();x.restore()};
const jbtn=(t,d,q,Y)=>{const k=back((t-.45)/.45),done=d>0,pr=1-.15*Math.sin(cl((t-.85)/.3)*Math.PI);if(k){x.save();x.translate(360,Y);x.scale(k*pr,k*pr);rr(-240,-48,480,96,48,done?'#fff':q.c);txt(done?lbl(2):lbl(1),0,2,40,done?'#111':'#fff');x.restore()}
 if(t>.55&&t<1.5){const m=ease((t-.55)/.3);cursor(600-180*m,Y+120-110*m)}
 if(d>0)for(let i=0;i<22;i++){const an=i*2.4,r=250*ease(d/.8),al=cl(1.4-d*1.3);x.save();x.globalAlpha=al;x.translate(360+Math.cos(an)*r*1.3,Y+Math.sin(an)*r*.55);x.rotate(an+d*8);rr(-9,-5,18,10,3,[q.c,'#ffd257','#fff'][i%3]);x.restore()}};
const teams=()=>({A:$('ta').value.trim()||'קבוצה א׳',B:$('tb').value.trim()||'קבוצה ב׳',a:Math.max(0,Math.min(999,Math.floor(+$('sa').value)||0)),b:Math.max(0,Math.min(999,Math.floor(+$('sb').value)||0))});
const fit=(s,X,Y,sz,f,w)=>{x.save();x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillStyle=f;x.font=`900 ${sz}px ${$('font').value}`;x.fillText(s,X,Y,w);x.restore()};
const pop=(t,at,len=.4)=>back((t-at)/len);
const at=(X,Y,sc,draw,rot=0)=>{if(sc<=0)return;x.save();x.translate(X,Y);x.rotate(rot);x.scale(sc,sc);draw();x.restore()};
const fball=(X,Y,r,rot)=>{if(r<=0)return;x.save();x.translate(X,Y);x.rotate(rot);dot(0,0,r,'#fff');x.beginPath();x.arc(0,0,r,0,7);x.clip();const pent=(a,b,k)=>{x.beginPath();for(let i=0;i<5;i++){const an=-1.57+i*1.2566;x.lineTo(a+Math.cos(an)*k,b+Math.sin(an)*k)}x.fillStyle='#15161c';x.fill()};pent(0,0,r*.36);for(let i=0;i<5;i++){const an=-1.57+i*1.2566;pent(Math.cos(an)*r*.95,Math.sin(an)*r*.95,r*.32)}x.restore()};
const bball=(X,Y,r,rot)=>{if(r<=0)return;x.save();x.translate(X,Y);x.rotate(rot);dot(0,0,r,'#ef7b22');x.strokeStyle='#3a1c06';x.lineWidth=r*.08;x.beginPath();x.arc(0,0,r,0,7);x.moveTo(-r,0);x.lineTo(r,0);x.moveTo(0,-r);x.lineTo(0,r);x.stroke();x.beginPath();x.arc(-r*1.25,0,r,-.75,.75);x.stroke();x.beginPath();x.arc(r*1.25,0,r,2.39,3.89);x.stroke();x.restore()};
const hoop=(X,Y,sw)=>{rr(X-130,Y-175,260,170,10,'rgba(255,255,255,.16)');x.strokeStyle='#fff';x.lineWidth=7;x.strokeRect(X-130,Y-175,260,170);x.strokeRect(X-48,Y-90,96,70);x.lineWidth=3;x.strokeStyle='rgba(255,255,255,.8)';for(let i=0;i<=6;i++){const a=X-72+i*24;x.beginPath();x.moveTo(a,Y);x.lineTo(X-42+i*14+Math.sin(i+sw*20)*sw*14,Y+95+sw*26);x.stroke();if(i<6){x.beginPath();x.moveTo(a,Y);x.lineTo(X-42+(i+1)*14,Y+95+sw*26);x.stroke()}}x.strokeStyle='#ff4d1f';x.lineWidth=13;x.beginPath();x.moveTo(X-78,Y);x.lineTo(X+78,Y);x.stroke()};
const card=(t,d,n,col,y2)=>{const u=ease((t-.25)/.45),out=1-ease((t-2.75)/.25);x.save();x.globalAlpha=out;
 for(let i=0;i<3;i++){const w=(t-.4-i*.16)/.6;if(w>0&&w<1){x.save();x.globalAlpha=out*(1-w);x.strokeStyle=col;x.lineWidth=10;x.beginPath();x.arc(360,300,140+w*260,0,7);x.stroke();x.restore()}}
 x.save();x.translate(360,720-420*u);x.rotate((1-u)*-.9+Math.sin(t*3)*.02*cl(d));rr(-52,120,104,520,50,'#1b1c22');rr(-52,120,104,60,16,'#ffd257');dot(0,112,62,'#e8b48c');
  x.save();x.scale(Math.max(.05,Math.abs(Math.cos((1-cl((t-.35)/.55))*Math.PI*2))),1);x.shadowColor=col;x.shadowBlur=45;rr(-115,-230,230,330,24,col);x.shadowBlur=0;rr(-95,-210,60,290,16,'rgba(255,255,255,.18)');x.restore();dot(-58,88,26,'#e8b48c');x.restore();
 at(360,560,pop(t,1),()=>{rr(-290,-52,580,104,20,'#fff');fit(n,0,3,58,'#111',540)});at(360,665,pop(t,1.3),()=>{rr(-200,-38,400,76,38,col);fit(y2,0,3,40,col==='#ffd21f'?'#111':'#fff',360)});x.restore()};
const igoal=on=>{const col=on?'#1fae52':'#8a8d96';x.strokeStyle=col;x.lineWidth=3;for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(i*19,-28);x.lineTo(i*19,30);x.stroke()}for(let j=-9;j<=11;j+=20){x.beginPath();x.moveTo(-40,j);x.lineTo(40,j);x.stroke()}x.lineWidth=9;x.lineJoin='round';x.beginPath();x.moveTo(-42,32);x.lineTo(-42,-30);x.lineTo(42,-30);x.lineTo(42,32);x.stroke();if(on)fball(14,6,13,0)};
const ihand=f=>{[[-27,-28,42],[-12,-40,54],[3,-43,57],[18,-34,48]].forEach(([a,b,h])=>rr(a,b,12,h,6,f));rr(-27,-2,57,42,16,f);x.save();x.translate(28,14);x.rotate(.75);rr(-6,-22,13,36,6,f);x.restore()};
const icard=(f,r)=>{x.save();x.rotate(r);rr(-28,-40,56,80,9,f);rr(-19,-31,12,62,5,'rgba(255,255,255,.3)');x.restore()};
const iwhistle=(f,t)=>{dot(-8,10,26,f);rr(-8,-16,52,24,8,f);dot(-8,10,9,'#fff');x.strokeStyle=f;x.lineWidth=6;x.beginPath();x.arc(-24,-18,9,0,7);x.stroke()};
const ihoop=(on,t)=>{const c=on?'#ff7a18':'#8a8d96';rr(-36,-40,72,46,6,'rgba(255,255,255,.12)');x.strokeStyle=c;x.lineWidth=6;x.strokeRect(-36,-40,72,46);x.beginPath();x.moveTo(-28,8);x.lineTo(28,8);x.stroke();x.lineWidth=3;for(let i=0;i<4;i++){x.beginPath();x.moveTo(-24+i*16,10);x.lineTo(-14+i*9,40);x.stroke()}if(on)bball(0,-10+((t*70)%56),15,t*6)};
const ishoes=(f,t)=>{[[-18,10,-.25],[18,-10,.2]].forEach(([X,Y,r],i)=>{x.save();x.translate(X,Y+(t?Math.sin(t*14+i*3.14)*7:0));x.rotate(r);rr(-13,-30,26,60,13,f);rr(-9,6,18,6,3,'#fff');x.restore()})};
const ipts=(s,on)=>{dot(0,0,42,on?'#ff7a18':'#8a8d96');x.save();x.direction='ltr';x.textAlign='center';x.textBaseline='middle';x.font=`900 42px ${$('font').value}`;x.fillStyle='#fff';x.fillText(s,0,3,70);x.restore()};
const pr=(t,w)=>1-.18*Math.sin(cl((t-w+.1)/.2)*Math.PI);
const barCursor=(t,xs)=>{if(t<=.3||t>=2.4)return;const at_=[[.3,560,640],[.7,xs[0],385],[1.2,xs[1],385],[1.7,xs[2],385],[2.4,680,620]];let i=0;while(i<3&&t>at_[i+1][0])i++;const u=ease((t-at_[i][0])/((at_[i+1][0]-at_[i][0])*.85));cursor(at_[i][1]+(at_[i+1][1]-at_[i][1])*u,at_[i][2]+(at_[i+1][2]-at_[i][2])*u)};
const barBase=(t,dark,draw)=>{const k=back(t/.4)*(1-ease((t-2.6)/.3));if(k<=0)return;x.save();x.translate(360,360);x.scale(k,k);x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=24;rr(-330,-70,660,140,22,dark?'#17181f':'#fff');x.shadowBlur=0;draw();x.restore()};
const tint=d=>custom?$('col').value:d,team=(i,d)=>$(i).dataset.set?$(i).value:d;
const sbar=(t,o)=>{o.col=custom?$('col').value:o.col;if(custom&&o.col.toLowerCase()==='#ffd21f')o.ink='#111';else if(custom)o.ink='#fff';const on1=t>.7,on2=t>1.2,on3=t>1.7;barBase(t,o.dark,()=>{
 x.save();x.translate(-245,0);x.scale(pr(t,.7),pr(t,.7));o.l(on1);x.restore();
 x.save();x.scale(pr(t,1.2),pr(t,1.2));rr(-160,-42,320,84,12,on2?o.col:(o.dark?'#2c2e38':'#e4e5e9'));fit(on2?o.a:o.b,0,3,42,on2?(o.ink||'#fff'):(o.dark?'#fff':'#333'),295);x.restore();
 x.save();x.translate(245,0);x.scale(pr(t,1.7),pr(t,1.7));o.r(on3);x.restore()});barCursor(t,[115,360,605])};
const scoreBar=(t,dark)=>{const m=teams(),on=t>1.2;barBase(t,dark,()=>{
 [[m.A,225,team('ca',dark?'#ff7a18':'#1fae52'),1.7],[m.B,-225,team('cb',dark?'#7b4dff':'#2563eb'),.7]].forEach(([nm,X,col,w])=>{x.save();x.translate(X,0);x.scale(pr(t,w),pr(t,w));rr(-92,-42,184,84,12,t>w?col:'#8a8d96');fit(nm,0,3,36,'#fff',168);x.restore()});
 x.save();x.scale(pr(t,1.2),pr(t,1.2));rr(-118,-46,236,92,12,on?'#111':(dark?'#2c2e38':'#e4e5e9'));if(on)fit(m.a+' : '+m.b,0,4,58,dark?'#ff9a2e':'#fff',215);else fit(lbl(1),0,3,36,dark?'#fff':'#333',215);x.restore()});barCursor(t,[135,360,585])};
const S={
score(t,d,q,c2,n){scoreBar(t,false)},
bscore(t,d,q,c2,n){scoreBar(t,true)},
pen(t,d,q,c2,n){sbar(t,{l:on=>fball(0,0,42,on?t*6:0),r:on=>igoal(on),b:lbl(1),a:lbl(2),col:'#1fae52'})},
hand(t,d,q,c2,n){sbar(t,{l:on=>ihand(on?'#e5142b':'#8a8d96'),r:on=>iwhistle(on?'#f4b400':'#8a8d96',t),b:lbl(1),a:lbl(2),col:'#e5142b'})},
yellow(t,d,q,c2,n){sbar(t,{l:on=>icard(on?'#ffd21f':'#8a8d96',on?-.2:0),r:on=>iwhistle(on?'#f4b400':'#8a8d96',t),b:lbl(1),a:n,col:'#ffd21f',ink:'#111'})},
red(t,d,q,c2,n){sbar(t,{l:on=>icard(on?'#e5142b':'#8a8d96',on?-.2:0),r:on=>iwhistle(on?'#e5142b':'#8a8d96',t),b:lbl(1),a:n,col:'#e5142b'})},
three(t,d,q,c2,n){sbar(t,{dark:true,l:on=>bball(0,0,42,on?t*6:0),r:on=>ipts(on?'+3':'3',on),b:lbl(1),a:lbl(2),col:'#ff7a18'})},
free(t,d,q,c2,n){sbar(t,{dark:true,l:on=>ihoop(on,t),r:on=>ipts(on?'+1':'1',on),b:lbl(1),a:lbl(2),col:'#7b4dff'})},
travel(t,d,q,c2,n){sbar(t,{dark:true,l:on=>ishoes(on?'#ff7a18':'#8a8d96',on?t:0),r:on=>iwhistle(on?'#f4b400':'#8a8d96',t),b:lbl(1),a:lbl(2),col:'#e5142b'})},
tech(t,d,q,c2,n){sbar(t,{dark:true,l:on=>ipts('T',on),r:on=>iwhistle(on?'#f4b400':'#8a8d96',t),b:lbl(1),a:lbl(2),col:'#e5142b'})},
goal(t,d,q,c2){const n=$('name').value,v=Math.max(1,Math.floor(+$('subs').value)||1000),txtV=v.toLocaleString('en-US'),out=1-ease((t-2.75)/.25);
 x.save();x.globalAlpha=out;x.save();x.translate(360,340);x.rotate(t*.35);x.globalAlpha=out*.14*cl(t*2);x.fillStyle=c2;for(let i=0;i<12;i++){x.rotate(.5236);x.beginPath();x.moveTo(0,0);x.lineTo(700,-70);x.lineTo(700,70);x.fill()}x.restore();
 const fw=[[140,130,.95],[590,180,1.3],[190,590,1.7],[560,560,2.05],[360,60,2.35]];fw.forEach(([X,Y,o],k)=>{const u=(t-o)/.7;if(u>0&&u<1)for(let i=0;i<22;i++){const an=i*.2856,r=150*ease(u)*(i%2?1:.65);x.save();x.globalAlpha=out*(1-u);dot(X+Math.cos(an)*r,Y+Math.sin(an)*r+90*u*u,8*(1-u*.5),[q.c,c2,'#fff','#7de3ff'][(i+k)%4]);x.restore()}});
 const k=back(t/.45);x.save();x.translate(360,170);x.scale(k,k);x.strokeStyle=c2;x.lineWidth=12;x.beginPath();x.arc(0,0,96,0,7);x.stroke();jav(0,0,86,n);x.restore();
 const digits=[...txtV],w=Math.min(92,600/digits.length),x0=360-w*digits.length/2;
 digits.forEach((ch,i)=>{const stop=.55+i*.12,u=back((t-.15-i*.05)/.35);if(!u)return;const rolling=t<stop&&ch!==',';x.save();x.translate(x0+w*i+w/2,385);x.scale(u,u);if(ch!==','){rr(-w/2+4,-78,w-8,156,18,'#fff')}txt(rolling?String(Math.floor(t*22+i*3)%10):ch,0,4,w*1.15,ch===','?'#fff':q.c);x.restore()});
 const s2=back((t-1.05)/.45);if(s2){x.save();x.translate(360,525);x.scale(s2,s2);txt('מנויים!',0,0,76,'#fff');x.restore()}
 const s3=back((t-1.45)/.45);if(s3){x.save();x.translate(360,630);x.scale(s3,s3);rr(-210,-46,420,92,46,c2);txt(lbl(2),0,2,44,'#1b1405');x.restore()}
 x.restore()},
live(t,d,q,c2){const n=$('name').value,done=d>0;
 for(let i=0;i<3;i++){const u=(t*.8+i/3)%1;x.save();x.globalAlpha=cl(t*2)*(1-u);x.strokeStyle=q.c;x.lineWidth=14*(1-u)+2;x.beginPath();x.arc(360,260,130+u*230,0,7);x.stroke();x.restore()}
 const k=back(t/.45);x.save();x.translate(360,260);x.scale(k*(1+.03*Math.sin(t*9)),k*(1+.03*Math.sin(t*9)));dot(0,0,142,q.c);jav(0,0,128,n);x.restore();
 const b=back((t-.3)/.4);if(b){x.save();x.translate(360,405);x.scale(b,b);rr(-105,-38,210,76,16,'#ff1f3d');dot(-58,0,13*(.7+.3*Math.abs(Math.sin(t*6))),'#fff');x.direction='ltr';txt('LIVE',22,3,46,'#fff');x.restore()}
 for(let i=0;i<21;i++){const h=14+Math.abs(Math.sin(t*7+i*1.7)*Math.sin(t*3+i*.6))*70*cl((t-.4)*3);rr(150+i*20,505-h/2,11,h,5,i%2?q.c:c2)}
 const a2=back((t-.55)/.4);if(a2){x.save();x.translate(360,580);x.scale(a2,a2);txt(n+' בלייב עכשיו',0,0,46,'#fff');x.restore()}
 jbtn(t,d,q,665)},
yt_sub(t,d,q,c2,n){subCount(215,t,t>1.2,1.2);const k=back(t/.4)*(1-ease((t-2.6)/.3)),liked=t>.7,subbed=t>1.2,rung=t>1.7,pr=w=>1-.18*Math.sin(cl((t-w+.1)/.2)*Math.PI);
 x.save();x.translate(360,360);x.scale(k,k);x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=24;rr(-330,-70,660,140,22,'#fff');x.shadowBlur=0;
 dot(-255,0,52,'#2b2d36');if(img){dot(-255,0,52,'#fff');face(-255,0,49,'',1);x.strokeStyle='#d6d8de';x.lineWidth=3;x.beginPath();x.arc(-255,0,51,0,7);x.stroke()}else face(-255,0,49,[...n][0]||'',52);
 x.save();x.translate(270,6);x.scale(pr(.7),pr(.7));const f=liked?'#1466d8':'#8a8d96';rr(-38,-4,20,42,4,f);rr(-12,-8,50,46,11,f);x.strokeStyle=f;x.lineWidth=18;x.lineCap='round';x.beginPath();x.moveTo(0,-6);x.lineTo(14,-38);x.stroke();x.restore();
 x.save();x.translate(-52,0);x.scale(pr(1.2),pr(1.2));rr(-138,-42,276,84,12,subbed?'#e4e5e9':q.c);txt(subbed?lbl(2):lbl(1),0,3,40,subbed?'#333':'#fff');x.restore();
 ic('sub',162,0,42*pr(1.7),rung?'#f4b400':'#8a8d96',rung?Math.sin((t-1.7)*26)*.4*cl(2.5-t):0);x.restore();
 if(t>.3&&t<2.4){const at=[[.3,560,640],[.7,630,385],[1.2,325,385],[1.7,522,385],[2.4,680,620]];let i=0;while(i<3&&t>at[i+1][0])i++;const u=ease((t-at[i][0])/((at[i+1][0]-at[i][0])*.85));
  cursor(at[i][1]+(at[i+1][1]-at[i][1])*u,at[i][2]+(at[i+1][2]-at[i][2])*u)}},
yt_end(t,d,q,c2,n){const W2=Math.min(c.width,1280)/2,grow=ease(t/.55),fade=1-ease((t-2.7)/.3);
 x.save();x.globalAlpha=fade;x.beginPath();x.arc(360,360,grow*900,0,7);x.clip();const g=x.createLinearGradient(0,0,0,720);g.addColorStop(0,'#2b1bff');g.addColorStop(1,'#7a4dff');x.fillStyle=g;x.fillRect(360-W2,-300,W2*2,1320);
 x.fillStyle='#fff';x.beginPath();x.moveTo(360-W2,1100);for(let X=360-W2;X<=360+W2;X+=14){const i=Math.round(X/14);x.lineTo(X,560+(X-360+W2)*.07-Math.abs(Math.sin(i*2.3+t*7)*Math.sin(i*.7))*46)}x.lineTo(360+W2,1100);x.fill();x.fillStyle='#4a4a52';x.beginPath();x.moveTo(360-W2,610);x.lineTo(360+W2,610+W2*.14);x.lineTo(360+W2,1100);x.lineTo(360-W2,1100);x.fill();
 const k=back((t-.35)/.45);if(k){x.save();x.translate(360,120);x.scale(k,k);txt(lbl(1),0,0,88);x.restore()}
 const w=Math.min(250,W2*.68),h=w*.58;x.strokeStyle='#fff';x.lineWidth=6;x.setLineDash([22,16]);x.lineDashOffset=-t*40;
 for(const i of[-1,1]){const u=back((t-.6-(i>0?.1:0))/.4);if(!u)continue;x.save();x.translate(360+i*(w/2+92),350);x.scale(u,u);x.strokeRect(-w/2,-h/2,w,h);x.restore()}
 x.beginPath();x.arc(360,350,Math.max(0,72*back((t-.8)/.4)),0,7);x.stroke();x.setLineDash([]);face(360,350,58*cl(back((t-.8)/.4)),[...n][0]||'',60);
 for(const o of[.9,2]){const u=(t-o)/.55;if(u>0&&u<1){x.strokeStyle='#ff6ad5';x.lineCap='round';x.lineWidth=18*Math.sin(u*3.14);for(const i of[0,3.14]){x.beginPath();x.ellipse(360,350,W2*.85,140,.12,i+u*4-1,i+u*4);x.stroke()}}}
 subCount(470,t,t>1.4,1.4);
 x.restore()},
yt_like(t,d,q,c2){const thumb=(X,Y,z,f)=>{x.save();x.translate(X,Y);x.scale(z,z);rr(-95,-10,48,105,10,f);rr(-35,-20,130,115,28,f);x.strokeStyle=f;x.lineWidth=44;x.lineCap='round';x.beginPath();x.moveTo(-5,0);x.lineTo(30,-82);x.stroke();x.restore()};
 const m=ease((t-.5)/.5);if(d<0)for(let i=0;i<8;i++){const an=i*.785+t*5,r=280*(1-m);thumb(360+Math.cos(an)*r,330+Math.sin(an)*r,.35*back((t-i*.04)/.3),i%2?q.c:'#fff')}
 else{for(let i=0;i<2;i++){const u=d*1.4-i*.2;if(u>0&&u<1){x.strokeStyle=i?c2:q.c;x.lineWidth=40*(1-u);x.beginPath();x.arc(360,330,80+u*330,0,7);x.stroke()}}
  const z=back(d/.4)*1.7;thumb(372,342,z,'rgba(0,0,0,.4)');thumb(360,330,z,q.c)}
 rr(110,570,500,22,11,'#2b2d36');rr(110,570,500*ease(t/1.6),22,11,q.c);txt(d>0?lbl(2):lbl(1),360,635,48)},
yt_share(t,d,q,c2,n){const k=back(t/.5),o=ease((t-.5)/.4),f=ease((t-1.1)/.6);
 x.save();x.translate(360,380);x.scale(k,k);rr(-220,-110,440,270,20,'#8f1620');
 const Y=-20-o*190-f*520;rr(-190,Y,380,210,18,'#fff');txt(n,0,Y+55,40,'#111');rr(-150,Y+100,300,56,28,'#e8eaf0');txt('🔗 youtu.be/…',0,Y+129,28,'#1a5fd0');
 x.fillStyle=q.c;x.beginPath();x.moveTo(-220,-110);x.lineTo(0,60);x.lineTo(220,-110);x.lineTo(220,140);x.quadraticCurveTo(220,160,200,160);x.lineTo(-200,160);x.quadraticCurveTo(-220,160,-220,140);x.fill();x.restore();
 if(f>0)for(let i=0;i<14;i++){const u=cl(f*1.3-i*.02);ic('share',360+Math.sin(i*4.1)*320*u,330-u*(120+i%5*70),20*(1-cl(d-.7)),i%2?c2:'#fff',-1.57+Math.sin(i*4.1))}
 pill(620,420,d>.4?lbl(2):lbl(1),d>.4?'#fff':q.c,d>.4?'#111':'#fff',back((t-.3)/.5))},
yt_comment(t,d,q,c2,n){const k=back(t/.5),msg=[...($('cm').value.trim()||A.comment[2])],m=Math.ceil(msg.length*cl((t-.35)/1.1)),sent=t>1.7;
 x.save();x.translate(360,230);x.scale(k,k);rr(-320,-120,640,240,24,'#fff');dot(250,-55,42,q.c);face(250,-55,42,[...n][0]||'',46);
 x.direction='rtl';x.textBaseline='middle';x.textAlign='right';x.fillStyle='#777';x.font=`700 30px ${$('font').value}`;x.fillText(n,190,-55);
 x.textAlign='center';x.fillStyle='#111';x.font=`800 44px ${$('font').value}`;x.fillText(msg.slice(0,m).join('')+(!sent&&Math.floor(t*4)%2?'|':''),0,30,580);
 rr(-290,75,580,6,3,q.c);x.restore();
 if(!sent)for(let i=0;i<27;i++){const r=Math.floor(i/9),hit=m<msg.length&&(Math.floor(t*14)*7)%27===i;rr(58+(i%9)*68+r*8,440+r*78-(hit?8:0),58,66,12,hit?q.c:'#2b2d36')}
 else{const u=ease((t-1.7)/.5);for(let i=0;i<3;i++)ic('like',230+i*130,620-u*130-i%2*40,30*back((t-1.8-i*.1)/.35),i%2?c2:q.c);pill(590,400,'התגובה פורסמה ✓',q.c,'#fff',back((t-1.8)/.4))}},
ig_follow(t,d,q,c2,n){const k=back(t/.45)*(1-ease((t-2.65)/.3)),fol=t>1,hrt=t>1.6,name=[...('@'+n)],m=Math.ceil(name.length*cl((t-.15)/.55)),pr=w=>1-.15*Math.sin(cl((t-w+.1)/.2)*Math.PI);
 x.save();x.translate(360,360);x.scale(k,k);x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=26;rr(-320,-108,640,216,32,'#fafafa');x.shadowBlur=0;
 const g=x.createLinearGradient(-290,80,-130,-80);g.addColorStop(0,c2);g.addColorStop(.5,q.c);g.addColorStop(1,'#7a2ff7');x.strokeStyle=g;x.lineWidth=9;x.beginPath();x.arc(-212,0,82,-1.57,-1.57+6.283*ease(t/.8));x.stroke();dot(-212,0,71,'#2b2d36');face(-212,0,71,[...n][0]||'',74);
 x.save();x.direction='ltr';x.textAlign='left';x.textBaseline='middle';x.fillStyle='#111';x.font=`800 44px ${$('font').value}`;x.fillText(name.slice(0,m).join(''),-108,-45,390);x.restore();
 x.save();x.translate(20,42);x.scale(pr(1),pr(1));rr(-128,-36,256,72,14,fol?'#e4e5e9':'#1897f2');txt(fol?lbl(2):lbl(1),0,2,36,fol?'#222':'#fff');x.restore();
 x.save();x.translate(232,40);x.scale(pr(1.6),pr(1.6));if(hrt)ic('like',0,0,38,'#e8193c');else{x.strokeStyle='#222';x.lineWidth=6;x.beginPath();x.moveTo(0,30);x.bezierCurveTo(-57,-4,-23,-46,0,-15);x.bezierCurveTo(23,-46,57,-4,0,30);x.stroke()}x.restore();x.restore();
 if(t>.5&&t<2.4){const a0=ease((t-.5)/.45),a1=ease((t-1.15)/.4);cursor(560-170*a0+200*a1,650-240*a0-6*a1)}},
ig_like(t,d,q,c2,n){const k=back(t/.5),tilt=-.06+(d>0?Math.sin(d*12)*.07*cl(1-d):0);
 x.save();x.translate(360,350);x.rotate(tilt);x.scale(k,k);rr(-250,-300,500,600,18,'#fff');const g=x.createLinearGradient(-220,-270,220,160);g.addColorStop(0,'#7a2ff7');g.addColorStop(.5,q.c);g.addColorStop(1,c2);rr(-220,-270,440,440,8,g);
 face(0,-50,110,[...n][0]||'',170);ic('like',0,-50,150*back(d/.4)*(1-ease((d-.8)/.4)),'#fff');
 const liked=d>.8;ic('like',185,235,32*(liked?1+.4*Math.sin(cl((d-.8)/.3)*Math.PI):1),liked?'#ff2d55':'#c9ccd4');txt((liked?1000:999).toLocaleString('en-US'),95,237,42,'#111');txt(n,-130,237,36,'#111');x.restore();
 if(d<.2)for(const o of[-.25,0]){const u=(d+.15+o*.5)/.3;if(u>0&&u<1){x.strokeStyle='#fff';x.lineWidth=12*(1-u);x.beginPath();x.arc(360,300,30+u*130,0,7);x.stroke()}}},
ig_share(t,d,q,c2,n){const k=back(t/.5);x.save();x.translate(360,360);x.scale(k,k);rr(-260,-310,520,620,40,'#15161c');dot(190,-245,34,c2);txt('נ',190,-242,34);txt('נועה',95,-245,36);x.fillStyle='#2b2d36';x.fillRect(-260,-195,520,3);
 const u=back((t-.4)/.45);if(u>0){x.save();x.translate(-70,-20);x.scale(u,u);const g=x.createLinearGradient(-130,-150,130,150);g.addColorStop(0,'#7a2ff7');g.addColorStop(1,q.c);rr(-140,-140,280,290,28,g);face(0,-30,60,[...n][0]||'',80);x.fillStyle='#fff';x.beginPath();x.moveTo(-18,55);x.lineTo(30,85);x.lineTo(-18,115);x.fill();x.restore()}
 if(t>1&&t<1.5)for(let i=0;i<3;i++)dot(110+i*34,200-Math.abs(Math.sin(t*12-i))*14,10,'#888');
 if(t>=1.5){const v=back((t-1.5)/.35);x.save();x.translate(120,200);x.scale(v,v);rr(-110,-45,220,90,45,'#2b2d36');txt('מושלם! 😍',0,2,34);x.restore()}x.restore();
 pill(712-30*0,360,d>0?lbl(2):lbl(1),d>0?'#fff':q.c,d>0?'#111':'#fff',.75*back((t-.3)/.5))},
ig_comment(t,d,q,c2,n){const msg=$('cm').value.trim()||A.comment[2],cols=['#ffd84d','#ff8fc7','#7de3ff','#b6f06a'];
 [['וואו 😍',150,150,-.2],['אש 🔥',570,170,.18],['עוד!',160,560,.14],['מהמם',565,545,-.16]].forEach(([w,X,Y,r],i)=>{const u=back((t-.15-i*.18)/.4);if(u<=0)return;x.save();x.translate(X,Y+Math.sin(t*3+i)*8);x.rotate(r);x.scale(u,u);rr(-95,-70,190,140,10,cols[i]);txt(w,0,4,38,'#222');x.restore()});
 const u=back((t-.9)/.45);if(u>0){x.save();x.translate(360,355);x.rotate((1-cl(u))*.6);x.scale(u,u);rr(-250,-150,500,300,30,'#fff');const g=x.createLinearGradient(-250,0,250,0);g.addColorStop(0,'#7a2ff7');g.addColorStop(.5,q.c);g.addColorStop(1,c2);rr(-250,-150,500,100,30,g);txt(n,0,-97,40);if(img){dot(178,-130,68,'#fff');face(178,-130,61,'',1)}
  const ch=[...msg];x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillStyle='#111';x.font=`800 46px ${$('font').value}`;x.fillText(ch.slice(0,Math.ceil(ch.length*cl((t-1.1)/.7))).join(''),0,45,450);x.restore()}},
tt_follow(t,d,q,c2,n){const k=back(t/.35)*(1-ease((t-2.7)/.3)),open=ease((t-.45)/.35)*(1-ease((t-2.3)/.3)),name='@'+n,m=Math.ceil([...name].length*cl((t-.7)/.6));
 x.font=`700 46px ${$('font').value}`;const W=Math.min(470,x.measureText(name).width+70),X=360-open*(W+20)/2;
 if(open>.01){rr(X+84,296,W*open,96,20,'#08080c');if(t<2.3){x.save();x.direction='ltr';x.textAlign='left';x.textBaseline='middle';x.fillStyle='#fff';x.fillText([...name].slice(0,m).join(''),X+116,346,W-60);x.restore()}}
 x.save();x.translate(X,344);x.scale(k,k);dot(-6,-2,80,c2);dot(6,2,80,q.c);dot(0,0,80,'#fff');dot(0,0,72,'#08080c');face(0,0,66,[...n][0]||'',74);const done=t>1.6;dot(52,58,27*back((t-.9)/.3),done?c2:q.c);if(t>.9)txt(done?'✓':'+',52,60,38,done?'#08080c':'#fff');x.restore();
 for(const o of[0,.12]){const u=(t-.1-o)/.35;if(u>0&&u<1){x.strokeStyle='#fff';x.lineWidth=7*(1-u);x.beginPath();x.arc(X,344,90+u*40,-.9,.3);x.stroke()}}},
tt_like(t,d,q,c2){const k=back(t/.5),f=ease((t-.45)/.9);
 const heart=()=>{x.beginPath();x.moveTo(0,190);x.bezierCurveTo(-360,-30,-150,-290,0,-95);x.bezierCurveTo(150,-290,360,-30,0,190)};
 for(const o of[0,.22]){const u=(t-o)/.35;if(u>0&&u<1){x.strokeStyle='#fff';x.lineWidth=10*(1-u);x.beginPath();x.arc(360,340,20+u*150,0,7);x.stroke()}}
 const beat=d>.4?1+.09*Math.abs(Math.sin((d-.4)*10))*cl(1.6-d):1;x.save();x.translate(360,340);x.scale(k*beat,k*beat);
 heart();x.fillStyle='#1d1f27';x.fill();x.save();x.clip();const lvl=200-f*420;x.fillStyle=c2;x.beginPath();x.moveTo(-300,300);for(let X=-300;X<=300;X+=20)x.lineTo(X,lvl-14+Math.sin(X/55+t*9)*20*(1-f));x.lineTo(300,300);x.fill();
 x.fillStyle=q.c;x.beginPath();x.moveTo(-300,300);for(let X=-300;X<=300;X+=20)x.lineTo(X,lvl+Math.sin(X/48-t*11)*18*(1-f));x.lineTo(300,300);x.fill();x.restore();heart();x.lineWidth=14;x.lineJoin='round';x.strokeStyle='#fff';x.stroke();if(img){const s=back((t-.25)/.45);dot(0,-5,82*s,'#fff');if(s)face(0,-5,75*s,'',1)}x.restore();
 txt(f<1?Math.floor(f*100)+'%':lbl(2),360,610,70)},
tt_comment(t,d,q,c2,n){const chat=[['נועה','וואו 😍'],['איתי','איזה אש 🔥'],['מאיה','עוד כאלה!'],['דניאל','מטורף'],['ליאור','ראשון!']],msg=$('cm').value.trim()||A.comment[2];
 const row=(Y,who,text,col,al,sc=1)=>{x.save();x.globalAlpha=al;x.translate(360,Y);x.scale(sc,sc);rr(-280,-48,560,96,48,'#1f212b');dot(228,0,34,col);txt([...who][0]||'',228,2,36);
  x.direction='rtl';x.textAlign='right';x.textBaseline='middle';x.font=`700 24px ${$('font').value}`;x.fillStyle='#9da0ab';x.fillText(who,178,-19);x.font=`800 32px ${$('font').value}`;x.fillStyle='#fff';x.fillText(text,178,19,430);x.restore()};
 chat.forEach(([w,m],i)=>{const u=ease((t-i*.17)/.4);if(u<=0)return;const Y=660-i*0-((t-i*.17)*190);if(Y>70)row(Y,w,m,[c2,'#8a5cff','#ffb020','#2ecc71',q.c][i],u*cl((Y-70)/200)*(d>0?1-ease(d/.3)*.75:1))});
 if(d>-.1){const u=back((d+.1)/.45);x.save();x.translate(360,360);x.scale(u,u);rr(-326,-126,652,252,54,q.c);rr(-310,-110,620,220,44,'#fff');rr(-90,-150,180,56,28,c2);txt('📌 נעוץ',0,-121,30,'#111');
  dot(238,-50,62,q.c);dot(238,-50,56,'#fff');if(img)face(238,-50,56,'',1);else{dot(238,-50,56,q.c);face(238,-50,56,[...n][0]||'',56)}x.direction='rtl';x.textAlign='right';x.textBaseline='middle';x.font=`700 30px ${$('font').value}`;x.fillStyle='#777';x.fillText(n,160,-40);
  const ch=[...msg];x.textAlign='center';x.font=`800 46px ${$('font').value}`;x.fillStyle='#111';x.fillText(ch.slice(0,Math.ceil(ch.length*cl(d/.7))).join(''),0,48,560);x.restore()}},
tt_share(t,d,q,c2,n){const k=back(t/.5);const names=['נועה','איתי','מאיה','דניאל','ליאור','תמר'];
 names.forEach((w,i)=>{const an=-1.57+i*1.047,X=360+Math.cos(an)*265,Y=330+Math.sin(an)*235,s=back((t-.25-i*.07)/.4),u=ease((t-1-i*.09)/.45);
  if(u>0){x.strokeStyle=i%2?q.c:c2;x.lineWidth=7;x.setLineDash([16,14]);x.lineDashOffset=-t*90;x.beginPath();x.moveTo(360,330);x.lineTo(360+(X-360)*u,330+(Y-330)*u);x.stroke();x.setLineDash([])}
  if(s>0){const got=u>=1;dot(X,Y,52*s,got?(i%2?q.c:c2):'#2b2d36');txt(got?'✓':w[0],X,Y+3,46*s,got?'#111':'#fff')}
  if(u>0&&u<1)ic('share',360+(X-360)*u,330+(Y-330)*u,32,'#fff',an)});
 x.save();x.translate(360,330);x.scale(k,k);rr(-75,-105,150,210,26,'#fff');rr(-64,-94,128,188,18,q.c);if(img){dot(0,0,60,'#fff');face(0,0,55,'',1)}else{x.fillStyle='#fff';x.beginPath();x.moveTo(-22,-34);x.lineTo(36,0);x.lineTo(-22,34);x.fill()}x.restore();
 pill(682,420,d>.5?lbl(2):lbl(1),d>.5?'#fff':q.c,d>.5?'#111':'#fff',back((t-.3)/.5))},
member(t,d,q,c2,n){const done=d>0,green='#2ba640',name=$('name').value,num=Math.min(999999999,Math.max(0,Math.floor(+$('mems').value)||0));
 jcard(t,()=>{rr(-290,-290,580,580,40,'#181818');const g=x.createLinearGradient(-290,-290,290,-130);g.addColorStop(0,'#ff0033');g.addColorStop(1,'#7a0019');rr(-290,-290,580,150,40,g);
  for(let i=0;i<7;i++){const w=(t*.35+i*.21)%1;x.save();x.globalAlpha=.25*(1-w);dot(-250+i*85,-140-w*150,8+i%3*4,'#fff');x.restore()}
  x.strokeStyle=done?green:'#ff0033';x.lineWidth=10;x.beginPath();x.arc(0,-140,86,-1.57,-1.57+6.283*ease(t/.9));x.stroke();dot(0,-140,78,'#181818');jav(0,-140,72,n);
  txt(name,0,-18,46,'#fff');txt(num?(done?num:num-1).toLocaleString('en-US')+' חברי מועדון':'מועדון החברים',0,32,28,'#aaa');
  ['תג חבר ליד השם','אימוג׳י בלעדיים','סרטונים לחברים בלבד'].forEach((w,i)=>{const u=back((t-.25-i*.12)/.4);if(!u)return;const open=d>.12+i*.22,Y=98+i*76,pop=open?1+.08*Math.sin(cl((d-.12-i*.22)/.3)*Math.PI):1;
   x.save();x.translate(0,Y);x.scale(u*pop,u*pop);rr(-250,-32,500,64,18,open?'#1e3325':'#272727');x.direction='rtl';x.textAlign='right';x.textBaseline='middle';x.fillStyle=open?'#fff':'#b5b5b5';x.font=`800 30px ${$('font').value}`;x.fillText(w,160,2);
   dot(205,0,22,open?green:'#3f3f3f');if(open)txt('✓',205,2,28,'#fff');else{rr(196,-2,18,14,3,'#999');x.strokeStyle='#999';x.lineWidth=4;x.beginPath();x.arc(205,-3,6,3.14,0);x.stroke()}x.restore()})});
 jbtn(t,d,q,625)},
follow(t,d,q,c2,n){const pop=back(t/.5);x.save();x.translate(360,290);x.scale(pop,pop);
 x.lineWidth=14;x.strokeStyle=d>0?q.c:c2;x.beginPath();x.arc(0,0,150,-1.57,-1.57+6.29*ease(t));x.stroke();
 dot(0,0,130,'#2b2d36');face(0,0,130,[...n][0]||'',130);
 const k=d>0?back(d/.35):1;dot(0,150,48*k,d>0?'#fff':q.c);txt(d>0?'✓':'+',0,152,70*k,d>0?q.c:'#fff');x.restore();
 if(d>0)for(let i=0;i<12;i++){const r=170+ease(d)*130;dot(360+Math.cos(i*.524)*r,290+Math.sin(i*.524)*r,14*(1-cl(d)),i%2?q.c:c2)}
 pill(560,360,d>0?lbl(2):lbl(1),d>0?'#fff':q.c,d>0?'#111':'#fff',back((t-.3)/.5))},
sub(t,d,q){const w=ease((t-.1)/.5),press=1-.15*Math.sin(cl((t-.85)/.3)*Math.PI),done=d>0;
 x.save();x.translate(360,370);x.scale(press,press);const W=120+440*w;rr(-W/2,-65,W,130,65,done?'#4a4d57':q.c);
 if(w>.8)txt(done?lbl(2):lbl(1),done?-40:0,3,52);x.restore();
 if(done){const k=back(d/.4);ic('sub',520,370,42*k,'#fff',Math.sin(d*22)*.5*cl(1.4-d));
  for(let i=-1;i<=1;i+=2){x.strokeStyle='#ffc233';x.lineWidth=9*cl(1.2-d);if(x.lineWidth>0&&d<1.2){x.beginPath();x.arc(520,370,95,i<0?2.6:-.55,i<0?3.7:.55);x.stroke()}}
  for(let i=0;i<50;i++){const vx=Math.sin(i*7.1)*420,vy=-350-(i%7)*60;x.save();x.translate(360+vx*d,370+vy*d+600*d*d);x.rotate(d*9+i);x.fillStyle=[q.c,q.c2,'#fff','#3a8bff'][i%4];x.fillRect(-9,-5,18,10);x.restore()}}
 txt($('name').value,360,520,36,green()?'#fff':'#c9cbd6')},
like(t,d,q,c2){
 if(p!=='yt'){const k=back((t-.2)/.45);for(let i=0;i<2;i++){const r=(t-i*.18);if(r>0&&r<.6){x.strokeStyle='#fff';x.lineWidth=10*(1-r/.6);x.beginPath();x.arc(360,340,40+r*300,0,7);x.stroke()}}
  ic('like',360,340,150*k*(1+.15*Math.sin(cl(d/.3)*Math.PI)),q.c,-.2+.2*ease(t));
  if(d>0)for(let i=0;i<14;i++){const u=d-i*.07;if(u>0)ic('like',360+Math.sin(i*4.7)*220+Math.sin(u*6+i)*25,560-u*420,(16+i%4*8)*cl(1.5-u),i%2?q.c:'#ff8fb0')}}
 else{const k=back(t/.5),r=d>0?-.45*Math.sin(cl(d/.6)*Math.PI):0;x.save();x.translate(360,330);x.rotate(r);x.scale(k,k);
  dot(0,0,160,d>0?'#fff':'#2b2d36');const f=d>0?q.c:'#fff';rr(-95,-10,48,105,10,f);rr(-35,-20,130,115,28,f);x.strokeStyle=f;x.lineWidth=44;x.lineCap='round';x.beginPath();x.moveTo(-5,0);x.lineTo(30,-82);x.stroke();x.restore();
  if(d>0)for(let i=0;i<8;i++){const an=i*.785,r1=185+ease(d)*90,r2=r1+60*(1-cl(d));if(d<1){x.strokeStyle=q.c;x.lineWidth=12;x.beginPath();x.moveTo(360+Math.cos(an)*r1,330+Math.sin(an)*r1);x.lineTo(360+Math.cos(an)*r2,330+Math.sin(an)*r2);x.stroke()}}
  const num=Math.round(999+ease(d/.8));pill(580,260,num>999?'1,000':'999','#fff','#111',k)}},
share(t,d,q,c2){const k=back(t/.5);
 if(d<=0){dot(360,330,130*k,q.c);ic('share',360,330,70*k,'#fff')}
 else{const u=ease(d/1.1);const pos=v=>[360+Math.sin(v*6.28)*230+v*v*520,330-Math.sin(v*3.14)*220-v*v*330];
  for(let i=1;i<18;i++){const v=u-i*.028;if(v>0){const[X,Y]=pos(v);dot(X,Y,16*(1-i/18),i%2?q.c:c2)}}
  const[X,Y]=pos(u);ic('share',X,Y,80,'#fff',-.3+u)}
 pill(560,340,d>.5?lbl(2):lbl(1),d>.5?'#fff':q.c,d>.5?'#111':'#fff',back((d>.5?d-.5:t-.3)/.4))},
wach(t,d,q){const n=$('name').value,done=d>0;jcard(t,()=>{rr(-290,-290,580,580,40,'#111b21');rr(-290,-290,580,150,40,'#1f2c34');jav(-205,-215,52,n);jtx(n,-135,-235,40,'#fff');jtx(jsub(done,'עוקבים','ערוץ וואטסאפ'),-135,-190,28,'#8fa3ad');
  ['📢 סרטון חדש עלה!','🔥 לייב הערב ב־21:00','🎁 הגרלה לעוקבים'].forEach((m,i)=>{const u=back((t-.2-i*.25)/.4);if(!u)return;x.save();x.translate(-260,-95+i*105);x.scale(u,u);rr(0,0,440,84,18,'#1f2c34');txt(m,220,44,32,'#e9edef');x.restore()})});
 jbtn(t,d,q,625)},
wagr(t,d,q){const n=$('name').value,done=d>0;jcard(t,()=>{rr(-290,-290,580,580,40,'#0b141a');rr(-290,-290,580,150,40,q.c);jav(-205,-215,52,n);jtx(n,-135,-235,40,'#fff');jtx(jsub(done,'משתתפים','קבוצת וואטסאפ'),-135,-190,28,'#dff5ee');
  [['נועה','מתי הלייב? 👀','#ff8fc7',-260],['איתי','הסרטון האחרון אש 🔥','#7de3ff',-110],['מאיה','אני בפנים!','#ffd84d',-260]].forEach(([w,m,col,X],i)=>{const u=back((t-.15-i*.22)/.4);if(!u)return;x.save();x.translate(X,-115+i*105);x.scale(u,u);rr(0,0,370,90,20,'#1f2c34');txt(w,185,25,24,col);txt(m,185,62,30,'#e9edef');x.restore()});
  const k=back(d/.4);if(k){x.save();x.translate(0,235);x.scale(k,k);rr(-190,-32,380,64,32,'#182229');txt('👋 הצטרפתם לקבוצה',0,2,30,'#ffd84d');x.restore()}});
 jbtn(t,d,q,625)},
dc(t,d,q){const n=$('name').value,done=d>0;jcard(t,()=>{rr(-290,-290,580,580,40,'#313338');rr(-290,-290,580,170,40,q.c);dot(-185,-120,78,'#313338');jav(-185,-120,66,n);
  jtx(n,-260,0,48,'#fff');dot(-248,55,11,'#23a55a');jtx(jsub(done,'חברים','שרת דיסקורד'),-228,55,28,'#b5bac1');
  [['נועה','#ff8fc7'],['איתי','#ffb020'],['מאיה','#2ecc71'],['דניאל','#7de3ff'],['ליאור','#c89bff']].forEach(([w,col],i)=>{const u=back((t-.3-i*.1)/.4);if(!u)return;const X=-230+i*115,Y=150+Math.sin(t*4+i)*5;dot(X,Y,44*u,col);txt(w[0],X,Y+3,40*u,'#111');dot(X+31,Y+31,14*u,'#313338');dot(X+31,Y+31,10*u,'#23a55a')});
  const k=back(d/.4);if(k){x.save();x.translate(0,240);x.scale(k,k);rr(-200,-30,400,60,30,'#2b2d31');txt('➜ ברוכים הבאים לשרת!',0,2,28,'#23a55a');x.restore()}});
 jbtn(t,d,q,625)},
tg(t,d,q){const n=$('name').value,u=ease(t/.55);
 if(t<.62){const at=v=>[-80+440*v,620-290*v-Math.sin(v*3.14)*220];for(let i=1;i<14;i++){const v=u-i*.035;if(v>0){const [X,Y]=at(v);dot(X,Y,13*(1-i/14),q.c)}}const [X,Y]=at(u);ic('share',X,Y,85,'#fff',-.4*(1-u));return}
 const o=back((t-.6)/.45);x.save();x.translate(360,300);x.scale(o,o);x.translate(-360,-300);
 for(let i=0;i<2;i++){const w=(t*.9+i/2)%1;x.strokeStyle=q.c;x.lineWidth=9*(1-w);x.beginPath();x.arc(360,155,95+w*130,0,7);x.stroke()}
 rr(80,155,560,350,40,'#fff');dot(360,155,104,'#fff');jav(360,155,92,n);txt(n,360,300,54,'#111');txt(jsub(d>0,'מנויים','ערוץ טלגרם'),360,362,32,'#7a8791');txt('הוזמנתם להצטרף לערוץ',360,440,30,q.c);x.restore();
 ic('share',600+Math.sin(t*3)*14,110+Math.cos(t*3)*14,48*o,q.c,-.4);jbtn(t,d,q,600)},
comment(t,d,q,c2,n){const k=back(t/.5),msg=$('cm').value.trim()||A.comment[2];
 x.save();x.translate(360,(p==='tt'?360:330)+(1-ease(t/.5))*300);x.scale(k,k);
 rr(-310,-110,620,220,p==='tt'?60:24,'#fff');x.fillStyle='#fff';x.beginPath();x.moveTo(150,100);x.lineTo(240,165);x.lineTo(230,100);x.fill();
 dot(235,-45,42,q.c);face(235,-45,42,[...n][0]||'',46);x.font=`800 30px ${$('font').value}`;x.direction='rtl';x.textAlign='right';x.fillStyle='#777';x.fillText(n,175,-45);
 if(d<=0)for(let i=0;i<3;i++)dot(-40+i*40,45-Math.abs(Math.sin(t*9-i))*20,13,'#999');
 else{const ch=[...msg];x.font=`800 46px ${$('font').value}`;txt(ch.slice(0,Math.ceil(ch.length*cl(d/.8))).join(''),0,45,Math.min(46,46*560/x.measureText(msg).width),'#111')}
 x.restore();if(d>.9)ic('like',130,500,34*back((d-.9)/.35),q.c)}};
const green=()=>$('green').checked,lbl=i=>$('l'+i).value.trim()||A[a][i];
let custom=false,bgSet=false;

    return {
      P, M, A,
      draw(plat, act, t, o) {
        o = o || {}; p = plat; a = act;
        const base = p === 'jn' ? { c: A[a][3], c2: '#ffffff' } : P[p];
        const q = { c: o.color || base.c, c2: o.color2 || base.c2 };
        const key = S[p + '_' + a] ? p + '_' + a : a;
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.shadowBlur = 0;
        S[key](t, t - 1, q, q.c2, o.name || 'BAGEL');
      },
    };
  };
});
