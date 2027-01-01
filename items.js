// Small pixel helpers, the rarity list, and every item you can get from a pack.
const INK='#120a0c',R=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hash=(x,y)=>{let h=Math.imul(x*16|0,374761393)^Math.imul(y+7|0,668265263);h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);h=Math.imul(h^h>>>16,0x27d4eb2f);return((h^h>>>15)>>>0)/4294967296};
const UN=['','K','M','B','T','Qa','Qi','Sx','Sp'];
function fmt(n){n=Math.floor(n);if(n<1e5)return n.toLocaleString('en-US');let i=Math.min(8,Math.floor(Math.log10(n)/3+1e-9)),v=n/10**(3*i);return(v>=100?Math.floor(v):v>=10?Math.floor(v*10)/10:Math.floor(v*100)/100)+UN[i]}
const mk=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return[c,g]};
const bx=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x|0,y|0,w|0,h|0)};
const disc=(c,x,y,r,f,ry=r)=>{c.fillStyle=f;for(let j=Math.ceil(-ry);j<=ry;j++){const w=Math.round(r*Math.sqrt(Math.max(0,1-j*j/(ry*ry+.01))));if(w||r<1)c.fillRect(Math.round(x)-w,Math.round(y)+j,w*2+1,1)}};
const pl=(c,x0,y0,x1,y1,f,w=1)=>{c.fillStyle=f;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)c.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),w,w)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const PAL={Y:'#ffd02e',y:'#d8920f',w:'#fff6b8',W:'#ffffff',K:INK,R:'#e8432e',r:'#a32318',C:'#b8702c',c:'#8a4c1a',L:'#e8a450',D:'#5b2f12',P:'#ff9eae',V:'#b3bbe4',S:'#e9edff',s:'#8d96c6'};
function line(a){const c=a.getContext('2d'),w=a.width,h=a.height,d=c.getImageData(0,0,w,h).data,f=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!f(x,y)&&(f(x-1,y)||f(x+1,y)||f(x,y-1)||f(x,y+1)))bx(c,x,y,1,1,INK);return a}
// twice the detail: corners are rounded, the outline is thinned, tops catch light and undersides fall into shade
function hi(a,flat){const w=a.width,h=a.height,s=new Uint32Array(a.getContext('2d').getImageData(0,0,w,h).data.buffer),W=w*2,H=h*2,o=new Uint32Array(W*H),p=(x,y)=>x<0||y<0||x>=w||y>=h?0:s[y*w+x];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=p(x,y),u=p(x,y-1),d=p(x,y+1),l=p(x-1,y),r=p(x+1,y),i=y*2*W+x*2;let A=e,B=e,C=e,D=e;if(u!=d&&l!=r){if(l==u)A=u;if(u==r)B=r;if(l==d)C=d;if(d==r)D=r}o[i]=A;o[i+1]=B;o[i+W]=C;o[i+W+1]=D}
 const[b,c]=mk(W,H),im=c.createImageData(W,H),n=new Uint32Array(im.data.buffer),ink=parseInt('ff'+INK.slice(5,7)+INK.slice(3,5)+INK.slice(1,3),16),at=(x,y)=>x<0||y<0||x>=W||y>=H?0:o[y*W+x],sh=(v,k)=>{let z=0xff000000;for(const q of[0,8,16]){const t=v>>>q&255;z+=Math.round(k>0?t+(255-t)*k:t*(1+k))*2**q}return z>>>0};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=at(x,y);if(!v)continue;if(!flat){const edge=!at(x-1,y)||!at(x+1,y)||!at(x,y-1)||!at(x,y+1);if(v==ink){if(edge)v=0}else{const u=at(x,y-1),d=at(x,y+1),l=at(x-1,y),r=at(x+1,y);if(u==ink)v=sh(v,.3);else if(d==ink)v=sh(v,-.3);else if(l==ink)v=sh(v,.13);else if(r==ink)v=sh(v,-.18);else if(hash(x,y)>.86)v=sh(v,-.06)}}n[y*W+x]=v}c.putImageData(im,0,0);return b}
const put=(c,rows,x0,y0,p={})=>rows.forEach((r,y)=>[...r].forEach((k,x)=>{const f=p[k]||PAL[k];if(f)bx(c,x0+x,y0+y,1,1,f)}));
function art(rows,p){const[a,c]=mk(Math.max(...rows.map(r=>r.length))+2,rows.length+2);put(c,rows,1,1,p);return line(a)}
const tri=([m,d,l])=>({1:m,2:d,3:l});
// ---- rarities
const RAR=[['Scrap','#9aa0a8'],['Common','#dfe6ec'],['Uncommon','#4fd45c'],['Rare','#4b9bff'],['Epic','#a35cff'],['Legendary','#ffae2b'],['Mythic','#ff3f74'],['Divine','#fff0a0'],['Stellar','#7fe9ff'],['Cosmic','#8f6bff'],['Eternal','#3dffc0'],['Impossible','#ffffff']];
const SHOT=[0,25,160,1100,8e3,6e4,4.5e5,3.5e6,2.6e7,2e8,1.5e9,1e10],WIDE=[.72,.95,1.25,1.55,1.9,2.25,2.6,3,3.4,3.9,4.5,5.2],
 SPN=['','','Trowel Dash','Sand Scoop','Shovel Rush','Rust Run','Sizzle Wave','Steel Sweep','Big Bundle','Blue Streak','Road Breaker','Timber','Power Bore','Ruby Quake','Halo Ring','Cloud Cutter','Comet Trail','Lance Beam','Nebula Rip','Black Hole','Sunburst','Clockwork Bore','Planet Crack','The Last Dig'],ROM=['I','II','III','IV','V','VI','VII','VIII','IX'];
// ---- tools: name, picture, colours, (old radius), swings a second. Width and special size come from the rarity: WIDE and SHOT
const G1=['#aeb9c4','#6d7986','#eef4f8'],TL=[
['Bent Spoon','spoon',['#c8ced6','#838c98','#ffffff'],.72,3,0,0],['Lolly Stick','stick',['#e0b06a','#a8783a','#ffdc9e'],.72,3.6,0,0],
['Garden Trowel','trowel',['#3fae50','#267a37','#c3d0d9'],.95,3.2,0,0],['Beach Spade','shovel',['#ff7ab8','#c94a88','#ffc0de'],1,3,0,0],
['Big Shovel','shovel',['#8795a3','#5d6a77','#c2ced8'],1.15,3.2,0,0],['Rusty Pick','pick',['#b0653a','#74391c','#dd9560'],.95,4.4,0,0],
['Frying Pan','pan',['#4a505c','#2c303a','#8a93a5'],1.35,3.2,0,0],['Steel Spade','spade',['#cfdbe4','#8fa1b0','#ffffff'],1.2,3.8,0,0],
['Dynamite Bundle','tnt',['#e8432e','#a32318','#ff8d73'],1.1,3.2,7,2.8],['Blue Pickaxe','pick',['#4b9bff','#2460b8','#a9d2ff'],1.4,4,0,0],
['Jackhammer','jack',['#ffb21e','#c27a0a','#ffe07a'],1.3,7,0,0],['Stump Axe','axe',['#d8dfe6','#8795a3','#ffffff'],1.7,4,0,0],
['Power Drill','drill',['#e8432e','#a32318','#ff8d73'],1.5,7,0,0],['Ruby Hammer','hammer',['#ff3f74','#a8163f','#ffb0c6'],1.7,4,6,3],
['Halo Spoon','spoon',['#ffd75e','#c9921a','#fff8d0'],1.8,5,0,0],['Cloud Sword','sword',['#f6fbff','#a9c7e6','#ffffff'],2,4.4,0,0],
['Comet Pick','pick',['#7fe9ff','#2c93c4','#ffffff'],1.9,5.5,0,0],['Laser Lance','laser',['#eef3f7','#9fb0bd','#ff3df0'],1.6,9,0,0],
['Nebula Saw','saw',['#8f6bff','#5330c0','#ffa6f6'],2.1,7,0,0],['Gravity Orb','orb',['#5b2bd8','#2a0f78','#d9b8ff'],1.8,4.5,5,4],
['Sun Hammer','hammer',['#ffd02e','#e0701a','#fff6c9'],2.3,5,5,4],['Clockwork Drill','drill',['#3dffc0','#139a78','#d6fff2'],2.2,8,0,0],
['Planet Cracker','crack',['#ffd02e','#d8920f','#fff6b8'],2.6,6,4,4.6],['The Last Shovel','shovel',['#ffffff','#b49aff','#ffffff'],2.8,7,0,0]];
function toolArt(k,[m,d,l]){const[a,c]=mk(27,21),o=10,b=(x,y,w,h,f)=>bx(c,x+1,o+y,w,h,f),wood=(x,w,p=['#e0a05a','#b8702c','#8a4c1a'])=>p.forEach((f,i)=>b(x,i-1,w,1,f));
 const sh={spoon(){b(-1,0,12,2,m);b(-1,0,12,1,l);b(-1,1,12,1,d);disc(c,16,o,5,d,4);disc(c,16,o,4,m,3);disc(c,15,o-1,2,l,1)},
 stick(){b(0,-1,20,3,m);b(0,-1,20,1,l);b(0,1,20,1,d);b(20,0,1,1,m);b(4,0,3,1,d);b(11,0,5,1,d)},
 trowel(){b(0,-1,6,3,m);b(0,1,6,1,d);b(6,0,3,1,'#9fb0bd');for(let k=0;k<11;k++){const h=4-(k*.38|0);b(9+k,-h,1,h*2+1,l);b(9+k,-h,1,1,'#fff');b(9+k,h,1,1,'#8795a3')}},
 shovel(){wood(-1,12);b(-1,-2,2,5,'#8a4c1a');for(let k=0;k<11;k++){const h=k<5?5:k<8?4:k<10?3:1;b(11+k,-h,1,h*2+1,m);b(11+k,-h,1,1,l);b(11+k,h,1,1,d)}b(12,0,6,1,d);b(12,-3,5,1,l)},
 spade(){wood(-1,12);b(-1,-2,2,5,'#8a4c1a');b(11,-5,11,11,m);b(11,-5,11,1,l);b(11,5,11,1,d);b(12,0,6,1,d);b(21,-5,1,11,l)},
 pick(){wood(-1,16);for(let y=-9;y<=9;y++){const k=Math.round(Math.sqrt(100-y*y)/2);b(10+k,y,3,1,m);b(12+k,y,1,1,d);b(10+k,y,1,1,l)}b(13,-2,4,5,d)},
 pan(){wood(-1,9,[l,d,INK]);disc(c,16,o,7,d,7);disc(c,16,o,6,m,6);disc(c,15,o-1,4,l,4);disc(c,16,o,4,m,4);disc(c,16,o,3,'#fff',2);disc(c,16,o,1,'#ffb21e',1)},
 tnt(){for(let i=0;i<3;i++){const y=-6+i*4;b(3,y,14,4,m);b(3,y,14,1,l);b(3,y+3,14,1,d)}b(8,-6,4,12,'#3a2a2a');pl(c,18,o-1,22,o-5,'#e0c080');disc(c,23,o-6,1,'#fff6b8');b(21,-8,1,1,'#ffb03d')},
 jack(){b(0,-4,11,8,m);b(0,-4,11,1,l);b(0,3,11,1,d);b(2,-1,6,3,INK);b(1,-7,2,3,'#555a66');b(11,-1,6,3,'#8795a3');b(11,-1,6,1,'#d3dee6');for(let k=0;k<7;k++)b(17+k,k>4?0:-1,1,k>4?1:3,'#dfe8ee')},
 axe(){wood(-1,18);for(let k=0;k<9;k++){const h=8-(k*.5|0);b(9+k,-h,1,h-1,k<1?d:m)}b(9,-9,10,1,l);b(9,-8,8,1,l)},
 drill(){b(0,-5,8,10,m);b(0,-5,8,1,l);b(0,4,8,1,d);b(2,-1,4,3,l);for(let k=0;k<16;k++){const h=Math.round(7-k*.45);b(8+k,-h,1,h*2+1,k%4<2?'#dfe8ee':'#8795a3');b(8+k,-h,1,1,'#fff')}},
 hammer(){wood(-1,13);b(10,-8,10,16,m);b(10,-8,10,2,l);b(10,6,10,2,d);b(18,-8,2,16,d);b(12,-3,4,6,l);b(13,-2,2,4,m)},
 sword(){b(-1,-1,5,3,'#8a4c1a');b(4,-4,2,9,'#ffd02e');for(let k=0;k<17;k++){const h=k<14?2:16-k;b(6+k,-h,1,h*2+1,m);b(6+k,-h,1,1,l);b(6+k,h,1,1,d)}b(7,0,13,1,d)},
 laser(){b(0,-4,13,8,m);b(0,3,13,1,d);b(3,-1,8,2,l);b(12,-2,3,4,'#555a66');b(15,-1,9,2,l);b(15,0,10,1,'#fff')},
 saw(){b(-1,-3,8,7,m);b(-1,-3,8,1,l);b(7,-1,3,3,'#555a66');for(let i=0;i<12;i++)b(14+Math.cos(i*.524)*8,Math.sin(i*.524)*8,3,3,l);disc(c,16,o,7,d);disc(c,16,o,6,m);disc(c,16,o,3,l);disc(c,16,o,1,d)},
 orb(){wood(-1,7,[l,m,d]);disc(c,15,o,8,d,3);disc(c,15,o,7,l,2);disc(c,15,o,5,d);disc(c,15,o,4,INK);b(6,0,16,1,l);b(10,-4,2,1,'#fff')},
 crack(){wood(-1,9,['#c08bff','#8c3df0','#5a1fb0']);b(8,-9,9,18,m);b(8,-9,9,1,l);b(8,7,9,2,d);b(11,-2,4,5,'#e8432e');b(12,-1,2,2,'#ffd1c4');for(const y of[-8,-1,5])for(let k=0;k<6;k++)b(17+k,y+(k>>1),1,Math.max(1,4-k),'#fff6c9')}};
 sh[k]();return line(a)}
// ---- clothes, in turn a hat, a top and boots
const CL=[['Paper Hat',['#f4f1e6','#bdb7a2','#ffffff']],['Potato Sack',['#b98d52','#7d5c30','#dcb97e']],['Lone Sandals',['#c77b3c','#7c4519','#eeb078']],
['Straw Hat',['#f0cf73','#b98e33','#fff0b6']],['Striped Tee',['#ffffff','#e8432e','#ffffff']],['Rubber Boots',['#4fd45c','#2a8b3a','#b9ffb9']],
['Hard Hat',['#ffd02e','#d8920f','#fff6b8']],['Blue Overalls',['#3f78d8','#274c9c','#8db7ff']],['Red Sneakers',['#e8432e','#ffffff','#ff8d73']],
['Horned Helmet',['#8795a3','#55616d','#fff3d8']],['Hazard Vest',['#ff8a1e','#fff36b','#ffc07a']],['Iron Boots',['#aeb9c4','#6d7986','#eef4f8']],
['Ruby Crown',['#ffd02e','#d8920f','#ff3f74']],['Lava Jacket',['#3a1c18','#f0661a','#ffc13d']],['Cloud Walkers',['#f6fbff','#a9c7e6','#ffffff']],
['Halo',['#ffe98a','#e0a82a','#ffffff']],['Comet Cape',['#2c93c4','#1b5c94','#7fe9ff']],['Meteor Boots',['#6b4bd0','#3b2390','#7fe9ff']],
['Galaxy Helm',['#4a2bb0','#26126e','#ffa6f6']],['Nebula Robe',['#8f3dd8','#4f1c8c','#ffa6f6']],['Timeless Treads',['#3dffc0','#139a78','#ffffff']],
['Sun Crown',['#ff9a2e','#e0501a','#fff6c9']],['Trillion Robe',['#ffffff','#ffd02e','#fff6b8']],['Planet Stompers',['#ffffff','#b49aff','#ffd02e']]];
const HATS=[['.....1.....','....131....','...13112...','..1311122..','11111111122','22222222222'],['...33311...','..3111112..','..1222222..','11311111112','.222222222.'],['...1331....','..1331111..','.113311112.','.111111112.','22222222222'],['3.........3','33..131..33','.33131112..','..1311112..','..2222222..'],['.1..1..1..1','.1.131.131.','.111111111.','.131131131.','.222222222.'],['..1111111..','.13333331..','..2222222..','...........','...........'],['...11111...','..1311112..','.131131112.','.111111312.','.122222222.'],['1..1.1.1..1','.1.13131.1.','..1333331..','.113333311.','.222222222.']];
// ---- pets
const BODY={worm:['..111...111..','.11311.113K1.','.112211211112','11222.122.22.','22...........'],snail:['....2222...K.K','...211112..1.1','..21133112.113','..21131112.131','..211111121111','.3311111111112','33333333333332'],mouse:['.22...22......','.2122212......','..11111111....','.1111111K11...','.111111111P...','.2111111112...','P..P...P......','.P............'],beetle:['....2222....','..22133122..','.2131121312.','.21112211122','22111221111K','.2111221112K','..222222222.','..K..K..K...'],mole:['...1111111....','..113311111...','.1133111K111PP','.1111111K111PP','11111111111112','.2222222222...','..PP..PP.PPP..'],frog:['..33...33....','..3K...3K....','.1111111111..','.1113333111..','.1KKKKKKKK1..','.1113333311..','11.1111111.1.','22.22...22.22'],hog:['..2.2.2.2....','.212121212...','21212121211..','121212121K11.','2121212111K1P','.2121211111..','..11..11.1...'],slime:['....3311....','..33111111..','.1311111111.','.11K1111K11.','111K1111K111','1111KKKK1112','211111111122','.2222222222.'],bat:['1...1...1...1','11.111.111.11','111.11111.111','11111K1K11111','.11111111111.','..1.13331.1..','....1W.W1....'],fox:['..........1..1','1.........1331','11........1111','131...111111K1','.111111111111K','..1111113333..','..11.11.11....','..22.22.22....'],dragon:['..2.2....3..3.','2.22222...111.','22.22222.11K11','.2..111111111R','.1.1111133.1..','.111111333....','..11.11.11....','..22.22.22....'],king:['....Y..Y..Y...','....YYYYYYY...','....yyyyyyy...','..113311111...','.1133111K111PP','.1111111K111PP','11111111111112','.2222222222...','..PP..PP.PPP..']};
const PT=[['Wiggly Worm','worm',['#f09a9c','#b8606a','#ffd0d0']],['Grumpy Snail','snail',['#b98d52','#7d5c30','#cfe08a']],['Field Mouse','mouse',['#a78a72','#6f5848','#d9c3b0']],['Dust Beetle','beetle',['#8a7a66','#4f4436','#c9b9a0']],
['Garden Mole','mole',['#7b6472','#58444f','#a98d99']],['Mud Frog','frog',['#4fae50','#2a7a37','#c9f08a']],['Prickly Hog','hog',['#c99a6a','#6f4a2c','#eed0a8']],['Blue Slime','slime',['#4b9bff','#2460b8','#bfe0ff']],
['Cave Bat','bat',['#7a5cc0','#4a3488','#c0a8ff']],['Badger Boss','mole',['#3c4048','#1f2228','#ffffff']],['Gold Beetle','beetle',['#ffc02e','#b8780f','#fff6b8']],['Fox Kit','fox',['#ff8a2e','#a34a12','#fff3e0']],
['Ruby Frog','frog',['#ff3f74','#a8163f','#ffb0c6']],['Magma Slime','slime',['#f0661a','#a8260c','#ffd35c']],['Cloud Pup','fox',['#f6fbff','#a9c7e6','#ffe9a8']],['Angel Bat','bat',['#fff3c0','#d8b04a','#ffffff']],
['Comet Mole','mole',['#3fb8e0','#1b5c94','#d8fbff']],['Star Snail','snail',['#7fe9ff','#2c93c4','#fff6b8']],['Nebula Fox','fox',['#a35cff','#5330c0','#ffa6f6']],['Void Worm','worm',['#5b2bd8','#2a0f78','#ffa6f6']],
['Baby Dragon','dragon',['#3dd69a','#138a62','#d6fff2']],['Sun Hog','hog',['#ffd02e','#f0661a','#fff6c9']],['Dirt Dragon','dragon',['#b8702c','#5b2f12','#4fd45c']],['King Mole','king',['#e9edff','#8d96c6','#ffffff']]];
// ids: tools 0-23, clothes 100-123, pets 200-223
const CATS=['tool','cloth','pet'],ITEM={};
TL.forEach(([n,k,p,rad,rate,ev,br],i)=>{const r=i>>1;ITEM[i]={id:i,cat:0,n,r,slot:'tool',v:Math.round(SHOT[r]*(i%2?1.25:1)),rad:WIDE[r]*(i%2?1.06:1),rate,ev:r?Math.round(rate*3.5):0,sp:SPN[i],img:hi(toolArt(k,p)),hits:r?1:2}});
CL.forEach(([n,p],i)=>{const r=i>>1,slot=['hat','top','boots'][i%3],id=100+i;ITEM[id]={id,cat:1,n,r,slot,p:tri(p),h:i/3|0,v:slot=='hat'?10+r*12:slot=='top'?20+r*28:8+r*6};
 ITEM[id].img=hi(slot=='hat'?art(HATS[i/3|0],tri(p)):slot=='top'?art(['.311...113.','31111111112','31211311212','31.13111.12','31.11311.12','...13111...','...11311...','...22222...'],tri(p)):art(['.31...31...','.11...11...','.12...12...','.111..111..','31111311112','22222222222'],tri(p)))});
PT.forEach(([n,b,p],i)=>{const r=i>>1,id=200+i;ITEM[id]={id,cat:2,n,r,slot:'pet',v:Math.round(SHOT[r]*(i%2?.1:.08)),rad:Math.max(.5,WIDE[r]*.5),img:hi(art(BODY[b],tri(p)))}});
const ALL=Object.values(ITEM),OF=(c,r)=>ALL.filter(i=>i.cat==c&&i.r==r);
const span=r=>r<.9?'1 block':(r*2).toFixed(1)+' blocks';
function what(i,l=1){const k=1+(l-1)*.25;return i.cat==0?'Digs '+span(i.rad*(1+(l-1)*.05))+' wide'+(i.hits>1?', 2 hits each':'')+(i.ev?'. Every '+i.ev+' swings: '+i.sp+', a tunnel of '+fmt(i.v*k)+' blocks':''):i.slot=='hat'?'+'+Math.round(i.v*k)+'% luck':i.slot=='top'?'+'+Math.round(i.v*k)+'% longer special tunnels':i.slot=='boots'?'+'+Math.round(i.v*k)+'% speed':'Digs by itself, '+span(i.rad)+' wide'+(i.v?'. Every 8 bites it digs a tunnel of '+fmt(i.v*k)+' blocks':'')}
// square icon pictures: tools are turned to point up and right
function square(i,s=52){const[a,c]=mk(s),m=i.img;c.translate(s/2,s/2);if(!i.cat){c.rotate(-Math.PI/4);c.drawImage(m,-m.width/2|0,-m.height/2|0)}else c.drawImage(m,-m.width>>1,-m.height>>1);return a}
const PIC={};for(const i of ALL)PIC[i.id]=square(i,[52,30,34][i.cat]).toDataURL();
const EMPTY={};
// ---- packs
const WT=[28,56,13,2.5,.45,.06,.01],PC=[['#8a4c1a','#b8702c','#e0a05a','#8795a3'],['#4a505c','#8795a3','#dfe8ee','#ffd02e'],['#1f6b3a','#3fae50','#a9f0a0','#d8dfe6'],['#1d3f8c','#3f78d8','#a9d2ff','#ffd02e'],['#7d1c12','#e8432e','#ff9d85','#ffd02e'],['#222a44','#46527c','#9fb0e0','#ffd02e'],['#40186e','#7a35c0','#c794ff','#ffd02e'],['#0f4f63','#22a5b8','#b0fbff','#ffffff'],['#26104a','#5330a0','#a37cf0','#ffe27a']];
function odds(t,luck=0){const w=[];WT.forEach((p,o)=>{const r=t+o;if(r<12)w.push([r,p*(o>1?1+luck:1)*(r==11?.1:1)])});const s=w.reduce((a,b)=>a+b[1],0);return w.map(([r,p])=>[r,p/s])}
function packArt(cat,t){const[d,m,l,g]=PC[t],[a,c]=mk(44,40);
 if(cat==0){bx(c,5,15,34,20,m);bx(c,5,15,34,1,l);bx(c,5,31,34,4,d);for(let x=9;x<39;x+=7)bx(c,x,17,1,14,d);bx(c,3,6,38,10,m);bx(c,5,4,34,3,l);bx(c,3,13,38,3,d);for(const x of[7,33]){bx(c,x,4,4,31,g);bx(c,x+3,4,1,31,mix(g,INK,.4))}bx(c,18,11,8,10,g);bx(c,19,12,6,1,'#fff');bx(c,21,14,2,4,INK);pl(c,13,28,19,22,'#e0a05a',2);pl(c,25,22,31,28,'#dfe8ee',2)}
 if(cat==1){bx(c,7,16,30,20,m);bx(c,7,32,30,4,d);bx(c,31,16,6,20,d);bx(c,4,10,36,8,m);bx(c,4,10,36,2,l);bx(c,4,16,36,2,d);const q=t==4?'#ffd02e':t<1?'#e8432e':g;bx(c,19,10,6,26,q);bx(c,19,10,1,26,'#fff');bx(c,24,10,1,26,mix(q,INK,.4));disc(c,15,6,5,q,3);disc(c,28,6,5,q,3);disc(c,15,6,2,mix(q,INK,.5),1);disc(c,28,6,2,mix(q,INK,.5),1);bx(c,20,4,4,6,mix(q,'#ffffff',.5))}
 if(cat==2){const e=mix(l,'#ffffff',.55);for(let y=0;y<34;y++){const k=(y-20)/(y<20?19:14),w=Math.round(13*Math.sqrt(Math.max(0,1-k*k)));bx(c,22-w,y+3,w*2,1,e);bx(c,22+w*.45,y+3,w*.55,1,mix(e,d,.28));if(y>27)bx(c,22-w,y+3,w*2,1,mix(e,d,.4))}bx(c,15,10,3,6,'#fff');for(const[x,y,r]of[[28,13,3],[15,23,4],[27,27,3],[21,8,2],[20,32,2]]){disc(c,x,y,r,m);disc(c,x-1,y-1,Math.max(1,r-2),l)}}
 return line(a)}
// the blank digger, dressed. fr: legs 0 stand 1 pass 2 stride
const HEADM=['...SSSSS...','..SSSSSSV..','.SSSSSSSVV.','.SSSSKSSKV.','.SSSSKSSKV.','.VSSSSSSVV.','..VVSSSVV..'],BODYM=['...VSSV....','..SSSSSV...','..SSSSSV...','..VSSSSV...','...SSSV....'],LEGM=[['...SV.SV...','...SV.SV...','...SSVSSV..'],['....SSV....','....SSV....','....SSSV...'],['..SSV.VSS..','..SV...VS..','.SSV...VSS.']];
const manC={};function man(hat,top,boots,fr){const k=[hat,top,boots,fr]+'';if(manC[k])return manC[k];const[a,c]=mk(17,24),x=3,y=7;
 const T=ITEM[top],B=ITEM[boots],H=ITEM[hat];if(T&&T.h>4){for(let j=0;j<8;j++)bx(c,x+1-(j>>1),y+7+j,4,1,j%3?T.p[1]:T.p[2])}
 put(c,LEGM[fr],x,y+12);if(B)put(c,LEGM[fr].slice(1).map(r=>r.replace(/S/g,'1').replace(/V/g,'2')),x,y+13,B.p);
 put(c,BODYM,x,y+7);if(T)put(c,['..311112...','..3222212..','..1131112..','..2222222..'].map((r,i)=>r.slice(0,11)),x,y+7,T.p);
 put(c,HEADM,x,y);if(H)put(c,HATS[H.h],x,y-(H.h==5?4:3),H.p);return manC[k]=hi(line(a))}
