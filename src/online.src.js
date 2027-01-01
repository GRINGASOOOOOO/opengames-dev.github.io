// Room codes and direct player-to-player connections for the website version of 1 Trillion Dirt.
// Public Nostr relays only introduce players (encrypted with the room code). Game data then goes straight between them.
import {joinRoom, getRelaySockets} from 'trystero';
const KEY='trillion-dirt-room', AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789', WORD=['MOLE','WORM','CLAY','ROCK','GOLD','DIRT','BONE','RUBY'];
const clean=s=>{try{s=decodeURIComponent(s||'')}catch{s=''}return s.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12)};
const stored=()=>{try{return clean(localStorage.getItem(KEY))}catch{return''}}, pick=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const fromLink=clean(location.hash.slice(1)), before=stored();
let code=fromLink.length>=3?fromLink:before.length>=3?before:WORD[pick(8)]+Array.from({length:4},()=>AB[pick(AB.length)]).join('');
const ok=typeof RTCPeerConnection=='function'&&!!crypto.subtle;
let room=null,act=null,mine={},up=false,busy=false,gen=0,queue=Promise.resolve(),hid=0;
const me='me',peers=new Map(),subs=new Set(),conn=new Set();
const list=()=>[{peer:me,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:mine,updatedAt:Date.now()},...peers.values()];
let due=0;const fire=()=>{if(!due){due=1;queueMicrotask(()=>{due=0;const p=list();for(const f of subs)f({peers:p})})}};
const keep=()=>{try{localStorage.setItem(KEY,code)}catch{}try{history.replaceState(null,'','#'+code)}catch{}};
const gone=id=>{if(peers.delete(id))fire()};
function connect(){const g=++gen;queue=queue.then(async()=>{const old=room;room=act=null;peers.clear();fire();if(old)try{await old.leave()}catch{}if(g!=gen)return;
  const cfg={appId:'one-trillion-dirt-web-1',password:'dig-'+code,identity:'none',maxUsers:12,relayConfig:{redundancy:8}};if(window.dirtTestRelays){cfg.relayConfig={urls:window.dirtTestRelays};cfg.rtcConfig={iceServers:[]}}
  const r=joinRoom(cfg,'dig-'+code);room=r;act=r.makeAction('state');
  act.onMessage((d,{peerId})=>{if(r!=room||!d||typeof d!='object'||Array.isArray(d)||JSON.stringify(d).length>6000)return;peers.set(peerId,{peer:peerId,by:null,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:d,updatedAt:Date.now()});fire()});
  r.onPeerJoin(({peerId})=>{if(r==room&&'x'in mine)act.send(mine,{target:peerId}).catch(()=>{})});r.onPeerLeave(({peerId})=>{if(r==room)gone(peerId)})}).catch(e=>console.warn('room',e))}
const api={presence(patch){const next={...mine};for(const k in patch)patch[k]===null?delete next[k]:next[k]=patch[k];mine=next;
  if(act&&!busy&&Object.keys(room.getPeers()).length){busy=true;const t=setTimeout(()=>busy=false,1500);act.send(mine).catch(()=>{}).finally(()=>{clearTimeout(t);busy=false})}return Promise.resolve()},
 peers:list,onPeers(f){subs.add(f);fire();return()=>subs.delete(f)},onConnection(f){conn.add(f);queueMicrotask(()=>f(up));return()=>conn.delete(f)}};
setInterval(()=>{let u=peers.size>0;try{u||=Object.values(getRelaySockets()).some(s=>s?.readyState==1)}catch{}if(u!=up){up=u;for(const f of conn)f(up)}for(const[id,p]of peers)if(Date.now()-p.updatedAt>20000)gone(id)},1000);
// a tablet that was asleep has lost its connections, so join again when it wakes
document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else if(hid&&Date.now()-hid>8000&&ok)connect()});
addEventListener('online',()=>ok&&connect());addEventListener('hashchange',()=>window.dirtNet.setCode(location.hash.slice(1)));
window.dirtNet={get code(){return code},first:!before&&!fromLink,link:()=>location.href.split('#')[0]+'#'+code,setCode(c){c=clean(c);if(c.length<3||c==code){keep();return}code=c;keep();connect()}};
window.claude={use:async n=>n=='room'&&ok?api:null};keep();if(ok)connect();
