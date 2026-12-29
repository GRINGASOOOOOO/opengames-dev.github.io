/* Football Striker manager's office (D46). Every club has its own manager, a made-up person: a name,
   a face, an age, a coaching style, a favourite formation and a way of talking, all built from the
   club's id (an academy has a director instead). You talk in the office next to the training ground:
   pick a topic, or type a question in your own words and the manager works out what you mean from
   keywords and from the names in it (team-mates, the league's scorers, clubs, positions, game plans).
   The answers come from your career: ratings, role, contract, offers, the table, the next opponent.
   Some talks change the game: a promise of starts, a game plan for the next match, a season target
   with a bonus, a player you tip for the next window, a transfer request, the captain's armband.
   Trust (0–100) decides how far the manager goes for you; good matches raise it. The rules for those
   effects live in logic.js; this file is the talk. No network and no language model: rules and
   phrase lists, so it works offline and in tests, and the same question in the same week gets the
   same answer. The manager's words are invented. */
const StrikerManager = (() => {
  const node = typeof module !== 'undefined' && typeof require !== 'undefined';
  const L = node ? require('./logic.js') : StrikerLogic, SH = node ? require('./shop.js') : StrikerShop;
  const clamp = L.clamp;

  // ---------- Who the manager is ----------
  const FIRST = ['Marco', 'Jens', 'Luis', 'Pieter', 'Alain', 'Hugo', 'Rui', 'Stefan', 'Tomas', 'Gareth', 'Viktor', 'Paolo', 'Henrik', 'Joaquin', 'Emre', 'Kenji',
    'Oscar', 'Dario', 'Felix', 'Andres', 'Niels', 'Rafael', 'Callum', 'Matteo', 'Yannick', 'Anders', 'Lukas', 'Samuel', 'Ivo', 'Teodor'];
  const LAST = ['Albers', 'Moreau', 'Lindqvist', 'Caruso', 'Okonkwo', 'Salgado', 'Holm', 'Ferrante', 'Duarte', 'Kovac', 'Ashworth', 'Leclerc', 'Vos', 'Ibanez', 'Sorensen',
    'Mertens', 'Calloway', 'Ostrowski', 'Delgado', 'Fontaine', 'Hagen', 'Brennan', 'Marchetti', 'Aksoy', 'Nakamura', 'Valente', 'Strand', 'Keller', 'Dalton', 'Quaresma'];
  const FORMATIONS = ['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '3-4-3', '4-1-4-1'];
  const STYLES = {
    tactician: { name: 'Tactician', about: 'Plans every match down to the last pass.', motto: 'Structure sets you free.', plan: 'keep', suit: true,
      open: ['Sit down. I was just looking at our shape.', 'Come in. I have the video of the last match up.', 'Ah, good. I was drawing arrows on the board again.'],
      yes: ['Logical. Agreed.', 'That fits the plan.', 'Yes. It makes sense on paper and on grass.'], no: ['No. The numbers say otherwise.', 'Not yet. The structure is not ready for it.'] },
    motivator: { name: 'Motivator', about: 'Lives every minute on the touchline.', motto: 'Hearts first, then legs.', plan: 'press', suit: false,
      open: ['There you are! Sit, sit. Coffee?', 'Come in, come in! Big week, this.', 'My door is always open. Talk to me!'],
      yes: ['Yes! I love it.', 'That is the spirit!', 'Now we are talking!'], no: ['No, no, no. Not like this.', 'Not yet. Make me believe first.'] },
    mentor: { name: 'Mentor', about: 'Builds players, not just teams.', motto: 'A little better every day.', plan: 'keep', suit: false,
      open: ['Come in. How are you, really?', 'Good to see you. Sit down, we have time.', 'Ah. I was hoping you would drop by.'],
      yes: ['I think you are ready for that.', 'Yes. You have earned it.', 'Good. That is growth.'], no: ['Not yet. Patience is part of it.', 'Soon. Not today.'] },
    oldschool: { name: 'Old school', about: 'Hard work, discipline, no excuses.', motto: 'Earn it on the grass.', plan: 'compact', suit: true,
      open: ['Shut the door. What is it?', 'Make it quick, training is in an hour.', 'Sit. Talk.'],
      yes: ['Fine. Do not make me regret it.', 'Right. Agreed.', 'All right. Earn it.'], no: ['No.', 'Not a chance. Train harder.'] }
  };
  const STYLE_IDS = Object.keys(STYLES);
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return (h ^ (h >>> 15)) >>> 0;
  }
  const aw = c => c.season * 100 + c.week;
  const teamOf = c => L.team(c.league, c.club) || { id: c.club, name: 'the club', short: '', rating: 60, colors: ['#3c7a4a', '#f4f2e8'] };
  const first = c => String(c.name || 'kid').split(' ')[0];
  function manager(c, clubId = c.club) {
    const h = hash(String(clubId) + (c.youth ? ':academy' : ':first'));
    const style = STYLE_IDS[h % STYLE_IDS.length], st = STYLES[style];
    const age = 36 + (h >>> 3) % 30;
    const t = L.team(c.league, clubId) || teamOf(c);
    const look = { skin: (h >>> 8) % 6, hair: [0, 1, 5, 7, 9, 2][(h >>> 11) % 6], hairColor: age >= 54 ? 5 : [0, 1, 2, 0, 1][(h >>> 14) % 5], beard: (h >>> 17) % 5, boots: 0 };
    const outfit = { top: st.suit ? { color: ['#2c3440', '#34302b', '#2b3a4f'][(h >>> 19) % 3], trim: '#e8e4da' } : { color: t.colors?.[0] || '#3c7a4a', trim: t.colors?.[1] || '#f4f2e8' },
      glasses: style === 'tactician' || (h >>> 21) % 4 === 0 ? { look: 'specs', color: '#3d4246' } : null, hat: null };
    return {
      club: clubId, name: `${FIRST[(h >>> 4) % FIRST.length]} ${LAST[(h >>> 9) % LAST.length]}`, title: c.youth ? 'Academy director' : 'Manager',
      style, styleName: st.name, about: st.about, motto: st.motto, age, years: 1 + (h >>> 23) % 7, formation: FORMATIONS[(h >>> 26) % FORMATIONS.length], look, outfit, kit: t.colors || ['#3c7a4a', '#f4f2e8']
    };
  }
  // The same question in the same week gets the same answer.
  const rngFor = (c, topic) => L.seeded(hash(`${c.club}:${aw(c)}:${topic}:${c.office?.log?.length || 0}`) || 1);
  const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

  // ---------- What the manager knows ----------
  function results(c, n, teamId = c.club) {
    return c.league.results.filter(r => r.home === teamId || r.away === teamId).slice(-n).map(r => {
      const us = r.home === teamId ? r.hg : r.ag, them = r.home === teamId ? r.ag : r.hg;
      return us > them ? 'W' : us === them ? 'D' : 'L';
    });
  }
  function mood(c) {
    const res = results(c, 3), pts = res.reduce((s, r) => s + (r === 'W' ? 3 : r === 'D' ? 1 : 0), 0);
    return res.length < 2 ? 'steady' : pts >= 7 ? 'buoyant' : pts <= 2 ? 'tense' : 'steady';
  }
  const avgRating = c => { const s = c.seasonStats; return s.apps ? s.ratingSum / s.apps : 0; };
  const role = c => L.squadRole(c, teamOf(c).rating);
  const group = pos => L.POSITIONS[pos]?.group || 'ST';
  const POS_WORD = { ST: 'striker', W: 'winger', CAM: 'playmaker', CM: 'central midfielder', CDM: 'holding midfielder', FB: 'full-back', CB: 'centre-back', GK: 'keeper' };
  // Strongest and weakest of the main stats that matter in your position.
  function statsView(c) {
    const w = L.POSITIONS[c.playPos].weights;
    const rows = L.MAINS.map(m => ({ m, v: L.mainStat(c.stats, m), w: w[m] })).filter(r => r.w >= 1);
    rows.sort((a, b) => a.v - b.v);
    return { weak: rows[0], strong: rows[rows.length - 1] };
  }
  // The squad: your team-mates, with a position, an age, a level and a trait each season.
  const TRAITS = {
    GK: ['safe hands', 'brave off the line', 'good with the ball at the feet'], CB: ['a rock in the air', 'calm on the ball', 'the organiser at the back'],
    FB: ['up and down the line all day', 'a sharp tackler', 'a lovely crosser'], CDM: ['wins every second ball', 'the shield in front of the defence', 'never panics'],
    CM: ['a great engine', 'never gives the ball away', 'reads the game early'], CAM: ['sees passes nobody else sees', 'dangerous from distance', 'drifts into pockets'],
    W: ['pace to burn', 'loves to take a full-back on', 'whips in a great cross'], ST: ['a born finisher', 'strong in the air', 'always on the last shoulder']
  };
  const SQUAD_POS = ['GK', 'CB', 'CB', 'FB', 'FB', 'CDM', 'CM', 'CM', 'CAM', 'W', 'W', 'ST', 'ST', 'CB', 'CM', 'W'];
  function squad(c) {
    const t = teamOf(c), rng = L.seeded(hash(`${c.club}:squad:${c.season}`) || 1);
    const pos = SQUAD_POS.slice();
    for (let i = pos.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pos[i], pos[j]] = [pos[j], pos[i]]; }
    return L.TEAMMATES.map((name, i) => {
      const age = 18 + Math.floor(rng() * 16), rating = Math.round(t.rating - 5 + rng() * 10 + (age >= 24 && age <= 30 ? 1 : 0));
      return { name, pos: pos[i], age, rating, trait: pick(TRAITS[pos[i]], rng), form: Math.round(5.8 + rng() * 2.2 + (hash(`${name}:${aw(c)}`) % 10) / 20) };
    });
  }
  const PARTNER = { ST: ['CAM', 'W'], W: ['FB', 'CM'], CAM: ['ST', 'W'], CM: ['CDM', 'CAM'], CDM: ['CB', 'CM'], FB: ['W', 'CB'], CB: ['CDM', 'CB'] };
  const scorers = c => { L.topScorers(c, 1); return c.league.scorers || []; };
  const teamName = (c, id) => L.team(c.league, id)?.name || L.CLUBS[id]?.name || 'their club';
  // A short list of players the club could sign, from the league's scorers at other clubs.
  const LIST_POS = ['ST', 'W', 'CAM', 'CM', 'ST', 'W'];
  const listPos = name => LIST_POS[hash(name) % LIST_POS.length];
  function shortlist(c, want = null) {
    const rng = L.seeded(hash(`${c.club}:list:${c.season}:${c.week > L.windowWeek(c) ? 2 : 1}`) || 1);
    const rows = scorers(c).filter(r => r.team !== c.club && !(c.office?.signings || []).some(s => s.name === r.name));
    rows.sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name));
    let top = rows.slice(0, 12);
    if (want) top = top.filter(r => listPos(r.name) === want);
    for (let i = top.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [top[i], top[j]] = [top[j], top[i]]; }
    return top.slice(0, 3).map(r => {
      const h = hash(r.name);
      return { name: r.name, from: r.team, club: teamName(c, r.team), pos: listPos(r.name), age: 20 + h % 12, goals: r.goals };
    });
  }
  function needFor(c) {
    const h = hash(`${c.club}:need:${c.season}`);
    return ['ST', 'W', 'CAM', 'CM', 'CDM', 'FB', 'CB'][h % 7];
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : /(ch|sh|s|x)$/.test(word) ? 'es' : 's'}`;
  const one = n => n.toFixed(1);

  // ---------- Topics ----------
  const TOPICS = [
    ['form', 'How am I doing?', 'How am I doing, boss?'], ['minutes', 'Playing time', 'I want more playing time.'], ['contract', 'My contract', 'Can we talk about my contract?'],
    ['transfers', 'Transfers', 'What are the plans for the transfer window?'], ['players', 'Other players', 'Can we talk about other players?'], ['match', 'Next match', 'How do we beat the next team?'],
    ['target', 'Season target', 'What do you expect from me this season?'], ['captain', 'Captaincy', 'Could I be captain one day?'], ['table', 'The season', 'How is our season going?'],
    ['position', 'My position', 'Am I playing in the right position?'], ['fitness', 'Fitness', 'How do I look, physically?'], ['country', 'National team', 'Can I get into the national team?'],
    ['boss', 'About you', 'Tell me about yourself, boss.']
  ];
  const TOPIC = Object.fromEntries(TOPICS.map(([id, label, you]) => [id, { id, label, you }]));
  const opt = (label, topic, arg, primary = false) => ({ label, act: { topic, arg }, primary });
  const reply = (says, options = [], extra = {}) => ({ says, options, ...extra });

  function topicForm(c) {
    const s = c.seasonStats, r = role(c), t = teamOf(c), v = statsView(c), o = L.ovr(c);
    const parts = [];
    if (!s.apps) parts.push(`You have not played for us yet this season. ${o} overall in training, though.`);
    else {
      const a = avgRating(c);
      parts.push(`${plural(s.apps, 'match')}, ${plural(s.goals, 'goal')}, ${plural(s.assists, 'assist')}, an average of ${one(a)}. ${a >= 7.5 ? 'That is excellent.' : a >= 6.9 ? 'Solid. I want a bit more.' : a >= 6.3 ? 'Okay, but okay is not enough.' : 'Not good enough yet, and you know it.'}`);
      const log = (s.log || []).slice(-3).map(x => x.rating);
      if (log.length === 3) parts.push(log[2] > log[0] + .4 ? 'And you are getting better every week.' : log[2] < log[0] - .4 ? 'But your last few matches have dipped.' : '');
    }
    const diff = o - t.rating + ((c.form ?? 60) - 60) / 10;
    const gap = plural(Math.max(1, Math.ceil(-3 - diff)), 'overall point');
    parts.push(r === 'Starter' ? 'Right now you are in my first eleven.' : r === 'Rotation' ? `Right now you are a rotation player: about ${gap}, or better form, from a starting place.` : `Right now you are on the bench: about ${gap} from a starting place.`);
    if (r !== 'Starter' && s.apps >= 3 && avgRating(c) >= 7.3) parts.push('Your matches say you deserve more. Ask me for minutes.');
    parts.push(v.strong.v - v.weak.v < 3 ? `Your game is balanced: ${L.MAIN_LABEL[v.strong.m]} and ${L.MAIN_LABEL[v.weak.m]} both around ${v.strong.v}. Now push one of them higher.`
      : `Your ${L.MAIN_LABEL[v.strong.m]} (${v.strong.v}) is your weapon. Work on your ${L.MAIN_LABEL[v.weak.m]} (${v.weak.v}): for a ${POS_WORD[group(c.playPos)]} it holds you back.`);
    if ((c.form ?? 60) >= 75) parts.push('You are in great form. Ride it.');
    else if ((c.form ?? 60) <= 45) parts.push('Your form is low. Play, train, sleep well.');
    return reply(parts.filter(Boolean).join(' '), [opt('Playing time', 'minutes'), opt('Season target', 'target')]);
  }
  function topicMinutes(c) {
    const o = L.office(c), st = STYLES[manager(c).style], rng = rngFor(c, 'minutes');
    if (c.office.promise?.kind === 'start') return reply(`I gave you my word: you start the next ${plural(o.promise.left, 'club match')}. Do not waste it.`);
    if (o.promise?.kind === 'chance') return reply('Your chance is the next match: more minutes, and if you score or rate 7.5, you start the three after it.');
    const r = role(c);
    if (r === 'Starter') { if (o.asked.minutes === aw(c)) L.trust(c, -1); o.asked.minutes = aw(c); return reply('You start when you are fit. Nobody has taken your place, but nobody is safe either.'); }
    if (o.asked.minutes === aw(c)) { L.trust(c, -1); return reply('We spoke about this this week. My answer has not changed. Show me in training.'); }
    o.asked.minutes = aw(c);
    const score = o.trust + (avgRating(c) ? (avgRating(c) - 6.5) * 20 : 0) + ((c.form ?? 60) - 60) / 2 + { mentor: 10, motivator: 5, tactician: 0, oldschool: -10 }[manager(c).style] + (c.youth ? 8 : 0) + (r === 'Rotation' ? 8 : 0);
    if (score >= 72) {
      o.promise = { kind: 'start', left: 2 };
      return reply(`${pick(st.yes, rng)} You start the next two club matches. Show me I am right.`);
    }
    if (score >= 45) {
      o.promise = { kind: 'chance', left: 1 };
      return reply(`Here is the deal. Next match you get more minutes. Score, or rate 7.5 or better, and you start the three after it.`);
    }
    L.trust(c, -2);
    const v = statsView(c);
    return reply(`${pick(st.no, rng)} The others are ahead of you. Your ${L.MAIN_LABEL[v.weak.m]} is not at the level yet: train it, and come back when your matches speak for you.`);
  }
  function topicContract(c) {
    if (c.youth) return reply('You are an academy player: no first-team contract yet. Keep scoring and the clubs, and the money, will come to you.', [opt('Who wants me?', 'offers')]);
    if (c.deal) return reply(`You have agreed to join ${L.CLUBS[c.deal.club]?.name}. There is nothing for us to extend.`);
    const k = c.contract, left = k ? k.until - c.season : 0, info = L.clubInterest(c, c.club), parts = [];
    if (k) parts.push(`You earn ${money(k.wage)} a week until ${L.seasonLabel(k.until)}. ${left <= 0 ? 'It runs out this summer, and that worries me.' : left === 1 ? 'One more season after this one.' : `${plural(left, 'more season')} after this one.`}`);
    if (info.reason === 'Signed this season') return reply(`${parts.join(' ')} We signed a new deal this season. The ink is still wet.`);
    if (info.level === 'no') return reply(`${parts.join(' ')} The board walked away from the last talks. ${info.reason}, then try again.`);
    const market = L.marketWage(c, c.club);
    if (k && market > k.wage * 1.15) parts.push('Between us, you are underpaid. They know it too.');
    parts.push({ keen: 'The board want to keep you, and so do I.', interested: 'The board will listen. Do not ask for the moon.', doubtful: 'Honestly? The board are not sure yet. Better matches change numbers.' }[info.level]);
    if (c.office.trust >= 70) parts.push('I will tell them you matter to me: they will be patient with you.');
    return reply(parts.join(' '), [opt('Open contract talks', 'talks', null, true), opt('Not now', 'later')]);
  }
  function topicTransfers(c) {
    const o = L.office(c), win = L.transferWindow(c), parts = [];
    parts.push({ open: 'The window is open right now.', before: `The window opens in week ${L.windowWeek(c)}.`, after: 'The window is shut until the summer.', summer: 'It is the summer window: the busy time.' }[win]);
    if (c.youth) parts.push('The academy does not buy players, we grow them. But scouts from the big clubs are always at our matches.');
    else {
      const need = needFor(c), mine = group(c.playPos);
      parts.push(need === mine ? `I want another ${POS_WORD[need]}. That is competition for you: prove me wrong.` : `We need a ${POS_WORD[need]} most.`);
      const signed = o.signings.filter(s => s.club === c.club && s.season >= c.season - 1);
      if (signed.length) parts.push(`${signed[signed.length - 1].name}, your tip, has made us stronger.`);
      if (o.pitch) parts.push(`I am asking about ${o.pitch.name}, on your word.`);
    }
    if (c.deal) parts.push(`And you are off to ${L.CLUBS[c.deal.club]?.name}. I will not stand in your way.`);
    else if (o.listed) parts.push('You asked to leave, so the board have told clubs you are available.');
    else if (c.offers.length) parts.push(`${L.CLUBS[c.offers[0].club]?.name} have asked about you. ${o.trust >= 60 ? 'I told them you are not for sale.' : 'If the money is right, the board will listen.'}`);
    const options = [];
    if (!c.youth && !o.pitch) options.push(opt('Suggest a signing', 'pitch'));
    options.push(opt('Who wants me?', 'offers'));
    if (!c.deal) options.push(o.listed ? opt('I want to stay', 'stay') : opt('I want to leave', 'leave'));
    return reply(parts.join(' '), options);
  }
  function topicPitch(c, arg) {
    const o = L.office(c), want = typeof arg === 'string' ? arg : null;
    if (c.youth) return reply('We do not buy players at the academy. Tell me who is good in your age group, though: I am always listening.');
    if (c.deal) return reply('You are leaving us. Let me plan the squad with the players who stay.');
    if (o.pitch) return reply(`One at a time. I am already asking about ${o.pitch.name}.`);
    const list = shortlist(c, want);
    if (arg && typeof arg === 'object' && arg.name) {
      const p = list.find(x => x.name === arg.name) || { name: arg.name, from: arg.from, club: teamName(c, arg.from), pos: listPos(arg.name), age: 20 + hash(arg.name) % 12 };
      o.pitch = { name: p.name, from: p.from, club: p.club, pos: p.pos, season: c.season, week: c.week };
      const odds = clamp(.4 + (o.trust - 50) / 100, .15, .85);
      return reply(`${p.name} from ${p.club}? ${odds >= .6 ? 'Good eye. I like that player.' : odds >= .4 ? 'Interesting. I will make the call.' : 'Hmm. I will ask, but the board do not listen to me much about you.'} If ${p.club} will sell, ${p.name} joins us when the window opens.`);
    }
    if (!list.length) return reply(want ? `A ${POS_WORD[want]}? Nobody on my list. I will tell the scouts to look.` : 'I have nobody on my list right now. Ask me again later in the season.', want ? [opt('Show me the list', 'pitch')] : []);
    return reply(`Who would you bring in${want ? ` as a ${POS_WORD[want]}` : ''}? My scouts like these: ${list.map(p => `${p.name} (${p.club}, ${p.pos}, ${p.age}${p.goals ? `, ${plural(p.goals, 'goal')}` : ''})`).join('; ')}.`,
      [...list.map(p => opt(`${p.name} · ${p.pos}`, 'pitch', { name: p.name, from: p.from })), opt('Never mind', 'later')]);
  }
  function topicOffers(c) {
    if (c.deal) return reply(`You already agreed to join ${L.CLUBS[c.deal.club]?.name}.`);
    const rows = L.interestedClubs(c).filter(r => !r.renew && r.level !== 'no').slice(0, 3);
    if (!rows.length) return reply('Nobody has called about you. Yet. Goals make phones ring.', [opt('See the clubs', 'clubs')]);
    const word = { keen: 'are keen', interested: 'are interested', doubtful: 'are watching' };
    return reply(`Between these four walls: ${rows.map(r => `${L.CLUBS[r.id].name} ${word[r.level] || 'are watching'}`).join(', ')}. ${c.offers.length ? `${plural(c.offers.length, 'club')} made a real offer.` : 'No real offer yet.'} I would rather you stayed, of course.`,
      [opt('See the clubs', 'clubs'), c.office.listed ? opt('I want to stay', 'stay') : opt('I want to leave', 'leave')]);
  }
  function topicLeave(c, sure) {
    const o = L.office(c);
    if (c.deal) return reply(`You are already leaving for ${L.CLUBS[c.deal.club]?.name}.`);
    if (o.listed) return reply('You are already on the list. When the window opens, the offers will come.', [opt('I want to stay', 'stay')]);
    if (c.youth) return reply('Leave the academy? When a club wants you, it will call. Your agent and the transfer window will do the rest.', [opt('Who wants me?', 'offers')]);
    if (!sure) return reply(`You want to leave? ${o.trust >= 60 ? 'That hurts. I thought we were building something.' : 'I cannot say I am surprised.'} If I tell the board, clubs will hear you are for sale, and the fans will too. Are you sure?`,
      [opt('Yes, I want to leave', 'leave', 'yes'), opt('No, I will stay', 'stay')]);
    o.listed = true; L.trust(c, -12);
    if (o.captain === c.club) o.captain = null;
    L.message(c, 'Transfer request', `${manager(c).name} told the board you want to leave. Clubs will make offers when the window opens.`);
    return reply('Fine. I will tell the board. When the window opens, clubs will be told you are available. Until then, you still play for this shirt.');
  }
  function topicStay(c) {
    const o = L.office(c);
    if (o.listed) { o.listed = false; L.trust(c, 4); return reply('Good. Then this conversation never happened. Now go and win the fans back.'); }
    return reply('Good. I want you here. Let us win something together.');
  }
  function topicPlayers(c) {
    return reply('Who do you want to talk about? Our dressing room, or the best of the rest?', [opt('Our team-mates', 'mates'), opt('League stars', 'stars'), opt('Who suits my game?', 'partner')]);
  }
  function topicMates(c) {
    const sq = squad(c).filter(p => p.pos !== 'GK'), best = sq.slice().sort((a, b) => b.rating - a.rating)[0];
    const young = sq.filter(p => p.age <= 21 && p !== best).sort((a, b) => b.rating - a.rating)[0], leader = sq.filter(p => p !== best && p !== young).sort((a, b) => b.age - a.age)[0];
    const parts = [`Our best player is ${best.name}, a ${POS_WORD[best.pos]}: ${best.trait}.`];
    if (young) parts.push(`Watch ${young.name}: only ${young.age}, and ${young.trait}.`);
    parts.push(`${leader.name} is the voice in that dressing room. Listen to ${leader.name}.`);
    const rivals = sq.filter(p => p.pos === group(c.playPos) && p.rating >= L.ovr(c) - 2);
    if (rivals.length) parts.push(`For your place, ${rivals[0].name} pushes you hardest.`);
    const names = [best, young, leader, rivals[0]].filter(Boolean).filter((p, i, a) => a.indexOf(p) === i).slice(0, 3);
    return reply(parts.join(' '), names.map(p => opt(`About ${p.name}`, 'mate', p.name)));
  }
  function topicMate(c, name) {
    const p = squad(c).find(x => x.name.toLowerCase() === String(name).toLowerCase());
    if (!p) return topicMates(c);
    const t = teamOf(c), lvl = p.rating - t.rating;
    const same = group(c.playPos) === p.pos;
    return reply(`${p.name}? A ${POS_WORD[p.pos]}, ${p.age}, ${p.trait}. ${lvl >= 3 ? 'One of the best in this league at the position.' : lvl >= 0 ? 'A good, honest player.' : 'Still learning, but works hard.'} ${p.form >= 7.3 ? 'Flying in training this week.' : p.form <= 6.2 ? 'A bit quiet in training lately.' : ''} ${same ? 'And yes, a rival for your shirt.' : PARTNER[group(c.playPos)]?.includes(p.pos) ? 'Play off each other: it should work.' : ''}`.replace(/ +/g, ' ').trim());
  }
  function topicStars(c) {
    const top = L.topScorers(c, 5), mine = top.find(r => r.me), rest = top.filter(r => !r.me);
    if (!rest.some(r => r.goals)) return reply('Nobody has scored in the league yet. The season is young: be the first.');
    const lead = rest[0];
    const parts = [`The league's top scorers: ${rest.slice(0, 4).map(r => `${r.name} (${r.club}) ${r.goals}`).join(', ')}.`];
    parts.push(lead.team === c.club ? `${lead.name} is ours, of course.` : `${lead.name} is the one I would want. ${lead.goals >= 10 ? 'Clinical.' : 'Sharp, and getting sharper.'}`);
    if (mine && mine.goals) { const rank = L.topScorers(c, 99).findIndex(r => r.me) + 1; parts.push(`You are ${L.ord(rank)} with ${plural(mine.goals, 'league goal')}.`); }
    return reply(parts.join(' '), rest.slice(0, 3).map(r => opt(`About ${r.name}`, 'rival', r.name)));
  }
  function topicRival(c, name) {
    const r = scorers(c).find(x => x.name.toLowerCase() === String(name).toLowerCase());
    if (!r) return topicStars(c);
    const club = teamName(c, r.team), h = hash(r.name);
    const parts = [`${r.name} of ${club}: ${plural(r.goals, 'league goal')}. ${['Quick feet, quicker head.', 'Lives on the shoulder of the last defender.', 'Two good feet and no fear.', 'Strong, and hard to knock off the ball.'][h % 4]}`];
    if (r.team === c.club) parts.push('And luckily, one of ours.');
    else {
      const k = c.league.fixtures.findIndex((round, i) => i >= c.league.next && round.some(([a, b]) => [a, b].map(x => c.league.teams[x].id).includes(r.team) && [a, b].map(x => c.league.teams[x].id).includes(c.club)));
      if (k >= 0) parts.push(k === c.league.next ? 'We play them next. Our defenders know.' : `We meet ${club} again this season.`);
      if (!c.youth && !c.office.pitch && !c.deal) parts.push('Want me to ask about signing them?');
    }
    return reply(parts.join(' '), r.team !== c.club && !c.youth && !c.office.pitch && !c.deal ? [opt(`Sign ${r.name}`, 'pitch', { name: r.name, from: r.team }), opt('No, just asking', 'later')] : []);
  }
  function topicPartner(c) {
    const sq = squad(c), want = PARTNER[group(c.playPos)] || ['CM'];
    const p = sq.filter(x => want.includes(x.pos)).sort((a, b) => b.rating - a.rating)[0];
    if (!p) return reply('Play simple and the others will find you.');
    return reply(`Look for ${p.name}, our ${POS_WORD[p.pos]}: ${p.trait}. A ${POS_WORD[group(c.playPos)]} and a ${POS_WORD[p.pos]} who understand each other win matches. Stay after training together.`, [opt(`About ${p.name}`, 'mate', p.name)]);
  }
  function clubOpinion(c, id) {
    const cl = L.CLUBS[id];
    if (!cl) return topicTransfers(c);
    if (id === c.club) return reply(`That is us! ${L.clubRating(cl) >= 80 ? 'One of the great clubs.' : 'A proud club with a lot to prove.'}`);
    const parts = [`${cl.name}? ${L.clubRating(cl) >= 82 ? 'A giant.' : L.clubRating(cl) >= 74 ? 'A big, serious club.' : L.clubRating(cl) >= 66 ? 'A decent side.' : 'A small club, but they fight.'}`];
    const row = L.team(c.league, id) && L.standings(c.league).findIndex(x => x.team.id === id);
    if (row != null && row !== false && row >= 0 && c.league.table[id]?.p > 0) { const res = results(c, 3, id); parts.push(`They are ${L.ord(row + 1)} in our league${res.length ? `, form ${res.join('')}` : ''}.`); }
    if (c.deal?.club === id) parts.push('And they are where you are going.');
    else if (c.offers.some(x => x.club === id)) parts.push('They have made an offer for you. I know.');
    else { const info = L.clubInterest(c, id); if (info.level === 'keen' || info.level === 'interested') parts.push('Their scouts have been at our matches, watching you.'); }
    return reply(parts.join(' '), [opt('Who wants me?', 'offers')]);
  }
  function recommended(c, fx) {
    const us = L.teamStrength(c, fx.us), d = fx.them.rating - us, st = manager(c).style;
    if (d >= 4) return st === 'motivator' || st === 'tactician' ? 'counter' : 'compact';
    if (d <= -4) return st === 'oldschool' ? 'keep' : 'press';
    return STYLES[st].plan;
  }
  function topicMatch(c, arg) {
    const o = L.office(c), fx = L.fixture(c);
    if (!fx) return reply('No more league matches this season. Rest, then get ready for pre-season.');
    const rec = recommended(c, fx), st = STYLES[manager(c).style];
    if (arg && L.GAME_PLANS[arg]) {
      const rng = rngFor(c, 'plan');
      if (arg !== rec && o.trust < 30) { o.plan = { id: rec, week: c.week, season: c.season }; return reply(`No. We play my way: ${L.GAME_PLANS[rec].name}. Earn my trust and we can talk tactics.`); }
      const fresh = !o.plan || o.plan.week !== c.week;
      o.plan = { id: arg, week: c.week, season: c.season };
      if (arg === rec && fresh) L.trust(c, 1);
      const p = L.GAME_PLANS[arg];
      return reply(`${fx.isHome ? 'At home' : 'Away'} to ${fx.them.name}. ${arg === rec ? pick(st.yes, rng) : 'Not what I would do, but I trust you.'} ${p.name} it is. ${p.about}`);
    }
    const t = L.standings(c.league), place = t.findIndex(r => r.team.id === fx.them.id) + 1, res = results(c, 3, fx.them.id), played = c.league.table[fx.them.id]?.p > 0;
    const top = scorers(c).filter(r => r.team === fx.them.id).sort((a, b) => b.goals - a.goals)[0];
    const us = L.teamStrength(c, fx.us), d = fx.them.rating - us;
    const parts = [`${fx.isHome ? 'At home' : 'Away'} to ${fx.them.name}.${played ? ` They are ${L.ord(place)}${res.length ? `, form ${res.join('')}` : ''}.` : ''}`];
    if (top && top.goals) parts.push(`Watch ${top.name}: ${plural(top.goals, 'goal')} already.`);
    parts.push(d >= 4 ? 'On paper they are better than us. So we have to be smarter.' : d <= -4 ? 'We are the better side. No excuses.' : 'It is level. Small details decide it.');
    const tie = L.cupTie(c);
    if (tie && c.cup.rounds.find(r => !r.res)?.week === c.week) parts.push(`And do not forget the cup this week: the ${tie.roundName.toLowerCase()}.`);
    parts.push(o.plan && o.plan.season === c.season && c.week - o.plan.week <= 1 ? `We agreed: ${L.GAME_PLANS[o.plan.id].name}.` : `My plan: ${L.GAME_PLANS[rec].name}. What do you think?`);
    return reply(parts.join(' '), Object.entries(L.GAME_PLANS).map(([id, p]) => opt(p.name, 'match', id, id === rec)));
  }
  // A target for the season's goals (attackers) or average rating (defenders), with a bonus.
  const GOALS_PER = { ST: .55, W: .38, CAM: .32, CM: .16, CDM: .07, FB: .06, CB: .07 };
  function targets(c) {
    const g = group(c.playPos), s = c.seasonStats;
    const left = Math.max(1, c.league.fixtures.length - c.league.next), r = role(c);
    const share = r === 'Starter' ? 1 : r === 'Rotation' ? .55 : .3, lvl = clamp(1 + (L.ovr(c) - teamOf(c).rating) / 30, .6, 1.5);
    if (GOALS_PER[g] < .2) return { kind: 'rating', safe: 6.8, bold: 7.3, now: avgRating(c) };
    const exp = GOALS_PER[g] * left * share * lvl;
    const safe = s.goals + Math.max(1, Math.round(exp * .75)), bold = Math.max(safe + 2, s.goals + Math.round(exp * 1.3));
    return { kind: 'goals', safe, bold, now: s.goals };
  }
  const targetText = t => t.kind === 'rating' ? `an average rating of ${one(t.value)}` : plural(t.value, 'goal');
  function topicTarget(c, arg) {
    const o = L.office(c);
    if (o.target && o.target.season === c.season) {
      const now = o.target.kind === 'rating' ? one(avgRating(c)) : c.seasonStats.goals;
      return reply(`Our deal: ${targetText(o.target)} this season. You are on ${now}. ${o.target.bold ? 'You aimed high. I like that.' : 'Keep going.'}`);
    }
    if (c.week > Math.ceil(L.seasonLength(c) / 2)) return reply('It is too late in the season for targets. Ask me again in the summer.');
    const t = targets(c);
    // A number you typed: your own target, if it is at least the fair one.
    if (arg && typeof arg === 'object' && Number.isFinite(arg.n) && t.kind === 'goals') {
      const n = clamp(Math.round(arg.n), 0, 60);
      if (n < t.safe) return reply(`${n}? Too easy. ${cap(plural(t.safe, 'goal'))} is fair; ${plural(t.bold, 'goal')} is bold.`, [opt(`Fair: ${plural(t.safe, 'goal')}`, 'target', 'safe'), opt(`Bold: ${plural(t.bold, 'goal')}`, 'target', 'bold', true), opt('Not now', 'later')]);
      o.target = { season: c.season, kind: 'goals', value: n, bold: n >= t.bold };
      if (o.target.bold) L.trust(c, 2);
      return reply(`${n >= t.bold * 1.5 ? `${n}? I love the ambition.` : `${n}. Good.`} Done: ${targetText(o.target)} this season. Meet it and the club pays a${o.target.bold ? ' double' : ''} bonus.`);
    }
    if (arg === 'safe' || arg === 'bold') {
      o.target = { season: c.season, kind: t.kind, value: t[arg], bold: arg === 'bold' };
      if (arg === 'bold') L.trust(c, 2);
      return reply(`Done: ${targetText(o.target)} this season. Meet it and the club pays a bonus, and the fans will love you. Miss it${arg === 'bold' ? ' and I will remember that too' : ''}.`);
    }
    const a = { kind: t.kind, value: t.safe }, b = { kind: t.kind, value: t.bold };
    return reply(`Let us set a target for the season. ${cap(targetText(a))} is fair. ${cap(targetText(b))} would make me very happy. The bolder one pays double.`,
      [opt(`Fair: ${t.kind === 'rating' ? one(t.safe) + ' avg' : plural(t.safe, 'goal')}`, 'target', 'safe'), opt(`Bold: ${t.kind === 'rating' ? one(t.bold) + ' avg' : plural(t.bold, 'goal')}`, 'target', 'bold', true), opt('Not now', 'later')]);
  }
  function topicCaptain(c) {
    const o = L.office(c), mgr = manager(c);
    if (c.youth) return reply('Captain of the academy side? Lead by example first: the armband follows.');
    if (o.captain === c.club) return reply('You are my captain. Wear the armband with pride: you speak for the team now.');
    if (o.asked.captain === aw(c)) { L.trust(c, -1); return reply('You asked me this already this week. Earn it, do not ask for it.'); }
    o.asked.captain = aw(c);
    const need = [];
    if (c.apps < 10) need.push(`${plural(10 - c.apps, 'more match')} for us`);
    if (role(c) !== 'Starter') need.push('a place in the first eleven');
    if (o.trust < 70) need.push('more of my trust');
    if (o.listed) need.push('to stop asking to leave');
    if (need.length) return reply(`${mgr.style === 'oldschool' ? 'Captain? You?' : 'One day, maybe.'} You need ${need.join(', ')}. ${squad(c).sort((a, b) => b.age - a.age)[0].name} wears it for now.`);
    o.captain = c.club; L.trust(c, 2); c.rep = Math.min(1000, c.rep + 10);
    L.message(c, 'Club captain', `${mgr.name} made you captain of ${teamOf(c).name}. +10 reputation, and the team plays a little better with you leading it.`);
    return reply('You know what? Yes. You lead by example and the dressing room listens to you. The armband is yours.');
  }
  function topicTable(c) {
    const t = L.standings(c.league), i = t.findIndex(r => r.team.id === c.club), me = t[i], played = me.p ?? me.played ?? 0;
    const parts = [];
    if (!c.league.results.length || !played) parts.push('The season has not started yet. Every team is top of the table today.');
    else {
      parts.push(`We are ${L.ord(i + 1)} of ${t.length}, ${plural(me.pts, 'point')}.`);
      if (i === 0) parts.push(t[1] ? `${t[1].team.name} are ${plural(me.pts - t[1].pts, 'point')} behind us.` : '');
      else parts.push(`${plural(t[0].pts - me.pts, 'point')} behind ${t[0].team.name}.`);
      const ranked = t.slice().sort((a, b) => b.team.rating - a.team.rating).findIndex(r => r.team.id === c.club) + 1;
      parts.push(i + 1 < ranked - 1 ? 'We are above where people expected. Enjoy it, do not relax.' : i + 1 > ranked + 1 ? 'We should be higher. That is on all of us, me first.' : 'About where we should be. I want more.');
    }
    const cup = L.cupStatus(c), euro = L.euroStatus(c);
    if (cup) parts.push(`Cup: ${cup.toLowerCase()}.`);
    if (euro && euro !== 'Not in it') parts.push(`${c.euro.name}: ${euro.toLowerCase()}.`);
    return reply(parts.filter(Boolean).join(' '), [opt('Next match', 'match')]);
  }
  function topicPosition(c) {
    const play = L.playablePositions(c), now = c.playPos, mine = L.overall(c.stats, now);
    const best = play.map(p => ({ p, v: L.overall(c.stats, p) })).sort((a, b) => b.v - a.v)[0];
    const parts = [`You play as a ${L.POSITIONS[now].name.toLowerCase()} for me: ${L.POSITIONS[now].line.toLowerCase()}`];
    if (best.p !== now && best.v > mine) parts.push(`But your numbers say ${L.POSITIONS[best.p].name.toLowerCase()}: ${best.v} overall there, against ${mine}. Switch in your player screen, Positions tab.`);
    else parts.push(`It suits you: ${mine} overall there.`);
    const learn = L.POSITIONS[c.position].learn.filter(p => !play.includes(p));
    if (learn.length) parts.push(`You could also learn ${learn.join(', ')} in your skill trees.`);
    return reply(parts.join(' '));
  }
  function topicFitness(c) {
    const parts = [], why = L.unavailable(c);
    if (c.injury) parts.push(`${c.injury.name}: ${plural(c.injury.days, 'day')} to go. Do not rush it; the physio can speed it up.`);
    if (c.ban > 0) parts.push(`You are suspended for ${plural(c.ban, 'match')}. Keep your head next time.`);
    const y = c.seasonStats.yellows || 0;
    if (y === L.YELLOW_LIMIT - 1) parts.push('And one more yellow card means a ban. Careful.');
    const e = c.world?.energy ?? 100, max = L.maxEnergy(c);
    if (!why) parts.push(e < max * .35 ? 'You look tired. Sleep, then train.' : e > max * .8 ? 'You look sharp. Fresh legs.' : 'You look fine.');
    if (c.age >= 31) parts.push('At your age, recovery is training too.');
    if ((c.form ?? 60) >= 75) parts.push('And your form is excellent.');
    return reply(parts.join(' '));
  }
  function topicCountry(c) {
    const nat = L.COUNTRY[c.country]?.name || 'your country', i = c.intl || { caps: 0, goals: 0 };
    if (i.caps) return reply(`${plural(i.caps, 'cap')} and ${plural(i.goals, 'goal')} for ${nat}. I am proud every time one of my players pulls on that shirt.`);
    if (i.called) return reply(`You are in the ${nat} squad. Rest well before the internationals and come back in one piece.`);
    return reply(`The ${nat} coach watches our matches. Get to 66 overall and 80 reputation and the call-up is in your Country skill tree. Good matches here are the best letter you can write.`);
  }
  function topicBoss(c) {
    const m = manager(c), o = L.office(c);
    return reply(`${m.name}, ${m.age}. ${m.years === 1 ? 'My first season here' : `${m.years} years at ${teamOf(c).name}`}. I like a ${m.formation}. ${m.about} My motto: "${m.motto}" And between us, I trust you: ${L.trustWord(o.trust).toLowerCase()}.`);
  }
  const JOKES = ['Why did the keeper bring string to training? To tie up the clean sheet.', 'I asked the physio for a quick fix. Now my hamstring has an appointment.', 'Our kit man says the shirts shrink in the wash. I say the players grow in the canteen.', 'Why do defenders love parties? They never miss a chance to mark someone.'];
  const SMALL = {
    hello: c => reply(greet(c)), thanks: () => reply('Any time. My door is open.'), bye: () => reply('Go on. Training is waiting.'),
    joke: c => reply(`${pick(JOKES, rngFor(c, 'joke'))} ${manager(c).style === 'oldschool' ? 'Do not laugh. Train.' : 'Ha!'}`),
    howareyou: c => reply({ buoyant: 'Very good, thank you. Winning helps.', tense: 'Honestly? Results keep me awake. But I am fine.', steady: 'Busy, as always. But good.' }[mood(c)]),
    rude: c => { L.trust(c, -3); return reply(manager(c).style === 'oldschool' ? 'Out. Come back when you can talk to me properly.' : 'Watch your tone. I am on your side, but not like that.'); }
  };
  function greet(c) {
    const m = manager(c), st = STYLES[m.style], rng = rngFor(c, 'hello'), o = L.office(c), parts = [];
    const last = (c.seasonStats.log || []).slice(-1)[0];
    if (c.deal) parts.push(`So, you are leaving us for ${L.CLUBS[c.deal.club]?.name}. Sit down anyway.`);
    else if (c.injury) parts.push(`How is the ${c.injury.name.toLowerCase()}? Sit, do not stand on it.`);
    else if (last && c.week - last.week <= 1) parts.push(last.rating >= 8 ? `${first(c)}! That ${one(last.rating)} last time out: that is what I want.` : last.rating < 6 ? `${first(c)}. We need to talk about that last match.` : `${first(c)}. ${pick(st.open, rng)}`);
    else parts.push(`${first(c)}. ${pick(st.open, rng)}`);
    const md = mood(c);
    if (md === 'buoyant') parts.push('Good times. Let us keep it going.');
    if (md === 'tense') parts.push('Results have not been good. Everyone needs to give more.');
    if (o.trust < 30) parts.push('Make it quick.');
    parts.push('What is on your mind?');
    return parts.join(' ');
  }
  // Coming in: a greeting, and the first visit in a week warms things up a little.
  function open(c) {
    const o = L.office(c);
    if (o.asked.visit !== aw(c)) { o.asked.visit = aw(c); if (o.trust < 65) L.trust(c, 1); }
    return reply(greet(c), []);
  }

  // ---------- Understanding typed questions ----------
  const words = s => ` ${String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9.\s-]/g, ' ').replace(/[.-]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  // Phrases score their number of words; a trailing * matches any ending (injur* → injury, injured).
  const INTENTS = {
    rude: ['idiot', 'stupid', 'hate you', 'shut up', 'useless', 'clown', 'worst manager', 'you are rubbish', 'get sacked', 'fire you', 'loser'],
    stay: ['stay', 'want to stay', 'dont want to leave', 'not leaving', 'happy here', 'commit*', 'not going anywhere', 'take it back'],
    leave: ['leave', 'leaving', 'quit', 'move on', 'want out', 'transfer request', 'sell me', 'go elsewhere', 'new club', 'list me', 'let me go'],
    minutes: ['minutes', 'playing time', 'play more', 'start', 'starting', 'starter', 'bench', 'benched', 'sub', 'subbed', 'substitute', 'first team', 'first eleven', 'eleven', 'xi', 'line up', 'lineup', 'game time', 'more games', 'drop*'],
    contract: ['contract', 'extension', 'extend', 'renew*', 'new deal', 'wage*', 'salary', 'pay', 'paid', 'money', 'raise', 'pay rise', 'bonus', 'deal'],
    offers: ['who wants me', 'interest', 'interested', 'bid', 'bids', 'offer', 'offers', 'clubs want', 'scouting me', 'approach*', 'want me', 'watching me', 'scouts'],
    transfers: ['transfer*', 'window', 'sign', 'signing', 'signings', 'buy', 'sell', 'market', 'recruit*', 'bring in', 'new players', 'reinforce*', 'we need'],
    partner: ['link up', 'partner', 'combine', 'chemistry', 'play with', 'pair', 'understand me', 'suits my game'],
    players: ['player', 'players', 'teammate*', 'team mate*', 'squad', 'dressing room', 'best player', 'best players', 'the best', 'best striker*', 'best winger*', 'best defender*', 'top scorer*', 'scorers', 'rival*', 'star', 'stars', 'who scores'],
    match: ['next match', 'next game', 'next opponent*', 'play next', 'who do we play', 'opponent*', 'tactic*', 'game plan', 'plan', 'formation', 'weekend', 'midweek', 'fixture', 'against', 'beat', 'press*', 'counter*', 'possession', 'keep the ball', 'compact', 'defend*', 'park the bus', 'attack*'],
    target: ['target', 'goals', 'aim', 'objective', 'expect*', 'how many goals', 'goals this season', 'goal target', 'bonus for goals'],
    captain: ['captain*', 'armband', 'leader', 'lead the team', 'skipper'],
    table: ['table', 'league', 'season', 'title', 'win the league', 'relegat*', 'standing*', 'cup', 'champions', 'europe', 'trophy', 'trophies', 'season going', 'points', 'promotion'],
    position: ['position', 'positions', 'play as', 'winger', 'wing', 'midfield*', 'defender', 'full back', 'centre back', 'center back', 'number 10', 'playmaker', 'out of position', 'my role'],
    fitness: ['injur*', 'fit', 'fitness', 'tired', 'rest', 'hurt', 'pain', 'energy', 'physio', 'suspen*', 'ban', 'banned', 'yellow', 'red card', 'recover*', 'sore'],
    country: ['national', 'country', 'international*', 'call up', 'called up', 'caps', 'world cup', 'euros', 'nation'],
    form: ['how am i', 'am i doing', 'doing', 'my performance', 'think of me', 'performance', 'perform*', 'rating', 'ratings', 'form', 'improve', 'feedback', 'progress', 'weakness', 'strength*', 'better', 'what should i work on', 'train'],
    boss: ['about you', 'who are you', 'your name', 'your style', 'philosophy', 'how long', 'your career', 'your formation', 'motto', 'yourself', 'how old'],
    howareyou: ['how are you', 'you ok', 'how is it going', 'how do you feel'],
    joke: ['joke', 'funny', 'laugh', 'make me laugh'],
    hello: ['hi', 'hello', 'hey', 'morning', 'good morning', 'afternoon', 'evening', 'yo', 'hiya', 'boss'],
    thanks: ['thanks', 'thank', 'cheers', 'appreciate*', 'great', 'cool', 'ok', 'okay', 'got it', 'nice'],
    bye: ['bye', 'goodbye', 'see you', 'see ya', 'gotta go', 'have to go']
  };
  const ORDER = Object.keys(INTENTS);
  const PATTERNS = Object.fromEntries(ORDER.map(id => [id, INTENTS[id].map(p => {
    const star = p.endsWith('*'), body = (star ? p.slice(0, -1) : p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return { re: new RegExp(` ${body}${star ? '[a-z]*' : ''} `), n: p.split(' ').length + (star ? 0 : .1) };
  })]));
  const PLAN_WORDS = { press: ['press', 'pressing', 'high press', 'press high', 'win it high'], counter: ['counter', 'counters', 'counter attack', 'on the break', 'break', 'direct'], keep: ['possession', 'keep the ball', 'pass it', 'short passes', 'patient'], compact: ['compact', 'defend', 'defend deep', 'park the bus', 'sit deep', 'deep'] };
  const POS_WORDS = { ST: ['striker', 'forward', 'number 9', 'centre forward'], W: ['winger', 'wingers', 'wide player'], CAM: ['playmaker', 'number 10', 'attacking midfielder'], CM: ['midfielder', 'central midfielder', 'box to box'], CDM: ['holding midfielder', 'defensive midfielder', 'anchor'], FB: ['full back', 'fullback', 'left back', 'right back', 'wing back'], CB: ['centre back', 'center back', 'defender', 'central defender'] };
  const has = (t, phrase) => t.includes(` ${phrase} `);
  const GENERIC = new Set(['united', 'city', 'real', 'club', 'sporting', 'athletic', 'athletico', 'football', 'olympique', 'borussia', 'inter', 'fc', 'cf', 'sc', 'ac', 'as', 'the', 'de', 'la', 'le', 'saint', 'st', 'town', 'rovers', 'county', 'wanderers', 'albion', 'hotspur', 'academy', 'young', 'boys', 'stars']);
  function findClub(c, t) {
    let best = null, bestLen = 0;
    for (const cl of Object.values(L.CLUBS)) {
      const name = words(cl.name).trim();
      const cand = [name, ...name.split(' ').filter(w => w.length >= 5 && !GENERIC.has(w))];
      for (const k of cand) if (k && k.length >= 3 && has(t, k) && k.length > bestLen) { best = cl.id; bestLen = k.length; }
    }
    return best;
  }
  function understand(c, text) {
    const t = words(text), score = {};
    for (const id of ORDER) for (const p of PATTERNS[id]) if (p.re.test(t)) score[id] = (score[id] || 0) + p.n;
    // Names: team-mates, the league's scorers (by surname), clubs; and game plans, positions, numbers.
    const mate = L.TEAMMATES.find(n => has(t, n.toLowerCase()));
    const rival = scorers(c).find(r => has(t, r.name.split(' ').pop().toLowerCase()) && !L.TEAMMATES.includes(r.name.split(' ').pop()));
    const club = findClub(c, t);
    const plan = Object.keys(PLAN_WORDS).find(id => PLAN_WORDS[id].some(w => has(t, w)));
    const pos = Object.keys(POS_WORDS).find(id => POS_WORDS[id].some(w => has(t, w)));
    const ent = { mate, rival: rival?.name, rivalTeam: rival?.team, club, plan, pos };
    // Negations: "I do not want to leave" is staying.
    if (score.leave && /( dont | do not | never | wont | not )(want to |going to |gonna )?(leave|quit|go)/.test(t)) { score.stay = (score.stay || 0) + 3; delete score.leave; }
    if (score.minutes && pos && !/ start| bench| minutes| playing time/.test(t)) score.position = (score.position || 0) + 1;
    if (pos && (score.transfers || / sign| buy| bring/.test(t))) score.transfers = (score.transfers || 0) + 1;
    const top = ORDER.filter(id => score[id]).sort((a, b) => score[b] - score[a] || ORDER.indexOf(a) - ORDER.indexOf(b))[0] || null;
    let act = top ? { topic: top } : null;
    if (top === 'howareyou' || top === 'joke' || top === 'hello' || top === 'thanks' || top === 'bye' || top === 'rude') act = { topic: top };
    // Names beat broad topics.
    const broad = !top || ['players', 'form', 'transfers', 'offers', 'table', 'hello', 'thanks', 'match'].includes(top);
    if (mate && broad && top !== 'match') act = { topic: 'mate', arg: mate };
    else if (rival && broad && top !== 'match') act = (score.transfers || / sign| buy| bring/.test(t)) ? { topic: 'pitch', arg: { name: rival.name, from: rival.team } } : { topic: 'rival', arg: rival.name };
    else if (club && broad && top !== 'match') act = { topic: 'club', arg: club };
    if (top === 'leave' && score.leave >= 1 && / sure| yes| definitely| really /.test(t)) act = { topic: 'leave', arg: 'yes' };
    if (top === 'match' && plan) act = { topic: 'match', arg: plan };
    if (top === 'transfers' && act.topic === 'transfers' && / sign| buy| bring/.test(t)) act = { topic: 'pitch', arg: pos || null };
    if (top === 'players' && / league| rival| scorer| best in| other teams| stars?/.test(t) && !/ our | my team| dressing| squad| teammate/.test(t)) act = { topic: 'stars' };
    else if (top === 'players' && / our | my team| dressing| squad| teammate| team mate/.test(t)) act = { topic: 'mates' };
    if (top === 'target') { const n = t.match(/ (\d{1,2}) /); if (n) act = { topic: 'target', arg: Number(n[1]) }; }
    return { act, score, ent };
  }
  const FALLBACK = ['I am not sure I follow.', 'Say that again, in football words.', 'Hmm. You lost me there.'];

  // ---------- One exchange ----------
  // act: { topic, arg }. Returns { you, says, options, action, topic }.
  function talk(c, act, typed = null) {
    const o = L.office(c), topic = act?.topic, arg = act?.arg;
    let r;
    switch (topic) {
      case 'form': r = topicForm(c); break;
      case 'minutes': r = topicMinutes(c); break;
      case 'contract': r = topicContract(c); break;
      case 'talks': r = reply('Go and see the board. I have told them you are coming.', [], { action: 'talks' }); break;
      case 'transfers': r = topicTransfers(c); break;
      case 'pitch': r = topicPitch(c, arg); break;
      case 'offers': r = topicOffers(c); break;
      case 'clubs': r = reply('Here. Have a look, then come back and tell me you are staying.', [], { action: 'clubs' }); break;
      case 'leave': r = topicLeave(c, arg === 'yes'); break;
      case 'stay': r = topicStay(c); break;
      case 'players': r = topicPlayers(c); break;
      case 'mates': r = topicMates(c); break;
      case 'mate': r = topicMate(c, arg); break;
      case 'stars': r = topicStars(c); break;
      case 'rival': r = topicRival(c, arg); break;
      case 'partner': r = topicPartner(c); break;
      case 'club': r = clubOpinion(c, arg); break;
      case 'match': r = topicMatch(c, arg); break;
      case 'target': {
        // A typed number: the nearer of the two targets, or a bold one if it is above both.
        r = topicTarget(c, typeof arg === 'number' ? { n: arg } : arg);
        break;
      }
      case 'captain': r = topicCaptain(c); break;
      case 'table': r = topicTable(c); break;
      case 'position': r = topicPosition(c); break;
      case 'fitness': r = topicFitness(c); break;
      case 'country': r = topicCountry(c); break;
      case 'boss': r = topicBoss(c); break;
      case 'later': r = reply('Fine. Something else?'); break;
      default:
        if (SMALL[topic]) r = SMALL[topic](c);
        else r = reply(`${pick(FALLBACK, rngFor(c, 'fallback'))} Ask me about your form, playing time, your contract, transfers, other players or the next match.`, [opt('How am I doing?', 'form'), opt('Transfers', 'transfers'), opt('Next match', 'match')]);
    }
    if (topic && topic !== 'later') { o.log.push({ t: topic, w: aw(c) }); if (o.log.length > 16) o.log.shift(); }
    return { you: typed ?? TOPIC[topic]?.you ?? null, topic: topic || 'unknown', ...r };
  }
  // A typed question: understood, then answered.
  function hear(c, text) {
    const clean = String(text || '').trim().slice(0, 140);
    if (!clean) return null;
    const u = understand(c, clean);
    return talk(c, u.act, clean);
  }
  // When the manager sends you to contract talks, trust buys patience at the table.
  function backTalks(c) {
    const t = L.openTalks(c, c.club);
    if (t.error) return t;
    if (c.office?.trust >= 70 && !t.backed) { t.backed = true; t.patience++; t.start++; t.line = `${manager(c).name} put in a word for you. ${t.line}`; }
    return t;
  }
  const money = v => SH.money(v);
  const status = c => {
    const o = L.office(c), bits = [];
    if (o.promise?.kind === 'start') bits.push(`Promised starts: ${o.promise.left}`);
    if (o.promise?.kind === 'chance') bits.push('A chance to earn starts');
    if (o.plan && o.plan.season === c.season && c.week - o.plan.week <= 1) bits.push(`Plan: ${L.GAME_PLANS[o.plan.id].name}`);
    if (o.target && o.target.season === c.season) bits.push(`Target: ${targetText(o.target)}`);
    if (o.pitch) bits.push(`Tipped: ${o.pitch.name}`);
    if (o.captain === c.club) bits.push('Captain');
    if (o.listed) bits.push('Transfer-listed');
    return bits;
  };
  return { manager, STYLES, TOPICS: TOPICS.map(([id, label, you]) => ({ id, label, you })), open, greet, talk, hear, understand, squad, shortlist, targets, backTalks, status, mood, hash };
})();
if (typeof module !== 'undefined') module.exports = StrikerManager;
