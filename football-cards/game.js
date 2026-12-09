(() => {
  const L = FootballLogic;
  const $ = id => document.getElementById(id);
  const board = $('board');
  const pauseButton = $('pause'), restartButton = $('restart'), resetButton = $('fc-reset');
  const saveKey = 'football-cards:save';
  // Accounts: several clubs on one device, each with its own save. The first
  // account keeps the original save key, so a club from before accounts
  // simply becomes account one.
  const accountsKey = 'football-cards:accounts', activeKey = 'football-cards:active', maxAccounts = 6;
  const saveKeyOf = id => id === 'main' ? saveKey : `${saveKey}:${id}`;
  const tabs = [['club', 'Club'], ['packs', 'Packs'], ['market', 'Market'], ['squad', 'Squad'], ['album', 'Album'], ['lab', 'Lab'], ['match', 'Play']];
  // Tab icons: original line drawings on a 24 by 24 grid.
  const tabIcons = {
    club: '<path d="M12 3 19.5 5.6v6.2c0 4.7-3.1 7.9-7.5 9.4-4.4-1.5-7.5-4.7-7.5-9.4V5.6Z"/><path d="m12 8.6 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4Z"/>',
    packs: '<rect x="4" y="6" width="11" height="15" rx="1.6" transform="rotate(-8 9.5 13.5)"/><rect x="9" y="3.5" width="11" height="15" rx="1.6"/><path d="M12.5 8.5h4M12.5 11.5h4"/>',
    market: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8.2" cy="8.2" r="1.6"/>',
    squad: '<path d="M8 3.5 4 5.5 2.5 10l3 1.2V20.5h13V11.2l3-1.2L20 5.5l-4-2c-.6 1.8-2.1 2.8-4 2.8S8.6 5.3 8 3.5Z"/>',
    album: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M12 3.5v17M3.5 12h17"/>',
    lab: '<path d="M9.5 3.5h5M10.5 3.5v5.6L4.8 18.4a1.4 1.4 0 0 0 1.2 2.1h12a1.4 1.4 0 0 0 1.2-2.1l-5.7-9.3V3.5"/><path d="M7.6 14.5h8.8"/>',
    match: '<circle cx="12" cy="12" r="8.5"/><path d="m12 8.2 3.6 2.6-1.4 4.2H9.8l-1.4-4.2Z"/><path d="M12 8.2V3.5M15.6 10.8l4.4-1.4M14.2 15l2.7 3.8M9.8 15l-2.7 3.8M8.4 10.8 4 9.4"/>'
  };
  const gemIcon = '✦';
  const coinIcon = '<svg class="fc-coin" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#e2b33c" stroke="#a8741a" stroke-width="1.2"/><circle cx="8" cy="8" r="4.1" fill="none" stroke="#fff3c4" stroke-width="1.3"/></svg>';
  const tierIds = Object.keys(L.packs);
  const formationNames = Object.keys(L.formations);
  const homeColor = '#bd411c', awayColor = '#24425c';
  const reduced = () => OG.reducedMotion.matches;
  const esc = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  board.innerHTML = `
    <div class="fc-tabs" role="tablist" aria-label="Club">${tabs.map(([id, label]) => `<button type="button" role="tab" id="fc-tab-${id}" aria-controls="fc-view" data-action="tab" data-value="${id}" data-key="tab-${id}"><svg class="fc-tab-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${tabIcons[id]}</svg><span class="fc-tab-label">${label}</span></button>`).join('')}</div>
    <div id="fc-view" class="fc-view" role="tabpanel"></div>
    <section id="fc-live" class="fc-live" aria-label="Live match" hidden>
      <div class="fc-scoreline"><span class="fc-bug-team"><span id="fc-home-kit" class="fc-bug-kit"></span><span class="fc-side">You</span></span><b id="fc-score" class="fc-score">0–0</b><span class="fc-bug-team fc-bug-away"><span id="fc-away" class="fc-side fc-away"></span><span id="fc-away-kit" class="fc-bug-kit"></span></span><span id="fc-clock" class="fc-clock">0′</span></div>
      <p id="fc-stage" class="fc-stage" hidden></p>
      <div class="fc-pitch-wrap"><canvas id="fc-pitch" class="fc-pitch" role="img" aria-label="Pitch with both teams and the ball"></canvas><div id="fc-report" class="fc-report" hidden></div></div>
      <ol id="fc-timeline" class="fc-timeline" aria-label="Goals and cards"></ol>
      <p id="fc-commentary" class="fc-commentary"></p>
      <div id="fc-play-controls" class="fc-live-controls">
        <div class="fc-seg" role="group" aria-label="Mentality">
          <button type="button" data-action="mentality" data-value="-1" data-key="ment--1">Defend</button><button type="button" data-action="mentality" data-value="0" data-key="ment-0">Balanced</button><button type="button" data-action="mentality" data-value="1" data-key="ment-1">Attack</button>
        </div>
        <button type="button" id="fc-speed" data-action="speed" data-key="speed">1×</button>
        <button type="button" data-action="skip" data-key="skip">Skip</button>
      </div>
      <div id="fc-shoot-controls" class="fc-live-controls" hidden>
        <div class="fc-seg" role="group" id="fc-shoot-group" aria-label="Penalty">
          <button type="button" data-action="kick" data-value="-1" data-key="kick--1">Left</button><button type="button" data-action="kick" data-value="0" data-key="kick-0">Centre</button><button type="button" data-action="kick" data-value="1" data-key="kick-1">Right</button>
        </div>
        <button type="button" data-action="auto-pens" data-key="auto-pens">Auto</button>
      </div>
    </section>
    <div id="fc-sheet" class="fc-sheet" role="dialog" hidden></div>
    <section id="fc-home" class="fc-home is-loading" aria-labelledby="fc-home-title">
      <div class="fc-home-sky" aria-hidden="true"><i class="fc-home-beam is-left"></i><i class="fc-home-beam is-right"></i><i class="fc-home-lamps is-left"></i><i class="fc-home-lamps is-right"></i><i class="fc-home-stand"></i><i class="fc-home-pitch"></i>${Array.from({ length: 12 }, (_, i) => `<i class="fc-home-spark" style="--x:${(i * 37 + 11) % 100}%;--d:${(i * 1.7) % 9}s;--s:${6 + (i * 5) % 7}s"></i>`).join('')}</div>
      <div class="fc-home-inner">
        <div class="fc-home-brand"><div id="fc-home-fan" class="fc-home-fan" aria-hidden="true"></div><h2 id="fc-home-title" class="fc-home-title"><span>Football</span> <b>Cards</b></h2></div>
        <div id="fc-home-body" class="fc-home-body"></div>
      </div>
    </section>`;
  const tabList = board.querySelector('.fc-tabs'), viewEl = $('fc-view'), liveEl = $('fc-live'), sheetEl = $('fc-sheet');
  const homeEl = $('fc-home'), homeBody = $('fc-home-body');
  const pitchCanvas = $('fc-pitch');

  // ---- Drawing helpers: original geometric flags, shirts, and cards ----
  function starPath(x, y, r) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 ? r * .42 : r, angle = -Math.PI / 2 + i * Math.PI / 5;
      d += (i ? 'L' : 'M') + (x + Math.cos(angle) * radius).toFixed(2) + ' ' + (y + Math.sin(angle) * radius).toFixed(2);
    }
    return d + 'Z';
  }
  // Flag mini-language from players.js: base stripes, then simple overlays.
  function drawFlag(spec) {
    let out = '';
    for (const part of spec.split('|')) {
      const [kind, arg = ''] = part.split(':');
      const [list, ratio] = arg.split('/');
      const values = list ? list.split(',') : [];
      const color = value => '#' + value;
      if (kind === 'f') out += `<rect width="30" height="20" fill="${color(values[0])}"/>`;
      else if (kind === 'h' || kind === 'v') {
        const weights = ratio ? ratio.split(',').map(Number) : values.map(() => 1);
        const total = weights.reduce((a, b) => a + b, 0);
        let at = 0;
        values.forEach((value, i) => {
          const size = weights[i] / total;
          out += kind === 'h' ? `<rect y="${(at * 20).toFixed(2)}" width="30" height="${(size * 20 + .05).toFixed(2)}" fill="${color(value)}"/>`
            : `<rect x="${(at * 30).toFixed(2)}" width="${(size * 30 + .05).toFixed(2)}" height="20" fill="${color(value)}"/>`;
          at += size;
        });
      } else if (kind === 'cross') out += `<path d="M13 0h4v20h-4zM0 8h30v4H0z" fill="${color(values[0])}"/>`;
      else if (kind === 'nordic') out += `<path d="M8 0h5v20H8zM0 7.5h30v5H0z" fill="${color(values[0])}"/>` + (values[1] ? `<path d="M9.5 0h2v20h-2zM0 9h30v2H0z" fill="${color(values[1])}"/>` : '');
      else if (kind === 'saltire') out += `<path d="M0 0 30 20M30 0 0 20" stroke="${color(values[0])}" stroke-width="3.4"/>`;
      else if (kind === 'disc') out += `<circle cx="${values[3] ? values[2] : 15}" cy="${values[3] || 10}" r="${values[1] || 3}" fill="${color(values[0])}"/>`;
      else if (kind === 'star') out += `<path d="${starPath(Number(values[2] || 15), Number(values[3] || 10), Number(values[1] || 3))}" fill="${color(values[0])}"/>`;
      else if (kind === 'canton') out += `<rect width="${30 * (values[1] || .4)}" height="${20 * (values[2] || .5)}" fill="${color(values[0])}"/>`;
      else if (kind === 'tri') out += `<path d="M0 0 15 10 0 20Z" fill="${color(values[0])}"/>`;
      else if (kind === 'rhombus') out += `<path d="M15 2.6 27 10 15 17.4 3 10Z" fill="${color(values[0])}"/>`;
      else if (kind === 'crescent') out += `<path d="M16.4 5.6A5 5 0 1 0 16.4 14.4 4.2 4.2 0 1 1 16.4 5.6Z" fill="${color(values[0])}"/>`;
      else if (kind === 'plus') out += `<path d="M13 4h4v4.5h4.5v3H17V16h-4v-4.5H8.5v-3H13z" fill="${color(values[0])}"${values[1] ? ` transform="translate(${values[1]} ${values[2]}) scale(${values[3] || 1}) translate(-15 -10)"` : ''}/>`;
      else if (kind === 'wedge') out += `<path d="M9 0h14v20Z" fill="${color(values[0])}"/>`;
      else if (kind === 'checker') out += '<path d="M12 6h6v6.5q0 2.5-3 3.5-3-1-3-3.5Z" fill="#fff"/><path d="M12 6h2v2h-2zM16 6h2v2h-2zM14 8h2v2h-2zM12 10h2v2h-2zM16 10h2v2h-2zM14 12h2v2h-2z" fill="#e00"/>';
    }
    return out;
  }
  const flagCache = {};
  const flag = (code, extra = '') => `<svg class="fc-flag ${extra}" viewBox="0 0 30 20" aria-hidden="true">${flagCache[code] ||= drawFlag(L.nations[code][1])}</svg>`;
  const globe = (extra = '') => `<svg class="fc-flag fc-globe ${extra}" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#dfe9ea"/><circle cx="15" cy="10" r="7.5" fill="#9cc4cf" stroke="#3f6377"/><path d="M7.5 10h15M15 2.5c-3.6 4-3.6 11 0 15M15 2.5c3.6 4 3.6 11 0 15" fill="none" stroke="#3f6377"/></svg>`;
  const ballIcon = (extra = '') => `<svg class="fc-flag fc-ball ${extra}" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#e9e6da"/><circle cx="15" cy="10" r="7.5" fill="#fff" stroke="#252921"/><path d="m15 6.6 3.2 2.3-1.2 3.8h-4l-1.2-3.8Z" fill="#252921"/></svg>`;
  const regionIcon = (code, extra) => code === 'ANY' ? ballIcon(extra) : code === 'WLD' ? globe(extra) : flag(code, extra);
  function kitFill(kit, collar = true) {
    const [pattern, a, b] = kit.split(' '), c1 = '#' + a, c2 = '#' + b;
    const fills = {
      s: collar ? `linear-gradient(180deg, ${c2} 0 8%, ${c1} 8%)` : c1,
      v: `repeating-linear-gradient(90deg, ${c1} 0 13%, ${c2} 13% 26%)`,
      h: `repeating-linear-gradient(180deg, ${c1} 0 12%, ${c2} 12% 24%)`,
      x: `linear-gradient(125deg, ${c1} 42%, ${c2} 42% 58%, ${c1} 58%)`,
      d: `linear-gradient(90deg, ${c1} 50%, ${c2} 50%)`,
      c: `linear-gradient(90deg, ${c1} 38%, ${c2} 38% 62%, ${c1} 62%)`,
      l: `linear-gradient(90deg, ${c2} 25%, ${c1} 25% 75%, ${c2} 75%)`,
      b: `linear-gradient(180deg, ${c1} 34%, ${c2} 34% 48%, ${c1} 48%)`
    };
    return fills[pattern] || c1;
  }
  function shirt(kit) {
    return `<span class="fc-shirt" aria-hidden="true"><i style="background:${kitFill(kit)}"></i></span>`;
  }
  const nationName = code => L.nations[code][0];
  const cardLabel = card => card.manager ? managerLabel(card) : `${card.name}${card.special ? `, ${L.eventById[card.special].name} special` : ''}, ${card.pos}, rated ${card.ovr}, ${nationName(card.nation)}, ${card.era}, ${card.club}, ${L.rarityInfo[card.rarity].name}${L.stylesOf(card).length ? ', play styles: ' + styleNames(card).join(', ') : ''}`;
  // Event emblems (24 × 24, drawn in the current colour).
  const eventPaths = {
    boot: '<path d="M3 17.5c3.2 0 5.6-1.2 6.6-4.4L11 5h6.5l-.7 6.6c2.4.9 5 2.2 5.4 4.4v2.4H3z"/><path d="M5 20.5h2M10 20.5h2M15 20.5h2" stroke="currentColor" stroke-width="1.6"/>',
    gloves: '<path d="M7 21v-9.5c-.9-.3-1.5-1.1-1.5-2.1V6.6a1.4 1.4 0 0 1 2.8 0v3.2h.6V4.2a1.4 1.4 0 0 1 2.8 0v5.6h.6V3.6a1.4 1.4 0 0 1 2.8 0v6.2h.6V5.4a1.4 1.4 0 0 1 2.8 0v8.4c0 4.2-2.2 7.2-5.6 7.2z"/>',
    kids: '<path d="m12 2 2.6 6.2 6.7.5-5.1 4.4 1.6 6.5L12 16l-5.8 3.6 1.6-6.5-5.1-4.4 6.7-.5z"/>',
    derby: '<path d="M12 2 4 5v6.5c0 5 3.4 8.8 8 10.5 4.6-1.7 8-5.5 8-10.5V5z" fill-opacity=".35"/><path d="M12 2v20c4.6-1.7 8-5.5 8-10.5V5z"/>',
    captains: '<path d="M3 8h18v8H3z" fill-opacity=".35"/><path d="M15.4 9.6a3.4 3.4 0 1 0 0 4.8" fill="none" stroke="currentColor" stroke-width="2"/>',
    fame: '<path d="m3 8 4.5 4 4.5-7 4.5 7L21 8l-2 11H5z"/><circle cx="12" cy="15" r="1.6" fill-opacity=".4"/>'
  };
  Object.assign(eventPaths, {
    kings: '<path d="M6 2h12v2c0 3.5-2.6 5.6-4.4 8 1.8 2.4 4.4 4.5 4.4 8v2H6v-2c0-3.5 2.6-5.6 4.4-8C8.6 9.6 6 7.5 6 4z"/><path d="M9 19.5c0-1.6 1.4-2.8 3-4.2 1.6 1.4 3 2.6 3 4.2z" fill="#ffffff" fill-opacity=".45"/>',
    playmakers: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.7"/>',
    wingers: '<path d="M13.5 2 5 13.5h5.5L9 22l9-12h-5.6z"/>',
    wall: '<path d="M3 5h8v4H3zM13 5h8v4h-8zM3 10.5h4v4H3zM9 10.5h6v4H9zM17 10.5h4v4h-4zM3 16h8v4H3zM13 16h8v4h-8z"/>',
    engines: '<circle cx="12" cy="12" r="6.2"/><path d="M10.6 2h2.8l.5 3h-3.8zM10.6 22h2.8l.5-3h-3.8zM2 10.6v2.8l3 .5v-3.8zM22 10.6v2.8l-3 .5v-3.8zM4.6 6.6l2-2 2.4 1.8-2.6 2.6zM19.4 17.4l-2 2-2.4-1.8 2.6-2.6zM6.6 19.4l-2-2 1.8-2.4 2.6 2.6zM17.4 4.6l2 2-1.8 2.4-2.6-2.6z"/><circle cx="12" cy="12" r="2.4" fill="#ffffff" fill-opacity=".45"/>',
    fullbacks: '<path d="M3 5l7 7-7 7zM12 5l7 7-7 7z"/>',
    samba: '<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2 7 7M17 17l2.8 2.8M4.2 19.8 7 17M17 7l2.8-2.8" stroke="currentColor" stroke-width="2"/>',
    tango: '<path d="M9 3v11.3A3.5 3.5 0 1 0 11 17V8h7V3z"/>',
    steel: '<path d="M3 6h14c0 3 2 4.5 4 5v2h-6l1 4h3v2H5v-2h3l1-4H8C5 13 3 10 3 6z"/>',
    catenaccio: '<path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z"/>',
    champagne: '<path d="M7 2h10l-1 7a4 4 0 0 1-3 3.8V19h3v2H8v-2h3v-6.2A4 4 0 0 1 8 9z"/><circle cx="19" cy="5" r="1.3"/><circle cx="20.5" cy="9" r="1"/><circle cx="4.5" cy="7" r="1.1"/>',
    albion: '<path d="M5 3h3v3h2V3h4v3h2V3h3v7l-2 2v9H7v-9l-2-2z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4z" fill="#ffffff" fill-opacity=".45"/>',
    tiki: '<path d="M5 18 12 5l7 13z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><circle cx="12" cy="5" r="3"/>',
    orange: '<path d="M11 11 4 4l2-2 7 7zM13 11l7-7 2 2-7 7zM13 13l7 7-2 2-7-7zM11 13l-7 7-2-2 7-7z"/><circle cx="12" cy="12" r="2.2"/>',
    navigators: '<path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"/>',
    garra: '<path d="M4 3c4 5 5 11 3 18l-2-.5C7 14 6 8.5 2.5 4zM10.5 3c4 5 5 11 3 18l-2-.5c2-6.5 1-12-2.5-16.5zM17 3c4 5 5 11 3 18l-2-.5c2-6.5 1-12-2.5-16.5z"/>',
    world: '<circle cx="12" cy="12" r="9" fill-opacity=".35"/><path d="M3 12h18M12 3c-4 4.5-4 13.5 0 18M12 3c4 4.5 4 13.5 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    retro: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#ffffff" stroke-opacity=".35"/><circle cx="12" cy="12" r="2.6" fill="#ffffff" fill-opacity=".45"/>',
    oneclub: '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>'
  });
  // The second wave of events.
  Object.assign(eventPaths, {
    numberten: '<path d="M8 2.5 3.5 4.8 1.5 10l3 1.4L6 9.6V21h12V9.6l1.5 1.8 3-1.4-2-5.2L16 2.5c-.6 1.4-2 2.3-4 2.3S8.6 3.9 8 2.5z"/><path d="M8.6 11.5h1.8V18H8.6z" fill="#ffffff" fill-opacity=".6"/><ellipse cx="14.4" cy="14.75" rx="1.9" ry="2.6" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="1.6"/>',
    africa: '<path d="M2 9.5C4.5 6.5 8 5 12 5s7.5 1.5 10 4.5c-2.6 1.4-5.6 2-8.6 2.1L13 21h-2l-.4-9.4C7.6 11.5 4.6 10.9 2 9.5z"/><path d="M2.5 21.5h19" stroke="currentColor" stroke-width="1.6"/>',
    asia: '<path d="M11 .8h2v2.4h-2zM11 20.8h2v2.4h-2z"/><path d="M7 3.5h10v1.8c2 1.6 3 3.9 3 6.7s-1 5.1-3 6.7v1.8H7v-1.8C5 17.1 4 14.8 4 12s1-5.1 3-6.7z"/><path d="M12 5.4c-1.5 1.6-2.3 3.8-2.3 6.6s.8 5 2.3 6.6c1.5-1.6 2.3-3.8 2.3-6.6S13.5 7 12 5.4z" fill="#ffffff" fill-opacity=".4"/>',
    nordic: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path transform="rotate(0 12 12)" d="M12 12V2.6M9.5 4.4 12 6.6l2.5-2.2"/><path transform="rotate(60 12 12)" d="M12 12V2.6M9.5 4.4 12 6.6l2.5-2.2"/><path transform="rotate(120 12 12)" d="M12 12V2.6M9.5 4.4 12 6.6l2.5-2.2"/><path transform="rotate(180 12 12)" d="M12 12V2.6M9.5 4.4 12 6.6l2.5-2.2"/><path transform="rotate(240 12 12)" d="M12 12V2.6M9.5 4.4 12 6.6l2.5-2.2"/><path transform="rotate(300 12 12)" d="M12 12V2.6M9.5 4.4 12 6.6l2.5-2.2"/></g>',
    celtic: '<circle cx="12" cy="7" r="4.2"/><circle cx="7" cy="12.6" r="4.2"/><circle cx="17" cy="12.6" r="4.2"/><path d="M12 12c0 4 1.2 7.4 3.6 10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    eastern: '<path d="m16.5 1.5 1.7 3.9 4.3.4-3.3 2.9 1 4.2-3.7-2.2-3.7 2.2 1-4.2-3.3-2.9 4.3-.4z"/><path d="M3 21.5 11.5 13M1.5 16.5 7.5 10.5M7.5 22.5l6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-opacity=".65"/>',
    americas: '<path d="M1 20.5 8.5 7.5l4 6.6 3-4.6 7.5 11z"/><path d="M8.5 7.5 6.6 10.8l1.9 1.1 1.9-1.1z" fill="#ffffff" fill-opacity=".55"/><circle cx="18.5" cy="5" r="2.6"/>',
    madrid: '<path d="m12 2.5 2 4.6 5 .4-3.8 3.3 1.2 4.9-4.4-2.6-4.4 2.6 1.2-4.9L5 7.5l5-.4z"/><path d="m5 14.5.9 2 2.1.2-1.6 1.4.5 2.1L5 19.1l-1.9 1.1.5-2.1L2 16.7l2.1-.2zM19 14.5l.9 2 2.1.2-1.6 1.4.5 2.1-1.9-1.1-1.9 1.1.5-2.1-1.6-1.4 2.1-.2z"/>',
    barca: '<path d="M12 2 4 5v6.5c0 5 3.4 8.8 8 10.5 4.6-1.7 8-5.5 8-10.5V5z" fill-opacity=".35"/><path d="M7 3.9v14c.9 1.1 1.9 2 3 2.8V2.8zM14 2.8v17.9c1.1-.8 2.1-1.7 3-2.8v-14z"/>',
    bayern: '<circle cx="12" cy="12" r="10" fill-opacity=".3"/><path d="m12 3.5 3.2 4.25L12 12 8.8 7.75zM6.4 8.5l3.2 4.25-3.2 4.25-3.2-4.25zM17.6 8.5l3.2 4.25L17.6 17l-3.2-4.25zM12 12l3.2 4.25L12 20.5l-3.2-4.25z"/>',
    milan: '<circle cx="12" cy="12" r="10" fill-opacity=".3"/><path d="M10 3.5h4V10h6.5v4H14v6.5h-4V14H3.5v-4H10z"/>',
    juve: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.8a9.2 9.2 0 0 1 0 18.4z"/><path d="M8.6 7.5h1.8v9H8.6z"/>',
    inter: '<path d="M16.5 4.5c-3-1.6-8.5-1-8.5 2.6 0 3.8 9 2.5 9 7.4 0 4-5 6.1-11 4.9" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="17.6" cy="4.6" r="2.4"/>',
    liverpool: '<path d="M5.5 1.5h13v8h-13z"/><path d="M7.5 3.5h2.2v1.6H7.5zM10.9 3.5h2.2v1.6h-2.2zM14.3 3.5h2.2v1.6h-2.2zM7.5 6h2.2v1.6H7.5zM10.9 6h2.2v1.6h-2.2zM14.3 6h2.2v1.6h-2.2z" fill="#ffffff" fill-opacity=".65"/><path d="M11 9.5h2v12h-2zM7.5 21h9v1.8h-9z"/><path d="M4 11 1.5 15.5M20 11l2.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".6"/>',
    united: '<path d="M11 10h2v12.5h-2z"/><path d="M4.5 1.5 6 3.2v3.6a6 6 0 0 0 12 0V3.2l1.5-1.7L21 3.2v3.6a9 9 0 0 1-18 0V3.2z"/><path d="m12 1 1.5 1.8V11h-3V2.8z"/>',
    ajax: '<path d="M12 3 1 8.5 12 14l11-5.5z"/><path d="M5.5 11v5c0 1.8 3 3.5 6.5 3.5s6.5-1.7 6.5-3.5v-5L12 14.3z" fill-opacity=".6"/><path d="M21 9v6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    eighties: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2.2" fill="#ffffff" fill-opacity=".6"/><circle cx="16" cy="11" r="2.2" fill="#ffffff" fill-opacity=".6"/><path d="M6.5 19 8 15.5h8l1.5 3.5z" fill="#ffffff" fill-opacity=".35"/>',
    nineties: '<path d="M3 3h15l3 3v15H3z"/><path d="M7 3h9v6H7z" fill="#ffffff" fill-opacity=".55"/><path d="M13 4h2v4h-2z"/><path d="M6 13h12v8H6z" fill="#ffffff" fill-opacity=".35"/>',
    millennium: '<path d="M7 1h10a1.5 1.5 0 0 1 1.5 1.5V11h-13V2.5A1.5 1.5 0 0 1 7 1zM5.5 12.5h13v9A1.5 1.5 0 0 1 17 23H7a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8 3h8v6H8zM8 15h2v1.5H8zM11 15h2v1.5h-2zM14 15h2v1.5h-2zM8 18h2v1.5H8zM11 18h2v1.5h-2zM14 18h2v1.5h-2z" fill="#ffffff" fill-opacity=".55"/>',
    modern: '<path d="M9.5 3 7.5 21M16.5 3l-2 18M3.5 8.5h18M2.5 15.5h18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    nextgen: '<path d="M11 22v-9h2v9z"/><path d="M12 13C12 7 8 4 2.5 4.5 2.5 10 6 13 12 13zM12 11c0-4.5 3-7 8.5-7 0 4.5-3 7-8.5 7z"/>',
    speed: '<circle cx="13.5" cy="13.5" r="8"/><path d="M11.5 1.5h4V4h-4z"/><path d="M13.5 8.5v5.2l3 2.1" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/><path d="M1 10h3M.5 14h2.5M1 18h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    magic: '<path d="M2.5 19.8 14.3 8l1.7 1.7L4.2 21.5z"/><path d="m17 1.5 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM21 10l.6 1.4 1.4.6-1.4.6L21 14l-.6-1.4-1.4-.6 1.4-.6zM8.5 2l.6 1.4 1.4.6-1.4.6L8.5 6l-.6-1.4-1.4-.6 1.4-.6z"/>',
    power: '<path d="M.8 10.5h2v3h-2zM21.2 10.5h2v3h-2zM2.8 7h3.4v10H2.8zM17.8 7h3.4v10h-3.4zM6.2 9h2v6h-2zM15.8 9h2v6h-2zM8.2 11h7.6v2H8.2z"/>',
    globetrotters: '<path d="M21.5 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5l-2-1.5v-5.5z"/>',
    // The third wave: a globe-topped cup, a big-eared cup, a rhombus and
    // band, a chef's hat, and a compass.
    worldcup: '<circle cx="12" cy="6.5" r="4.8"/><path d="M9.3 4.6c1.8 1 3.6 1 5.4 0M7.9 7.6c2.7 1.3 5.5 1.3 8.2 0" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.2"/><path d="M7.6 10c1.2 1.5 2.7 2.2 4.4 2.2s3.2-.7 4.4-2.2c-.6 3.6-2 5.6-2 9h-4.8c0-3.4-1.4-5.4-2-9z"/><path d="M7.3 19.8h9.4l.9 2.7H6.4z"/>',
    europe: '<path d="M8.5 2.5h7v7c0 2.6-1.6 4.5-3.5 4.5s-3.5-1.9-3.5-4.5z"/><path d="M8.6 4C3.5 2.6 2.4 9.4 6 11.8c1.1.8 2.3 1 3.3.8M15.4 4c5.1-1.4 6.2 5.4 2.6 7.8-1.1.8-2.3 1-3.3.8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 13.8h2v4.2h-2zM7.5 18h9l1 4h-11z"/><path d="m12 4.4.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="#ffffff" fill-opacity=".7"/>',
    brasileirao: '<path d="M12 2 23 12 12 22 1 12z"/><circle cx="12" cy="12" r="5" fill="#ffffff" fill-opacity=".55"/><path d="M7.2 11.3c3.2-1.2 6.5-.9 9.6.9" fill="none" stroke="currentColor" stroke-width="1.4"/>',
    chefs: '<path d="M6 13.5C2.8 13 1.8 10.4 2.8 8.4s3.6-3 5.4-1.8C8.8 4.2 10.3 3 12 3s3.2 1.2 3.8 3.6c1.8-1.2 4.4-.2 5.4 1.8s0 4.6-3.2 5.1z"/><path d="M6.5 15h11v5.6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z"/><path d="M9.6 15.5v5.5M14.4 15.5v5.5" stroke="#ffffff" stroke-opacity=".5" stroke-width="1.3"/>',
    beyond: '<circle cx="12" cy="12" r="10.5" fill-opacity=".3"/><path d="m12 1.8 2.6 10.2L12 22.2 9.4 12z"/><path d="m1.8 12 10.2-2.6L22.2 12 12 14.6z" fill-opacity=".65"/><circle cx="12" cy="12" r="1.6" fill="#ffffff" fill-opacity=".8"/>',
    // The fourth wave: a goat's head, a golden ball, a wall and a curling
    // shot, a top hat and wand, a shooting star, a rose, a sun, a laurel
    // wreath, an oak leaf, and an iron tower.
    goats: '<path d="M8.2 8.6C6.2 6.4 4.6 4 5.2 1.6c2 1.2 3.8 3.6 5 6.6zM15.8 8.6c2-2.2 3.6-4.6 3-7-2 1.2-3.8 3.6-5 6.6z"/><path d="M7.8 9.4 2.4 10.6c1.4 1.8 3.6 2.2 5.6 1.6zM16.2 9.4l5.4 1.2c-1.4 1.8-3.6 2.2-5.6 1.6z" fill-opacity=".7"/><path d="M7.9 8.4h8.2l-.8 7.8c-.3 2.4-1.6 3.9-3.3 3.9s-3-1.5-3.3-3.9z"/><path d="M10.6 19.4h2.8L12 23.2z"/><circle cx="10.2" cy="12.2" r=".95" fill="#ffffff" fill-opacity=".85"/><circle cx="13.8" cy="12.2" r=".95" fill="#ffffff" fill-opacity=".85"/>',
    ballon: '<circle cx="11.5" cy="13" r="8.8"/><path d="m11.5 8.6 3.4 2.5-1.3 4H9.4l-1.3-4z" fill="#ffffff" fill-opacity=".6"/><path d="M11.5 8.6V4.4M14.9 11.1l4-1.3M13.6 15.1l2.5 3.5M9.4 15.1l-2.5 3.5M8.1 11.1l-4-1.3" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.2"/><path d="m20.5.6.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    freekick: '<circle cx="5" cy="12.6" r="1.7"/><circle cx="9.6" cy="12.6" r="1.7"/><circle cx="14.2" cy="12.6" r="1.7"/><path d="M3 22.5v-5.6a2 2 0 0 1 4 0v5.6zM7.6 22.5v-5.6a2 2 0 0 1 4 0v5.6zM12.2 22.5v-5.6a2 2 0 0 1 4 0v5.6z"/><path d="M2.6 8.6C6.6 2.4 14.6 1.4 19 6.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="1.6 1.6"/><circle cx="20" cy="9.6" r="2.7"/>',
    magicians: '<path d="M1.5 16h14v2.3h-14z"/><path d="m3.8 16 1-10.5h7.4l1 10.5z"/><path d="M4.4 12.8h8.2v1.7H4.4z" fill="#ffffff" fill-opacity=".5"/><path d="m14 22.4 5.4-9.6 1.5.8-5.4 9.6z"/><path d="m20.5 4.8.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9zM16.4 1l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/>',
    stars: '<path transform="translate(7 -.6) scale(.68)" d="m12 2 2.6 6.2 6.7.5-5.1 4.4 1.6 6.5L12 16l-5.8 3.6 1.6-6.5-5.1-4.4 6.7-.5z"/><path d="M2 21.5 10 13.5M2 16.6l5.2-5.2M6.9 22.4l5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    premier: '<path d="M12 2.6c2.2 0 4 1.3 4.6 3.2 2 .2 3.6 1.9 3.6 4 0 3.6-3.7 6.3-8.2 6.3s-8.2-2.7-8.2-6.3c0-2.1 1.6-3.8 3.6-4C8 3.9 9.8 2.6 12 2.6z"/><path d="M8.4 9.4c1.3 2 5.9 2 7.2 0M12 5.8c-1.8.6-2.6 2-2.4 3.4M12 5.8c1.8.6 2.6 2 2.4 3.4" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="1.2"/><path d="M11.2 16h1.6v7h-1.6z"/><path d="M12 20.2c-2.6.6-4.8-.2-5.8-2.2 2.6-.6 4.8.2 5.8 2.2zM12 19.2c2.6.6 4.8-.2 5.8-2.2-2.6-.6-4.8.2-5.8 2.2z" fill-opacity=".75"/>',
    laliga: '<circle cx="12" cy="12" r="5.2"/><path d="M11 .8h2v4.3h-2zM11 18.9h2v4.3h-2zM.8 11h4.3v2H.8zM18.9 11h4.3v2h-4.3z"/><path transform="rotate(45 12 12)" d="M11 1.6h2v3.6h-2zM11 18.8h2v3.6h-2zM1.6 11h3.6v2H1.6zM18.8 11h3.6v2h-3.6z" fill-opacity=".65"/>',
    seriea: '<path d="M10.8 21.6C5.6 20 3.2 15 4.2 8.6M13.2 21.6c5.2-1.6 7.6-6.6 6.6-13" fill="none" stroke="currentColor" stroke-width="1.4"/><ellipse cx="3.4" cy="7.4" rx="1.2" ry="2.6" transform="rotate(-8 3.4 7.4)"/><ellipse cx="3.7" cy="12.2" rx="1.2" ry="2.6" transform="rotate(-28 3.7 12.2)"/><ellipse cx="5.6" cy="16.4" rx="1.2" ry="2.6" transform="rotate(-48 5.6 16.4)"/><ellipse cx="9" cy="19.6" rx="1.2" ry="2.6" transform="rotate(-68 9 19.6)"/><ellipse cx="20.6" cy="7.4" rx="1.2" ry="2.6" transform="rotate(8 20.6 7.4)"/><ellipse cx="20.3" cy="12.2" rx="1.2" ry="2.6" transform="rotate(28 20.3 12.2)"/><ellipse cx="18.4" cy="16.4" rx="1.2" ry="2.6" transform="rotate(48 18.4 16.4)"/><ellipse cx="15" cy="19.6" rx="1.2" ry="2.6" transform="rotate(68 15 19.6)"/><path d="m12 6.4 1.2 2.7 2.9.3-2.2 1.9.7 2.9-2.6-1.5-2.6 1.5.7-2.9-2.2-1.9 2.9-.3z" fill-opacity=".8"/>',
    bundesliga: '<path d="M12 1.6c1.6 1.3 2.2 2.8 1.6 4.3 1.6-.6 3 .1 3.4 1.6-1.2.4-1.8 1.3-1.6 2.4 1.6-.5 3 .3 3.3 1.8-1.4.4-2.2 1.3-2 2.6 1.3.1 2 .9 2 2-2.4.8-4.8.3-6.6-1.2L12 22.4l-.1-6.4c-1.8 1.5-4.2 2-6.6 1.2 0-1.1.7-1.9 2-2-.2-1.3-.6-2.2-2-2.6.3-1.5 1.7-2.3 3.3-1.8.2-1.1-.4-2-1.6-2.4.4-1.5 1.8-2.2 3.4-1.6C9.8 4.4 10.4 2.9 12 1.6z"/><path d="M12 5v16M12 10.5l2.6-1.8M12 10.5 9.4 8.7M12 14.2l3-1.8M12 14.2l-3-1.8" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="1.1"/>',
    ligue1: '<path d="m12 .8 1 5.2h-2z"/><path d="M10.2 6h3.6v1.3h-3.6zM8.6 12.3h6.8v1.5H8.6z"/><path d="M10.6 7.3h2.8l1 5h-4.8zM9.2 13.8h5.6l4 8.6h-3.4c-.6-2.6-1.8-4-3.4-4s-2.8 1.4-3.4 4H5.2z"/><path d="M5 22.4h14v.8H5z" fill-opacity=".6"/>'
  });
  // The fifth wave: a ball with two curling arrows, a ball over rising
  // chevrons, a crosshair, two facing shields, a bridge with two towers, a
  // clock face, a worker bee, a stadium bowl with floodlights, a stepped
  // terrace, and three towers.
  Object.assign(eventPaths, {
    tricksters: '<circle cx="12" cy="12" r="4.4"/><path d="M3.2 10.4C4 5.6 8.6 2.6 13.6 3.4M20.8 13.6c-.8 4.8-5.4 7.8-10.4 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="m13 .9 4 2.7-4.2 2.3zM11 23.1l-4-2.7 4.2-2.3z"/>',
    aerial: '<circle cx="12" cy="4.6" r="3.4"/><path d="m12 9.6 9 7.2-2.2 2.6L12 14l-6.8 5.4L3 16.8z"/><path d="m12 15.6 7 5.6-1.6 1.9-5.4-4.3-5.4 4.3L5 21.2z" fill-opacity=".6"/>',
    snipers: '<path fill-rule="evenodd" d="M12 2.6a9.4 9.4 0 1 1 0 18.8 9.4 9.4 0 0 1 0-18.8zm0 2.2a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4z"/><path d="M11 .6h2v6h-2zM11 17.4h2v6h-2zM.6 11h6v2h-6zM17.4 11h6v2h-6z"/><circle cx="12" cy="12" r="2"/>',
    clasico: '<path d="M1.8 4.6 10.6 3v9.4c0 4.6-3.4 7.6-4.4 8.6-1-1-4.4-4-4.4-8.6z"/><path d="M22.2 4.6 13.4 3v9.4c0 4.6 3.4 7.6 4.4 8.6 1-1 4.4-4 4.4-8.6z" fill-opacity=".6"/><path d="m12 18.6 1.2 2.2L12 23l-1.2-2.2z"/>',
    chelsea: '<path d="M3 5.2 6 2l3 3.2v3.4H3zM15 5.2 18 2l3 3.2v3.4h-6z"/><path d="M1 8.6h22V11H1zM2 11h2.4v10H2zM19.6 11H22v10h-2.4z"/><path d="M4.4 11h15.2v3.4c-2.2-1.8-4.8-2.6-7.6-2.6s-5.4.8-7.6 2.6z" fill-opacity=".7"/><path d="M1 21h22v1.6H1z" fill-opacity=".5"/>',
    arsenal: '<path fill-rule="evenodd" d="M12 1.6a10.4 10.4 0 1 1 0 20.8 10.4 10.4 0 0 1 0-20.8zm0 2.4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"/><path d="M11 5.6h2V12h-2zM11.3 12.9l4.6 2.8 1-1.7-4.6-2.8z"/><circle cx="12" cy="12" r="1.6"/>',
    city: '<ellipse cx="7.4" cy="8" rx="4.6" ry="3.2" transform="rotate(-30 7.4 8)" fill-opacity=".55"/><ellipse cx="16.6" cy="8" rx="4.6" ry="3.2" transform="rotate(30 16.6 8)" fill-opacity=".55"/><ellipse cx="12" cy="15" rx="5" ry="6.6"/><path d="M7.2 13h9.6v1.8H7.2zM7.4 16.6h9.2v1.8H7.4z" fill="#ffffff" fill-opacity=".5"/><circle cx="12" cy="7.2" r="2.6"/><path d="M12 21.6 11 23.4h2z"/>',
    psg: '<path d="M2.6 1h2.6v1.8H2.6zM18.8 1h2.6v1.8h-2.6zM3.4 2.8h1v5h-1zM19.6 2.8h1v5h-1z"/><path d="M12 6C5.9 6 1 9.2 1 13.2v2.6C1 19.6 5.9 22.6 12 22.6s11-3 11-6.8v-2.6C23 9.2 18.1 6 12 6z"/><ellipse cx="12" cy="13" rx="7.6" ry="4.4" fill="#ffffff" fill-opacity=".4"/><path d="M12 8.6v8.8M4.4 13h15.2" stroke="#ffffff" stroke-opacity=".55" stroke-width="1"/>',
    dortmund: '<path d="M1 22.4h22V19H1zM3 18h18v-3.4H3zM5 13.6h14v-3.4H5zM7 9.2h10V5.8H7z"/><circle cx="9" cy="3.8" r="1.3"/><circle cx="12" cy="3.8" r="1.3"/><circle cx="15" cy="3.8" r="1.3"/>',
    giants: '<path d="M1.6 11h5.6v11.4H1.6zM1.6 9.2h1.6V11H1.6zM3.6 9.2h1.6V11H3.6zM5.6 9.2h1.6V11H5.6zM16.8 11h5.6v11.4h-5.6zM16.8 9.2h1.6V11h-1.6zM18.8 9.2h1.6V11h-1.6zM20.8 9.2h1.6V11h-1.6z" fill-opacity=".7"/><path d="M8.6 6h6.8v16.4H8.6zM8.6 4.2h1.6V6H8.6zM11.2 4.2h1.6V6h-1.6zM13.8 4.2h1.6V6h-1.6z"/><path d="M10.6 22.4v-3.6a1.4 1.4 0 0 1 2.8 0v3.6z" fill="#ffffff" fill-opacity=".5"/>'
  });
  // The sixth wave: a fox's head, a stopwatch, an anvil, a corner flag with
  // a curling cross, a goal with the ball on the spot, a magnet holding a
  // ball, a riding spur, a striped mattress, an amphitheatre, a split ball, a
  // smoking volcano, and a windmill.
  Object.assign(eventPaths, {
    poachers: '<path d="M3.2 2.6 8.8 8h6.4l5.6-5.4-.8 9.4c-.6 5-4 9-7.8 10.4C8.4 21 5 17 4.4 12z"/><path d="M7.6 14.4c1.4 1.6 2.8 2.4 4.4 2.4s3-.8 4.4-2.4L12 21.2z" fill="#ffffff" fill-opacity=".5"/><circle cx="9" cy="11.6" r="1.1" fill="#ffffff" fill-opacity=".85"/><circle cx="15" cy="11.6" r="1.1" fill="#ffffff" fill-opacity=".85"/><circle cx="12" cy="19" r="1.2"/>',
    clutch: '<path d="M9.6 1h4.8v2.2H9.6zM11.1 3h1.8v2h-1.8zM18.9 4.3l1.8 1.8-1.5 1.5-1.8-1.8z"/><circle cx="12" cy="14" r="9"/><circle cx="12" cy="14" r="6.6" fill="#ffffff" fill-opacity=".35"/><path d="M12 14V8.6M12 14l-3 2.2" stroke="#ffffff" stroke-opacity=".9" stroke-width="1.7" stroke-linecap="round"/>',
    enforcers: '<path d="M1.6 5.4h15.2c.2 2.2 2 3.6 5.6 3.8v2c-3.8.4-6.4 1.8-7.4 4H8.6c-1-2.2-3-3.6-7-4z"/><path d="M8.4 15.2h7.2v3H8.4z" fill-opacity=".8"/><path d="M5 18.2h14v3.6H5z"/><path d="M3.4 7.2h11.4" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.1"/>',
    crossers: '<path d="M2 2.6h1.7v20.2H2z"/><path d="M3.7 2.6 10 5.2 3.7 7.8z"/><path d="M6.4 20.4C9 11.4 13.6 6.4 18 5.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-dasharray="1.7 1.7"/><circle cx="20.2" cy="5.4" r="2.8"/>',
    penalties: '<path d="M1.4 2.6h21.2v10.2h-2V4.6H3.4v8.2h-2z"/><path d="M3.4 7.4h17.2M3.4 10.2h17.2M7.7 4.6v8.2M12 4.6v8.2M16.3 4.6v8.2" stroke="currentColor" stroke-opacity=".45" stroke-width=".9"/><circle cx="12" cy="18.4" r="3.4"/><path d="M5.6 22.4h12.8v1.2H5.6z" fill-opacity=".5"/>',
    ballwinners: '<path d="M2.4 9.6h5.2v3.2a4.4 4.4 0 0 0 8.8 0V9.6h5.2v3.2a9.6 9.6 0 0 1-19.2 0z"/><path d="M2.4 9.6h5.2v3H2.4zM16.4 9.6h5.2v3h-5.2z" fill="#ffffff" fill-opacity=".5"/><circle cx="12" cy="5.2" r="3.6"/><path d="M5.2 2.6 7 4.4M18.8 2.6 17 4.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    spurs: '<path d="M1.4 7.4c0-1 .8-1.8 1.8-1.8h6.4c3 0 5.2 2.2 5.6 5h-2.5c-.4-1.4-1.6-2.5-3.1-2.5H3.9v7.8h5.7c1.5 0 2.7-1.1 3.1-2.5h2.5c-.4 2.8-2.6 5-5.6 5H3.2c-1 0-1.8-.8-1.8-1.8z"/><path d="M15 11.2h2.6v1.6H15z"/><circle cx="19.6" cy="12" r="1.9"/><path d="M19 7.4h1.2v9.2H19zM15 11.4h9.2v1.2H15z" fill-opacity=".8"/><path transform="rotate(45 19.6 12)" d="M19 8.4h1.2v7.2H19zM16 11.4h7.2v1.2H16z" fill-opacity=".6"/>',
    atletico: '<rect x="1.4" y="5.4" width="21.2" height="12.4" rx="2.6"/><path d="M5.4 5.4h2.6v12.4H5.4zM10.7 5.4h2.6v12.4h-2.6zM16 5.4h2.6v12.4H16z" fill="#ffffff" fill-opacity=".5"/><path d="M3 19.2h18v1.6H3z" fill-opacity=".5"/>',
    rome: '<path d="M1.4 21V8.2C4.8 6.2 8.4 5.2 12 5.2s7.2 1 10.6 3V21z"/><path d="M3.4 13v-2.2a1 1 0 0 1 2 0V13zM7.2 13v-2.6a1 1 0 0 1 2 0V13zM11 13v-2.8a1 1 0 0 1 2 0V13zM14.8 13v-2.6a1 1 0 0 1 2 0V13zM18.6 13v-2.2a1 1 0 0 1 2 0V13zM3.4 19.4v-3.2a1 1 0 0 1 2 0v3.2zM7.2 19.4v-3.2a1 1 0 0 1 2 0v3.2zM11 19.4v-3.2a1 1 0 0 1 2 0v3.2zM14.8 19.4v-3.2a1 1 0 0 1 2 0v3.2zM18.6 19.4v-3.2a1 1 0 0 1 2 0v3.2z" fill="#ffffff" fill-opacity=".55"/><path d="M1.4 14.2h21.2" stroke="#ffffff" stroke-opacity=".4" stroke-width=".9"/>',
    superclasico: '<path d="M12 1.6a10.4 10.4 0 0 0 0 20.8z"/><path d="M12 1.6a10.4 10.4 0 0 1 0 20.8z" fill-opacity=".45"/><path d="M1.9 10H12v4H1.9z" fill="#ffffff" fill-opacity=".6"/><path d="M12 15.6 18.2 3.8c.8.5 1.5 1.1 2.1 1.8L12 20.4z"/>',
    napoli: '<path d="M.8 22.4 8.2 10h7.6l7.4 12.4z"/><path d="M8.2 10h7.6l-1.5 2.4c-1.5-.9-3.1-.9-4.6 0z" fill="#ffffff" fill-opacity=".5"/><circle cx="10.6" cy="6.8" r="2"/><circle cx="13.8" cy="4.8" r="2.4" fill-opacity=".75"/><circle cx="17.6" cy="3" r="1.8" fill-opacity=".55"/>',
    eredivisie: '<path d="M9.6 10.6h4.8l2.2 12H7.4z"/><path d="M11 22.6v-3a1 1 0 0 1 2 0v3z" fill="#ffffff" fill-opacity=".55"/><g transform="rotate(40 12 8.6)"><path d="M11.3.4h1.4v16.4h-1.4zM3.8 7.9h16.4v1.4H3.8z"/><path d="M12.7 1.2h2.8v5.4h-2.8zM14 9.3h5.4v2.8H14zM8.5 10.6h2.8V16H8.5zM4.6 5.1H10v2.8H4.6z" fill-opacity=".7"/></g><circle cx="12" cy="8.6" r="1.6"/>'
  });
  // The seventh wave: three cups, a flag with a star, a crowned shield, two
  // medals, an empty crown, a sunset, a flag on a summit, a keeper's glove
  // rushing out, a box above a box, an eye, a fir tree, and a slingshot.
  Object.assign(eventPaths, {
    treble: '<path d="M8 2h8v6c0 3-1.8 5.2-4 5.2S8 11 8 8z"/><path d="M8 3.6H5.8c0 2.6 1 4 2.6 4.4M16 3.6h2.2c0 2.6-1 4-2.6 4.4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M11.1 13h1.8v4.2h-1.8zM9 17.2h6v2H9z"/><path d="M1.4 10h4.6v3c0 1.8-1 3-2.3 3s-2.3-1.2-2.3-3zM3.1 16h1.2v2.4H3.1zM1.9 18.4h3.6v1.4H1.9zM18 10h4.6v3c0 1.8-1 3-2.3 3S18 14.8 18 13zM19.7 16h1.2v2.4h-1.2zM18.5 18.4h3.6v1.4h-3.6z" fill-opacity=".7"/><path d="M1 21.4h22v1.2H1z" fill-opacity=".5"/>',
    heroes: '<path d="M3 1.6h1.8v21H3zM1.4 21.4h5V23h-5z"/><path d="M4.8 2.8c3-1.4 5.6 1.4 8.6 0s5.4-.8 7.6.4v9.4c-2.2-1.2-4.6-1.8-7.6-.4s-5.6-1.4-8.6 0z"/><path d="m12.8 4.4.9 2 2.2.2-1.7 1.4.5 2.1-1.9-1.1-1.9 1.1.5-2.1-1.7-1.4 2.2-.2z" fill="#ffffff" fill-opacity=".85"/>',
    icons: '<path d="M5.4 7.6 4.6 2.4l3.6 2.6L12 1l3.8 4 3.6-2.6-.8 5.2z"/><path d="M4.4 9h15.2v5.4c0 4.4-3.6 7.4-7.6 8.8-4-1.4-7.6-4.4-7.6-8.8z"/><path d="M10.6 10.6h2.8v10.2l-1.4.6-1.4-.6z" fill="#ffffff" fill-opacity=".45"/>',
    doubles: '<path d="M5.8 1.4h4v6.6l-2-1.2-2 1.2zM14.2 1.4h4v6.6l-2-1.2-2 1.2z" fill-opacity=".75"/><circle cx="16.2" cy="14.4" r="5.6" fill-opacity=".65"/><circle cx="7.8" cy="14.4" r="5.6"/><path d="M2.2 14.4h11.2M7.8 8.8c-2 1.8-2 9.4 0 11.2M7.8 8.8c2 1.8 2 9.4 0 11.2" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width=".9"/><path d="m16.2 11.6.8 1.8 2 .2-1.5 1.3.4 2-1.7-1-1.7 1 .4-2-1.5-1.3 2-.2z" fill="#ffffff" fill-opacity=".85"/>',
    uncrowned: '<path d="M3 18 1.8 6.6l5.6 4.4L12 3.6l4.6 7.4 5.6-4.4L21 18z" fill-opacity=".25" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M3.4 19.8h17.2v2.4H3.4z"/><circle cx="12" cy="13.6" r="1.6"/>',
    lastdance: '<path d="M4.4 15.6a7.6 7.6 0 0 1 15.2 0z"/><path d="M12 2.6v3.2M4.6 5.8l2.2 2.2M19.4 5.8l-2.2 2.2M1.4 12.6h3M19.6 12.6h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M1 17.2h22v1.6H1z"/><path d="M4 20.2h16v1.4H4zM8 22.8h8v1H8z" fill-opacity=".6"/>',
    leaders: '<path d="M1 22.4 9.6 8.8l3.4 5 2.2-3 7.8 11.6z"/><path d="m9.6 8.8 2.4 3.6-1.4-.6-1 1.2-1.2-1.4-1.2.6z" fill="#ffffff" fill-opacity=".6"/><path d="M9 1.4h1.2v7.6H9z"/><path d="m10.2 1.6 5.6 1.9-5.6 2z" fill-opacity=".75"/>',
    sweepers: '<path d="M10 22.6c-3 0-5-2.2-5.4-5L3 13.2a1.5 1.5 0 0 1 2.6-1.4L7.6 14V5.4a1.4 1.4 0 0 1 2.8 0v6V3.6a1.4 1.4 0 0 1 2.8 0v7.8V4.4a1.4 1.4 0 0 1 2.8 0v7.2V6.6a1.4 1.4 0 0 1 2.8 0v9.6c0 3.8-2.6 6.4-6 6.4z"/><path d="M5.6 18.2h9.6" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.2"/><path d="M20.6 9h2.6M20.6 12.6h2.6M20.6 16.2h2.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    boxtobox: '<path fill-rule="evenodd" d="M3.4 1h17.2v5.6H3.4zm1.8 1.8v2h13.6v-2zM3.4 17.4h17.2V23H3.4zm1.8 1.8v2h13.6v-2z"/><path d="M11.2 9.8h1.6v4.4h-1.6zM12 7.4l3.2 3.2H8.8zM12 16.6l3.2-3.2H8.8z"/>',
    readers: '<path d="M12 5C6.6 5 2.6 8.6 1 12c1.6 3.4 5.6 7 11 7s9.4-3.6 11-7c-1.6-3.4-5.6-7-11-7z"/><circle cx="12" cy="12" r="4.6" fill="#ffffff" fill-opacity=".5"/><circle cx="12" cy="12" r="2.2"/><circle cx="13.2" cy="10.8" r=".8" fill="#ffffff" fill-opacity=".9"/>',
    evergreens: '<path d="M12 1 6.4 8h3L5 13.4h3.4L3.6 19.6h16.8l-4.8-6.2H19L14.6 8h3z"/><path d="M10.8 19.6h2.4v3.6h-2.4z" fill-opacity=".7"/><path d="M8.6 12.2h3.2M10.4 17.6h4.4" stroke="#ffffff" stroke-opacity=".4" stroke-width="1"/>',
    giantkillers: '<path d="M7.8 13.4 3.4 4.2a1.5 1.5 0 0 1 2.7-1.3L9 9l2.9-6.1a1.5 1.5 0 0 1 2.7 1.3l-4.4 9.2v8.6a1.2 1.2 0 0 1-2.4 0z"/><path d="M4.8 4.2C6 7.6 7.4 8.4 9 8.4s3-.8 4.2-4.2" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="1.2"/><circle cx="19.4" cy="5.4" r="2.6"/><path d="m15 10.2 1.8-1.4M16.6 12l1.6-1.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>'
  });
  // The eighth wave: eight nations and six eras.
  Object.assign(eventPaths, {
    belgium: '<path d="M6.4 3h11.2L22 9 12 21.4 2 9z"/><path d="M2.4 9h19.2M8.6 3 7 9l5 12M15.4 3 17 9l-5 12M7 9l5-6 5 6" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="1" stroke-linejoin="round"/>',
    croatia: '<path d="M3.4 1.6h17.2v9.6c0 5.8-3.8 9.6-8.6 11.2-4.8-1.6-8.6-5.4-8.6-11.2z" fill-opacity=".3"/><path d="M3.4 1.6h4.3v4.3H3.4zM12 1.6h4.3v4.3H12zM7.7 5.9H12v4.3H7.7zM16.3 5.9h4.3v4.3h-4.3zM3.4 10.2h4.3v4.3H4.3c-.6-1.2-.9-2.3-.9-3.3zM12 10.2h4.3v4.3H12zM7.7 14.5H12v7.6c-1.6-.7-3-1.6-4.3-2.8zM16.3 14.5h3.4c-.8 1.6-2 2.9-3.4 3.9z"/>',
    denmark: '<path d="M4.6 10.4h4.4v11.8H4.6zM9.8 10.4h4.4v11.8H9.8zM15 10.4h4.4v11.8H15z"/><path d="M4 14.4h16v1.8H4z" fill="#ffffff" fill-opacity=".5"/><path d="M12 10.4c0-3 1.4-4.8 4.2-5.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="m18.6.8.9 2.5 2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9z"/>',
    scotland: '<path d="M6.8 9.6 5.6 3.4l2.6 3.2L9 1.8l1.7 4.4L12 1l1.3 5.2L15 1.8l.8 4.8 2.6-3.2-1.2 6.2z"/><path d="M6.6 9.6h10.8c0 3.2-2.4 5.6-5.4 5.6s-5.4-2.4-5.4-5.6z" fill-opacity=".8"/><path d="m8.4 10.6 5.2 3.6M11.6 10.4l4 2.6M10.2 14l5-3.4M7.8 12.4l3.8-2.2" stroke="#ffffff" stroke-opacity=".45" stroke-width=".8"/><path d="M11.2 15h1.6v8h-1.6z"/><path d="M11.4 19.4c-2-2.8-5-3.6-8-2.8 1.8 2.6 4.8 3.8 8 2.8zM12.6 19.4c2-2.8 5-3.6 8-2.8-1.8 2.6-4.8 3.8-8 2.8z" fill-opacity=".7"/>',
    poland: '<path d="M12 2.6a2 2 0 0 1 2 2v3.2l9-3.4-1.6 3 1.4.4-2.6 2.6 1 .6-4.4 2.4-2.6.6v2.2l3 3.8h-2.8L12 17.2l-2.4 2.8H6.8l3-3.8V14l-2.6-.6-4.4-2.4 1-.6-2.6-2.6 1.4-.4-1.6-3 9 3.4V4.6a2 2 0 0 1 2-2z"/><path d="m14 3.8 2 .9-2 .7z"/><circle cx="12.6" cy="4.4" r=".6" fill="#ffffff" fill-opacity=".85"/>',
    yugoslavia: '<path d="M1 21.4 8.2 8.6l3.4 5.4 3.2-4.4 8.2 11.8z"/><path d="m8.2 8.6 2.2 3.8-1.2-.6-1 1-1-1-1.2.6zM14.8 9.6l1.8 2.6-1-.4-.8.8-.8-.8-.8.2z" fill="#ffffff" fill-opacity=".6"/><circle cx="18" cy="4.6" r="3.2" fill-opacity=".8"/><path d="m18 3.3 1.3.9-.5 1.5h-1.6l-.5-1.5z" fill="#ffffff" fill-opacity=".7"/>',
    soviet: '<path d="M12 1c3 2.4 4.4 6 4.4 10.4V17H7.6v-5.6C7.6 7 9 3.4 12 1z"/><circle cx="12" cy="8.4" r="2" fill="#ffffff" fill-opacity=".6"/><path d="M7.6 12.2 4 16v4l3.6-2.2zM16.4 12.2 20 16v4l-3.6-2.2z" fill-opacity=".75"/><path d="M9.6 17.8h4.8l-.8 3.2-1.6 2.6-1.6-2.6z" fill-opacity=".6"/>',
    czech: '<path d="M6.6 20.2h11.8v2.4H6.6z"/><path d="M8 19.4h8.8c-.6-3.4-.8-6.4.4-9.6 1-2.8.2-5.8-2.6-7.2-1.4-.7-3-.8-4.2-.4l-.8-1.4-1.1 2.1C6.8 4.2 5.4 6.6 4.8 9.4l-.5 2.2c-.2 1 .6 1.8 1.6 1.6l1.8-.4c1-.2 2-.8 2.6-1.6l1.2-.2c-.2 2.6-1.6 4.4-2.6 5.8-.5.7-.8 1.6-.9 2.6z"/><circle cx="9.4" cy="6.6" r=".9" fill="#ffffff" fill-opacity=".85"/>',
    fifties: '<path d="M8.2 1.6 12 5.6l3.8-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M2.4 6.2h19.2v13.6H2.4z"/><rect x="4.2" y="8" width="11.6" height="10" rx="2.2" fill="#ffffff" fill-opacity=".35"/><circle cx="18.6" cy="10.4" r="1.3" fill="#ffffff" fill-opacity=".6"/><circle cx="18.6" cy="14.8" r="1.3" fill="#ffffff" fill-opacity=".6"/><path d="M4.6 19.8h2.2l-.8 2.8H4.6zM17.2 19.8h2.2v2.8H18z"/>',
    sixties: '<circle cx="12" cy="12" r="11"/><circle cx="12" cy="12" r="7.4" fill="#ffffff" fill-opacity=".6"/><circle cx="12" cy="12" r="4"/>',
    seventies: '<ellipse cx="12" cy="5.4" rx="2.6" ry="4.4"/><ellipse cx="12" cy="5.4" rx="2.6" ry="4.4" transform="rotate(45 12 12)"/><ellipse cx="12" cy="5.4" rx="2.6" ry="4.4" transform="rotate(90 12 12)"/><ellipse cx="12" cy="5.4" rx="2.6" ry="4.4" transform="rotate(135 12 12)"/><ellipse cx="12" cy="5.4" rx="2.6" ry="4.4" transform="rotate(180 12 12)"/><ellipse cx="12" cy="5.4" rx="2.6" ry="4.4" transform="rotate(225 12 12)"/><ellipse cx="12" cy="5.4" rx="2.6" ry="4.4" transform="rotate(270 12 12)"/><ellipse cx="12" cy="5.4" rx="2.6" ry="4.4" transform="rotate(315 12 12)"/><circle cx="12" cy="12" r="3.6" fill="#ffffff" fill-opacity=".7"/><circle cx="12" cy="12" r="1.6"/>',
    mixtape: '<rect x="1" y="4.6" width="22" height="15.4" rx="1.6"/><rect x="3.4" y="7" width="17.2" height="8" rx="1" fill="#ffffff" fill-opacity=".35"/><circle cx="7.8" cy="11" r="2.2" fill="#ffffff" fill-opacity=".85"/><circle cx="16.2" cy="11" r="2.2" fill="#ffffff" fill-opacity=".85"/><circle cx="7.8" cy="11" r=".9"/><circle cx="16.2" cy="11" r=".9"/><path d="M6.4 20l1.4-3.2h8.4l1.4 3.2z" fill="#ffffff" fill-opacity=".35"/>',
    y2k: '<path fill-rule="evenodd" d="M2 2h16.4L22 5.6V22H2zm4.2 0v6.4h9.6V2zm7.8 1.2h-2.4v3.6H14zM5.2 12.4v7.6h13.6v-7.6z"/><path d="M7 14.6h10M7 17.4h7" stroke="currentColor" stroke-opacity=".6" stroke-width="1.1"/>',
    thennow: '<path d="M4.6 1.4h14.8v2.2H4.6zM4.6 20.4h14.8v2.2H4.6z"/><path d="M6.4 3.6h11.2c0 4-2.4 6.2-4.4 8.4 2 2.2 4.4 4.4 4.4 8.4H6.4c0-4 2.4-6.2 4.4-8.4-2-2.2-4.4-4.4-4.4-8.4z" fill-opacity=".3"/><path d="M8.4 6.2h7.2c-.6 1.8-2 3-3.6 4.2-1.6-1.2-3-2.4-3.6-4.2zM12 15.2c2 1 3.8 2.4 4.2 5.2H7.8c.4-2.8 2.2-4.2 4.2-5.2z"/>'
  });
  // The Super events: an infinity loop over a crown, a lightning bolt between
  // two peaks, and a shield with a keyhole star.
  Object.assign(eventPaths, {
    immortals: '<path d="M3 9.6 6.2 12l2.6-4.4L12 11l3.2-3.4L17.8 12 21 9.6 19.6 16H4.4z"/><path d="M4.4 17.4h15.2v2H4.4z" fill-opacity=".7"/><path d="M8.6 4.2c-1.4 0-2.4.9-2.4 1.9s1 1.9 2.4 1.9c1.6 0 2.4-1.9 3.4-1.9s1.8 1.9 3.4 1.9c1.4 0 2.4-.9 2.4-1.9s-1-1.9-2.4-1.9c-1.6 0-2.4 1.9-3.4 1.9s-1.8-1.9-3.4-1.9z" fill="none" stroke="currentColor" stroke-width="1.3"/>',
    titans: '<path d="M1 21 7.4 8.6l3.4 6.2L8.8 21z" fill-opacity=".55"/><path d="M23 21 16.6 8.6l-3.4 6.2 2 6.2z" fill-opacity=".55"/><path d="M13.6 1.6 7.8 12.8h3.6L9.8 22.4l6.6-12.6h-3.8z"/>',
    guardians: '<path d="M12 1.6 20.6 5v6.4c0 5.4-3.6 9.6-8.6 11-5-1.4-8.6-5.6-8.6-11V5z"/><path d="m12 6.6 1.4 3 3.2.3-2.4 2.2.7 3.2-2.9-1.7-2.9 1.7.7-3.2-2.4-2.2 3.2-.3z" fill="#ffffff" fill-opacity=".6"/>'
  });
  const eventIcon = (id, extra = '') => `<svg class="fc-event-icon ${extra}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${eventPaths[id]}</svg>`;
  // Play-style icons: original line drawings on a 24 by 24 grid.
  const stylePaths = {
    finisher: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
    dribbler: '<path d="m3 16 4-5 4 4 4-7 3 3"/><circle cx="19" cy="18.5" r="2.5"/>',
    playmaker: '<path d="M5 18 12 6l7 10"/><circle cx="5" cy="18" r="2" fill="currentColor"/><circle cx="12" cy="6" r="2" fill="currentColor"/><circle cx="19" cy="16" r="2" fill="currentColor"/>',
    rapid: '<path d="m4 6 6 6-6 6M12 6l6 6-6 6"/>',
    deadball: '<path d="M11 10v10M15 10v10"/><path d="M4 20C5 11 11 4 20 5" stroke-dasharray="2.2 2.4"/><circle cx="4" cy="20" r="2" fill="currentColor"/>',
    longshot: '<path d="M15 5h6v14h-6"/><path d="M2 12h10m-3-3 3 3-3 3"/>',
    aerial: '<circle cx="9" cy="15" r="4"/><path d="M3 22c1-2 3.2-3 6-3s5 1 6 3"/><circle cx="17" cy="5" r="3"/><path d="M12 9.5 14 8"/>',
    crosser: '<path d="M4 20C5 11 11 6 19 6"/><path d="m15 3 4 3-3.5 3.5"/>',
    tackler: '<path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6Z"/><path d="m9 12 2 2 4-4"/>',
    engine: '<path d="M2 13h5l2-5 3 10 3-8 2 3h5"/>',
    leader: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M14.4 10.3a2.5 2.5 0 1 0 0 3.4"/>',
    spotkick: '<path d="M3 13V5h18v8"/><path d="M8 5v8M12 5v8M16 5v8" stroke-width="1" opacity=".6"/><circle cx="12" cy="19" r="2.5"/>',
    shotstopper: '<path d="M7 21v-5l-2.6-3.4a1.4 1.4 0 0 1 2.2-1.8L8 12V5.5a1.3 1.3 0 0 1 2.6 0V11V4.3a1.3 1.3 0 0 1 2.6 0V11V5.3a1.3 1.3 0 0 1 2.6 0V12V7.8a1.3 1.3 0 0 1 2.6 0V15c0 3.5-2.4 6-5.6 6Z"/>',
    spotsaver: '<path d="M3 14V5h18v9"/><path d="m9 7.5 6 5m0-5-6 5"/><circle cx="12" cy="19.5" r="2"/>',
    commander: '<path d="M3 10v4h4l9 5V5l-9 5Z"/><path d="M19 9c1.2 1.9 1.2 4.1 0 6"/>',
    trickster: '<path d="M4 17c2-6 6-6 7-3s-2 5-3 2 2-9 9-9"/><path d="m14 4 3 3-3 3"/>',
    poacher: '<path d="M3 4h18v12H3z"/><path d="M8 4v5h8V4"/><circle cx="12" cy="12.5" r="1.8" fill="currentColor"/>',
    clutch: '<circle cx="12" cy="14" r="7"/><path d="M12 14v-4M10 3h4M12 3v4M18 6l1.5-1.5"/>',
    enforcer: '<path d="m3 6 6 6-6 6M21 6l-6 6 6 6"/><path d="M12 3v4M12 17v4"/>',
    interceptor: '<path d="M2 12h7"/><path d="m6 9 3 3-3 3"/><path d="M13 4v16"/><path d="M17 12h5" stroke-dasharray="1.5 2"/>',
    technician: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    sweeper: '<path d="M4 9V4h16v5"/><path d="M12 7v13m-4-4 4 4 4-4"/>',
    distributor: '<circle cx="12" cy="19" r="2.5"/><path d="M12 16V5M10.5 16.5 4 9M13.5 16.5 20 9"/><path d="m9 6 3-3 3 3"/>'
  };
  const styleIcon = (id, extra = '') => `<svg class="fc-style-icon ${extra}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${stylePaths[id]}</svg>`;
  const styleNames = card => L.stylesOf(card).map(style => L.playStyleById[style.id].name + (style.plus ? '+' : ''));
  // Each event's colours (main, dark, light) and the finish of its cards. The
  // first six have hand-made finishes in style.css; the rest share one card
  // design in their own colours, with a holographic, striped, glowing, metal,
  // carbon, sparkling, club-stripe (bars), or checked tablecloth (gingham)
  // finish.
  const eventLooks = {
    boot: ['#ff8a1f', '#2a1405', '#ffe1a3'], gloves: ['#23b083', '#052a20', '#d6fff0'], kids: ['#2fd6c8', '#1a1440', '#ffd6ea'],
    derby: ['#74acdf', '#f5d000', '#ffffff'], captains: ['#5d7cc4', '#0e1a3a', '#f2f6ff'], fame: ['#d8a93b', '#fbf6ea', '#fff7d6'],
    kings: ['#ff4fd8', '#1a0630', '#ffe1fb', 'holo'], playmakers: ['#9b6bff', '#170d33', '#e6dcff', 'holo'], wingers: ['#36c5ff', '#04203a', '#d9f5ff', 'stripes'],
    wall: ['#9aa6b2', '#1b2229', '#eef2f5', 'metal'], engines: ['#c6e34b', '#1c2606', '#f1fbcf', 'glow'], fullbacks: ['#ff6f61', '#2e0b08', '#ffe1dd', 'stripes'],
    samba: ['#f5d000', '#0d4a24', '#fff7c2', 'glow'], tango: ['#74acdf', '#132238', '#ffffff', 'stripes'], steel: ['#ffcc33', '#121212', '#fff2c2', 'metal'],
    catenaccio: ['#2f6fd6', '#08142e', '#d7e6ff', 'metal'], champagne: ['#f2d58a', '#1a2448', '#fff6dc', 'glow'], albion: ['#e8ecf3', '#7a1020', '#ffffff', 'metal'],
    tiki: ['#e2162a', '#33060b', '#ffd34d', 'glow'], orange: ['#ff7a00', '#2a1200', '#ffe0c2', 'stripes'], navigators: ['#d4263a', '#08331d', '#ffd34d', 'glow'],
    garra: ['#5aa9e6', '#0a1626', '#f6d46a', 'stripes'], world: ['#3fc1b0', '#0b2230', '#d6fff8', 'holo'], retro: ['#d9a35b', '#3a2a17', '#f8ead0', 'metal'],
    oneclub: ['#ff5c8a', '#2a0915', '#ffe0ea', 'glow'],
    numberten: ['#3d5afe', '#0b1033', '#ffd23f', 'sparkle'], africa: ['#e8b01e', '#1f3a12', '#fff0b8', 'glow'], asia: ['#ff4d6d', '#2a0712', '#ffe0a8', 'glow'],
    nordic: ['#8fd8ff', '#0a1d33', '#f0fbff', 'holo'], celtic: ['#2fbf71', '#06261a', '#e3ffef', 'stripes'], eastern: ['#d4502a', '#1c0d08', '#ffd9b8', 'sparkle'],
    americas: ['#ff9a3c', '#2b1236', '#ffe0c0', 'holo'], madrid: ['#f1ede2', '#6b5313', '#fff8e0', 'metal'], barca: ['#a50044', '#0a2a6b', '#ffd25a', 'bars'],
    bayern: ['#dc052d', '#1a0408', '#ffd9df', 'carbon'], milan: ['#e0202e', '#0b0b0b', '#ffe1e3', 'bars'], juve: ['#e9e9e9', '#0d0d0d', '#ffffff', 'bars'],
    inter: ['#1e63d6', '#050a14', '#cfe0ff', 'bars'], liverpool: ['#d9182b', '#1c0306', '#fff0c0', 'glow'], united: ['#e2261c', '#120404', '#ffd34d', 'metal'],
    ajax: ['#d2122e', '#22070b', '#ffffff', 'stripes'], eighties: ['#ff3ea5', '#12062b', '#7af0ff', 'holo'], nineties: ['#18c3b1', '#21103a', '#ffe14d', 'stripes'],
    millennium: ['#7fb2ff', '#0c1630', '#eaf2ff', 'metal'], modern: ['#5ef0a0', '#0a1f2a', '#e4fff1', 'carbon'], nextgen: ['#a6ff4d', '#0d2a12', '#f0ffd9', 'sparkle'],
    speed: ['#ffe600', '#141414', '#fffbd1', 'stripes'], magic: ['#c56bff', '#1d0833', '#f4e2ff', 'sparkle'], power: ['#ff5a36', '#1a0b05', '#ffd9cc', 'carbon'],
    globetrotters: ['#ffb347', '#0b2540', '#fff1d6', 'holo'],
    worldcup: ['#f2c230', '#062a1c', '#fff4c4', 'metal'], europe: ['#b9c8ff', '#071040', '#ffffff', 'sparkle'], brasileirao: ['#1fb35a', '#06213f', '#ffe14d', 'stripes'],
    chefs: ['#e8332a', '#1f4d22', '#fff4e0', 'gingham'], beyond: ['#21d4c4', '#160b33', '#e6fffb', 'holo'],
    goats: ['#ffcf3f', '#1a1200', '#fff6cf', 'sparkle'], ballon: ['#f0c24b', '#3a0d16', '#ffe9a8', 'glow'], freekick: ['#3ddc84', '#05220f', '#eafff1', 'stripes'],
    magicians: ['#7c4dff', '#0d0626', '#ffd86b', 'holo'], stars: ['#00e0ff', '#0a0f2c', '#e0fbff', 'carbon'], premier: ['#d62246', '#14081f', '#ffe3ea', 'glow'],
    laliga: ['#ff5a1f', '#25060a', '#ffe0b8', 'stripes'], seriea: ['#1e88e5', '#04122a', '#d7ecff', 'metal'], bundesliga: ['#e10600', '#111111', '#ffd43b', 'carbon'],
    ligue1: ['#3a6dff', '#060d24', '#ffffff', 'bars'],
    tricksters: ['#ff7a2f', '#1c0b2e', '#ffe3c9', 'sparkle'], aerial: ['#6ec8ff', '#0b1636', '#eaf7ff', 'glow'], snipers: ['#ff3b30', '#0d0d10', '#ffe0dc', 'metal'],
    clasico: ['#c9a227', '#1a0f3a', '#fff4d0', 'holo'], chelsea: ['#2a5bea', '#061033', '#e6edff', 'glow'], arsenal: ['#e8202a', '#14213d', '#ffffff', 'sparkle'],
    city: ['#6cabdd', '#0b1f33', '#ffffff', 'holo'], psg: ['#e3263b', '#071038', '#ffffff', 'bars'], dortmund: ['#fde100', '#0c0c0c', '#fffbd0', 'glow'],
    giants: ['#d81e2c', '#0a2a3f', '#ffffff', 'stripes'],
    poachers: ['#f26b1d', '#24140a', '#ffd9b3', 'carbon'], clutch: ['#00d1b2', '#08201d', '#d4fff6', 'glow'], enforcers: ['#b4532a', '#1a0c06', '#f3d2bf', 'metal'],
    crossers: ['#f472b6', '#2a0a1f', '#ffe1f0', 'stripes'], penalties: ['#5b8cff', '#0a1130', '#e3ebff', 'sparkle'], ballwinners: ['#9bb53a', '#141a06', '#eef5c9', 'carbon'],
    spurs: ['#f4f6fb', '#132257', '#ffffff', 'sparkle'], atletico: ['#cb3524', '#1c2a5a', '#ffffff', 'bars'], rome: ['#e8a317', '#4a0d17', '#bfe3ff', 'holo'],
    superclasico: ['#ffcc00', '#0b1f5c', '#ffffff', 'stripes'], napoli: ['#12a0d7', '#06203a', '#e3f6ff', 'glow'], eredivisie: ['#ff8c1a', '#0d1b4f', '#fff1e0', 'metal'],
    treble: ['#e8c25a', '#241a3d', '#fff4d6', 'metal'], heroes: ['#ff4757', '#101d3c', '#ffffff', 'stripes'], icons: ['#9b59d0', '#160a24', '#f1dcff', 'metal'],
    doubles: ['#c0c7d6', '#0e1a33', '#ffe9a8', 'sparkle'], uncrowned: ['#d4af37', '#121212', '#fff4c9', 'carbon'], lastdance: ['#ff9f43', '#2b0f2e', '#ffe2c4', 'glow'],
    leaders: ['#ef4444', '#1a0707', '#ffe0e0', 'holo'], sweepers: ['#26c6da', '#062a30', '#dcfaff', 'stripes'], boxtobox: ['#7bd389', '#0c2614', '#e7fbe9', 'bars'],
    readers: ['#a78bfa', '#140c2e', '#efe9ff', 'glow'], evergreens: ['#3fae5a', '#07170a', '#dff5e1', 'sparkle'], giantkillers: ['#84cc16', '#151f05', '#ecfccb', 'carbon'],
    belgium: ['#e30613', '#140808', '#fde047', 'sparkle'], croatia: ['#e4262c', '#0b2d6b', '#ffffff', 'gingham'], denmark: ['#c8102e', '#1f0508', '#fff4f4', 'glow'],
    scotland: ['#3a63d8', '#0a1430', '#e8eeff', 'stripes'], poland: ['#dc143c', '#2a0710', '#ffe4ea', 'holo'], yugoslavia: ['#2a5fbf', '#0a1430', '#ffd5d9', 'stripes'],
    soviet: ['#c1121f', '#0d1b2a', '#ffd166', 'carbon'], czech: ['#2b5aa8', '#0a1328', '#f3f6ff', 'metal'], fifties: ['#bfc5cc', '#15181c', '#f4f6f8', 'glow'],
    sixties: ['#e63946', '#14213d', '#f1faee', 'stripes'], seventies: ['#f4a259', '#3d1f0a', '#ffe8c7', 'glow'], mixtape: ['#e879f9', '#1e0a26', '#fdf4ff', 'carbon'],
    y2k: ['#22d3ee', '#0f0a24', '#c4b5fd', 'holo'], thennow: ['#818cf8', '#0f0c29', '#e0e7ff', 'sparkle'],
    // Super events: Cosmic cards, in deep space colours.
    immortals: ['#ffcf5a', '#16061f', '#fff3c4', 'cosmic'], titans: ['#4fe3ff', '#040a26', '#dffaff', 'cosmic'], guardians: ['#b48cff', '#0c0622', '#efe6ff', 'cosmic']
  };
  // Events are shown in these groups, in this order.
  const eventGroups = ['Super', 'Legends', 'Leagues & Cups', 'Positions', 'Nations', 'Clubs', 'Eras', 'Specials'];
  // Super cards come only from Super challenges, so drafts leave them out.
  const draftGroups = eventGroups.filter(group => group !== 'Super');
  const isSuper = id => Boolean(L.eventById[id].super);
  // Super objectives pay coins, not cards; each round won pays its Cosmic
  // card and these coins. A regular event's challenge pays its headline card
  // and coins, and an objective with no card left to give pays coins. All are
  // half what they were before coins were made harder to earn.
  const superObjectiveCoins = 1000, superRoundCoins = [1250, 2500, 5000], eventChallengeCoins = 500, eventSpareCoins = 150;
  const eventStyle = id => { const [main, dark, light] = eventLooks[id]; return `--sp1:${main};--sp2:${dark};--e1:${main};--e2:${dark};--e3:${light}`; };
  const finishClass = id => eventLooks[id][3] ? ` palette finish-${eventLooks[id][3]}` : '';
  // ---- Event scenes ----
  // Each event's pages move in their own way: a scene in its colours (falling
  // confetti, snow, rising embers, a synth grid, sweeping floodlights, chalk
  // tactics …), laid out from the event's id, so no two events look alike.
  // Tiles hold a still frame and come alive on hover or focus.
  const sceneOf = {
    fame: 'rays', kings: 'sparkle', goats: 'fireworks', ballon: 'spotlights', treble: 'fireworks', heroes: 'streamers', icons: 'spotlights', doubles: 'sparkle', uncrowned: 'embers', lastdance: 'disco',
    boot: 'embers', gloves: 'pulse', captains: 'chalk', playmakers: 'chalk', wingers: 'speed', wall: 'rain', engines: 'eq', fullbacks: 'speed', numberten: 'chalk',
    samba: 'confetti', tango: 'streamers', steel: 'embers', catenaccio: 'chalk', champagne: 'bubbles', albion: 'rain', tiki: 'chalk', orange: 'flares', navigators: 'waves', garra: 'embers',
    world: 'stars', africa: 'rays', asia: 'leaves', nordic: 'aurora', celtic: 'leaves', eastern: 'snow', americas: 'confetti', chefs: 'bubbles', belgium: 'sparkle', croatia: 'flares',
    denmark: 'fireworks', scotland: 'rain', poland: 'snow', yugoslavia: 'waves', soviet: 'snow', czech: 'chalk',
    madrid: 'spotlights', barca: 'flares', bayern: 'embers', milan: 'flares', juve: 'film', inter: 'stars', liverpool: 'flares', united: 'embers', ajax: 'chalk', clasico: 'spotlights',
    chelsea: 'stars', arsenal: 'streamers', city: 'rain', psg: 'sparkle', dortmund: 'flares', giants: 'waves', spurs: 'clouds', atletico: 'embers', rome: 'rays', superclasico: 'confetti', napoli: 'waves',
    retro: 'film', eighties: 'grid', nineties: 'scan', millennium: 'fireworks', modern: 'pulse', nextgen: 'icons', stars: 'stars', fifties: 'film', sixties: 'pop', seventies: 'disco',
    mixtape: 'eq', y2k: 'digits', thennow: 'icons',
    kids: 'bubbles', derby: 'streamers', oneclub: 'icons', speed: 'speed', magic: 'sparkle', power: 'lightning', globetrotters: 'clouds', freekick: 'pulse', magicians: 'stars',
    tricksters: 'icons', aerial: 'clouds', snipers: 'pulse', poachers: 'icons', clutch: 'lightning', enforcers: 'embers', crossers: 'clouds', penalties: 'spotlights', ballwinners: 'rain',
    leaders: 'rays', sweepers: 'pulse', boxtobox: 'speed', readers: 'chalk', evergreens: 'leaves', giantkillers: 'lightning',
    immortals: 'nebula', titans: 'nebula', guardians: 'nebula',
    worldcup: 'fireworks', europe: 'stars', brasileirao: 'confetti', beyond: 'aurora', premier: 'spotlights', laliga: 'rays', seriea: 'flares', bundesliga: 'speed', ligue1: 'sparkle', eredivisie: 'waves'
  };
  const sceneBits = { confetti: 18, streamers: 10, snow: 22, embers: 16, rays: 0, stars: 22, rain: 18, grid: 0, speed: 9, bubbles: 12, spotlights: 3, aurora: 3, pulse: 4, waves: 3,
    flares: 6, film: 3, disco: 12, digits: 9, leaves: 10, icons: 7, sparkle: 10, chalk: 0, lightning: 2, fireworks: 5, clouds: 4, scan: 0, pop: 6, eq: 14, nebula: 26 };
  const sceneCache = {};
  function scene(id, place) {
    const type = sceneOf[id];
    if (!sceneCache[id]) {
      let h = [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 2166136261);
      const rnd = () => (h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 4294967296, n = sceneBits[type], f = (value, digits = 1) => value.toFixed(digits);
      const bits = Array.from({ length: n }, (_, i) => {
        const x = type === 'eq' ? (i + .5) / n * 100 : rnd() * 100;
        const inner = type === 'icons' ? eventIcon(id) : '';
        const data = type === 'digits' ? ` data-d="${Array.from({ length: 6 }, () => rnd() < .5 ? 1 : 0).join(' ')}"` : '';
        return `<i style="--x:${f(x)}%;--y:${f(rnd() * 100)}%;--d:${f(-rnd() * 9, 2)}s;--t:${f(.7 + rnd() * .6, 2)};--s:${f(.6 + rnd() * .8, 2)};--r:${Math.round(rnd() * 360)}deg;--k:${i}"${data}>${inner}</i>`;
      }).join('');
      let art = '';
      if (type === 'chalk') {
        // Chalk tactics: rings, crosses, and dashed runs drawn and wiped.
        const at = () => [8 + rnd() * 84, 8 + rnd() * 44];
        const marks = Array.from({ length: 4 }, (_, i) => { const [x, y] = at(); return i % 2 ? `<path d="M${f(x - 2.5)} ${f(y - 2.5)}l5 5m0-5l-5 5"/>` : `<circle cx="${f(x)}" cy="${f(y)}" r="3"/>`; });
        const runs = Array.from({ length: 3 }, () => { const [x1, y1] = at(), [x2, y2] = at(); return `<path class="is-run" d="M${f(x1)} ${f(y1)}Q${f((x1 + x2) / 2 + (rnd() - .5) * 30)} ${f((y1 + y2) / 2 + (rnd() - .5) * 24)} ${f(x2)} ${f(y2)}"/>`; });
        art = `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice">${[...marks, ...runs].map((mark, i) => mark.replace(/^<(\w+)/, `<$1 pathLength="1" style="--k:${i}"`)).join('')}</svg>`;
      }
      sceneCache[id] = { bits: bits + art, vars: `--tempo:${f(.8 + rnd() * .5, 2)};--cx:${f(20 + rnd() * 60)}%;--cy:${f(20 + rnd() * 40)}%;--tilt:${Math.round(rnd() * 24 - 12)}deg` };
    }
    return `<span class="fc-scene scene-${type}" style="${sceneCache[id].vars}" data-scene="${place}-${id}" aria-hidden="true">${sceneCache[id].bits}</span>`;
  }
  // Original trophy drawings, one shape per cup.
  function trophy(id, extra = '') {
    const [hi, lo] = { challenge: ['#e6eaef', '#8e98a3'], era: ['#f1c48e', '#a5652a'], nations: ['#dff1ec', '#6f9e93'], legends: ['#ffe58f', '#b98518'] }[id];
    const shapes = {
      challenge: `<path d="M20 10h24v16c0 9-5.5 15-12 15s-12-6-12-15z" fill="${hi}"/><path d="M20 14h-7c0 9 4 13 9 13M44 14h7c0 9-4 13-9 13" fill="none" stroke="${lo}" stroke-width="3"/><path d="M28 40h8l2 10H26z" fill="${lo}"/>`,
      era: `<path d="M22 6h20l-3 26c-.8 6-3.6 9-7 9s-6.2-3-7-9z" fill="${hi}"/><path d="${starPath(32, 18, 6)}" fill="${lo}"/><path d="M29 40h6l3 10H26z" fill="${lo}"/>`,
      nations: `<circle cx="32" cy="22" r="15" fill="${hi}"/><path d="M17 22h30M32 7c-6 7-6 23 0 30M32 7c6 7 6 23 0 30" fill="none" stroke="${lo}" stroke-width="2"/><path d="M24 36c4 4 12 4 16 0l-3 14H27z" fill="${lo}"/>`,
      legends: `<path d="M18 8h28v14c0 11-6.2 18-14 18s-14-7-14-18z" fill="${hi}"/><path d="M18 12H9c0 11 5 15 11 15M46 12h9c0 11-5 15-11 15" fill="none" stroke="${lo}" stroke-width="3.2"/><path d="m32 14 2.4 5 5.4.6-4 3.7 1.1 5.4-4.9-2.8-4.9 2.8 1.1-5.4-4-3.7 5.4-.6z" fill="${lo}"/><path d="M27 39h10l3 11H24z" fill="${lo}"/>`
    };
    return `<svg class="fc-trophy ${extra}" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="57" rx="17" ry="3.5" fill="#00000026"/>${shapes[id]}<rect x="21" y="49" width="22" height="7" rx="1.5" fill="#3a3326"/><path d="M24 9h3v14c0 5 2 9 4 11" fill="none" stroke="#ffffff8c" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  // A team's colours: its most common kit among the players (or its nation's).
  function teamKit(team) {
    if (team.kind === 'classic') return L.nations[team.key[0]][2];
    if (team.kind === 'nation' && team.key !== 'WLD') return L.nations[team.key][2];
    const tally = {};
    for (const card of team.lineup) if (card) { const kit = L.kitOf(card); tally[kit] = (tally[kit] || 0) + 1 + card.ovr / 1000; }
    return Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] || 's 24425c fff';
  }
  const rgb = hex => { const v = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex; return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)); };
  const near = (a, b) => { const [x, y] = [rgb(a), rgb(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 110; };
  // Main and trim colours for both sides, kept apart so the teams never blur.
  function matchColours(homeKit, awayKit) {
    const [, h1, h2] = homeKit.split(' '), [, a1, a2] = awayKit.split(' ');
    let away = [a1, a2];
    if (near(h1, a1)) away = !near(h1, a2) ? [a2, a1] : near(h1, 'f4f1e8') ? ['24425c', 'fff'] : ['f4f1e8', '24425c'];
    return { home: [h1, h2], away };
  }
  // The card face: an ornate frame in the rarity's material, a big rating and
  // position, a player figure in the kit (a shaded silhouette, never a
  // likeness), the name over a fade with a flag, era, and club crest row,
  // play-style badges on the left edge, laurels on Legend cards and better,
  // and a gem at the foot. Event cards add a backdrop: a waving flag for
  // nation events, club banners for club events, and the event's emblem in
  // rays for the rest. All of it is original CSS and SVG.
  const hairOf = card => [...L.person(card)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7) % 4;
  let laurelCache = '';
  function laurel() {
    if (!laurelCache) {
      let leaves = '';
      for (let i = 0; i < 7; i++) {
        const t = i / 6, x = 20 - 13 * t * t, y = 96 - 86 * t, turn = -8 - 26 * t;
        leaves += `<ellipse cx="${(x - 4.2).toFixed(1)}" cy="${y.toFixed(1)}" rx="2.6" ry="6.4" transform="rotate(${(turn - 38).toFixed(0)} ${(x - 4.2).toFixed(1)} ${y.toFixed(1)})"/>`;
        if (i < 6) leaves += `<ellipse cx="${(x + 3.4).toFixed(1)}" cy="${(y - 5).toFixed(1)}" rx="2.2" ry="5.6" transform="rotate(${(turn + 34).toFixed(0)} ${(x + 3.4).toFixed(1)} ${(y - 5).toFixed(1)})" fill-opacity=".82"/>`;
      }
      laurelCache = `<path d="M21 99C20 66 13 30 7 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>${leaves}`;
    }
    return laurelCache;
  }
  const laurels = () => `<svg class="fc-card-laurel is-left" viewBox="0 0 30 100" aria-hidden="true" fill="currentColor">${laurel()}</svg><svg class="fc-card-laurel is-right" viewBox="0 0 30 100" aria-hidden="true" fill="currentColor">${laurel()}</svg>`;
  const crest = kit => { const [, a, b] = kit.split(' '); return `<span class="fc-card-crest" style="--c1:#${a};--c2:#${b}"></span>`; };
  function backdrop(card) {
    if (!card.special) return card.rarity === 'common' || card.rarity === 'rare' ? '' : '<span class="fc-card-rays"></span>';
    const group = L.eventById[card.special].group;
    if (group === 'Nations') return `<span class="fc-card-wave">${flag(card.nation)}</span>`;
    if (group === 'Clubs') return '<span class="fc-card-banners"></span>';
    return `<span class="fc-card-rays"></span><span class="fc-card-emblem">${eventIcon(card.special)}</span>`;
  }
  const playerFigure = (card, kit = L.kitOf(card)) => `<span class="fc-card-player hair-${hairOf(card)}" style="--kit2:#${kit.split(' ')[2]}"><i class="fc-card-torso" style="background:${kitFill(kit, false)}"></i><i class="fc-card-collar"></i><i class="fc-card-head"></i><i class="fc-card-hair"></i></span>`;
  function cardFace(card, extra = '') {
    const kit = L.kitOf(card), [, k1, k2] = kit.split(' ');
    const special = card.special ? ` special special-${card.special}${finishClass(card.special)}` : '', styles = L.stylesOf(card);
    const crowned = card.special || ['legend', 'mythic', 'galactic', 'cosmic'].includes(card.rarity);
    return `<span class="fc-card era-${card.era} rarity-${card.rarity}${special}${crowned ? ' is-crowned' : ''} ${extra}" style="--kit:#${k1};--kit2:#${k2}${card.special ? ';' + eventStyle(card.special) : ''}" aria-hidden="true">
      <span class="fc-card-frame"><span class="fc-card-face">
      <span class="fc-card-pattern"></span>${backdrop(card)}${card.rarity === 'galactic' ? '<span class="fc-card-stars"></span>' : card.rarity === 'cosmic' ? '<span class="fc-card-nebula"></span><span class="fc-card-stars"></span>' : ''}<span class="fc-card-glow"></span>
      ${playerFigure(card, kit)}
      <span class="fc-card-side"><span class="fc-card-ovr${card.ovr >= 100 ? ' is-3' : ''}">${card.ovr}</span><span class="fc-card-pos">${card.pos}</span></span>
      <span class="fc-card-plate">${card.special ? `<span class="fc-card-ribbon">${eventIcon(card.special)}${esc(L.eventById[card.special].short || L.eventById[card.special].name)}</span>` : ''}<span class="fc-card-name" style="--nl:${Math.max(card.name.length, 7)}">${esc(card.name)}</span>
        <span class="fc-card-meta">${flag(card.nation, 'fc-card-flag')}<i></i><span class="fc-card-era">${L.eraLabel(card.era)}</span><i></i>${crest(kit)}</span></span>
      <span class="fc-card-glare"></span>
      </span></span>${crowned ? laurels() : ''}
      ${styles.length ? `<span class="fc-card-styles">${styles.map(style => `<i${style.plus ? ' class="is-plus"' : ''}>${styleIcon(style.id)}</i>`).join('')}</span>` : ''}
      <span class="fc-card-gem">${L.rarityInfo[card.rarity].gem}</span>
    </span>`;
  }
  // ---- Managers: tactic icons and the manager card ----
  // Original line drawings on a 24 by 24 grid, one for each tactic.
  const tacticPaths = {
    balanced: '<path d="M12 4v16M7.5 20h9M4.5 7.5h15"/><path d="M4.5 7.5 2 13.5h5zM19.5 7.5 17 13.5h5z" fill="currentColor" stroke-width="1.2"/>',
    tiki: '<path d="M8.4 15.6h7.2M7.2 14.2l3.4-6.2M16.8 14.2l-3.4-6.2" stroke-dasharray="2 2.2"/><circle cx="12" cy="5.8" r="2.4" fill="currentColor" stroke="none"/><circle cx="5.6" cy="17" r="2.4" fill="currentColor" stroke="none"/><circle cx="18.4" cy="17" r="2.4" fill="currentColor" stroke="none"/>',
    press: '<path d="m4.5 12.5 7.5-6.5 7.5 6.5M4.5 19l7.5-6.5 7.5 6.5"/>',
    direct: '<path d="M4 20C6.5 9 13.5 5.5 20 6"/><path d="M15.8 2.8 20 6l-3.4 3.8"/><circle cx="4" cy="20" r="1.6" fill="currentColor" stroke="none"/>',
    wing: '<path d="M5.5 3v11.5a4 4 0 0 0 4 4h8"/><path d="m14.5 15 3.5 3.5-3.5 3.5"/><circle cx="5.5" cy="3.4" r="1.7" fill="currentColor" stroke="none"/>',
    counter: '<path d="M5 19 18 6"/><path d="M11 6h7v7"/><path d="M2.5 13.5 6 10M8 21.5l3.5-3.5"/>',
    bolt: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.2" fill="currentColor" stroke="none"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    total: '<path d="M19 12a7 7 0 0 1-11.9 5M5 12a7 7 0 0 1 11.9-5"/><path d="M17.4 3v4.2h-4.2M6.6 21v-4.2h4.2"/>',
    shoot: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    flair: '<path d="M11 2.5c.9 4.9 2.7 6.7 7.5 7.5-4.8.8-6.6 2.6-7.5 7.5-.9-4.9-2.7-6.7-7.5-7.5 4.8-.8 6.6-2.6 7.5-7.5Z" fill="currentColor" stroke="none"/><path d="M19 15.5v5M16.5 18h5"/>'
  };
  const tacticIcon = (id, extra = '') => `<svg class="fc-event-icon fc-tactic-icon ${extra}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${tacticPaths[id] || tacticPaths.balanced}</svg>`;
  // Each tactic's two colours, for its packs, chips, and badges.
  const tacticColours = {
    balanced: ['#3f6377', '#d9c27a'], tiki: ['#1f6f5c', '#f1e3b0'], press: ['#b3261e', '#ffd166'], direct: ['#6b4423', '#f2c230'], wing: ['#1e63d6', '#bfe3ff'],
    counter: ['#2b2d42', '#ef8354'], bolt: ['#0b2545', '#9fb9d6'], total: ['#e06c00', '#fff4e0'], shoot: ['#6a2bb0', '#ffc233'], flair: ['#0f7a43', '#ffd84d']
  };
  const tacticStyle = id => `--t1:${tacticColours[id][0]};--t2:${tacticColours[id][1]}`;
  const tacticName = id => L.tactics[id].name;
  const managerLabel = manager => `${manager.name}, manager, ${tacticName(manager.tactic)}, rated ${manager.ovr}, ${nationName(manager.nation)}, ${manager.era}, ${manager.club}, ${L.rarityInfo[manager.rarity].name}`;
  // A manager in a suit, with a tie in the colours of the side they are best
  // known for: a shaded silhouette, never a likeness.
  const managerFigure = (manager, kit) => {
    const hair = [...manager.name].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7) % 4, [, k1, k2] = kit.split(' ');
    return `<span class="fc-card-player is-suit hair-${hair}"><i class="fc-card-torso"></i><i class="fc-card-shirt"></i><i class="fc-card-tie" style="background:linear-gradient(180deg, #${k1} 0 70%, #${k2} 70% 78%, #${k1} 78%)"></i><i class="fc-card-lapel"></i><i class="fc-card-square" style="background:#${k2}"></i><i class="fc-card-head"></i><i class="fc-card-hair"></i></span>`;
  };
  // The manager card: the same frame as a player card, a suit for a kit, the
  // tactic on a ribbon and as a big emblem, and MGR for a position.
  function managerFace(manager, extra = '') {
    const kit = L.managerKit(manager), [, k1, k2] = kit.split(' '), crowned = manager.rarity === 'legend';
    return `<span class="fc-card is-manager era-${manager.era} rarity-${manager.rarity} tactic-${manager.tactic}${crowned ? ' is-crowned' : ''} ${extra}" style="--kit:#${k1};--kit2:#${k2};${tacticStyle(manager.tactic)}" aria-hidden="true">
      <span class="fc-card-frame"><span class="fc-card-face">
      <span class="fc-card-pattern"></span><span class="fc-card-emblem">${tacticIcon(manager.tactic)}</span><span class="fc-card-glow"></span>
      ${managerFigure(manager, kit)}
      <span class="fc-card-side"><span class="fc-card-ovr">${manager.ovr}</span><span class="fc-card-pos">MGR</span></span>
      <span class="fc-card-plate"><span class="fc-card-ribbon is-tactic">${tacticIcon(manager.tactic)}${esc(tacticName(manager.tactic))}</span><span class="fc-card-name" style="--nl:${Math.max(manager.short.length, 7)}">${esc(manager.short)}</span>
        <span class="fc-card-meta">${flag(manager.nation, 'fc-card-flag')}<i></i><span class="fc-card-era">${L.eraLabel(manager.era)}</span><i></i>${crest(kit)}</span></span>
      <span class="fc-card-glare"></span>
      </span></span>${crowned ? laurels() : ''}
      <span class="fc-card-gem">${L.rarityInfo[manager.rarity].gem}</span>
    </span>`;
  }
  // Any card: a player's face or a manager's.
  const anyFace = (card, extra = '') => card.manager ? managerFace(card, extra) : cardFace(card, extra);
  const particles = new Set(['van', 'de', 'di', 'da', 'dos', 'der', 'ter', 'den', 'Van', 'De', 'Di', 'Da', 'Mac', 'Le', 'La']);
  function shortName(card) {
    const words = card.name.split(' ');
    if (words.length === 1) return card.name;
    if (card.nation === 'KOR' || /\.$/.test(words[words.length - 1])) return words[0];
    const last = words[words.length - 1], before = words[words.length - 2];
    return particles.has(before) ? before + ' ' + last : last;
  }

  // ---- Saved club: coins, collection, XI, finished sets, and record ----
  // Saves are versioned. Version 1 (before crafting) is upgraded in place, so
  // an update never resets a club. `savedAt` decides which copy is newer when
  // a host page keeps one elsewhere.
  // Squads: up to twelve, each with a name of up to 24 characters.
  const maxSquads = 12;
  const cleanName = value => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
  // The club's badge: a shape, a pattern, an emblem, and two colours.
  const badgeShapes = ['shield', 'crest', 'round', 'diamond', 'hexagon'];
  const badgePatterns = ['plain', 'halves', 'stripes', 'band', 'sash'];
  const badgeEmblems = ['star', 'ball', 'crown', 'bolt', 'tower', 'sun'];
  const badgeColours = ['#bd411c', '#d9182b', '#8a3b3f', '#ff7a00', '#f2c230', '#2fbf71', '#0f6b3e', '#6cabdd', '#1e63d6', '#24425c', '#7b2cbf', '#111111', '#f4f1e8'];
  const tallyKeys = ['clean', 'hat', 'big', 'pens', 'bought', 'sold', 'crafted', 'evolved'];
  const freshTally = () => Object.fromEntries(tallyKeys.map(key => [key, 0]));
  function freshClub(rng = Math.random) {
    const pick = list => Math.floor(rng() * list.length), c1 = pick(badgeColours.slice(0, -1));
    let c2 = pick(badgeColours);
    if (c2 === c1) c2 = badgeColours.length - 1;
    return { name: 'My Club', shape: badgeShapes[pick(badgeShapes)], pattern: badgePatterns[pick(badgePatterns)], emblem: badgeEmblems[pick(badgeEmblems)], c1, c2 };
  }
  // A saved badge keeps only the parts that check out.
  function readClub(badge) {
    if (!badge || typeof badge !== 'object') return null;
    const colour = value => Number.isInteger(value) && value >= 0 && value < badgeColours.length;
    return {
      name: cleanName(badge.name) || 'My Club', shape: badgeShapes.includes(badge.shape) ? badge.shape : 'shield', pattern: badgePatterns.includes(badge.pattern) ? badge.pattern : 'plain',
      emblem: badgeEmblems.includes(badge.emblem) ? badge.emblem : 'star', c1: colour(badge.c1) ? badge.c1 : 0, c2: colour(badge.c2) ? badge.c2 : badgeColours.length - 1
    };
  }
  function freshSave(clubName = 'My Club', badge = null) {
    const { formation, lineup } = L.starterXI(Math.random);
    const xi = lineup.map(card => card.id), boss = L.starterManager(Math.random).id;
    return {
      v: 9, savedAt: 0, coins: 1000, essence: 0, owned: [...xi], managers: [boss], formation, xi, squads: [{ name: 'My XI', formation, xi: [...xi], manager: boss }], active: 0, sets: [],
      record: { w: 0, d: 0, l: 0, gf: 0, ga: 0 }, packs: 0, xp: {}, stats: {}, cup: null, trophies: {}, events: {}, joined: [], drafts: {}, market: { items: L.marketListings(Math.random) },
      club: { ...(badge || freshClub()), name: clubName }, form: [], claimed: [], level: 1, tally: freshTally()
    };
  }
  // An account's club, or a fresh one if it has none (or it does not check out).
  function readSave(id) {
    try { return normalize(JSON.parse(OG.storage.get(saveKeyOf(id), 'null'))); } catch { return null; }
  }
  const load = (id = active) => readSave(id) || freshSave();
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || ![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(raw.v) || !Array.isArray(raw.owned)) return null;
    const count = value => Number.isFinite(value) && value >= 0 ? Math.floor(Math.min(value, 1e7)) : 0;
    const ownedIds = [...new Set(raw.owned)].filter(id => typeof id === 'string' && L.byId[id]);
    if (!ownedIds.length) return null;
    const ownedSet = new Set(ownedIds);
    // An XI keeps owned cards only, each person once.
    const readXI = list => {
      const people = new Set();
      return Array.from({ length: 11 }, (_, i) => {
        const id = Array.isArray(list) ? list[i] : null;
        if (!ownedSet.has(id) || people.has(L.person(L.byId[id]))) return null;
        people.add(L.person(L.byId[id]));
        return id;
      });
    };
    // Version 9 added managers: the club's managers, and one (or none) for
    // each squad. An older club gets a Common manager for all its squads.
    const older = raw.v < 9, managers = older ? [L.starterManager(Math.random).id] : [...new Set(Array.isArray(raw.managers) ? raw.managers : [])].filter(id => L.managerById[id]);
    const readManager = id => older ? managers[0] : managers.includes(id) ? id : null;
    // Version 5 keeps several named squads; older saves get one, “My XI”.
    let squads = (Array.isArray(raw.squads) ? raw.squads : []).filter(squad => squad && typeof squad === 'object').slice(0, maxSquads)
      .map((squad, i) => ({ name: cleanName(squad.name) || `Squad ${i + 1}`, formation: L.formations[squad.formation] ? squad.formation : '4-3-3', xi: readXI(squad.xi), manager: readManager(squad.manager) }));
    if (!squads.length) squads = [{ name: 'My XI', formation: L.formations[raw.formation] ? raw.formation : '4-3-3', xi: readXI(raw.xi), manager: readManager(null) }];
    const active = Number.isInteger(raw.active) && raw.active >= 0 && raw.active < squads.length ? raw.active : 0;
    // The saved working XI and formation are the active squad's latest state.
    if (Array.isArray(raw.xi)) squads[active].xi = readXI(raw.xi);
    if (L.formations[raw.formation]) squads[active].formation = raw.formation;
    const perCard = (value, max) => Object.fromEntries(Object.entries(value && typeof value === 'object' ? value : {})
      .filter(([id, n]) => ownedSet.has(id) && Number.isInteger(n) && n > 0).map(([id, n]) => [id, Math.min(n, max)]));
    // Version 2 had +1 rating levels; version 3 replaced them with career
    // evolution, so essence spent on levels comes back.
    const levelCosts = { common: [30, 60, 120], rare: [50, 100, 200], epic: [80, 160, 320], legend: [120, 240, 480] };
    let refund = 0;
    if (raw.v === 2 && raw.evo && typeof raw.evo === 'object') {
      for (const [id, level] of Object.entries(raw.evo)) {
        if (ownedSet.has(id) && Number.isInteger(level) && level > 0) refund += levelCosts[L.byId[id].rarity].slice(0, level).reduce((sum, cost) => sum + cost, 0);
      }
    }
    // Version 4 added cups, trophies, and event progress; older saves start empty.
    // Version 8 made regular objectives harder: one already completed under
    // its old goal stays completed (its card was paid), and the rest keep
    // their progress towards the new goal.
    const events = {};
    for (const event of L.events) {
      const state = raw.events?.[event.id];
      if (!state || typeof state !== 'object') continue;
      events[event.id] = { p: event.objectives.map((objective, i) => { const value = count(state.p?.[i]); return raw.v < 8 && value >= objective.old ? objective.goal : Math.min(objective.goal, value); }), won: state.won === true };
      // A Super event keeps the rounds won (0 to 3); it is won after all three.
      if (event.super) { events[event.id].r = Math.min(3, count(state.r)); events[event.id].won = events[event.id].r >= 3; }
    }
    // Version 8: the regular events whose objectives count, at most three,
    // none with its objectives already done. An older club joins the three
    // it is furthest along in, if it has started any.
    const open = id => L.eventById[id] && !L.eventById[id].super && !L.eventReady(events, id);
    const share = id => L.eventById[id].objectives.reduce((total, objective, i) => total + events[id].p[i] / objective.goal, 0);
    const joined = raw.v >= 8 ? [...new Set(Array.isArray(raw.joined) ? raw.joined : [])].filter(open).slice(0, L.eventSlots)
      : Object.keys(events).filter(id => open(id) && share(id) > 0).sort((a, b) => share(b) - share(a)).slice(0, L.eventSlots);
    const trophies = Object.fromEntries(L.cupIds.map(id => [id, count(raw.trophies?.[id])]).filter(([, n]) => n > 0));
    // Drafts since each event last gave a pool A and a pool B player, as
    // { a, b } (added with event drafts; older saves start at zero). Before
    // the pools a save kept one number, the drafts since a featured (pool A)
    // player, which carries over as `a`.
    const drafts = Object.fromEntries(L.events.map(event => {
      const old = raw.drafts?.[event.id], counts = {};
      for (const pool of ['a', 'b']) {
        const n = Math.min(L.draftPools[pool].pity - 1, count(typeof old === 'number' ? (pool === 'a' ? old : 0) : old?.[pool]));
        if (n > 0) counts[pool] = n;
      }
      return [event.id, counts];
    }).filter(([, counts]) => Object.keys(counts).length));
    // Version 6 added the transfer market and club stats for each card
    // (games, goals, assists). Listings that do not check out are drawn again.
    // Early version 6 saves also kept a transfer list for bids; selling is
    // direct now, so that list is dropped and its players simply stay owned.
    const stats = Object.fromEntries(Object.entries(raw.stats && typeof raw.stats === 'object' ? raw.stats : {})
      .filter(([id, line]) => ownedSet.has(id) && Array.isArray(line) && line.length === 3 && line.every(n => Number.isInteger(n) && n >= 0))
      .map(([id, line]) => [id, line.map(n => Math.min(n, 99999))]));
    const seen = new Set();
    let items = (Array.isArray(raw.market?.items) ? raw.market.items : []).filter(item => item && L.tradeable(L.byId[item.id]) && !seen.has(item.id) && seen.add(item.id)
      && Number.isFinite(item.r) && item.r >= .8 && item.r <= 1.05).slice(0, L.market.size).map(item => ({ id: item.id, r: item.r }));
    if (!items.length) items = L.marketListings(Math.random);
    // Version 7 added the club's name and badge, its last ten results,
    // claimed achievements, the club level already paid out, and counters
    // for achievements. An older club starts at the level its record earns,
    // without back pay, and can claim the achievements it already meets.
    const club = readClub(raw.club) || freshClub();
    const goalPair = value => Array.isArray(value) && value.length === 2 && value.every(n => Number.isInteger(n) && n >= 0 && n <= 99);
    const form = (Array.isArray(raw.form) ? raw.form : []).filter(entry => entry && ['w', 'd', 'l'].includes(entry.r) && goalPair(entry.s)).slice(0, 10)
      .map(entry => ({ r: entry.r, s: [...entry.s], o: typeof entry.o === 'string' ? entry.o.slice(0, 40) : '', p: goalPair(entry.p) ? [...entry.p] : null }));
    const claimed = [...new Set(Array.isArray(raw.claimed) ? raw.claimed : [])].filter(id => L.achievementById[id]);
    const tally = Object.fromEntries(tallyKeys.map(key => [key, Math.min(count(raw.tally?.[key]), 99999)]));
    const record = { w: count(raw.record?.w), d: count(raw.record?.d), l: count(raw.record?.l), gf: count(raw.record?.gf), ga: count(raw.record?.ga) };
    const earned = L.clubLevel(L.clubXP(L.clubSummary({ record, trophies, events }))).level;
    const level = raw.v >= 7 && Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= L.maxLevel ? Math.min(raw.level, earned) : earned;
    return {
      v: 9, savedAt: Number.isFinite(raw.savedAt) && raw.savedAt > 0 ? raw.savedAt : 0,
      coins: count(raw.coins), essence: count(raw.essence) + refund, owned: ownedIds, managers, formation: squads[active].formation, xi: [...squads[active].xi], squads, active,
      sets: [...new Set(Array.isArray(raw.sets) ? raw.sets : [])].filter(key => L.setKeys.includes(key)),
      record, packs: count(raw.packs),
      xp: perCard(raw.xp, 9999), stats, cup: validCup(raw.cup), trophies, events, joined, drafts, market: { items }, club, form, claimed, level, tally
    };
  }
  // A saved cup is used only if every part of it checks out; otherwise it is dropped.
  function validCup(cup) {
    const int = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
    if (!cup || typeof cup !== 'object' || !L.cups[cup.id] || !int(cup.round, 0, 5) || !Array.isArray(cup.teams) || cup.teams.length !== 8 || !Array.isArray(cup.results)) return null;
    if (cup.id === 'era' && !L.eras.includes(cup.era)) return null;
    if (cup.teams[0]?.me !== true) return null;
    const teamsOk = cup.teams.slice(1).every(team => team && typeof team.name === 'string' && L.formations[team.formation] && Number.isFinite(team.ovr)
      && Array.isArray(team.ids) && team.ids.length === 11 && team.ids.every(id => id === null || (typeof id === 'string' && L.byId[id] && !L.byId[id].special)));
    const pair = value => Array.isArray(value) && value.length === 2 && value.every(n => int(n, 0, 99));
    const resultsOk = cup.results.every(result => result && int(result.round, 0, 4) && int(result.a, 0, 7) && int(result.b, 0, 7) && pair(result.score) && (result.pens == null || pair(result.pens)));
    if (!teamsOk || !resultsOk) return null;
    return {
      id: cup.id, era: cup.id === 'era' ? cup.era : null, difficulty: ['easy', 'normal', 'hard'].includes(cup.difficulty) ? cup.difficulty : 'normal', round: cup.round,
      teams: [{ name: 'You', me: true }, ...cup.teams.slice(1).map(team => ({ name: team.name, kind: team.kind, key: team.key, formation: team.formation, ids: [...team.ids], ovr: team.ovr }))],
      results: cup.results.map(result => ({ round: result.round, a: result.a, b: result.b, score: [...result.score], pens: result.pens ? [...result.pens] : null }))
    };
  }
  // Every save is also announced, with the account list, so a host page can
  // keep a copy elsewhere.
  function persist(touch = true) {
    // The working formation and XI belong to the active squad.
    keepSquad();
    if (touch) save.savedAt = Date.now();
    const text = JSON.stringify(save);
    OG.storage.set(saveKeyOf(active), text);
    noteAccount(touch);
    window.dispatchEvent(new CustomEvent('football-cards:saved', { detail: { account: active, text, accounts: JSON.stringify(accounts) } }));
  }

  // ---- Accounts ----
  // The list keeps each account's name and a summary of its club (badge,
  // level, rating, coins) for the main screen. No sign-in and no password:
  // an account is a club on this device (and in a host page's copy, if any).
  const accountName = value => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 16) : '';
  const validId = id => typeof id === 'string' && /^(main|[a-z0-9]{8})$/.test(id);
  const plainBadge = { name: 'My Club', shape: 'shield', pattern: 'plain', emblem: 'star', c1: 0, c2: badgeColours.length - 1 };
  function cleanAccount(entry) {
    if (!entry || typeof entry !== 'object' || !validId(entry.id)) return null;
    const n = (value, max) => Number.isFinite(value) && value >= 0 ? Math.floor(Math.min(value, max)) : 0, info = entry.info && typeof entry.info === 'object' ? entry.info : {};
    return { id: entry.id, name: accountName(entry.name) || 'Player', created: n(entry.created, 9e15), played: n(entry.played, 9e15),
      info: { club: readClub(info.club) || { ...plainBadge }, level: Math.max(1, n(info.level, L.maxLevel)), ovr: n(info.ovr, 999), coins: n(info.coins, 1e7), cards: n(info.cards, 1e5) } };
  }
  function cleanAccounts(raw) {
    if (!raw || typeof raw !== 'object' || raw.v !== 1 || !Array.isArray(raw.list)) return null;
    const gone = [...new Set(Array.isArray(raw.gone) ? raw.gone : [])].filter(validId).slice(-50), seen = new Set(gone), list = [];
    for (const item of raw.list) {
      const entry = cleanAccount(item);
      if (entry && !seen.has(entry.id)) { seen.add(entry.id); list.push(entry); }
    }
    return { v: 1, savedAt: Number.isFinite(raw.savedAt) && raw.savedAt > 0 ? raw.savedAt : 0, list, gone };
  }
  // There is always at least one account. Before accounts there was one
  // club, saved under the original key: it becomes the first account.
  function ensureAccounts(index) {
    if (!index.list.length) index.list.push(cleanAccount({ id: index.gone.includes('main') ? newAccountId(index) : 'main', name: 'Player 1' }));
    return index;
  }
  function newAccountId(index = accounts) {
    for (;;) {
      const id = Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
      if (!index.list.some(entry => entry.id === id) && !index.gone.includes(id)) return id;
    }
  }
  function loadAccounts() {
    let raw = null;
    try { raw = JSON.parse(OG.storage.get(accountsKey, 'null')); } catch { raw = null; }
    return ensureAccounts(cleanAccounts(raw) || { v: 1, savedAt: 0, list: [], gone: [] });
  }
  // Two copies of the list (this device's and a host page's) merge: every
  // account in either, less any deleted in either; the newer copy's details win.
  function mergeAccounts(mine, theirs) {
    const newer = theirs.savedAt > mine.savedAt ? theirs : mine, older = newer === mine ? theirs : mine;
    const gone = [...new Set([...mine.gone, ...theirs.gone])].slice(-50), dropped = new Set(gone), byId = new Map();
    for (const entry of [...older.list, ...newer.list]) if (!dropped.has(entry.id)) byId.set(entry.id, entry);
    return ensureAccounts({ v: 1, savedAt: Math.max(mine.savedAt, theirs.savedAt), list: [...byId.values()].sort((a, b) => a.created - b.created), gone });
  }
  const storeAccounts = () => OG.storage.set(accountsKey, JSON.stringify(accounts));
  const account = () => accounts.list.find(entry => entry.id === active);
  function noteAccount(touch) {
    const entry = account();
    // A fresh club stands in for an account played elsewhere until a host
    // page's copy arrives; it leaves that account's summary alone.
    if (!entry || (!touch && !save.savedAt && entry.played)) return;
    entry.info = { club: { ...save.club }, level: save.level, ovr: myRating().ovr || 0, coins: save.coins, cards: save.owned.length };
    if (touch) entry.played = accounts.savedAt = Date.now();
    storeAccounts();
  }
  let accounts = loadAccounts(), active = OG.storage.get(activeKey, 'main');
  if (!accounts.list.some(entry => entry.id === active)) active = accounts.list[0].id;
  let save = load(), owned = new Set(save.owned);
  const cardOf = id => L.byId[id];
  // Career evolution: an owned card becomes the same player's next, better
  // version once it has the XP, if that version is not already in the club.
  function evoInfo(id) {
    const card = L.byId[id], xp = save.xp[id] || 0, evo = L.evolutionOf(card);
    return { card, xp, evo, ready: Boolean(evo && xp >= evo.xpNeeded && !owned.has(evo.target.id)) };
  }
  const lineup = () => save.xi.map(id => id ? cardOf(id) : null);
  const myRating = () => L.rate(lineup(), save.formation);
  const squadName = () => save.squads[save.active].name;
  // The active squad's manager, if it has one.
  const myManager = () => L.managerById[save.squads[save.active].manager] || null;
  const myTactic = () => myManager()?.tactic || 'balanced';
  // Cards in any squad (the working XI included) stay out of dissolving and selling.
  const inSquads = () => new Set([...save.xi, ...save.squads.flatMap(squad => squad.xi)].filter(Boolean));

  let view = 'club', filter = { era: 'ANY', nation: 'ANY' }, tier = 'standard';
  let packSource = 'nation', teamFilter = { era: 'ANY', club: L.teams[0] }, packEvent = L.events[0].id, packTactic = null;
  let pickFilter = { rarity: 'ALL', era: 'ALL', events: false, sort: 'fit' };
  let opening = null, picker = null, detail = null, albumSet = null, offerList = null, live = null, squadsOpen = false, renaming = null, badgeOpen = false, formationOpen = false, managerOpen = false;
  let labMode = 'evolve', labFilter = { era: 'ANY', nation: 'ANY' }, armed = null, armTimer = 0, flash = null, evolvedFrom = null;
  let lastDifficulty, matchSpeed = 1;
  let marketMode = 'buy', marketQuery = '', marketEvents = false, marketGroup = 'ALL';
  let playMode = 'friendly', cupEra = '70s', eventOpen = null, rewardQueue = [], rewardReturn = null, progressNotes = [];
  const takeNotes = () => { const text = progressNotes.length ? ' Objective complete: ' + progressNotes.join('; ') + '.' : ''; progressNotes = []; return text; };
    const ui = OG.createUI({ restart, togglePause });
  lastDifficulty = ui.difficulty;
  const pitchView = OG.canvasView(pitchCanvas, drawPitch);

  // ---- Views ----
  const chip = (action, value, label, pressed, name = label) => `<button type="button" class="fc-chip" data-action="${action}" data-value="${esc(value)}" data-key="${esc(action + '-' + value)}" aria-pressed="${pressed}" aria-label="${esc(name)}">${label}</button>`;
  const packTitle = f => f.club ? `${f.club}${f.era && f.era !== 'ANY' ? ' ' + L.eraLabel(f.era) : ''}` : f.era === 'ANY' && f.nation === 'ANY' ? 'Mixed' : f.era === 'ANY' ? L.regionName(f.nation) : f.nation === 'ANY' ? L.eraLabel(f.era) : `${L.regionName(f.nation)} ${L.eraLabel(f.era)}`;
  // A pack's colours: a club's kit, a nation's shirt, or the World's blue and gold.
  function packColours(f) {
    const kit = f.club ? (L.data.clubs[f.club] || 's 8a3b3f fff').split(' ') : f.nation !== 'ANY' && f.nation !== 'WLD' ? L.nations[f.nation][2].split(' ') : null;
    return kit ? `--p1:#${kit[1]};--p2:#${kit[2]}` : f.nation === 'WLD' ? '--p1:#3f6377;--p2:#d9c27a' : '';
  }
  function packArt(f, tierId) {
    return `<div class="fc-pack tier-${tierId}${f.club ? ' is-team' : ''}" style="${packColours(f)}" aria-hidden="true"><span class="fc-pack-band"></span>
      <span class="fc-pack-icon">${f.club ? shirt(L.data.clubs[f.club] || 's 8a3b3f fff') : regionIcon(f.nation)}</span><span class="fc-pack-era">${f.era === 'ANY' ? 'ALL ERAS' : L.eraLabel(f.era)}</span>
      <span class="fc-pack-tier">${L.packs[tierId].name}</span><span class="fc-pack-foil"></span></div>`;
  }
  // A pack in 3D: the art on the front, a foil back, and two edges, so it has thickness as it turns.
  const pack3d = art => `<div class="fc-pack-3d" aria-hidden="true">${art}<span class="fc-pack-edge is-left"></span><span class="fc-pack-edge is-right"></span><span class="fc-pack-rear"><span class="fc-back-mark"></span></span></div>`;
  // The chance of each rarity per card, as a stacked bar.
  function oddsBar(odds, title = 'Chance per card') {
    const list = Object.entries(odds).filter(([, n]) => n > 0), total = list.reduce((sum, [, n]) => sum + n, 0);
    const parts = list.map(([rarity, n]) => [L.rarityInfo[rarity].name, rarity, Math.round(n / total * 100)]);
    return `<div class="fc-odds" role="img" aria-label="${title}: ${parts.map(([name, , n]) => `${name} ${n}%`).join(', ')}"><span class="fc-odds-title" aria-hidden="true">${title}</span>
      <span class="fc-odds-bar" aria-hidden="true">${parts.map(([, rarity, n]) => `<i class="r-${rarity}" style="flex:${n}"></i>`).join('')}</span>
      <span class="fc-odds-keys" aria-hidden="true">${parts.map(([name, rarity, n]) => `<span><i class="r-${rarity}"></i>${name} ${n}%</span>`).join('')}</span></div>`;
  }
  // Packs come from three sources: nation and era, a team (club), or an event.
  const currentFilter = () => packSource === 'team' ? { era: teamFilter.era, nation: 'ANY', club: teamFilter.club } : filter;
  function packsView() {
    if (opening) return openingView();
    const sources = [['nation', 'Nation & era'], ['team', 'Teams'], ['event', 'Events'], ['manager', 'Managers']].map(([id, label]) => `<button type="button" data-action="pack-source" data-value="${id}" data-key="pack-source-${id}" aria-pressed="${packSource === id}">${label}</button>`).join('');
    const head = `<div class="fc-seg fc-pack-sources" role="group" aria-label="Pack source">${sources}</div>`;
    if (packSource === 'event') return `<div class="fc-packs">${head}${eventPacksView()}</div>`;
    if (packSource === 'manager') return `<div class="fc-packs">${head}${managerPacksView()}</div>`;
    const team = packSource === 'team', active = currentFilter();
    const pack = L.packs[tier], available = L.pool(active), have = available.filter(card => owned.has(card.id)).length;
    const can = L.canOpen(tier, active), afford = save.coins >= pack.cost;
    const eventOdds = L.packSpecials.some(card => L.fits(card, active)) ? ` · ${Math.round(pack.eventChance * 100)}% event card chance` : '';
    const eraChips = ['ANY', ...L.eras].map(era => chip(team ? 'team-era' : 'era', era, era === 'ANY' ? 'Any' : L.eraLabel(era), active.era === era, era === 'ANY' ? 'Any era' : era)).join('');
    const sideChips = team
      ? L.teams.map(club => chip('club', club, shirt(L.data.clubs[club] || 's 8a3b3f fff') + `<span>${esc(club)}</span>`, teamFilter.club === club, `${club}, ${L.teamCounts[club]} players`)).join('')
      : ['ANY', ...L.regions].map(code => chip('nation', code, regionIcon(code) + `<span>${code === 'ANY' ? 'Any' : code === 'WLD' ? 'World' : code}</span>`, filter.nation === code, L.regionName(code))).join('');
    const tiers = tierIds.map(id => `<button type="button" class="fc-tier tier-${id}" data-action="tier" data-value="${id}" data-key="tier-${id}" aria-pressed="${tier === id}"><span class="fc-tier-pack" aria-hidden="true"></span><b>${L.packs[id].name}</b><span>${L.packs[id].size} cards</span><em>${coinIcon}${L.packs[id].cost.toLocaleString('en')}</em></button>`).join('');
    const note = (!can ? (available.length ? 'No Legend cards in this selection' : 'No players') : afford ? (pack.guarantee ? `At least one ${L.rarityInfo[pack.guarantee].name} card` : 'Duplicates turn into coins') : `${pack.cost - save.coins} more coins needed`) + eventOdds;
    return `<div class="fc-packs">${head}
      <div class="fc-filter"><span class="fc-filter-label" id="fc-era-label">Era</span><div class="fc-chips" role="group" aria-labelledby="fc-era-label">${eraChips}</div></div>
      <div class="fc-filter"><span class="fc-filter-label" id="fc-nation-label">${team ? 'Team' : 'Nation'}</span><div class="fc-chips${team ? ' fc-team-chips' : ''}" role="group" aria-labelledby="fc-nation-label">${sideChips}</div></div>
      <section class="fc-pack-stage tier-${tier}" style="${packColours(active)}">
        <div class="fc-pack-show">${pack3d(packArt(active, tier))}<span class="fc-pack-shadow" aria-hidden="true"></span></div>
        <div class="fc-pack-side">
          <p class="fc-pack-kicker">${team ? 'Team pack' : active.nation === 'ANY' && active.era === 'ANY' ? 'Mixed pack' : 'Nation & era pack'} · ${pack.name}</p>
          <p class="fc-pack-name">${esc(packTitle(active))} pack</p>
          <p class="fc-pack-meta">${available.length.toLocaleString('en')} players · ${have} collected</p>
          <span class="fc-pack-progress" aria-hidden="true"><i style="width:${available.length ? (have / available.length * 100).toFixed(1) : 0}%"></i></span>
          ${oddsBar(pack.odds)}
        </div>
      </section>
      <div class="fc-tiers" role="group" aria-label="Pack type">${tiers}</div>
      <button type="button" class="primary fc-open" data-action="open" data-key="open" ${can && afford ? '' : 'disabled'}>Open · ${coinIcon}${pack.cost.toLocaleString('en')}</button>
      <p class="fc-note">${note}</p>
    </div>`;
  }
  function flipCard(result, i, open) {
    const { card } = result, special = card.rarity === 'epic' || card.rarity === 'legend' || Boolean(card.special);
    const teaser = card.manager ? `${flag(card.nation, 'fc-teaser-flag')}<b>MGR</b><span>${esc(tacticName(card.tactic))}</span>` : `${flag(card.nation, 'fc-teaser-flag')}<b>${card.pos}</b><span>${esc(card.club)}</span>`;
    const label = open ? `${cardLabel(card)}, ${result.isNew ? 'new' : `duplicate, +${result.value} coins`}` : `Card ${i + 1}, face down`;
    return `<button type="button" class="fc-flip rarity-${card.rarity} ${special ? 'is-special' : ''}${card.special ? ` is-event special-${card.special}` : ''} ${open ? 'is-open is-settled' : ''}" data-action="${open ? 'card' : 'flip'}" data-value="${open ? card.id : i}" data-key="flip-${i}" style="--i:${i}" aria-label="${esc(label)}">
      <span class="fc-flip-inner"><span class="fc-back" aria-hidden="true"><span class="fc-back-mark"></span></span>
      <span class="fc-front">${anyFace(card)}<span class="fc-badge ${result.isNew ? 'is-new' : 'is-dup'}" aria-hidden="true">${result.isNew ? 'New' : '+' + result.value}</span>
      ${special ? `<span class="fc-teaser" aria-hidden="true">${teaser}</span>` : ''}</span></span>
    </button>`;
  }
  function openingSummary() {
    const { results, revealed, completed } = opening;
    if (revealed.size < results.length) return `<button type="button" class="primary" data-action="reveal-all" data-key="reveal-all">Reveal all</button>`;
    const coins = results.reduce((sum, result) => sum + (result.isNew ? 0 : result.value), 0);
    const gained = results.reduce((sum, result) => sum + (result.isNew ? 0 : result.essence), 0);
    const fresh = results.filter(result => result.isNew).length;
    const cost = opening.free ? 0 : opening.manager ? managerCost(opening.manager) : opening.event ? L.eventById[opening.event].packCost * opening.drafts : L.packs[opening.tier].cost;
    const again = !opening.free && save.coins >= cost && (opening.manager || opening.event || L.canOpen(opening.tier, opening.filter));
    const sets = completed.map(key => { const [region, era] = key.split('-'); return `<p class="fc-set-done">Set complete: ${esc(L.regionName(region))} ${L.eraLabel(era)} · +${L.setBonus}</p>`; }).join('');
    const eventCards = opening.event ? results.filter(result => result.card.special === opening.event).length : null;
    const eventLine = eventCards === null ? '' : `${eventCards ? `${eventCards} ${esc(L.eventById[opening.event].name)} card${eventCards > 1 ? 's' : ''}` : `No ${esc(L.eventById[opening.event].name)} card this time`} · `;
    const managerLine = opening.manager ? `${fresh ? `${esc(results[0].card.name)} joins your club. Appoint them in the Squad tab` : `You already have ${esc(results[0].card.name)}`} · ` : '';
    return `<p class="fc-opening-sum">${managerLine}${eventLine}${fresh} new${coins ? ` · duplicates +${coins} coins, +${gained} essence` : ''}</p>${sets}
      <div class="fc-opening-buttons"><button type="button" class="primary" data-action="opening-done" data-key="opening-done">Done</button>
      ${opening.free ? '' : `<button type="button" data-action="open-again" data-key="open-again" ${again ? '' : 'disabled'}>Again · ${cost.toLocaleString('en')}</button>`}</div>`;
  }
  function openingView() {
    return `<div class="fc-opening">
      <p class="fc-opening-title">${opening.title ? esc(opening.title) : `${esc(packTitle(opening.filter))} · ${L.packs[opening.tier].name}${opening.free ? ' · reward' : ''}`}</p>
      <div class="fc-reveal size-${opening.results.length}">${opening.results.map((result, i) => flipCard(result, i, opening.revealed.has(i))).join('')}</div>
      <div id="fc-opening-actions" class="fc-opening-actions">${openingSummary()}</div>
    </div>`;
  }
  // Attack, midfield, defence, and goalkeeper strength, as the match model sees them.
  function teamLines(rating) {
    const lines = [['ATT', 'Attack', rating.att], ['MID', 'Midfield', rating.mid], ['DEF', 'Defence', rating.def], ['GK', 'Goalkeeper', rating.gk]];
    return `<div class="fc-lines" role="img" aria-label="Team ratings: ${lines.map(([, name, value]) => `${name} ${Math.round(value)}`).join(', ')}">${lines.map(([short, , value]) =>
      `<span class="fc-line"><b>${short}</b><span class="fc-line-bar"><i style="width:${Math.min(100, value / L.maxOvr * 100).toFixed(1)}%"></i></span><em>${Math.round(value)}</em></span>`).join('')}</div>`;
  }
  // A formation's shape: attack, midfield, defence, and width, five pips each.
  const shapeRows = [['att', 'ATT', 'attack'], ['mid', 'MID', 'midfield'], ['def', 'DEF', 'defence'], ['width', 'WIDE', 'width']];
  const shapePips = info => shapeRows.map(([key, short]) => `<span class="fc-shape-row"><b>${short}</b><span class="fc-pips">${'<i class="on"></i>'.repeat(info[key])}${'<i></i>'.repeat(5 - info[key])}</span></span>`).join('');
  const shapeLabel = info => shapeRows.map(([key, , name]) => `${name} ${info[key]}`).join(', ') + ' of 5';
  // A small pitch with the formation's eleven players, attacking upwards.
  const formationMap = name => `<svg class="fc-form-map" viewBox="0 0 60 80" aria-hidden="true"><rect x="1.5" y="1.5" width="57" height="77" rx="3"/><path d="M1.5 40h57M18 78.5v-12h24v12M18 1.5v12h24v-12"/><circle cx="30" cy="40" r="7"/>${L.formations[name].map(([pos, x, y]) => `<circle class="fc-form-dot${pos === 'GK' ? ' is-gk' : ''}" cx="${(5 + x * 50).toFixed(1)}" cy="${(75 - y * 68).toFixed(1)}" r="3.6"/>`).join('')}</svg>`;
  function formationSheet() {
    const tiles = formationNames.map(name => {
      const info = L.formationInfo[name];
      return `<button type="button" class="fc-form-tile" data-action="formation" data-value="${name}" data-key="formation-${name}" aria-pressed="${name === save.formation}" aria-label="${name}. ${info.text} ${shapeLabel(info)}">${formationMap(name)}<span class="fc-form-text" aria-hidden="true"><b>${name}</b><span class="fc-shape">${shapePips(info)}</span><small>${info.text}</small></span></button>`;
    }).join('');
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">Formation</b><button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-forms">
        <p class="fc-note">Every shape adds up to the same strength. Midfield wins the ball; attack against the other side’s defence decides how many chances come and how good they are, and a light defence leaves room for counter-attacks. Wide shapes cross for headers; narrow ones play through the middle. Your players move to the new positions.</p>
        <div class="fc-form-grid" role="group" aria-label="Formations">${tiles}</div>
      </div>`;
  }
  function squadView() {
    const cards = lineup(), rating = L.rate(cards, save.formation), slots = L.formations[save.formation];
    const shape = L.formationInfo[save.formation];
    const slotsHTML = slots.map(([pos, x, y], i) => {
      // Nearer players stack in front: low y on a tall pitch, high x on a wide one.
      const style = `--x:${x};--y:${y};--zp:${30 - Math.round(y * 20)};--zl:${10 + Math.round(x * 20)}`, card = cards[i];
      if (!card) return `<button type="button" class="fc-slot is-empty" style="${style}" data-action="slot" data-value="${i}" data-key="slot-${i}" aria-label="${pos}, empty. Choose a player"><span class="fc-token"><span class="fc-token-empty" aria-hidden="true">+</span><span class="fc-token-plate" aria-hidden="true"><b>${pos}</b></span></span></button>`;
      const level = L.fit(card.pos, pos), chem = rating.per[i], canEvolve = evoInfo(card.id).ready;
      return `<button type="button" class="fc-slot fc-player rarity-${card.rarity} fit-${level}${canEvolve ? ' can-evolve' : ''}${card.special ? ` special special-${card.special}` : ''}" style="${style}${card.special ? ';' + eventStyle(card.special) : ''}" data-action="slot" data-value="${i}" data-key="slot-${i}" aria-label="${pos}: ${esc(cardLabel(card))}, chemistry ${chem} of 3${level === 'exact' ? '' : level === 'near' ? ', nearby position' : ', out of position'}${canEvolve ? ', ready to evolve' : ''}"><span class="fc-token">${canEvolve ? '<span class="fc-token-up" aria-hidden="true">▲</span>' : ''}
        <span class="fc-token-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span><span class="fc-token-ovr${card.ovr >= 100 ? ' is-3' : ''}" aria-hidden="true">${card.ovr}</span>${flag(card.nation, 'fc-token-flag')}
        <span class="fc-token-plate" aria-hidden="true"><b>${esc(shortName(card))}</b><span><em>${pos}${level === 'exact' ? '' : level === 'near' ? '~' : '!'}</em><span class="fc-chem">${'<i class="on"></i>'.repeat(chem)}${'<i></i>'.repeat(3 - chem)}</span></span></span></span>
      </button>`;
    }).join('');
    const counts = key => { const tally = {}; cards.forEach(card => { if (card) tally[card[key]] = (tally[card[key]] || 0) + 1; }); return Object.entries(tally).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]); };
    const links = [
      ...counts('nation').map(([code, n]) => `<li>${flag(code)}${esc(nationName(code))} <b>${n}</b></li>`),
      ...counts('era').map(([era, n]) => `<li><span class="fc-era-dot era-${era}"></span>${L.eraLabel(era)} <b>${n}</b></li>`),
      ...counts('club').map(([club, n]) => `<li>${shirt(L.data.clubs[club] || 's 999 fff')}${esc(club)} <b>${n}</b></li>`)
    ].join('');
    const boss = myManager(), bossTactic = myTactic();
    return `<div class="fc-squad">
      <div class="fc-squad-top"><button type="button" class="fc-squad-switch" data-action="squads" data-key="squad-name" aria-label="Squad: ${esc(squadName())}. ${save.squads.length} squad${save.squads.length > 1 ? 's' : ''}. Switch, create, or rename"><span class="fc-squad-kit" aria-hidden="true">${shirt(myKit())}</span><b aria-hidden="true">${esc(squadName())}</b><small aria-hidden="true">${save.squads.length} squad${save.squads.length > 1 ? 's' : ''} ▾</small></button>
      <button type="button" class="fc-manager-open" data-action="manager-open" data-key="manager-open" style="${tacticStyle(bossTactic)}" aria-label="Manager: ${boss ? `${esc(boss.name)}, ${esc(tacticName(boss.tactic))}, rated ${boss.ovr}` : 'none, Balanced'}. Change manager"><span class="fc-tactic-badge" aria-hidden="true">${tacticIcon(bossTactic)}</span><span aria-hidden="true"><small>${esc(tacticName(bossTactic))}</small><b>${boss ? esc(boss.short) : 'No manager'} ▾</b></span></button></div>
      <div class="fc-squad-bar"><button type="button" class="fc-form-open" data-action="formations" data-key="formation-open" aria-label="Formation ${save.formation}. ${shape.text} Change formation">${formationMap(save.formation)}<span aria-hidden="true"><small>Formation</small><b>${save.formation} ▾</b></span><span class="fc-shape" aria-hidden="true">${shapePips(shape)}</span></button><button type="button" data-action="auto" data-key="auto">Best XI</button></div>
      <div class="fc-squad-meter" aria-hidden="true"><span>OVR <b>${rating.ovr}</b></span><span class="fc-meter"><i style="width:${(rating.chem / 33 * 100).toFixed(1)}%"></i></span><span>Chem <b>${rating.chem}</b>/33</span></div>
      ${teamLines(rating)}
      <div class="fc-pitch-panel" role="group" aria-label="Starting XI, ${save.formation}" style="--b1:#${myKit().split(' ')[1]};--b2:#${myKit().split(' ')[2]}"><span class="fc-pitch-stand" aria-hidden="true"></span><span class="fc-turf" aria-hidden="true"><span class="fc-pitch-lines"><i class="fc-box fc-box-own"></i><i class="fc-box fc-box-opp"></i></span></span><span class="fc-pitch-goal" aria-hidden="true"></span>${slotsHTML}</div>
      <aside class="fc-links" aria-label="Chemistry links"><p class="fc-links-title">Links</p><ul>${links || '<li>Pair players from the same nation, era, or club.</li>'}</ul></aside>
    </div>`;
  }
  function albumView() {
    if (albumSet) return albumSetView();
    const header = `<span></span>${L.eras.map(era => `<span class="fc-album-era">${L.eraLabel(era)}</span>`).join('')}`;
    const rows = L.regions.map(region => `<span class="fc-album-region">${regionIcon(region)}<span>${region === 'WLD' ? 'World' : region}</span></span>` + L.eras.map(era => {
      const list = L.setCards(region, era), have = list.filter(card => owned.has(card.id)).length, done = have === list.length;
      return `<button type="button" class="fc-cell ${done ? 'is-done' : ''}" style="--fill:${Math.round(have / list.length * 100)}%" data-action="album-set" data-value="${region}-${era}" data-key="cell-${region}-${era}" aria-label="${esc(L.regionName(region))} ${era}: ${have} of ${list.length}${done ? ', complete' : ''}"><b>${done ? '✓' : have}</b><span>/${list.length}</span></button>`;
    }).join('')).join('');
    const complete = L.setKeys.filter(key => { const [region, era] = key.split('-'); return L.setCards(region, era).every(card => owned.has(card.id)); }).length;
    const base = L.cards.filter(card => owned.has(card.id)).length;
    const events = eventGroups.flatMap(group => L.events.filter(event => event.group === group)).map(event => { const have = eventHave(event.id), total = L.eventCards[event.id].length; return `<button type="button" class="fc-ev-cell special-${event.id}${have === total ? ' is-done' : ''}" style="${eventStyle(event.id)}" data-action="album-set" data-value="EV-${event.id}" data-key="cell-EV-${event.id}" aria-label="${esc(event.name)} event cards: ${have} of ${total}">${eventIcon(event.id)}<span aria-hidden="true">${esc(event.name)}</span><b aria-hidden="true">${have}/${total}</b></button>`; }).join('');
    return `<div class="fc-album"><p class="fc-album-sum"><b>${base}</b> / ${L.cards.length} cards · <b>${complete}</b> / ${L.setKeys.length} sets</p><div class="fc-album-grid">${header}${rows}</div>
      <p class="fc-album-sub">Special events</p><div class="fc-album-events">${events}</div></div>`;
  }
  function albumSetView() {
    if (albumSet[0] === 'EV') {
      const event = L.eventById[albumSet[1]], list = L.eventCards[event.id], have = eventHave(event.id);
      const cards = list.map(card => owned.has(card.id)
        ? `<button type="button" class="fc-card-button" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${esc(cardLabel(card))}">${cardFace(card)}</button>`
        : missingEventCard(card, event.id, card === list[0] ? 'Challenge' : 'Event')).join('');
      return `<div class="fc-set">
        <div class="fc-set-head"><button type="button" data-action="album-back" data-key="album-back">← Album</button><p><b>${eventIcon(event.id)} ${esc(event.name)}</b><span>${have} / ${list.length}</span></p>
        <button type="button" data-action="event-go" data-value="${event.id}" data-key="event-go">Event</button></div>
        <div class="fc-card-grid">${cards}</div>
      </div>`;
    }
    const [region, era] = albumSet, list = L.setCards(region, era).sort((a, b) => b.ovr - a.ovr);
    const have = list.filter(card => owned.has(card.id)).length, done = have === list.length, paid = save.sets.includes(L.setKey(region, era));
    const cards = list.map(card => owned.has(card.id)
      ? `<button type="button" class="fc-card-button" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${esc(cardLabel(cardOf(card.id)))}">${cardFace(cardOf(card.id))}</button>`
      : `<button type="button" class="fc-missing" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="Missing: ${esc(card.name)}, ${card.pos}. Craft for ${L.essence[card.rarity].craft} essence"><span class="fc-missing-shirt" aria-hidden="true">${shirt('s d6d3c8 d6d3c8')}<b>?</b></span><span class="fc-missing-pos" aria-hidden="true">${card.pos}</span><span class="fc-missing-name" aria-hidden="true">${esc(card.name)}</span><span class="fc-missing-cost" aria-hidden="true">${gemIcon} ${L.essence[card.rarity].craft}</span></button>`).join('');
    return `<div class="fc-set">
      <div class="fc-set-head"><button type="button" data-action="album-back" data-key="album-back">← Album</button><p><b>${regionIcon(region)} ${esc(L.regionName(region))} ${L.eraLabel(era)}</b><span>${have} / ${list.length}${done ? ' · Complete' : paid ? '' : ` · Complete for +${L.setBonus}`}</span></p>
      <button type="button" data-action="pack-for" data-value="${region}-${era}" data-key="pack-for">Packs</button></div>
      <div class="fc-card-grid">${cards}</div>
    </div>`;
  }
  // ---- Club: badge, level, recent results, numbers, and achievements ----
  const badgeOutline = {
    shield: 'M20 2 37 7v14c0 11-7.5 18.5-17 23C10.5 39.5 3 32 3 21V7Z',
    crest: 'M3 3h34v18c0 12-8 19-17 23C11 40 3 33 3 21Z',
    round: 'M20 3.5a19 19 0 1 1 0 38 19 19 0 0 1 0-38Z',
    diamond: 'M20 1 39 23 20 45 1 23Z',
    hexagon: 'M20 2 38 12.5v21L20 44 2 33.5v-21Z'
  };
  const badgePattern = {
    plain: '', halves: '<path d="M20 0h21v46H20z"/>', stripes: '<path d="M7 0h5v46H7zM17.5 0h5v46h-5zM28 0h5v46h-5z"/>',
    band: '<path d="M0 17h40v11H0z"/>', sash: '<path d="M-6 6 6-6 46 34 34 46z"/>'
  };
  function sunPath(x, y, outer, inner, points) {
    let d = '';
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 ? inner : outer, angle = -Math.PI / 2 + i * Math.PI / points;
      d += (i ? 'L' : 'M') + (x + Math.cos(angle) * radius).toFixed(2) + ' ' + (y + Math.sin(angle) * radius).toFixed(2);
    }
    return d + 'Z';
  }
  const badgeEmblem = {
    star: `<path d="${starPath(20, 23.2, 6.6)}"/>`,
    ball: '<circle cx="20" cy="23" r="5.8"/><path d="m20 20.2 2.7 1.9-1 3.1h-3.4l-1-3.1Z" fill="var(--medal)"/>',
    crown: '<path d="M14 27.2h12v2H14ZM14 26.2l-1-7.6 4 3.4 3-5.4 3 5.4 4-3.4-1 7.6Z"/>',
    bolt: '<path d="M21.8 15.6 15.4 24.4h4.4L18.2 30.6l6.4-8.8h-4.4Z"/>',
    tower: '<path d="M16.2 30v-8.6h-1.1v-4.6h2.1v1.6h1.6v-1.6h2.4v1.6h1.6v-1.6h2.1v4.6h-1.1V30Z"/>',
    sun: `<path d="${sunPath(20, 23, 6.8, 4.4, 12)}"/>`
  };
  const badgeColourNames = ['Brick', 'Red', 'Maroon', 'Orange', 'Gold', 'Green', 'Forest', 'Sky blue', 'Blue', 'Navy', 'Purple', 'Black', 'Cream'];
  let badgeIds = 0;
  const initials = name => { const words = name.split(' ').filter(Boolean); return (words.length > 1 ? words.map(word => word[0]).join('') : words[0] || '').slice(0, 3).toUpperCase(); };
  // An original badge drawn from the club's choices: no real crest is copied.
  function clubBadge(club = save.club, extra = '') {
    const id = `fc-badge-clip-${++badgeIds}`, c1 = badgeColours[club.c1], c2 = badgeColours[club.c2], outline = badgeOutline[club.shape];
    const emblemColour = club.c1 === club.c2 ? '#ffffff' : c1;
    return `<svg class="fc-badge-art ${extra}" viewBox="0 0 40 46" aria-hidden="true" style="--medal:${c2}">
      <defs><clipPath id="${id}"><path d="${outline}"/></clipPath></defs>
      <path d="${outline}" fill="${c1}"/><g clip-path="url(#${id})" fill="${c2}">${badgePattern[club.pattern]}<path d="M0 0h40v3H0z" fill="#ffffff" fill-opacity=".18"/></g>
      <circle cx="20" cy="23" r="9.2" fill="${c2}" stroke="#ffffff" stroke-width="1.6"/><g fill="${emblemColour}">${badgeEmblem[club.emblem]}</g>
      <text x="20" y="11.6" text-anchor="middle" font-size="6.4" font-weight="800" letter-spacing=".4" fill="#ffffff" stroke="#00000080" stroke-width=".9" paint-order="stroke">${esc(initials(club.name))}</text>
      <path d="${outline}" fill="none" stroke="#00000040" stroke-width="1.2"/></svg>`;
  }
  const clubInfo = () => {
    const rating = myRating(), summary = L.clubSummary(save, rating);
    return { rating, summary, level: L.clubLevel(L.clubXP(summary)), progress: L.achievementProgress(summary, save.claimed) };
  };
  const readyAchievements = () => clubInfo().progress.filter(item => item.done && !item.claimed);
  function ring(value, total, label) {
    const share = total ? Math.min(1, value / total) : 0, r = 15.5, c = 2 * Math.PI * r;
    return `<div class="fc-ring" role="img" aria-label="${label}: ${value} of ${total}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="fc-ring-back" cx="18" cy="18" r="${r}"/>
      <circle class="fc-ring-fill" cx="18" cy="18" r="${r}" stroke-dasharray="${(share * c).toFixed(2)} ${c.toFixed(2)}" style="--len:${c.toFixed(2)}"/></svg>
      <b aria-hidden="true">${Math.floor(share * 100)}%</b><span aria-hidden="true">${label}<small>${value.toLocaleString('en')} / ${total.toLocaleString('en')}</small></span></div>`;
  }
  const resultWord = { w: 'Win', d: 'Draw', l: 'Loss' };
  function clubPlayer(id, title, text) {
    const card = cardOf(id);
    return `<button type="button" class="fc-club-player" data-action="card" data-value="${id}" data-key="club-${title.toLowerCase().replace(/\W+/g, '-')}" aria-label="${title}: ${esc(card.name)}, ${text}">
      ${rowOvr(card)}<span class="fc-row-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span><span class="fc-row-main" aria-hidden="true"><small>${title}</small><b>${esc(card.name)}</b><span>${text}</span></span></button>`;
  }
  function clubView() {
    const { summary, level, progress } = clubInfo(), ready = progress.filter(item => item.done && !item.claimed);
    const top = level.to == null, into = top ? 1 : (level.xp - level.from) / (level.to - level.from), next = L.levelReward(level.level + 1);
    const hero = `<section class="fc-club-hero" style="--c1:${badgeColours[save.club.c1]};--c2:${badgeColours[save.club.c2]}">
      <button type="button" class="fc-club-badge" data-action="badge-open" data-key="badge-open" aria-label="${esc(save.club.name)} badge. Edit the club's name and badge">${clubBadge()}</button>
      <div class="fc-club-id"><p class="fc-club-owner">Account · <b>${esc(account().name)}</b></p><h2 class="fc-club-name">${esc(save.club.name)}</h2>
        <p class="fc-club-level"><b>Level ${level.level}</b><span>${top ? 'Top level' : `${(level.xp - level.from).toLocaleString('en')} / ${(level.to - level.from).toLocaleString('en')} XP`}</span></p>
        <span class="fc-xp fc-club-xp" role="img" aria-label="${top ? 'Top level reached' : `${Math.round(into * 100)}% of the way to level ${level.level + 1}`}"><i style="width:${(into * 100).toFixed(1)}%"></i></span>
        <p class="fc-club-next">${top ? 'The top level.' : `Level ${level.level + 1}: +${next.coins.toLocaleString('en')} coins${next.pack ? ' and a Premium pack' : ''}. XP comes from matches, cups, and events.`}</p></div></section>`;
    const quick = `<div class="fc-club-quick">${ready.length ? `<button type="button" class="primary fc-club-claims" data-action="club-claims" data-key="club-claims">Claim ${ready.length} achievement${ready.length > 1 ? 's' : ''}</button>` : ''}
      <button type="button" data-action="go" data-value="match" data-key="club-go-match">Play a match</button><button type="button" data-action="go" data-value="packs" data-key="club-go-packs">Open packs</button><button type="button" data-action="go" data-value="squad" data-key="club-go-squad">Squad</button>
      <button type="button" data-action="home" data-key="club-accounts">Switch account</button></div>`;
    const recent = save.form.slice(0, 5).map(entry => `<li class="fc-result is-${entry.r}"><b class="fc-result-mark" aria-hidden="true">${entry.r.toUpperCase()}</b><span class="sr-only">${resultWord[entry.r]}</span>
      <span class="fc-result-team">${esc(entry.o)}</span><b class="fc-result-score">${entry.s[0]}–${entry.s[1]}${entry.p ? `<small>${entry.p[0]}–${entry.p[1]} pens</small>` : ''}</b></li>`).join('');
    const formHTML = `<section class="fc-club-card"><h3>Recent results</h3>${recent ? `<ol class="fc-results">${recent}</ol>` : '<p class="fc-note">No matches yet. Your results will show here.</p>'}</section>`;
    const numbers = [['Played', summary.played], ['Won', summary.wins], ['Drawn', summary.draws], ['Lost', summary.losses],
      ['Win rate', summary.played ? Math.round(summary.wins / summary.played * 100) + '%' : '–'], ['Scored', summary.gf], ['Conceded', summary.ga], ['Clean sheets', summary.clean],
      ['Biggest win', summary.bigWin > 0 ? `+${summary.bigWin}` : '–'], ['Trophies', summary.trophies], ['Events', `${summary.eventsWon}/${L.events.length}`], ['Packs', summary.packs]];
    const cabinet = L.cupIds.map(id => { const n = save.trophies[id] || 0; return `<li class="fc-cab${n ? ' is-won' : ''}">${trophy(id)}<span>${esc(L.cups[id].name)}</span><b>${n ? '×' + n : '–'}</b></li>`; }).join('');
    const record = `<section class="fc-club-card"><h3>Record</h3><dl class="fc-club-numbers">${numbers.map(([name, value]) => `<div><dt>${name}</dt><dd>${typeof value === 'number' ? value.toLocaleString('en') : value}</dd></div>`).join('')}</dl>
      <ul class="fc-cabinet" aria-label="Trophy cabinet">${cabinet}</ul></section>`;
    const lines = Object.entries(save.stats).filter(([id]) => owned.has(id));
    const leader = index => lines.filter(([, line]) => line[index] > 0).sort((a, b) => b[1][index] - a[1][index] || cardOf(b[0]).ovr - cardOf(a[0]).ovr)[0];
    const scorer = leader(1), maker = leader(2), regular = leader(0);
    const best = save.owned.map(cardOf).sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name))[0];
    const people = [best && clubPlayer(best.id, 'Best player', `${best.ovr} ${best.pos} · ${esc(best.club)}`),
      scorer && clubPlayer(scorer[0], 'Top scorer', `${scorer[1][1]} goal${scorer[1][1] > 1 ? 's' : ''} in ${scorer[1][0]} game${scorer[1][0] > 1 ? 's' : ''}`),
      maker && clubPlayer(maker[0], 'Most assists', `${maker[1][2]} assist${maker[1][2] > 1 ? 's' : ''}`),
      regular && clubPlayer(regular[0], 'Most games', `${regular[1][0]} game${regular[1][0] > 1 ? 's' : ''}`)].filter(Boolean).join('');
    const playersHTML = `<section class="fc-club-card"><h3>Club players</h3><div class="fc-club-players">${people}</div>${scorer ? '' : '<p class="fc-note">Goals and assists are counted from your next match.</p>'}</section>`;
    const collection = `<section class="fc-club-card"><h3>Collection</h3><div class="fc-rings">${ring(summary.baseCards, L.cards.length, 'Album')}${ring(summary.sets, L.setKeys.length, 'Sets')}
      ${ring(summary.eventCards, L.specials.length, 'Event cards')}${ring(summary.eventsWon, L.events.length, 'Events won')}</div></section>`;
    const claimedCount = progress.filter(item => item.claimed).length;
    const row = item => {
      const share = item.value / item.goal;
      const end = item.claimed ? '<span class="fc-ach-end is-claimed">Claimed</span>'
        : item.done ? `<button type="button" class="primary fc-ach-claim" data-action="claim" data-value="${item.id}" data-key="claim-${item.id}" aria-label="Claim ${esc(item.name)}: ${item.reward} coins">Claim<small>+${item.reward.toLocaleString('en')}</small></button>`
        : `<span class="fc-ach-end">${item.value.toLocaleString('en')}/${item.goal.toLocaleString('en')}<small>+${item.reward.toLocaleString('en')}</small></span>`;
      return `<li class="fc-ach${item.done ? ' is-done' : ''}${item.claimed ? ' is-claimed' : ''}"><span class="fc-ach-icon" aria-hidden="true">${item.claimed ? '✓' : item.done ? '★' : '☆'}</span>
        <span class="fc-ach-main"><b>${esc(item.name)}</b><span>${esc(item.text)}${item.done || item.claimed ? '' : ` · ${item.value.toLocaleString('en')} of ${item.goal.toLocaleString('en')}`}</span><span class="fc-ach-bar" aria-hidden="true"><i style="width:${(share * 100).toFixed(1)}%"></i></span></span>${end}</li>`;
    };
    const groups = L.achievementGroups.map(group => `<li class="fc-ach-group"><p>${group}</p><ul>${progress.filter(item => item.group === group && !(item.done && !item.claimed)).map(row).join('')}</ul></li>`).join('');
    const achievementsHTML = `<section class="fc-club-card fc-achievements"><h3 tabindex="-1" data-key="club-achievements">Achievements <span>${claimedCount} / ${progress.length} claimed</span></h3>
      ${ready.length ? `<ul class="fc-ach-list fc-ach-ready" aria-label="Ready to claim">${ready.map(row).join('')}</ul>` : ''}<ul class="fc-ach-list">${groups}</ul></section>`;
    return `<div class="fc-club">${hero}${quick}<div class="fc-club-grid">${formHTML}${record}${playersHTML}${collection}</div>${achievementsHTML}</div>`;
  }
  function badgeSheet() {
    const c = save.club, preview = changes => clubBadge({ ...c, ...changes }, 'is-mini');
    const options = (key, list, name) => `<div class="fc-badge-row"><span class="fc-filter-label" id="fc-badge-${key}">${name}</span><div class="fc-chips" role="group" aria-labelledby="fc-badge-${key}">${list.map(value => { const label = value[0].toUpperCase() + value.slice(1); return chip(`badge-${key}`, value, `${preview({ [key]: value })}<span>${label}</span>`, c[key] === value, label); }).join('')}</div></div>`;
    const swatches = (key, name) => `<div class="fc-badge-row"><span class="fc-filter-label" id="fc-badge-${key}">${name}</span><div class="fc-chips fc-swatches" role="group" aria-labelledby="fc-badge-${key}">${badgeColours.map((hex, i) =>
      `<button type="button" class="fc-swatch" style="--sw:${hex}" data-action="badge-${key}" data-value="${i}" data-key="badge-${key}-${i}" aria-pressed="${c[key] === i}" aria-label="${badgeColourNames[i]}"></button>`).join('')}</div></div>`;
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">Club badge</b><button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-badge-edit">
        <div class="fc-badge-preview">${clubBadge(c, 'is-big')}<b>${esc(c.name)}</b></div>
        <form class="fc-name-form" data-action="club-name"><label for="fc-club-name">Club name</label><input id="fc-club-name" name="name" maxlength="24" value="${esc(c.name)}" data-key="club-name" autocomplete="off" required>
          <button type="submit" class="primary" data-key="club-name-save">Save name</button></form>
        ${options('shape', badgeShapes, 'Shape')}${options('pattern', badgePatterns, 'Pattern')}${options('emblem', badgeEmblems, 'Emblem')}${swatches('c1', 'Main colour')}${swatches('c2', 'Second colour')}
        <p class="fc-note">Your badge is drawn from these shapes and colours. Initials come from the club name.</p>
      </div>`;
  }
  function setBadge(key, value) {
    if (key === 'c1' || key === 'c2') value = Number(value);
    save.club[key] = value;
    persist();
    render(`badge-${key}-${value}`);
  }
  function renameClub(name) {
    const clean = cleanName(name);
    if (!clean) return;
    save.club.name = clean;
    persist();
    render('club-name-save');
    ui.announce(`Club renamed ${clean}.`);
  }
  function claimAchievement(id) {
    const item = clubInfo().progress.find(entry => entry.id === id);
    if (!item || !item.done || item.claimed) return;
    save.claimed.push(id);
    save.coins += item.reward;
    persist();
    OGAudio.play('success');
    const next = readyAchievements()[0];
    render(next ? `claim-${next.id}` : 'club-achievements');
    toast(`${item.name}: +${item.reward.toLocaleString('en')} coins`, 'is-gold');
    ui.announce(`${item.name} claimed: +${item.reward} coins.`);
  }

  // ---- Play: friendlies, cups, and special events ----
  const myKit = () => teamKit({ kind: 'club', lineup: lineup() });
  function rewardBar() {
    if (live || opening || !rewardQueue.length) return '';
    return `<button type="button" class="fc-reward-bar" data-action="rewards" data-key="rewards"><span aria-hidden="true">${gemIcon}</span> ${rewardQueue.length} reward${rewardQueue.length > 1 ? 's' : ''} to reveal</button>`;
  }
  function matchView() {
    const rating = myRating();
    if (!rating.complete) return `<div class="fc-match is-blocked"><p class="fc-note">Your XI needs 11 players.</p><button type="button" class="primary" data-action="tab" data-value="squad" data-key="go-squad">Go to Squad</button></div>`;
    const cupLive = save.cup && L.cupNext(save.cup);
    const modes = [['friendly', 'Friendlies'], ['cups', 'Cups'], ['events', 'Events']].map(([id, label]) => `<button type="button" data-action="play-mode" data-value="${id}" data-key="play-mode-${id}" aria-pressed="${playMode === id}">${label}${id === 'cups' && cupLive ? '<i class="fc-dot-live" aria-label=", cup in progress"></i>' : ''}</button>`).join('');
    const body = playMode === 'cups' ? cupsView(rating) : playMode === 'events' ? eventsView(rating) : friendliesView(rating);
    return `<div class="fc-match"><div class="fc-seg fc-play-modes" role="group" aria-label="Play">${modes}</div>${body}</div>`;
  }
  // A computer side always plays the same tactic, picked from its name.
  const rivalTactic = rival => L.opponentTactic(rival.name).tactic;
  function fixture(rival, rating, { action, value, key, label, tag = '', foot = '', badge = '' }) {
    return `<button type="button" class="fc-offer fc-fixture kind-${rival.kind || 'cup'}" data-action="${action}" data-value="${value}" data-key="${key}" aria-label="${esc(label)}. They play ${esc(tacticName(rivalTactic(rival)))}">
      <span class="fc-fix-side is-home">${shirt(myKit())}<b>${esc(squadName())}</b><small>OVR ${rating.ovr}</small></span>
      <span class="fc-fix-mid">${tag}<b class="fc-vs">VS</b><small>${rival.formation}</small>${rival.name ? `<small class="fc-fix-tactic" style="${tacticStyle(rivalTactic(rival))}">${tacticIcon(rivalTactic(rival))}${esc(tacticName(rivalTactic(rival)))}</small>` : ''}</span>
      <span class="fc-fix-side is-away">${shirt(teamKit(rival))}<b>${esc(rival.name)}</b><small>${badge}OVR ${rival.ovr}</small></span>
      ${foot ? `<span class="fc-fix-foot">${foot}</span>` : ''}</button>`;
  }
  function friendliesView(rating) {
    offerList ||= L.offers(rating.ovr, ui.difficulty, Math.random);
    const offersHTML = offerList.map((offer, i) => {
      const gap = offer.ovr - rating.ovr;
      const tag = offer.kind === 'classic' ? 'Classic' : gap <= -2 ? 'Easier' : gap >= 2 ? 'Harder' : 'Even';
      const badge = offer.kind === 'classic' ? flag(offer.key[0]) : offer.kind === 'nation' ? regionIcon(offer.key) : offer.kind === 'dream' ? `<span class="fc-offer-era fc-dream">${L.rarityInfo.mythic.gem}</span>` : `<span class="fc-offer-era era-${offer.key}">${L.eraLabel(offer.key)}</span>`;
      const reward = offer.kind === 'classic' ? `Win: ${esc(packTitle({ nation: offer.key[0], era: offer.key[1] }))} Premium pack` : `Win +${L.matchReward(offer.ovr, 'win', ui.difficulty)}`;
      return fixture(offer, rating, { action: 'play', value: i, key: `offer-${i}`, label: `Play ${offer.name}, OVR ${offer.ovr}, ${offer.formation}, ${tag}. ${reward}`, tag: `<span class="fc-offer-tag tag-${tag.toLowerCase()}">${tag}</span>`, foot: `<span class="fc-offer-reward">${reward}</span>`, badge });
    }).join('');
    const record = save.record;
    return `<p class="fc-match-sum"><span>${esc(squadName())} <b>OVR ${rating.ovr}</b> · Chem ${rating.chem}/33 · ${save.formation}</span><span>W ${record.w} · D ${record.d} · L ${record.l}</span></p>
      <div class="fc-offers">${offersHTML}</div>
      <button type="button" class="fc-shuffle" data-action="shuffle" data-key="shuffle">New opponents</button>`;
  }
  const cupName = (cup, i) => i === 0 ? 'You' : cup.teams[i].name;
  const prizeText = id => { const cup = L.cups[id]; return `${cup.prizes.champion.toLocaleString('en')} coins + ${L.packs[cup.pack].name} pack`; };
  function cupsView(rating) {
    if (save.cup) return cupView(rating);
    const cabinet = L.cupIds.map(id => { const n = save.trophies[id] || 0; return `<li class="fc-cab${n ? ' is-won' : ''}">${trophy(id)}<span>${esc(L.cups[id].name)}</span><b>${n ? '×' + n : '–'}</b></li>`; }).join('');
    const cards = L.cupIds.map(id => {
      const cup = L.cups[id], short = cup.minOvr && rating.ovr < cup.minOvr, poor = save.coins < cup.entry;
      const eras = id === 'era' ? `<div class="fc-chips" role="group" aria-label="Era for the Era Cup">${L.eras.map(era => chip('cup-era', era, L.eraLabel(era), cupEra === era, era)).join('')}</div>` : '';
      const note = short ? `Needs OVR ${cup.minOvr} (yours is ${rating.ovr})` : poor ? `${cup.entry - save.coins} more coins needed` : `Entry ${cup.entry} coins`;
      return `<div class="fc-cup-card cup-${id}">${trophy(id, 'fc-cup-art')}<div class="fc-cup-info"><b>${esc(cup.name)}${id === 'era' ? ` · ${L.eraLabel(cupEra)}` : ''}</b><span>${esc(cup.blurb)}</span>
        <span class="fc-cup-prize">Champion: ${prizeText(id)}</span>${eras}
        <div class="fc-cup-go"><button type="button" class="primary" data-action="cup-enter" data-value="${id}" data-key="cup-enter-${id}" ${short || poor ? 'disabled' : ''}>Enter · ${cup.entry}</button><span class="fc-note">${note}</span></div></div></div>`;
    }).join('');
    return `<p class="fc-play-note">Eight sides, two groups of four. The top two in each group reach the semi-finals. Knockout draws go to penalties.</p>
      <ul class="fc-cabinet" aria-label="Trophy cabinet">${cabinet}</ul><div class="fc-cups">${cards}</div>`;
  }
  function tableHTML(cup, group) {
    const rows = L.standings(cup, group), complete = cup.round > 2;
    return `<table class="fc-table"><caption>Group ${group ? 'B' : 'A'}</caption><thead><tr><th scope="col">Team</th><th scope="col" title="Played">P</th><th scope="col" title="Won">W</th><th scope="col" title="Drawn">D</th><th scope="col" title="Lost">L</th><th scope="col" title="Goal difference">GD</th><th scope="col" title="Points">Pts</th></tr></thead><tbody>${rows.map((row, i) => `<tr class="${row.team === 0 ? 'is-me' : ''}${complete && i < 2 ? ' is-through' : ''}"><th scope="row">${esc(cupName(cup, row.team))}</th><td>${row.p}</td><td>${row.w}</td><td>${row.d}</td><td>${row.l}</td><td>${row.gf - row.ga > 0 ? '+' : ''}${row.gf - row.ga}</td><td><b>${row.pts}</b></td></tr>`).join('')}</tbody></table>`;
  }
  function tieHTML(cup, round, pair, fallback) {
    const result = pair && L.resultOf(cup, round, ...pair);
    const name = i => pair ? esc(cupName(cup, pair[i])) : fallback[i];
    const winner = result ? L.winnerOf(result) : null;
    const line = i => `<span class="${pair && pair[i] === 0 ? 'is-me' : ''}${result && pair[i] === winner ? ' is-winner' : ''}"><em>${name(i)}</em><b>${result ? result.score[i] + (result.pens ? ` (${result.pens[i]})` : '') : ''}</b></span>`;
    return `<div class="fc-tie">${line(0)}${line(1)}</div>`;
  }
  function cupView(rating) {
    const cup = save.cup, def = L.cups[cup.id], next = L.cupNext(cup), placing = L.cupPlacing(cup);
    const semis = cup.round >= 3 ? L.cupFixtures(cup, 3) : [null, null], final = cup.round >= 4 ? L.cupFixtures(cup, 4)[0] : null, champion = L.cupChampion(cup);
    const title = `${def.name}${cup.era ? ' ' + L.eraLabel(cup.era) : ''}`;
    let main;
    if (next) {
      const rival = L.cupSide(cup, next.rival), stage = L.cupStages[next.round];
      main = fixture(rival, rating, { action: 'cup-play', value: next.rival, key: 'cup-play', label: `Play ${stage}: You against ${rival.name}, OVR ${rival.ovr}`, tag: `<span class="fc-offer-tag tag-cup">${stage}</span>`, foot: next.knockout ? 'Knockout: a draw goes to penalties' : 'Group match: win 3 points, draw 1' });
    } else {
      const text = { champion: 'Champions!', final: 'Runners-up', semi: 'Out in the semi-final', group: 'Out in the group stage' }[placing];
      const prize = def.prizes[placing];
      main = `<div class="fc-cup-result is-${placing}">${placing === 'champion' ? trophy(cup.id, 'fc-cup-won') : ''}<p><b>${text}</b><span>${prize ? `Prize: +${prize.toLocaleString('en')} coins${placing === 'champion' ? ` and a ${L.packs[def.pack].name} pack` : ''}` : 'No prize this time.'}${champion ? ` · Winner: ${esc(cupName(cup, champion))}` : ''}</span></p>
        <button type="button" class="primary" data-action="cup-close" data-key="cup-close">Done</button></div>`;
    }
    return `<div class="fc-cup">
      <div class="fc-cup-head">${trophy(cup.id, 'fc-cup-mini')}<p><b>${esc(title)}</b><span>${next ? L.cupStages[next.round] : 'Finished'} · ${cup.difficulty[0].toUpperCase() + cup.difficulty.slice(1)}</span></p>
        ${next ? `<button type="button" class="fc-withdraw" data-action="cup-withdraw" data-key="cup-withdraw">Withdraw</button>` : ''}</div>
      ${main}
      <div class="fc-groups">${tableHTML(cup, 0)}${tableHTML(cup, 1)}</div>
      <div class="fc-bracket" aria-label="Knockout rounds">
        <div class="fc-round"><p>Semi-finals</p>${tieHTML(cup, 3, semis[0], ['Group A winner', 'Group B runner-up'])}${tieHTML(cup, 3, semis[1], ['Group B winner', 'Group A runner-up'])}</div>
        <div class="fc-round"><p>Final</p>${tieHTML(cup, 4, final, ['Semi-final 1 winner', 'Semi-final 2 winner'])}</div>
        <div class="fc-round fc-champ"><p>Champion</p>${trophy(cup.id)}<b>${champion != null ? esc(cupName(cup, champion)) : '?'}</b></div>
      </div>
    </div>`;
  }
  const eventState = id => save.events[id] || { p: [0, 0, 0], won: false, ...(isSuper(id) ? { r: 0 } : {}) };
  // A Super challenge's round to play next (0 to 2), or 3 once all are won.
  const superRound = id => Math.min(3, eventState(id).r || 0);
  // Opening an event starts at its top; going back returns to the same place in the list.
  let eventScroll = 0;
  // An event page or draft that has just opened plays its entrance once;
  // later re-renders of it stay still.
  let arriving = false;
  const takeArrival = () => { const now = arriving && !reduced(); arriving = false; return now ? ' is-arriving' : ''; };
  function openEvent(id) {
    if (!eventOpen) eventScroll = viewEl.scrollTop;
    eventOpen = id;
    arriving = true;
    render('event-back');
    viewEl.scrollTop = 0;
  }
  const eventHave = id => L.eventCards[id].filter(card => owned.has(card.id)).length;
  const eventDone = id => { const event = L.eventById[id], state = eventState(id); return event.objectives.filter((objective, i) => state.p[i] >= objective.goal).length; };
  const eventSteps = id => { const event = L.eventById[id], state = eventState(id); return event.objectives.map((objective, i) => `<i class="${state.p[i] >= objective.goal ? 'on' : ''}"></i>`).join('')
    + (event.super ? [0, 1, 2].map(round => `<i class="is-final ${superRound(id) > round ? 'on' : ''}"></i>`).join('') : `<i class="is-final ${state.won ? 'on' : ''}"></i>`); };
  const isJoined = id => save.joined.includes(id);
  // An event can be joined while it has objectives left (Super events need no slot).
  const joinable = id => !isSuper(id) && !eventState(id).won && !L.eventReady(save.events, id);
  // Joins an event, first swapping `out` out if every slot is taken. Progress
  // in an event that is left is kept, but stops counting until it is joined again.
  function joinEvent(id, out = null) {
    if (!joinable(id) || isJoined(id)) return;
    if (out && isJoined(out)) save.joined = save.joined.filter(other => other !== out);
    if (save.joined.length >= L.eventSlots) return;
    save.joined.push(id);
    persist();
    render('event-leave');
    OGAudio.play('success');
    ui.announce(`Joined ${L.eventById[id].name}${out ? ` in place of ${L.eventById[out].name}` : ''}. Its objectives count in matches on Normal and Hard.`);
  }
  function leaveEvent(id) {
    if (!isJoined(id)) return;
    save.joined = save.joined.filter(other => other !== id);
    persist();
    render('event-join');
    ui.announce(`Left ${L.eventById[id].name}. Its progress is kept.`);
  }
  // A regular event's page: joined or not, and the way to join, leave, or swap.
  function joinHTML(id) {
    if (!joinable(id)) return '';
    const free = L.eventSlots - save.joined.length;
    if (isJoined(id)) return `<div class="fc-join is-joined"><p><b>Joined</b><span>These objectives count in every match you play on Normal or Hard. Leaving frees the slot and keeps your progress.</span></p>
      <button type="button" data-action="event-leave" data-value="${id}" data-key="event-leave">Leave event</button></div>`;
    if (free > 0) return `<div class="fc-join"><p><b>Not joined</b><span>Join to make these objectives count. ${free} of ${L.eventSlots} slots free; objectives count on Normal and Hard.</span></p>
      <button type="button" class="primary" data-action="event-join" data-value="${id}" data-key="event-join">Join event</button></div>`;
    return `<div class="fc-join is-full"><p><b>All ${L.eventSlots} slots taken</b><span>Swap an event out to join this one. The event you swap out keeps its progress.</span></p>
      <div class="fc-join-swap">${save.joined.map(out => `<button type="button" data-action="event-swap" data-value="${id}" data-out="${out}" data-key="event-swap-${out}">Swap out ${esc(L.eventById[out].name)}</button>`).join('')}</div></div>`;
  }
  // The joined events at the top of the Events screen, and the free slots.
  function slotsHTML() {
    const slots = Array.from({ length: L.eventSlots }, (_, i) => {
      const id = save.joined[i];
      if (!id) return '<li class="fc-evslot is-free"><b>Free slot</b><span>Open an event and join it</span></li>';
      const event = L.eventById[id];
      return `<li class="fc-evslot special-${id}" style="${eventStyle(id)}"><button type="button" data-action="event-open" data-value="${id}" data-key="evslot-${id}" aria-label="Joined: ${esc(event.name)}, ${eventDone(id)} of 3 objectives">
        <span class="fc-evslot-icon" aria-hidden="true">${eventIcon(id)}</span><span class="fc-evslot-text" aria-hidden="true"><b>${esc(event.name)}</b><span class="fc-steps">${eventSteps(id)}</span></span></button></li>`;
    }).join('');
    return `<section class="fc-evslots"><p class="fc-event-label">Your events · ${save.joined.length} of ${L.eventSlots} joined</p><ol>${slots}</ol></section>`;
  }
  // The event to show first: a challenge that is ready, then a joined event
  // (the one furthest along), then any started one, then one that changes each day.
  function featuredEvent() {
    const open = L.events.filter(event => !eventState(event.id).won);
    if (!open.length) return null;
    const ready = open.find(event => L.eventReady(save.events, event.id));
    if (ready) return ready;
    // Super events are featured only once their challenge is ready.
    open.splice(0, open.length, ...open.filter(event => !event.super));
    if (!open.length) return null;
    const mine = open.filter(event => isJoined(event.id));
    if (mine.length) return mine.sort((a, b) => eventDone(b.id) - eventDone(a.id) || eventHave(b.id) - eventHave(a.id))[0];
    const started = open.filter(event => eventDone(event.id) > 0 || eventState(event.id).p.some(value => value > 0));
    if (started.length) return started.sort((a, b) => eventDone(b.id) - eventDone(a.id) || eventHave(b.id) - eventHave(a.id))[0];
    return open[Math.floor(Date.now() / 864e5) % open.length];
  }
  function eventsView(rating) {
    if (eventOpen) return eventDetail(eventOpen, rating);
    const tile = event => {
      const state = eventState(event.id), done = eventDone(event.id), ready = !state.won && L.eventReady(save.events, event.id);
      const have = eventHave(event.id), total = L.eventCards[event.id].length, round = superRound(event.id);
      // A Super tile names its rounds instead of one twist, and its top card.
      const tag = event.super ? '3 rounds · Hard' : L.twists[event.id].tag, setup = event.super ? 'super' : L.twists[event.id].setup;
      const status = state.won ? 'Won' : ready ? (event.super ? `Round ${round + 1}` : 'Ready') : `${done}/3`, joined = isJoined(event.id);
      return `<button type="button" class="fc-event-tile special-${event.id}${event.super ? ' is-super' : ''}${state.won ? ' is-complete' : ''}${ready ? ' is-ready' : ''}${joined ? ' is-joined' : ''}" style="${eventStyle(event.id)}" data-action="event-open" data-value="${event.id}" data-key="event-${event.id}" aria-label="${esc(event.name)}${event.super ? ', Super event' : ''}${joined ? ', joined' : ''}: ${done} of 3 objectives${state.won ? ', challenge won' : ready ? (event.super ? `, round ${round + 1} of 3 ready` : ', challenge ready') : ''}, ${have} of ${total} cards, challenge: ${event.super ? 'three rounds on Hard' : esc(tag)}">
        ${scene(event.id, 'tile')}<span class="fc-event-mark" aria-hidden="true">${eventIcon(event.id)}</span>
        <span class="fc-event-top" aria-hidden="true"><span class="fc-event-emblem">${eventIcon(event.id)}</span><span class="fc-event-boost">${event.super ? `${L.rarityInfo.cosmic.gem} ${L.eventCards[event.id][0].ovr}` : `+${event.boost}`}</span></span>
        <span class="fc-event-main" aria-hidden="true"><b>${esc(event.name)}</b><span class="fc-event-blurb">${esc(event.blurb)}</span><span class="fc-event-twist twist-${setup}">${esc(tag)}</span></span>
        <span class="fc-steps" aria-hidden="true">${eventSteps(event.id)}</span>
        <span class="fc-event-foot" aria-hidden="true"><span class="fc-event-count">${have}/${total}<small> cards</small></span>${joined ? '<span class="fc-event-joined">Joined</span>' : ''}<span class="fc-event-state">${status}</span></span></button>`;
    };
    const won = L.events.filter(event => eventState(event.id).won).length, cards = L.specials.filter(card => owned.has(card.id)).length;
    const readyCount = L.events.filter(event => !eventState(event.id).won && L.eventReady(save.events, event.id)).length;
    const hero = `<section class="fc-events-hero"><div class="fc-events-title"><p class="fc-kicker">Special events</p><h3>${L.events.length} events · ${L.specials.length} cards</h3>
      <p class="fc-play-note">Join up to ${L.eventSlots} events at a time: their objectives count in matches on Normal and Hard, and each one you complete pays an event card. Finish all three to unlock the challenge. Super events need no slot: three rounds on Hard for Cosmic cards up to ${L.maxOvr}.</p></div>
      <dl class="fc-events-stats"><div><dt>Won</dt><dd>${won}<small>/${L.events.length}</small></dd></div><div><dt>Cards</dt><dd>${cards}<small>/${L.specials.length}</small></dd></div><div class="${readyCount ? 'is-ready' : ''}"><dt>Ready</dt><dd>${readyCount}</dd></div><div><dt>Joined</dt><dd>${save.joined.length}<small>/${L.eventSlots}</small></dd></div></dl></section>`;
    const pick = featuredEvent();
    const feature = pick ? (() => {
      const ready = L.eventReady(save.events, pick.id), done = eventDone(pick.id);
      const tag = ready ? 'Challenge ready' : isJoined(pick.id) || done || eventState(pick.id).p.some(value => value > 0) ? 'Keep going' : 'Event of the day';
      return `<button type="button" class="fc-event-feature special-${pick.id}${ready ? ' is-ready' : ''}" style="${eventStyle(pick.id)}" data-action="event-feature" data-value="${pick.id}" data-key="feature-${pick.id}" aria-label="${tag}: ${esc(pick.name)}, ${done} of 3 objectives, ${eventHave(pick.id)} of ${L.eventCards[pick.id].length} cards">
        ${scene(pick.id, 'feature')}<span class="fc-event-mark" aria-hidden="true">${eventIcon(pick.id)}</span><span class="fc-feature-emblem" aria-hidden="true">${eventIcon(pick.id)}</span>
        <span class="fc-feature-text" aria-hidden="true"><small>${tag}</small><b>${esc(pick.name)}</b><span>${esc(pick.blurb)}</span><span class="fc-event-twist twist-${pick.super ? 'super' : L.twists[pick.id].setup}">${esc(pick.super ? `Round ${superRound(pick.id) + 1} of 3 · ${L.twistOf(pick.id, superRound(pick.id)).line}` : L.twists[pick.id].line)}</span><span class="fc-steps">${eventSteps(pick.id)}</span></span>
        <span class="fc-feature-go" aria-hidden="true">${ready ? 'Play' : 'Open'} ›</span></button>`;
    })() : '';
    const jump = `<div class="fc-chips fc-event-jump" role="group" aria-label="Jump to a group of events">${eventGroups.map(group => {
      const list = L.events.filter(event => event.group === group), groupWon = list.filter(event => eventState(event.id).won).length;
      return `<button type="button" class="fc-chip" data-action="event-jump" data-value="${esc(group)}" data-key="event-jump-${esc(group)}">${esc(group)}<small>${groupWon}/${list.length}</small></button>`; }).join('')}</div>`;
    const sections = eventGroups.map(group => { const list = L.events.filter(event => event.group === group), groupWon = list.filter(event => eventState(event.id).won).length;
      return `<div class="fc-events-group${group === 'Super' ? ' is-super' : ''}" data-group="${esc(group)}"><p class="fc-album-sub" tabindex="-1">${group}</p><span>${group === 'Super' ? `Cosmic cards up to ${L.maxOvr} · ` : ''}${groupWon} of ${list.length} won</span></div><div class="fc-events${group === 'Super' ? ' is-super' : ''}">${list.map(tile).join('')}</div>`; }).join('');
    return `${hero}${slotsHTML()}${feature}${jump}${sections}`;
  }
  // The Packs tab's event drafts: a rail of the group's events, the chosen
  // event's title, its three pool A players, the pool A and B counters, and
  // one or ten drafts. The cards it can give are listed below.
  let draftInfo = false;
  function eventPacksView() {
    const id = packEvent, event = L.eventById[id], list = L.eventCards[id], cost = event.packCost, head = list[0];
    const hot = featuredEvent()?.id, have = eventHave(id);
    const groups = draftGroups.map(group => chip('pack-event-group', group, esc(group), event.group === group, `${group} events`)).join('');
    const rail = L.events.filter(item => item.group === event.group).map(item => {
      const got = eventHave(item.id), total = L.eventCards[item.id].length, tag = item.id === hot ? 'Hot' : got === total ? 'Complete' : `${got}/${total}`;
      return `<button type="button" class="fc-draft-tab special-${item.id}${item.id === hot ? ' is-hot' : ''}" style="${eventStyle(item.id)}" data-action="pack-event" data-value="${item.id}" data-key="pack-event-${item.id}" aria-pressed="${item.id === id}" aria-label="${esc(item.name)}: ${got} of ${total} cards${item.id === hot ? ', featured event' : ''}">
        <span class="fc-draft-tab-name" aria-hidden="true">${esc(item.name)}</span><span class="fc-draft-tab-art" aria-hidden="true">${eventIcon(item.id)}</span><span class="fc-draft-tab-tag" aria-hidden="true">${tag}</span></button>`;
    }).join('');
    const stars = L.eventFeatured(id).map((card, i) => {
      const got = owned.has(card.id);
      return `<button type="button" class="fc-draft-star rarity-${card.rarity}${got ? ' is-owned' : ''}" style="--k:${i}" data-action="card" data-value="${card.id}" data-key="star-${card.id}" aria-label="Pool A: ${esc(cardLabel(card))}${got ? ', collected' : ', not collected yet'}">
        <span class="fc-draft-star-glow" aria-hidden="true"></span><span class="fc-draft-star-kit" aria-hidden="true">${playerFigure(card)}</span>
        <span class="fc-draft-star-name${card.name.length > 14 ? ' is-longer' : card.name.length > 10 ? ' is-long' : ''}" aria-hidden="true">${esc(card.name)}</span>
        <span class="fc-draft-star-ovr" aria-hidden="true"><small>Overall</small><b>${card.ovr}</b><em>${card.pos}</em></span>
        <span class="fc-draft-star-card" aria-hidden="true">${cardFace(card)}</span>${got ? '<span class="fc-draft-star-have" aria-hidden="true">✓ Yours</span>' : ''}</button>`;
    }).join('');
    const guarantee = pool => { const left = draftsLeft(id, pool); return !poolMissing(id, pool) ? `All ${L.draftPools[pool].size} yours` : draftDue(id) === pool ? 'Next draft' : left <= 1 ? 'After pool A' : `${left} drafts`; };
    const info = draftInfo ? `<div id="fc-draft-info" class="fc-draft-info"><p>Each draft holds ${L.eventPack.size} cards. Only ${chanceText(L.draftEventChance)} of drafts hold a ${esc(event.name)} card, and it can be one you already have; the other cards are Rare or better. ${poolsText}. An event card is most often one of the other four. ${esc(head.name)} ${head.ovr} comes only from the event's challenge. Duplicates turn into coins and essence.</p>${oddsBar(L.eventPack.odds, 'Other cards')}</div>` : '';
    const cards = list.map(card => owned.has(card.id)
      ? `<button type="button" class="fc-card-button" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${esc(cardLabel(card))}">${cardFace(card)}</button>`
      : missingEventCard(card, id, card === head ? 'Challenge' : L.draftPools[L.poolOf(card)]?.name || 'Draft')).join('');
    const short = save.coins < cost ? `${(cost - save.coins).toLocaleString('en')} more coins needed for a draft` : save.coins < cost * 10 ? `${(cost * 10 - save.coins).toLocaleString('en')} more coins needed for ten` : 'Ten drafts are revealed together, best last';
    return `<div class="fc-filter"><span class="fc-filter-label" id="fc-event-group-label">Group</span><div class="fc-chips" role="group" aria-labelledby="fc-event-group-label">${groups}</div></div>
      <section class="fc-draft special-${id}${takeArrival()}" style="${eventStyle(id)}" aria-labelledby="fc-draft-title">
        <span class="fc-draft-sky" aria-hidden="true"></span>${scene(id, 'draft')}<span class="fc-draft-mark" aria-hidden="true">${eventIcon(id)}</span>
        <div class="fc-draft-rail" role="group" aria-label="${esc(event.group)} events">${rail}</div>
        <div class="fc-draft-main">
          <div class="fc-draft-head"><h3 id="fc-draft-title" class="fc-draft-title">${esc(event.name)} draft</h3>
            <button type="button" class="fc-draft-info-btn" data-action="draft-info" data-key="draft-info" aria-expanded="${draftInfo}" aria-controls="fc-draft-info" aria-label="What a draft holds">i</button>
            <button type="button" class="fc-draft-more" data-action="draft-more" data-key="draft-more"><span aria-hidden="true">⌕</span> More · ${list.length} cards</button>
            <p class="fc-draft-sub"><span class="fc-draft-sub-icon" aria-hidden="true">${eventIcon(id)}</span>${esc(event.group)} event · cards +${event.boost} · <b>${have}/${list.length}</b> collected</p></div>
          ${info}
          <div class="fc-draft-stars">${stars}</div>
          <div class="fc-draft-odds">
            <p><span class="fc-draft-pill is-star">Pool A</span><span class="fc-draft-odds-text">player guaranteed in</span><b>${guarantee('a')}</b></p>
            <p><span class="fc-draft-pill is-event">Pool B</span><span class="fc-draft-odds-text">player guaranteed in</span><b>${guarantee('b')}</b></p></div>
          <div class="fc-draft-buy">
            <button type="button" class="fc-draft-go" data-action="open-event" data-value="1" data-key="open-event" ${save.coins >= cost ? '' : 'disabled'} aria-label="1 draft for ${cost.toLocaleString('en')} coins"><b>1 draft</b><span>${coinIcon}${cost.toLocaleString('en')}</span></button>
            <button type="button" class="fc-draft-go" data-action="open-event" data-value="10" data-key="open-event-10" ${save.coins >= cost * 10 ? '' : 'disabled'} aria-label="10 drafts for ${(cost * 10).toLocaleString('en')} coins"><b>10 drafts</b><span>${coinIcon}${(cost * 10).toLocaleString('en')}</span></button></div>
          <p class="fc-draft-note">${short}</p>
        </div></section>
      <p id="fc-draft-cards" class="fc-album-sub fc-strip-title" tabindex="-1">${esc(event.name)} cards · ${have}/${list.length}</p>
      <div class="fc-card-grid fc-event-strip">${cards}</div>`;
  }
  // A card not yet collected, in its event's colours. The first card of each
  // event is the challenge reward.
  function missingEventCard(card, id, tag, button = true) {
    const head = card === L.eventCards[id][0], label = `Not collected: ${esc(card.name)}, ${card.pos}, ${card.ovr}${head ? ', challenge reward' : ''}`;
    const inner = `<span class="fc-missing-shirt" aria-hidden="true">${eventIcon(id)}</span><span class="fc-missing-pos" aria-hidden="true">${card.pos} · ${card.ovr}</span><span class="fc-missing-name" aria-hidden="true">${esc(card.name)}</span><span class="fc-missing-cost" aria-hidden="true">${tag}</span>`;
    return button ? `<button type="button" class="fc-missing is-event${head ? ' is-head' : ''} special-${id}" style="${eventStyle(id)}" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${label}">${inner}</button>`
      : `<span class="fc-missing is-event${head ? ' is-head' : ''} special-${id}" style="${eventStyle(id)}" role="img" aria-label="${label}">${inner}</span>`;
  }
  // The challenge's twist: how the match starts and what the win needs, and
  // for a goal from a kind of player, how many of the XI fit.
  const twistIcons = {
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'
  };
  const twistIcon = name => `<svg class="fc-twist-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${twistIcons[name]}</svg>`;
  const scoreWrap = text => text.replace(/\d+–\d+/g, score => `<span class="nw">${score}</span>`);
  function twistHTML(id, given) {
    // A goal that names a kind of player counts who fits; a goal of one kind
    // (a header, a free kick) names the play styles that help it.
    const twist = given || L.twists[id], count = test => lineup().filter(card => card && test(card)).length;
    const fit = twist.fits ? count(twist.fits) : null, aid = twist.aids ? count(twist.aids) : null;
    const hint = fit != null ? `<em class="${fit ? '' : 'is-none'}">${fit} of your XI ${fit === 1 ? 'fits' : 'fit'}</em>`
      : aid != null ? `<em class="${aid ? '' : 'is-quiet'}">Helps: ${esc(twist.helps.join(', '))} · ${aid} in your XI</em>` : '';
    return `<div class="fc-twist twist-${twist.setup}"><span class="fc-twist-tag">${esc(twist.tag)}</span>
      <p>${twistIcon('clock')}<span><small>Start</small><span>${scoreWrap(esc(twist.startText))}</span></span></p>
      <p>${twistIcon('target')}<span><small>To win</small><span>${scoreWrap(esc(twist.goalText))}</span>${hint}</span></p></div>`;
  }
  function objectivesHTML(id) {
    const event = L.eventById[id], state = eventState(id);
    return event.objectives.map((objective, i) => { const value = state.p[i], done = value >= objective.goal;
      return `<li class="${done ? 'is-done' : ''}"><span class="fc-obj-num" aria-hidden="true">${done ? '✓' : i + 1}</span><span class="fc-obj-main"><span>${esc(objective.text)}${done ? '<span class="sr-only"> (done)</span>' : ''}</span><span class="fc-xp" aria-hidden="true"><i style="width:${Math.min(100, value / objective.goal * 100).toFixed(0)}%"></i></span></span><small>${value}/${objective.goal}</small></li>`; }).join('');
  }
  // A Super event's page: its objectives, then its three rounds, each with
  // its twist, how strong the side will be, and the Cosmic card it pays.
  function superDetail(id, rating) {
    const event = L.eventById[id], state = eventState(id), list = L.eventCards[id], head = list[0], ready = L.eventReady(save.events, id);
    const round = superRound(id), have = eventHave(id), playable = ready && !state.won;
    const cardButton = (card, key) => `<button type="button" class="fc-card-button" data-action="card" data-value="${card.id}" data-key="${key}" aria-label="${esc(cardLabel(card))}">${cardFace(card)}</button>`;
    const rounds = [0, 1, 2].map(r => {
      const twist = L.twistOf(id, r), prize = L.superPrize(id, r), won = round > r, current = !state.won && round === r;
      const side = rating.complete ? L.superTarget(id, r, rating.ovr) : L.superFloor[r];
      const status = won ? 'Won' : current ? (playable ? 'Next' : 'Locked') : 'Later';
      return `<li class="fc-round${won ? ' is-won' : ''}${current ? ' is-current' : ''}">
        <div class="fc-round-card">${owned.has(prize.id) ? cardButton(prize, `round-card-${r}`) : missingEventCard(prize, id, `Round ${r + 1}`, false)}</div>
        <div class="fc-round-side"><p class="fc-round-title"><b>Round ${r + 1}</b><span class="fc-round-state">${status}</span></p>${twistHTML(id, twist)}
          <p class="fc-round-meta"><span>Their XI <b>${rating.complete ? '≈' : '≥'} ${side}</b></span><span>Prize <b>${esc(prize.name)} ${prize.ovr}</b></span></p></div></li>`;
    }).join('');
    const next = L.superPrize(id, Math.min(2, round));
    const action = state.won ? `<p class="fc-challenge-text">All three rounds won. ${esc(head.name)} ${head.ovr} is yours.</p>`
      : `<button type="button" class="primary fc-challenge-go" data-action="event-play" data-value="${id}" data-key="event-play" ${playable ? '' : 'disabled'}>${playable ? '' : '🔒 '}Round ${round + 1} of 3: ${esc(event.name)} XI · win ${esc(next.name)} ${next.ovr}</button>
        <p class="fc-note">${playable ? 'Every round is played on Hard against a side built from the strongest cards in the game. Lose, and you can play the round again.' : 'Complete all three objectives to unlock the rounds. Every round is played on Hard.'}</p>`;
    const cards = list.map(card => owned.has(card.id) ? cardButton(card, `card-${card.id}`) : missingEventCard(card, id, `Round ${3 - list.indexOf(card)}`)).join('');
    return `<div class="fc-event is-super special-${id}${takeArrival()}" style="${eventStyle(id)}">
      <section class="fc-event-head">${scene(id, 'head')}<span class="fc-event-mark" aria-hidden="true">${eventIcon(id)}</span>
        <div class="fc-event-head-top"><button type="button" data-action="event-back" data-key="event-back">← Events</button><span class="fc-event-boost">${L.rarityInfo.cosmic.gem} Cosmic · up to ${head.ovr}</span></div>
        <div class="fc-event-head-main"><span class="fc-feature-emblem" aria-hidden="true">${eventIcon(id)}</span><p><small>Super event</small><b>${esc(event.name)}</b><span>${esc(event.blurb)}</span></p></div>
        <div class="fc-event-head-meta"><span>${have} / ${list.length} cards</span><span class="fc-xp" aria-hidden="true"><i style="width:${(have / list.length * 100).toFixed(1)}%"></i></span><span>${state.won ? 'Won' : ready ? `Round ${round + 1} of 3` : `${eventDone(id)} / 3 objectives`}</span></div></section>
      <p class="fc-event-label">Objectives · each pays ${coinIcon}${superObjectiveCoins.toLocaleString('en')}</p>
      <ol class="fc-objectives">${objectivesHTML(id)}</ol>
      <p class="fc-event-label">Three rounds</p>
      <ol class="fc-rounds">${rounds}</ol>
      <div class="fc-super-go${playable ? ' is-ready' : ''}">${action}</div>
      <p class="fc-event-label">${esc(event.name)} cards · ${have} / ${list.length}</p>
      <p class="fc-note">Cosmic cards come only from these rounds: no pack, draft, or market has them.</p>
      <div class="fc-card-grid">${cards}</div>
    </div>`;
  }
  function eventDetail(id, rating) {
    if (isSuper(id)) return superDetail(id, rating);
    const event = L.eventById[id], state = eventState(id), list = L.eventCards[id], head = list[0], ready = L.eventReady(save.events, id);
    const left = list.slice(1).filter(card => !owned.has(card.id)).length, have = eventHave(id);
    const goals = objectivesHTML(id);
    const headCard = owned.has(head.id)
      ? `<button type="button" class="fc-card-button" data-action="card" data-value="${head.id}" data-key="challenge-card" aria-label="${esc(cardLabel(head))}">${cardFace(head)}</button>`
      : missingEventCard(head, id, 'Challenge', false);
    const challenge = state.won ? `<p class="fc-challenge-text">Challenge won. ${esc(head.name)} is yours.</p>`
      : `<p class="fc-challenge-text">${ready ? `Beat the ${esc(event.name)} XI to win ${esc(head.name)} ${head.ovr}.` : `Complete all three objectives to unlock the challenge: beat the ${esc(event.name)} XI to win ${esc(head.name)} ${head.ovr}.`}</p>
        <button type="button" class="primary fc-challenge-go" data-action="event-play" data-value="${id}" data-key="event-play" ${ready ? '' : 'disabled'}>${ready ? '' : '🔒 '}Challenge: ${esc(event.name)} XI · win ${esc(head.name)} ${head.ovr}</button>`;
    const cards = list.map(card => owned.has(card.id)
      ? `<button type="button" class="fc-card-button" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${esc(cardLabel(card))}">${cardFace(card)}</button>`
      : missingEventCard(card, id, card === head ? 'Challenge' : 'Objective')).join('');
    return `<div class="fc-event special-${id}${takeArrival()}" style="${eventStyle(id)}">
      <section class="fc-event-head">${scene(id, 'head')}<span class="fc-event-mark" aria-hidden="true">${eventIcon(id)}</span>
        <div class="fc-event-head-top"><button type="button" data-action="event-back" data-key="event-back">← Events</button><span class="fc-event-boost">Cards +${event.boost}</span></div>
        <div class="fc-event-head-main"><span class="fc-feature-emblem" aria-hidden="true">${eventIcon(id)}</span><p><small>${esc(event.group)} event</small><b>${esc(event.name)}</b><span>${esc(event.blurb)}</span></p></div>
        <div class="fc-event-head-meta"><span>${have} / ${list.length} cards</span><span class="fc-xp" aria-hidden="true"><i style="width:${(have / list.length * 100).toFixed(1)}%"></i></span><span>${state.won ? 'Won' : `${eventDone(id)} / 3 objectives`}</span></div></section>
      <p class="fc-event-label">Objectives</p>
      <ol class="fc-objectives">${goals}</ol>
      ${joinHTML(id)}
      <section class="fc-challenge${ready && !state.won ? ' is-ready' : ''}${state.won ? ' is-won' : ''}"><div class="fc-challenge-card">${headCard}</div>
        <div class="fc-challenge-side"><p class="fc-event-label">Challenge</p>${twistHTML(id)}${challenge}</div></section>
      <div class="fc-event-actions">
        <button type="button" class="fc-event-pack-go" data-action="event-pack" data-value="${id}" data-key="event-pack" ${save.coins >= event.packCost ? '' : 'disabled'}>Draft · ${coinIcon}${event.packCost.toLocaleString('en')}</button>
        <p class="fc-note">A draft holds three cards, and only ${chanceText(L.draftEventChance)} of drafts hold a ${esc(event.name)} card; the rest are Rare or better. ${left ? `You are missing ${left} of its cards (not counting ${esc(head.name)}), but a draft can repeat one you have.` : 'You have every card it can give, so any it gives will be a duplicate.'} ${poolsText}. Event cards can also turn up in Premium and Legend packs.</p></div>
      <p class="fc-event-label">${esc(event.name)} cards · ${have} / ${list.length}</p>
      <div class="fc-card-grid">${cards}</div>
    </div>`;
  }
  // The squad builder's picker: search plus position, rarity, era, event,
  // and sort filters. Position and search start fresh for each slot; the
  // other filters stay for the session, so a squad can be built from, say,
  // event cards alone. On short boards the filters fold behind a Filters
  // button, so the list still shows without scrolling.
  const pickShows = [['FIT', 'Fits', 'Natural fits'], ['ALL', 'All', 'All positions'], ['GK', 'GK', 'Goalkeepers'], ['DEF', 'DEF', 'Defenders'], ['MID', 'MID', 'Midfielders'], ['ATT', 'ATT', 'Attackers']];
  const pickSorts = [['fit', 'Best here'], ['ovr', 'Highest OVR'], ['name', 'Name A–Z'], ['new', 'Newest']];
  const pickFiltered = () => picker.show !== 'FIT' || pickFilter.rarity !== 'ALL' || pickFilter.era !== 'ALL' || pickFilter.events || Boolean(picker.query.trim());
  const pickSelect = (name, label, value, options) => `<select class="fc-pick-select${value !== 'ALL' && name !== 'sort' ? ' is-set' : ''}" data-pick="${name}" data-key="pick-${name}" aria-label="${label}">${options.map(([id, text]) => `<option value="${esc(id)}"${id === value ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select>`;
  function pickerSheet() {
    const pos = slotPos();
    const shows = pickShows.map(([id, label, name]) => chip('pick-show', id, label, picker.show === id, id === 'FIT' ? `Natural fits for ${pos}` : name)).join('');
    const rarities = pickSelect('rarity', 'Rarity', pickFilter.rarity, [['ALL', 'Rarity'], ...L.rarities.map(rarity => [rarity.id, rarity.name])]);
    const eras = pickSelect('era', 'Era', pickFilter.era, [['ALL', 'Era'], ...L.eras.map(era => [era, `${L.eraLabel(era)} era`])]);
    const sorts = pickSelect('sort', 'Sort', pickFilter.sort, pickSorts.map(([id, label]) => [id, id === 'fit' ? `Best at ${pos}` : label]));
    const { count, rows } = pickerResults();
    const on = (picker.show !== 'FIT') + (pickFilter.rarity !== 'ALL') + (pickFilter.era !== 'ALL') + pickFilter.events;
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">Choose ${pos}</b>
      <button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-pick">
        <div class="fc-pick-search"><input id="fc-pick-search" type="search" value="${esc(picker.query)}" placeholder="Search players" aria-label="Search players by name, club, nation, or event" data-key="pick-search" autocomplete="off" spellcheck="false" enterkeyhint="search">
          <button type="button" class="fc-pick-more" data-action="pick-more" data-key="pick-more" aria-expanded="${picker.more}" aria-controls="fc-pick-tools" aria-label="Filters${on ? `, ${on} on` : ''}">Filters${on ? `<span class="fc-pick-on" aria-hidden="true">${on}</span>` : ''}</button></div>
        <div id="fc-pick-tools" class="fc-pick-tools${picker.more ? ' is-open' : ''}"><div class="fc-chips fc-pick-shows" role="group" aria-label="Position">${shows}</div>
        <div class="fc-pick-filters">${rarities}${eras}<button type="button" class="fc-chip" data-action="pick-events" data-key="pick-events" aria-pressed="${pickFilter.events}">Event cards</button></div></div>
        <div class="fc-pick-count"><p id="fc-pick-count" aria-live="polite">${count}</p><button type="button" id="fc-pick-clear" data-action="pick-clear" data-key="pick-clear" aria-label="Clear search and filters" ${pickFiltered() ? '' : 'hidden'}>Clear</button>${sorts}</div>
        <div id="fc-pick-results">${rows}</div></div>`;
  }
  const slotPos = () => L.formations[save.formation][picker.slot][0];
  function pickerResults() {
    const pos = slotPos(), cards = lineup(), filtered = pickFiltered();
    const list = L.squadChoices(save.owned.map(cardOf), pos, { ...pickFilter, show: picker.show, query: picker.query });
    const shown = list.slice(0, 150);
    const rows = shown.map(card => {
      const at = save.xi.indexOf(card.id), level = L.fit(card.pos, pos);
      const clash = at < 0 && cards.some((other, j) => other && j !== picker.slot && L.person(other) === L.person(card));
      const tag = at === picker.slot ? 'Current' : at >= 0 ? 'In XI · swap' : clash ? 'Already in XI' : level === 'exact' ? '' : level === 'near' ? 'Nearby' : 'Out of position';
      return `<button type="button" class="fc-row" data-action="assign" data-value="${card.id}" data-key="row-${card.id}" ${clash || at === picker.slot ? 'disabled' : ''} aria-label="${esc(cardLabel(card))}${tag ? ', ' + tag : ''}">
        <span class="fc-row-ovr rarity-${card.rarity}${card.special ? ` special special-${card.special}` : ''}" aria-hidden="true">${card.ovr}<i>${card.special ? eventIcon(card.special) : L.rarityInfo[card.rarity].gem}</i></span><span class="fc-row-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span>
        <span class="fc-row-main" aria-hidden="true"><b>${esc(card.name)}</b><span>${flag(card.nation)} ${card.pos} · ${L.eraLabel(card.era)} · ${esc(card.club)}${card.special ? ` · ${esc(L.eventById[card.special].name)}` : ''}</span></span>
        <span class="fc-row-tag" aria-hidden="true">${tag}</span></button>`;
    }).join('');
    const players = n => n === 1 ? '1 player' : `${n.toLocaleString('en')} players`;
    const count = !list.length ? (filtered ? 'No players match.' : '') : list.length > shown.length ? `Best ${shown.length} of ${players(list.length)}` : filtered ? `${players(list.length)} found` : players(list.length);
    const empty = filtered ? '<p class="fc-empty">No players match these filters. Try another search, or clear the filters.</p>'
      : '<p class="fc-empty">No players for this position yet. Open packs to find some, or show all positions.</p>';
    return { count, rows: rows || empty };
  }
  // Typing updates the list and count only, so the search box keeps its place.
  function updatePicker() {
    const { count, rows } = pickerResults();
    $('fc-pick-results').innerHTML = rows;
    $('fc-pick-count').textContent = count;
    $('fc-pick-clear').hidden = !pickFiltered();
  }
  // Play styles in the detail sheet: icon, name, and what each does in a match.
  function playStylesHTML(card) {
    const styles = L.stylesOf(card);
    if (!styles.length) return '<div class="fc-playstyles"><p><b>Play styles</b></p><p class="fc-note">None yet. The best players have up to three.</p></div>';
    return `<div class="fc-playstyles"><p><b>Play styles</b>${styles[0].plus ? '<span>+ event boost</span>' : ''}</p><ul>${styles.map(({ id, plus }) => { const style = L.playStyleById[id];
      return `<li${plus ? ' class="is-plus"' : ''}>${styleIcon(id)}<span><b>${style.name}${plus ? '+' : ''}</b><small>${style.text}</small></span></li>`; }).join('')}</ul></div>`;
  }
  // Games, goals, and assists for your club.
  function clubStats(card) {
    const [apps, goals, assists] = save.stats[card.id] || [0, 0, 0];
    return `<p class="fc-club-stats" aria-label="For your club: ${apps} games, ${goals} goals, ${assists} assists"><span aria-hidden="true"><b>${apps}</b> games</span><span aria-hidden="true"><b>${goals}</b> goals</span><span aria-hidden="true"><b>${assists}</b> assists</span></p>`;
  }
  function careerPath(card) {
    const career = L.careerOf(card), self = card.base || card.id, next = owned.has(card.id) ? L.evolutionOf(card)?.target : null;
    if (career.length < 2) return '<p class="fc-note">This is the only version of this player.</p>';
    return `<ol class="fc-career-path" aria-label="Career">${career.map(version => `<li><button type="button" class="fc-career-step${version.id === self ? ' is-current' : ''}${owned.has(version.id) ? ' is-owned' : ''}${version === next ? ' is-next' : ''}" data-action="card" data-value="${version.id}" data-key="career-${version.id}" aria-label="${esc(version.club)}, ${version.year}, rated ${version.ovr}${version.id === self ? ', this card' : owned.has(version.id) ? ', in your collection' : ''}${version === next ? ', next evolution' : ''}">
      <span class="fc-row-ovr rarity-${version.rarity}" aria-hidden="true">${version.ovr}</span><span class="fc-career-club" aria-hidden="true">${esc(version.club)}</span><small aria-hidden="true">${version.year}</small></button></li>`).join('')}</ol>`;
  }
  // The six stats as a hexagon, on a scale of 0 to 100 (higher stats reach the edge).
  function statRadar(card, names) {
    const point = (i, share) => { const angle = -Math.PI / 2 + i * Math.PI / 3; return `${(60 + Math.cos(angle) * 44 * share).toFixed(1)},${(60 + Math.sin(angle) * 44 * share).toFixed(1)}`; };
    const grid = [1, .75, .5, .25].map(share => `<polygon points="${names.map((_, i) => point(i, share)).join(' ')}"/>`).join('');
    const spokes = names.map((_, i) => `<line x1="60" y1="60" x2="${point(i, 1).split(',')[0]}" y2="${point(i, 1).split(',')[1]}"/>`).join('');
    const shape = card.stats.map((value, i) => point(i, Math.max(.06, Math.min(100, value) / 100))).join(' ');
    const labels = names.map((name, i) => { const [x, y] = point(i, 1.24).split(','); return `<text x="${x}" y="${Number(y) + 3}">${name}</text>`; }).join('');
    return `<svg class="fc-radar rarity-${card.rarity}" viewBox="0 0 120 120" aria-hidden="true"><g class="fc-radar-grid">${grid}${spokes}</g><polygon class="fc-radar-shape" points="${shape}"/>${labels}</svg>`;
  }
  // The card spins in once when a player's sheet opens, not on every redraw.
  let spunIn = null;
  function detailSheet() {
    const card = L.byId[detail], have = owned.has(detail);
    const names = card.pos === 'GK' ? L.statNames.keeper : L.statNames.outfield, inXI = save.xi.includes(card.id);
    let actionsHTML;
    if (card.special) {
      const event = L.eventById[card.special], base = L.byId[card.base];
      const prize = !L.tradeable(card);
      actionsHTML = `<div class="fc-detail-actions"><p class="fc-note">${esc(event.name)} special: ${esc(base.club)} ${base.year} (${base.ovr}) +${card.ovr - base.ovr}. ${have ? `Event cards cannot be dissolved or evolved${prize ? '.' : ', but they can be sold.'}` : event.super ? `The prize for winning round ${3 - L.eventCards[event.id].indexOf(card)} of the ${esc(event.name)} Super event.` : prize ? `The prize for winning the ${esc(event.name)} challenge.` : `Earn it in the ${esc(event.name)} event, or buy it.`}</p>
        ${marketBlock(card, have)}
        <button type="button" data-action="event-go" data-value="${event.id}" data-key="event-go">Open ${esc(event.name)}</button>
        <div class="fc-evo"><p><b>Career</b></p>${careerPath(card)}</div></div>`;
    } else if (!have) {
      const cost = L.essence[card.rarity].craft;
      actionsHTML = `<div class="fc-detail-actions"><p class="fc-note">Not in your collection yet. You have ${gemIcon} ${save.essence.toLocaleString('en')} essence.</p>
        <div class="fc-market-buttons"><button type="button" class="${save.essence >= cost ? 'primary' : ''}" data-action="craft" data-value="${card.id}" data-key="craft" ${save.essence >= cost ? '' : 'disabled'}>Craft · ${gemIcon} ${cost}</button>${marketBlock(card, have)}</div>
        <div class="fc-evo"><p><b>Career</b></p>${careerPath(card)}</div></div>`;
    } else {
      const { xp, evo, ready } = evoInfo(card.id);
      let evolveHTML = '<p class="fc-note">No better version comes later in this career.</p>';
      if (evo) {
        const target = evo.target, affordable = save.essence >= evo.cost;
        evolveHTML = `<span class="fc-xp" aria-hidden="true"><i style="width:${Math.min(100, xp / evo.xpNeeded * 100).toFixed(0)}%"></i></span>
          <button type="button" class="${ready && affordable ? 'primary' : ''}" data-action="evolve" data-value="${card.id}" data-key="evolve" ${ready && affordable ? '' : 'disabled'}>Evolve into ${esc(target.club)} · ${target.ovr} · ${gemIcon} ${evo.cost}</button>
          <p class="fc-note">${owned.has(target.id) ? `You already have ${esc(target.club)} ${esc(target.name)}.` : xp < evo.xpNeeded ? `${evo.xpNeeded - xp} more XP needed. Players earn XP in your XI.` : affordable ? 'Ready to evolve.' : `${evo.cost - save.essence} more essence needed.`}</p>`;
      }
      const dissolveHTML = inSquads().has(card.id) ? `<p class="fc-note">Players in a squad cannot be dissolved.${inXI ? '' : ' This one is in another of your squads.'}</p>`
        : `<button type="button" class="fc-dissolve" data-action="dissolve" data-value="${card.id}" data-key="dissolve" ${owned.size <= 11 ? 'disabled' : ''}>Dissolve · +${L.essence[card.rarity].dissolve} ${gemIcon}</button>`;
      actionsHTML = `<div class="fc-detail-actions"><div class="fc-evo"><p><b>Career</b><span>${evo ? `XP ${Math.min(xp, evo.xpNeeded)} / ${evo.xpNeeded}` : ''}</span></p>${careerPath(card)}${evolveHTML}</div>${marketBlock(card, have)}${dissolveHTML}</div>`;
    }
    const from = evolvedFrom && flash === card.id ? `<p class="fc-evolved-from">Evolved from ${esc(evolvedFrom.club)} ${esc(evolvedFrom.name)} · ${evolvedFrom.ovr}</p>` : '';
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">${esc(card.name)}</b><button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-detail"><div class="fc-spin" title="Drag to spin the card"><div class="fc-spin-inner${spunIn === detail ? '' : ' is-intro'}">${cardFace(card, `is-big${have ? '' : ' is-ghost'}${flash === card.id ? ' is-flash' : ''}`)}<span class="fc-back fc-spin-back" aria-hidden="true"><span class="fc-back-mark"></span></span></div><span class="fc-spin-hint" aria-hidden="true">⟲ Drag to spin</span></div>
        <div class="fc-detail-info">${from}<div class="fc-stat-block">${statRadar(card, names)}<dl class="fc-stats">${names.map((name, i) => `<div class="${card.stats[i] >= 85 ? 'is-high' : card.stats[i] >= 70 ? 'is-mid' : 'is-low'}" style="--v:${card.stats[i]}%"><dt>${name}</dt><dd>${card.stats[i]}</dd></div>`).join('')}</dl></div>
        <p>${L.rarityInfo[card.rarity].gem} ${L.rarityInfo[card.rarity].name} · ${esc(nationName(card.nation))} · ${L.eraLabel(card.era)} · ${card.year}<br>${esc(card.club)}${inXI ? ' · In your XI' : ''}</p>
        ${have ? clubStats(card) : ''}${playStylesHTML(card)}${actionsHTML}</div>
      </div>`;
  }

  // ---- Squads: several named XIs; matches use the active one ----
  function squadsSheet() {
    const full = save.squads.length >= maxSquads;
    const rows = save.squads.map((squad, i) => {
      const mine = i === save.active, formation = mine ? save.formation : squad.formation, cards = (mine ? save.xi : squad.xi).map(id => id ? cardOf(id) : null);
      const rating = L.rate(cards, formation), count = cards.filter(Boolean).length;
      if (renaming === i) return `<li class="fc-squad-item is-editing"><form class="fc-name-form" data-action="squad-save-name" data-value="${i}">
        <label class="sr-only" for="fc-rename">New name for ${esc(squad.name)}</label><input id="fc-rename" name="name" maxlength="24" value="${esc(squad.name)}" data-key="rename-input" autocomplete="off" required>
        <button type="submit" class="primary" data-key="rename-save">Save</button><button type="button" data-action="squad-cancel" data-key="rename-cancel">Cancel</button></form></li>`;
      return `<li class="fc-squad-item${mine ? ' is-active' : ''}">
        <button type="button" class="fc-squad-pick" data-action="squad-pick" data-value="${i}" data-key="squad-pick-${i}" aria-label="${esc(squad.name)}: ${formation}, OVR ${rating.ovr}, chemistry ${rating.chem}, ${count} of 11 players${mine ? ', active squad' : ''}">
          <span class="fc-squad-kit" aria-hidden="true">${shirt(teamKit({ kind: 'club', lineup: cards }))}</span><span class="fc-squad-info" aria-hidden="true"><b>${esc(squad.name)}</b><small>${formation} · OVR ${rating.ovr || '–'} · Chem ${rating.chem} · ${count}/11</small></span>${mine ? '<span class="fc-squad-tag" aria-hidden="true">Active</span>' : ''}</button>
        <button type="button" class="fc-squad-small" data-action="squad-rename" data-value="${i}" data-key="squad-rename-${i}" aria-label="Rename ${esc(squad.name)}">Rename</button>
        <button type="button" class="fc-squad-small" data-action="squad-delete" data-value="${i}" data-key="squad-delete-${i}" aria-label="Delete ${esc(squad.name)}" ${save.squads.length < 2 ? 'disabled' : ''}>Delete</button></li>`;
    }).join('');
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">Squads</b><button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-squads">
        <form class="fc-name-form fc-squad-new" data-action="squad-new"><label for="fc-new-squad">New squad</label>
          <input id="fc-new-squad" name="name" maxlength="24" placeholder="Name it, e.g. Dream Team" data-key="new-squad-name" autocomplete="off" ${full ? 'disabled' : ''}>
          <span class="fc-name-buttons"><button type="submit" class="primary" name="mode" value="copy" data-key="new-squad-copy" ${full ? 'disabled' : ''}>Copy this XI</button><button type="submit" name="mode" value="empty" data-key="new-squad-empty" ${full ? 'disabled' : ''}>Start empty</button></span></form>
        <p class="fc-note">${full ? `You have ${maxSquads} squads, the most allowed. Delete one to make another.` : `Up to ${maxSquads} squads, each with its own name, formation, and players. Matches use the active squad. Players in any squad cannot be dissolved.`}</p>
        <ul class="fc-squad-list" aria-label="Your squads">${rows}</ul>
      </div>`;
  }
  // Saves the working formation and XI into the active squad.
  function keepSquad() { save.squads[save.active] = { name: squadName(), formation: save.formation, xi: save.xi.slice(), manager: save.squads[save.active].manager || null }; }
  function useSquad(i) {
    save.active = i;
    save.formation = save.squads[i].formation;
    save.xi = save.squads[i].xi.slice();
    offerList = null;
  }
  function switchSquad(i) {
    if (!save.squads[i]) return;
    if (i !== save.active) { keepSquad(); useSquad(i); persist(); OGAudio.play('move'); }
    squadsOpen = formationOpen = managerOpen = false;
    view = 'squad';
    render('squad-name');
    const rating = myRating();
    ui.announce(`${squadName()} is your squad. ${save.formation}, OVR ${rating.ovr}, chemistry ${rating.chem}.`);
  }
  function createSquad(name, mode) {
    if (save.squads.length >= maxSquads) return;
    keepSquad();
    const clean = cleanName(name) || `Squad ${save.squads.length + 1}`;
    save.squads.push({ name: clean, formation: save.formation, xi: mode === 'empty' ? Array(11).fill(null) : save.xi.slice(), manager: save.squads[save.active].manager || null });
    useSquad(save.squads.length - 1);
    persist();
    OGAudio.play('success');
    squadsOpen = false;
    view = 'squad';
    render(mode === 'empty' ? 'slot-0' : 'squad-name');
    ui.announce(`${clean} created${mode === 'empty' ? ' with no players: tap a position to pick one, or use Best XI' : ' as a copy of your XI'}.`);
  }
  function renameSquad(i, name) {
    const clean = cleanName(name);
    if (!save.squads[i] || !clean) return;
    keepSquad();
    save.squads[i].name = clean;
    renaming = null;
    persist();
    render(`squad-rename-${i}`);
    ui.announce(`Squad renamed ${clean}.`);
  }
  function deleteSquad(i) {
    if (!save.squads[i] || save.squads.length < 2) return;
    keepSquad();
    const [gone] = save.squads.splice(i, 1);
    if (save.active === i) useSquad(Math.min(i, save.squads.length - 1));
    else if (save.active > i) save.active--;
    persist();
    OGAudio.play('move');
    render('new-squad-name');
    ui.announce(`${gone.name} deleted. ${squadName()} is your squad.`);
  }

  // ---- Lab: evolve players, craft missing cards, dissolve spares ----
  function labRow(card, action, text, bar = '') {
    return `<div class="fc-lab-row"><button type="button" class="fc-lab-card" data-action="card" data-value="${card.id}" data-key="lab-card-${card.id}" aria-label="${esc(cardLabel(card))}">
      <span class="fc-row-ovr rarity-${card.rarity}" aria-hidden="true">${card.ovr}<i>${L.rarityInfo[card.rarity].gem}</i></span><span class="fc-row-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span>
      <span class="fc-row-main" aria-hidden="true"><b>${esc(card.name)}</b><span>${text}</span>${bar}</span></button>${action}</div>`;
  }
  function labView() {
    const modes = [['evolve', 'Evolve'], ['craft', 'Craft'], ['dissolve', 'Dissolve']].map(([id, label]) => `<button type="button" data-action="lab-mode" data-value="${id}" data-key="lab-mode-${id}" aria-pressed="${labMode === id}">${label}</button>`).join('');
    const body = labMode === 'evolve' ? evolveList() : labMode === 'craft' ? craftList() : dissolveList();
    return `<div class="fc-lab"><div class="fc-lab-head"><p class="fc-essence"><span aria-hidden="true">${gemIcon}</span><b>${save.essence.toLocaleString('en')}</b> essence</p><div class="fc-seg" role="group" aria-label="Lab">${modes}</div></div>${body}</div>`;
  }
  function evolveList() {
    const inXI = new Set(save.xi.filter(Boolean));
    const list = save.owned.map(evoInfo).filter(info => info.evo);
    list.sort((a, b) => b.ready - a.ready || inXI.has(b.card.id) - inXI.has(a.card.id) || b.xp / b.evo.xpNeeded - a.xp / a.evo.xpNeeded || b.evo.target.ovr - a.evo.target.ovr);
    const rows = list.map(({ card, xp, evo, ready }) => {
      const target = evo.target, mine = owned.has(target.id);
      const text = `${esc(card.club)} → ${esc(target.club)} ${target.ovr} · ${mine ? 'already owned' : `XP ${Math.min(xp, evo.xpNeeded)}/${evo.xpNeeded}`}${inXI.has(card.id) ? ' · XI' : ''}`;
      const bar = `<span class="fc-xp"><i style="width:${Math.min(100, xp / evo.xpNeeded * 100).toFixed(0)}%"></i></span>`;
      const action = mine ? '<span class="fc-lab-tag">Owned</span>'
        : `<button type="button" class="fc-lab-action${ready ? ' is-ready' : ''}" data-action="evolve" data-value="${card.id}" data-key="evolve-${card.id}" ${ready && save.essence >= evo.cost ? '' : 'disabled'} aria-label="Evolve ${esc(card.club)} ${esc(card.name)} into ${esc(target.club)}, rated ${target.ovr}, for ${evo.cost} essence${ready ? '' : `, needs ${evo.xpNeeded} XP`}">Evolve<small>${gemIcon} ${evo.cost}</small></button>`;
      return labRow(card, action, text, bar);
    }).join('');
    return `<p class="fc-lab-note">A card evolves into the same player's next, better version: Santos Neymar becomes Barcelona Neymar. Play it in your XI for XP (1 per match, 1 for a win, 2 per goal, 1 per assist), then pay essence.</p>
      <div class="fc-lab-list">${rows || '<p class="fc-empty">None of your cards has a better later version yet. Early-career cards come from packs or crafting.</p>'}</div>`;
  }
  function craftList() {
    const eraChips = ['ANY', ...L.eras].map(era => chip('lab-era', era, era === 'ANY' ? 'Any' : L.eraLabel(era), labFilter.era === era, era === 'ANY' ? 'Any era' : era)).join('');
    const nationChips = ['ANY', ...L.regions].map(code => chip('lab-nation', code, regionIcon(code) + `<span>${code === 'ANY' ? 'Any' : code === 'WLD' ? 'World' : code}</span>`, labFilter.nation === code, L.regionName(code))).join('');
    const missing = L.pool(labFilter).filter(card => !owned.has(card.id)).sort((a, b) => b.ovr - a.ovr), shown = missing.slice(0, 60);
    const rows = shown.map(card => {
      const cost = L.essence[card.rarity].craft;
      return labRow(card, `<button type="button" class="fc-lab-action" data-action="craft" data-value="${card.id}" data-key="craft-${card.id}" ${save.essence >= cost ? '' : 'disabled'} aria-label="Craft ${esc(card.name)} for ${cost} essence">Craft<small>${gemIcon} ${cost}</small></button>`,
        `${flag(card.nation)} ${card.pos} · ${L.eraLabel(card.era)} · ${esc(card.club)}`);
    }).join('');
    return `<div class="fc-filter"><span class="fc-filter-label" id="fc-lab-era-label">Era</span><div class="fc-chips" role="group" aria-labelledby="fc-lab-era-label">${eraChips}</div></div>
      <div class="fc-filter"><span class="fc-filter-label" id="fc-lab-nation-label">Nation</span><div class="fc-chips" role="group" aria-labelledby="fc-lab-nation-label">${nationChips}</div></div>
      <div class="fc-lab-list">${rows || '<p class="fc-empty">You have every card in this selection.</p>'}</div>
      ${missing.length > shown.length ? `<p class="fc-empty">Showing the best ${shown.length} of ${missing.length} missing cards. Pick an era or a nation to see more.</p>` : ''}`;
  }
  function dissolveList() {
    const inXI = inSquads();
    const spares = save.owned.filter(id => !inXI.has(id) && !L.byId[id].special).map(cardOf).sort((a, b) => a.ovr - b.ovr || a.name.localeCompare(b.name));
    const commons = spares.filter(card => card.rarity === 'common');
    const bulk = commons.length > 1 && owned.size - commons.length >= 11
      ? `<button type="button" class="fc-bulk" data-action="dissolve-commons" data-key="dissolve-commons">Dissolve all ${commons.length} spare Commons · +${commons.length * L.essence.common.dissolve} ${gemIcon}</button>` : '';
    const rows = spares.map(card => labRow(card, `<button type="button" class="fc-lab-action" data-action="dissolve" data-value="${card.id}" data-key="dissolve-${card.id}" ${owned.size <= 11 ? 'disabled' : ''} aria-label="Dissolve ${esc(card.name)} for ${L.essence[L.byId[card.id].rarity].dissolve} essence">Dissolve<small>+${L.essence[L.byId[card.id].rarity].dissolve} ${gemIcon}</small></button>`,
      `${flag(card.nation)} ${card.pos} · ${L.eraLabel(card.era)} · ${esc(card.club)}`)).join('');
    return `<p class="fc-lab-note">Dissolving removes a card from your album for essence. Players in any of your squads are kept.</p>${bulk}
      <div class="fc-lab-list">${rows || '<p class="fc-empty">No spare cards. Everyone you own is in one of your squads.</p>'}</div>`;
  }
  // Destructive Lab actions need a second tap within four seconds.
  function confirmFirst(el, key, run) {
    if (armed === key) { clearTimeout(armTimer); armed = null; run(); return; }
    clearTimeout(armTimer);
    armed = key;
    el.textContent = 'Tap again to confirm';
    el.classList.add('is-armed');
    armTimer = setTimeout(() => { armed = null; render(); }, 4000);
  }
  function dissolve(ids) {
    const locked = inSquads(), keep = ids.filter(id => owned.has(id) && !locked.has(id) && !L.byId[id].special);
    if (!keep.length || owned.size - keep.length < 11) return;
    const gained = keep.reduce((sum, id) => sum + L.essence[L.byId[id].rarity].dissolve, 0);
    keep.forEach(id => { owned.delete(id); delete save.xp[id]; });
    save.owned = save.owned.filter(id => owned.has(id));
    save.essence += gained;
    if (keep.includes(detail)) detail = null;
    persist();
    OGAudio.play('move');
    render(labMode === 'dissolve' && view === 'lab' ? 'lab-mode-dissolve' : null);
    ui.announce(`${keep.length === 1 ? L.byId[keep[0]].name : `${keep.length} cards`} dissolved. +${gained} essence.`);
  }
  function craft(id) {
    const base = L.byId[id];
    if (!base || base.special || owned.has(id) || save.essence < L.essence[base.rarity].craft) return;
    save.essence -= L.essence[base.rarity].craft;
    save.tally.crafted++;
    owned.add(id);
    save.owned.push(id);
    const completed = checkSets();
    persist();
    detail = id;
    flash = id;
    OGAudio.play('success');
    render('close');
    ui.announce(`${base.name} crafted.${completed.length ? ` Set complete: +${L.setBonus * completed.length} coins.` : ''}${takeNotes()}`);
  }
  function evolve(id) {
    const { card, xp, evo, ready } = evoInfo(id);
    if (!owned.has(id) || !ready || save.essence < evo.cost) return;
    const target = evo.target;
    save.essence -= evo.cost;
    save.tally.evolved++;
    owned.delete(id);
    owned.add(target.id);
    save.owned = save.owned.map(other => other === id ? target.id : other);
    save.xi = save.xi.map(other => other === id ? target.id : other);
    save.squads.forEach(squad => { squad.xi = squad.xi.map(other => other === id ? target.id : other); });
    if (save.stats[id]) { save.stats[target.id] = save.stats[id]; delete save.stats[id]; }
    delete save.xp[id];
    if (xp > evo.xpNeeded) save.xp[target.id] = xp - evo.xpNeeded;
    const completed = checkSets();
    progressNotes.push(...noteProgress({ type: 'evolve' }));
    offerList = null;
    persist();
    detail = target.id;
    flash = target.id;
    evolvedFrom = card;
    OGAudio.play('success');
    render('close');
    ui.announce(`${card.club} ${card.name} evolved into ${target.club} ${target.name}, rated ${target.ovr}.${completed.length ? ` Set complete: +${L.setBonus * completed.length} coins.` : ''}${takeNotes()}`);
  }

  // ---- Transfer market: buy listed or searched players, and sell your own ----
  const coinsText = n => n.toLocaleString('en');
  const rowOvr = card => `<span class="fc-row-ovr rarity-${card.rarity}${card.special ? ` special special-${card.special}` : ''}" aria-hidden="true">${card.ovr}<i>${card.special ? eventIcon(card.special) : L.rarityInfo[card.rarity].gem}</i></span>`;
  const rowText = card => `${flag(card.nation)} ${card.pos} · ${L.eraLabel(card.era)} · ${esc(card.club)}${card.special ? ` · ${esc(L.eventById[card.special].name)}` : ''}`;
  function marketRow(card, action, text = rowText(card)) {
    return `<div class="fc-lab-row"><button type="button" class="fc-lab-card" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${esc(cardLabel(card))}">
      ${rowOvr(card)}<span class="fc-row-kit" aria-hidden="true">${shirt(L.kitOf(card))}</span>
      <span class="fc-row-main" aria-hidden="true"><b>${esc(card.name)}</b><span>${text}</span></span></button>${action}</div>`;
  }
  // Position chips narrow listings, search, and your players to sell.
  const marketGroups = [['ALL', 'All', 'All positions'], ['GK', 'GK', 'Goalkeepers'], ['DEF', 'DEF', 'Defenders'], ['MID', 'MID', 'Midfielders'], ['ATT', 'ATT', 'Attackers']];
  const inGroup = card => marketGroup === 'ALL' || L.positionGroups[marketGroup].includes(card.pos);
  const groupName = () => marketGroups.find(([id]) => id === marketGroup)[2].toLowerCase();
  // A card can be sold if it is owned, tradeable, and in none of your squads.
  const canSell = card => owned.has(card.id) && L.tradeable(card) && !inSquads().has(card.id);
  const sellButton = (card, key, label) => `<button type="button" class="${label ? 'fc-dissolve' : 'fc-lab-action'}" data-action="sell" data-value="${card.id}" data-key="${key}" ${owned.size <= 11 ? 'disabled' : ''} aria-label="Sell ${esc(card.name)} for ${L.salePrice(card)} coins">${label || `Sell<small>${coinsText(L.salePrice(card))}</small>`}</button>`;
  function marketView() {
    const modes = [['buy', 'Buy'], ['sell', 'Sell']].map(([id, label]) => `<button type="button" data-action="market-mode" data-value="${id}" data-key="market-mode-${id}" aria-pressed="${marketMode === id}">${label}</button>`).join('');
    const head = marketMode === 'sell' ? `Sell for <b>${Math.round(L.market.sale * 100)}%</b> of value` : `<b>${save.market.items.length}</b> players for sale`;
    const groups = marketGroups.map(([id, label, name]) => chip('market-group', id, label, marketGroup === id, name)).join('');
    return `<div class="fc-lab fc-market"><div class="fc-lab-head"><p class="fc-essence">${head}</p><div class="fc-seg" role="group" aria-label="Market">${modes}</div></div>
      <div class="fc-chips fc-market-groups" role="group" aria-label="Position">${groups}</div>${marketMode === 'sell' ? sellView() : buyView()}</div>`;
  }
  function buyView() {
    const tiles = save.market.items.map((item, i) => {
      const card = cardOf(item.id), price = L.listingPrice(item), have = owned.has(card.id), deal = item.r <= .88;
      if (!inGroup(card)) return '';
      return `<div class="fc-listing${have ? ' is-owned' : ''}"><button type="button" class="fc-card-button" data-action="card" data-value="${card.id}" data-key="card-${card.id}" aria-label="${esc(cardLabel(card))}">${cardFace(card)}</button>
        ${deal && !have ? '<span class="fc-listing-tag" aria-hidden="true">Bargain</span>' : ''}
        <button type="button" class="fc-buy${have ? '' : ' primary'}" data-action="buy" data-value="${i}" data-key="buy-${i}" ${have || save.coins < price ? 'disabled' : ''} aria-label="${have ? `${esc(card.name)}: already in your club` : `Buy ${esc(card.name)} for ${price} coins${deal ? ', a bargain' : ''}`}">${have ? 'Owned' : coinsText(price)}</button></div>`;
    }).join('');
    const scopes = [['0', 'All players'], ['1', 'Event cards']].map(([value, label]) => `<button type="button" data-action="market-events" data-value="${value}" data-key="market-events-${value}" aria-pressed="${marketEvents === (value === '1')}">${label}</button>`).join('');
    return `<div class="fc-market-bar"><p class="fc-lab-note">Tap a price to buy. New players arrive after every match, event cards among them.</p>
        <button type="button" data-action="market-refresh" data-key="market-refresh" ${save.coins >= L.market.refresh ? '' : 'disabled'}>New list · ${L.market.refresh}</button></div>
      ${tiles ? `<div class="fc-listings">${tiles}</div>` : `<p class="fc-empty">No ${groupName()} in this list. Search below, or get a new list.</p>`}
      <div class="fc-market-search"><label for="fc-market-search">Search every player</label>
        <input id="fc-market-search" type="search" value="${esc(marketQuery)}" placeholder="Player, club, nation, or event" data-key="market-search" autocomplete="off" spellcheck="false">
        <div class="fc-seg" role="group" aria-label="Search in">${scopes}</div></div>
      <p class="fc-lab-note">Players you search for cost 10% more than a listing.</p>
      <div id="fc-market-results" class="fc-lab-list">${marketResults()}</div>`;
  }
  function marketResults() {
    const group = marketGroup === 'ALL' ? null : marketGroup;
    const list = L.marketSearch(marketQuery, { events: marketEvents, group });
    if (!list.length) return `<p class="fc-empty">${marketQuery.trim().length < 2 && !marketEvents && !group ? 'Type two letters or more, or pick a position.' : 'No players found.'}</p>`;
    return list.map(card => {
      const price = L.buyNowPrice(card);
      return marketRow(card, owned.has(card.id) ? '<span class="fc-lab-tag">Owned</span>'
        : `<button type="button" class="fc-lab-action" data-action="buy-now" data-value="${card.id}" data-key="buy-now-${card.id}" ${save.coins >= price ? '' : 'disabled'} aria-label="Buy ${esc(card.name)} for ${price} coins">Buy<small>${coinsText(price)}</small></button>`);
    }).join('');
  }
  function sellView() {
    const spares = save.owned.map(cardOf).filter(card => canSell(card) && inGroup(card)).sort((a, b) => L.salePrice(b) - L.salePrice(a) || b.ovr - a.ovr), shown = spares.slice(0, 120);
    const rows = shown.map(card => marketRow(card, sellButton(card, `sell-${card.id}`), `${card.pos} · ${L.eraLabel(card.era)} · value ${coinsText(L.sellValue(card))}`)).join('');
    const none = marketGroup === 'ALL' ? 'No spare players to sell yet. Challenge prizes cannot be sold.' : `No spare ${groupName()} to sell.`;
    return `<p class="fc-lab-note">Sell any spare player straight away: tap Sell, then tap again to confirm. Players in your squads stay, and you keep at least eleven.</p>
      <div class="fc-lab-list">${rows || `<p class="fc-empty">${none}</p>`}</div>
      ${spares.length > shown.length ? `<p class="fc-empty">Showing the ${shown.length} most valuable of ${spares.length}.</p>` : ''}`;
  }
  // Buying from a listing (by its place) or from search (by card id).
  function buy(card, price, listing = -1) {
    if (!card || !L.tradeable(card) || owned.has(card.id) || save.coins < price) return;
    save.coins -= price;
    save.tally.bought++;
    addCard(card);
    if (listing >= 0) save.market.items.splice(listing, 1);
    const completed = checkSets();
    persist();
    detail = card.id;
    flash = card.id;
    OGAudio.play('success');
    render('close');
    ui.announce(`${card.name} signed for ${price} coins.${completed.length ? ` Set complete: +${L.setBonus * completed.length} coins.` : ''}${takeNotes()}`);
  }
  function removeCard(id) {
    owned.delete(id);
    save.owned = save.owned.filter(other => other !== id);
    delete save.xp[id];
    delete save.stats[id];
    if (detail === id) detail = null;
  }
  // Selling is direct: the coins arrive at once.
  function sellNow(id) {
    const card = cardOf(id);
    if (!card || !canSell(card) || owned.size <= 11) return;
    const coins = L.salePrice(card), fromSheet = detail === id;
    save.coins += coins;
    save.tally.sold++;
    removeCard(id);
    persist();
    OGAudio.play('success');
    render(fromSheet ? null : 'market-mode-sell');
    ui.announce(`${card.name} sold for ${coins} coins.`);
  }
  function refreshMarket() {
    if (save.coins < L.market.refresh) return;
    save.coins -= L.market.refresh;
    save.market.items = L.marketListings(Math.random);
    persist();
    OGAudio.play('flip');
    render('market-refresh');
    ui.announce(`${save.market.items.length} new players for sale.`);
  }
  // The detail sheet's market part: buy or sell this card.
  function marketBlock(card, have) {
    if (!L.tradeable(card)) return '<p class="fc-note">Challenge prize: it cannot be bought or sold.</p>';
    if (!have) {
      const price = L.buyNowPrice(card), afford = save.coins >= price;
      return `<button type="button" class="${afford ? 'primary' : ''}" data-action="buy-now" data-value="${card.id}" data-key="buy-now" ${afford ? '' : 'disabled'} aria-label="Buy for ${price} coins${afford ? '' : `, ${price - save.coins} more coins needed`}">Buy · ${coinsText(price)}</button>`;
    }
    const value = L.sellValue(card);
    if (inSquads().has(card.id)) return `<p class="fc-note">Value ${coinsText(value)} coins. Players in a squad cannot be sold.</p>`;
    return `<p class="fc-note">Value ${coinsText(value)} coins. Selling pays ${coinsText(L.salePrice(card))} straight away.</p>
      <div class="fc-market-buttons">${sellButton(card, 'sell', `Sell · ${coinsText(L.salePrice(card))}`)}</div>`;
  }

  // ---- Cups and event packs ----
  function enterCup(id) {
    const info = L.cups[id], rating = myRating();
    if (save.cup || !info || save.coins < info.entry || !rating.complete || (info.minOvr && rating.ovr < info.minOvr)) return;
    save.coins -= info.entry;
    save.cup = L.drawCup(id, rating.ovr, { era: cupEra, difficulty: ui.difficulty }, Math.random);
    persist();
    OGAudio.play('move');
    render('cup-play');
    const next = L.cupNext(save.cup);
    ui.announce(`${info.name} entered. Group A: you, ${[1, 2, 3].map(i => save.cup.teams[i].name).join(', ')}. First match: ${save.cup.teams[next.rival].name}.`);
  }
  // An event draft: three cards, and in 40% of drafts one is an event card
  // (it can be one you have). Pool A (the three best) comes in 0.4% of
  // drafts and pool B (the next four) in 1.6%; every 50th draft without a
  // pool A player gives one you are missing, and every 20th without a pool B
  // player one of those. Ten drafts cost ten times one and are revealed
  // together, best last.
  const draftsLeft = (id, pool) => L.draftPools[pool].pity - (save.drafts[id]?.[pool] || 0);
  const poolMissing = (id, pool) => L.eventPool(id, pool).filter(card => !owned.has(card.id)).length;
  // The pool the next draft guarantees, if any: A first when both are due.
  const draftDue = id => ['a', 'b'].find(pool => draftsLeft(id, pool) <= 1 && poolMissing(id, pool)) || null;
  const chanceText = chance => `${Math.round(chance * 1000) / 10}%`;
  const poolsText = `Pool A (the three best) comes in ${chanceText(L.draftPools.a.chance)} of drafts, and every ${L.draftPools.a.pity}th draft without one gives you one you are missing. Pool B (the next four) comes in ${chanceText(L.draftPools.b.chance)}, and every ${L.draftPools.b.pity}th draft without one gives you one`;
  function buyEventPack(id, back = null, n = 1) {
    const event = L.eventById[id];
    if (!event || ![1, 10].includes(n) || save.coins < event.packCost * n) return;
    save.coins -= event.packCost * n;
    const results = [];
    for (let i = 0; i < n; i++) {
      const drawn = L.openEventPack(id, Math.random, owned, { pool: draftDue(id) });
      const eventCard = drawn.find(card => card.special === id), got = eventCard ? L.poolOf(eventCard) : null, counts = save.drafts[id] || {};
      for (const pool of ['a', 'b']) {
        counts[pool] = got === pool ? 0 : Math.min(L.draftPools[pool].pity - 1, (counts[pool] || 0) + 1);
        if (!counts[pool]) delete counts[pool];
      }
      if (Object.keys(counts).length) save.drafts[id] = counts; else delete save.drafts[id];
      results.push(...drawn.map(claim));
      save.packs++;
    }
    if (n > 1) results.sort((a, b) => a.card.ovr - b.card.ovr || Boolean(a.card.special) - Boolean(b.card.special));
    const completed = checkSets();
    persist();
    if (back) rewardReturn = back;
    opening = { title: n > 1 ? `${event.name} · ${n} drafts` : `${event.name} draft`, results, revealed: new Set(), completed, free: false, event: id, drafts: n };
    view = 'packs';
    picker = detail = null;
    OGAudio.play('move');
    render('flip-0');
    ui.announce(`${opening.title} opened. ${results.length} cards face down.${takeNotes()}`);
  }

  // ---- Managers: packs, the manager's card, and appointing one ----
  // A pack of one manager, from one tactic or from any. A new manager joins
  // the club; a duplicate turns into coins and essence.
  const managerCost = tactic => tactic && tactic !== 'ANY' ? L.managerPack.cost : L.managerPack.anyCost;
  const planTactics = L.tacticIds.filter(id => id !== 'balanced');
  function managerPackArt(tactic) {
    const id = tactic || 'balanced';
    return `<div class="fc-pack tier-legend is-manager" style="${tacticStyle(id)}" aria-hidden="true"><span class="fc-pack-band"></span>
      <span class="fc-pack-icon">${tacticIcon(id)}</span><span class="fc-pack-era">MANAGER</span>
      <span class="fc-pack-tier">${tactic ? esc(tacticName(tactic)) : 'Any tactic'}</span><span class="fc-pack-foil"></span></div>`;
  }
  function managerTile(manager) {
    const have = save.managers.includes(manager.id);
    return `<button type="button" class="fc-card-button${have ? '' : ' is-missing'}" data-action="card" data-value="${manager.id}" data-key="card-${manager.id}" aria-label="${esc(managerLabel(manager))}${have ? '' : ', not collected'}">${managerFace(manager, have ? '' : 'is-ghost')}</button>`;
  }
  function managerPacksView() {
    const pool = L.managerPool(packTactic), cost = managerCost(packTactic), afford = save.coins >= cost;
    const have = pool.filter(manager => save.managers.includes(manager.id)).length;
    const odds = Object.fromEntries(Object.entries(L.managerPack.odds).filter(([rarity]) => pool.some(manager => manager.rarity === rarity)));
    const chips = [chip('pack-tactic', 'ANY', `${tacticIcon('balanced')}<span>Any</span>`, !packTactic, 'Any tactic'),
      ...planTactics.map(id => chip('pack-tactic', id, `${tacticIcon(id)}<span>${esc(tacticName(id))}</span>`, packTactic === id, tacticName(id)))].join('');
    const list = pool.slice().sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name)).map(managerTile).join('');
    return `<div class="fc-filter"><span class="fc-filter-label" id="fc-tactic-label">Tactic</span><div class="fc-chips fc-tactic-chips" role="group" aria-labelledby="fc-tactic-label">${chips}</div></div>
      <section class="fc-pack-stage is-manager" style="${tacticStyle(packTactic || 'balanced')}">
        <div class="fc-pack-show">${pack3d(managerPackArt(packTactic))}<span class="fc-pack-shadow" aria-hidden="true"></span></div>
        <div class="fc-pack-side">
          <p class="fc-pack-kicker">Manager pack · 1 manager</p>
          <p class="fc-pack-name">${packTactic ? esc(tacticName(packTactic)) : 'Any tactic'}</p>
          <p class="fc-pack-meta">${pool.length} managers · ${have} collected</p>
          <span class="fc-pack-progress" aria-hidden="true"><i style="width:${(have / pool.length * 100).toFixed(1)}%"></i></span>
          ${oddsBar(odds, 'Chance')}
        </div>
      </section>
      <p class="fc-tactic-text">${packTactic ? esc(L.tactics[packTactic].text) : 'A manager from any of the nine tactics. A pack of one tactic costs more.'}</p>
      <button type="button" class="primary fc-open" data-action="open-manager" data-key="open" ${afford ? '' : 'disabled'}>Open · ${coinIcon}${cost.toLocaleString('en')}</button>
      <p class="fc-note">${afford ? 'A manager decides how your side plays. Appoint one in the Squad tab. Duplicates turn into coins and essence.' : `${(cost - save.coins).toLocaleString('en')} more coins needed`}</p>
      <p class="fc-album-sub">${packTactic ? esc(tacticName(packTactic)) + ' managers' : 'All managers'} · ${have} / ${pool.length}</p>
      <div class="fc-card-grid fc-manager-grid">${list}</div>`;
  }
  function buyManagerPack(tactic) {
    const cost = managerCost(tactic);
    if (save.coins < cost) return;
    const [manager] = L.openManagerPack(tactic, Math.random);
    if (!manager) return;
    save.coins -= cost;
    const isNew = !save.managers.includes(manager.id), value = L.managerValue[manager.rarity], essence = L.essence[manager.rarity].duplicate;
    if (isNew) save.managers.push(manager.id); else { save.coins += value; save.essence += essence; }
    save.packs++;
    persist();
    opening = { title: `${tactic ? tacticName(tactic) : 'Any tactic'} · Manager pack`, results: [{ card: manager, isNew, value, essence }], revealed: new Set(), completed: [], free: false, manager: tactic || 'ANY' };
    view = 'packs';
    picker = detail = null;
    OGAudio.play('move');
    render('flip-0');
    ui.announce(`${opening.title} opened. One card face down.`);
  }
  // A tactic's effects as bars, each against Balanced (the tick).
  const dialRows = [['hold', 'Possession', .7, 1.4], ['passes', 'Passes', 3.5, 11], ['header', 'Crosses', -.06, .17], ['long', 'Long shots', -.08, .25],
    ['press', 'Pressing', 0, .07], ['counter', 'Counters', .8, 2.8], ['line', 'Defensive line', 1, 5, ['higher', 'deeper']]];
  function tacticDials(id, k = 1) {
    const plan = L.planOf(id, k), base = L.planOf('balanced', 0), share = (v, lo, hi) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
    const word = ([key, , , , words = ['more', 'less']]) => Math.abs(plan[key] - base[key]) < 1e-6 ? 'as Balanced' : plan[key] > base[key] ? words[0] : words[1];
    return `<div class="fc-dials" style="${tacticStyle(id)}" role="img" aria-label="${dialRows.map(row => `${row[1]}: ${word(row)}`).join(', ')}">${dialRows.map(([key, name, lo, hi]) =>
      `<span class="fc-dial" aria-hidden="true"><b>${name}</b><span class="fc-dial-bar"><i style="width:${(share(plan[key], lo, hi) * 100).toFixed(0)}%"></i><em style="left:${(share(base[key], lo, hi) * 100).toFixed(0)}%"></em></span></span>`).join('')}</div>`;
  }
  const tacticHead = id => `<div class="fc-tactic-head" style="${tacticStyle(id)}"><span class="fc-tactic-badge" aria-hidden="true">${tacticIcon(id)}</span><p><b>${esc(tacticName(id))}</b><span>${esc(L.tactics[id].text)}</span></p></div>`;
  function edgesText(id) {
    const edges = L.tacticEdges[id], names = list => list.map(tacticName).join(' and ');
    return [edges.strong.length ? `Strong against ${names(edges.strong)}.` : '', edges.weak.length ? `Weak against ${names(edges.weak)}.` : ''].filter(Boolean).join(' ');
  }
  function managerSheet() {
    const manager = L.managerById[detail], have = save.managers.includes(manager.id), appointed = myManager()?.id === manager.id;
    const strength = Math.round(L.managerStrength(manager) * 100), boost = L.managerBoost(manager), tactic = L.tactics[manager.tactic];
    const action = !have ? `<p class="fc-note">Not in your club yet. ${esc(manager.short)} comes in ${esc(tactic.name)} manager packs, and in packs of any tactic.</p>
        <button type="button" data-action="manager-pack-go" data-value="${manager.tactic}" data-key="manager-pack-go">${esc(tactic.name)} packs</button>`
      : appointed ? `<p class="fc-note">Manages ${esc(squadName())}.</p>` : `<button type="button" class="primary" data-action="appoint" data-value="${manager.id}" data-key="appoint">Appoint for ${esc(squadName())}</button>`;
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">${esc(manager.name)}</b><button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-detail"><div class="fc-spin" title="Drag to spin the card"><div class="fc-spin-inner${spunIn === detail ? '' : ' is-intro'}">${managerFace(manager, `is-big${have ? '' : ' is-ghost'}`)}<span class="fc-back fc-spin-back" aria-hidden="true"><span class="fc-back-mark"></span></span></div><span class="fc-spin-hint" aria-hidden="true">⟲ Drag to spin</span></div>
        <div class="fc-detail-info"><p>${L.rarityInfo[manager.rarity].gem} ${L.rarityInfo[manager.rarity].name} manager · ${esc(nationName(manager.nation))} · ${L.eraLabel(manager.era)}<br>Best known at ${esc(manager.club)}</p>
          ${tacticHead(manager.tactic)}${tacticDials(manager.tactic, L.managerStrength(manager))}
          <p class="fc-note">Plays it at ${strength}% strength${boost ? ` and lifts the side by +${boost}` : ''}. ${edgesText(manager.tactic)}</p>
          <div class="fc-detail-actions">${action}</div></div>
      </div>`;
  }
  // The Squad tab's manager sheet: the active squad's manager, and the club's others.
  function managersSheet() {
    const boss = myManager(), id = myTactic();
    const list = save.managers.map(key => L.managerById[key]).sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
    const row = manager => {
      const on = (boss?.id || null) === (manager?.id || null), key = manager ? manager.id : 'none', tactic = manager ? manager.tactic : 'balanced';
      return `<li class="fc-mgr-row${on ? ' is-active' : ''}" style="${tacticStyle(tactic)}"><button type="button" class="fc-mgr-pick" data-action="appoint" data-value="${manager ? manager.id : ''}" data-key="appoint-${key}" aria-pressed="${on}" aria-label="${manager ? esc(managerLabel(manager)) : 'No manager: Balanced'}">
        <span class="fc-tactic-badge" aria-hidden="true">${tacticIcon(tactic)}</span><span class="fc-mgr-info" aria-hidden="true"><b>${manager ? esc(manager.name) : 'No manager'}</b><small>${esc(tacticName(tactic))}${manager ? ` · ${L.rarityInfo[manager.rarity].name} · ${manager.ovr}` : ''}</small></span>${on ? '<span class="fc-squad-tag" aria-hidden="true">In charge</span>' : ''}</button>
        ${manager ? `<button type="button" class="fc-squad-small" data-action="card" data-value="${manager.id}" data-key="manager-${manager.id}" aria-label="${esc(manager.name)}'s card">Card</button>` : ''}</li>`;
    };
    return `<div class="fc-sheet-head"><b id="fc-sheet-title">Manager</b><button type="button" data-action="close" data-key="close">Close</button></div>
      <div class="fc-sheet-body fc-managers">
        <p class="fc-note">The manager decides how ${esc(squadName())} plays: how much of the ball it keeps, how it passes, where it shoots from, and how it defends. ${boss ? `${esc(boss.short)} plays it at ${Math.round(L.managerStrength(boss) * 100)}% strength${L.managerBoost(boss) ? ` and lifts the side by +${L.managerBoost(boss)}` : ''}.` : ''}</p>
        ${tacticHead(id)}${tacticDials(id, boss ? L.managerStrength(boss) : 0)}
        ${boss ? `<p class="fc-note">${edgesText(id)}</p>` : ''}
        <ul class="fc-mgr-list" aria-label="Your managers">${row(null)}${list.map(row).join('')}</ul>
        <button type="button" data-action="manager-pack-go" data-value="" data-key="manager-pack-go">Manager packs</button>
      </div>`;
  }
  function appointManager(id) {
    if (id && !save.managers.includes(id)) return;
    const fromCard = Boolean(detail);
    save.squads[save.active].manager = id || null;
    persist();
    OGAudio.play('move');
    render(fromCard ? 'close' : `appoint-${id || 'none'}`);
    const boss = myManager();
    ui.announce(boss ? `${boss.name} now manages ${squadName()}, playing ${tacticName(boss.tactic)}.` : `${squadName()} has no manager and plays Balanced.`);
  }

  // ---- Rendering and focus ----
  function focusKey() {
    const active = document.activeElement;
    return board.contains(active) ? active.closest('[data-key]')?.dataset.key || '' : null;
  }
  function restoreFocus(key) {
    if (key == null) return;
    const scope = sheetEl.hidden ? board : sheetEl;
    const target = [...scope.querySelectorAll('[data-key]')].find(el => el.dataset.key === key && !el.disabled && !el.closest('[hidden]'))
      || (sheetEl.hidden ? board.querySelector(`[data-key="tab-${view}"]`) : sheetEl.querySelector('button:not(:disabled)'));
    if (live && !target?.closest('#fc-live')) return liveEl.querySelector('.fc-live-controls:not([hidden]) button')?.focus({ preventScroll: true });
    (target || board).focus({ preventScroll: true });
  }
  // ---- Main screen: a loading bar, then the accounts ----
  let home = true, homeStage = 'load', manage = false, homeEdit = null, homeDraft = '', homeBadge = null, loadShare = 0, fanDone = false;
  // A host page that keeps copies elsewhere (the hosted build) sets this, and
  // the loading bar waits up to three seconds for its answer.
  let hostAnswered = !window.footballCardsHost;
  const loadStart = performance.now();
  const loadTips = [
    'Teammates who share a nation, an era, or a club add chemistry.',
    'Every event has a twist: read the start and the goal before you kick off.',
    'Evolve players in the Lab: Santos Neymar can become Barcelona Neymar.',
    'Super events pay Cosmic cards rated up to 130.',
    `Most event drafts hold no event card, but a pool B player comes within ${L.draftPools.b.pity} drafts and a pool A player within ${L.draftPools.a.pity}.`,
    'Claim achievements in Club for extra coins.',
    'Duplicates turn into essence for crafting missing cards.',
    'Hard matches pay more coins, and some objectives need them.',
    'Join up to three events: only their objectives count, and never on Easy.'
  ];
  const loadTip = loadTips[Math.floor(Math.random() * loadTips.length)];
  const clubNameOf = name => `${accountName(name) || 'Your'} FC`.slice(0, 24);
  const loadStep = share => share >= 1 ? 'Ready' : share < .34 ? `Loading ${(L.cards.length + L.specials.length).toLocaleString('en')} cards` : share < .62 ? 'Reading your accounts' : hostAnswered ? 'Warming up' : 'Syncing your clubs';
  const loadingHTML = () => `<div class="fc-home-load">
      <div class="fc-home-bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(loadShare * 100)}"><i id="fc-home-fill" style="width:${(loadShare * 100).toFixed(1)}%"></i></div>
      <p class="fc-home-status"><span id="fc-home-step">${loadStep(loadShare)}</span><b id="fc-home-pct">${Math.round(loadShare * 100)}%</b></p>
      <p class="fc-home-tip"><b>Tip</b>${esc(loadTip)}</p></div>`;
  // The bar fills over about a second (a quarter of one with reduced motion),
  // but stops short until a host page has answered.
  function loadingTick() {
    if (homeStage !== 'load') return;
    const time = performance.now() - loadStart, waiting = !hostAnswered && time < 3000;
    loadShare = Math.min(waiting ? .86 : 1, time / (reduced() ? 250 : 1300));
    const fill = $('fc-home-fill');
    if (fill) {
      fill.style.width = (loadShare * 100).toFixed(1) + '%';
      fill.parentElement.setAttribute('aria-valuenow', Math.round(loadShare * 100));
      $('fc-home-pct').textContent = Math.round(loadShare * 100) + '%';
      $('fc-home-step').textContent = loadStep(loadShare);
    }
    if (loadShare < 1) { requestAnimationFrame(loadingTick); return; }
    homeStage = 'pick';
    render(board.contains(document.activeElement) ? `account-${active}` : null);
    ui.announce(accounts.list.length > 1 ? 'Choose an account.' : `Continue as ${account().name}, or make a new account.`);
  }
  function lastPlayed(time) {
    if (!time) return 'Not played yet';
    const days = Math.floor((Date.now() - time) / 864e5);
    return days < 1 ? 'Played today' : days < 2 ? 'Played yesterday' : days < 30 ? `Played ${days} days ago` : 'Played a while ago';
  }
  function accountRow(entry) {
    const me = entry.id === active, info = entry.info, coins = info.coins.toLocaleString('en');
    const label = `${me ? 'Continue' : 'Play'} as ${entry.name}: ${info.club.name}, level ${info.level}, rated ${info.ovr || 'unrated'}, ${coins} coins. ${lastPlayed(entry.played)}.`;
    const tools = manage ? `<div class="fc-account-tools">
        <button type="button" data-action="account-rename" data-value="${entry.id}" data-key="account-rename-${entry.id}" aria-label="Rename ${esc(entry.name)}">Rename</button>
        <button type="button" class="fc-account-delete" data-action="account-delete" data-value="${entry.id}" data-key="account-delete-${entry.id}" aria-label="Delete ${esc(entry.name)}" ${accounts.list.length < 2 ? 'disabled' : ''}>Delete</button></div>` : '';
    return `<li class="fc-account${me ? ' is-active' : ''}" style="--c1:${badgeColours[info.club.c1]};--c2:${badgeColours[info.club.c2]}">
      <button type="button" class="fc-account-play" data-action="account-play" data-value="${entry.id}" data-key="account-${entry.id}" aria-label="${esc(label)}">
        <span class="fc-account-badge">${clubBadge(info.club)}</span>
        <span class="fc-account-main" aria-hidden="true"><b>${esc(entry.name)}</b><span class="fc-account-club">${esc(info.club.name)}</span>
          <span class="fc-account-stats"><i>Lv ${info.level}</i><i>${info.ovr || '–'} OVR</i><i>${coinIcon}${coins}</i></span><small>${lastPlayed(entry.played)}</small></span>
        <span class="fc-account-go" aria-hidden="true">${me ? 'Continue' : 'Play'}</span></button>${tools}</li>`;
  }
  function accountsHTML() {
    const full = accounts.list.length >= maxAccounts, where = window.footballCardsHost ? 'in this browser and with your copy of this page' : 'in this browser';
    return `<div class="fc-home-panel">
      <h3 class="fc-home-head" tabindex="-1" data-key="home-head">${accounts.list.length > 1 ? 'Choose your account' : 'Welcome back'}</h3>
      <ul class="fc-accounts" aria-label="Accounts">${accounts.list.map(accountRow).join('')}</ul>
      <button type="button" class="fc-home-new" data-action="account-new" data-key="account-new" ${full ? 'disabled' : ''}><span aria-hidden="true">+</span> New account</button>
      <button type="button" class="fc-home-manage" data-action="account-manage" data-key="account-manage" aria-pressed="${manage}">Manage accounts</button>
      <p class="fc-home-note">${full ? `${maxAccounts} accounts is the most. Delete one to make another. ` : ''}Each account is its own club with its own cards and coins, saved ${where}. No sign-in or password.</p></div>`;
  }
  function accountFormHTML() {
    const editing = homeStage === 'rename', entry = editing ? accounts.list.find(item => item.id === homeEdit) : null;
    const badge = entry ? entry.info.club : homeBadge, club = entry ? entry.info.club.name : clubNameOf(homeDraft);
    return `<form class="fc-home-panel fc-home-form" data-action="${editing ? 'account-save' : 'account-create'}" data-value="${entry ? entry.id : ''}">
      <h3 class="fc-home-head" tabindex="-1" data-key="home-head">${editing ? 'Rename account' : 'New account'}</h3>
      <div class="fc-home-preview" style="--c1:${badgeColours[badge.c1]};--c2:${badgeColours[badge.c2]}">${clubBadge({ ...badge, name: club }, 'is-big')}
        <span class="fc-home-preview-text"><b id="fc-home-club">${esc(club)}</b><small>${entry ? `Level ${entry.info.level} · ${entry.info.cards.toLocaleString('en')} cards` : 'A starter XI and 1,000 coins'}</small></span>
        ${entry ? '' : '<button type="button" class="fc-home-shuffle" data-action="account-shuffle" data-key="account-shuffle">Shuffle badge</button>'}</div>
      <label for="fc-account-name">Account name</label>
      <input id="fc-account-name" name="name" maxlength="16" value="${esc(homeDraft)}" data-key="account-name" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Your name" required>
      <p class="fc-home-note">${entry ? 'Only the account name changes. Rename the club in Club.' : 'The club is named after you. You can rename it and change its badge in Club.'}</p>
      <div class="fc-home-actions"><button type="button" class="fc-home-back" data-action="account-back" data-key="account-back">Back</button><button type="submit" class="fc-home-go" data-key="account-submit">${entry ? 'Save' : 'Create account'}</button></div></form>`;
  }
  function renderHome(key) {
    // The fan shows the three 130s from the Super events.
    if (!fanDone) { fanDone = true; $('fc-home-fan').innerHTML = [['titans', 2], ['immortals', 2], ['guardians', 2]].map(([id, round], i) => `<span class="fc-home-card is-${i}">${cardFace(L.superPrize(id, round))}</span>`).join(''); }
    homeEl.classList.toggle('is-loading', homeStage === 'load');
    homeBody.innerHTML = homeStage === 'load' ? loadingHTML() : homeStage === 'pick' ? accountsHTML() : accountFormHTML();
    if (key == null) return;
    const target = [...homeBody.querySelectorAll('[data-key]')].find(el => el.dataset.key === key && !el.disabled)
      || homeBody.querySelector(homeStage === 'pick' ? `[data-key="account-${active}"]` : '#fc-account-name');
    (target || homeEl).focus({ preventScroll: true });
    if (target && target.id === 'fc-account-name') target.setSelectionRange(target.value.length, target.value.length);
  }
  function resetScreens() {
    opening = picker = detail = albumSet = offerList = eventOpen = rewardReturn = null;
    squadsOpen = badgeOpen = formationOpen = managerOpen = false;
    renaming = null;
    rewardQueue = [];
  }
  function homeBack() {
    const key = homeStage === 'rename' ? `account-rename-${homeEdit}` : 'account-new';
    homeStage = 'pick';
    homeEdit = null;
    render(key);
  }
  function openHome() {
    if (live) return;
    picker = detail = null;
    squadsOpen = badgeOpen = formationOpen = managerOpen = false;
    home = true;
    homeStage = 'pick';
    manage = false;
    render(`account-${active}`);
  }
  // Loads an account's club in place of the one in play.
  function switchAccount(id) {
    if (!accounts.list.some(entry => entry.id === id)) return;
    stopLive();
    active = id;
    OG.storage.set(activeKey, id);
    save = load(id);
    owned = new Set(save.owned);
    resetScreens();
    view = 'club';
    shownCoins = null;
    persist(false);
    // A host page then offers its copy of this account's club, if newer.
    window.dispatchEvent(new CustomEvent('football-cards:account', { detail: { account: id } }));
  }
  function playAccount(id) {
    if (id !== active) switchAccount(id);
    home = manage = false;
    render(`tab-${view}`);
    ui.announce(`Playing as ${account().name}: ${save.club.name}.`);
  }
  function createAccount(name) {
    const clean = accountName(name);
    if (!clean || accounts.list.length >= maxAccounts) return;
    const id = newAccountId(), now = Date.now();
    accounts.list.push(cleanAccount({ id, name: clean, created: now, played: now }));
    stopLive();
    active = id;
    OG.storage.set(activeKey, id);
    save = freshSave(clubNameOf(clean), homeBadge);
    owned = new Set(save.owned);
    resetScreens();
    view = 'club';
    shownCoins = null;
    home = manage = false;
    homeStage = 'pick';
    homeDraft = '';
    persist();
    render('tab-club');
    OGAudio.play('success');
    toast(`Welcome, ${clean}! A starter XI has signed.`, 'is-gold');
    ui.announce(`Account ${clean} made. ${save.club.name} has a starter XI and 1,000 coins.`);
  }
  function renameAccount(id, name) {
    const clean = accountName(name), entry = accounts.list.find(item => item.id === id);
    if (!clean || !entry) return;
    entry.name = clean;
    accounts.savedAt = Date.now();
    homeStage = 'pick';
    homeEdit = null;
    persist(false);
    render(`account-${id}`);
    ui.announce(`Account renamed ${clean}.`);
  }
  // An account and its club go for good; there is always one left.
  function deleteAccount(id) {
    const entry = accounts.list.find(item => item.id === id);
    if (!entry || accounts.list.length < 2) return;
    accounts.list = accounts.list.filter(item => item !== entry);
    accounts.gone = [...accounts.gone, id].slice(-50);
    accounts.savedAt = Date.now();
    OG.storage.remove(saveKeyOf(id));
    if (id === active) switchAccount(accounts.list[0].id);
    else persist(false);
    window.dispatchEvent(new CustomEvent('football-cards:account-deleted', { detail: { account: id } }));
    render('account-new');
    ui.announce(`${entry.name}'s account deleted.`);
  }
  const renderers = { club: clubView, packs: packsView, market: marketView, squad: squadView, album: albumView, lab: labView, match: matchView };
  const chipRowKey = row => row.getAttribute('aria-labelledby') || row.getAttribute('aria-label') || '';
  function render(key = focusKey()) {
    homeEl.hidden = !home;
    board.classList.toggle('is-home', home);
    if (home) {
      tabList.hidden = viewEl.hidden = liveEl.hidden = sheetEl.hidden = true;
      renderHome(key);
      updateStats();
      updateControls();
      return;
    }
    tabList.hidden = viewEl.hidden = Boolean(live);
    liveEl.hidden = !live;
    tabList.querySelectorAll('[role="tab"]').forEach(tab => {
      const selected = tab.dataset.value === view;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    if (!live) {
      const same = viewEl.firstElementChild && viewEl.dataset.view === view, scroll = same ? viewEl.scrollTop : 0, rows = {};
      // A new view slides in; a re-render of the same view stays still.
      viewEl.classList.remove('is-entering');
      if (!same && !reduced()) { void viewEl.offsetWidth; viewEl.classList.add('is-entering'); }
      if (same) viewEl.querySelectorAll('.fc-chips, .fc-draft-rail').forEach(row => { rows[chipRowKey(row)] = [row.scrollLeft, row.scrollTop]; });
      // Scenes still on screen keep running instead of starting over.
      const scenes = new Map([...viewEl.querySelectorAll('.fc-scene[data-scene]')].map(el => [el.dataset.scene, el]));
      viewEl.innerHTML = rewardBar() + renderers[view]();
      viewEl.querySelectorAll('.fc-scene[data-scene]').forEach(el => { const old = scenes.get(el.dataset.scene); if (old) el.replaceWith(old); });
      viewEl.dataset.view = view;
      viewEl.setAttribute('aria-labelledby', 'fc-tab-' + view);
      viewEl.scrollTop = scroll;
      // Chip rows keep their scroll, and the chosen chip stays in view.
      viewEl.querySelectorAll('.fc-chips, .fc-draft-rail').forEach(row => {
        [row.scrollLeft, row.scrollTop] = rows[chipRowKey(row)] || [0, 0];
        const on = row.querySelector('[aria-pressed="true"]');
        if (!on) return;
        const box = row.getBoundingClientRect(), chip = on.getBoundingClientRect();
        if (chip.left < box.left) row.scrollLeft -= box.left - chip.left + 8;
        else if (chip.right > box.right) row.scrollLeft += chip.right - box.right + 8;
        if (chip.top < box.top) row.scrollTop -= box.top - chip.top + 8;
        else if (chip.bottom > box.bottom) row.scrollTop += chip.bottom - box.bottom + 8;
      });
    }
    const sheet = !live && (picker ? pickerSheet() : detail ? (L.managerById[detail] ? managerSheet() : detailSheet()) : squadsOpen ? squadsSheet() : badgeOpen ? badgeSheet() : formationOpen ? formationSheet() : managerOpen ? managersSheet() : '');
    spunIn = detail;
    sheetEl.hidden = !sheet;
    sheetEl.innerHTML = sheet || '';
    if (sheet) sheetEl.setAttribute('aria-labelledby', 'fc-sheet-title');
    viewEl.inert = tabList.inert = Boolean(sheet);
    updateStats();
    updateClubTab();
    updateControls();
    restoreFocus(key);
    flash = evolvedFrom = null;
  }
  // Coin changes float up from the Coins figure; the figure itself is always exact.
  let shownCoins = null;
  function updateStats() {
    const rating = myRating();
    $('coins').textContent = save.coins.toLocaleString('en');
    $('ovr').textContent = rating.ovr || '–';
    $('chem').textContent = rating.chem;
    if (shownCoins != null && shownCoins !== save.coins && !reduced()) coinDelta(save.coins - shownCoins);
    shownCoins = save.coins;
  }
  function coinDelta(change) {
    const value = $('coins'), stat = value.closest('.stat'), note = document.createElement('span');
    note.className = `fc-coin-delta ${change > 0 ? 'is-up' : 'is-down'}`;
    note.setAttribute('aria-hidden', 'true');
    note.textContent = (change > 0 ? '+' : '−') + Math.abs(change).toLocaleString('en');
    stat.querySelectorAll('.fc-coin-delta').forEach(old => old.remove());
    stat.append(note);
    setTimeout(() => note.remove(), 1500);
    value.classList.remove('is-bump');
    void value.offsetWidth;
    value.classList.add('is-bump');
  }
  // Short notes at the top of the board: level-ups, claims, and achievements
  // newly ready. Screen readers hear the same news from ui.announce or the
  // Club tab's label.
  const toastEl = document.createElement('div');
  toastEl.className = 'fc-toasts';
  toastEl.setAttribute('aria-hidden', 'true');
  board.append(toastEl);
  function toast(text, extra = '') {
    const item = document.createElement('p');
    item.className = `fc-toast ${extra}`;
    item.textContent = text;
    toastEl.append(item);
    while (toastEl.children.length > 3) toastEl.firstElementChild.remove();
    setTimeout(() => item.classList.add('is-out'), 2800);
    setTimeout(() => item.remove(), 3300);
  }
  let knownReady = null;
  function updateClubTab() {
    const ready = readyAchievements(), tab = $('fc-tab-club');
    tab.classList.toggle('has-dot', ready.length > 0);
    if (ready.length) tab.setAttribute('aria-label', `Club, ${ready.length} achievement${ready.length > 1 ? 's' : ''} to claim`);
    else tab.removeAttribute('aria-label');
    if (knownReady && !live) ready.filter(item => !knownReady.has(item.id)).slice(0, 2).forEach(item => toast(`Achievement ready: ${item.name}`, 'is-gold'));
    if (!live) knownReady = new Set(ready.map(item => item.id));
  }
  function updateControls() {
    pauseButton.disabled = !live || live.done;
    restartButton.disabled = !live || live.done;
  }
  function setView(next) {
    view = next;
    picker = detail = null;
    squadsOpen = badgeOpen = formationOpen = managerOpen = false;
    renaming = null;
    if (next !== 'album') albumSet = null;
    render(`tab-${next}`);
  }

  // ---- Packs ----
  function checkSets() {
    const done = [];
    for (const key of L.setKeys) {
      if (save.sets.includes(key)) continue;
      const [region, era] = key.split('-');
      if (L.setCards(region, era).every(card => owned.has(card.id))) { save.sets.push(key); save.coins += L.setBonus; done.push(key); }
    }
    done.forEach(() => progressNotes.push(...noteProgress({ type: 'set' })));
    return done;
  }
  // A new card joins the club; a duplicate turns into coins and essence.
  function claim(card) {
    const isNew = !owned.has(card.id), value = L.sellValue(card), essence = L.essence[card.rarity].duplicate;
    if (isNew) { owned.add(card.id); save.owned.push(card.id); } else { save.coins += value; save.essence += essence; }
    return { card, isNew, value, essence };
  }
  // Ownership and coins change as soon as a pack opens; revealing is presentation.
  function openPack(tierId, packFilter, free = false, title = null) {
    const pack = L.packs[tierId];
    if (!free && save.coins < pack.cost) return;
    const drawn = L.openPack(tierId, packFilter, Math.random);
    if (!drawn.length) return;
    if (!free) save.coins -= pack.cost;
    const results = drawn.map(claim);
    save.packs++;
    const completed = checkSets();
    persist();
    opening = { tier: tierId, filter: { ...packFilter }, results, revealed: new Set(), completed, free, title: title ? `${title} · ${pack.name} pack` : null };
    view = 'packs';
    OGAudio.play('move');
    render('flip-0');
    ui.announce(`${title || packTitle(packFilter) + ' ' + pack.name + ' pack'} opened. ${results.length} cards face down.${takeNotes()}`);
  }
  function reveal(index) {
    if (!opening || opening.revealed.has(index)) return;
    opening.revealed.add(index);
    const result = opening.results[index], button = viewEl.querySelector(`[data-key="flip-${index}"]`);
    if (button) {
      button.classList.add('is-open');
      button.style.setProperty('--delay', '0s');
      button.dataset.action = 'card';
      button.dataset.value = result.card.id;
      button.setAttribute('aria-label', `${cardLabel(result.card)}, ${result.isNew ? 'new' : `duplicate, +${result.value} coins`}`);
    }
    OGAudio.play(['legend', 'mythic', 'galactic', 'cosmic'].includes(result.card.rarity) ? 'success' : 'flip');
    ui.announce(`${result.card.name}, ${result.card.ovr} ${result.card.manager ? `manager, ${tacticName(result.card.tactic)}` : result.card.pos}, ${L.rarityInfo[result.card.rarity].name}${result.isNew ? '' : ', duplicate'}.`);
    if (opening.revealed.size === opening.results.length) {
      const actions = $('fc-opening-actions'), refocus = actions?.contains(document.activeElement);
      if (actions) actions.innerHTML = openingSummary();
      if (refocus) actions.querySelector('button')?.focus({ preventScroll: true });
    }
  }
  function revealAll() {
    if (!opening) return;
    // Cards turn one after another; a big opening (ten drafts) turns faster.
    let order = 0;
    const step = Math.min(.12, 1.8 / opening.results.length);
    opening.results.forEach((_, i) => {
      if (opening.revealed.has(i)) return;
      viewEl.querySelector(`[data-key="flip-${i}"]`)?.style.setProperty('--delay', `${(order++ * step).toFixed(2)}s`);
    });
    const best = opening.results[opening.results.length - 1];
    opening.results.forEach((_, i) => { if (!opening.revealed.has(i)) { opening.revealed.add(i); revealVisual(i); } });
    OGAudio.play(['legend', 'mythic', 'galactic', 'cosmic'].includes(best.card.rarity) ? 'success' : 'flip');
    ui.announce(opening.results.map(result => `${result.card.name} ${result.card.ovr}`).join(', ') + '.');
    const actions = $('fc-opening-actions');
    if (actions) { actions.innerHTML = openingSummary(); actions.querySelector('button')?.focus({ preventScroll: true }); }
  }
  function revealVisual(index) {
    const result = opening.results[index], button = viewEl.querySelector(`[data-key="flip-${index}"]`);
    if (!button) return;
    button.classList.add('is-open');
    button.dataset.action = 'card';
    button.dataset.value = result.card.id;
    button.setAttribute('aria-label', `${cardLabel(result.card)}, ${result.isNew ? 'new' : `duplicate, +${result.value} coins`}`);
  }

  // ---- Squad ----
  function assign(cardId) {
    const cards = lineup(), card = L.byId[cardId], slot = picker.slot, at = save.xi.indexOf(cardId);
    if (at === slot) return;
    if (at >= 0) [save.xi[at], save.xi[slot]] = [save.xi[slot], save.xi[at]];
    else if (cards.some((other, j) => other && j !== slot && L.person(other) === L.person(card))) return;
    else save.xi[slot] = cardId;
    picker = null;
    offerList = null;
    persist();
    OGAudio.play('move');
    render(`slot-${slot}`);
    const rating = myRating();
    ui.announce(`${card.name} in at ${L.formations[save.formation][slot][0]}. OVR ${rating.ovr}, chemistry ${rating.chem}.`);
  }
  function setFormation(name) {
    if (!L.formations[name]) return;
    formationOpen = false;
    if (name === save.formation) return render('formation-open');
    const players = lineup().filter(Boolean);
    save.formation = name;
    save.xi = L.bestXI(players, name).map(card => card ? card.id : null);
    offerList = null;
    persist();
    OGAudio.play('move');
    render('formation-open');
    const rating = myRating();
    ui.announce(`${name}. ${L.formationInfo[name].text} OVR ${rating.ovr}, chemistry ${rating.chem}.`);
  }
  function autoPick() {
    save.xi = L.bestXI(save.owned.map(cardOf), save.formation).map(card => card ? card.id : null);
    offerList = null;
    persist();
    OGAudio.play('move');
    render('auto');
    const rating = myRating();
    ui.announce(`Best XI picked. OVR ${rating.ovr}, chemistry ${rating.chem}.`);
  }

  // ---- Live match: simulation from FootballLogic, drawn on the pitch canvas ----
  const other = side => side === 'home' ? 'away' : 'home';
  const keeperOf = side => L.formations[live.match[side].formation].findIndex(([pos]) => pos === 'GK');
  const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  function spot(side, slot) {
    const [pos, x, y] = L.formations[live.match[side].formation][slot];
    let u = .05 + y * .5 + (pos === 'GK' ? 0 : live.push[side]), v = .1 + x * .8;
    if (live.run?.side === side && live.run.slot === slot) { const [du, dv] = runOffset(); u += du; v += dv; }
    if (!reduced()) {
      const t = live.time + slot * 1.7 + (side === 'home' ? 0 : 3);
      u += Math.sin(t * .9) * .008;
      v += Math.cos(t * .7) * .012;
    }
    return side === 'home' ? { u, v } : { u: 1 - u, v: 1 - v };
  }
  const where = point => point.side ? spot(point.side, point.slot) : point;
  // How far a player running with the ball is from their place, in their own half's terms.
  const runOffset = (run = live.run) => run ? [0, 1].map(i => run.a[i] + (run.b[i] - run.a[i]) * run.w) : [0, 0];
  // The runner eases back into place over the next movement of the ball.
  const settleRun = () => { if (live.run && !live.run.back) live.run = { ...live.run, a: [0, 0], b: runOffset(), w: 1, back: true }; };
  const setBar = on => $('overlay').classList.toggle('fc-overlay-bar', on);
  function stageText(context, opponent) {
    if (context.mode === 'cup' && save.cup) return `${L.cups[save.cup.id].name}${save.cup.era ? ' ' + L.eraLabel(save.cup.era) : ''} · ${L.cupStages[save.cup.round]}${context.knockout ? ' · a draw goes to penalties' : ''}`;
    if (context.mode === 'event' && context.super) return `${L.eventById[context.event].name} · round ${context.round + 1} of 3 · Hard · ${L.twistOf(context.event, context.round).tag}`;
    if (context.mode === 'event') return `${L.eventById[context.event].name} challenge · ${L.twists[context.event].tag}`;
    return opponent.kind === 'classic' ? 'Classic match' : '';
  }
  function kickOff(opponent, context = { mode: 'friendly' }) {
    if (live) cancelAnimationFrame(live.frame);
    // Super rounds are always played on Hard.
    const difficulty = context.super ? 'hard' : context.mode === 'cup' && save.cup ? save.cup.difficulty : ui.difficulty;
    const mine = { name: squadName(), lineup: lineup(), formation: save.formation, manager: myManager()?.id || null };
    liveEl.querySelector('.fc-bug-team .fc-side').textContent = squadName();
    const theirs = { name: opponent.name, lineup: opponent.lineup, formation: opponent.formation, boost: (L.difficultyBoost[difficulty] || 0) + (opponent.lift || 0), ...L.opponentTactic(opponent.name, difficulty) };
    const kits = { home: myKit(), away: teamKit(opponent) };
    // An event challenge starts the way its twist says: a later minute, a
    // score already up, golden goal, or straight to penalties.
    const twist = context.mode === 'event' ? L.twistOf(context.event, context.round) : null, start = twist ? twist.start : {};
    if (start.knockout) context.knockout = true;
    const match = L.createMatch(mine, theirs, start);
    live = {
      opponent, context, ids: save.xi.slice(), difficulty, match, rng: Math.random, clock: match.minute, speed: matchSpeed, twist,
      phase: 'flow', paused: false, done: false, shown: [...match.score], possession: 'home', carrier: null, ball: { u: .5, v: .5 },
      path: null, push: { home: 0, away: 0 }, flash: null, half: match.minute >= 45, time: 0, wait: 0, then: null, frame: 0, last: 0,
      kits, colours: matchColours(kits.home, kits.away), trail: [], confetti: [], shootout: null, boards: [false, false]
    };
    picker = detail = null;
    setBar(false);
    ui.hideOverlay();
    ui.setPaused(false);
    $('fc-away').textContent = opponent.name;
    $('fc-home-kit').innerHTML = shirt(kits.home);
    $('fc-away-kit').innerHTML = shirt(kits.away);
    const stage = $('fc-stage');
    stage.textContent = stageText(context, opponent);
    stage.hidden = !stage.textContent;
    $('fc-report').hidden = true;
    $('fc-report').innerHTML = '';
    $('fc-timeline').innerHTML = '';
    $('fc-play-controls').hidden = false;
    $('fc-shoot-controls').hidden = true;
    liveEl.classList.remove('is-done');
    startPlay('home');
    updateScore();
    updateClock();
    updateLiveButtons();
    setCommentary(twist ? `${twist.startText}. ${twist.goalText}.` : `Kick-off against ${opponent.name}. ${tacticsLine()}`);
    if (twist && !start.pens) live.flash = context.super ? { text: `ROUND ${context.round + 1}`, side: null, t: 2.8, sub: twist.setup === 'full' ? twist.goalText : `${twist.short} · ${twist.goalText}` }
      : { text: twist.setup === 'full' ? 'CHALLENGE' : twist.short.toUpperCase(), side: null, t: 2.8, sub: twist.goalText };
    render('ment-0');
    ui.announce(`Kick-off. You against ${opponent.name}, OVR ${opponent.ovr}.${stage.textContent ? ' ' + stage.textContent + '.' : ''}${twist ? ` ${twist.startText}. ${twist.goalText}.` : ''} ${tacticsLine()}`);
    live.last = performance.now();
    live.frame = requestAnimationFrame(tick);
    if (start.pens) finish();
  }
  function startPlay(side) {
    live.run = null;
    live.ball = { u: .5, v: .5 };
    live.possession = side;
    const slots = L.formations[live.match[side].formation];
    live.carrier = { side, slot: Math.max(0, slots.findIndex(([pos], slot) => (pos === 'ST' || pos === 'AM') && !live.match[side].off.includes(slot))) };
    live.path = null;
    live.trail = [];
  }
  function setCommentary(text) { $('fc-commentary').textContent = text; }
  // Who plays how: your manager's tactic, and theirs.
  function tacticsLine() {
    const boss = live.match.home.manager ? L.managerById[live.match.home.manager] : null;
    return `${boss ? `${boss.short}'s side plays ${tacticName(boss.tactic)}` : 'You play Balanced'}; ${live.opponent.name} play ${tacticName(live.match.away.plan.id)}.`;
  }
  const scoreText = () => `You ${live.shown[0]}, ${live.opponent.name} ${live.shown[1]}`;
  function updateScore() { $('fc-score').textContent = `${live.shown[0]}–${live.shown[1]}`; }
  function updateClock() { $('fc-clock').textContent = live.shootout ? `Pens ${live.shootout.state.score[0]}–${live.shootout.state.score[1]}` : `${L.minuteText(live.match)}′`; }
  // Goals (with penalties, free kicks, headers, corners, and counters
  // marked), yellow cards, and red cards.
  const goalTag = { penalty: 'pen', freekick: 'FK', header: 'header', long: 'long range' };
  const goalNote = event => event.setPiece === 'corner' ? 'corner' : event.counter ? 'counter' : goalTag[event.kind];
  function renderTimeline(upTo) {
    const items = live.match.events.filter(event => (event.type === 'goal' || event.booking != null || event.red != null) && event.minute <= upTo);
    $('fc-timeline').innerHTML = items.map(event => {
      const at = `<b>${L.minuteText(event)}′</b>`, side = other(event.side), red = event.red != null, card = red ? event.red : event.booking;
      const booked = card == null ? '' : `<li class="is-${side} ${red ? 'is-red' : 'is-booking'}">${at} ${esc(shortName(live.match[side].lineup[card]))}<span class="sr-only">, ${red ? event.second ? 'second yellow, sent off' : 'red card' : 'yellow card'}</span></li>`;
      if (event.type !== 'goal') return booked;
      return booked + `<li class="is-${event.side}">${at} ${esc(shortName(live.match[event.side].lineup[event.player]))}${goalNote(event) ? ` <small>${goalNote(event)}</small>` : ''}</li>`;
    }).join('');
  }
  function updateLiveButtons() {
    liveEl.querySelectorAll('[data-action="mentality"]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.value) === live.match.mentality)));
    const speed = $('fc-speed');
    speed.textContent = `${live.speed}×`;
    speed.setAttribute('aria-label', `Match speed ${live.speed}×`);
  }
  function wait(seconds, then) {
    live.phase = 'wait';
    live.wait = seconds / Math.sqrt(live.speed);
    live.then = then;
  }
  // Between moments the ball moves the way each side's manager wants:
  // short passes to the nearest players (Tiki-Taka), long balls from the
  // back to the strikers (Route One), out to the wings (Wing Play), defenders
  // in the passing (Total Football), and runs with the ball (Joga Bonito).
  // Misplaced passes and the other side's press give the ball away.
  const passWeights = { GK: .2, CB: .7, RB: 1, LB: 1, DM: 1.6, CM: 2, AM: 2, RW: 1.6, LW: 1.6, ST: 1.2 };
  const passStyles = {
    tiki: { near: 2.6, lift: { DM: 1.3, CM: 1.3, AM: 1.2, ST: .7 }, dur: .78 },
    direct: { long: 5, lift: { CM: .6, AM: .6 }, dur: 1.35 },
    wing: { lift: { RW: 2.4, LW: 2.4, RB: 1.8, LB: 1.8, CM: .8 } },
    total: { lift: { GK: 1.6, CB: 1.9, RB: 1.3, LB: 1.3 }, dur: .9 },
    flair: { lift: { AM: 1.4, RW: 1.4, LW: 1.4 }, dribble: .34 },
    counter: { long: 2, lift: { ST: 1.6, RW: 1.3, LW: 1.3 }, dur: 1.15 },
    bolt: { lift: { CB: 1.3, DM: 1.4 } },
    shoot: { lift: { AM: 1.3, ST: 1.3 } }
  };
  const backLine = new Set(['GK', 'CB', 'RB', 'LB', 'DM']);
  function nextPass() {
    const mine = live.match[live.possession].plan, them = live.match[other(live.possession)].plan;
    if (Math.random() < Math.min(.42, .18 * (1 - mine.acc) / .17 + 1.6 * them.press)) live.possession = other(live.possession);
    const side = live.possession, team = live.match[side], slots = L.formations[team.formation], plan = team.plan, style = (plan.k && passStyles[plan.id]) || {};
    const holder = live.carrier?.side === side && !team.off.includes(live.carrier.slot) ? live.carrier.slot : null, at = holder == null ? null : slots[holder];
    const scale = (factor = 1) => 1 + plan.k * (factor - 1);
    // A run with the ball, a few yards forward (on from the last run, if the
    // same player has it). Otherwise the runner drifts back into shape.
    const was = runOffset();
    if (at && style.dribble && Math.random() < style.dribble * plan.k) {
      const start = live.run?.side === side && live.run.slot === holder ? was : [0, 0];
      live.run = null;
      const base = spot(side, holder), sign = side === 'home' ? 1 : -1;
      const end = [Math.min(.22, start[0] + .05 + Math.random() * .04), Math.max(-.12, Math.min(.12, start[1] + (Math.random() - .5) * .08))];
      live.run = { side, slot: holder, a: start, b: end, w: 0 };
      live.path = { from: { ...live.ball }, points: [{ u: base.u + sign * end[0], v: base.v + sign * end[1] }], index: 0, t: 0, dur: .7 / Math.sqrt(live.speed), run: true };
      return;
    }
    settleRun();
    const options = slots.map(([pos, x, y], slot) => {
      if (slot === holder || team.off.includes(slot)) return [slot, 0];
      let w = passWeights[pos] * scale(style.lift?.[pos]);
      if (style.near && at) w /= 1 + scale(style.near) * 6 * Math.hypot(x - at[1], y - at[2]) ** 2;
      if (style.long && at && backLine.has(at[0]) && ['ST', 'RW', 'LW'].includes(pos)) w *= scale(style.long);
      return [slot, w];
    });
    let roll = Math.random() * options.reduce((sum, [, w]) => sum + w, 0), slot = 0;
    for (const [i, w] of options) { roll -= w; if (roll < 0) { slot = i; break; } }
    live.path = { from: { ...live.ball }, points: [{ side, slot }], index: 0, t: 0, dur: .62 * scale(style.dur) / Math.sqrt(live.speed) };
  }
  function advancePath(dt) {
    const path = live.path;
    path.t += dt / path.dur;
    const from = path.from, to = where(path.points[path.index]), k = ease(Math.min(1, path.t));
    if (live.run) {
      if (path.run) live.run.w = k;
      else if (live.run.back) { live.run.w = 1 - k; if (path.t >= 1) live.run = null; }
    }
    // The ball lifts on longer passes and finishes at the shot's height.
    const lift = Math.min(7, Math.hypot((to.u - from.u) * 105, (to.v - from.v) * 68) * .15);
    live.ball = { u: from.u + (to.u - from.u) * k, v: from.v + (to.v - from.v) * k, z: (from.z || 0) + ((to.z || 0) - (from.z || 0)) * k + Math.sin(Math.PI * Math.min(1, path.t)) * lift };
    if (path.t < 1) return;
    const reached = path.points[path.index];
    if (reached.side) live.carrier = reached;
    path.index++;
    path.t = 0;
    path.from = { ...live.ball };
    if (path.index >= path.points.length) { live.path = null; path.done?.(); }
  }
  function startEvent(event) {
    settleRun();
    live.phase = 'event';
    live.possession = event.side;
    const attackingUp = event.side === 'home', goalU = attackingUp ? 1 : 0, defending = other(event.side);
    const points = event.chain.map(slot => ({ side: event.side, slot }));
    const wide = (Math.random() < .5 ? -1 : 1);
    const ends = {
      goal: { u: attackingUp ? .995 : .005, v: .5 + (Math.random() - .5) * .07, z: .3 + Math.random() * 1.9 },
      miss: { u: goalU, v: .5 + wide * (.1 + Math.random() * .08), z: Math.random() < .5 ? 3.8 : .5 },
      post: { u: goalU, v: .5 + wide * .062, z: 1.4 },
      save: { side: defending, slot: event.other ?? keeperOf(defending) },
      tackle: { side: defending, slot: event.other ?? 1 },
      block: { side: defending, slot: event.other ?? 1 },
      foul: { side: defending, slot: event.foul ?? 1 }
    };
    // An offside run ends where the pass finds the runner.
    if (ends[event.type]) points.push(ends[event.type]);
    const name = slot => live.match[event.side].lineup[slot].name, lead = event.counter ? (event.build === 'press' ? 'Won back high! ' : 'On the counter: ') : '';
    const names = () => event.chain.map(name).join(' → '), slots = L.formations[live.match[event.side].formation];
    const joiner = event.chain.find(slot => ['CB', 'GK'].includes(slots[slot][0]));
    setCommentary(event.kind === 'penalty' ? `Penalty! ${name(event.player)} steps up …` : event.kind === 'freekick' && event.foul != null ? `Free kick in range. ${name(event.player)} stands over it …`
      : event.setPiece === 'corner' ? `Corner. ${name(event.chain[0])} swings it in for ${name(event.player)} …` : lead ? `${lead}${names()} …`
      : event.build === 'long' && event.chain.length > 1 ? `${name(event.chain[0])} goes long for ${name(event.player)} …`
      : event.build === 'patient' ? `${event.chain.length - 1} passes: ${names()} …`
      : event.build === 'wide' && event.kind !== 'header' ? `${name(event.chain[event.chain.length - 2])} takes it down the wing for ${name(event.player)} …`
      : event.build === 'overlap' && joiner != null ? `${name(joiner)} joins the attack: ${names()} …`
      : event.build === 'dribble' ? `${name(event.player)} takes on a defender …`
      : event.kind === 'long' ? `${event.chain.slice(0, -1).map(name).join(' → ')}${event.chain.length > 1 ? ' → ' : ''}${name(event.player)} lines up a shot from distance …`
      : event.kind === 'header' ? `${name(event.chain[event.chain.length - 2])} swings in a cross for ${name(event.player)} …`
      : event.kind === 'breakaway' ? `${name(event.player)} breaks clear …` : event.chain.map(name).join(' → ') + ' …');
    // Tackles, blocks, offsides, and fouls play out quicker than shots.
    const quick = ['tackle', 'block', 'offside', 'foul'].includes(event.type);
    live.path = { from: { ...live.ball }, points, index: 0, t: 0, dur: (quick ? .3 : .4) / Math.sqrt(live.speed), done: () => resolveEvent(event) };
  }
  // Confetti in the scorer's colours for the club's goals (not with reduced motion).
  function burst(side) {
    if (reduced()) return;
    const colours = live.colours[side];
    for (let i = 0; i < 70; i++) live.confetti.push({ x: .5 + (Math.random() - .5) * .3, y: .35, vx: (Math.random() - .5) * .9, vy: -.35 - Math.random() * .6, spin: Math.random() * 6, rot: Math.random() * 6, life: 1.6 + Math.random() * .8, colour: '#' + colours[i % 2] });
  }
  function resolveEvent(event) {
    setCommentary(`${L.minuteText(event)}′ ${event.text}`);
    const defending = other(event.side);
    if (event.type === 'goal') {
      live.shown[event.side === 'home' ? 0 : 1]++;
      updateScore();
      renderTimeline(event.minute);
      live.flash = { text: live.match.golden ? 'GOLDEN GOAL' : 'GOAL', side: event.side, t: 1.8, sub: live.match[event.side].lineup[event.player].name };
      if (event.side === 'home') burst('home');
      OGAudio.play(event.side === 'home' ? 'success' : 'failure');
      ui.announce(`${L.minuteText(event)} minutes. ${event.text} ${scoreText()}.`);
      wait(1.6, () => { startPlay(defending); afterMinute(); });
      return;
    }
    if (event.red != null) {
      // Sent off: the player leaves the pitch, and the side plays on with ten.
      live.flash = { text: 'RED CARD', side: defending, t: 1.7, sub: `${live.match[defending].lineup[event.red].name}${event.second ? ' · second yellow' : ''}`, colour: '#ff5b4d' };
      ui.announce(`${L.minuteText(event)} minutes. ${event.text}`);
    } else if (event.booking != null) live.flash = { text: 'YELLOW CARD', side: defending, t: 1.3, sub: live.match[defending].lineup[event.booking].name, card: true };
    if (event.booking != null || event.red != null) renderTimeline(event.minute);
    const carded = event.booking != null || event.red != null;
    if (event.type === 'foul') {
      // A free kick in midfield: the fouled side keeps the ball.
      live.possession = event.side;
      live.carrier = { side: event.side, slot: event.fouled };
      OGAudio.play('hit');
      wait(event.red != null ? 1.5 : carded ? 1.1 : .6, afterMinute);
      return;
    }
    live.possession = defending;
    if (event.type === 'miss' || event.type === 'post' || event.type === 'offside') {
      live.carrier = { side: defending, slot: keeperOf(defending) };
      live.ball = spot(defending, live.carrier.slot);
    } else live.carrier = { side: defending, slot: event.other };
    if (event.type === 'post' || event.type === 'save' || carded) OGAudio.play('hit');
    wait(event.red != null ? 1.5 : carded ? 1.1 : ['tackle', 'block', 'offside'].includes(event.type) ? .3 : .45, afterMinute);
  }
  function afterMinute() {
    const match = live.match;
    if (match.finished) return finish();
    // The fourth official's board: stoppage time, once each half.
    const k = match.minute === 45 ? 0 : match.minute === 90 ? 1 : -1;
    if (k >= 0 && match.added[k] && !live.boards[k]) {
      live.boards[k] = true;
      const n = match.added[k], text = `${n} minute${n === 1 ? '' : 's'} of stoppage time`;
      live.flash = { text: `+${n}`, side: null, t: 1.5, sub: text.toUpperCase() };
      setCommentary(`${match.minute}′ The board goes up: ${text}.`);
      ui.announce(`${text}.`);
      wait(1.1, afterMinute);
      return;
    }
    if (k === 0 && !live.half && match.plus >= match.added[0]) {
      live.half = true;
      setCommentary(`Half-time. ${scoreText()}.`);
      ui.announce(`Half-time. ${scoreText()}.`);
      live.flash = { text: 'HALF-TIME', side: null, t: 1.6 };
      wait(1.6, () => startPlay('away'));
      return;
    }
    live.phase = 'flow';
  }
  function step(dt) {
    live.time += dt;
    if (live.flash && (live.flash.t -= dt) <= 0) live.flash = null;
    if (live.confetti.length) {
      for (const bit of live.confetti) { bit.vy += 1.1 * dt; bit.x += bit.vx * dt; bit.y += bit.vy * dt; bit.rot += bit.spin * dt; bit.life -= dt; }
      live.confetti = live.confetti.filter(bit => bit.life > 0 && bit.y < 1.2);
    }
    if (live.shootout) return stepShootout(dt);
    // The camera follows the ball, slowly.
    const focus = live.cam ||= { u: .5, v: .5 }, follow = Math.min(1, dt * 1.4);
    focus.u += (live.ball.u - focus.u) * follow;
    focus.v += (live.ball.v - focus.v) * follow;
    for (const side of ['home', 'away']) {
      const target = live.possession === side ? .1 : -.03;
      live.push[side] += (target - live.push[side]) * Math.min(1, dt * 2);
    }
    if (live.path) {
      advancePath(dt);
      live.trail.push({ ...live.ball });
      if (live.trail.length > 9) live.trail.shift();
    } else if (live.trail.length) live.trail.shift();
    if (live.done) return;
    if (live.phase === 'flow') {
      live.clock += dt * 3 * live.speed;
      if (live.clock >= live.match.minute + 1) {
        const event = L.playMinute(live.match, live.rng);
        live.clock = live.match.minute;
        updateClock();
        if (event) startEvent(event);
        else {
          // Fouls, corners, and clearances that are not moments of their own.
          if (live.match.note) setCommentary(`${L.minuteText(live.match)}′ ${live.match.note}`);
          afterMinute();
        }
      }
      if (live && !live.done && live.phase === 'flow' && !live.path) nextPass();
    } else if (live.phase === 'wait' && (live.wait -= dt) <= 0) {
      const then = live.then;
      live.phase = 'flow';
      live.then = null;
      then?.();
    }
  }
  function tick(now) {
    if (!live) return;
    live.frame = 0;
    if (live.paused || live.done || document.hidden) return;
    const dt = Math.min(.1, Math.max(0, (now - live.last) / 1000));
    live.last = now;
    step(dt);
    pitchView.draw();
    if (live && !live.done && !live.paused && !live.frame) live.frame = requestAnimationFrame(tick);
  }
  function togglePause() {
    if (!live || live.done) return;
    live.paused = !live.paused;
    ui.setPaused(live.paused);
    if (live.paused) {
      cancelAnimationFrame(live.frame);
      live.frame = 0;
      setBar(false);
      ui.showOverlay('Paused', live.shootout ? `Penalties · ${live.match.score[0]}–${live.match.score[1]}, ${live.shootout.state.score[0]}–${live.shootout.state.score[1]} on penalties` : `${L.minuteText(live.match)}′ · ${scoreText()}`, 'Resume', togglePause);
    } else {
      ui.hideOverlay();
      live.last = performance.now();
      live.frame = requestAnimationFrame(tick);
    }
  }
  function skip() {
    if (!live || live.done || live.shootout) return;
    L.simulate(live.match, live.rng);
    live.path = null;
    live.flash = null;
    live.shown = [...live.match.score];
    updateScore();
    updateClock();
    renderTimeline(90);
    finish();
  }

  // ---- Penalty shootout: the club aims its kicks and picks the keeper's dive ----
  const directions = ['Left', 'Centre', 'Right'];
  const pensText = () => `Penalties ${live.shootout.state.score[0]}–${live.shootout.state.score[1]}`;
  function startShootout() {
    const team = side => ({ lineup: live.match[side].lineup, formation: live.match[side].formation });
    live.shootout = { state: L.createShootout(team('home'), team('away')), anim: null, banner: null, pause: 0, waiting: false };
    live.phase = 'shootout';
    live.path = null;
    live.flash = null;
    live.trail = [];
    $('fc-play-controls').hidden = true;
    $('fc-shoot-controls').hidden = false;
    updateClock();
    OGAudio.play('flip');
    promptKick(live.twist?.start.pens ? 'Straight to penalties. ' : `${live.match.golden ? 'No golden goal' : 'Full time'} ${live.match.score[0]}–${live.match.score[1]}. `);
    $('fc-shoot-group').querySelector('[data-value="-1"]').focus({ preventScroll: true });
    if (!live.frame && !live.paused) { live.last = performance.now(); live.frame = requestAnimationFrame(tick); }
  }
  function promptKick(lead = '') {
    const shootout = live.shootout, next = L.nextKick(shootout.state), mine = next.side === 'home';
    shootout.waiting = true;
    const group = $('fc-shoot-group');
    group.setAttribute('aria-label', mine ? `Aim ${next.shooter.name}'s penalty` : `Dive to stop ${next.shooter.name}`);
    group.querySelectorAll('button').forEach(button => {
      const value = Number(button.dataset.value);
      button.textContent = mine ? directions[value + 1] : value ? `Dive ${directions[value + 1].toLowerCase()}` : 'Stay';
      button.removeAttribute('aria-disabled');
    });
    const text = `${lead}${pensText()}. ${mine ? `${next.shooter.name} to take: pick a corner.` : `${next.shooter.name} steps up: pick your dive.`}`;
    setCommentary(text);
    ui.announce(text);
  }
  function kick(choice) {
    const shootout = live?.shootout;
    if (!shootout || !shootout.waiting || shootout.state.done || live.paused) return;
    const next = L.nextKick(shootout.state), mine = next.side === 'home', guess = L.penaltyGuess(Math.random);
    const taken = L.takeKick(shootout.state, mine ? choice : guess, mine ? guess : choice, Math.random);
    shootout.waiting = false;
    $('fc-shoot-group').querySelectorAll('button').forEach(button => button.setAttribute('aria-disabled', 'true'));
    shootout.anim = { kick: taken, shooter: next.shooter, t: 0, dur: reduced() ? 0 : 1, resolved: false };
  }
  function stepShootout(dt) {
    const shootout = live.shootout;
    if (shootout.banner && (shootout.banner.t -= dt) <= 0) shootout.banner = null;
    if (!shootout.anim) return;
    shootout.anim.t += dt;
    if (!shootout.anim.resolved && shootout.anim.t >= shootout.anim.dur) {
      shootout.anim.resolved = true;
      shootout.pause = reduced() ? .5 : 1;
      resolveKick();
    } else if (shootout.anim.resolved && (shootout.pause -= dt) <= 0) {
      shootout.anim = null;
      if (shootout.state.done) settle(); else promptKick();
    }
  }
  function resolveKick() {
    const shootout = live.shootout, { kick: taken, shooter } = shootout.anim, mine = taken.side === 'home';
    shootout.banner = { text: { goal: 'GOAL', save: 'SAVED', miss: 'MISSED' }[taken.result], side: taken.result === 'goal' ? taken.side : other(taken.side), t: 1.1 };
    if (taken.result === 'goal' && mine) burst('home');
    OGAudio.play(taken.result === 'goal' ? (mine ? 'success' : 'failure') : mine ? 'failure' : 'hit');
    updateClock();
    const text = `${shooter.name} ${{ goal: 'scores', save: 'is saved', miss: 'misses' }[taken.result]}. ${pensText()}.`;
    setCommentary(text);
    ui.announce(text);
  }
  function autoPens() {
    const shootout = live?.shootout;
    if (!shootout || live.done) return;
    while (!shootout.state.done) L.takeKick(shootout.state, L.penaltyGuess(Math.random), L.penaltyGuess(Math.random), Math.random);
    shootout.anim = null;
    shootout.banner = null;
    updateClock();
    settle();
  }

  // ---- Full time: rewards, cup progress, event objectives, and the report ----
  function finish() {
    if (!live || live.done || live.shootout) return;
    const [goals, against] = live.match.score;
    if (live.context.knockout && goals === against) return startShootout();
    settle();
  }
  function drawEventCard(id) {
    const list = L.eventCards[id].slice(1).filter(card => !owned.has(card.id));
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }
  function addCard(card) {
    owned.add(card.id);
    save.owned.push(card.id);
  }
  // Counts a summary towards the joined events (and Super events); each
  // finished objective pays a card. An event whose three objectives are done
  // leaves its slot, so another can be joined.
  function noteProgress(summary) {
    const notes = L.applyObjectives(save.events, summary, save.joined).map(({ event, index }) => {
      const info = L.eventById[event];
      if (info.super) { save.coins += superObjectiveCoins; return `${info.name}: ${info.objectives[index].text} ✓ (+${superObjectiveCoins.toLocaleString('en')} coins)`; }
      const card = drawEventCard(event);
      if (card) { addCard(card); rewardQueue.push({ title: `${info.name} objective`, cards: [card] }); } else save.coins += eventSpareCoins;
      return `${info.name}: ${info.objectives[index].text} ✓${card ? '' : ` (+${eventSpareCoins} coins)`}`;
    });
    for (const id of save.joined.filter(id => L.eventReady(save.events, id))) {
      save.joined = save.joined.filter(other => other !== id);
      notes.push(`${L.eventById[id].name}: challenge unlocked, and a slot is free to join another event`);
    }
    return notes;
  }
  function winEvent(id) {
    const info = L.eventById[id], state = save.events[id] ||= { p: [0, 0, 0], won: false };
    if (state.won) return [];
    state.won = true;
    save.coins += eventChallengeCoins;
    const head = L.eventCards[id][0];
    if (!owned.has(head.id)) { addCard(head); rewardQueue.push({ title: `${info.name} challenge`, cards: [head] }); }
    return [`${info.name} complete: ${head.name} and +${eventChallengeCoins} coins`];
  }
  // A Super round won pays its Cosmic card and coins; the third wins the event.
  function winSuperRound(id, round) {
    const info = L.eventById[id], state = save.events[id] ||= { p: [0, 0, 0], won: false, r: 0 };
    if (state.won || (state.r || 0) !== round) return [];
    state.r = round + 1;
    state.won = state.r >= 3;
    save.coins += superRoundCoins[round];
    const prize = L.superPrize(id, round);
    if (!owned.has(prize.id)) { addCard(prize); rewardQueue.push({ title: `${info.name} · round ${round + 1}`, cards: [prize] }); }
    return [state.won ? `${info.name} complete: ${prize.name} ${prize.ovr} and +${superRoundCoins[round].toLocaleString('en')} coins` : `${info.name} round ${round + 1} won: ${prize.name} ${prize.ovr} and +${superRoundCoins[round].toLocaleString('en')} coins. Round ${round + 2} is next`];
  }
  // The club levels up only at full time; each new level pays out once.
  function levelUp() {
    const { level } = L.clubLevel(L.clubXP(L.clubSummary(save)));
    if (save.level >= level) return [];
    let coins = 0, packs = 0;
    while (save.level < level) {
      const reward = L.levelReward(++save.level);
      coins += reward.coins;
      if (reward.pack) { packs++; rewardQueue.push({ pack: reward.pack, filter: { era: 'ANY', nation: 'ANY' }, title: `Level ${save.level} reward` }); }
    }
    save.coins += coins;
    toast(`Club level ${save.level}!`, 'is-level');
    return [`Club level ${save.level}! +${coins.toLocaleString('en')} coins${packs ? ` and ${packs > 1 ? packs + ' Premium packs' : 'a Premium pack'}` : ''}`];
  }
  function settle() {
    if (!live || live.done) return;
    live.done = true;
    liveEl.classList.add('is-done');
    cancelAnimationFrame(live.frame);
    live.frame = 0;
    live.shown = [...live.match.score];
    updateScore();
    updateClock();
    renderTimeline(90);
    const [goals, against] = live.match.score, opponent = live.opponent, context = live.context, pens = live.shootout?.state;
    const shootout = pens?.done ? (pens.winner === 'home' ? 'won' : 'lost') : null;
    const outcome = shootout ? (shootout === 'won' ? 'win' : 'loss') : goals > against ? 'win' : goals < against ? 'loss' : 'draw';
    const coins = L.matchReward(opponent.ovr, outcome, live.difficulty, goals);
    save.coins += coins;
    save.record[outcome[0]]++;
    save.record.gf += goals;
    save.record.ga += against;
    // Recent form, newest first, and the counters behind achievements.
    save.form.unshift({ r: outcome[0], s: [Math.min(goals, 99), Math.min(against, 99)], o: opponent.name.slice(0, 40), p: pens?.done ? [...pens.score] : null });
    save.form.length = Math.min(save.form.length, 10);
    if (!against) save.tally.clean++;
    save.tally.big = Math.max(save.tally.big, Math.min(99, goals - against));
    if (shootout === 'won') save.tally.pens++;
    // Club stats for each card that played: games, goals, assists.
    live.ids.forEach(id => { if (id && owned.has(id)) (save.stats[id] ||= [0, 0, 0])[0]++; });
    for (const event of live.match.events) {
      if (event.side !== 'home' || event.type !== 'goal') continue;
      const scorer = live.ids[event.player], helper = event.assist != null ? live.ids[event.assist] : null;
      if (save.stats[scorer]) save.stats[scorer][1]++;
      if (helper && save.stats[helper]) save.stats[helper][2]++;
    }
    // New players come on the market after every match.
    save.market.items = L.marketListings(Math.random);
    const xp = L.matchXP(live.match), gained = L.matchEssence[outcome];
    let ready = 0;
    live.ids.forEach((id, slot) => {
      if (!id || !owned.has(id) || L.byId[id].special) return;
      const before = evoInfo(id).ready;
      save.xp[id] = Math.min(9999, (save.xp[id] || 0) + xp[slot]);
      if (!before && evoInfo(id).ready) ready++;
    });
    save.essence += gained;
    const notes = [];
    if (context.mode === 'friendly' && opponent.kind === 'classic' && outcome === 'win') {
      const filter = { nation: opponent.key[0], era: opponent.key[1] };
      rewardQueue.push({ pack: 'premium', filter });
      notes.push(`${packTitle(filter)} Premium pack`);
    }
    const summary = L.matchSummary(live.match, { mode: context.mode, kind: opponent.kind, difficulty: live.difficulty, shootout });
    if (context.mode === 'event' && live.twist.setup !== 'full') notes.push(`Twist: ${live.twist.startText[0].toLowerCase()}${live.twist.startText.slice(1)}`);
    if (context.mode === 'event' && outcome === 'win') {
      if (!L.twistMet(context.event, summary, pens, context.round)) notes.push(`${context.super ? `Round ${context.round + 1} still open` : 'Challenge still open'}: you needed to ${live.twist.goalText[0].toLowerCase()}${live.twist.goalText.slice(1)}`);
      else if (context.super) notes.push(...winSuperRound(context.event, context.round));
      else { summary.challenge = true; notes.push(...winEvent(context.event)); }
    }
    let placing = null;
    if (context.mode === 'cup' && save.cup) {
      const cup = save.cup, info = L.cups[cup.id];
      L.cupRecord(cup, goals, against, pens?.done ? [...pens.score] : null);
      L.cupAdvance(cup, Math.random);
      placing = L.cupPlacing(cup);
      if (placing) {
        const prize = info.prizes[placing];
        save.coins += prize;
        if (placing === 'champion') {
          save.trophies[cup.id] = (save.trophies[cup.id] || 0) + 1;
          rewardQueue.push({ pack: info.pack, filter: { era: cup.era || 'ANY', nation: 'ANY' }, title: `${info.name} prize` });
        }
        notes.push({ champion: `Champions! +${prize} coins and a ${L.packs[info.pack].name} pack`, final: `Runners-up: +${prize} coins`, semi: `Out in the semi-final: +${prize} coins`, group: 'Out in the group stage' }[placing]);
      } else notes.push(`Next: ${L.cupStages[cup.round]}`);
    }
    if (summary.hatTrick) save.tally.hat++;
    // Say why a match did not count towards any event.
    if (live.difficulty === 'easy' && save.joined.length) notes.push('Event objectives do not count on Easy');
    else if (!save.joined.length && L.events.some(event => !event.super && !L.eventReady(save.events, event.id))) notes.push('Join up to 3 events in Play › Events to earn event cards');
    notes.push(...noteProgress(summary));
    if (placing) notes.push(...noteProgress({ type: 'cup', placing, difficulty: live.difficulty }));
    notes.push(...levelUp());
    persist();
    updateStats();
    const title = shootout ? `${outcome === 'win' ? 'Win' : 'Loss'} ${goals}–${against} · ${pens.score[0]}–${pens.score[1]} pens` : `${{ win: 'Win', draw: 'Draw', loss: 'Loss' }[outcome]} ${goals}–${against}`;
    const message = [`${opponent.name} · +${coins} coins · +${gained} essence${ready ? ` · ${ready} ready to evolve` : ''}`, ...notes].join(' · ');
    setCommentary(`Full time. ${scoreText()}${shootout ? `, ${pens.score[0]}–${pens.score[1]} on penalties` : ''}.`);
    $('fc-play-controls').hidden = false;
    $('fc-shoot-controls').hidden = true;
    OGAudio.play(outcome === 'win' ? 'success' : outcome === 'loss' ? 'failure' : 'flip');
    updateControls();
    showReport(outcome, shootout);
    pitchView.draw();
    setBar(true);
    const label = rewardQueue.some(item => item.pack) ? 'Open pack' : rewardQueue.length ? 'See rewards' : 'Continue';
    ui.showOverlay(title, message, label, () => endMatch());
  }
  // Player of the match: goals, assists, saves, and tackles, from either side.
  function playerOfMatch() {
    const score = {};
    const add = (side, slot, points, what) => { if (slot == null) return; const key = side + slot; (score[key] ||= { side, slot, points: 0, goals: 0, assists: 0, saves: 0, tackles: 0 }); score[key].points += points; score[key][what]++; };
    for (const event of live.match.events) {
      if (event.type === 'goal') { add(event.side, event.player, 3, 'goals'); add(event.side, event.assist, 2, 'assists'); }
      if (event.type === 'save') add(other(event.side), event.other, 1.2, 'saves');
      if (event.type === 'tackle' || event.type === 'block') add(other(event.side), event.other, .6, 'tackles');
    }
    const [goals, against] = live.match.score, winner = goals > against ? 'home' : goals < against ? 'away' : null;
    const best = Object.values(score).map(entry => ({ ...entry, card: live.match[entry.side].lineup[entry.slot] })).filter(entry => entry.card)
      .sort((a, b) => b.points + (b.side === winner) * 1.5 - a.points - (a.side === winner) * 1.5 || b.card.ovr - a.card.ovr)[0];
    if (!best) return null;
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    const line = [best.goals && plural(best.goals, 'goal'), best.assists && plural(best.assists, 'assist'), best.saves && plural(best.saves, 'save'), best.tackles && plural(best.tackles, 'tackle')].filter(Boolean).join(' · ');
    return { card: best.card, line: `${esc(live.match[best.side].name)} · ${line}` };
  }
  function showReport(outcome, shootout) {
    const match = live.match, stats = L.matchStats(match);
    const scorers = side => match.events.filter(event => event.side === side && event.type === 'goal').map(event => `<li>${esc(shortName(match[side].lineup[event.player]))} ${L.minuteText(event)}′${goalNote(event) ? ` <small>${goalNote(event)}</small>` : ''}</li>`).join('');
    const bar = (label, [a, b], sr = label) => `<div class="fc-rs${a + b ? '' : ' is-none'}" role="img" aria-label="${sr}: you ${a}, ${esc(live.opponent.name)} ${b}"><b aria-hidden="true">${a}</b><span class="fc-rs-bar" aria-hidden="true"><i style="width:${(a + b ? a / (a + b) * 100 : 50).toFixed(0)}%"></i></span><b aria-hidden="true">${b}</b><em aria-hidden="true">${label}</em></div>`;
    const star = playerOfMatch(), pens = live.shootout?.state;
    // Marks out of ten for your XI, best first.
    const marks = L.playerRatings(match, 'home'), formation = L.formations[match.home.formation];
    const ratings = match.home.lineup.map((card, slot) => card && { card, slot, mark: marks[slot] }).filter(Boolean).sort((a, b) => b.mark - a.mark || a.slot - b.slot)
      .map(({ card, slot, mark }) => `<li class="${mark >= 8 ? 'is-high' : mark < 6 ? 'is-low' : ''}"><em>${formation[slot][0]}</em><span>${esc(shortName(card))}</span><b>${mark.toFixed(1)}</b></li>`).join('');
    $('fc-report').innerHTML = `<div class="fc-report-in is-${outcome}">
      <p class="fc-report-title">Full time${shootout ? ' · penalties' : ''}</p>
      <div class="fc-report-score"><span>${shirt(live.kits.home)}<b>${esc(live.match.home.name)}</b></span><strong>${match.score[0]}–${match.score[1]}</strong><span>${shirt(live.kits.away)}<b>${esc(live.opponent.name)}</b></span></div>
      ${shootout ? `<p class="fc-report-pens">${pens.score[0]}–${pens.score[1]} on penalties</p>` : ''}
      <p class="fc-report-tactics"><span style="${tacticStyle(match.home.plan.id)}">${tacticIcon(match.home.plan.id)}${esc(tacticName(match.home.plan.id))}${match.home.manager ? ` · ${esc(L.managerById[match.home.manager].short)}` : ''}</span><span style="${tacticStyle(match.away.plan.id)}">${tacticIcon(match.away.plan.id)}${esc(tacticName(match.away.plan.id))}</span></p>
      <div class="fc-report-goals"><ul>${scorers('home')}</ul><ul>${scorers('away')}</ul></div>
      <div class="fc-report-stats">${bar('Possession %', stats.possession, 'Possession percent')}${bar('Passes', stats.passes)}${bar('Pass accuracy %', stats.accuracy, 'Pass accuracy percent')}${bar('Shots', stats.shots)}${bar('On target', stats.onTarget, 'Shots on target')}${bar('Expected goals', stats.xg)}${bar('Corners', stats.corners)}${bar('Offsides', stats.offsides)}${bar('Fouls', stats.fouls)}${bar('Yellow cards', stats.yellow)}${stats.red[0] + stats.red[1] ? bar('Red cards', stats.red) : ''}${bar('Saves', stats.saves)}</div>
      ${star ? `<div class="fc-report-star">${cardFace(star.card, 'is-mini')}<p><small>Player of the match</small><b>${esc(star.card.name)}</b><span>${star.line}</span></p></div>` : ''}
      <div class="fc-report-marks"><p>Your ratings</p><ol aria-label="Your player ratings out of ten">${ratings}</ol></div>
    </div>`;
    $('fc-report').hidden = false;
  }
  function endMatch() {
    stopLive();
    if (rewardQueue.length) { rewardReturn = 'match'; showNextReward(); } else setView('match');
  }
  function stopLive() {
    if (!live) return;
    cancelAnimationFrame(live.frame);
    live = null;
    offerList = null;
    setBar(false);
    ui.hideOverlay();
    ui.setPaused(false);
    pitchView.draw();
  }
  // Rewards (packs and event cards) are already in the club; this reveals them.
  function showNextReward() {
    const item = rewardQueue.shift();
    if (!item) return;
    if (item.pack) { openPack(item.pack, item.filter, true, item.title); return; }
    opening = { title: item.title, results: item.cards.map(card => ({ card, isNew: true, value: 0, essence: 0 })), revealed: new Set(), completed: [], free: true, tier: null, filter: null };
    view = 'packs';
    picker = detail = albumSet = null;
    OGAudio.play('move');
    render('flip-0');
    ui.announce(`${item.title}: ${item.cards.length === 1 ? 'one card' : item.cards.length + ' cards'} face down.`);
  }

  // ---- Drawing: a floodlit stadium, the teams in their colours, and the ball ----
  const crowdColours = ['#c94f3d', '#e8d9b5', '#3f6a8a', '#d9b04a', '#f4f1e8', '#5e8d5a', '#a8483e', '#6a7f96'];
  let standsCache = null;
  function stands(w, h, inset) {
    const ratio = window.devicePixelRatio || 1, key = `${w}x${h}x${inset}x${ratio}`;
    if (standsCache?.key === key) return standsCache.canvas;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#18211b');
    sky.addColorStop(1, '#0f1511');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const random = L.seeded(Math.round(w) * 131 + Math.round(h)), size = Math.max(2, Math.min(5, Math.min(w, h) * .012)), gap = size * 1.75;
    for (let y = gap * .4; y < h; y += gap) {
      for (let x = (Math.round(y / gap) % 2) * gap * .5; x < w; x += gap) {
        if (inset && x > inset.x - size && x < inset.x + inset.w && y > inset.y - size && y < inset.y + inset.h) continue;
        ctx.globalAlpha = .4 + random() * .45;
        ctx.fillStyle = crowdColours[Math.floor(random() * crowdColours.length)];
        ctx.fillRect(x, y, size, size);
      }
    }
    ctx.globalAlpha = 1;
    standsCache = { key, canvas };
    return canvas;
  }
  function floodlights(ctx, w, h) {
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * .55);
      glow.addColorStop(0, 'rgba(255,250,225,.2)');
      glow.addColorStop(1, 'rgba(255,250,225,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }
  }
  function banner(ctx, w, h, text, sub, side, colour = '#fff') {
    const size = Math.min(w / (text.length * .66), Math.min(w, h) * .19), band = size * (sub ? 1.95 : 1.45);
    ctx.fillStyle = 'rgba(12,16,14,.72)';
    ctx.fillRect(0, h / 2 - band / 2, w, band);
    if (side) {
      ctx.fillStyle = '#' + live.colours[side][0];
      ctx.fillRect(0, h / 2 - band / 2, w, Math.max(3, band * .06));
      ctx.fillRect(0, h / 2 + band / 2 - Math.max(3, band * .06), w, Math.max(3, band * .06));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 900 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.fillStyle = colour;
    ctx.fillText(text, w / 2, h / 2 - (sub ? size * .28 : 0));
    if (sub) {
      ctx.font = `700 ${Math.max(11, size * .3)}px "Trebuchet MS", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#f3e7c4';
      ctx.fillText(sub, w / 2, h / 2 + size * .55, w * .94);
    }
    ctx.textAlign = 'start';
  }
  function confetti(ctx, w, h) {
    for (const bit of live.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, bit.life);
      ctx.translate(bit.x * w, bit.y * h);
      ctx.rotate(bit.rot);
      ctx.fillStyle = bit.colour;
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
  }
  // ---- The 3D broadcast camera ----
  // The match is filmed through a perspective camera: from the side when the
  // canvas is wide, from behind the club's goal when it is tall. It tilts (and
  // the pitch stretches a little) so the pitch fills the canvas, and drifts
  // after the ball, except with reduced motion. Distances are in metres; u runs
  // goal to goal and v touchline to touchline, as in the match model.
  const tone = (hex, k) => { const c = rgb(hex.replace('#', '')), to = k < 0 ? 0 : 255; return `rgb(${c.map(x => Math.round(x + (to - x) * Math.abs(k))).join(',')})`; };
  function camera(w, h, drift = 0) {
    const tall = h > w * 1.15, across = tall ? 68 : 105, room = (h * .84) / (w * .94);
    const sin = Math.min(.86, Math.max(.5, room * across / (tall ? 105 : 68))), cos = Math.sqrt(1 - sin * sin);
    const deep = Math.min(tall ? 150 : 100, Math.max(tall ? 105 : 68, room * across / sin));
    const dist = deep * cos * 2.6 + across * .55, cy = -dist * cos, cz = dist * sin;
    let ox = 0;
    const raw = (a, d, z) => { const dy = d - cy, dz = z - cz, zc = dy * cos - dz * sin; return [(a - ox) / zc, -(dy * sin + dz * cos) / zc, zc]; };
    // Fit the apron and the far boards, leaving any spare height to the stands above.
    const ha = across / 2 + 4, hd = deep / 2 + 4, box = [[-ha, -hd, 0], [ha, -hd, 0], [-ha, hd, 3], [ha, hd, 3]].map(point => raw(...point));
    const xs = box.map(point => point[0]), ys = box.map(point => point[1]);
    const scale = Math.min(w * .97 / (Math.max(...xs) - Math.min(...xs)), h * .9 / (Math.max(...ys) - Math.min(...ys)));
    const x0 = w / 2, y0 = h * .975 - Math.max(...ys) * scale, mid = raw(0, 0, 0)[2];
    ox = drift * across;
    const at = (a, d, z = 0) => { const [x, y, zc] = raw(a, d, z); return [x0 + x * scale, y0 + y * scale, zc]; };
    const world = (u, v) => tall ? [(v - .5) * across, (u - .5) * deep] : [(u - .5) * across, (.5 - v) * deep];
    return { tall, across, deep, lenU: tall ? deep : across, lenV: tall ? across : deep, at, uv: (u, v, z = 0) => at(...world(u, v), z), size: zc => mid / zc, ppm: zc => scale / zc };
  }
  // A player stands on the pitch: legs, a rounded shirt with shorts, and a head
  // in the trim colour, lit from the left.
  function figure(ctx, p) {
    const { x, y, r } = p, body = p.keeper ? (p.side === 'home' ? '#e7b54a' : '#8fc7b9') : '#' + p.main, trim = p.keeper ? '#252921' : '#' + p.trim;
    const bw = r * 1.3, top = y - r * 2.15;
    ctx.lineCap = 'round';
    ctx.strokeStyle = tone(trim, -.25);
    ctx.lineWidth = Math.max(1.2, r * .36);
    ctx.beginPath(); ctx.moveTo(x - r * .24, y - r * .7); ctx.lineTo(x - r * .26, y - r * .05); ctx.moveTo(x + r * .24, y - r * .7); ctx.lineTo(x + r * .26, y - r * .05); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - bw * .38, y - r * .62);
    ctx.lineTo(x - bw * .5, top + r * .5);
    ctx.quadraticCurveTo(x - bw * .5, top, x, top);
    ctx.quadraticCurveTo(x + bw * .5, top, x + bw * .5, top + r * .5);
    ctx.lineTo(x + bw * .38, y - r * .62);
    ctx.closePath();
    const lit = ctx.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0);
    lit.addColorStop(0, tone(body, .4)); lit.addColorStop(.42, body); lit.addColorStop(1, tone(body, -.5));
    ctx.fillStyle = lit;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = tone(trim, -.1);
    ctx.fillRect(x - bw, y - r * 1.02, bw * 2, r * .5);
    ctx.restore();
    ctx.lineWidth = Math.max(1, r * (p.carrying ? .2 : .12));
    ctx.strokeStyle = p.carrying ? '#fff' : 'rgba(0,0,0,.5)';
    ctx.stroke();
    const hr = r * .44, hy = top - hr * .82, head = ctx.createRadialGradient(x - hr * .4, hy - hr * .4, hr * .1, x, hy, hr);
    head.addColorStop(0, tone(trim, .55)); head.addColorStop(1, tone(trim, -.35));
    ctx.beginPath(); ctx.arc(x, hy, hr, 0, Math.PI * 2); ctx.fillStyle = head; ctx.fill();
    ctx.lineWidth = Math.max(.8, r * .08); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke();
    ctx.lineCap = 'butt';
    p.top = hy - hr;
  }
  function drawPitch(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    if (!live || !w || !h) return;
    if (live.shootout) return drawShootout(ctx, w, h);
    const tall = h > w * 1.15, focus = live.cam || { u: .5, v: .5 };
    const cam = camera(w, h, reduced() ? 0 : ((tall ? focus.v : focus.u) - .5) * .08), { at, uv, lenU, lenV } = cam;
    const small = Math.min(w, h), ha = cam.across / 2, hd = cam.deep / 2;
    const xy = point => [point[0], point[1]];
    const poly = (points, fill, stroke) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
    };
    const segment = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
    const quad = (u1, v1, u2, v2) => [uv(u1, v1), uv(u2, v1), uv(u2, v2), uv(u1, v2)];
    // The stands: the crowd, darker towards the roof, in terraces that run into the distance.
    ctx.drawImage(stands(w, h, null), 0, 0, w, h);
    const roof = ctx.createLinearGradient(0, 0, 0, h * .65);
    roof.addColorStop(0, 'rgba(6,9,7,.7)');
    roof.addColorStop(1, 'rgba(6,9,7,0)');
    ctx.fillStyle = roof;
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = Math.max(1, small * .004);
    ctx.strokeStyle = 'rgba(0,0,0,.4)';
    for (let i = 1; i <= 9; i++) {
      const back = 7 + i * 4.2, up = 1.6 + i * 2.6;
      segment(at(-ha - back, hd + back, up), at(ha + back, hd + back, up));
      for (const end of [-1, 1]) segment(at(end * (ha + back), -hd - 30, up), at(end * (ha + back), hd + back, up));
    }
    // Floodlight towers at the far corners.
    for (const end of [-1, 1]) {
      const foot = at(end * (ha + 14), hd + 14, 0), head = at(end * (ha + 14), hd + 14, 40), zc = foot[2];
      ctx.lineWidth = Math.max(1.5, cam.ppm(zc) * .9);
      ctx.strokeStyle = '#2b332d';
      segment(foot, head);
      const lamp = [at(end * (ha + 14) - 5, hd + 14, 42), at(end * (ha + 14) + 5, hd + 14, 42), at(end * (ha + 14) + 5, hd + 14, 37), at(end * (ha + 14) - 5, hd + 14, 37)];
      if (lamp[2][1] > -20) {
        const [gx, gy] = [(lamp[0][0] + lamp[2][0]) / 2, (lamp[0][1] + lamp[2][1]) / 2], glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, small * .35);
        glow.addColorStop(0, 'rgba(255,248,214,.4)');
        glow.addColorStop(1, 'rgba(255,248,214,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(gx - small * .35, gy - small * .35, small * .7, small * .7);
        poly(lamp, '#fffbe6', '#2b332d');
      }
    }
    // The pitch: an apron, mown stripes that converge into the distance, and the floodlit centre.
    ctx.lineJoin = 'round';
    poly([at(-ha - 3, -hd - 3), at(ha + 3, -hd - 3), at(ha + 3, hd + 3), at(-ha - 3, hd + 3)], '#3d7a44');
    for (let i = 0; i < 14; i += 2) poly(quad(i / 14, 0, (i + 1) / 14, 1), '#4a8c50');
    const centre = uv(.5, .5);
    ctx.save();
    poly(quad(-.03, -.04, 1.03, 1.04));
    ctx.clip();
    const light = ctx.createRadialGradient(centre[0], centre[1], small * .08, centre[0], centre[1], Math.max(w, h) * .7);
    light.addColorStop(0, 'rgba(255,255,255,.09)');
    light.addColorStop(1, 'rgba(0,0,0,.28)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = Math.max(1, small * .005);
    const line = points => { ctx.beginPath(); points.forEach(([u, v], i) => { const [x, y] = uv(u, v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); };
    const rect = (u1, v1, u2, v2) => line([[u1, v1], [u2, v1], [u2, v2], [u1, v2], [u1, v1]]);
    const ring = (cu, cv, metres, from = 0, to = Math.PI * 2) => line(Array.from({ length: 41 }, (_, i) => { const t = from + (to - from) * i / 40; return [cu + Math.cos(t) * metres / lenU, cv + Math.sin(t) * metres / lenV]; }));
    const dot = (u, v) => { const [x, y, zc] = uv(u, v), rx = Math.max(1.4, cam.ppm(zc) * .4); ctx.beginPath(); ctx.ellipse(x, y, rx, rx * .55, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill(); };
    rect(0, 0, 1, 1);
    line([[.5, 0], [.5, 1]]);
    ring(.5, .5, 9.15);
    dot(.5, .5);
    for (const end of [0, 1]) {
      const inward = end ? -1 : 1, arc = Math.acos(Math.min(1, .055 * lenU / 9.15));
      rect(end, .22, end + inward * .16, .78);
      rect(end, .37, end + inward * .055, .63);
      ring(end + inward * .105, .5, 9.15, end ? Math.PI - arc : -arc, end ? Math.PI + arc : arc);
      dot(end + inward * .105, .5);
    }
    // Advertising boards behind the far touchline and the goal lines, in both teams' colours.
    const boards = ['#' + live.colours.home[0], '#1d2420', '#' + live.colours.away[0], '#efe8d6'];
    const boardTop = 1.4;
    ctx.lineWidth = 1;
    const board = (a1, d1, a2, d2, i, dim) => {
      const face = [at(a1, d1, 0), at(a2, d2, 0), at(a2, d2, boardTop), at(a1, d1, boardTop)];
      poly(face, boards[i % 4]);
      poly(face, `rgba(0,0,0,${dim})`);
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      segment(face[2], face[3]);
    };
    for (const end of [-1, 1]) for (let i = 0, d = -hd - 2; d < hd + 4.5; i++, d += 10) board(end * (ha + 4.5), d, end * (ha + 4.5), Math.min(hd + 4.5, d + 10), i + (end > 0 ? 2 : 0), .28);
    for (let i = 0, a = -ha - 4.5; a < ha + 4.5; i++, a += 12) board(a, hd + 4.5, Math.min(ha + 4.5, a + 12), hd + 4.5, i + 1, .08);
    // Players, ball, and goals, drawn far to near. Shadows fall away from the floodlights.
    const r0 = Math.max(4.5, small * .03), things = [];
    for (const side of ['away', 'home']) {
      const team = live.match[side], [main, trim] = live.colours[side];
      L.formations[team.formation].forEach(([pos], slot) => {
        if (team.off.includes(slot)) return;
        const point = spot(side, slot), [x, y, zc] = uv(point.u, point.v), r = r0 * cam.size(zc);
        things.push({ kind: 'player', x, y, zc, r, side, slot, main, trim, keeper: pos === 'GK', carrying: live.carrier?.side === side && live.carrier.slot === slot });
      });
    }
    for (const p of things) {
      ctx.beginPath(); ctx.ellipse(p.x + p.r * .4, p.y + p.r * .06, p.r * 1.05, p.r * .4, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill();
      if (p.carrying) {
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.55, p.r * .62, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
        ctx.lineWidth = Math.max(1.2, p.r * .18); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
      }
    }
    const ball = live.ball, ground = uv(ball.u, ball.v), lift = ball.z || 0, br = r0 * cam.size(ground[2]) * .55;
    ctx.beginPath(); ctx.ellipse(ground[0] + br * .3, ground[1], br * (1 - Math.min(.5, lift / 14)), br * .45 * (1 - Math.min(.5, lift / 14)), 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(0,0,0,${(.36 - Math.min(.2, lift / 30)).toFixed(3)})`; ctx.fill();
    live.trail.forEach((point, i) => {
      const [tx, ty, zc] = uv(point.u, point.v, point.z || 0), k = (i + 1) / live.trail.length;
      ctx.beginPath(); ctx.arc(tx, ty, r0 * cam.size(zc) * .45 * k, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,255,255,${(.3 * k).toFixed(3)})`; ctx.fill();
    });
    things.push({ kind: 'ball', zc: ground[2] });
    for (const end of [0, 1]) things.push({ kind: 'goal', end, zc: uv(end, .5)[2] });
    const goal = end => {
      const u0 = end, u1 = end + (end ? 1 : -1) * 2.4 / lenU, side = .062, top = 3, back = 2.4;
      const net = [
        [uv(u1, .5 - side, 0), uv(u1, .5 + side, 0), uv(u1, .5 + side, back), uv(u1, .5 - side, back)],
        [uv(u0, .5 - side, top), uv(u0, .5 + side, top), uv(u1, .5 + side, back), uv(u1, .5 - side, back)],
        [uv(u0, .5 - side, 0), uv(u0, .5 - side, top), uv(u1, .5 - side, back), uv(u1, .5 - side, 0)],
        [uv(u0, .5 + side, 0), uv(u0, .5 + side, top), uv(u1, .5 + side, back), uv(u1, .5 + side, 0)]
      ];
      ctx.lineWidth = 1;
      for (const face of net) poly(face, 'rgba(255,255,255,.12)', 'rgba(255,255,255,.38)');
      ctx.strokeStyle = 'rgba(255,255,255,.2)';
      for (let i = 1; i < 6; i++) { const v = .5 - side + side * 2 * i / 6; segment(uv(u1, v, 0), uv(u1, v, back)); segment(uv(u0, v, top), uv(u1, v, back)); }
      for (let i = 1; i < 3; i++) segment(uv(u1, .5 - side, back * i / 3), uv(u1, .5 + side, back * i / 3));
      const frame = [uv(u0, .5 - side, 0), uv(u0, .5 - side, top), uv(u0, .5 + side, top), uv(u0, .5 + side, 0)], thick = Math.max(2, cam.ppm(frame[0][2]) * .5);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = thick * 1.5;
      ctx.strokeStyle = 'rgba(0,0,0,.3)';
      ctx.beginPath(); frame.forEach((point, i) => i ? ctx.lineTo(point[0] + thick * .4, point[1] + thick * .3) : ctx.moveTo(point[0] + thick * .4, point[1] + thick * .3)); ctx.stroke();
      ctx.lineWidth = thick;
      ctx.strokeStyle = '#f7f6f0';
      ctx.beginPath(); frame.forEach((point, i) => i ? ctx.lineTo(...xy(point)) : ctx.moveTo(...xy(point))); ctx.stroke();
      ctx.lineCap = 'butt';
    };
    let carrierAt = null;
    things.sort((a, b) => b.zc - a.zc).forEach(thing => {
      if (thing.kind === 'goal') return goal(thing.end);
      if (thing.kind === 'player') { figure(ctx, thing); if (thing.carrying) carrierAt = thing; return; }
      const [bx, by] = uv(ball.u, ball.v, lift), shine = ctx.createRadialGradient(bx - br * .35, by - br * .35, br * .1, bx, by, br);
      shine.addColorStop(0, '#fff');
      shine.addColorStop(1, '#c9cbc4');
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fillStyle = shine; ctx.fill();
      ctx.lineWidth = Math.max(1, br * .18); ctx.strokeStyle = '#252921'; ctx.stroke();
    });
    floodlights(ctx, w, h);
    const carrier = live.carrier && live.match[live.carrier.side].lineup[live.carrier.slot];
    if (carrier && carrierAt && !live.flash && !live.done) {
      const size = Math.max(10, Math.min(14, small * .035));
      ctx.font = `700 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
      const text = shortName(carrier), tw = ctx.measureText(text).width + size;
      let lx = Math.min(w - tw - 4, Math.max(4, carrierAt.x - tw / 2)), ly = carrierAt.top - size * 1.75;
      if (ly < 4) ly = carrierAt.y + carrierAt.r;
      ctx.fillStyle = 'rgba(12,16,14,.82)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, ly, tw, size * 1.45, size * .4); else ctx.rect(lx, ly, tw, size * 1.45);
      ctx.fill();
      ctx.fillStyle = '#' + live.colours[live.carrier.side][0];
      ctx.fillRect(lx, ly + size * 1.45 - 2, tw, 2);
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, lx + size / 2, ly + size * .74);
    }
    if (live.flash) {
      ctx.globalAlpha = reduced() ? 1 : Math.min(1, live.flash.t * 2);
      banner(ctx, w, h, live.flash.text, live.flash.sub, live.flash.side, live.flash.colour || (live.flash.card ? '#f5d33b' : '#fff'));
      ctx.globalAlpha = 1;
    }
    confetti(ctx, w, h);
  }
  // The shootout is drawn from behind the penalty spot.
  function drawShootout(ctx, w, h) {
    const shootout = live.shootout, state = shootout.state, anim = shootout.anim;
    const goalW = Math.min(w * .8, h * 1.45), goalH = goalW / 3, gx = (w - goalW) / 2, ground = h * .62, gy = ground - goalH;
    ctx.drawImage(stands(w, h, null), 0, 0, w, h);
    ctx.fillStyle = 'rgba(10,14,12,.45)';
    ctx.fillRect(0, 0, w, h);
    // Seen from behind the spot: everything recedes to a vanishing point just
    // below the crossbar, so the grass, the box, and the net have depth.
    const vx = w / 2, vy = gy + goalH * .32, back = (x, y, f) => [vx + (x - vx) * (1 - f), vy + (y - vy) * (1 - f)];
    const grassTop = vy + (ground - vy) * .45, boardH = goalH * .16;
    const boardColours = ['#' + live.colours.home[0], '#1d2420', '#' + live.colours.away[0], '#efe8d6'];
    for (let i = 0, x = 0; x < w; i++, x += w / 7) { ctx.fillStyle = boardColours[i % 4]; ctx.fillRect(x, grassTop - boardH, w / 7 + 1, boardH); }
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(0, grassTop - boardH, w, boardH);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(0, grassTop - boardH, w, 1);
    const grass = ctx.createLinearGradient(0, grassTop, 0, h);
    grass.addColorStop(0, '#356c3c');
    grass.addColorStop(1, '#58995d');
    ctx.fillStyle = grass;
    ctx.fillRect(0, grassTop, w, h - grassTop);
    const edge = (x, y) => vx + (x - vx) * (y - vy) / (h - vy), stripe = goalW * .22;
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for (let i = -14; i < 14; i += 2) {
      const x1 = vx + i * stripe, x2 = x1 + stripe;
      ctx.beginPath(); ctx.moveTo(x1, h); ctx.lineTo(x2, h); ctx.lineTo(edge(x2, grassTop), grassTop); ctx.lineTo(edge(x1, grassTop), grassTop); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = Math.max(1, goalW * .006);
    ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(w, ground); ctx.stroke();
    // The goal area widens towards the camera.
    const reach = (x, y) => vx + (x - vx) * (y - vy) / (ground - vy), front = ground + (h - ground) * .42;
    ctx.beginPath(); ctx.moveTo(vx - goalW * .9, ground); ctx.lineTo(reach(vx - goalW * .9, front), front); ctx.lineTo(reach(vx + goalW * .9, front), front); ctx.lineTo(vx + goalW * .9, ground); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(w / 2, h * .9, goalW * .014 + 2, goalW * .006 + 1, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    // The net runs back from the frame and slopes down to the back bar.
    const depth = .2, frontPost = [[gx, ground], [gx, gy], [gx + goalW, gy], [gx + goalW, ground]];
    const backPost = [back(gx, ground, depth), back(gx, gy + goalH * .22, depth), back(gx + goalW, gy + goalH * .22, depth), back(gx + goalW, ground, depth)];
    const face = (points, fill) => { ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    face(backPost, 'rgba(255,255,255,.1)');
    face([frontPost[0], frontPost[1], backPost[1], backPost[0]], 'rgba(255,255,255,.08)');
    face([frontPost[3], frontPost[2], backPost[2], backPost[3]], 'rgba(255,255,255,.08)');
    face([frontPost[1], frontPost[2], backPost[2], backPost[1]], 'rgba(255,255,255,.12)');
    ctx.strokeStyle = 'rgba(255,255,255,.24)';
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let i = 1; i < 16; i++) { const a = mix(backPost[0], backPost[3], i / 16), b = mix(backPost[1], backPost[2], i / 16), c = mix(frontPost[1], frontPost[2], i / 16); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.stroke(); }
    for (let i = 1; i < 5; i++) {
      const t = i / 5, l = mix(backPost[0], backPost[1], t), r = mix(backPost[3], backPost[2], t), fl = mix(frontPost[0], frontPost[1], t), fr = mix(frontPost[3], frontPost[2], t);
      ctx.beginPath(); ctx.moveTo(...fl); ctx.lineTo(...l); ctx.lineTo(...r); ctx.lineTo(...fr); ctx.stroke();
    }
    // The frame: round posts, lit on the left.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const post = Math.max(3, goalW * .018);
    ctx.lineWidth = post;
    ctx.strokeStyle = '#b9bbb3';
    ctx.beginPath(); ctx.moveTo(gx + post * .25, ground); ctx.lineTo(gx + post * .25, gy + post * .25); ctx.lineTo(gx + goalW + post * .25, gy + post * .25); ctx.lineTo(gx + goalW + post * .25, ground); ctx.stroke();
    ctx.lineWidth = post * .7;
    ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(gx - post * .1, ground); ctx.lineTo(gx - post * .1, gy - post * .1); ctx.lineTo(gx + goalW - post * .1, gy - post * .1); ctx.lineTo(gx + goalW - post * .1, ground); ctx.stroke();
    ctx.lineCap = 'butt';
    floodlights(ctx, w, h);
    // Keeper: dives to the chosen side as the ball travels.
    const next = state.done ? null : L.nextKick(state), taken = anim?.kick, side = taken ? taken.side : next ? next.side : 'home';
    const keeperSide = other(side), k = anim ? ease(Math.min(1, anim.dur ? anim.t / (anim.dur * .75) : 1)) : 0, dive = taken ? taken.dive : 0;
    const bodyW = goalH * .26, bodyH = goalH * .5, keeperX = w / 2 + dive * goalW * .3 * k;
    ctx.beginPath(); ctx.ellipse(keeperX + bodyW * .2, ground + bodyW * .08, bodyW * (1.1 + Math.abs(dive) * k * .6), bodyW * .22, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    ctx.save();
    ctx.translate(w / 2 + dive * goalW * .3 * k, ground - bodyH * .62 - (dive ? goalH * .12 * Math.sin(k * Math.PI) : 0));
    ctx.rotate(dive * k * 1.05);
    ctx.fillStyle = keeperSide === 'home' ? '#e7b54a' : '#8fc7b9';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH, bodyW * .3); else ctx.rect(-bodyW / 2, -bodyH / 2, bodyW, bodyH);
    ctx.fill();
    ctx.strokeStyle = '#' + live.colours[keeperSide][0];
    ctx.lineWidth = bodyW * .18;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-bodyW * .45, -bodyH * .3); ctx.lineTo(-bodyW * 1.05, -bodyH * .78); ctx.moveTo(bodyW * .45, -bodyH * .3); ctx.lineTo(bodyW * 1.05, -bodyH * .78); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(0, -bodyH * .5 - bodyW * .42, bodyW * .36, 0, Math.PI * 2); ctx.fillStyle = '#d9b08c'; ctx.fill();
    ctx.restore();
    // Ball: from the spot to the target, shrinking with distance.
    const ballR = Math.max(5, goalH * .085);
    let bx = w / 2, by = h * .9, br = ballR;
    if (anim) {
      const t = ease(Math.min(1, anim.dur ? anim.t / (anim.dur * .6) : 1));
      let tx = w / 2 + taken.aim * goalW * .34, ty = gy + goalH * .42;
      if (taken.result === 'miss') { if (taken.aim) tx = w / 2 + taken.aim * goalW * .62; else ty = gy - goalH * .45; }
      if (taken.result === 'save') { tx = w / 2 + dive * goalW * .27; ty = ground - bodyH * 1.05; }
      bx += (tx - bx) * t;
      by += (ty - by) * t;
      br = ballR * (1 - .45 * t);
    }
    // The ball's shadow runs along the grass to the goal line.
    const shadowT = anim ? ease(Math.min(1, anim.dur ? anim.t / (anim.dur * .6) : 1)) : 0, sy = h * .9 + ballR * .7 + (ground - h * .9 - ballR * .7) * shadowT;
    ctx.beginPath(); ctx.ellipse(bx + br * .2, sy, br * 1.05, br * .36, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill();
    const shine = ctx.createRadialGradient(bx - br * .35, by - br * .35, br * .1, bx, by, br);
    shine.addColorStop(0, '#fff');
    shine.addColorStop(1, '#c9cbc4');
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fillStyle = shine; ctx.fill();
    ctx.lineWidth = Math.max(1, br * .18); ctx.strokeStyle = '#252921'; ctx.stroke();
    // Kick markers for both sides.
    const dot = Math.max(5, Math.min(9, w * .018)), rowH = dot * 3;
    const shown = Math.max(5, Math.ceil(state.kicks.length / 2));
    ctx.font = `800 ${dot * 1.4}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textBaseline = 'middle';
    ['home', 'away'].forEach((who, row) => {
      const y = dot * 2 + row * rowH, list = state.kicks.filter(item => item.side === who);
      ctx.fillStyle = '#fff';
      ctx.fillText(who === 'home' ? 'YOU' : 'THEM', dot, y);
      for (let i = 0; i < shown; i++) {
        const x = dot * 7 + i * dot * 2.6, item = list[i];
        ctx.beginPath(); ctx.arc(x, y, dot * .85, 0, Math.PI * 2);
        if (item) { ctx.fillStyle = item.result === 'goal' ? '#5bd18f' : '#e0573f'; ctx.fill(); } else { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      }
    });
    // Who is taking the kick.
    const shooter = anim ? anim.shooter : next?.shooter;
    if (shooter) {
      const size = Math.max(11, Math.min(16, w * .035)), text = `${side === 'home' ? '' : live.opponent.name + ': '}${shooter.name}`;
      ctx.font = `700 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
      const tw = ctx.measureText(text).width + size;
      ctx.fillStyle = 'rgba(12,16,14,.8)';
      ctx.fillRect(w / 2 - tw / 2, h - size * 2.1, tw, size * 1.6);
      ctx.fillStyle = '#' + live.colours[side][0];
      ctx.fillRect(w / 2 - tw / 2, h - size * .5 - 2, tw, 2);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(text, w / 2, h - size * 1.3);
      ctx.textAlign = 'start';
    }
    if (shootout.banner) banner(ctx, w, h * .7, shootout.banner.text, '', shootout.banner.side);
    confetti(ctx, w, h);
  }

  // ---- Shared shell callbacks ----
  // Restart replays a live match. A difficulty change ends it and draws new opponents.
  function restart() {
    if (ui.difficulty !== lastDifficulty) {
      lastDifficulty = ui.difficulty;
      if (live) { stopLive(); view = 'match'; }
      offerList = null;
      render();
      ui.announce(`${ui.difficulty[0].toUpperCase() + ui.difficulty.slice(1)} difficulty. New opponents ready.`);
      return;
    }
    if (live?.done) endMatch();
    else if (live) kickOff(live.opponent, live.context);
  }
  function closeSheet() {
    if (detail && managerOpen) { const back = `manager-${detail}`; detail = null; return render(back); }
    const key = picker ? `slot-${picker.slot}` : detail ? (opening ? `flip-${opening.results.findIndex(result => result.card.id === detail)}` : `card-${detail}`) : squadsOpen ? 'squad-name' : badgeOpen ? 'badge-open' : formationOpen ? 'formation-open' : managerOpen ? 'manager-open' : null;
    picker = detail = null;
    squadsOpen = badgeOpen = formationOpen = managerOpen = false;
    renaming = null;
    render(key);
  }
  function escape() {
    if (home) { if (homeStage === 'new' || homeStage === 'rename') homeBack(); return; }
    if (picker || detail || squadsOpen || badgeOpen || formationOpen || managerOpen) closeSheet();
    else if (live && !live.done) togglePause();
  }
  const actions = {
    'account-play': el => playAccount(el.dataset.value),
    'account-new': () => { homeStage = 'new'; homeDraft = ''; homeBadge = freshClub(); render('account-name'); },
    'account-shuffle': () => { homeBadge = freshClub(); render('account-shuffle'); },
    'account-back': () => homeBack(),
    'account-manage': () => { manage = !manage; render('account-manage'); },
    'account-rename': el => { homeStage = 'rename'; homeEdit = el.dataset.value; homeDraft = accounts.list.find(entry => entry.id === homeEdit)?.name || ''; render('account-name'); },
    'account-delete': el => confirmFirst(el, 'account-delete-' + el.dataset.value, () => deleteAccount(el.dataset.value)),
    'account-create': form => createAccount(form.elements.name.value),
    'account-save': form => renameAccount(form.dataset.value, form.elements.name.value),
    home: () => openHome(),
    tab: el => setView(el.dataset.value),
    go: el => setView(el.dataset.value),
    era: el => { filter.era = el.dataset.value; render(); },
    nation: el => { filter.nation = el.dataset.value; render(); },
    tier: el => { tier = el.dataset.value; render(); },
    open: () => openPack(tier, currentFilter()),
    'open-again': () => opening.manager ? buyManagerPack(opening.manager === 'ANY' ? null : opening.manager) : opening.event ? buyEventPack(opening.event, null, opening.drafts) : openPack(opening.tier, opening.filter),
    'pack-tactic': el => { packTactic = el.dataset.value === 'ANY' ? null : el.dataset.value; render(); },
    'open-manager': () => buyManagerPack(packTactic),
    'manager-open': () => { managerOpen = true; render('close'); },
    appoint: el => appointManager(el.dataset.value),
    'manager-pack-go': el => { packTactic = el.dataset.value || null; packSource = 'manager'; opening = null; setView('packs'); },
    'pack-source': el => { packSource = el.dataset.value; render(`pack-source-${packSource}`); },
    'team-era': el => { teamFilter.era = el.dataset.value; render(); },
    club: el => { teamFilter.club = el.dataset.value; render(); },
    'pack-event': el => { if (isSuper(el.dataset.value)) return; if (packEvent !== el.dataset.value) arriving = true; packEvent = el.dataset.value; render(); },
    'pack-event-group': el => { packEvent = L.events.find(event => event.group === el.dataset.value).id; arriving = true; render(); },
    'open-event': el => buyEventPack(packEvent, null, Number(el.dataset.value) || 1),
    'draft-info': () => { draftInfo = !draftInfo; render('draft-info'); },
    'draft-more': () => { const head = $('fc-draft-cards'); head?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); head?.focus({ preventScroll: true }); },
    flip: el => reveal(Number(el.dataset.value)),
    'reveal-all': revealAll,
    'opening-done': () => {
      opening = null;
      if (rewardQueue.length) return showNextReward();
      if (rewardReturn) { const back = rewardReturn; rewardReturn = null; return setView(back); }
      render('open');
    },
    rewards: () => { rewardReturn = view; showNextReward(); },
    card: el => { detail = el.dataset.value; render('close'); },
    formation: el => setFormation(el.dataset.value),
    formations: () => { formationOpen = true; render('close'); },
    auto: autoPick,
    slot: el => { picker = { slot: Number(el.dataset.value), show: 'FIT', query: '', more: false }; render('close'); },
    'pick-more': () => { picker.more = !picker.more; render('pick-more'); },
    'pick-show': el => { picker.show = el.dataset.value; render(`pick-show-${picker.show}`); },
    'pick-events': () => { pickFilter.events = !pickFilter.events; render('pick-events'); },
    'pick-clear': () => { Object.assign(pickFilter, { rarity: 'ALL', era: 'ALL', events: false }); Object.assign(picker, { show: 'FIT', query: '' }); render('pick-show-FIT'); },
    assign: el => assign(el.dataset.value),
    close: closeSheet,
    'album-set': el => { albumSet = el.dataset.value.split('-'); render('album-back'); },
    'album-back': () => { const key = `cell-${albumSet.join('-')}`; albumSet = null; render(key); },
    'pack-for': el => { const [nation, era] = el.dataset.value.split('-'); filter = { nation, era }; packSource = 'nation'; opening = null; setView('packs'); },
    play: el => { const offer = offerList?.[Number(el.dataset.value)]; if (offer && myRating().complete) kickOff(offer); },
    'play-mode': el => { playMode = el.dataset.value; eventOpen = null; render(`play-mode-${playMode}`); },
    'cup-era': el => { cupEra = el.dataset.value; render(); },
    'cup-enter': el => enterCup(el.dataset.value),
    'cup-play': () => {
      const next = save.cup && L.cupNext(save.cup);
      if (next && myRating().complete) kickOff(L.cupSide(save.cup, next.rival), { mode: 'cup', knockout: next.knockout });
    },
    'cup-withdraw': el => confirmFirst(el, 'withdraw', () => { save.cup = null; persist(); render('play-mode-cups'); ui.announce('You withdrew from the cup.'); }),
    'cup-close': () => { save.cup = null; persist(); render('play-mode-cups'); },
    'event-open': el => openEvent(el.dataset.value),
    'event-feature': el => openEvent(el.dataset.value),
    'event-join': el => joinEvent(el.dataset.value),
    'event-leave': el => leaveEvent(el.dataset.value),
    'event-swap': el => joinEvent(el.dataset.value, el.dataset.out),
    'event-back': () => { const key = `event-${eventOpen}`; eventOpen = null; render(key); viewEl.scrollTop = eventScroll; },
    'event-jump': el => {
      const head = [...viewEl.querySelectorAll('.fc-events-group')].find(item => item.dataset.group === el.dataset.value);
      if (!head) return;
      viewEl.scrollTo({ top: viewEl.scrollTop + head.getBoundingClientRect().top - viewEl.getBoundingClientRect().top - 6, behavior: reduced() ? 'auto' : 'smooth' });
      head.querySelector('.fc-album-sub').focus({ preventScroll: true });
    },
    'event-go': el => { eventOpen = el.dataset.value; playMode = 'events'; setView('match'); },
    'event-play': el => {
      const id = el.dataset.value, rating = myRating(), round = isSuper(id) ? superRound(id) : 0;
      if (L.eventReady(save.events, id) && !save.events[id]?.won && rating.complete) kickOff(L.eventOpponent(id, rating.ovr, Math.random, round), { mode: 'event', event: id, round, super: isSuper(id) });
    },
    'event-pack': el => { if (!isSuper(el.dataset.value)) buyEventPack(el.dataset.value, 'match'); },
    kick: el => kick(Number(el.dataset.value)),
    'auto-pens': autoPens,
    shuffle: () => { offerList = null; render('shuffle'); },
    mentality: el => { if (!live || live.done) return; live.match.mentality = Number(el.dataset.value); updateLiveButtons(); },
    speed: () => { if (!live) return; live.speed = matchSpeed = live.speed === 4 ? 1 : live.speed * 2; updateLiveButtons(); },
    skip,
    'lab-mode': el => { labMode = el.dataset.value; render(`lab-mode-${labMode}`); },
    'lab-era': el => { labFilter.era = el.dataset.value; render(); },
    'lab-nation': el => { labFilter.nation = el.dataset.value; render(); },
    evolve: el => evolve(el.dataset.value),
    craft: el => craft(el.dataset.value),
    dissolve: el => confirmFirst(el, 'dissolve-' + el.dataset.value, () => dissolve([el.dataset.value])),
    'market-mode': el => { marketMode = el.dataset.value; render(`market-mode-${marketMode}`); },
    'market-events': el => { marketEvents = el.dataset.value === '1'; render(); },
    'market-group': el => { marketGroup = el.dataset.value; render(`market-group-${marketGroup}`); },
    'market-refresh': refreshMarket,
    buy: el => { const i = Number(el.dataset.value), item = save.market.items[i]; if (item) buy(cardOf(item.id), L.listingPrice(item), i); },
    'buy-now': el => { const card = cardOf(el.dataset.value); if (card) buy(card, L.buyNowPrice(card)); },
    sell: el => confirmFirst(el, 'sell-' + el.dataset.value, () => sellNow(el.dataset.value)),
    squads: () => { squadsOpen = true; renaming = null; render('close'); },
    'badge-open': () => { badgeOpen = true; render('close'); },
    'badge-shape': el => setBadge('shape', el.dataset.value),
    'badge-pattern': el => setBadge('pattern', el.dataset.value),
    'badge-emblem': el => setBadge('emblem', el.dataset.value),
    'badge-c1': el => setBadge('c1', el.dataset.value),
    'badge-c2': el => setBadge('c2', el.dataset.value),
    'club-name': form => renameClub(form.elements.name.value),
    claim: el => claimAchievement(el.dataset.value),
    'club-claims': () => { const first = readyAchievements()[0]; if (first) restoreFocus(`claim-${first.id}`); viewEl.querySelector('.fc-ach-ready')?.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); },
    'squad-pick': el => switchSquad(Number(el.dataset.value)),
    'squad-rename': el => { renaming = Number(el.dataset.value); render('rename-input'); },
    'squad-cancel': () => { const key = `squad-rename-${renaming}`; renaming = null; render(key); },
    'squad-save-name': form => renameSquad(Number(form.dataset.value), form.elements.name.value),
    'squad-new': (form, submitter) => createSquad(form.elements.name.value, submitter?.value === 'empty' ? 'empty' : 'copy'),
    'squad-delete': el => confirmFirst(el, 'squad-delete-' + el.dataset.value, () => deleteSquad(Number(el.dataset.value))),
    'dissolve-commons': el => confirmFirst(el, 'commons', () => {
      const inXI = inSquads();
      dissolve(save.owned.filter(id => !inXI.has(id) && L.byId[id].rarity === 'common'));
    })
  };
  // Forms (squad names) submit through the same action table.
  board.addEventListener('submit', event => {
    const form = event.target.closest('form[data-action]');
    if (!form || !board.contains(form)) return;
    event.preventDefault();
    actions[form.dataset.action]?.(form, event.submitter);
  });
  // Market and picker searches update the results only, so typing keeps its place.
  board.addEventListener('input', event => {
    if (event.target.id === 'fc-account-name') {
      homeDraft = event.target.value.slice(0, 16);
      const preview = $('fc-home-club');
      if (preview && homeStage === 'new') preview.textContent = clubNameOf(homeDraft);
      return;
    }
    if (event.target.id === 'fc-pick-search' && picker) {
      picker.query = event.target.value.slice(0, 40);
      updatePicker();
      return;
    }
    if (event.target.id !== 'fc-market-search') return;
    marketQuery = event.target.value.slice(0, 40);
    const results = $('fc-market-results');
    if (results) results.innerHTML = marketResults();
  });
  // The picker's rarity, era, and sort lists.
  board.addEventListener('change', event => {
    const name = event.target.dataset?.pick;
    if (!name || !picker || !(name in pickFilter)) return;
    pickFilter[name] = event.target.value;
    render(`pick-${name}`);
  });
  // Escape in a name field cancels the rename, or closes the sheet.
  board.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !event.target.matches('input')) return;
    if (event.target.id === 'fc-account-name') { event.preventDefault(); homeBack(); return; }
    if (event.target.id === 'fc-market-search') {
      // Escape clears the search; an empty field leaves Escape alone.
      if (!event.target.value) return;
      event.preventDefault();
      event.target.value = marketQuery = '';
      $('fc-market-results').innerHTML = marketResults();
      return;
    }
    if (event.target.id === 'fc-pick-search' && event.target.value) {
      // Escape clears the picker's search first, then closes the sheet.
      event.preventDefault();
      event.target.value = picker.query = '';
      updatePicker();
      return;
    }
    event.preventDefault();
    if (renaming != null) { const key = `squad-rename-${renaming}`; renaming = null; render(key); } else closeSheet();
  });
  board.addEventListener('click', event => {
    const target = event.target.closest('[data-action]:not(form)');
    if (!target || !board.contains(target) || target.disabled) return;
    actions[target.dataset.action]?.(target);
  });
  // Arrow keys move between tabs, chips, and segmented buttons within a group.
  board.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const group = event.target.closest('.fc-tabs, .fc-chips, .fc-seg, .fc-tiers, .fc-draft-rail');
    if (!group) return;
    // Up and Down move only in the draft rail, which can stand upright.
    if (event.key.startsWith('ArrowU') || event.key.startsWith('ArrowD')) { if (!group.classList.contains('fc-draft-rail')) return; }
    const items = [...group.querySelectorAll('button:not(:disabled)')], index = items.indexOf(event.target);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next].focus();
    if (group.classList.contains('fc-tabs')) items[next].click();
  });
  // ---- 3D touches: cards and tiles tilt towards the pointer, with a glare ----
  let tilted = null;
  const tiltHosts = '.fc-draft-star, .fc-card-button, .fc-flip.is-open, .fc-detail .fc-card, .fc-event-tile, .fc-event-feature, .fc-fixture, .fc-board .fc-tier';
  function tilt(card, x, y, strength = 1) {
    if (tilted && tilted !== card) { tilted.classList.remove('is-tilting'); ['--rx', '--ry', '--mx', '--my'].forEach(name => tilted.style.removeProperty(name)); }
    tilted = card;
    if (!card) return;
    const box = card.getBoundingClientRect(), px = (x - box.left) / box.width, py = (y - box.top) / box.height, flat = card.matches('.fc-card') ? 1 : .45;
    card.classList.add('is-tilting');
    card.style.setProperty('--rx', ((.5 - py) * 16 * flat * strength).toFixed(2) + 'deg');
    card.style.setProperty('--ry', ((px - .5) * 20 * flat * strength).toFixed(2) + 'deg');
    card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
  }
  const tiltTarget = el => { const host = el.closest?.(tiltHosts); return host ? (host.matches('.fc-card') || !host.querySelector('.fc-card') ? host : host.querySelector('.fc-card')) : null; };
  board.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced() || spinning) return;
    tilt(tiltTarget(event.target), event.clientX, event.clientY);
  });
  board.addEventListener('pointerleave', () => tilt(null));
  // On touch, a card presses in towards the finger.
  board.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || reduced() || event.target.closest('.fc-spin')) return;
    const target = tiltTarget(event.target);
    if (target) tilt(target, event.clientX, event.clientY, .7);
  });
  for (const type of ['pointerup', 'pointercancel']) board.addEventListener(type, event => { if (event.pointerType !== 'mouse') tilt(null); });
  // The card in a player's sheet spins round when dragged sideways, and settles on its front.
  let spinning = null;
  board.addEventListener('pointerdown', event => {
    const spin = event.target.closest('.fc-spin');
    if (!spin || event.button > 0) return;
    const inner = spin.querySelector('.fc-spin-inner');
    spinning = { inner, x: event.clientX, from: parseFloat(inner.style.getPropertyValue('--spin')) || 0, id: event.pointerId };
    inner.classList.add('is-dragging');
    tilt(null);
  });
  board.addEventListener('pointermove', event => {
    if (!spinning || event.pointerId !== spinning.id) return;
    spinning.angle = spinning.from + (event.clientX - spinning.x) * .9;
    spinning.inner.style.setProperty('--spin', spinning.angle.toFixed(1) + 'deg');
  });
  for (const type of ['pointerup', 'pointercancel']) board.addEventListener(type, event => {
    if (!spinning || event.pointerId !== spinning.id) return;
    const { inner, angle = spinning.from } = spinning;
    spinning = null;
    inner.classList.remove('is-dragging');
    inner.style.setProperty('--spin', Math.round(angle / 360) * 360 + 'deg');
  });

  let resetTimer = 0;
  resetButton.addEventListener('click', () => {
    if (!resetTimer) {
      resetButton.textContent = 'Tap again to reset';
      resetTimer = setTimeout(() => { resetTimer = 0; resetButton.textContent = 'Reset club'; }, 4000);
      return;
    }
    clearTimeout(resetTimer);
    resetTimer = 0;
    resetButton.textContent = 'Reset club';
    stopLive();
    save = freshSave();
    owned = new Set(save.owned);
    resetScreens();
    view = 'squad';
    persist();
    render(null);
    ui.announce('New club. A starter XI has signed.');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && live && !live.paused && !live.done) togglePause(); });
  window.addEventListener('blur', () => { if (live && !live.paused && !live.done) togglePause(); });
  OGInput.bind({ surface: board, pause: escape, restart, swipe: false });
  // A host page that keeps a copy elsewhere offers it here once it has loaded:
  // its account list, and the club of one account (detail: { account, save,
  // accounts }, each null if it has none). Lists merge; the newer club wins.
  window.addEventListener('football-cards:remote-save', event => {
    let detail = event.detail && typeof event.detail === 'object' ? event.detail : {};
    // An older host page sends the club itself, for the account in play.
    if (Array.isArray(detail.owned)) detail = { account: active, save: detail };
    hostAnswered = true;
    const theirs = cleanAccounts(detail.accounts);
    if (theirs) { accounts = mergeAccounts(accounts, theirs); storeAccounts(); }
    const id = accounts.list.some(entry => entry.id === detail.account) ? detail.account : null, remote = id ? normalize(detail.save) : null;
    if (id && id !== active) {
      const local = readSave(id);
      if (remote && (!local || remote.savedAt > local.savedAt)) OG.storage.set(saveKeyOf(id), JSON.stringify(remote));
    } else if (id) {
      if (remote && remote.savedAt > save.savedAt) {
        if (live) return;
        save = remote;
        owned = new Set(save.owned);
        resetScreens();
        persist(false);
        if (!home) { render(null); ui.announce('Your saved club has been restored.'); }
      } else if (!remote || save.savedAt > remote.savedAt) persist(false);
    }
    // The account in play may have been deleted on another device.
    if (!account()) { switchAccount(accounts.list[0].id); home = true; if (homeStage !== 'load') homeStage = 'pick'; }
    if (home && homeStage !== 'load') render(focusKey());
  });
  persist(false);
  render(null);
  requestAnimationFrame(loadingTick);
  // Tells a host page the game is listening for a remote copy.
  window.dispatchEvent(new CustomEvent('football-cards:ready', { detail: { account: active } }));
})();
