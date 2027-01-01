// What each kind of tool and pet does for its special. A gimmick is a set of moving heads that dig wherever they go.
// h(u,s,c): time 0 to 1, size in blocks, power 1 to 5 from the rarity. Gives [forward, down, radius] for every head.
// t seconds. fix: always the same way up. o: how far ahead it starts. v: picture, i the tool itself, or a colour name. sp: turns a second, otherwise it points where it flies
const TAU=Math.PI*2,sn=Math.sin,cs=Math.cos,ab=Math.abs,rep=(n,f)=>Array.from({length:n},(_,i)=>f(i,n>1?i/(n-1)*2-1:0)),win=(u,i,n)=>u*n-i,on=(a,f)=>a.filter(f);
const GIM={
spoon:{d:'A giant spoon scoops out a huge bowl',t:.7,h:(u,s)=>[[.6*s*cs(-1.3+u*3.4),.6*s*sn(-1.3+u*3.4),.5*s]]},
stick:{d:'# sticks drop from above like rain',n:3,t:.7,fix:1,h:(u,s,c)=>rep(3+c,(i,k)=>[k*s,-s+2.2*s*clamp(u*1.5-hash(i,3)*.5,0,1),.14*s])},
trowel:{d:'# trowels fan out ahead',n:2,t:.5,h:(u,s,c)=>rep(2+c,(i,k)=>[1.7*s*u*cs(k*.6),1.7*s*u*sn(k*.6),.18*s])},
shovel:{d:'A giant shovel hops ahead, digging a pit at each landing',t:.9,h:(u,s)=>[[2.2*s*u,.25*s-ab(sn(u*Math.PI*3))*.8*s,.4*s]]},
spade:{d:'# spinning spades whirl outwards',n:3,t:.9,sp:3,h:(u,s,c)=>rep(3+c,i=>{const a=i*TAU/(3+c)+u*7;return[s*u*cs(a),s*u*sn(a),.2*s]})},
pick:{d:'Throws # picks that tumble down in arcs',n:2,t:.9,fix:1,sp:3,h:(u,s,c)=>rep(2+c,i=>[(.5+i*.45)*s*u,-2.6*s*u*(1-u)+.9*s*u,.24*s])},
pan:{d:'Slams down and a hot pancake spreads out',t:.6,o:.5,v:'#f0b85a',h:(u,s)=>[[0,0,s*Math.sqrt(u)]]},
tnt:{d:'# sticks blow up one after the other',n:2,t:1,fix:1,v:'#ffb03d',h:(u,s,c)=>on(rep(2+c,(i,k)=>[k*s*.9+.5*s,(hash(i,8)-.4)*s*.7,.48*s*sn(clamp(win(u,i,2+c),0,1)*Math.PI/2),win(u,i,2+c)]),e=>e[3]>0&&e[3]<1.4)},
jack:{d:'Pounds straight down through the ground',t:.8,fix:1,h:(u,s)=>[[sn(u*60)*.1*s,2.4*s*u-ab(sn(u*25))*.3*s,.42*s]]},
axe:{d:'A tall tree falls over and flattens everything',t:.8,fix:1,v:'#8a5a2c',h:(u,s)=>rep(9,i=>{const a=-1.57+1.85*u*u,d=(i+1)*.2*s;return[d*cs(a),d*sn(a),(i>5?.36:.15)*s,0,i>5?'#3fae50':0]})},
drill:{d:'A drill corkscrews through the dirt',t:.9,h:(u,s)=>[[2.4*s*u,sn(u*TAU*2)*.5*s,.32*s]]},
hammer:{d:'A giant slam sends quakes rolling out both ways',t:.8,fix:1,v:'#c9a070',h:(u,s)=>[[1.7*s*u,.2*s-ab(sn(u*12))*.4*s,.32*s],[-1.7*s*u,.2*s-ab(sn(u*12))*.4*s,.32*s]]},
sword:{d:'# giant slashes cross over each other',n:1,t:.8,o:.5,h:(u,s,c)=>on(rep(1+c,i=>{const w=win(u,i,1+c),a=i*Math.PI/(1+c)+.5,z=(clamp(w,0,1)*2-1)*s;return[z*cs(a),z*sn(a),.2*s,w]}),e=>e[3]>0&&e[3]<1)},
laser:{d:'The one and only giant laser beam',t:.5,beam:1,v:'#ffffff',h:(u,s)=>rep(1+u*10|0,i=>[i*.26*s,0,.18*s])},
saw:{d:'A saw blade rolls out, then comes back along the roof',t:1,sp:5,h:(u,s)=>[[2*s*(u<.5?u*2:2-u*2),u<.5?.1*s:-.55*s,.36*s]]},
orb:{d:'A black hole drags # shadows into the middle',n:3,t:1,o:.8,v:'#2a0f78',h:(u,s,c)=>[...rep(3+c,i=>{const a=i*TAU/(3+c)+u*u*9,d=s*(1-u);return[d*cs(a),d*sn(a),.24*s]}),[0,0,.35*s*u]]},
crack:{d:'The ground splits open in # jagged cracks',n:3,t:.7,v:'#ffdf70',h:(u,s,c)=>rep(3+c,i=>{const a=i*TAU/(3+c)+.3+sn(u*16+i*2)*.28;return[1.4*s*u*cs(a),1.4*s*u*sn(a),.17*s]})},
fork:{d:'# giant prongs stab straight ahead',n:2,t:.5,h:(u,s,c)=>rep(2+c,(i,k)=>[2.2*s*u,k*.65*s,.14*s])},
rake:{d:'# claws rake down through the dirt',n:3,t:.8,fix:1,h:(u,s,c)=>rep(3+c,(i,k)=>[k*s*.8+sn(u*9)*.25*s,1.7*s*u-.3*s,.14*s])},
scythe:{d:'# moon blades sweep round, each one wider',n:0,t:.8,v:'i',h:(u,s,c)=>rep(c+1,i=>{const a=-1.7+u*3.4,d=s*(.45+.9*i/(c+1));return[d*cs(a),d*sn(a),.2*s]})},
chain:{d:'Rips a giant zigzag',t:.9,h:(u,s)=>{const k=(u*3)%1,z=k<.5?k*4-1:3-k*4;return[[2.3*s*u,z*.7*s,.25*s]]}},
wand:{d:'Draws a huge magic star in the dirt',t:1,o:.9,v:'#fff6a8',h:(u,s)=>{const P=i=>[cs(i*TAU*.4-1.57)*s,sn(i*TAU*.4-1.57)*s],i=Math.min(4,u*5|0),k=u*5-i,a=P(i),b=P(i+1);return[[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,.19*s]]}},
trident:{d:'Three waves surge ahead and weave together',t:1,v:'#59c8f0',h:(u,s)=>rep(3,i=>[2.3*s*u,sn(u*9+i*2.1)*.55*s,.21*s])},
cannon:{d:'Lobs # cannonballs that blow up where they land',n:0,t:1.1,fix:1,v:'#2a2a34',h:(u,s,c)=>rep(c,i=>{const x=(.9+i*.75)*s,f=Math.min(1,u*1.7);return f<1?[x*f,-2.4*s*f*(1-f)+.3*s*f,.13*s]:[x,.3*s,.55*s*Math.sqrt(clamp((u-.58)*2.6,0,1)),0,'#ffb03d']})},
guitar:{d:'A power chord shakes out a ring of sound',t:.7,v:'#ff6fd0',h:(u,s,c)=>rep(10+c*2,i=>{const a=i*TAU/(10+c*2);return[s*u*cs(a),s*u*sn(a),(.13+.05*sn(u*20))*s]})},
fish:{d:'# flying fish leap out and splash back into the dirt',n:3,t:1,fix:1,v:'i',h:(u,s,c)=>rep(3+c,(i,k)=>[k*1.3*s*u,-(2+hash(i,2)*1.4)*s*u*(1-u)+s*u,.2*s])},
key:{d:'Unlocks a giant door that slides open',t:.8,o:.9,v:'#ffe27a',h:(u,s)=>[-1,1].flatMap(f=>rep(4,(i,k)=>[f*.85*s*u,k*.75*s,.27*s]))},
bone:{d:'Flies out in a big loop and comes back',t:.9,sp:4,h:(u,s)=>[[s*(1-cs(u*TAU)),.65*s*sn(u*TAU),.3*s]]},
magnet:{d:'Yanks # lumps of buried metal towards you',n:3,t:.7,v:'#aeb9c4',h:(u,s,c)=>rep(3+c,(i,k)=>[2.1*s*(1-u),k*s*(1-u),.2*s])},
cane:{d:'Swirls round and round in a candy spiral',t:1,sp:4,h:(u,s)=>{const a=u*TAU*3;return[[s*u*cs(a),s*u*sn(a),.19*s]]}},
lolly:{d:'Rolls ahead like a snowball, growing all the way',t:1,sp:3,h:(u,s)=>[[1.8*s*u,0,(.15+.45*u)*s]]},
boomer:{d:'Flies a figure eight around you',t:1,sp:6,h:(u,s)=>[[1.4*s*sn(u*TAU),.7*s*sn(u*TAU*2),.24*s]]},
bomb:{d:'A big blast that splits into # smaller ones',n:3,t:.9,o:.6,v:'#ffb03d',h:(u,s,c)=>u<.45?[[0,0,.6*s*Math.sqrt(u/.45)]]:rep(3+c,i=>{const a=i*TAU/(3+c),k=(u-.45)/.55;return[s*(.5+.5*k)*cs(a),s*(.5+.5*k)*sn(a),.34*s*k]})},
book:{d:'# loose pages flutter all over the place',n:3,t:1.2,sp:1,v:'#fff8e0',h:(u,s,c)=>rep(3+c,i=>[s*sn(u*TAU*(i+2)/3.2)*(i%2?1:-1),s*sn(u*TAU*(i+3)/4.1+i*u*2)*(i%3?1:-1),.15*s])},
bow:{d:'Fires # arrows in a wide spread',n:4,t:.5,v:'#f0e0b0',h:(u,s,c)=>rep(4+c,(i,k)=>[2*s*u*cs(k*.9),2*s*u*sn(k*.9),.11*s])},
balloon:{d:'# balloons float up and pop',n:2,t:1.2,fix:1,v:'i',h:(u,s,c)=>rep(2+c,(i,k)=>[k*s,.7*s-(1.1+hash(i,6)*.5)*s*Math.min(1,u*1.35),u<.74?.13*s:.48*s*sn((u-.74)*6),0,u<.74?0:'#ffffff'])},
plunger:{d:'Plunges up and down, one step at a time',t:1.1,fix:1,h:(u,s)=>[[.6*s*(u*4|0),-.5*s+ab(sn(u*Math.PI*4))*1.3*s,.3*s]]},
banana:{d:'Slips and slides down a long smooth curve',t:.8,fix:1,sp:3,h:(u,s)=>[[2.6*s*u,.9*s*sn(u*Math.PI),.28*s]]},
pizza:{d:'# hot slices fly out, getting bigger as they go',n:4,t:.7,h:(u,s,c)=>rep(4+c,i=>{const a=i*TAU/(4+c);return[s*u*cs(a),s*u*sn(a),(.1+.2*u)*s]})},
snow:{d:'An avalanche of # snowballs grows as it rolls down',n:2,t:1,fix:1,v:'#ffffff',h:(u,s,c)=>rep(2+c,(i,k)=>[k*.9*s+.7*s*u,-.6*s+1.7*s*u,(.1+.2*u)*s])},
vacuum:{d:'Starts a tornado that sucks everything up',t:1.2,fix:1,o:.9,v:'#d8dfe6',h:(u,s)=>rep(3,i=>[sn(u*40+i*2.1)*s*.9*u,(1-2*u)*.9*s,.22*s])},
broom:{d:'Sweeps side to side until the whole floor is gone',t:1.1,fix:1,h:(u,s)=>[[s*sn(u*TAU*2.5),-.6*s+1.5*s*u,.26*s]]},
umbrella:{d:'Opens into a giant dome overhead',t:.8,fix:1,v:'i',h:(u,s,c)=>[...rep(7+c,(i,k)=>[s*u*cs(-1.57+k*1.57),s*u*sn(-1.57+k*1.57),.17*s]),[0,.6*s*u,.12*s]]},
disco:{d:'# party beams spin round the room',n:2,t:1,v:'#ff8ae8',h:(u,s,c)=>rep((2+c)*4,i=>{const a=(i>>2)*TAU/(2+c)+u*TAU/(2+c),d=((i&3)+1)*.27*s*Math.min(1,u*4);return[d*cs(a),d*sn(a),.13*s]})},
volcano:{d:'Erupts and # lava bombs rain down',n:4,t:1.2,fix:1,v:'#ff7a2a',h:(u,s,c)=>[[0,.2*s,.3*s*Math.min(1,u*3)],...rep(4+c,(i,k)=>[k*1.4*s*u,-(3+hash(i,4))*s*u*(1-u)+.9*s*u,.18*s])]},
hour:{d:'Sand pours away in the shape of an hourglass',t:1.1,fix:1,o:.9,v:'#f0cf73',h:(u,s)=>{const y=u*2-1;return rep(5,(i,k)=>[k*ab(y)*.9*s,y*s,.2*s])}},
grin:{d:'A giant grin takes a huge bite out of the dirt',t:.8,fix:1,o:.9,v:'#ffffff',h:(u,s)=>rep(9,(i,k)=>[k*s,((1-k*k)*.8-.3)*s*Math.min(1,u*1.6),(.12+.12*u)*s])},
comb:{d:'# teeth comb wavy lines through the dirt',n:2,t:.8,h:(u,s,c)=>rep(2+c,(i,k)=>[2.2*s*u,k*.75*s+sn(u*13)*.17*s,.12*s])},
camera:{d:'Snaps # blurry selfies, and every flash blows a hole',n:1,t:1.1,v:'#ffffff',h:(u,s,c)=>on(rep(1+c,i=>{const a=i*2.4,w=win(u,i,1+c);return[(.5+.75*cs(a))*s,.75*s*sn(a),.42*s*Math.sqrt(clamp(w*1.6,0,1)),w]}),e=>e[3]>0&&e[3]<1.3)},
dryer:{d:'Blows a blast of hot air that spreads wider and wider',t:.7,v:'#ffb27a',h:(u,s)=>rep(5,(i,k)=>[2*s*u,k*u*.85*s,(.08+.2*u)*s])},
curl:{d:'Bounces ahead in big loopy curls',t:1.1,sp:4,h:(u,s)=>[[2*s*u+.5*s*cs(u*TAU*4)-.5*s,.55*s*sn(u*TAU*4),.22*s]]}};
// rarer tools add one of these at the end, and no two tools of one kind share the same one
const TWIST={fire:['#ff7a2a','then sets the ground on fire',(u,s)=>rep(5,(i,k)=>[k*s*.8+sn(u*9+i)*.15*s,1.5*s*u*(.6+hash(i,1)*.6),.2*s])],ice:['#bff2ff','then shatters into ice shards',(u,s)=>rep(6,i=>[s*u*cs(i*TAU/6+.5),s*u*sn(i*TAU/6+.5),.19*s*(1.2-u)])],bolt:['#ffe94a','then calls down lightning',(u,s)=>rep(3,(i,k)=>[k*.8*s+(((u*6|0)%2)*2-1)*.14*s,(2.2*u-1)*s,.17*s])],star:['#fff6c0','then bursts into stars',(u,s)=>rep(5,i=>[s*u*cs(i*TAU/5-1.57+u),s*u*sn(i*TAU/5-1.57+u),.24*s])],hole:['#7a3cff','then opens a black hole',(u,s)=>[...rep(3,i=>[s*(1-u)*cs(i*2.1+u*8),s*(1-u)*sn(i*2.1+u*8),.26*s]),[0,0,.5*s*u]]],boom:['#ffb03d','then explodes',(u,s)=>[[0,0,s*Math.sqrt(u)]]],quake:['#c9a070','then shakes the ground both ways',(u,s)=>[[1.6*s*u,0,.27*s],[-1.6*s*u,0,.27*s]]],slime:['#6cf06a','then drips with acid',(u,s)=>rep(4,(i,k)=>[k*.9*s,1.8*s*u*u*(.5+hash(i,9)*.7),(.26-.1*u)*s])],echo:['#ffffff','then does it all again backwards',0]};
{const like=[['fire',/fire|flame|phoenix|dragon|demon|hell|sun|lava|pumpkin|volcan|magma|blood|omega|hot/i],['ice',/ice|snow|diamond|frost|mint|moon|winter|glacier/i],['bolt',/thunder|storm|electric|laser|lightning|satellite|robot/i],['star',/star|angel|holy|wizard|glow|dawn|comet|light|heart|gold/i],['hole',/void|shadow|dark|gravity|nebula|worm|nightmare|universe|cosmic|galaxy/i],['echo',/backward|yesterday|echo|loop|forever|endless|time|maybe|hourglass|mirror/i],['slime',/glitch|error|cursed|toxic|slime|swamp/i],['quake',/quake|fossil|mammoth|rock|hammer|world|dirt|planet/i],['boom',/cannon|bomb|mega|dynamite/i]],used={};
 for(const i of ALL){if(i.cat==0){const u=used[i.k]||=[];if(i.r>3){const a=like.filter(l=>l[1].test(i.n)).map(l=>l[0]),b=Object.keys(TWIST);i.tw=[...a,...b.slice(i.id%9),...b].find(t=>!u.includes(t))||'echo';u.push(i.tw)}i.g=i.k}else if(i.cat==2){i.g=PETG[i.k][0];i.sp=PETG[i.k][1]}}}
// how big a gimmick must be to dig about n blocks
const areaC={};function sizeFor(key,h,c,n){const k=key+c;if(!areaC[k]){const s=new Set;for(let t=0;t<=60;t++)for(const[x,y,r]of h(t/60,10,c)){for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++)if((i+.5-x)**2+(j+.5-y)**2<r*r)s.add(i*1e4+j)}areaC[k]=Math.max(20,s.size)}return Math.max(2.1,10*Math.sqrt(n/areaC[k]))}
const powerOf=r=>1+Math.floor(r/6);
const gimText=i=>{const g=GIM[i.g];return(i.cat==2?PETG[i.k][2]:g.d).replace('#',(g.n||0)+powerOf(i.r))+(i.tw?', '+TWIST[i.tw][1]:'')};
