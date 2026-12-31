/* Football Striker phone: a small phone OS with a home screen, notifications and apps.
   Small apps run inside the phone; bigger ones open full screen through S.go(). */
const StrikerPhone = S => {
  const { L, SH, A, C } = S;
  const SX = 208, SY = 20, SW = 224, SH_ = 320; // screen rectangle
  const WALLPAPERS = [['#2f6b5e', '#1f4a41'], ['#26365e', '#5b3a6e'], ['#e07b39', '#b8483a'], ['#3c7a4a', '#d9a441'], ['#252921', '#3f454f'], ['#8fc1e3', '#2f5f8a']];
  const TIER = { basic: 0, smart: 1, pro: 2, ultra: 3 };
  // [id, label, colour, tier, opens]
  const APPS = [
    ['messages', 'Messages', '#3c7a4a', 0, 'in'], ['contacts', 'Contacts', '#7a7f86', 0, 'in'], ['calendar', 'Calendar', '#d9a441', 0, 'calendar'], ['jobs', 'Activities', '#e07b39', 0, 'in'], ['map', 'Map', '#2f5f8a', 0, 'map'],
    ['player', 'Player', '#2f6b5e', 0, 'player'], ['skills', 'Skills', '#b8483a', 0, 'trees'], ['persona', 'Persona', '#7a3b6e', 0, 'persona'], ['legends', 'Specialty', '#a8781f', 0, 'legends'], ['league', 'League', '#3c7a4a', 0, 'league'], ['cup', 'Cup', '#c9a84c', 0, 'cup'], ['europe', 'Champions', '#1f3b73', 0, 'europe'], ['transfers', 'Transfers', '#e07b39', 0, 'inbox'],
    ['mentors', 'Mentors', '#5b3a6e', 0, 'mentors'], ['bank', 'Bank', '#26365e', 0, 'in'], ['wardrobe', 'Wardrobe', '#c96b8a', 0, 'wardrobe'], ['garage', 'Garage', '#3f454f', 0, 'in'], ['music', 'Music', '#c8463c', 0, 'in'],
    ['social', 'Pitchgram', '#d94f8a', 1, 'in'], ['news', 'News', '#b8483a', 1, 'in'], ['camera', 'Camera', '#252921', 1, 'in'], ['gallery', 'Gallery', '#e8a0b8', 1, 'in'],
    ['flights', 'Flights', '#4a8bc2', 1, 'in'], ['fitness', 'Fitness', '#2fb38a', 2, 'in'], ['weather', 'Weather', '#8fc1e3', 2, 'in'], ['scout', 'Scout', '#7a6a4a', 3, 'in'],
    ['settings', 'Settings', '#65685e', 0, 'in'], ['help', 'Help', '#7a7f86', 0, 'help']
  ];
  const APP = Object.fromEntries(APPS.map(a => [a[0], a]));
  const DOCK = ['messages', 'map', 'skills', 'player'];
  const career = () => S.career(), life = () => S.career().life;
  const tier = () => TIER[life().phone] || 0;
  const available = () => APPS.filter(a => a[3] <= tier() && !DOCK.includes(a[0]));

  // ---------- Messages ----------
  const CONTACTS = {
    agent: { name: 'Your agent', color: '#2f5f8a' }, manager: { name: 'The manager', color: '#252921' }, mum: { name: 'Mum', color: '#c96b8a' },
    captain: { name: 'Club captain', color: '#b8483a' }, physio: { name: 'Club physio', color: '#2fb38a' }, sponsor: { name: 'Sponsorship team', color: '#d9a441' },
    fan: { name: 'Fan club', color: '#e07b39' }, bank: { name: 'Bank', color: '#26365e' }, coach: { name: 'National coach', color: '#3c7a4a' }
  };
  function thread(id) { return (life().threads[id] ||= []); }
  function send(id, text, choices) {
    const c = career();
    const msg = { from: 'them', text, when: `${S.dayName()} ${S.clock(c.world.hour)}`, read: false };
    if (choices) msg.choices = choices;
    const t = thread(id);
    t.push(msg);
    if (t.length > 25) t.splice(0, t.length - 25);
    if (life().notify !== false) S.notify(`${CONTACTS[id]?.name || id}: ${text}`);
  }
  const unread = () => Object.values(life().threads).reduce((n, t) => n + t.filter(m => m.from === 'them' && !m.read).length, 0);
  function reply(id, msgIndex, choice) {
    const c = career(), m = thread(id)[msgIndex];
    if (!m || !m.choices) return;
    const ch = m.choices[choice];
    delete m.choices;
    thread(id).push({ from: 'me', text: ch.label, when: `${S.dayName()} ${S.clock(c.world.hour)}`, read: true });
    const fx = ch.fx || {};
    if (fx.money) { c.money += fx.money; L.logMoney(c, ch.memo || 'Deal', fx.money); }
    if (fx.rep) c.rep = L.clamp(c.rep + fx.rep, 0, 1000);
    if (fx.form) c.form = L.clamp(c.form + fx.form, 0, 100);
    if (fx.followers) life().followers = Math.max(0, life().followers + fx.followers);
    if (fx.energy) c.world.energy = L.clamp(c.world.energy + fx.energy, 0, L.maxEnergy(c));
    // Every reply says something about who you are.
    if (ch.trait && L.instinct(c, ch.trait[0], ch.trait[1])) S.toast(`Your ${L.PE.TRAIT[ch.trait[0]].name} instinct boils over: open Persona`);
    if (ch.answer) thread(id).push({ from: 'them', text: ch.answer, when: `${S.dayName()} ${S.clock(c.world.hour)}`, read: true });
    if (ch.open) S.go(ch.open, { back: 'phone' });
    S.save();
  }
  // Career events become messages.
  function onEvent(kind, data = {}) {
    const c = career(), first = c.name.split(' ')[0], club = S.myTeam().name;
    const seed = c.season * 100 + c.week * 7 + c.world.day;
    const roll = L.seeded(seed + kind.length * 31)();
    if (kind === 'start') {
      send('mum', `So proud of you, ${first}! Remember to eat properly and sleep early. Call me after your first match.`);
      send('manager', `Welcome to ${club}. Train hard, be on time on Saturday, and the shirt is yours.`);
    } else if (kind === 'match') {
      const r = data.rating;
      if (r >= 8) send('manager', [`Outstanding today. ${r} rating. Keep that level.`, `That is why we picked you. Superb.`][Math.floor(roll * 2)]);
      else if (r < 6) send('manager', `Not your day. Rest, then show me something in training.`, [{ label: 'I will work harder', fx: { form: 2 }, trait: ['grinder', 10], answer: 'Good. Actions, not words.' }, { label: 'The pitch was terrible', fx: { form: -1 }, trait: ['rebel', 10], answer: 'No excuses in this club.' }]);
      if (data.goals) send('fan', `What a goal! The whole stand was singing your name. Can you post a celebration pic?`, [{ label: 'Post a selfie', fx: { followers: 80 + data.goals * 60 }, trait: ['showman', 8], answer: 'Legend!' }, { label: 'Maybe later', answer: 'No worries!' }]);
      // The people around you react to the persona you show.
      // (Its own hashed roll: the day roll above barely moves from one match to the next.)
      const who = L.PE.persona(c.persona), react = L.seeded(Math.imul(seed + 7, 2654435761) >>> 0)();
      if (who.core && react < .35) { const r = L.PE.REACTIONS[who.core]; send(r.from, r.text, r.choices.map(ch => ({ ...ch }))); }
      if (roll < .35) send('captain', ['Team dinner on Thursday. You are paying, new boy!', 'Recovery session tomorrow. Don\'t be late.', 'Good shift today. We go again next week.'][Math.floor(roll * 9) % 3]);
    } else if (kind === 'payday') {
      send('bank', `Payment received: ${SH.money(data.net)}. Balance ${SH.money(c.money)}.`);
      if (c.form < 45 && roll < .5) send('physio', 'Your numbers look tired. Book a massage or an ice bath before Saturday.');
      if (c.week === 2) send('mum', 'Did you get paid? Put some in savings, darling!', [{ label: 'Already done', answer: 'That\'s my child!' }, { label: 'I bought trainers…', answer: 'Of course you did.' }]);
    } else if (kind === 'offers') {
      send('agent', `${data.count} club${data.count > 1 ? 's are' : ' is'} interested. Want to see the offers?`, [{ label: 'Show me', open: 'inbox' }, { label: 'I am happy here', fx: { rep: 1 }, trait: ['team', 8], answer: 'Loyal. The fans will like that.' }]);
    } else if (kind === 'sponsor') {
      const amount = Math.round((300 + c.rep * 8 + life().followers / 20) / 50) * 50;
      send('sponsor', `A sportswear brand wants you for a photo shoot. They offer ${SH.money(amount)}.`, [
        { label: 'Accept', fx: { money: amount, followers: 150 }, memo: 'Photo shoot', answer: 'Great! The shoot is booked.' },
        { label: 'Ask for more', trait: ['rebel', 8], fx: roll < .5 ? { money: Math.round(amount * 1.6), followers: 150 } : {}, memo: 'Photo shoot', answer: roll < .5 ? 'They agreed to 60% more!' : 'They walked away. Maybe next time.' },
        { label: 'Decline', answer: 'Understood.' }]);
    } else if (kind === 'morning') {
      if (roll < .12) send('mum', ['Good morning! Wrap up warm today.', 'Your grandad watched your highlights five times.', 'Are you eating vegetables?'][Math.floor(roll * 25) % 3]);
      else if (roll < .2 && !c.youth) send('captain', 'Fancy a kickabout in the park later? Some of the lads are going.');
      else if (roll < .26 && c.rep >= 80) onEvent('sponsor');
    } else if (kind === 'callup') send('coach', `Congratulations, ${first}. You are in my squad. See you at camp on Thursday.`);
  }

  // ---------- Drawing helpers ----------
  const ctx = () => S.ctx();
  function frame() {
    const g = ctx(), t = life().phone, fr = SH.PHONES[t]?.frame || '#252921';
    S.rr(SX - (t === 'basic' ? 16 : 10), SY - 14, SW + (t === 'basic' ? 32 : 20), SH_ + 28, t === 'basic' ? 14 : 22); g.fillStyle = fr; g.fill();
    if (t === 'ultra') { g.strokeStyle = '#d9a441'; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = '#16201c'; g.fillRect(SX, SY, SW, SH_);
    if (t !== 'basic') { g.fillStyle = fr; S.rr(SX + SW / 2 - 22, SY - 2, 44, 8, 4); g.fill(); }
  }
  function wallpaper() {
    const g = ctx(), [a, b] = WALLPAPERS[life().wallpaper % WALLPAPERS.length];
    if (tier() === 0) { g.fillStyle = '#a9b88a'; g.fillRect(SX, SY, SW, SH_); return; }
    g.fillStyle = a; g.fillRect(SX, SY, SW, SH_);
    g.fillStyle = b; for (let i = 0; i < 12; i++) g.fillRect(SX, SY + SH_ - i * 14 - 14, SW, 7 + i % 3);
    g.fillStyle = '#ffffff10'; g.beginPath(); g.arc(SX + SW * .7, SY + 70, 60, 0, Math.PI * 2); g.fill();
  }
  const fg = () => tier() === 0 ? '#2a3320' : C.chalk;
  function statusBar() {
    const c = career(), g = ctx(), col = fg();
    S.text(S.clock(c.world.hour), SX + 8, SY + 11, { size: 10, color: col });
    const e = c.world.energy / L.maxEnergy(c);
    g.fillStyle = col; g.fillRect(SX + SW - 26, SY + 5, 16, 7); g.fillStyle = tier() === 0 ? '#a9b88a' : '#16201c'; g.fillRect(SX + SW - 25, SY + 6, 14, 5);
    g.fillStyle = e < .25 ? '#e0483a' : col; g.fillRect(SX + SW - 25, SY + 6, Math.max(1, Math.round(14 * e)), 5); g.fillStyle = col; g.fillRect(SX + SW - 10, SY + 7, 1, 3);
    for (let i = 0; i < 4; i++) g.fillRect(SX + SW - 48 + i * 4, SY + 11 - i * 2 - 2, 3, i * 2 + 2);
    S.text(S.weatherGlyph(), SX + SW - 62, SY + 11, { size: 10, color: col });
  }
  function appIcon(id, x, y, s = 32) {
    const g = ctx(), a = APP[id], k = s / 32;
    S.rr(x, y, s, s, 8 * k); g.fillStyle = tier() === 0 ? '#5f6b4a' : a[2]; g.fill();
    const r = A.grid(g, x + 8 * k, y + 8 * k, k), w = '#f8f7f2';
    const p = { europe: () => { r(7, 1, 2, 2, w); r(5, 3, 6, 2, w); r(1, 5, 14, 2, w); r(3, 7, 10, 2, w); r(4, 9, 8, 2, w); r(3, 11, 4, 2, w); r(9, 11, 4, 2, w); r(2, 13, 3, 2, w); r(11, 13, 3, 2, w); }, cup: () => { r(3, 1, 10, 7, w); r(1, 2, 2, 4, w); r(13, 2, 2, 4, w); r(5, 3, 2, 3, a[2]); r(7, 8, 2, 3, w); r(4, 11, 8, 2, w); r(3, 13, 10, 2, w); }, jobs: () => { r(2, 1, 12, 14, w); for (const y of [4, 8, 12]) { r(4, y - 1, 2, 2, a[2]); r(7, y - 1, 5, 1, a[2]); } }, messages: () => { r(1, 3, 14, 9, w); r(3, 12, 3, 3, w); }, contacts: () => { r(5, 1, 6, 6, w); r(2, 9, 12, 6, w); }, calendar: () => { r(1, 2, 14, 13, w); r(1, 2, 14, 4, '#b8483a'); r(4, 8, 2, 2, a[2]); r(8, 8, 2, 2, a[2]); r(4, 11, 2, 2, a[2]); }, map: () => { r(5, 1, 6, 8, w); r(7, 9, 2, 6, w); r(7, 3, 2, 2, a[2]); },
      legends: () => { r(7, 1, 2, 3, w); r(1, 5, 14, 3, w); r(3, 8, 10, 2, w); r(4, 10, 8, 2, w); r(3, 12, 3, 3, w); r(10, 12, 3, 3, w); r(6, 6, 4, 1, a[2]); },
      persona: () => { r(2, 2, 12, 8, w); r(4, 4, 3, 2, a[2]); r(9, 4, 3, 2, a[2]); r(5, 7, 6, 1, a[2]); r(3, 10, 10, 2, w); r(5, 12, 6, 2, w); r(7, 14, 2, 1, w); },
      player: () => { r(5, 1, 6, 6, w); r(3, 8, 10, 7, w); r(7, 9, 2, 4, a[2]); }, skills: () => { r(7, 1, 2, 2, w); r(2, 12, 3, 3, w); r(11, 12, 3, 3, w); r(7, 3, 2, 5, w); r(3, 8, 10, 2, w); r(3, 10, 2, 2, w); r(11, 10, 2, 2, w); }, league: () => { r(1, 8, 4, 7, w); r(6, 2, 4, 13, w); r(11, 5, 4, 10, w); }, transfers: () => { r(1, 4, 11, 2, w); r(9, 2, 2, 6, w); r(4, 10, 11, 2, w); r(5, 8, 2, 6, w); },
      mentors: () => { r(7, 1, 2, 3, w); r(2, 5, 12, 3, w); r(4, 8, 8, 3, w); r(3, 11, 3, 4, w); r(10, 11, 3, 4, w); }, bank: () => { r(1, 5, 14, 2, w); r(7, 1, 2, 4, w); r(2, 8, 2, 5, w); r(7, 8, 2, 5, w); r(12, 8, 2, 5, w); r(1, 13, 14, 2, w); }, wardrobe: () => { r(3, 2, 10, 2, w); r(1, 4, 14, 3, w); r(3, 7, 10, 8, w); }, garage: () => { r(1, 7, 14, 5, w); r(3, 4, 10, 3, w); r(2, 12, 3, 2, '#252921'); r(11, 12, 3, 2, '#252921'); },
      social: () => { r(2, 2, 12, 12, w); r(4, 4, 8, 8, a[2]); r(6, 6, 4, 4, w); r(11, 3, 2, 2, a[2]); }, news: () => { r(1, 2, 14, 12, w); r(3, 4, 6, 4, a[2]); r(10, 4, 3, 1, a[2]); r(10, 6, 3, 1, a[2]); r(3, 10, 10, 1, a[2]); }, camera: () => { r(1, 4, 14, 10, w); r(5, 2, 6, 2, w); r(5, 6, 6, 6, a[2]); r(6, 7, 4, 4, w); }, gallery: () => { r(1, 2, 14, 12, w); r(2, 9, 5, 4, '#3c7a4a'); r(6, 7, 5, 6, '#2f6b5e'); r(10, 4, 3, 3, '#d9a441'); },
      flights: () => { r(1, 7, 14, 2, w); r(6, 3, 3, 10, w); r(2, 5, 2, 6, w); }, fitness: () => { r(1, 8, 3, 1, w); r(4, 5, 2, 6, w); r(6, 3, 2, 10, w); r(8, 6, 2, 4, w); r(10, 8, 5, 1, w); }, weather: () => { r(9, 2, 5, 5, '#f2c94c'); r(2, 7, 11, 5, w); r(4, 5, 5, 3, w); }, scout: () => { r(2, 2, 8, 8, w); r(4, 4, 4, 4, a[2]); r(9, 9, 5, 5, w); },
      settings: () => { r(6, 1, 4, 14, w); r(1, 6, 14, 4, w); r(3, 3, 10, 10, w); r(6, 6, 4, 4, a[2]); },
      music: () => { r(5, 1, 9, 3, w); r(5, 4, 2, 7, w); r(12, 4, 2, 6, w); r(2, 10, 5, 4, w); r(9, 9, 5, 4, w); }, help: () => S.text('?', x + s / 2, y + s * .72, { size: s > 28 ? 20 : 13, color: w, align: 'center' }) }[id];
    if (p) p();
  }
  function badgeFor(id) {
    const c = career();
    if (id === 'messages') return unread();
    if (id === 'skills') return c.sp;
    if (id === 'persona') return (c.persona?.urges.length || 0) + (c.persona?.pp || 0);
    // A specialty unlocked and not yet looked at (D42).
    if (id === 'legends') return c.legends ? Object.keys(c.legends.open).filter(k => !c.legends.seen[k]).length : 0;
    if (id === 'transfers') return c.offers.length;
    return 0;
  }
  function iconButton(id, x, y) {
    const a = APP[id];
    S.button('app-' + id, x, y, 52, 54, '', { onPress: () => open(id), radius: 10, ghost: true });
    appIcon(id, x + 10, y + 4);
    S.text(a[1], x + 26, y + 48, { size: 9, color: fg(), align: 'center', max: 52, shadow: tier() ? '#00000066' : null });
    const n = badgeFor(id);
    if (n) { S.panel(x + 34, y, 16, 12, { fill: '#e0483a', stroke: 'transparent', radius: 6 }); S.text(n > 9 ? '9+' : n, x + 42, y + 9, { size: 9, color: '#fff', align: 'center' }); }
  }
  function open(id) {
    const a = APP[id];
    if (!a || a[3] > tier()) return;
    if (a[4] === 'in') { const scr = S.scr(); scr.app = id; scr.sub = {}; S.focus(null); if (id === 'messages') scr.sub.list = true; return; }
    S.go(a[4], { tab: a[4] === 'player' ? 'stats' : a[4] === 'trees' ? 'moves' : undefined, page: 0, back: 'phone' });
  }
  function appHeader(title, back) {
    const g = ctx();
    g.fillStyle = tier() === 0 ? '#8a9a6a' : '#f8f7f2'; g.fillRect(SX, SY + 14, SW, SH_ - 14);
    g.fillStyle = tier() === 0 ? '#5f6b4a' : APP[S.scr().app]?.[2] || C.ink; g.fillRect(SX, SY + 14, SW, 24);
    S.button('phone-back', SX + 2, SY + 16, 30, 20, '←', { size: 12, dark: true, radius: 6, onPress: back || (() => { S.scr().app = null; S.focus('app-' + (S.scr().lastApp || 'messages')); }) });
    S.text(title, SX + 38, SY + 30, { size: 12, color: '#f8f7f2', max: SW - 44 });
  }
  const inner = () => tier() === 0 ? '#2a3320' : C.ink;
  const mute = () => tier() === 0 ? '#4a5538' : C.muted;

  // ---------- Apps ----------
  function drawMessages() {
    const scr = S.scr(), sub = scr.sub;
    if (sub.thread) {
      const id = sub.thread, t = thread(id);
      appHeader(CONTACTS[id]?.name || id, () => { sub.thread = null; });
      t.forEach(m => { m.read = true; });
      let y = SY + SH_ - 8;
      const last = t[t.length - 1];
      if (last && last.choices) {
        last.choices.slice().reverse().forEach((ch, k) => { const i = last.choices.length - 1 - k; S.button('reply-' + i, SX + 8, y - 22, SW - 16, 20, ch.label, { size: 10, primary: i === 0, radius: 10, onPress: () => reply(id, t.length - 1, i) }); y -= 24; });
        y -= 2;
      }
      for (let i = t.length - 1; i >= 0 && y > SY + 60; i--) {
        const m = t[i], mine = m.from === 'me';
        const lines = S.lines(m.text, SW - 64, 10);
        const h = lines.length * 10 + 8, w = Math.min(SW - 40, Math.max(...lines.map(l => S.measure(l, 10))) + 14);
        y -= h + 6;
        const x = mine ? SX + SW - 8 - w : SX + 8;
        S.panel(x, y, w, h, { fill: mine ? '#2f6b5e' : '#e6e7dc', stroke: 'transparent', radius: 7 });
        lines.forEach((l, k) => S.text(l, x + 7, y + 12 + k * 10, { size: 10, color: mine ? '#f8f7f2' : C.ink }));
      }
      return;
    }
    appHeader('Messages');
    const ids = Object.keys(life().threads).filter(id => life().threads[id].length).sort((a, b) => thread(b).length - thread(a).length);
    if (!ids.length) S.text('No messages yet.', SX + 12, SY + 60, { size: 11, color: mute() });
    ids.slice(0, 9).forEach((id, i) => {
      const t = thread(id), last = t[t.length - 1], y = SY + 42 + i * 31, n = t.filter(m => m.from === 'them' && !m.read).length;
      S.button('thread-' + id, SX + 4, y, SW - 8, 29, '', { radius: 6, onPress: () => { sub.thread = id; } });
      S.panel(SX + 9, y + 5, 19, 19, { fill: CONTACTS[id]?.color || C.accent, stroke: 'transparent', radius: 10 });
      S.text((CONTACTS[id]?.name || id)[0], SX + 18, y + 18, { size: 10, color: '#fff', align: 'center' });
      S.text(CONTACTS[id]?.name || id, SX + 34, y + 12, { size: 10, color: inner(), max: 130 });
      S.text(last.text, SX + 34, y + 24, { size: 9, color: mute(), max: SW - 70 });
      if (n) { S.panel(SX + SW - 22, y + 8, 14, 12, { fill: '#e0483a', stroke: 'transparent', radius: 6 }); S.text(n, SX + SW - 15, y + 17, { size: 9, color: '#fff', align: 'center' }); }
      else if (last.choices) S.text('•', SX + SW - 15, y + 18, { size: 10, color: C.orange, align: 'center' });
    });
  }
  function drawContacts() {
    const c = career();
    appHeader('Contacts');
    const met = L.MENTORS.filter(m => (c.medals[m.id] || []).some(Boolean));
    const rows = [
      ['Taxi', 'Ride anywhere in the city', () => S.go('map', { back: 'phone' })],
      ['Club physio', 'Home massage · 120 · 1 h', () => { const r = S.blockReason(1, 0, 120); if (r) { S.toast(r); return; } S.spend(1, 0, 120); c.world.energy = Math.min(L.maxEnergy(c), c.world.energy + 30); L.logMoney(c, 'Home massage', -120); S.save(); S.toast(`Massage done · energy ${c.world.energy}`); }],
      ['Mum', 'A quick chat · +2 form', () => { if (c.world.daily.mum) { S.toast('You already called today'); return; } c.world.daily.mum = true; c.form = L.clamp(c.form + 2, 0, 100); S.save(); S.toast('"I love you. Now go and train!" · +2 form'); }],
      ...met.map(m => [m.name, `Mentor in ${L.CITY[m.at].name}`, () => S.toast(`${m.name.split(' ').pop()}: "Come and see me in ${L.CITY[m.at].name}. ${m.intro.split('.')[0]}."`)])
    ];
    rows.slice(0, 9).forEach(([name, sub, fn], i) => S.button('contact-' + i, SX + 6, SY + 42 + i * 30, SW - 12, 27, name, { size: 10, sub, align: 'left', pad: 8, radius: 6, onPress: fn }));
  }
  function drawBank() {
    const c = career(), l = life(), pay = L.weeklyIncome(c);
    appHeader('Bank');
    S.panel(SX + 8, SY + 44, SW - 16, 52, { fill: '#26365e', stroke: 'transparent', radius: 8 });
    S.text('Current account', SX + 16, SY + 58, { size: 9, color: '#cfe0ea' });
    S.text(SH.money(c.money), SX + 16, SY + 82, { size: 20, color: '#f8f7f2' });
    S.text(`Savings ${SH.money(l.savings)} · 1%/week`, SX + 16, SY + 92, { size: 9, color: '#cfe0ea', max: SW - 30 });
    const amounts = [100, 1000, 10000];
    amounts.forEach((a, i) => S.button('dep-' + i, SX + 8 + i * 70, SY + 102, 66, 22, `Save ${a >= 1000 ? a / 1000 + 'k' : a}`, { size: 9, radius: 6, disabled: c.money < a, onPress: () => { SH.deposit(c, a); S.save(); } }));
    amounts.forEach((a, i) => S.button('wd-' + i, SX + 8 + i * 70, SY + 128, 66, 22, `Take ${a >= 1000 ? a / 1000 + 'k' : a}`, { size: 9, radius: 6, disabled: l.savings < a, onPress: () => { SH.withdraw(c, a); S.save(); } }));
    S.text(`Weekly: +${SH.money(pay.wage)} wage${pay.sponsor ? ` · +${SH.money(pay.sponsor)} sponsors` : ''}`, SX + 10, SY + 166, { size: 9, color: inner(), max: SW - 20 });
    S.text(`Costs: ${SH.money(pay.rent)} rent · ${SH.money(pay.agentFee)} agent`, SX + 10, SY + 178, { size: 9, color: mute(), max: SW - 20 });
    S.text('Recent', SX + 10, SY + 194, { size: 10, color: inner() });
    l.tx.slice(0, 11).forEach((t, i) => {
      S.text(t.label, SX + 10, SY + 207 + i * 11, { size: 9, color: inner(), max: 130 });
      S.text(SH.money(t.amount), SX + SW - 10, SY + 207 + i * 11, { size: 9, color: t.amount < 0 ? C.bad : C.good, align: 'right' });
    });
  }
  function drawGarage() {
    const c = career(), l = life();
    appHeader('Garage');
    if (!l.cars.length) { S.text('No cars yet.', SX + 12, SY + 60, { size: 11, color: mute() }); S.wrapText('Visit AutoCity Motors to buy one. Cars wait at the parking spot next to your home, and you can drive them around the city.', SX + 12, SY + 78, SW - 24, 11, { size: 10, color: mute() }); return; }
    l.cars.forEach((id, i) => {
      const item = SH.ITEM[id], y = SY + 44 + i * 44, on = l.car === id;
      S.button('car-' + id, SX + 6, y, SW - 12, 40, '', { selected: on, radius: 7, onPress: () => { l.car = id; S.save(); } });
      A.car(ctx(), SX + 34, y + 20, item.color, 'right', item.body);
      S.text(item.name, SX + 62, y + 16, { size: 10, color: inner(), max: 140 });
      S.text(on ? 'Selected · parked at home' : 'Tap to use', SX + 62, y + 30, { size: 9, color: on ? C.accent : mute() });
    });
  }
  function drawSocial() {
    const c = career(), l = life(), sub = S.scr().sub;
    appHeader('Pitchgram');
    S.panel(SX + 6, SY + 42, SW - 12, 54, { fill: '#fff', stroke: C.line, radius: 8 });
    const g = ctx(); g.save(); S.rr(SX + 12, SY + 48, 40, 42, 20); g.clip(); A.turf(g, SX + 12, SY + 48, 40, 42, 10); A.portrait(g, SX + 16, SY + 52, 2, c.look, S.kitNow(), {}, S.nation(), S.outfit()); g.restore();
    S.text('@' + c.name.toLowerCase().replace(/[^a-z0-9]/g, ''), SX + 58, SY + 58, { size: 10, color: C.ink, max: 150 });
    S.text(`${compact(l.followers)} followers · ${l.posts.length} posts`, SX + 58, SY + 72, { size: 9, color: C.muted });
    S.text(`Style ${SH.styleScore(c)} · ${L.repTitle(c.rep)}`, SX + 58, SY + 84, { size: 9, color: C.accent });
    const today = `${c.season}:${c.week}:${c.world.day}`;
    const posted = l.posts.some(p => p.day === today);
    const kinds = [['training', 'Training selfie'], ['style', 'Outfit of the day'], ['city', `Exploring ${S.world().city.name}`], ['charity', 'Visit a local school']];
    if (sub.compose) {
      S.text('What do you want to post?', SX + 10, SY + 112, { size: 10, color: C.ink });
      kinds.forEach(([k, label], i) => S.button('post-' + k, SX + 8, SY + 120 + i * 28, SW - 16, 24, label, { size: 10, radius: 7, onPress: () => post(k, label) }));
      S.button('post-cancel', SX + 8, SY + 236, SW - 16, 22, 'Cancel', { size: 10, radius: 7, onPress: () => { sub.compose = false; } });
      return;
    }
    S.button('compose', SX + 8, SY + 100, SW - 16, 22, posted ? 'Posted today · come back tomorrow' : '+ New post', { size: 10, radius: 7, primary: !posted, disabled: posted, onPress: () => { sub.compose = true; } });
    const feed = [...l.posts.slice(-3).reverse().map(p => ({ who: 'You', text: p.text, likes: p.likes })), ...fakeFeed()].slice(0, 6);
    feed.forEach((p, i) => {
      const y = SY + 128 + i * 34;
      S.panel(SX + 6, y, SW - 12, 31, { fill: '#fff', stroke: C.line, radius: 6 });
      S.text(p.who, SX + 12, y + 11, { size: 9, color: p.who === 'You' ? C.accent : C.ink, max: 120 });
      S.text(`♥ ${compact(p.likes)}`, SX + SW - 12, y + 11, { size: 9, color: '#d94f8a', align: 'right' });
      S.text(p.text, SX + 12, y + 24, { size: 9, color: C.muted, max: SW - 26 });
    });
  }
  function post(kind, label) {
    const c = career(), l = life(), fx = L.effects(c);
    const base = { training: 40 + c.form, style: 20 + SH.styleScore(c) * 6, city: 50 + (S.world().city.id !== c.world.home ? 60 : 0), charity: 60 + c.rep / 4 }[kind];
    const gain = Math.round(base * (1 + (fx.followerBoost || 0)) * (1 + l.followers / 50000));
    const likes = Math.round(l.followers * (.04 + Math.random() * .05) + gain);
    l.followers += gain;
    if (kind === 'charity') c.rep = Math.min(1000, c.rep + 2);
    l.posts.push({ day: `${c.season}:${c.week}:${c.world.day}`, text: label, likes, kind });
    if (l.posts.length > 20) l.posts.shift();
    S.scr().sub.compose = false;
    OGAudio.play('success');
    S.save();
    S.toast(`Posted! +${gain} followers${kind === 'charity' ? ' · +2 reputation' : ''}`);
  }
  function fakeFeed() {
    const c = career(), rng = L.seeded(c.season * 53 + c.week * 11 + c.world.day);
    const club = S.myTeam(), m = L.MENTORS[Math.floor(rng() * L.MENTORS.length)];
    return [
      { who: club.name, text: `Matchday ${Math.min(c.league.next + 1, c.league.fixtures.length)} is coming. Get your tickets!`, likes: 2000 + Math.floor(rng() * 40000) },
      { who: m.name, text: `Great session in ${L.CITY[m.at].name} today.`, likes: 50000 + Math.floor(rng() * 900000) },
      { who: 'Football Daily', text: 'Who is the best young player in the world right now?', likes: 800 + Math.floor(rng() * 9000) }
    ];
  }
  const compact = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);
  function headlines() {
    const c = career(), table = L.standings(c.league), leader = table[0].team, me = table.findIndex(r => r.team.id === c.club) + 1;
    const rng = L.seeded(c.season * 97 + c.week);
    const m = L.MENTORS[Math.floor(rng() * L.MENTORS.length)];
    const last = c.league.results.filter(r => r.round === c.league.next).slice(0, 3);
    const list = [
      [`${leader.name} top the ${c.league.name.split(' · ').pop()}`, `${table[0].pts} points from ${table[0].p} games.`],
      [`${S.myTeam().name} sit ${me}${['st', 'nd', 'rd'][me - 1] || 'th'}`, c.seasonStats.goals ? `${c.name} has ${c.seasonStats.goals} goal${c.seasonStats.goals > 1 ? 's' : ''} this season.` : `Fans wait for ${c.name.split(' ').pop()} to make a mark.`],
      ...last.map(r => { const h = L.team(c.league, r.home), a = L.team(c.league, r.away); return [`${h.short} ${r.hg}–${r.ag} ${a.short}`, `${h.name} vs ${a.name}, matchday ${r.round}.`]; }),
      ...euroNews(c),
      ...cupNews(c),
      [`${m.name} spotted in ${L.CITY[m.at].name}`, 'Rumours say they are coaching young players again.'],
      c.offers.length ? [`Clubs circle for ${c.name.split(' ').pop()}`, `${c.offers.length} offer${c.offers.length > 1 ? 's' : ''} on the table, sources say.`] : [`Transfer window ${c.week < Math.floor(L.seasonLength(c) / 2) + 1 ? 'opens soon' : 'talk heats up'}`, 'Agents are busy across Europe.']
    ];
    return list;
  }
  // The latest continental matchday: your club's result, the winners, or the biggest win.
  function euroNews(c) {
    const e = c.euro, day = e && e.season === c.season && e.days.filter(d => d.res).pop();
    if (!day) return [];
    if (e.winner != null) return [[`${e.teams[e.winner].name} win the ${e.short}`, `${e.name} champions, ${L.seasonLabel(e.season)}.`]];
    const me = e.teams.findIndex(t => t.id === c.club), label = L.euroDayLabel(e, day);
    let i = day.fx.findIndex(p => p.includes(me));
    if (i < 0) i = day.res.map((r, j) => [Math.abs(r[0] - r[1]) * 10 + r[0] + r[1], j]).sort((a, b) => b[0] - a[0])[0][1];
    const [h, a] = day.fx[i], [hg, ag] = day.res[i];
    return [[`${e.short}: ${e.teams[h].name} ${hg}–${ag} ${e.teams[a].name}`, `${label}.`]];
  }
  // The latest cup round: a giant-killing if there was one, else the winners.
  function cupNews(c) {
    const cup = c.cup, done = cup && cup.season === c.season && cup.rounds.filter(r => r.res).pop();
    if (!done) return [];
    if (cup.winner != null) return [[`${cup.teams[cup.winner].name} lift the ${cup.name}`, `Champions of the ${cup.name} ${L.seasonLabel(cup.season)}.`]];
    const shock = done.res.map((r, i) => { const loser = done.ties[i].find(t => t !== r.win); return { w: cup.teams[r.win], l: cup.teams[loser], gap: cup.teams[loser].rating - cup.teams[r.win].rating, r }; }).sort((a, b) => b.gap - a.gap)[0];
    return [shock.gap >= 5 ? [`Cup shock! ${shock.w.name} knock out ${shock.l.name}`, `${cup.name} ${done.name.toLowerCase()}${shock.r.pens ? ', on penalties' : ''}.`] : [`${cup.name} ${done.name.toLowerCase()} complete`, `${done.res.length} ties decided.`]];
  }
  function drawNews() {
    appHeader('News');
    headlines().slice(0, 7).forEach(([h, d], i) => {
      const y = SY + 44 + i * 40;
      S.panel(SX + 6, y, SW - 12, 37, { fill: '#fff', stroke: C.line, radius: 6 });
      ctx().fillStyle = ['#b8483a', '#2f5f8a', '#3c7a4a', '#d9a441'][i % 4]; ctx().fillRect(SX + 6, y + 4, 3, 29);
      S.text(h, SX + 14, y + 14, { size: 10, color: C.ink, max: SW - 28 });
      S.text(d, SX + 14, y + 28, { size: 9, color: C.muted, max: SW - 28 });
    });
  }
  function drawCamera() {
    const c = career(), w = S.world(), g = ctx();
    appHeader('Camera');
    const vx = SX + 6, vy = SY + 44, vw = SW - 12, vh = 200;
    g.save(); g.beginPath(); g.rect(vx, vy, vw, vh); g.clip();
    const cam = S.cam(), px = S.pl();
    g.imageSmoothingEnabled = false;
    g.drawImage(w.img, Math.max(0, px.x - vw / 2), Math.max(0, px.y - vh / 2 - 10), vw, vh, vx, vy, vw, vh);
    A.walker(g, vx + vw / 2, vy + vh / 2 + 10, c.look, S.kitNow(), {}, 'down', 0, S.nation(), undefined, S.outfit());
    g.restore();
    g.strokeStyle = '#f8f7f2'; g.lineWidth = 1; for (const [a, b] of [[vx + 8, vy + 8], [vx + vw - 16, vy + 8], [vx + 8, vy + vh - 16], [vx + vw - 16, vy + vh - 16]]) g.strokeRect(a + .5, b + .5, 8, 8);
    void cam;
    S.text(`${w.city.name} · ${S.clock(c.world.hour)}`, vx + 6, vy + vh + 14, { size: 10, color: C.ink });
    S.button('snap', SX + SW / 2 - 24, SY + 270, 48, 40, '', { radius: 20, primary: true, onPress: () => {
      const near = S.nearestPlace();
      life().photos.push({ city: w.city.id, label: near, when: `S${c.season} W${c.week} ${S.dayName()}`, x: Math.round(px.x), y: Math.round(px.y), hour: c.world.hour });
      if (life().photos.length > 24) life().photos.shift();
      OGAudio.play('flip'); S.save(); S.toast(`Photo saved: ${near}, ${w.city.name}`);
    } });
    g.fillStyle = '#f8f7f2'; g.beginPath(); g.arc(SX + SW / 2, SY + 290, 12, 0, Math.PI * 2); g.fill();
  }
  function drawGallery() {
    const l = life(), w = S.world(), g = ctx(), sub = S.scr().sub;
    appHeader('Gallery');
    if (!l.photos.length) { S.text('No photos yet. Use the Camera app.', SX + 10, SY + 60, { size: 10, color: C.muted }); return; }
    const list = l.photos.slice().reverse();
    if (sub.view != null) {
      const p = list[sub.view];
      drawPhoto(p, SX + 6, SY + 44, SW - 12, 180, w, g);
      S.text(p.label + ', ' + L.CITY[p.city].name, SX + 10, SY + 240, { size: 10, color: C.ink, max: SW - 20 });
      S.text(p.when, SX + 10, SY + 254, { size: 9, color: C.muted });
      S.button('photo-back', SX + 8, SY + 270, 96, 24, 'All photos', { size: 10, radius: 7, onPress: () => { sub.view = null; } });
      S.button('photo-post', SX + 112, SY + 270, 104, 24, 'Share', { size: 10, radius: 7, primary: true, disabled: tier() < 1, onPress: () => { S.scr().app = 'social'; S.scr().sub = { compose: true }; } });
      return;
    }
    list.slice(0, 12).forEach((p, i) => {
      const x = SX + 8 + (i % 3) * 70, y = SY + 44 + Math.floor(i / 3) * 66;
      S.button('photo-' + i, x, y, 66, 62, '', { radius: 4, onPress: () => { sub.view = i; } });
      drawPhoto(p, x + 2, y + 2, 62, 58, w, g);
    });
  }
  function drawPhoto(p, x, y, w, h, world, g) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (world && world.city.id === p.city && world.img) { g.imageSmoothingEnabled = false; const k = Math.max(1, Math.round(220 / w)); g.drawImage(world.img, Math.max(0, p.x - w * k / 2), Math.max(0, p.y - h * k / 2), w * k, h * k, x, y, w, h); }
    else { const c = L.CITY[p.city]; g.fillStyle = p.hour > 19 ? '#26365e' : '#8fc1e3'; g.fillRect(x, y, w, h); g.fillStyle = c.warm ? '#7d9a50' : '#5f8f4e'; g.fillRect(x, y + h * .65, w, h * .35); A.flag(g, c.country, x + w / 2 - 12, y + h * .25, 24, 16); S.text(c.name, x + w / 2, y + h * .58, { size: 9, color: '#f8f7f2', align: 'center', max: w - 4, shadow: '#252921' }); }
    g.restore();
    g.strokeStyle = '#f8f7f2'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  function drawFlights() {
    const c = career(), here = c.world.city;
    appHeader('Flights');
    S.text(`From ${L.CITY[here].name}`, SX + 10, SY + 54, { size: 10, color: C.ink });
    const fx = L.effects(c);
    const dests = [c.world.home, ...L.MENTORS.map(m => m.at)].filter((v, i, a) => v !== here && a.indexOf(v) === i).slice(0, 11);
    dests.forEach((id, i) => {
      const f = L.flight(here, id), y = SY + 62 + i * 21, m = L.MENTORS.filter(mm => mm.at === id);
      S.text(L.CITY[id].name + (id === c.world.home ? ' ⌂' : ''), SX + 10, y + 12, { size: 9, color: C.ink, max: 100 });
      S.text(m.length ? m.map(mm => mm.name.split(' ').pop()).join(', ') : 'Home', SX + 10, y + 21, { size: 8, color: C.muted, max: 100 });
      S.text(`${f.hours} h · ${SH.money(Math.round(f.cost * (1 - (fx.travelDiscount || 0))))}`, SX + SW - 10, y + 14, { size: 9, color: C.accent, align: 'right' });
    });
    S.text('Book at any airport.', SX + 10, SY + SH_ - 10, { size: 9, color: C.muted });
  }
  function drawFitness() {
    const c = career(), w = c.world, fx = L.effects(c);
    appHeader('Fitness');
    const max = L.maxEnergy(c);
    [['Energy', w.energy, max, C.good], ['Form', c.form, 100, C.gold], ['Style', SH.styleScore(c), 120, '#d94f8a']].forEach(([label, v, m, col], i) => {
      const y = SY + 50 + i * 30;
      S.text(label, SX + 10, y + 8, { size: 10, color: C.ink });
      S.text(`${Math.round(v)} / ${m}`, SX + SW - 10, y + 8, { size: 9, color: C.muted, align: 'right' });
      S.bar(SX + 10, y + 13, SW - 20, 7, v / m, col);
    });
    // Medical (D41): an injury, its days to go and a physio session; otherwise your recovery bonuses.
    const inj = c.injury;
    S.text('Medical', SX + 10, SY + 150, { size: 10, color: C.ink });
    if (inj) {
      S.text(`${inj.name} · ${inj.days} day${inj.days > 1 ? 's' : ''} to go`, SX + 10, SY + 165, { size: 9, color: C.bad, max: SW - 20 });
      S.bar(SX + 10, SY + 170, SW - 20, 6, 1 - inj.days / Math.max(1, inj.total), C.good);
      const cost = L.physioCost(c), done = w.daily.physio;
      S.button('physio', SX + 10, SY + 180, SW - 20, 22, done ? 'Physio done today' : `Physio session · ${SH.money(cost)} · 1 h`, { size: 9, primary: !done, disabled: !!done, radius: 8, onPress: () => {
        const block = S.blockReason(1, 0, 0);
        if (block) { S.toast(block); return; }
        const r = L.physio(c);
        if (r && r !== 'fit') { S.toast(r); return; }
        S.spend(1, 0, 0); S.save();
        S.toast(r === 'fit' ? 'Physio session: you are fit again!' : `Physio session: ${c.injury.days} day${c.injury.days > 1 ? 's' : ''} to go`);
      } });
    } else {
      S.text('Fit to play', SX + 10, SY + 165, { size: 9, color: C.good });
      const lines = [`Home: ${SH.homeOf(c).name} · +${SH.homeEnergy(c)} max energy`, `Skills: +${fx.maxEnergy || 0} max energy · ${Math.round((fx.energySave || 0) * 100)}% less tiring · form guard ${Math.round((fx.formGuard || 0) * 100)}%`];
      lines.forEach((t, i) => S.text(t, SX + 10, SY + 179 + i * 12, { size: 8, color: C.muted, max: SW - 20 }));
      S.text('Low energy on match day: you tire sooner and risk injury.', SX + 10, SY + 203, { size: 8, color: C.muted, max: SW - 20 });
    }
    const s = c.seasonStats, yel = s.yellows || 0;
    S.text(`Cards: ${yel} yellow${yel === 1 ? '' : 's'}${s.reds ? `, ${s.reds} red` : ''} this season (${L.YELLOW_LIMIT} = a ban)${c.ban > 0 ? ` · banned ${c.ban} match${c.ban > 1 ? 'es' : ''}` : ''}`, SX + 10, SY + 220, { size: 8, color: c.ban > 0 ? C.bad : C.muted, max: SW - 20 });
    S.text('Season', SX + 10, SY + 238, { size: 10, color: C.ink });
    [['Apps', s.apps], ['Goals', s.goals], ['Assists', s.assists], ['Avg', s.apps ? (s.ratingSum / s.apps).toFixed(1) : '–']].forEach(([k, v], i) => { S.text(k, SX + 10 + i * 54, SY + 254, { size: 9, color: C.muted }); S.text(v, SX + 10 + i * 54, SY + 270, { size: 14, color: C.accent }); });
  }
  function drawWeather() {
    const c = career();
    appHeader('Weather');
    S.text(S.world().city.name, SX + 10, SY + 60, { size: 14, color: C.ink });
    for (let i = 0; i < 5; i++) {
      const day = (c.world.day - 1 + i) % 7 + 1, kind = S.weatherOn(S.world().city.id, day, c.week + Math.floor((c.world.day - 1 + i) / 7));
      const y = SY + 74 + i * 42;
      S.panel(SX + 8, y, SW - 16, 38, { fill: '#fff', stroke: C.line, radius: 7 });
      S.text(i ? L.DAYS[day - 1] : 'Today', SX + 16, y + 23, { size: 10, color: C.ink });
      S.text({ sun: '☀', cloud: '☁', rain: '☁' }[kind], SX + 100, y + 25, { size: 20, color: kind === 'sun' ? '#d9a441' : '#7a7f86' });
      S.text({ sun: 'Sunny', cloud: 'Cloudy', rain: 'Rain' }[kind], SX + 130, y + 23, { size: 10, color: C.muted });
      const temp = Math.round((S.world().city.warm ? 24 : 14) + (kind === 'sun' ? 4 : kind === 'rain' ? -3 : 0) + Math.sin(day) * 2);
      S.text(`${temp}°`, SX + SW - 18, y + 24, { size: 12, color: C.ink, align: 'right' });
    }
  }
  function drawScout() {
    const c = career();
    appHeader('Scout');
    const fx = L.fixture(c);
    if (fx) {
      const opp = fx.them, row = L.standings(c.league).findIndex(r => r.team.id === opp.id) + 1;
      const recent = c.league.results.filter(r => r.home === opp.id || r.away === opp.id).slice(-5).map(r => { const mine = r.home === opp.id ? r.hg : r.ag, theirs = r.home === opp.id ? r.ag : r.hg; return mine > theirs ? 'W' : mine < theirs ? 'L' : 'D'; });
      S.text('Next opponent', SX + 10, SY + 54, { size: 9, color: C.muted });
      A.badge(ctx(), SX + 10, SY + 60, 22, opp.colors);
      S.text(opp.name, SX + 40, SY + 72, { size: 11, color: C.ink, max: 170 });
      S.text(`Rated ${opp.rating} · ${row}${['st', 'nd', 'rd'][row - 1] || 'th'} · form ${recent.join('') || '–'}`, SX + 40, SY + 86, { size: 9, color: C.muted, max: 176 });
      S.text(`Your team ${Math.round(L.teamStrength(c, fx.us))} · you are ${L.squadRole(c, fx.us.rating)}`, SX + 10, SY + 106, { size: 9, color: C.accent, max: SW - 20 });
    }
    S.text('Where clubs scout you', SX + 10, SY + 128, { size: 10, color: C.ink });
    const country = L.COUNTRY[c.country];
    Object.values(L.LEAGUES).forEach((lg, i) => {
      const link = lg.id === country.league ? 1 : country.links.includes(lg.id) ? .65 : lg.region === country.region ? .3 : Math.min(.6, c.rep / 900);
      const y = SY + 140 + i * 17;
      S.text(lg.name, SX + 10, y + 8, { size: 9, color: C.ink, max: 90 });
      S.bar(SX + 104, y + 2, SW - 116, 6, link, link > .6 ? C.good : link > .3 ? C.gold : C.bad);
    });
  }
  function drawSettings() {
    const l = life();
    appHeader('Settings');
    S.text('Wallpaper', SX + 10, SY + 56, { size: 10, color: inner() });
    WALLPAPERS.forEach(([a, b], i) => { S.button('wall-' + i, SX + 10 + i * 34, SY + 62, 30, 40, '', { selected: l.wallpaper === i, radius: 6, onPress: () => { l.wallpaper = i; S.save(); } }); const g = ctx(); g.fillStyle = a; g.fillRect(SX + 14 + i * 34, SY + 66, 22, 32); g.fillStyle = b; g.fillRect(SX + 14 + i * 34, SY + 84, 22, 14); });
    S.button('notify', SX + 10, SY + 112, SW - 20, 24, `Notifications: ${l.notify === false ? 'off' : 'on'}`, { size: 10, radius: 7, onPress: () => { l.notify = l.notify === false; S.save(); } });
    // Goal celebrations (D45): the full scene, a short card, or straight back to play.
    const cs = S.career().settings || (S.career().settings = { celebrate: 'full' }), modes = L.CELEB_SETTINGS, label = { full: 'full scene', short: 'short card', off: 'off' };
    S.button('celebset', SX + 10, SY + 140, SW - 20, 24, `Goal celebrations: ${label[cs.celebrate] || 'full scene'}`, { size: 10, radius: 7, onPress: () => { cs.celebrate = modes[(modes.indexOf(cs.celebrate) + 1) % modes.length]; S.save(); } });
    S.text(`${SH.PHONES[l.phone].name}`, SX + 10, SY + 180, { size: 10, color: inner() });
    S.text(tier() < 3 ? 'Upgrade at TechZone for more apps.' : 'Top of the range.', SX + 10, SY + 193, { size: 9, color: mute() });
    S.text(`${APPS.filter(a => a[3] <= tier()).length} of ${APPS.length} apps installed`, SX + 10, SY + 205, { size: 9, color: mute() });
    S.button('savecode', SX + 10, SY + 214, SW - 20, 26, 'Save code (back up or move)', { size: 10, radius: 7, onPress: () => S.openSaveCode('phone') });
    S.button('quit', SX + 10, SY + 244, SW - 20, 26, 'Save & quit to title', { size: 10, radius: 7, onPress: () => { S.save(); S.go('title', { focus: 'continue' }); } });
    if (!S.storageOK) S.text('This view cannot keep saves: use Save code.', SX + 10, SY + 280, { size: 8, color: C.bad || '#b8483a', max: SW - 20 });
    S.wrapText(L.DISCLAIMER, SX + 10, SY + 292, SW - 20, 10, { size: 8, color: mute(), maxLines: 3 });
  }
  // ---------- Music (D53): your list, played from your own copies ----------
  const MU = typeof StrikerMusic !== 'undefined' && StrikerMusic.list ? StrikerMusic : null;
  // A short "now playing" note, except in a match or a drill.
  if (MU) MU.on(kind => { if (kind === 'play' && MU.current && !['match', 'drill'].includes(S.scr().name)) { const s = MU.song(MU.current); S.toast(`Now playing: ${s.title} · ${s.artist}`); } });
  const panelFill = () => tier() === 0 ? '#9aab78' : '#fff';
  function drawMusic() {
    const sub = S.scr().sub;
    appHeader('Music', sub.song ? () => { sub.song = null; S.focus(null); } : undefined);
    if (!MU) { S.wrapText('Music is not available in this view.', SX + 10, SY + 60, SW - 20, 11, { size: 9, color: mute() }); return; }
    if (sub.song && MU.song(sub.song)) { drawSong(sub); return; }
    const g = ctx(), cur = MU.current ? MU.song(MU.current) : null, pr = MU.progress(), any = MU.playable().length;
    // Now playing: the song, its time and the controls.
    S.panel(SX + 8, SY + 42, SW - 16, 76, { fill: panelFill(), stroke: C.line, radius: 8 });
    appIcon('music', SX + 14, SY + 48, 24);
    S.text(cur ? cur.title : 'Nothing playing', SX + 44, SY + 58, { size: 10, color: inner(), max: SW - 60 });
    S.text(cur ? cur.artist : any ? 'Press play' : 'Tap + on a song to add your copy', SX + 44, SY + 70, { size: 8, color: mute(), max: SW - 60 });
    S.bar(SX + 14, SY + 76, SW - 28, 4, pr.d ? pr.t / pr.d : 0, APP.music[2]);
    S.text(`${MU.clock(pr.t)} / ${MU.clock(pr.d)}`, SX + 14, SY + 89, { size: 7, color: mute() });
    S.text(`Volume ${Math.round(MU.volume * 100)}%`, SX + SW - 14, SY + 89, { size: 7, color: mute(), align: 'right' });
    S.button('mu-prev', SX + 14, SY + 93, 34, 20, '◀◀', { size: 8, radius: 6, disabled: !any, onPress: () => MU.gesture(() => MU.prev()) });
    S.button('mu-play', SX + 52, SY + 93, 48, 20, MU.playing ? 'II' : '▶', { size: 10, radius: 6, primary: true, disabled: !any, onPress: () => MU.gesture(() => MU.toggle()) });
    S.button('mu-next', SX + 104, SY + 93, 34, 20, '▶▶', { size: 8, radius: 6, disabled: !any, onPress: () => MU.gesture(() => MU.next()) });
    S.button('mu-vol-', SX + SW - 60, SY + 93, 22, 20, '-', { size: 10, radius: 6, disabled: MU.volume <= 0, onPress: () => MU.setVolume(MU.volume - .1) });
    S.button('mu-vol+', SX + SW - 36, SY + 93, 22, 20, '+', { size: 10, radius: 6, disabled: MU.volume >= 1, onPress: () => MU.setVolume(MU.volume + .1) });
    // Your list: a tap plays a song you have a file for, or opens it to add one; the button on the right opens any song.
    const list = MU.list(), per = 6, pages = Math.max(1, Math.ceil(list.length / per)), page = L.clamp(sub.page || 0, 0, pages - 1);
    S.text(`Your list · ${list.length} songs · ${any} ready`, SX + 10, SY + 130, { size: 9, color: inner() });
    list.slice(page * per, page * per + per).forEach((s, i) => {
      const y = SY + 135 + i * 24, n = page * per + i + 1, on = s.id === MU.current;
      S.button('mu-' + s.id, SX + 8, y, SW - 42, 22, '', { radius: 6, selected: on, onPress: () => { if (s.ready) MU.gesture(() => MU.play(s.id)); else { sub.song = s.id; S.focus(null); } } });
      g.fillStyle = on && MU.playing ? APP.music[2] : C.good; g.strokeStyle = mute(); g.lineWidth = 1;
      g.beginPath(); g.arc(SX + 18, y + 11, 3.5, 0, Math.PI * 2); if (s.ready) g.fill(); else g.stroke();
      S.text(`${n}. ${s.title}`, SX + 27, y + 10, { size: 9, color: inner(), max: SW - 74 });
      S.text(s.artist, SX + 27, y + 19, { size: 7, color: mute(), max: SW - 74 });
      S.button('mu-i-' + s.id, SX + SW - 32, y, 24, 22, s.ready ? 'i' : '+', { size: 10, radius: 6, onPress: () => { sub.song = s.id; S.focus(null); } });
    });
    const by = SY + 135 + per * 24 + 2;
    if (pages > 1) {
      S.button('mu-page-', SX + 8, by, 24, 20, '◀', { size: 9, radius: 6, disabled: page === 0, onPress: () => { sub.page = page - 1; } });
      S.button('mu-page+', SX + SW - 32, by, 24, 20, '▶', { size: 9, radius: 6, disabled: page >= pages - 1, onPress: () => { sub.page = page + 1; } });
      S.text(`${page + 1}/${pages}`, SX + SW / 2, by + 32, { size: 7, color: mute(), align: 'center' });
    }
    S.button('mu-add', SX + 36, by, SW - 72, 20, '+ Add another song', { size: 8, radius: 6, onPress: () => { MU.note = ''; MU.pick(null); } });
    const note = MU.note || (!MU.loaded ? 'Loading your songs…' : MU.persist ? 'Your files stay on this device.' : 'Your files last until you close the page.');
    S.text(note, SX + 10, SY + SH_ - 6, { size: 7, color: MU.note ? (C.bad || '#b8483a') : mute(), max: pages > 1 ? SW / 2 - 24 : SW - 20 });
  }
  function drawSong(sub) {
    const s = MU.list().find(x => x.id === sub.song), on = s.id === MU.current;
    let y = wrapLines(s.title, SX + 10, SY + 58, SW - 20, 14, { size: 12, color: inner(), maxLines: 2 });
    S.text(s.artist, SX + 10, y + 4, { size: 10, color: inner(), max: SW - 20 });
    if (!s.own) S.text(`${s.album} · ${s.year}`, SX + 10, y + 18, { size: 9, color: mute(), max: SW - 20 });
    y += 30;
    S.panel(SX + 8, y, SW - 16, 30, { fill: panelFill(), stroke: C.line, radius: 7 });
    S.text(s.ready ? 'Your copy' : 'No file yet', SX + 16, y + 12, { size: 9, color: s.ready ? C.good : mute() });
    S.text(s.ready ? s.file : 'Add a file of this song from your device.', SX + 16, y + 24, { size: 8, color: mute(), max: SW - 32 });
    y += 38;
    const btn = (id, label, opts, fn) => { S.button(id, SX + 10, y, SW - 20, 24, label, { size: 9, radius: 7, ...opts, onPress: fn }); y += 28; };
    if (s.ready) btn('mu-s-play', on && MU.playing ? 'Pause' : 'Play', { primary: true }, () => MU.gesture(() => { if (on && MU.playing) MU.pause(); else MU.play(s.id); }));
    btn('mu-s-file', s.ready ? 'Replace your copy' : 'Add your copy', { primary: !s.ready }, () => { MU.note = ''; MU.pick(s.id); });
    if (!s.own) btn('mu-s-find', 'Find it on YouTube (new tab)', {}, () => MU.gesture(() => { if (!MU.find(s.id)) S.toast('The browser did not open a new tab'); }));
    if (s.own) btn('mu-s-del', 'Remove from your list', {}, () => { MU.remove(s.id); sub.song = null; S.toast(`${s.title} removed`); });
    else if (s.ready) btn('mu-s-del', 'Remove your copy', {}, () => { MU.remove(s.id); S.toast('File removed'); });
    S.wrapText('The game has no recordings: add a file of the song (MP3, M4A, WAV…). It plays as you play, in the city, at training and in matches.', SX + 10, y + 6, SW - 20, 10, { size: 8, color: mute(), maxLines: 4 });
    if (MU.note) S.text(MU.note, SX + 10, SY + SH_ - 8, { size: 7, color: C.bad || '#b8483a', max: SW - 20 });
  }
  const wrapLines = (t, x, y, w, lh, o) => S.wrapText(t, x, y, w, lh, o);

  // Side jobs this week in this city, and the side games with your best scores. Tap one to track it.
  function drawJobs() {
    const c = career(), sub = S.scr().sub, tab = sub.tab || 'jobs';
    appHeader('Activities');
    [['jobs', 'Side jobs'], ['games', 'Side games']].forEach(([id, label], i) => S.button('jobs-tab-' + id, SX + 6 + i * 107, SY + 42, 104, 20, label, { size: 9, radius: 6, selected: tab === id, onPress: () => { sub.tab = id; S.focus('jobs-tab-' + id); } }));
    if (tab === 'jobs') {
      S.jobs().forEach((j, i) => {
        const y = SY + 66 + i * 30, done = j.state === 'done';
        S.button('job-' + j.key, SX + 6, y, SW - 12, 28, j.name, { size: 10, sub: j.status, align: 'left', pad: 8, radius: 6, disabled: done || !j.target, onPress: () => S.pinJob(j.key) });
        if (done) S.text('✓', SX + SW - 14, y + 18, { size: 11, color: C.good, align: 'right' });
      });
      S.text(`Tap a job to track it · sticker sets ${S.stickerSets()}`, SX + 8, SY + 66 + 7 * 30 + 10, { size: 8, color: mute(), max: SW - 16 });
      return;
    }
    Object.entries(L.SIDE_GAMES).forEach(([kind, game], i) => {
      const rec = c.life.games[kind], y = SY + 66 + i * 46, today = c.world.daily['game:' + kind];
      S.button('game-' + kind, SX + 6, y, SW - 12, 42, '', { radius: 6, onPress: () => S.pinJob('game:' + kind) });
      S.text(game.name, SX + 14, y + 14, { size: 10, color: inner(), max: 130 });
      S.text(rec && rec.best != null ? `Best: ${S.bestText(kind, rec.best)} · ${rec.plays} played` : 'Not played yet', SX + 14, y + 26, { size: 8, color: mute(), max: 150 });
      S.text(`${L.LABEL[game.stat]} · ${today ? 'played today' : 'full XP today'}`, SX + 14, y + 37, { size: 8, color: today ? mute() : C.good, max: 150 });
      for (let k = 1; k <= 3; k++) S.medal(SX + SW - 54 + k * 12, y + 21, 4, (rec?.medal || 0) >= k ? k : 0);
    });
    S.wrapText('Tap a game to find it. Keepy-uppy by the park pitch, the crossbar at the training pitch, football tennis on the beach or park, quiz night at the café from 18:00.', SX + 8, SY + 66 + 4 * 46 + 10, SW - 16, 10, { size: 8, color: mute(), maxLines: 4 });
  }
  const IN_APP = { music: drawMusic, jobs: drawJobs, messages: drawMessages, contacts: drawContacts, bank: drawBank, garage: drawGarage, social: drawSocial, news: drawNews, camera: drawCamera, gallery: drawGallery, flights: drawFlights, fitness: drawFitness, weather: drawWeather, scout: drawScout, settings: drawSettings };

  // ---------- Home screen ----------
  function draw() {
    const scr = S.scr(), c = career();
    S.drawWorldBehind();
    const g = ctx();
    g.fillStyle = '#16201ccc'; g.fillRect(0, 0, 640, 360);
    frame();
    g.save(); g.beginPath(); g.rect(SX, SY, SW, SH_); g.clip();
    if (scr.app && IN_APP[scr.app]) { scr.lastApp = scr.app; IN_APP[scr.app](); g.restore(); statusOverlay(); side(); return; }
    wallpaper();
    statusBar();
    const col = fg();
    S.text(S.clock(c.world.hour), SX + SW / 2, SY + 52, { size: 30, color: col, align: 'center' });
    S.text(`${L.dateText(c)} · ${S.world().city.name}`, SX + SW / 2, SY + 66, { size: 10, color: col, align: 'center', max: SW - 20 });
    const list = available(), per = 12, pages = Math.ceil(list.length / per), page = L.clamp(scr.page || 0, 0, pages - 1);
    list.slice(page * per, page * per + per).forEach(([id], i) => iconButton(id, SX + 4 + (i % 4) * 54, SY + 78 + Math.floor(i / 4) * 58));
    if (pages > 1) for (let i = 0; i < pages; i++) { g.fillStyle = i === page ? col : col + '66'; g.fillRect(SX + SW / 2 - pages * 5 + i * 10, SY + 254, 6, 3); }
    if (pages > 1) S.button('page-next', SX + SW - 26, SY + 240, 22, 22, page < pages - 1 ? '▶' : '◀', { size: 10, radius: 11, dark: true, onPress: () => { scr.page = page < pages - 1 ? page + 1 : 0; } });
    S.panel(SX + 4, SY + 262, SW - 8, 54, { fill: tier() ? '#ffffff26' : '#8a9a6a', stroke: 'transparent', radius: 12 });
    DOCK.forEach((id, i) => iconButton(id, SX + 6 + i * 54, SY + 262));
    g.restore();
    side();
  }
  function statusOverlay() { const g = ctx(); g.save(); g.beginPath(); g.rect(SX, SY, SW, 14); g.clip(); g.fillStyle = tier() === 0 ? '#5f6b4a' : '#16201c'; g.fillRect(SX, SY, SW, 14); statusBarDark(); g.restore(); }
  function statusBarDark() { const c = career(); S.text(S.clock(c.world.hour), SX + 8, SY + 11, { size: 10, color: '#f8f7f2' }); S.text(`${Math.round(c.world.energy)}%`, SX + SW - 8, SY + 11, { size: 9, color: '#f8f7f2', align: 'right' }); }
  // Close button and a hint beside the phone.
  function side() {
    const scr = S.scr();
    S.button('phone-close', 456, 312, 96, 30, 'Close', { size: 11, dark: true, onPress: () => S.go('world') });
    if (!scr.app) {
      S.text(SH.PHONES[life().phone].name, 456, 40, { size: 12, color: C.chalk });
      S.wrapText(tier() < 1 ? 'Basic phones run the essentials. A smartphone from TechZone adds Pitchgram, News, Camera, Gallery and Flights.' : tier() < 3 ? 'Upgrade at TechZone for Fitness, Weather and Scout.' : 'Every app installed.', 456, 58, 170, 12, { size: 10, color: '#f4f2e8bb' });
      S.text('M or Tab closes the phone', 456, 300, { size: 9, color: '#f4f2e899' });
    }
  }
  return { draw, open, onEvent, send, unread, APPS, CONTACTS, headlines };
};
if (typeof module !== 'undefined') module.exports = StrikerPhone;
