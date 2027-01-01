// 1 Trillion Dirt: world, digging, packs, bag, saving
{
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),U=32;
const GOAL=1e12,LH=60,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES=['Garden dirt','Wormy dirt','Red clay','Rooty dirt','Fossil dirt','Frozen dirt','Crystal dirt','Glowcap dirt','Magma dirt','Core dirt'];
const TONE=['#4b2d1c','#45281c','#552b1e','#3f301b','#54402a','#2b3c4e','#3a2850','#17403c','#3b1813','#7a5212'];
const COST=[[15,22,36],[200,300,480],[2400,3600,5800],[26000,39000,62000],[260000,390000,620000],[2500000,3800000,6000000],[23000000,34000000,55000000],[200000000,300000000,480000000],[1700000000,2600000000,4100000000],[14e9,21e9,33e9],[11e10,16e10,26e10],[4e11,6e11,9e11]],MT=COST.length-1;
const fresh=()=>({v:2,total:0,cash:0,inv:{},seen:{},tool:-1,hat:-1,top:-1,boots:-1,pets:[-1,-1,-1],tier:[0,0,0],auto:-1,rq:2,charge:0,news:0,x:.5,y:-.5,t:0,run:0,blocks:0,pulls:0,planet:1,won:0,mute:0,zoom:1,one:1,at:Date.now()});
let S=fresh();
const lv=id=>S.inv[id]?1+Math.floor(Math.log2(S.inv[id])):1,lk=id=>1+(lv(id)-1)*.25,stat=s=>S[s]>=0?ITEM[S[s]].v*lk(S[s])/100:0;
const HAND={v:0,rad:.72,rate:2.2,ev:0,hits:3};
const tl=()=>S.tool>=0?ITEM[S.tool]:HAND,luck=()=>stat('hat'),spd=()=>1+stat('boots');
let rush=0,frenzy=0;
// one block is always one dirt. Tools only change how many blocks go at once
const far=()=>3**(S.planet-1)*(1+stat('top')),shot=()=>S.tool>=0?Math.round(tl().v*lk(S.tool)*far()):0,wide=()=>(tl().rad*(S.tool>=0?1+(lv(S.tool)-1)*.05:1)+Math.min(4,S.planet-1)*.5)*(rush>0?2:1),
 petShot=id=>Math.round(ITEM[id].v*lk(id)*far()),petRate=id=>.25*spd()*(ITEM[id].rad**2*1.5+.5+petShot(id)/8);
const price=(c,t)=>COST[t][c],scrapOf=i=>Math.max(1,Math.floor(COST[0][i.cat]*.03*6**(i.r/2-1)));
// ---- world: 16x16 chunks made on demand. Types 1 dirt 2 chest 3 TNT crate 4 star 5 clod
const ch=new Map(),layer=(x,y)=>clamp(Math.floor((y+Math.sin(x*.33)*1.6+Math.sin(x*.13+2)*2.2)/LH),0,9),deep=l=>1+l*.25;
// long tunnels are kept as cleared stretches in each row: y -> sorted [from,to) pairs
const rows=new Map(),gone=(x,y)=>{const a=rows.get(y);if(a)for(const[p,q]of a)if(x>=p&&x<q)return 1;return 0};
function chunk(cx,cy){const k=cx+','+cy;let c=ch.get(k);if(c)return c;c={t:new Uint8Array(256),h:new Float32Array(256).fill(1),cx,cy};
 for(let i=0;i<256;i++){const y=cy*16+(i>>4);if(y<0||rows.size&&gone(cx*16+(i&15),y))continue;let t=1;const X=cx*16+(i&15);if(y>2&&hash(X,y+900)<.009){const r=hash(X+5,y+4100);t=r<.36?2:r<.68?3:r<.8?4:5}c.t[i]=t}
 ch.set(k,c);if(ch.size>500)for(const[a,b]of ch)if(Math.abs(b.cx*16-P.x)>90||Math.abs(b.cy*16-P.y)>90)ch.delete(a);return c}
const at=(x,y)=>y<0?0:chunk(x>>4,y>>4).t[(y&15)<<4|x&15],hp=(x,y)=>chunk(x>>4,y>>4).h[(y&15)<<4|x&15];
const P={x:.5,y:-.5,vx:0,vy:0,dx:0,dy:0,face:1,ang:.6,cd:0,sw:0,ground:0,jet:0,walk:0,n:0,idle:0};
let pets=[],parts=[],floats=[],bombs=[],rings=[],shake=0,earned=[],pendN=0,time=0,modal='';
function pay(n){S.cash+=n;const a=S.total;S.total+=n;pendN+=n;const da=Math.floor(Math.log10(a+1)),db=Math.floor(Math.log10(S.total+1));
 if(db>da&&db>=3){const w=['','','','1 thousand','10 thousand','100 thousand','1 million','10 million','100 million','1 billion','10 billion','100 billion'][db];if(w){pill('You broke <b>'+w+'</b> dirt');snd('win')}}
 if(S.total>=GOAL&&!S.won){S.won=1;shake=1.2;setTimeout(showWin,CALM?300:1500);save(1)}return n}
function bonus(x,y,s,k,m){const n=Math.max(m,Math.round(shot()*k));S.cash+=n;say(x,y,s,'#ffd02e');say(x,y+.8,fmt(n)+' to spend','#ffd02e');snd('coin')}
function dig(x,y,hits,quiet){const t=at(x,y);if(!t)return 0;const l=layer(x,y),c=chunk(x>>4,y>>4),i=(y&15)<<4|x&15;c.h[i]-=1/(hits*(t==5?10:1));touch(x,y);if(c.h[i]>1e-4){if(R()<.5)chip(x,y,l,1);return 0}
 c.t[i]=0;S.blocks++;chip(x,y,l,quiet?2:4);pay(1);if(t==2)bonus(x,y,'Chest!',.08,25);if(t==5){bonus(x,y,'Giant clod!',.2,60);shake=Math.max(shake,.3)}if(t==4){rush=10;toast('Giant swings! Twice as wide');snd('win')}
 if(t==3)bombs.push({x:x+.5,y:y+.5,f:.12,r:3.2});return 1}
// clear rows y0 to y1 from x0 up to x1 and count every block that was really there
const NEAR=26;let beams=[],mine=[],cutNo=0;
function cut(x0,x1,y0,y1,col){x0=Math.floor(x0);x1=Math.floor(x1);y0=Math.max(3,y0);if(y1<y0||x1<=x0)return 0;let n=0;const a=Math.max(x0,Math.floor(P.x)-NEAR),b=Math.min(x1,Math.floor(P.x)+NEAR);
 for(let y=y0;y<=y1;y++)for(let x=a;x<b;x++)n+=dig(x,y,.01,1);
 const m=clear(x0,x1,y0,y1);
 if(m>0){S.blocks+=m;pay(m)}if(n+m){beams.push({x0,x1,y0,y1,t:0,c:col});mine.push([++cutNo,x0,x1,y0,y1,col]);if(mine.length>12)mine.shift()}return n+m}
function clear(x0,x1,y0,y1){let m=0;const own=[];for(const c of ch.values())if(c.cy*16<=y1&&c.cy*16+15>=y0&&c.cx*16<x1&&c.cx*16+16>x0)own.push(c);
 for(let y=y0;y<=y1;y++){const L=rows.get(y)||[];m+=x1-x0;for(const[p,q]of L)m-=Math.max(0,Math.min(q,x1)-Math.max(p,x0));
  for(const c of own){const j=y-c.cy*16;if(j<0||j>15)continue;for(let i=0;i<16;i++){const x=c.cx*16+i;if(x<x0||x>=x1)continue;if(!c.t[j<<4|i]){if(!gone(x,y))m--}else c.t[j<<4|i]=0}}
  let p=x0,q=x1;const o=[];for(const e of L)if(e[1]<p||e[0]>q)o.push(e);else{p=Math.min(p,e[0]);q=Math.max(q,e[1])}o.push([p,q]);rows.set(y,o.sort((e,f)=>e[0]-f[0]))}
 for(const[k,t]of tilesC){if(t.d===1)continue;const[cx,cy]=k.split(',').map(Number);if(cx*8>x1||cx*8+8<x0)continue;for(let j=0;j<8;j++)if(cy*8+j>=y0-1&&cy*8+j<=y1+1){t.d||=new Set;for(let i=0;i<8;i++)t.d.add(j*8+i)}}return m}
// ---- specials. Each kind of tool and pet has its own gimmick (gimmicks.js). Moving heads dig near you, and whatever is left of the strength breaks untouched ground far out of sight
let fx=[],fxOut=[],fxNo=0;const FAR=220;
function turn(f,x,y){return f.g.fix?[f.dir==1?-x:x,y]:f.dir==0?[x,y]:f.dir==1?[-x,y]:f.dir==2?[y,x]:[y,-x]}
// where the heads are now: x, y, radius, colour
function heads(f,u){const o=f.g.o?f.g.o*f.s:0;return f.g.h(clamp(u,0,1),f.s,f.c).map(([x,y,r,,c])=>{const[a,b]=turn(f,x+o,y);return[f.x+a,f.y+b,Math.max(.62,r),c]})}
function launch(id,x,y,dir,n,theirs){const I=ITEM[id],g=GIM[I.g],c=powerOf(I.r),near=Math.min(n,I.cat?100+I.r*14:150+I.r*36);fx.push({id,I,g,c,s:sizeFor(I.g,g.h,c,near*(I.tw?.85:1)),x,y,dir,n,near,got:0,t:0,T:g.t,theirs,tw:I.tw});if(fx.length>14)fx.shift();
 if(!theirs){fxOut.push([++fxNo,id,+x.toFixed(1),+y.toFixed(1),dir]);if(fxOut.length>6)fxOut.shift()}}
function eat(f,a,b){const k=Math.max(1,Math.min(8,Math.ceil((b-a)*50)));for(let i=1;i<=k;i++)for(const[hx,hy,r]of heads(f,a+(b-a)*i/k))for(let y=Math.max(0,Math.floor(hy-r));y<=hy+r;y++)for(let x=Math.floor(hx-r);x<=hx+r;x++)if(f.got<f.near&&(x+.5-hx)**2+(y+.5-hy)**2<r*r)f.got+=dig(x,y,.01,1)}
function fxStep(dt){if(!fx.length)return;const keep=[];for(const f of fx){const a=f.t/f.T;f.t+=dt;const b=Math.min(1,f.t/f.T);if(!f.theirs)eat(f,a,b);if(b<1){keep.push(f);continue}
  if(f.tw){const w=TWIST[f.tw],l=heads(f,.97),e=l[l.length>>1]||[f.x,f.y],more=f.near*.45,k=f.tw=='echo';keep.push(k?{...f,t:0,tw:0,near:f.near+more,dir:f.g.fix?f.dir^1:[1,0,3,2][f.dir],s:f.s*.8,col:w[0]}:{...f,t:0,T:.55,tw:0,near:f.near+more,x:e[0],y:e[1],dir:0,g:{h:w[2],fix:1,v:w[0]},s:sizeFor('~'+f.tw,w[2],1,more),col:w[0]});shake=Math.max(shake,.25);if(!f.theirs)snd(/bolt|star|ice/.test(f.tw)?'zap':'boom');continue}
  if(f.theirs)continue;const rest=f.n-f.got;let k=f.got;if(f.n>f.near&&rest>0||f.n>400)k+=beyond(rest,f.y);if(k)say(f.x-.5,f.y-1.4,'+'+fmt(k),f.I.cat?RAR[f.I.r][1]:'#ffd02e');waves.push({x:f.x,y:f.y,t:0,c:RAR[f.I.r][1]})}fx=keep;for(const w of waves)w.t+=dt*1.6;waves=waves.filter(w=>w.t<1)}
let waves=[];
// break n whole blocks far to one side, always in rows nobody has reached yet
function beyond(n,y){if(n<2)return 0;const h=clamp(Math.round(1.5+Math.log10(n)),2,11),l=Math.floor(n/h);if(l<1)return 0;const y1=Math.max(Math.floor(y),h+2),y0=y1-h+1,right=R()<.5;let X=Math.floor(P.x)+(right?FAR:-FAR);for(let j=y0;j<=y1;j++)for(const[p,q]of rows.get(j)||[])if(right){if(q>X)X=q}else if(p<X)X=p;
 const a=right?X:X-l,m=clear(a,a+l,y0,y1);if(m>0){S.blocks+=m;pay(m);mine.push([++cutNo,a,a+l,y0,y1,0]);if(mine.length>12)mine.shift()}return m}
const shape=n=>{const h=clamp(Math.round(1.5+Math.log10(n)),2,11);return[h,Math.max(4,Math.ceil(n/h))]};
function special(dx,dy){const I=tl(),n=shot(),c=RAR[I.r][1],dir=Math.abs(dy)<.5?dx>0?0:1:dy>0?2:3;shake=Math.max(shake,.3+I.r*.025);snd('boom');if(I.r>10)snd('zap');say(P.x-.5,P.y-2.3,I.sp+'!',c);
 if(I.k=='laser'&&dir<2){const foot=Math.floor(P.y+HH-.02),[h,l]=shape(n),x=Math.floor(P.x),L=Math.min(l,160),k=dir?cut(x-L+1,x+1,foot-h+1,foot,c,1):cut(x,x+L,foot-h+1,foot,c,1),z=k+(n>k+20?beyond(n-k,P.y):0);if(z)say(P.x-.5,P.y-1.4,'+'+fmt(z),'#ffd02e');return}
 launch(I.id,P.x,P.y,I.k&&GIM[I.g].fix&&dir>1?P.face>0?0:1:dir,n)}
function boom(b){const r=b.r;let s=0;rings.push({x:b.x,y:b.y,r,t:0});shake=Math.max(shake,.4);snd('boom');for(let y=Math.floor(b.y-r);y<=b.y+r;y++)for(let x=Math.floor(b.x-r);x<=b.x+r;x++)if((x+.5-b.x)**2+(y+.5-b.y)**2<r*r)s+=dig(x,y,.05,1);if(s)say(b.x,b.y,'+'+fmt(s),'#ffd02e')}
function chip(x,y,l,n){if(parts.length>220)return;for(;n--;)parts.push({x:x+R(),y:y+R(),vx:(R()-.5)*7,vy:-R()*6,s:.07+R()*.13,c:mix(TONE[l],R()<.5?'#ffffff':'#000000',R()*.25),t:.5+R()*.4})}
function say(x,y,s,c){if(floats.length>12)floats.shift();floats.push({x:x+.5,y,s,c,t:1})}
let ttm,ptm;function toast(s){const e=$('toast');e.textContent=s;e.className='s';clearTimeout(ttm);ttm=setTimeout(()=>e.className='',2200)}
function pill(h){const e=$('pill');e.innerHTML=h;e.hidden=false;clearTimeout(ptm);ptm=setTimeout(()=>e.hidden=true,4500)}
// ---- movement
const HW=.34,HH=.46;
function solidBox(x,y){for(let j=Math.floor(y-HH);j<=Math.floor(y+HH-1e-4);j++)for(let i=Math.floor(x-HW);i<=Math.floor(x+HW-1e-4);i++)if(at(i,j))return 1;return 0}
function move(dx,dy){const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/.2)||1;dx/=n;dy/=n;let hit=0;for(let i=0;i<n;i++){if(dx&&!solidBox(P.x+dx,P.y))P.x+=dx;if(!solidBox(P.x,P.y+dy))P.y+=dy;else{if(dy>0){P.y=Math.floor(P.y+HH+dy-1e-4)-HH;hit=1}else hit=-1;break}}if(hit){P.ground=hit>0;P.vy=0}else P.ground=0}
function swing(dx,dy){const T=tl(),r=wide(),k=.55+r*.45,tx=P.x+dx*k,ty=P.y+dy*k,flat=Math.abs(dy)<.35,foot=Math.floor(P.y+HH-.02),bx_=P.x+dx*.4,by=P.y+dy*.4;let any=0,s=0;const q=Math.ceil(r)+1;
 for(let y=Math.floor(ty)-q;y<=ty+q;y++){if(flat&&y>foot)continue;for(let x=Math.floor(tx)-q;x<=tx+q;x++){if(!at(x,y))continue;const box=x<bx_+HW&&x+1>bx_-HW&&y<by+HH&&y+1>by-HH;if(!box&&(x+.5-tx)**2+(y+.5-ty)**2>r*r)continue;any=1;s+=dig(x,y,T.hits)}}
 if(s)say(tx-.5+dx*.6,Math.min(ty,P.y)-1.1,'+'+fmt(s),'#fff');if(any){P.hits=(P.hits|0)+1;snd('dig');if(frenzy<=0)S.charge=Math.min(400,S.charge+3);if(T.ev&&shot()&&++P.n>=T.ev){P.n=0;special(dx,dy)}}return any}
function step(dt){time+=dt;S.t+=dt;if(!S.won)S.run+=dt;rush=Math.max(0,rush-dt);frenzy=Math.max(0,frenzy-dt);shake=Math.max(0,shake-dt*1.6);
 const d=modal&&!bot?[0,0]:dirIn(),m=Math.hypot(d[0],d[1]),on=m>.25,dx=P.dx=on?d[0]/m:0,dy=P.dy=on?d[1]/m:0,sp=5*Math.min(2.2,spd());
 P.vx=dx*sp;P.jet=dy<-.35;P.vy=P.jet?dy*sp*1.1:Math.min(15,P.vy+32*dt);if(P.y>-14||P.vy>0)move(P.vx*dt,P.vy*dt);else move(P.vx*dt,0);
 if(Math.abs(dx)>.15)P.face=dx>0?1:-1;if(on)P.ang=Math.atan2(dy,Math.abs(dx));if(P.ground&&Math.abs(dx)>.2)P.walk+=dt*13;const T=tl();P.cd-=dt;P.sw=Math.max(0,P.sw-dt*T.rate);
 if(on&&P.cd<=0){if(swing(dx,dy)){P.cd=1/(T.rate*spd());P.sw=1}else P.cd=.03}
 if(on&&Math.abs(dx)>.5&&P.y>1&&P.cd<=.03&&P.sw<=0){if((P.idle+=dt)>2.5){P.idle=-6;toast('This tunnel is empty. Dig down!')}}else if(P.sw>0)P.idle=0;
 const ids=S.pets.filter(i=>i>=0);while(pets.length<ids.length)pets.push({x:Math.floor(P.x)+.5,y:Math.floor(P.y)+.5,dx:1,dy:0,n:0,b:0,cd:R()});pets.length=ids.length;
 pets.forEach((o,ix)=>{const I=ITEM[ids[ix]];o.id=I.id;o.cd-=dt*(frenzy>0?4:1);if(Math.abs(o.x-P.x)>10||Math.abs(o.y-P.y)>7){o.x=Math.floor(P.x+(R()-.5)*4)+.5;o.y=Math.max(-.5,Math.floor(P.y)+.5);o.g=null}
  if(!o.g){if(--o.n<=0){const r=R();[o.dx,o.dy]=r<.35?[1,0]:r<.7?[-1,0]:r<.87||o.y<3?[0,1]:[0,-1];o.n=2+R()*6}const gx=Math.floor(o.x)+o.dx,gy=Math.floor(o.y)+o.dy;if(gy<-1||gy<0&&o.dy<0){o.n=0;return}if(o.dx)o.f=o.dx;
   if(at(gx,gy)){if(o.cd<=0){o.cd=.45/spd();o.hit=1;const r=I.rad;for(let y=Math.floor(gy-r);y<=gy+r;y++)for(let x=Math.floor(gx-r);x<=gx+r;x++)if(x==gx&&y==gy||(x-gx)**2+(y-gy)**2<r*r)dig(x,y,1,1);if(I.v>2&&++o.b>=8){o.b=0;say(gx,gy-1.6,I.sp+'!',RAR[I.r][1]);launch(I.id,o.x,o.y,o.dy?GIM[I.g].fix?o.f<0?1:0:o.dy>0?2:3:o.f<0?1:0,petShot(I.id))}}}else o.g=[gx+.5,gy+.5]}
  else{const ax=o.g[0]-o.x,ay=o.g[1]-o.y,l=Math.hypot(ax,ay),v=(frenzy>0?13:4.5)*dt;if(l<=v){o.x=o.g[0];o.y=o.g[1];o.g=null}else{o.x+=ax/l*v;o.y+=ay/l*v}}o.hit=Math.max(0,(o.hit||0)-dt*5)});
 for(let i=bombs.length;i--;){const b=bombs[i];b.f-=dt;if(b.f<=0){bombs.splice(i,1);boom(b)}}
 for(const p of parts){p.t-=dt;p.vy+=24*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.t>0);for(const f of floats){f.t-=dt*1.1;f.y-=dt*1.6}floats=floats.filter(f=>f.t>0);for(const r of rings)r.t+=dt*3;rings=rings.filter(r=>r.t<1);for(const b of beams)b.t+=dt*2.2;beams=beams.filter(b=>b.t<1);fxStep(dt)}
// ---- input
const keys={};let ptr=null,padB=[],bot=null,pad=[0,0],joy=null,up=0;const JR=44,jEl=$('joy'),knob=$('knob');
function joyMove(e){const b=jEl.getBoundingClientRect();let x=(e.clientX-b.left-b.width/2)/JR,y=(e.clientY-b.top-b.height/2)/JR;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}joy={id:e.pointerId,x,y};knob.style.transform=`translate(${x*JR}px,${y*JR}px)`}
function joyOff(){joy=null;knob.style.transform=''}function calm(){ptr=null;fing.clear();pinch=null;up=0;joyOff();for(const k in keys)delete keys[k]}
jEl.addEventListener('pointerdown',e=>{e.preventDefault();if(joy)return;try{jEl.setPointerCapture(e.pointerId)}catch{}joyMove(e);audio();$('hint').hidden=true});
jEl.addEventListener('pointermove',e=>{if(joy&&joy.id==e.pointerId)joyMove(e)});for(const n of['pointerup','pointercancel','lostpointercapture'])jEl.addEventListener(n,e=>{if(joy&&joy.id==e.pointerId)joyOff()});
const jb=$('jump');jb.addEventListener('pointerdown',e=>{e.preventDefault();up=1;audio();$('hint').hidden=true;try{jb.setPointerCapture(e.pointerId)}catch{}});for(const n of['pointerup','pointercancel','lostpointercapture'])jb.addEventListener(n,()=>up=0);
const fing=new Map();let pinch=null;const gap=()=>{const[a,b]=[...fing.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
cv.addEventListener('pointerdown',e=>{fing.set(e.pointerId,{x:e.offsetX,y:e.offsetY});if(fing.size==2){ptr=null;pinch={d:Math.max(20,gap()),z:zoom};$('hint').hidden=true;return}if(fing.size>2)return;ptr={id:e.pointerId,x:e.offsetX,y:e.offsetY};try{cv.setPointerCapture(e.pointerId)}catch{}audio();$('hint').hidden=true});cv.addEventListener('pointermove',e=>{const f=fing.get(e.pointerId);if(f){f.x=e.offsetX;f.y=e.offsetY}if(pinch&&fing.size==2){setZoom(pinch.z*gap()/pinch.d,1);return}if(ptr&&ptr.id==e.pointerId){ptr.x=e.offsetX;ptr.y=e.offsetY}});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{fing.delete(e.pointerId);if(fing.size<2)pinch=null;if(ptr&&ptr.id==e.pointerId)ptr=null});cv.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-clamp(e.deltaY,-120,120)*.0022))},{passive:false});for(const n of['gesturestart','gesturechange'])addEventListener(n,e=>e.preventDefault());
$('zi').onclick=()=>setZoom(zoom*1.4);$('zo').onclick=()=>setZoom(zoom/1.4);$('z0').onclick=()=>setZoom(1);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.target.matches?.('input[type=text],textarea')&&e.code!='Escape')return;const k=e.code;if(k=='Escape'&&modal){close();return}if(k=='KeyB'){modal=='bag'?close():openBag();return}if(modal)return;if(k=='Space'&&document.activeElement.matches('button'))return;if(/^Arrow|^Key[WASD]$|^Space$/.test(k)){e.preventDefault();keys[k]=1;audio();$('hint').hidden=true}else if(/^Digit[1-3]$/.test(k))openPack(k[5]-1);else if(k=='KeyE')summon();else if(k=='Equal'||k=='NumpadAdd')setZoom(zoom*1.4);else if(k=='Minus'||k=='NumpadSubtract')setZoom(zoom/1.4)});
addEventListener('keyup',e=>delete keys[e.code]);addEventListener('blur',calm);
function dirIn(){if(bot)return bot();let x=0,y=0;if(joy){x=joy.x;y=joy.y}else if(ptr){const dx=ptr.x-(P.x-cam.x)*T-W/2,dy=ptr.y-(P.y-cam.y)*T-H/2,m=Math.hypot(dx,dy);if(m>T*.45){x=dx/m;y=dy/m}}else{x=(keys.ArrowRight||keys.KeyD||0)-(keys.ArrowLeft||keys.KeyA||0);y=(keys.ArrowDown||keys.KeyS||0)-(keys.ArrowUp||keys.KeyW||keys.Space||0);if(!x&&!y)[x,y]=pad}if(up)y=-1;return[x,y]}
function readPad(){let p;try{p=[...navigator.getGamepads()].find(Boolean)}catch{}pad=[0,0];if(!p)return;pad=[p.axes[0]||0,p.axes[1]||0];const B=i=>p.buttons[i]?.pressed,E=i=>B(i)&&!padB[i];if(B(12)||B(0)&&!modal)pad[1]=-1;if(B(13))pad[1]=1;if(B(14))pad[0]=-1;if(B(15))pad[0]=1;
 if(E(2)&&!modal)summon();if(B(7)&&!modal)setZoom(zoom*1.02);if(B(6)&&!modal)setZoom(zoom/1.02);if(E(3))modal=='bag'?close():openBag();if(E(1)&&modal)close();if(modal&&(E(4)||E(5)||E(14)||E(15))){const b=[...$('over').querySelectorAll('button:not(:disabled)')].filter(e=>e.offsetParent),i=b.indexOf(document.activeElement);b[(i+(E(5)||E(15)?1:b.length-1))%b.length]?.focus()}if(modal&&E(0)&&document.activeElement.matches('button'))document.activeElement.click();if(!modal&&E(5))openPack(0);padB=p.buttons.map(b=>b.pressed)}
// browsers send no click for a second finger, so make one while another finger is down
const extra={};addEventListener('pointerdown',e=>{const b=!e.isPrimary&&e.target.closest?.('button');if(b&&b!=jb)extra[e.pointerId]=[b,e.clientX,e.clientY]});
addEventListener('pointerup',e=>{const q=extra[e.pointerId];delete extra[e.pointerId];if(q&&Math.hypot(e.clientX-q[1],e.clientY-q[2])<14)q[0].click()});addEventListener('pointercancel',e=>delete extra[e.pointerId]);
// ---- sound
let ac,nz,ls={};function audio(){if(ac){if(ac.state!='running')ac.resume().catch(()=>{});return}try{ac=new(window.AudioContext||webkitAudioContext)();nz=ac.createBuffer(1,ac.sampleRate*.6,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}catch{ac=null}}
function snd(k){if(!ac||S.mute||bot||time-(ls[k]??-9)<.06)return;ls[k]=time;const t=ac.currentTime;
 const noise=(f,len,v)=>{const s=ac.createBufferSource(),l=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nz;l.type='lowpass';l.frequency.value=f;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(l).connect(a).connect(ac.destination);s.start(t,R()*.1,len)};
 const tone=(f,o,len,ty,v)=>{const s=ac.createOscillator(),a=ac.createGain();s.type=ty;s.frequency.value=f;a.gain.setValueAtTime(.0001,t+o);a.gain.linearRampToValueAtTime(v,t+o+.01);a.gain.exponentialRampToValueAtTime(.001,t+o+len);s.connect(a).connect(ac.destination);s.start(t+o);s.stop(t+o+len)};
 if(k=='dig')noise(500+R()*500,.1,.28);if(k=='boom'){noise(260,.55,.8);tone(55,0,.4,'sine',.4)}if(k=='clink')tone(1500,0,.07,'triangle',.1);
 if(k=='zap')[1400,700,350].forEach((f,i)=>tone(f,i*.05,.18,'sawtooth',.05));if(k=='coin')[880,1320].forEach((f,i)=>tone(f,i*.07,.16,'square',.05));if(k=='tick')tone(1900,0,.03,'square',.035);if(k=='buy')[520,780].forEach((f,i)=>tone(f,i*.06,.12,'triangle',.16));if(k=='win')[523,659,784,1047].forEach((f,i)=>tone(f,i*.09,.25,'triangle',.16))}
// ---- ground: 32 px per block. Each layer has a 256 px sheet of earth, made the first time it is needed
const DECO=TONE.map((_,l)=>[0,1,2].map(v=>{const[a,c]=mk(16),b=(x,y,w,h,f)=>bx(c,x,y,w,h,f);
 if(l==0){if(v<2){b(4,5+v*3,5,4,'#8d7c6d');b(5,4+v*3,3,1,'#c9b9a6');b(4,5+v*3,2,2,'#c9b9a6')}else{pl(c,3,11,12,6,'#5f9c3a');pl(c,8,8,8,12,'#467a2b');b(11,4,2,2,'#8fd05a')}}
 if(l==1){if(v<2){const y=v*3;[[2,9],[3,8],[4,7],[5,7],[6,8],[7,9],[8,9],[9,8],[10,7],[11,7],[12,6]].forEach(([x,z],i)=>{b(x,z-y+2,1,3,i%3?'#f09a9c':'#d8727a');b(x,z-y+4,1,1,'#a8505a')});b(13,8-y,1,1,INK)}else{b(5,6,5,4,'#3d2417');b(6,7,3,2,'#22120b')}}
 if(l==2){if(v<2){b(3,7,9,2,'#f0a07c');b(5,6,4,1,'#ffc3a3');b(4,9,7,1,'#8c3a24')}else{b(6,4,4,8,'#8c3a24');b(6,4,3,6,'#e07a55')}}
 if(l==3){const k=['#c9ad6c','#8f7438','#453314'];pl(c,0,4+v*2,7,7,k[1],2);pl(c,7,7,15,4+v*4,k[1],2);pl(c,0,4+v*2,7,7,k[0]);pl(c,7,7,15,4+v*4,k[0]);pl(c,7,8,5,15,k[1]);pl(c,10,8,12,13,k[1])}
 if(l==4){const w='#fff3d8',s='#cdb083';if(v==0){pl(c,4,11,11,4,w,2);for(const[x,y]of[[2,11],[4,13],[11,2],[13,4]])b(x,y,2,2,w);pl(c,5,12,12,5,s)}if(v==1){disc(c,7,6,4,w);b(5,10,5,3,w);b(5,6,2,2,INK);b(9,6,2,2,INK);b(7,8,1,1,INK);b(6,11,1,2,s);b(8,11,1,2,s)}if(v==2){disc(c,8,8,5,w);disc(c,8,8,4,s);disc(c,8,8,3,w);disc(c,8,8,1,s);b(8,3,1,3,s);b(3,8,3,1,s)}}
 if(l==5){const w='#eafaff';if(v<2){b(7,2,1,12,w);b(2,7,12,1,w);pl(c,4,4,11,11,'#bfe6f7');pl(c,11,4,4,11,'#bfe6f7');b(7,7,1,1,'#fff')}else{pl(c,3,3,8,8,w);pl(c,8,8,7,14,w);pl(c,8,8,13,6,'#bfe6f7')}}
 if(l==6){const q=[['#ff8ae2','#ffd1f4','#b8479c'],['#7deaff','#e2fcff','#3597b8'],['#ffe27a','#fff8d0','#c2902c']][v];for(const[x,h]of[[3,6],[7,10],[11,7]]){b(x,14-h,3,h,q[0]);b(x,14-h,1,h,q[1]);b(x+2,14-h,1,h,q[2]);b(x+1,13-h,1,1,q[1])}}
 if(l==7){const q=v?['#7dffc8','#d8fff0','#2fb58a']:['#d4ff6b','#f6ffd0','#86b52c'];for(const[x,y]of v<2?[[2,5],[9,8]]:[[5,5]]){b(x+2,y+3,2,5,'#dff7ea');b(x,y+1,6,2,q[0]);b(x+1,y,4,1,q[0]);b(x+1,y+1,1,1,q[1]);b(x+4,y+2,2,1,q[2])}}
 if(l==8){if(v<2){b(4,6,7,5,'#2a0f0c');b(5,5,4,1,'#43201a');b(5,7,3,2,'#6e3226')}else{disc(c,8,8,3,'#f0661a');disc(c,8,8,2,'#ffc13d');b(7,7,1,1,'#fff6c9')}}
 if(l==9){b(5,5,6,6,v?'#fff0a8':'#ff9a2e');b(6,4,4,8,v?'#fff0a8':'#ff9a2e');b(6,5,2,2,'#fff');b(9,10,2,1,'#a86a12')}
 return hi(a,1)}));
const SH=256,BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],SPEC={},CRACK=[1,2,3].map(n=>{const[a,c]=mk(16),k='#120705';pl(c,8,2,6,6,k);pl(c,6,6,9,9,k);if(n>1){pl(c,9,9,14,10,k);pl(c,9,9,8,13,k)}if(n>2){pl(c,6,6,2,8,k);pl(c,2,8,3,13,k);pl(c,12,10,13,14,k);pl(c,8,2,12,4,k)}return hi(a,1)});
{let a,c;
 SPEC[2]=art(['..CCCCCCCCCC..','.LLLLLLLLLLLL.','.CCCCCCCCCCCC.','DCCCCCCCCCCCCD','DccccYYYYccccD','DDDDDYKKYDDDDD','DCCCCYKKYCCCCD','DCCCCCYYCCCCCD','DccccccccccccD','DCCCCCCCCCCCCD','DDDDDDDDDDDDDD']);
 SPEC[3]=art(['.......YW.....','.......K......','.RRR.RRRR.RRR.','.PRr.RPRr.PRr.','.PRr.RPRr.PRr.','WWWWWWWWWWWWWW','WKKKWKWWKWKKKW','WWKWWKKWKWWKWW','WWKWWKWKKWWKWW','WWWWWWWWWWWWWW','.PRr.RPRr.PRr.','.rrr.rrrr.rrr.']);
 SPEC[4]=art(['......Y......','.....YwY.....','.....YwY.....','....YwwYY....','YYYYwwYYYYYYy','.YwwYKYYKYYy.','..YYYKYYKYy..','...YYYYYYy...','...YYYYYYy...','..YYYYyYYYy..','..YYyy.yyYy..','..yy.....yy..']);
 [a,c]=mk(18);disc(c,8,8,7,'#8b5a3a');disc(c,7,7,6,'#a56d46');disc(c,5,4,3,'#c98d60',2);for(const x of[3,10]){bx(c,x,6,4,4,'#fff');bx(c,x+1+(x<5),7,2,3,INK)}pl(c,3,4,6,6,INK);pl(c,13,4,10,6,INK);bx(c,6,12,6,1,INK);bx(c,5,13,1,1,INK);bx(c,12,13,1,1,INK);SPEC[5]=line(a)}
for(const k in SPEC)SPEC[k]=hi(SPEC[k]);
function vn(x,y,f,s){const n=SH/f,a=x/f,b=y/f,i=a|0,j=b|0;let u=a-i,v=b-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(p,q)=>hash(p%n+s*37,q%n+s*11);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
const VEIN=[,,['#7a3a28','#8f4a34'],,,['#8fd0ea','#4f7f9c'],['#b07aff','#5f3c96'],['#4be0b0','#1f7a68'],['#ffc13d','#d8480f'],['#fff3b0','#f0b030']];
const sheets={};function sheet(l,dark){const k=l+(dark?'d':'');if(sheets[k])return sheets[k];const[a,c]=mk(SH),m=TONE[l],im=c.createImageData(SH,SH),base=dark?mix(m,'#0c0709',.7):m,
 ramp=[-3,-2,-1,0,1,2,3].map(i=>rgb(i<0?mix(base,'#000000',-i*(dark?.11:.085)):mix(base,dark?m:'#ffd9b0',i*(dark?.07:.045)))),vein=!dark&&VEIN[l]?.map(rgb),sd=l*3+(dark?50:1);
 for(let y=0;y<SH;y++)for(let x=0;x<SH;x++){const big=vn(x,y,64,sd),mid=vn(x,y*2%SH,16,sd+1),fine=vn(x,y,4,sd+2);let v=(big-.5)*3.4+(mid-.5)*3.2+(fine-.5)*2.6+(BAY[(y&3)*4+(x&3)]-7.5)/22;let q=ramp[clamp(Math.round(v)+3,0,6)];
  if(vein){const r=Math.abs(vn(x,y,32,sd+5)-.5)+Math.abs(mid-.5)*.05;if(r<.012&&big>.42)q=vein[0];else if(r<.024&&big>.42)q=vein[1]}const i=(y*SH+x)*4;im.data[i]=q[0];im.data[i+1]=q[1];im.data[i+2]=q[2];im.data[i+3]=255}c.putImageData(im,0,0);
 const P=(i,s)=>10+hash(i,l*7+s)*(SH-24)|0;
 if(dark){for(let i=0;i<26;i++){const x=P(i,1),y=P(i,2),r=4+hash(i,5)*9|0;disc(c,x,y,r,mix(base,'#000000',.3),r*.6);disc(c,x-1,y-2,r-2,mix(base,m,.1),r*.6-2)}for(let i=0;i<9;i++){let x=P(i,3),y=P(i,4);for(let j=0;j<22;j++){bx(c,x,y+j,1,1,mix(base,'#000000',.35));if(hash(i,j)>.7)x+=hash(j,i)>.5?1:-1}}return sheets[k]=a}
 // layered streaks, stones with a lit side, little cracks
 for(let i=0;i<26;i++){const x=P(i,1),y=P(i,2),w=5+hash(i,8)*16|0;bx(c,x,y,w,1,mix(m,'#000000',.24));bx(c,x+2,y+1,w-5,1,mix(m,'#ffd9b0',.1))}
 for(let i=0;i<30;i++){const x=P(i,11),y=P(i,12),r=i<7?4+hash(i,4)*3|0:1+hash(i,4)*2|0,s=mix(m,['#a59a92','#8b7f78','#c2b19c'][i%3],.5);disc(c,x,y+1,r+1,mix(m,'#000000',.45),r*.75+1);disc(c,x,y,r,s,r*.75);if(r>1){disc(c,x-r*.25,y-r*.25,r*.6,mix(s,'#ffffff',.22),r*.4);bx(c,x-r*.4,y-r*.45,2,1,mix(s,'#ffffff',.6));bx(c,x+r*.2,y+r*.4,2,1,mix(s,'#000000',.3))}}
 for(let i=0;i<34;i++)bx(c,P(i,21),P(i,22),1+(i&1),1,['#d8c7b2','#d8c7b2','#e8a08a','#d9c08a','#fff0d6','#dff6ff','#f0c8ff','#b8ffdc','#ffb34d','#fff6c9'][l]);
 return sheets[k]=a}
// what grows on tunnel floors, by layer: light, mid, dark, plus a second colour for flowers and caps
const GR=[['#8fe85a','#3fae34','#226b26','#ff7a9c'],['#a6dc56','#5a9e30','#33601f','#ffb0b8'],['#c8d84e','#7d9a2c','#4c5f1c','#ffe27a'],['#9ad05a','#4c8f34','#2b5a24','#ffffff'],['#d6dc7a','#8f9a46','#565f2a','#fff3d8'],['#eafcff','#9fd8ea','#4f8fae','#ffffff'],['#d8a8ff','#8f5cd0','#503088','#ff9af0'],['#8fffd0','#22b48c','#0f6252','#d4ff6b'],['#ffc24d','#e0601c','#7c2410','#fff0a0'],['#fff6b8','#ffcf45','#b87a14','#ffffff']];
function turf(c,X,Y,x,l){const[a,b,d]=GR[l];bx(c,X,Y,32,7,b);bx(c,X,Y,32,2,a);for(let j=0;j<32;j++){const h=hash(x*32+j,l+3),k=3+hash((x*32+j)>>2,l+9)*9|0;bx(c,X+j,Y+7,1,k>>1,b);bx(c,X+j,Y+7+(k>>1),1,(k+1)>>1,d);if(h>.55)bx(c,X+j,Y+2,1,1+h*3|0,a);if(h<.25)bx(c,X+j,Y+3,1,4,d);if(h>.9)bx(c,X+j,Y+7+k,1,2,d)}}
function plant(c,X,Y,x,y,l){const[a,b,d,f]=GR[l],B=Y+32;for(let j=0;j<32;j+=1){const h=hash(x*32+j,y+77);if(h>.5){const k=1+(h-.5)*9|0;bx(c,X+j,B-k,1,k,h>.8?a:b)}}
 const h=hash(x,y+5),px=X+9+hash(x,y+6)*14|0;if(h>.5)return;
 if(l==4&&h<.16){bx(c,px-5,B-8,11,7,'#fff3d8');bx(c,px-4,B-10,9,2,'#fff3d8');bx(c,px-3,B-6,2,3,INK);bx(c,px+2,B-6,2,3,INK);bx(c,px-3,B-2,1,2,'#cdb083');bx(c,px,B-2,1,2,'#cdb083');bx(c,px+3,B-2,1,2,'#cdb083');return}
 if(l==6||l==5&&h<.2||l==9&&h<.2){for(const[u,k]of[[-5,8],[0,15],[5,10]]){bx(c,px+u-2,B-k,4,k,b);bx(c,px+u-2,B-k,1,k,a);bx(c,px+u+1,B-k,1,k,d);bx(c,px+u-1,B-k-2,2,2,a)}return}
 if(l==7||l==1&&h<.25||l==8){for(const[u,k,r]of[[-4,11,5],[5,7,4]]){bx(c,px+u-1,B-k,3,k,'#e9dccb');bx(c,px+u+1,B-k,1,k,'#b5a695');disc(c,px+u,B-k,r,l==1?'#e0523e':l==8?'#ff8a2e':'#3ee0a8',3);bx(c,px+u-r,B-k+1,r*2+1,3,'#00000030');bx(c,px+u-2,B-k-2,2,1,'#fff');bx(c,px+u+2,B-k-1,1,1,'#fff')}return}
 if(h<.28){for(const[u,k]of[[-4,9],[1,14],[6,8]]){bx(c,px+u,B-k,1,k,d);bx(c,px+u-2,B-k*.5,2,1,b);bx(c,px+u-1,B-k-1,3,3,f);bx(c,px+u-2,B-k,5,1,f);bx(c,px+u,B-k,1,1,'#ffcf45')}return}
 for(let j=-7;j<8;j+=2){const k=6+hash(j+9,x)*11|0;pl(c,px+j*.5,B,px+j,B-k,j&2?a:b)}}
function hang(c,X,Y,x,y,l){const h=hash(x,y+15);if(h>.42)return;const px=X+5+hash(x,y+16)*22|0,m=TONE[l];
 if(l>=5&&l!=7||h<.1){for(const[u,k]of[[-5,7],[0,15],[5,9]])for(let j=0;j<k;j++){const w=Math.max(1,(k-j)/3.2|0);bx(c,px+u-(w>>1),Y+j,w,1,j<2?mix(m,'#ffffff',.12):mix(m,l==5?'#dff6ff':'#000000',.3))}return}
 for(const u of[-6,0,5]){const k=7+hash(x+u,y)*18|0;let w=px+u;for(let j=0;j<k;j++){bx(c,w,Y+j,j<4?2:1,1,l==7?'#2a8a72':mix(m,'#d8b080',.38));if(hash(j,x+u)>.72)w+=hash(u+9,j)>.5?1:-1}if(l==7){bx(c,w-1,Y+k,3,3,'#8fffd0');bx(c,w,Y+k+1,1,1,'#fff')}}}
const AO=(()=>{const g=(w,h,f)=>{const[a,c]=mk(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f(x,y)+(BAY[(y&3)*4+(x&3)]-7.5)/90;if(v>0)bx(c,x,y,1,1,`rgba(4,1,3,${Math.round(v*9)/9})`)}return a};return{u:g(32,14,(x,y)=>.66*(1-y/14)),l:g(9,32,x=>.5*(1-x/9)),r:g(9,32,x=>.5*(x+1)/9)}})();
function block(c,X,Y,x,y){const l=layer(x,y),u=(x&7)*32,v=(y&7)*32,t=at(x,y),m=TONE[l],up=at(x,y-1),dn=at(x,y+1),lf=at(x-1,y),rt=at(x+1,y);
 if(!t){c.drawImage(sheet(l,1),u,v,32,32,X,Y,32,32);if(up)c.drawImage(AO.u,X,Y);if(lf)c.drawImage(AO.l,X,Y);if(rt)c.drawImage(AO.r,X+23,Y);if(up)hang(c,X,Y,x,y,l);if(dn)plant(c,X,Y,x,y,layer(x,y+1));return}
 c.drawImage(sheet(l,0),u,v,32,32,X,Y,32,32);if(y>0){const a=layer(x,y-1);if(a!=l)for(let j=0;j<32;j+=2){const d=3+hash((x*16+j/2)>>1,y)*13|0;c.drawImage(sheet(a,0),u+j,v,2,d,X+j,Y,2,d)}}
 if(t==1&&y>0&&hash(x+y*7,y+300)<[.13,.12,.1,.14,.12,.09,.16,.17,.08,.1][l])c.drawImage(DECO[l][hash(y,x+310)*3|0],X,Y);
 const b=mix(m,'#0c0709',.78),lit=mix(m,'#ffb070',.24),rough=(j,s)=>1+hash(j>>1,s)*2.6|0;
 if(!dn){for(let j=0;j<32;j++){const k=rough(j+x*32,y+40);bx(c,X+j,Y+25,1,7-k,lit);if(hash(j+x*32,y)>.5)bx(c,X+j,Y+23,1,2,lit);bx(c,X+j,Y+31-k,1,1,mix(m,'#000000',.35));bx(c,X+j,Y+32-k,1,k,b)}}
 if(!lf)for(let j=0;j<32;j++){const k=rough(j+y*32,x+60);bx(c,X,Y+j,k,1,b);bx(c,X+k,Y+j,2,1,mix(m,'#000000',.38));bx(c,X+k+2,Y+j,1,1,lit)}
 if(!rt)for(let j=0;j<32;j++){const k=rough(j+y*32,x+90);bx(c,X+32-k,Y+j,k,1,b);bx(c,X+30-k,Y+j,2,1,mix(m,'#000000',.38))}
 if(t>1){const s=SPEC[t];disc(c,X+16,Y+17,15,'#00000038');c.drawImage(s,X+(32-s.width>>1),Y+(32-s.height>>1))}const d=hp(x,y);if(d<.99)c.drawImage(CRACK[d<.4?2:d<.7?1:0],X,Y);if(!up)turf(c,X,Y,x,l)}
// finished ground is kept in 8 by 8 block pictures, and only the ones that change are drawn again
const tilesC=new Map(),ALL64=[...Array(64).keys()];function touch(x,y){for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const t=tilesC.get(((x+a)>>3)+','+((y+b)>>3));if(t&&t.d!==1)(t.d||=new Set).add((y+b&7)*8+(x+a&7))}}
let budget=0;
function ground(cx,cy){const k=cx+','+cy;let t=tilesC.get(k);if((!t||t.d===1)&&performance.now()>budget)return cy<0?null:t&&t.a&&!t.fresh?t.a:sheet(layer(cx*8+4,cy*8+4),0);if(!t){if(tilesC.size>290){const o=tilesC.keys().next().value,r=tilesC.get(o);tilesC.delete(o);t={a:r.a,c:r.c,d:1,fresh:1}}else{const[a,c]=mk(256);t={a,c,d:1,fresh:1}}tilesC.set(k,t)}else{tilesC.delete(k);tilesC.set(k,t)}
 if(t.d){const c=t.c,L=t.d===1?ALL64:t.d;t.d=0;t.fresh=0;for(const n of L){const i=n&7,j=n>>3,y=cy*8+j,X=i*32,Y=j*32;c.save();c.beginPath();c.rect(X,Y,32,32);c.clip();c.clearRect(X,Y,32,32);if(y>=0)block(c,X,Y,cx*8+i,y);else if(y==-1)plant(c,X,Y,cx*8+i,y,0);c.restore()}}return t.a}
const tree=(()=>{const[a,c]=mk(62,76);bx(c,27,40,8,36,'#7a4a26');bx(c,27,40,2,36,'#a86d3c');bx(c,33,40,2,36,'#54301a');pl(c,28,48,18,40,'#7a4a26',3);pl(c,33,46,43,38,'#54301a',3);for(let i=0;i<6;i++)bx(c,30,46+i*5,2,2,'#54301a');
 const B=[[31,20,17],[16,30,13],[46,30,13],[31,36,14],[20,17,11],[43,18,11]];for(let y=0;y<60;y++)for(let x=0;x<62;x++){let s=-9;for(const[u,v,r]of B){const d=Math.hypot(x-u,y-v);if(d<r+(hash(x>>1,y>>1)-.5)*2.5)s=Math.max(s,(v-y)/r*1.1+(u-x)/r*.5)}if(s>-9){s+=(hash(x>>1,y)-.5)*1.1;bx(c,x,y,1,1,s>.85?'#a5ec76':s>.25?'#5cc155':s>-.5?'#35934a':'#21683c')}}return line(a)})();
const house=(()=>{const[a,c]=mk(64,62);bx(c,46,4,8,16,'#a3543c');bx(c,46,4,8,2,'#d5775a');bx(c,8,26,48,36,'#f6e3bb');for(let y=30;y<62;y+=5)bx(c,8,y,48,1,'#dcbf8c');bx(c,8,26,48,3,'#b9965f');bx(c,8,26,2,36,'#fff6dc');bx(c,54,26,2,36,'#c9a874');
 for(let y=0;y<20;y++){const w=10+y*1.35|0;bx(c,32-w,8+y,w*2,1,y%4==3?'#a32318':y%4==0?'#ff7a5c':'#e8432e');if(y%4==3)for(let x=32-w+(y%8);x<32+w;x+=8)bx(c,x,8+y-3,1,3,'#b92d1e')}
 bx(c,14,35,16,14,'#7a4a26');bx(c,16,37,12,10,'#7fd4f7');bx(c,16,37,12,3,'#d4f3ff');bx(c,21,37,2,10,'#7a4a26');bx(c,12,49,20,3,'#a86d3c');for(let i=0;i<4;i++)bx(c,13+i*5,46,3,3,['#ff6b8b','#ffd02e'][i%2]);
 bx(c,38,38,12,24,'#274c9c');bx(c,39,39,10,23,'#3f78d8');bx(c,41,41,6,7,'#6ea3f5');bx(c,46,51,2,2,'#ffd02e');return line(a)})();
const sign=(()=>{const[a,c]=mk(74,42);bx(c,9,22,5,20,'#7a4a26');bx(c,9,22,1,20,'#a86d3c');bx(c,60,22,5,20,'#7a4a26');bx(c,60,22,1,20,'#a86d3c');bx(c,1,1,72,28,'#7a4a26');bx(c,3,3,68,24,'#c98a45');bx(c,3,3,68,2,'#eab06a');bx(c,3,14,68,1,'#a86d3c');for(let i=0;i<9;i++)bx(c,5+hash(i,1)*60,7+hash(i,2)*17,5,1,'#b57636');for(const x of[4,68])for(const y of[5,23])bx(c,x,y,2,2,'#54301a');return line(a)})();
const puff=(()=>{const[a,c]=mk(56,22);for(const[x,y,r]of[[14,14,7],[26,10,9],[38,13,7],[46,16,5],[8,17,4]])disc(c,x,y,r,'#fff');c.globalCompositeOperation='source-atop';bx(c,0,16,56,6,'#d3edfb');for(let x=0;x<56;x+=2)bx(c,x+(x>>1&1),15,1,1,'#d3edfb');return a})();
const TREE=hi(tree),HOUSE=hi(house),SIGN=hi(sign),PUFF=hi(puff,1);
const BUSH=(()=>{const[a,c]=mk(54,30);for(const[x,y,r]of[[12,18,10],[26,14,13],[40,19,10]])for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const h=hash(x+i>>1,y+j>>1);if(Math.hypot(i,j)>r-h*2)continue;const s=(-j-i*.4)/r+h*.8-.4;bx(c,x+i,y+j,1,1,s>.7?'#a5ec76':s>.15?'#5cc155':s>-.45?'#35934a':'#21683c')}for(const[x,y]of[[14,14],[27,8],[35,17],[22,20],[43,15]]){bx(c,x,y,3,3,'#e8432e');bx(c,x,y,1,1,'#ffb0a0')}return line(a)})(),FENCE=(()=>{const[a,c]=mk(64,28);for(const y of[8,17]){bx(c,0,y,64,4,'#c98a45');bx(c,0,y,64,1,'#eab06a');bx(c,0,y+3,64,1,'#8a5426')}for(let x=5;x<64;x+=16){bx(c,x,3,6,25,'#b87838');bx(c,x,3,1,25,'#eab06a');bx(c,x+5,3,1,25,'#7a4a20');bx(c,x+1,1,4,2,'#eab06a')}return a})();
// hills are wide pictures that repeat
const HILL=[[128,'#8cc9d8','#a9dfe8',0],[90,'#62b886','#86d898',1],[48,'#3c9a59','#63c46a',2]].map(([h,f,t,n])=>{const[a,c]=mk(1024,190);for(let x=0;x<1024;x++){const q=x/1024*Math.PI*2,y=190-h-Math.round(Math.sin(q*(2+n)+n*2)*20+Math.sin(q*(5+n*2)+n)*7+Math.sin(q*17+n)*2);for(let j=y;j<190;j++){const d=j-y,v=vn(x%256,j%256,16,n+70)+d/140;bx(c,x,j,1,1,d<3?t:v>1.05?mix(f,'#173f3a',.22):v<.45?mix(f,t,.45):f)}
 if(n&&x%(n==1?13:26)==0&&hash(x,n)>.42){const k=n==1?9:20;for(let j=0;j<k;j++){const w=1+(j%5)+(j*.34|0)*1;bx(c,x-w,y-k+j+2,w*2+1,1,mix(f,'#123a34',.45));bx(c,x-w,y-k+j+2,w,1,mix(f,'#123a34',.2))}}}return a});
// ---- drawing
let W=1,H=1,T=48,DP=1,Z=1.5,lw=1,lh=1,zoom=1,zNow=0,BT=48;const cam={x:.5,y:-1},[low,q]=mk(1);
const SKY=(()=>{const[a,c]=mk(64,440),S5=['#2478d0','#2f8be2','#4fa9f0','#78c4f7','#a8ddfa','#d9f2fb'];for(let y=0;y<440;y++)for(let x=0;x<64;x++){const v=y/440*5.4+(BAY[(y&3)*4+(x&3)]-7.5)/16;bx(c,x,y,1,1,S5[clamp(Math.round(v),0,5)])}return a})(),
DARK=(()=>{const[a,c]=mk(256),g=c.createRadialGradient(128,128,22,128,128,150);g.addColorStop(0,'#05020600');g.addColorStop(.55,'#05020660');g.addColorStop(1,'#050206d8');c.fillStyle=g;c.fillRect(0,0,256,256);return a})(),
LAMP=(()=>{const[a,c]=mk(256),g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#ffd9903c');g.addColorStop(.4,'#ffb86020');g.addColorStop(1,'#ffb86000');c.fillStyle=g;c.fillRect(0,0,256,256);return a})();
function size(){const r=$('view').getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);DP=Math.min(2.5,devicePixelRatio||1);cv.width=W*DP;cv.height=H*DP;BT=clamp(Math.sqrt(W*H)/15,34,60);ZMIN=Math.max(.12,U*Math.sqrt(W*H)/3700/BT);setZoom(zoom)}
// at rest the picture is scaled by halves, so pixels stay even
let ZMIN=.14;const ZMAX=6;let K=1;
function scale(){const w=Math.max(6,BT*zNow_())*DP/U;K=w<1?Math.min(8,Math.ceil((DP>1.4?1.5:1)/w-.01)):1;Z=Math.abs(zNow-zoom)<.004&&w>1?Math.round(w*2)/2:w;T=U*Z/DP;const a=Math.ceil(cv.width/Z),b=Math.ceil(cv.height/Z);lw=a;lh=b;const c=Math.ceil(a/K),d=Math.ceil(b/K);if(low.width!=c||low.height!=d){low.width=c;low.height=d}q.setTransform(1/K,0,0,1/K,0,0);q.imageSmoothingEnabled=K>1}
function zNow_(){return zNow||(zNow=zoom)}
function setZoom(z,now){zoom=S.zoom=clamp(z,ZMIN,ZMAX);if(now)zNow=zoom;scale();const t=$('z0');t.textContent=Math.round(zoom*100)+'%';$('zi').disabled=zoom>=ZMAX;$('zo').disabled=zoom<=ZMIN}
const ro=new ResizeObserver(size);ro.observe($('view'));const spr=(s,x,y)=>q.drawImage(s,Math.round(x),Math.round(y));
function sky(oy){for(let x=0;x<lw;x+=64)q.drawImage(SKY,x,oy-440);if(oy>440)bx(q,0,0,lw,oy-440,'#2478d0');const px=-cam.x*U,sx=Math.round(lw*.8),sy=oy-215;
 disc(q,sx,sy,34,'#ffe98a30');disc(q,sx,sy,27,'#ffe98a');disc(q,sx,sy,23,'#fff3b8');disc(q,sx-4,sy-4,15,'#fffbe6');for(let i=0;i<12;i++){const a=i*Math.PI/6+(CALM?0:time*.06),r=38+(i&1)*6;bx(q,sx+Math.cos(a)*r,sy+Math.sin(a)*r,3,3,'#ffe98a')}
 const w=230*8;for(let i=0;i<8;i++){const x=(((i*230+px*.12+(CALM?0:time*4))%w)+w)%w-120;if(x<lw)spr(PUFF,x,oy-205-hash(i,3)*150)}
 HILL.forEach((h,n)=>{let x=Math.round(px*[.12,.28,.5][n])%1024;if(x>0)x-=1024;for(;x<lw;x+=1024)q.drawImage(h,x,oy-190)})}
const AMB=[];function ambient(dt,ox,oy){if(CALM)return;const l=layer(Math.floor(P.x),Math.max(0,Math.floor(P.y))),C=P.y<1?'#ffffff':['#d8b890','#d8a890','#e09a80','#cdbb80','#f0dfc0','#f2fdff','#f0b8ff','#a8ffd0','#ffa63d','#fff3b0'][l];
 if(AMB.length<34&&R()<.6)AMB.push({x:cam.x+(R()-.5)*lw/U,y:cam.y+(R()-.5)*lh/U,t:2+R()*3,v:l==5?.7:l>6?-.55:.12,p:R()*6,z:l>4?2:1});for(let i=AMB.length;i--;){const o=AMB[i];o.t-=dt;o.y+=o.v*dt;o.x+=Math.sin(o.p+time*2)*dt*.35;if(o.t<0){AMB.splice(i,1);continue}if(o.y<0?P.y<1:!at(Math.floor(o.x),Math.floor(o.y))){const z=o.t%1>.75?o.z+1:o.z;q.globalAlpha=Math.min(1,o.t)*(l>4?.9:.5);bx(q,ox+o.x*U,oy+o.y*U,z,z,C)}}q.globalAlpha=1}
function digger(P,ox,oy,shadow){const mx=Math.round(ox+P.x*U),my=Math.round(oy+(P.y+HH)*U),fr=P.jet?1:!P.ground?2:Math.abs(P.dx)>.2?[2,1][(P.walk*.5|0)%2]:0,bob=fr==1&&!P.jet?-2:!fr&&Math.sin(time*3)>0?-1:0;shadow(P.x,P.y,11);
 q.save();q.translate(mx,my);q.scale(P.face,1);if(P.jet){const f=7+R()*8|0;bx(q,-6,-3,12,f*.6,'#e0601c');bx(q,-4,-2,8,f*.85,'#ffb03d');bx(q,-2,-1,4,f,'#fff6c9')}q.drawImage(man(P.hat,P.top,P.boots,fr),-16,-44+bob);
 const I=ITEM[P.tool],kind=I?I.k:'',steady=/drill|jack|laser|saw|orb|chain|cannon|camera|dryer/.test(kind),A=P.ang-(steady?0:P.sw*1.5-.3);q.translate(2,-12+bob);
 if(I&&!steady&&P.sw>.45&&!CALM){q.globalAlpha=(P.sw-.45)*.9;for(let i=0;i<9;i++){const a=A+.25+i*.09,r=40+(i&1);bx(q,Math.cos(a)*r,Math.sin(a)*r,4,4,'#ffffff')}q.globalAlpha=1}
 q.rotate(Math.round(A/.098)*.098);if(I){if(kind=='laser'&&P.sw>.2){bx(q,40,-3,46,6,'#ff3df080');bx(q,40,-1,46,3,'#fff')}q.drawImage(I.img,steady&&P.sw>.3?R()*4|0:0,-20)}disc(q,0,0,3,INK);disc(q,0,0,2,'#e9edff');if(!I){bx(q,3,-2,8,4,INK);bx(q,3,-1,8,2,'#e9edff')}q.restore();}
function fxDraw(ox,oy){const M=q.imageSmoothingEnabled;for(const f of fx){const u=f.t/f.T,I=f.I,g=f.g,tint=f.col||RAR[I.r][1],H=heads(f,u),B=heads(f,u-.05),img=I.cat?I.img:I.img,pic=I.cat||!g.v||g.v=='i';
  if(!CALM)for(let k=3;k;k--){q.globalAlpha=.13*(4-k);for(const[x,y,r]of heads(f,u-k*.045))disc(q,ox+x*U,oy+y*U,r*U*(1-k*.14),tint)}
  H.forEach(([x,y,r,c],i)=>{const X=ox+x*U,Y=oy+y*U,z=r*U;if(X<-z*2||X>lw+z*2||Y<-z*2||Y>lh+z*2)return;const col=c||(pic?0:g.v);q.globalAlpha=CALM?.35:.55;disc(q,X,Y,z,col||tint);q.globalAlpha=1;
   if(col){disc(q,X,Y,z*.8,col);disc(q,X-z*.2,Y-z*.25,z*.42,mix(col.length==7?col:'#ffffff','#ffffff',.55));for(let k=0;k<4;k++){const a=k*1.57+f.t*9;bx(q,X+cs(a)*z*.9,Y+sn(a)*z*.9,3,3,'#ffffff')}if(!c&&f.col==null&&!I.cat&&H.length<4&&z>20){const w=z*1.5;q.save();q.translate(X,Y);q.rotate(f.t*6);q.drawImage(img,-w/2,-w*img.height/img.width/2,w,w*img.height/img.width);q.restore()}return}
   const p=B[i]||[x,y-1],a=g.sp?f.t*g.sp*TAU*(f.dir==1?-1:1):Math.atan2(y-p[1],x-p[0]),w=Math.max(20,z*(I.cat?2:2.5)),h=w*img.height/img.width;q.save();q.translate(X,Y);if(I.cat&&!g.sp){if(x<p[0])q.scale(-1,1)}else if(!I.cat||g.sp){q.rotate(Math.round(a/.196)*.196);if(!g.sp&&Math.abs(a)>1.6)q.scale(1,-1)}q.drawImage(img,-w/2,-h/2,w,h);q.restore()})}
 for(const w of waves){if(CALM)break;const d=(1+w.t*26)*U;q.globalAlpha=(1-w.t)*.7;for(let i=0;i<72;i++){const a=i*TAU/72;bx(q,ox+w.x*U+cs(a)*d,oy+w.y*U+sn(a)*d,7,7,i%3?w.c:'#ffffff')}}q.globalAlpha=1;q.imageSmoothingEnabled=M}
function draw(dt){if(Math.abs(zNow_()-zoom)>.004){zNow+=(zoom-zNow)*(1-Math.exp(-dt*12));if(Math.abs(zNow-zoom)<=.004)zNow=zoom;scale()}
 const k=1-Math.exp(-dt*9*Math.max(1,zNow*1.6));cam.x+=(P.x-cam.x)*k;cam.y+=(P.y-cam.y)*k;const s=CALM?0:shake*9,ox=Math.round(lw/2-cam.x*U+(R()-.5)*s),oy=Math.round(lh/2-cam.y*U+(R()-.5)*s);
 if(oy>0){sky(oy);for(let x=-34;x<38;x+=2)if((x<-10||x>11)&&hash(x,2)>.3)spr(FENCE,ox+x*U,oy-27);for(const x of[-9.4,7.8,-16,16,24,-25])spr(TREE,ox+x*U,oy-151);spr(HOUSE,ox-6.6*U,oy-123);spr(SIGN,ox+2.1*U,oy-83);for(const x of[-2.4,-12,12.4,20,-20,6.6])spr(BUSH,ox+x*U,oy-29)}
 budget=performance.now()+9;for(let cy=Math.max(-1,Math.floor(-oy/256));cy*256+oy<lh;cy++)for(let cx=Math.floor(-ox/256);cx*256+ox<lw;cx++){const t=ground(cx,cy);if(t)q.drawImage(t,ox+cx*256,oy+cy*256)};
 if(P.dx||P.dy){const tx=Math.floor(P.x+P.dx),ty=Math.floor(P.y+P.dy);if(at(tx,ty)){const X=ox+tx*U,Y=oy+ty*U,f='#efe6df';for(const[a,b]of[[0,0],[24,0],[0,30],[24,30]])bx(q,X+a,Y+b,8,2,f);for(const[a,b]of[[0,0],[30,0],[0,24],[30,24]])bx(q,X+a,Y+b,2,8,f)}}
 const dk=clamp(P.y/20,0,1),PX=ox+P.x*U,PY=oy+P.y*U;if(dk>0){const r=Math.max(lw,lh)*1.25;q.globalAlpha=dk*.72;q.drawImage(DARK,PX-r/2,PY-r/2,r,r);q.globalCompositeOperation='lighter';q.globalAlpha=dk;q.drawImage(LAMP,PX-200,PY-200,400,400);q.globalCompositeOperation='source-over';q.globalAlpha=1}
 ambient(dt,ox,oy);const shadow=(x,y,w)=>{let j=Math.floor(y);for(let i=0;i<4&&!at(Math.floor(x),j);i++)j++;if(at(Math.floor(x),j)||j>=0)bx(q,ox+x*U-w,oy+j*U-1,w*2,3,'#0000004a')};
 pets.forEach(o=>{const m=ITEM[o.id]?.img;if(!m)return;shadow(o.x,o.y,9);q.save();q.translate(Math.round(ox+o.x*U+(o.hit||0)*o.dx*4),Math.round(oy+(o.y+.5)*U+(o.hit||0)*o.dy*4));if((o.f||1)<0)q.scale(-1,1);if(frenzy>0&&!CALM)for(let i=0;i<4;i++)bx(q,-16+hash(i,time*9|0)*32,-30+hash(i+5,time*9|0)*28,2,2,'#ffe27a');const br=Math.sin(time*6+o.x)>0?1:0;q.drawImage(m,-(m.width>>1),1-m.height-br);q.restore()});
 for(const o of pals.values()){for(const[id,x,y,f]of o.pets){const m=ITEM[id].img;q.save();q.translate(Math.round(ox+x*U),Math.round(oy+(y+.5)*U));if(f<0)q.scale(-1,1);q.drawImage(m,-(m.width>>1),1-m.height);q.restore()}digger(o,ox,oy,shadow)}
 P.tool=S.tool;P.hat=S.hat;P.top=S.top;P.boots=S.boots;digger(P,ox,oy,shadow);
 for(const p of parts){const z=Math.max(1,Math.round(p.s*U*Math.min(1,p.t*3))),X=Math.round(ox+p.x*U),Y=Math.round(oy+p.y*U);bx(q,X,Y,z,z,p.c);if(z>3){bx(q,X,Y,z,1,'#ffffff40');bx(q,X,Y+z-1,z,1,'#00000050')}}
 if(fx.length||waves.length)fxDraw(ox,oy);
 for(const b of beams){const X=Math.max(-2,ox+b.x0*U),X2=Math.min(lw+2,ox+b.x1*U),y=oy+b.y0*U,h=(b.y1-b.y0+1)*U,k=(1-b.t)**2;if(X2<=X)continue;q.globalAlpha=(CALM?.25:.6)*(1-b.t);const z=h*k;bx(q,X,y+(h-z)/2,X2-X,z,b.c);bx(q,X,y+h/2-z*.28,X2-X,z*.56,'#ffffff');for(let i=0;i<50;i++)bx(q,X+((hash(i,3)*3+b.t*(i&1?2:-2)+4)%1)*(X2-X),y+hash(i,4)*h,10+hash(i,5)*26,2,i%3?b.c:'#ffffff');q.globalAlpha=1}
 for(const r of rings){const X=ox+r.x*U,Y=oy+r.y*U,a=r.r*U*(.45+r.t*.65);if(r.t<.3){disc(q,X,Y,a,'#f0661a');disc(q,X,Y,a*.88,'#ffb03d');disc(q,X,Y,a*.62,'#fff6c9')}else for(let i=0;i<90;i++){const g1=i*2.4,d=a*Math.sqrt(hash(i,5)),z=Math.round((1-r.t)*15*hash(i,7))+1;bx(q,X+Math.cos(g1)*d,Y+Math.sin(g1)*d,z,z,['#f0661a','#ffb03d','#6b4a42','#a08078','#fff0c0'][i%5])}}
 g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=Z<1;g.drawImage(low,0,0,low.width*K*Z,low.height*K*Z);g.textAlign='center';
 const txt=(t,X,Y,c,z,o=1)=>{g.font=Math.round(z)+'px "Jersey 15",monospace';X=Math.round(X*Z);Y=Math.round(Y*Z);if(o){g.lineJoin='round';g.lineWidth=z*.24;g.strokeStyle=INK;g.strokeText(t,X,Y)}g.fillStyle=c;g.fillText(t,X,Y)};
 if(oy>0)['Break 1','trillion dirt'].forEach((t,i)=>txt(t,ox+2.1*U+74,oy-54+i*21,INK,21*Z,0));const fs=clamp(T*.62,20,38)*DP;names(txt,ox,oy,dt);for(const f of floats)if(f.t>.12)txt(f.s,ox+f.x*U,oy+f.y*U,f.c,fs)}
// ---- the three pack cards
const DIRT=(()=>{const[a,c]=mk(14);bx(c,1,1,11,11,'#6b4023');bx(c,8,1,4,11,'#4f2d18');bx(c,1,1,11,3,'#4fc43a');bx(c,1,1,11,1,'#8cf06a');for(const[x,h]of[[1,2],[4,1],[6,3],[9,1],[11,2]])bx(c,x,4,1,h,'#2e8a2a');bx(c,3,8,2,1,'#94603a');bx(c,6,10,1,1,'#94603a');return hi(line(a)).toDataURL()})(),coin='<img src="'+DIRT+'" alt="dirt">';
const PK=[['Tools','#ff9a2e','#6a3c18'],['Clothes','#e05cff','#4a1d5e'],['Pets','#2fd49a','#155a48']],cards=[],packPic={},pp=(c,t)=>packPic[c+'-'+t]||=hi(packArt(c,t)).toDataURL();
PK.forEach(([n,a,b],c)=>{const e=document.createElement('div');e.className='card';e.style.cssText=`--a:${a};--b:${b}`;e.innerHTML=`<button class="face" id="pack${c}" aria-label="Open ${n} packs"><span class="art"><i></i><img class="f f1" alt=""><img class="f f2" alt=""><img class="f f3" alt=""><img class="f f4" alt=""><img class="p" alt=""></span><u></u><em></em></button><header><b>${n}</b><button id="dn${c}" aria-label="Cheaper ${n} pack">&lt;</button><s></s><button id="up${c}" aria-label="Better ${n} pack">&gt;</button></header>`;$('cards').append(e);
 cards[c]={e,t:e.querySelector('s'),p:e.querySelector('.p'),f:[...e.querySelectorAll('.f')],c:e.querySelector('em'),dn:$('dn'+c),up:$('up'+c)};$('pack'+c).onclick=()=>openPack(c);$('dn'+c).onclick=()=>tier(c,-1);$('up'+c).onclick=()=>tier(c,1)});
function tier(c,d){audio();S.tier[c]=clamp(S.tier[c]+d,0,MT);snd('tick');cardsUp()}
function cardsUp(){cards.forEach((k,c)=>{const t=S.tier[c];k.t.textContent=ROM[t];k.p.src=pp(c,t);const o=[2,4,3,1].map((r,i)=>{const a=OF(c,Math.min(TOP,t*2+r));return a[i%a.length]});k.f.forEach((f,i)=>f.src=PIC[o[i].id]);k.c.innerHTML=coin+fmt(price(c,t));k.dn.disabled=t==0;k.up.disabled=t==MT})}
// ---- wheel and reveal
const over=$('over'),show=n=>{modal=n;calm();over.hidden=!n;over.className=n;for(const i of['wheel','got','bag','index','menu','win','pals','move'])$(i).hidden=i!=n};
let cur=0,spin=null,wheel=null,last_=null,skip=0;
function close(){if(spin)return;show('');cardsUp();document.activeElement.blur();save()}
const pct=p=>p>=.01?(p*100).toFixed(p>.1?0:1)+'%':'1 in '+fmt(1/p);
function makeWheel(c,t){const O=odds(t,luck()),N=380,rr=168,[a,x]=mk(N),im=x.createImageData(N,N),min=.012;let w=O.map(([r,p])=>Math.max(min,p)),s=w.reduce((a,b)=>a+b,0),z=0;const sl=O.map(([r,p],i)=>{const b=[z,z+=w[i]/s*Math.PI*2];return{r,p,a:b[0],b:b[1]}});
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const dx=i-N/2+.5,dy=j-N/2+.5,d=Math.hypot(dx,dy);if(d>rr)continue;let A=Math.atan2(dy,dx);if(A<0)A+=Math.PI*2;const q=sl.find(s=>A<s.b)||sl[sl.length-1],e=Math.min((A-q.a)*d,(q.b-A)*d),base=RAR[q.r][1];let f=mix(base,'#141018',.28);
  if(q.r>12){const sw=Math.sin(A*9+d*.08+q.r);f=mix(f,sw>.3?'#ffffff':'#1a0a3a',Math.abs(sw)*.3)}if((i+j&1)&&d>92)f=mix(f,'#000000',.05);if(d<92)f=mix(f,'#141018',.34);if(hash(i,j+q.r*3)>.996)f='#ffffff';if(d>rr-6)f=mix(base,'#ffffff',.3);if(e<1.6&&q.b-q.a>.1)f=INK;const v=rgb(f),k=(j*N+i)*4;im.data[k]=v[0];im.data[k+1]=v[1];im.data[k+2]=v[2];im.data[k+3]=255}x.putImageData(im,0,0);
 for(const q of sl){const sp=q.b-q.a;if(sp<.22)continue;const its=OF(c,q.r),n=sp>.9?2:1;for(let k=0;k<n;k++){const A=q.a+sp*(n==1?.5:(k+.5)/2),m=square(its[k%its.length],52);x.drawImage(m,Math.round(N/2+Math.cos(A)*130-26),Math.round(N/2+Math.sin(A)*130-26))}}
 return{c,t,img:a,sl,N,rot:-Math.PI/2-(sl[1]||sl[0]).a-.4}}
const wc=$('wc'),wx=wc.getContext('2d');function paintWheel(){const w=wheel,N=190;wx.imageSmoothingEnabled=false;wx.setTransform(2,0,0,2,0,0);wx.clearRect(0,0,N,N+14);disc(wx,N/2,N/2+10,92,INK);disc(wx,N/2,N/2+10,91,'#3a4a96');disc(wx,N/2,N/2+10,88,'#26326c');disc(wx,N/2,N/2+10,86,INK);
 wx.save();wx.translate(N/2,N/2+10);wx.rotate(w.rot);wx.drawImage(w.img,-N/2,-N/2,N,N);wx.restore();const f=spin?performance.now()/90|0:performance.now()/500|0;for(let i=0;i<16;i++){const A=i*Math.PI/8+.1,X=N/2+Math.cos(A)*89,Y=N/2+10+Math.sin(A)*89;bx(wx,X-1,Y-1,3,3,(i+f)%2?'#fff8d0':'#8a6a2a')}
 disc(wx,N/2,N/2+10,23,INK);disc(wx,N/2,N/2+10,21,PK[w.c][1]);disc(wx,N/2,N/2+10,19,mix(PK[w.c][1],INK,.25));const m=w.pk||=hi(packArt(w.c,w.t));wx.drawImage(m,N/2-15|0,N/2-4|0,30,28);
 const t=spin&&spin.tick>0?2:0;for(let i=0;i<22;i++){const h=i<12?6:Math.max(0,6-(i-11)*.6);bx(wx,N/2-h+t*(i>12?-1:0),i,h*2,1,INK);if(h>1)bx(wx,N/2-h+1+t*(i>12?-1:0),i,h*2-2,1,i<2?'#fff6b8':'#ffc02e');if(h>2)bx(wx,N/2+h-3+t*(i>12?-1:0),i,2,1,'#c9861a')}disc(wx,N/2,6,2,'#8a4c1a');disc(wx,N/2,6,1,'#fff')}
function openPack(c){audio();cur=c;const t=S.tier[c];wheel=makeWheel(c,t);show('wheel');$('wt').textContent=PK[c][0].replace(/s$/,'')+' pack '+ROM[t];$('wl').textContent=luck()?'Your odds with +'+Math.round(luck()*100)+'% luck':'Your odds (a hat adds luck)';$('odds').innerHTML=wheel.sl.map(s=>`<li style="--c:${RAR[s.r][1]}"><i></i><b>${RAR[s.r][0]}</b><span>${pct(s.p)}</span></li>`).join('');wheelUi();paintWheel()}
function wheelUi(){const c=price(cur,S.tier[cur]),ok=S.cash>=c;$('open').innerHTML='Open '+coin+fmt(c);$('open').disabled=!ok||!!spin;$('wclose').disabled=!!spin;$('auto').value=S.auto+1;$('autot').textContent=S.auto<0?'Off':RAR[S.auto][0];$('autot').style.color=S.auto<0?'':RAR[S.auto][1]}
function roll(c,t){let z=R();const O=odds(t,luck());let r=O[0][0];for(const[a,p]of O){r=a;if((z-=p)<0)break}const o=OF(c,r);return{it:o[R()*o.length|0],p:O.find(a=>a[0]==r)[1]}}
function grant(it){S.inv[it.id]=(S.inv[it.id]||0)+1;const nw=!S.seen[it.id];S.seen[it.id]=1;S.pulls++;return nw}
function pull(c){const t=S.tier[c],p=price(c,t);if(S.cash<p)return null;S.cash-=p;const r=roll(c,t);r.nw=grant(r.it);r.c=c;r.t=t;return r}
function openIt(){if(spin)return;audio();const r=pull(cur);if(!r)return;save(1);if(!wheel||wheel.c!=cur||wheel.t!=r.t)openPack(cur);show('wheel');const s=wheel.sl.find(s=>s.r==r.it.r)||wheel.sl[0],a=s.a+(s.b-s.a)*(.15+R()*.7),from=wheel.rot,to=-Math.PI/2-a;let d=(to-from)%(Math.PI*2);if(d<0)d+=Math.PI*2;spin={r,from,d:d+Math.PI*2*5,t0:performance.now(),ms:CALM?300:2600,tick:0,last:0};wheelUi()}
function spinStep(){const s=spin,k=Math.min(1,(performance.now()-s.t0)/s.ms),e=1-(1-k)**3.2;wheel.rot=s.from+s.d*e;const n=Math.floor(wheel.rot/.3);if(n!=s.last){s.last=n;s.tick=3;snd('tick')}else s.tick--;paintWheel();if(k>=1){spin=null;reveal(s.r)}}
function best(it){const e=it.cat<2?S[it.slot]:S.pets.reduce((a,b)=>b<0?-1:a<0?a:ITEM[a].r<ITEM[b].r?a:b,S.pets[0]);return e<0||power(it)>power(ITEM[e])}
const power=i=>i.cat==0?i.rate*(i.rad**2*1.5+.5)/i.hits+(i.ev?i.v*lk(i.id)*i.rate/i.ev:0):i.cat==2?i.rad+i.v*lk(i.id):i.v*lk(i.id);
function scrap(id,n=1){n=Math.min(n,S.inv[id]||0);if(!n)return 0;const m=n*scrapOf(ITEM[id]);S.inv[id]-=n;if(!S.inv[id]){delete S.inv[id];for(const k of['tool','hat','top','boots'])if(S[k]==id)S[k]=-1;S.pets=S.pets.map(p=>p==id?-1:p)}S.cash+=m;return m}
function equip(id){const i=ITEM[id];if(i.cat<2)S[i.slot]=S[i.slot]==id?-1:id;else{const k=S.pets.indexOf(id);if(k>=0)S.pets[k]=-1;else{let j=S.pets.indexOf(-1);if(j<0)j=S.pets.reduce((a,p,ix)=>ITEM[p].r<ITEM[S.pets[a]].r?ix:a,0);S.pets[j]=id}}snd('buy');hudSlow()}
const worn=id=>S.tool==id||S.hat==id||S.top==id||S.boots==id||S.pets.includes(id);
function reveal(r){const i=r.it,c=RAR[i.r][1],b=best(i)&&!worn(i.id);last_=r;let sold=0;if(i.r<=S.auto&&!b)sold=scrap(i.id);show('got');const e=$('got');e.style.setProperty('--c',c);$('gi').src=PIC[i.id];$('gtag').textContent=r.nw?'New!':sold?'Scrapped for '+fmt(sold):'Copy '+S.inv[i.id]+', level '+lv(i.id);$('gtag').className=r.nw?'nw':'';$('gn').textContent=i.n;$('gr').textContent=RAR[i.r][0];$('gs').textContent=what(i,lv(i.id));
 const p=price(r.c,r.t),z=scrapOf(i);$('again').innerHTML='Again '+coin+fmt(p);$('again').disabled=S.cash<p;$('sagain').innerHTML='Scrap and again '+coin+fmt(p-z);$('sagain').hidden=!!sold||i.r>r.t*2+4||z>=p;$('sagain').disabled=S.cash+z<p;$('use').hidden=!!sold;$('use').textContent=worn(i.id)?'Already on':['Hold it','Wear it','Bring it'][i.cat];$('use').disabled=worn(i.id);snd(i.r>=8?'win':'coin');
 if(r.p<.02)pill('You got <b style="color:'+c+'">'+i.n+'</b>, '+RAR[i.r][0]+', <small>1 in '+fmt(1/r.p)+'</small>');if(r.nw&&!sold)S.news++;hudSlow();save()}
$('open').onclick=openIt;$('again').onclick=openIt;$('sagain').onclick=()=>{scrap(last_.it.id);openIt()};$('use').onclick=()=>{equip(last_.it.id);close()};$('gclose').onclick=$('wclose').onclick=close;wc.onclick=()=>{if(spin)spin.ms=Math.min(spin.ms,performance.now()-spin.t0+250)};
$('auto').oninput=e=>{S.auto=e.target.value-1;wheelUi()};
// ---- bag
let tab=-1,pick=-1;function openBag(){if(spin)return;audio();S.news=0;if(!S.inv[pick])pick=S.tool;show('bag');bagUp()}
const rate=()=>{const t=tl(),f=t.rate*spd();return f*(wide()**2*1.5+.5)/t.hits+(t.ev?shot()*f/t.ev:0)+S.pets.reduce((a,p)=>a+(p<0?0:petRate(p)),0)};
function cell(id,extra=''){const i=ITEM[id];return`<button class="cell" data-i="${id}" style="--c:${RAR[i.r][1]}" aria-label="${i.n}"${extra}><img src="${PIC[id]}" alt="">${S.inv[id]>1?'<small>x'+S.inv[id]+'</small>':''}${worn(id)?'<i>On</i>':''}</button>`}
function bagUp(){const own=Object.keys(S.inv).map(Number).sort((a,b)=>ITEM[b].r-ITEM[a].r||a-b),n=c=>own.filter(i=>ITEM[i].cat==c).length;
 $('tabs').innerHTML=['All',...PK.map(p=>p[0])].map((t,i)=>`<button data-t="${i-1}" aria-pressed="${tab==i-1}">${t} <small>${i?n(i-1):own.length}</small></button>`).join('');
 const slot=(id,t)=>id>=0?cell(id):`<span class="cell no">${t}</span>`;$('sl').innerHTML=slot(S.hat,'Hat')+slot(S.top,'Top')+slot(S.boots,'Boots');$('sr').innerHTML=S.pets.map(p=>slot(p,'Pet')).join('');
 const x=$('av').getContext('2d');x.imageSmoothingEnabled=false;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,96,84);for(let i=0;i<3;i++){x.drawImage(sheet(0,0),i*32,0,32,22,i*32,62,32,22);turf(x,i*32,62,i,0)}x.drawImage(MAN(0),24,20);if(S.tool>=0){x.translate(44,53);x.rotate(-.35);x.drawImage(ITEM[S.tool].img,0,-20)}
 const t=tl();$('st').innerHTML=`<p>Dirt a second<b class="y">~${fmt(rate())}</b></p><p>Swing<b>${span(wide())} wide</b></p><p>Special<b>${shot()?fmt(shot())+' blocks':'None yet'}</b></p><p>Speed<b>${(t.rate*spd()).toFixed(1)}/s</b></p><p>Luck<b>+${Math.round(luck()*100)}%</b></p>`;
 const list=own.filter(i=>tab<0||ITEM[i].cat==tab);$('grid').innerHTML=list.map(i=>cell(i,i==pick?' aria-pressed="true"':'')).join('')||'<p class="none">Nothing here yet. Open a pack at the top of the screen.</p>';
 const i=ITEM[pick],d=$('det');if(!i||!S.inv[pick])d.innerHTML='<p class="none">Tap something to see what it does.</p>';else{const nx=2**lv(pick);d.innerHTML=`<div class="big" style="--c:${RAR[i.r][1]}"><img src="${PIC[pick]}" alt=""></div><h3 style="color:${RAR[i.r][1]}">${i.n}</h3><h4 style="color:${RAR[i.r][1]}">${RAR[i.r][0]}, level ${lv(pick)}</h4><p>${what(i,lv(pick))}</p><p class="dim">${S.inv[pick]} of ${nx} copies to level ${lv(pick)+1}</p><div class="row"><button id="eq" class="gold">${worn(pick)?'Take off':'Equip'}</button><button id="sc">Scrap ${coin}${fmt(scrapOf(i))}</button></div>`;
  $('eq').onclick=()=>{equip(pick);bagUp()};$('sc').onclick=()=>{scrap(pick);snd('coin');hudSlow();bagUp()}}}
$('bag').addEventListener('click',e=>{const b=e.target.closest('[data-i]'),t=e.target.closest('[data-t]');if(b){pick=+b.dataset.i;bagUp();if(innerWidth<700)$('det').scrollIntoView({block:'nearest'})}if(t){tab=+t.dataset.t;bagUp()}});
$('beste').onclick=()=>{const own=Object.keys(S.inv).map(i=>ITEM[i]),top=f=>own.filter(f).sort((a,b)=>power(b)-power(a));for(const s of['tool','hat','top','boots'])S[s]=top(i=>i.slot==s)[0]?.id??-1;const p=top(i=>i.cat==2);S.pets=[0,1,2].map(i=>p[i]?.id??-1);snd('buy');hudSlow();bagUp()};
let sure=0;$('scrapm').onclick=()=>{const top=Math.max(...Object.keys(S.inv).map(i=>ITEM[i].r),0),l=Object.keys(S.inv).map(Number).filter(i=>!worn(i)&&ITEM[i].r<top-3),v=l.reduce((a,i)=>a+S.inv[i]*scrapOf(ITEM[i]),0);if(!l.length){toast('No old items to scrap');return}if(!sure){sure=1;$('scrapm').innerHTML='Get '+coin+fmt(v)+'? Tap again';setTimeout(()=>{sure=0;$('scrapm').textContent='Scrap old items'},3000);return}sure=0;$('scrapm').textContent='Scrap old items';l.forEach(i=>scrap(i,S.inv[i]));snd('coin');hudSlow();bagUp()};
function openIndex(){if(spin)return;show('index');const n=Object.keys(S.seen).length;$('ixn').textContent=n+' of '+ALL.length+' found';$('ix').innerHTML=RAR.map(([r,c],k)=>`<h3 style="color:${c}">${r}</h3><div class="grid">${[0,1,2].flatMap(t=>OF(t,k)).map(i=>`<span class="cell${S.seen[i.id]?'':' un'}" style="--c:${c}"><img src="${PIC[i.id]}" alt="${S.seen[i.id]?i.n:'Not found yet'}"><em>${S.seen[i.id]?i.n:'???'}</em></span>`).join('')}</div>`).join('')}
// ---- pets' big moment
function summon(){if(frenzy>0||S.charge<400||!S.pets.some(p=>p>=0)){if(!S.pets.some(p=>p>=0))toast('Hatch a pet first');else if(frenzy<=0)toast('Swing '+Math.ceil((400-S.charge)/3)+' more times');return}S.charge=0;frenzy=15;snd('win');toast('Pet frenzy!')}
// ---- heads-up display
const tx=(e,v)=>{if(e.textContent!=v)e.textContent=v};let shown='',ready=0;
function hud(){tx($('cash'),fmt(S.cash));const d=Math.max(0,Math.floor(P.y+.5));tx($('depth'),d?'Depth '+d.toLocaleString('en-US')+', '+NAMES[layer(Math.floor(P.x),d)].toLowerCase():'On the surface');
 const s=Math.floor(S.total).toString().padStart(13,'0');if(s!=shown){shown=s;const f=s.replace(/\B(?=(\d{3})+$)/g,','),k=f.search(/[1-9]/),n=k<0?f.length:k;$('tot').innerHTML='<span>'+f.slice(0,n)+'</span>'+f.slice(n)}
 tx($('goal'),S.total>=GOAL?'Done!':(S.total/GOAL*100).toFixed(S.total<GOAL/1000?4:1)+'%');cards.forEach((k,c)=>{const o=S.cash>=price(c,S.tier[c]);if(k.ok!==o){k.ok=o;k.e.classList.toggle('ok',o)}});
 tx($('sumt'),frenzy>0?Math.ceil(frenzy)+'s':S.charge>=400?'Go!':''+Math.ceil((400-S.charge)/3));$('sum').style.setProperty('--p',frenzy>0?frenzy/15:S.charge/400);const r=S.charge>=400&&frenzy<=0;$('hand').style.setProperty('--s',tl().ev?P.n/tl().ev*100+'%':'0%');if(r!=ready){ready=r;$('sum').classList.toggle('ok',r)}$('rush').hidden=rush<=0;if(rush>0)tx($('rush'),'Giant swings '+Math.ceil(rush)+'s')}
function hudSlow(){$('hand').innerHTML=S.tool>=0?`<img src="${PIC[S.tool]}" alt="${ITEM[S.tool].n}">`:'<small>Hand</small>';$('hand').style.borderColor=S.tool>=0?RAR[ITEM[S.tool].r][1]:'';$('psl').innerHTML=S.pets.map(p=>p>=0?`<span style="border-color:${RAR[ITEM[p].r][1]}"><img src="${PIC[p]}" alt="${ITEM[p].n}"></span>`:'<span></span>').join('');$('nw').hidden=!S.news;$('nw').textContent=S.news}
setInterval(()=>{earned.push(pendN);pendN=0;if(earned.length>5)earned.shift();tx($('rate'),fmt(earned.reduce((a,b)=>a+b,0)/earned.length)+' a second')},1000);
const dur=s=>{s=Math.floor(s);const h=s/3600|0,m=s%3600/60|0;return(h?h+' h ':'')+m+' min'};
function showWin(){if(spin){setTimeout(showWin,800);return}$('wint').textContent='It took '+dur(S.run)+' and '+S.pulls+' packs.';show('win')}
const MAN=f=>man(S.hat,S.top,S.boots,f);
function place(){ch.clear();rows.clear();mine=[];for(const o of pals.values()){o.map='';o.cut=0}beams=[];fx=[];waves=[];P.n=0;tilesC.clear();setZoom(S.zoom,1);pets=[];bombs=[];parts=[];floats=[];P.x=S.x;P.y=Math.min(S.y,1e5);P.vx=P.vy=0;rush=frenzy=0;if(P.y>0)for(let y=Math.floor(P.y)-2;y<=P.y+.4;y++)for(let x=Math.floor(P.x)-2;x<=Math.floor(P.x)+2;x++)if(y>=0){chunk(x>>4,y>>4).t[(y&15)<<4|x&15]=0}cam.x=P.x;cam.y=P.y;cardsUp();hudSlow()}
function restart(keep){const o=S;S=fresh();S.t=o.t+1;S.mute=o.mute;if(keep){S.planet=o.planet+1;S.seen=o.seen}place();save(1);toast(keep?'Planet '+S.planet+': much bigger specials':'Back to zero')}
let arm=0;function menu(){if(spin)return;arm=0;$('wipe').textContent='Start over from zero';$('stat').textContent='Planet '+S.planet+'. '+Math.floor(S.total).toLocaleString('en-US')+' dirt broken and '+S.pulls+' packs opened in '+dur(S.run)+'.';$('sav').textContent=saveMsg;$('snd').textContent=S.mute?'Turn sound on':'Turn sound off';show('menu')}
$('me').onclick=openPals;$('trophy').onclick=()=>{toast(S.total>=GOAL?'You broke 1 trillion dirt!':fmt(GOAL-S.total)+' dirt to go')};$('book').onclick=openIndex;$('bagb').onclick=$('hand').onclick=openBag;$('sum').onclick=summon;for(const b of document.querySelectorAll('.x'))b.onclick=close;$('stay').onclick=close;$('next').onclick=()=>{close();restart(1)};
$('snd').onclick=()=>{S.mute=S.mute?0:1;menu();save()};$('wipe').onclick=()=>{if(!arm){arm=1;$('wipe').textContent='Erase everything? Tap again';return}close();restart(0)};
// ---- other players. On the website, online.js supplies room codes (window.dirtNet); inside Claude the artifact's own room is used
const web=window.dirtNet;
// Everyone here sends only their own state; nobody's numbers can change yours
const pals=new Map(),VW=64,VH=40,EMO=['Hi!','Dig here!','Nice!','Wait for me!'],ls_=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
const tidy=s=>String(s??'').replace(/[^\p{L}\p{N} _.'-]/gu,'').trim().slice(0,14);
let room=null,net='wait',online=ls_('trillion-dirt-online')!='0',nick=tidy(ls_('trillion-dirt-name')),emo=[0,0],emoT=0,lastNet=0,lastN=0,lastMap=0,mapTxt='',mapOx=0,mapOy=0,stopPals=null;
if(!nick){nick='Digger '+(100+(R()*900|0));ls_('trillion-dirt-name',nick)}
const num=(v,a,b,d)=>typeof v=='number'&&Number.isFinite(v)?clamp(v,a,b):d,item=(v,s)=>Object.hasOwn(ITEM,v)&&ITEM[v].slot==s?+v:-1;
// a small picture of which blocks around you are open, so friends see the same holes even if they come late
function mapMine(){const x0=Math.floor(P.x)-VW/2,y0=Math.floor(P.y)-VH/2;let s='';for(let i=0;i<VW*VH;i+=8){let b=0;for(let k=0;k<8;k++){const n=i+k,y=y0+(n/VW|0);if(y>=0&&!at(x0+n%VW,y))b|=1<<k}s+=String.fromCharCode(b)}mapOx=x0;mapOy=y0;mapTxt=btoa(s)}
function mapTheirs(o,m){if(!Array.isArray(m)||typeof m[2]!='string'||m[2].length>440||o.map===m[2]+m[0]+','+m[1])return;const x0=num(m[0],-1e9,1e9),y0=num(m[1],-100,1e9);if(x0===undefined||y0===undefined)return;o.map=m[2]+m[0]+','+m[1];
 if(Math.abs(x0+VW/2-P.x)>140||Math.abs(y0+VH/2-P.y)>110){o.map='';return}let s;try{s=atob(m[2])}catch{return}if(s.length!=VW*VH/8)return;let n=0;for(let i=0;i<VW*VH;i++)if(s.charCodeAt(i>>3)>>(i&7)&1){const x=Math.floor(x0)+i%VW,y=Math.floor(y0)+(i/VW|0);if(at(x,y)){chunk(x>>4,y>>4).t[(y&15)<<4|x&15]=0;touch(x,y);if(++n<40&&o.met)chip(x,y,layer(x,y),2)}}o.met=1}
function cutsTheirs(o,l,first){if(!Array.isArray(l))return;for(const c of l.slice(0,12)){if(!Array.isArray(c))continue;const[id,x0,x1,y0,y1]=c.map(Number);if(![id,x0,x1,y0,y1].every(Number.isSafeInteger)||id<=o.cut||y0<3||y1<y0||y1-y0>12||x1<=x0)continue;o.cut=id;clear(x0,x1,y0,y1);if(!first&&/^#[0-9a-f]{6}$/i.test(c[5]))beams.push({x0,x1,y0,y1,t:0,c:c[5]})}}
function hear(p){const d=p.presence;if(typeof d.x!='number')return;let o=pals.get(p.peer),first=!o;const x=num(d.x,-1e12,1e12,0),y=num(d.y,-20,1e9,0);if(first){o={x,y,pets:[],cut:0,n:0,sw:0,walk:0,map:'',hi:0,ht:0};pals.set(p.peer,o)}
 o.tx=x;o.ty=y;o.me=p.isMe;o.seen=p.updatedAt;o.nick=tidy(d.n)||'Digger';o.total=num(d.k,0,1e18,0);o.ang=num(d.a,-2,2,0);o.face=d.f<0?-1:1;o.jet=d.j?1:0;o.ground=d.g?1:0;o.dx=num(d.v,-1,1,0);o.tool=item(d.t,'tool');o.hat=item(d.h,'hat');o.top=item(d.o,'top');o.boots=item(d.b,'boots');if(d.w!==o.n){o.n=d.w;o.sw=1}
 o.pets=Array.isArray(d.p)?d.p.slice(0,3).filter(q=>Array.isArray(q)&&item(q[0],'pet')>=0&&Number.isFinite(q[1])&&Number.isFinite(q[2])):[];if(Array.isArray(d.e)&&d.e[1]!==o.hi){if(!first&&EMO[d.e[0]]){o.say=EMO[d.e[0]];o.ht=3.5;snd('coin')}o.hi=d.e[1]}
 if(Array.isArray(d.q))for(const e of d.q.slice(0,6)){if(!Array.isArray(e))continue;const[no,id,x,y,dir]=e;if(!Number.isSafeInteger(no)||no<=(o.fx||0))continue;o.fx=no;if(!first&&Object.hasOwn(ITEM,id)&&ITEM[id].g&&Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-o.tx)<60&&Math.abs(y-o.ty)<60&&[0,1,2,3].includes(dir))launch(+id,x,y,dir,1e9,1)}
 cutsTheirs(o,d.c,first);mapTheirs(o,d.m);if(first&&!modal)toast(o.nick+' is here')}
function tell(){if(!room||!online||net!='on')return;const t=performance.now();if(t-lastNet<80)return;lastNet=t;if(t-lastMap>220){lastMap=t;mapMine()}const f=v=>Math.round(v*100)/100;
 room.presence({n:nick,x:f(P.x),y:f(P.y),a:f(P.ang),f:P.face,j:P.jet?1:0,g:P.ground?1:0,v:f(P.dx),w:P.hits|0,t:S.tool,h:S.hat,o:S.top,b:S.boots,k:Math.floor(S.total),p:pets.map(o=>[o.id,f(o.x),f(o.y),o.f<0?-1:1]).filter(o=>o[0]),e:emo,m:[mapOx,mapOy,mapTxt],c:mine,q:fxOut,z:Math.floor(Date.now()/5000)}).catch(()=>{})}
function friends(dt){for(const o of pals.values()){const far=Math.hypot(o.tx-o.x,o.ty-o.y)>8,k=far?1:1-Math.exp(-dt*14);o.x+=(o.tx-o.x)*k;o.y+=(o.ty-o.y)*k;o.sw=Math.max(0,o.sw-dt*5);o.ht-=dt;if(o.ground&&Math.abs(o.dx)>.2)o.walk+=dt*13}emoT-=dt;tell()}
const away_=o=>Date.now()-o.seen>16000;
function names(txt,ox,oy,dt){friends(dt);const z=clamp(T*.4,15,22)*DP;for(const o of pals.values()){const X=ox+o.x*U,Y=oy+o.y*U,c=away_(o)?'#a79f9b':'#8fe3ff';if(X>0&&X<lw&&Y>0&&Y<lh){txt(o.nick,X,Y-34,c,z);if(o.ht>0)txt(o.say,X,Y-34-z*1.25/Z,'#ffffff',z*1.25)}
  else{const a=Math.atan2(Y-lh/2,X-lw/2),k=Math.min((lw/2-46/Z*DP)/Math.abs(Math.cos(a)||1e-9),(lh/2-60/Z*DP)/Math.abs(Math.sin(a)||1e-9)),x=lw/2+Math.cos(a)*k,y=lh/2+Math.sin(a)*k,d=Math.round(Math.hypot(o.x-P.x,o.y-P.y));txt(o.nick+' '+fmt(d),clamp(x,70*DP/Z,lw-70*DP/Z),y,c,z);g.save();g.translate((lw/2+Math.cos(a)*(k-34*DP/Z))*Z,(lh/2+Math.sin(a)*(k-34*DP/Z))*Z);g.rotate(a);g.fillStyle=c;g.strokeStyle=INK;g.lineWidth=3*DP;g.beginPath();g.moveTo(8*DP,0);g.lineTo(-6*DP,-7*DP);g.lineTo(-6*DP,7*DP);g.closePath();g.stroke();g.fill();g.restore()}}
 if(emoT>0)txt(EMO[emo[0]],ox+P.x*U,oy+P.y*U-36,'#ffffff',z*1.25)}
function goTo(k){const o=pals.get(k);if(!o)return;P.x=o.tx;P.y=Math.max(-.5,o.ty);P.vx=P.vy=0;const X=Math.floor(P.x),Y=Math.floor(P.y);if(Y>=0)for(let y=Y-1;y<=Y;y++)for(let x=X-1;x<=X+1;x++)if(at(x,y)){chunk(x>>4,y>>4).t[(y&15)<<4|x&15]=0;touch(x,y)}cam.x=P.x;cam.y=P.y;pets=[];for(const p of room?.peers()||[])if(p.peer==k){o.map='';o.met=0;mapTheirs(o,p.presence.m)}if(modal)close();toast('You are with '+o.nick)}
function badge(){const n=online?pals.size:0;$('pn').hidden=!n;tx($('pn'),''+(n+1))}
function palsUp(){badge();if(modal!='pals')return;$('pon').textContent=online?'Online: on':'Online: off';
 $('rm').hidden=!web||!online;if(web&&document.activeElement!=$('rcode'))$('rcode').value=web.code;
 tx($('pst'),!online?'You are hidden, and you cannot see other players.':web&&!pals.size?(net=='no'?'This browser cannot connect to other players.':net!='on'?'Connecting. Check your internet if this stays here.':'Nobody else is in room '+web.code+' yet. Send the invite link, or have everyone type the same code. It can take half a minute to find each other.'):net=='on'?(pals.size?'You share the same dirt. Everyone keeps what they dig.':'Nobody else is here right now. Friends show up as soon as they open the game.'):net=='wait'?'Looking for other players.':'Online play is not open to you here. You need to be signed in to Claude and invited to this game by its owner. With only the link you can play alone.');
 $('emo').hidden=!(online&&net=='on');const l=[['',{nick:nick+' (you)',total:S.total,x:P.x,y:P.y}],...(online?pals:[])].sort((a,b)=>b[1].total-a[1].total),ul=$('pl');ul.textContent='';for(const[k,o]of l){const li=document.createElement('li'),b=document.createElement('b'),e=document.createElement('span');b.textContent=o.nick+(o.me?' (your other screen)':'');e.textContent=fmt(o.total)+' dirt, '+(o.y<1?'surface':'depth '+fmt(o.y))+(k&&away_(o)?', away':'');li.append(b,e);if(k){const g=document.createElement('button');g.className='btn';g.textContent='Go to';g.onclick=()=>goTo(k);li.append(g)}ul.append(li)}}
function openPals(){if(spin)return;audio();$('pnick').value=nick;show('pals');palsUp()}
$('pnick').onchange=e=>{nick=tidy(e.target.value)||nick;e.target.value=nick;ls_('trillion-dirt-name',nick);palsUp()};$('pnick').onkeydown=e=>{if(e.key=='Enter')e.target.blur()};$('pset').onclick=()=>menu();
$('rcode').onchange=e=>{web.setCode(e.target.value);e.target.value=web.code;e.target.blur();palsUp()};$('rcode').onkeydown=e=>{if(e.key=='Enter')e.target.blur()};
async function copyText(t,box){try{await navigator.clipboard.writeText(t);return 1}catch{}if(box){box.focus();box.select();try{return document.execCommand('copy')}catch{}}return 0}
$('inv').onclick=async()=>{const url=web.link();if(navigator.share){try{await navigator.share({title:'1 Trillion Dirt',text:'Dig with me! Room '+web.code,url});return}catch(e){if(e.name=='AbortError')return}}toast(await copyText(url)?'Invite link copied':'Tell them the code: '+web.code)};
// ---- carry progress between devices, or from the Claude version to the website
const CODE='DIRT1.';let sureL=0;$('mv').onclick=()=>{$('mt').value='';sureL=0;$('ml').textContent='Load this code';$('ms').textContent='Copy your progress here, then paste it into the game on the other device or website.';show('move')};
$('mc').onclick=async()=>{const t=$('mt');t.value=CODE+btoa(pack());$('ms').textContent=await copyText(t.value,t)?'Copied. Paste it into the other game and tap Load this code.':'Select all of the text below and copy it.'};
$('ml').onclick=()=>{let o;try{const t=$('mt').value.replace(/\s+/g,'');if(!t.startsWith(CODE))throw 0;o=JSON.parse(atob(t.slice(CODE.length)))}catch{}if(!o||typeof o!='object'||!Number.isFinite(o.total)||!Number.isFinite(o.cash)||o.total<0||o.cash<0){$('ms').textContent='That is not a full progress code. Copy all of it and try again.';return}
 if(!sureL){sureL=1;$('ms').textContent='This code has '+fmt(o.total)+' dirt broken. It replaces the '+fmt(S.total)+' you have here.';$('ml').textContent='Yes, replace mine';return}o.t=Math.max(+o.t||0,S.t)+1;o.at=Date.now();try{localStorage.setItem(SK+'-before-load',pack())}catch{}if(adopt(o)){save(1);if(modal)close();toast('Progress loaded')}};
EMO.forEach((t,i)=>{const b=document.createElement('button');b.className='btn';b.textContent=t;b.onclick=()=>{emo=[i,emo[1]+1];emoT=3.5;close()};$('emo').append(b)});
$('pon').onclick=()=>{online=!online;ls_('trillion-dirt-online',online?'1':'0');if(!online){pals.clear();room?.presence(Object.fromEntries([...'nxyafjgvwthobkpemcz'].map(k=>[k,null]))).catch(()=>{})}else listen();palsUp()};
function listen(){if(!room)return;stopPals?.();pals.clear();stopPals=room.onPeers(({peers})=>{if(!online)return;const now=new Set;for(const p of peers){if(p.sameTab||p.kind!='viewer'||typeof p.presence?.x!='number')continue;now.add(p.peer);const o=pals.get(p.peer);if(!o||o.raw!==p){hear(p);const q=pals.get(p.peer);if(q)q.raw=p}}
  for(const[k,o]of pals)if(!now.has(k)){pals.delete(k);if(!modal)toast(o.nick+' left')}if(pals.size!=lastN){lastN=pals.size;palsUp()}},()=>{net='no';room=null;pals.clear();palsUp()})}
async function joinRoom(){try{room=await window.claude?.use?.('room')}catch{room=null}if(!room){net='no';palsUp();return}room.onConnection(c=>{net=c?'on':'wait';palsUp()},()=>{net='no';palsUp()});listen()}
setInterval(palsUp,1500);
// ---- saving: this browser, plus online under the player's own id. More time played wins.
const SK='trillion-dirt-v1';let doc=null,bak=null,cloudOk=0,busy=0,lastUp=0,saveMsg='Saved on this device. Connecting to your online save.';
// saves from before packs: keep dirt and depth, and swap the old upgrades for items of about the same strength
function convert(o){const n={...o,v:2,inv:{},seen:{},tier:[0,0,0],pets:[-1,-1,-1],auto:-1,charge:0,news:0,pulls:0};const g=id=>{n.inv[id]=1;n.seen[id]=1;return id};const t=clamp(o.tool|0,0,9),l=f=>clamp(Math.round(f*t),0,9);for(let r=0;r<=t;r++)n.tool=g(r*2);const c=(s,r)=>{const a=ALL.filter(i=>i.id<300&&i.slot==s&&i.r/2<=r);for(const i of a)g(i.id);return a.length?a[a.length-1].id:-1};n.hat=c('hat',l((o.luck|0)/10+.2));n.top=c('top',l(.9));n.boots=c('boots',l((o.spd|0)/14+.2));
 const k=clamp(o.mole|0,0,10);for(let i=0;i<Math.min(3,k);i++)n.pets[i]=g(200+clamp(Math.round(k*.9)*2-i,0,21));n.tier=n.tier.map(()=>Math.min(8,t));n.news=Object.keys(n.inv).length;return n}
function pack(){S.x=P.x;S.y=P.y;S.at=Date.now();return JSON.stringify(S)}
function adopt(o){if(!o||typeof o!='object'||!(o.t>S.t))return 0;let old=0;if(o.v!=2){old=1;try{localStorage.setItem(SK+'-before-packs',JSON.stringify(o))}catch{}bak=JSON.stringify(o);o=convert(o)}const n=fresh();for(const k in n)if(typeof n[k]=='number'&&Number.isFinite(o[k]))n[k]=o[k];
 for(const k in o.inv||{})if(ITEM[k]&&o.inv[k]>0)n.inv[k]=Math.floor(o.inv[k]);for(const k in o.seen||{})if(ITEM[k])n.seen[k]=1;for(const k of['tool','hat','top','boots'])if(!n.inv[n[k]]||ITEM[n[k]].slot!=k)n[k]=-1;if(Array.isArray(o.pets))n.pets=[0,1,2].map(i=>n.inv[o.pets[i]]&&ITEM[o.pets[i]].cat==2?o.pets[i]:-1);if(Array.isArray(o.tier))n.tier=[0,1,2].map(i=>clamp(o.tier[i]|0,0,MT));if(!(o.rq>=2)&&n.auto>0)n.auto*=2;n.rq=2;n.auto=clamp(n.auto|0,-1,TOP);S=n;
 if(modal&&!spin)show('');place();away();if(old)toast('Your upgrades are now items. Look in your bag!');else if(!o.one&&S.total>0)toast('One block is now one dirt. Better tools dig more at once!');if(S.blocks>5)$('hint').hidden=true;return 1}
function away(){const s=clamp((Date.now()-S.at)/1000,0,7200);S.at=Date.now();const v=S.pets.reduce((a,p)=>a+(p<0?0:petRate(p)),0);if(s<60||!v||S.total>=GOAL)return;const n=Math.floor(Math.min(s*v*.25,S.total*.1));if(n<1)return;S.cash+=n;toast('Your pets saved you '+fmt(n)+' dirt')}
function save(now){const j=pack();try{localStorage.setItem(SK,j)}catch{}if(now||Date.now()-lastUp>20000)upload(j)}
async function upload(j){if(!doc||!cloudOk||busy||bot)return;busy=1;lastUp=Date.now();try{if(bak){await doc.old.set({save:bak});bak=null}await doc.now.set({save:j});saveMsg='Saved on this device and online.'}catch{saveMsg='Saved on this device. The online save failed and will be tried again.'}busy=0}
async function cloud(){try{const C=window.claude;if(!C?.use){saveMsg='Saved on this device only.';return}const[db,u]=await Promise.all([C.use('db'),C.use('user')]);const id=u&&await u.id();if(!db||!id){saveMsg='Saved on this device only.';return}
 doc={now:db.doc('data/users/'+id+'/save'),old:db.doc('data/users/'+id+'/before-packs')};
 const read=async()=>{try{const s=await doc.now.get();if(!s.exists&&s.metadata?.fromCache)throw 0;if(s.exists){let o;try{o=JSON.parse(s.data().save)}catch{}adopt(o)}cloudOk=1;saveMsg='Saved on this device and online.';if(S.t>1)save(1)}catch{saveMsg='Saved on this device. Trying to reach your online save.';setTimeout(read,15000)}};await read()}catch{saveMsg='Saved on this device only.'}}
place();try{adopt(JSON.parse(localStorage.getItem(SK)))}catch{}
const hot=window.claude?.hot;try{hot?.snapshot(()=>JSON.parse(pack()));hot?.ready?.(d=>adopt(d))}catch{}
$('dimg').src=DIRT;cloud();joinRoom();if(web?.first)setTimeout(()=>{if(!modal)openPals()},600);setInterval(()=>save(),5000);addEventListener('pagehide',()=>save(1));document.addEventListener('visibilitychange',()=>{if(document.hidden){save(1);calm()}else{away();last=performance.now()}});
let last=performance.now(),wf=0;function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;if(!bot){readPad();for(let n=Math.ceil(dt/.0167),i=0;i<n;i++)step(dt/n);draw(dt);hud();if(spin)spinStep();else if(modal=='wheel'&&++wf%12==0)paintWheel()}requestAnimationFrame(loop)}
size();document.fonts?.load('16px "Jersey 15"').catch(()=>{});requestAnimationFrame(loop);
window.dirt={launch,beyond,get fx(){return fx},get S(){return S},P,step,draw,hud,setZoom,get view(){return{zoom,T,Z,lw,lh}},adopt,pack,pull,equip,best,worn,price,scrap,openPack,openBag,openIndex,reveal,convert,pals,goTo,get net(){return net},rate,COST,show,at,cut,rows,shot,wide,get bombs(){return bombs},set bot(f){bot=f}};
}
