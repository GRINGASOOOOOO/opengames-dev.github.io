/* Football Striker open world: procedurally laid-out cities drawn top-down,
   with people, traffic, boats, planes and the places your career happens.
   Tiles are 16 game units; a city is 108×74 tiles. */
const StrikerWorld = (() => {
  const A = StrikerArt, C = A.C, L = StrikerLogic;
  const T = 16, MW = 108, MH = 74, PW = MW * T, PH = MH * T;
  const GR = 0, ROAD = 1, WALK = 2, WATER = 3, SAND = 4, PLAZA = 5, PITCH = 6, TRACK = 7, RUNWAY = 8, PIER = 9, HEDGE = 10, DIRT = 11;
  const VX = [1, 26, 52, 78, 103], HY = [1, 24, 47, 69];
  const BX = [[6, 25], [31, 51], [57, 77], [83, 102]], BY = [[6, 23], [29, 46], [52, 68]];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const hash = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const darker = A.darker;
  const SHIRTS = ['#b8483a', '#2f5f8a', '#d9a441', '#3c7a4a', '#f4f2e8', '#5b3a6e', '#e07b39', '#8fc1e3', '#252921', '#c96b8a', '#7a9a6a'];
  const PANTS = ['#3f5a7a', '#252921', '#b9a77a', '#5a5e62', '#2f4f6f', '#6b4a3a'];
  const CARS = ['#b8483a', '#2f5f8a', '#f4f2e8', '#252921', '#d9a441', '#7a7f86', '#3c7a4a', '#8fc1e3', '#e07b39'];

  // ---------- Cached prop images ----------
  const cache = {};
  function sprite(key, w, h, paint) {
    if (!cache[key]) { const c = canvas(w, h); paint(c.getContext('2d'), w, h); cache[key] = c; }
    return cache[key];
  }
  function circle(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function treeImg(kind) {
    return sprite('tree-' + kind, 32, 40, (g) => {
      g.fillStyle = '#00000030'; g.beginPath(); g.ellipse(17, 37, 11, 3.5, 0, 0, Math.PI * 2); g.fill();
      if (kind === 'palm') {
        g.fillStyle = '#8a6a44'; for (let i = 0; i < 9; i++) g.fillRect(14 + Math.round(Math.sin(i / 3) * 2), 12 + i * 3, 4, 3);
        g.fillStyle = '#4f8a3a';
        for (const [dx, dy] of [[-12, 2], [12, 2], [-9, -6], [9, -6], [0, -9], [-13, 8], [13, 8]]) { g.beginPath(); g.moveTo(16, 12); g.quadraticCurveTo(16 + dx * .6, 6 + dy * .3, 16 + dx, 12 + dy); g.lineTo(16 + dx * .9, 14 + dy); g.closePath(); g.fill(); }
        circle(g, 16, 12, 3, '#3f7030');
      } else if (kind === 'pine') {
        g.fillStyle = '#6b4a32'; g.fillRect(14, 30, 4, 7);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#2f5f3a' : '#386b42'; g.beginPath(); g.moveTo(16, 2 + i * 6); g.lineTo(5 + i, 16 + i * 5); g.lineTo(27 - i, 16 + i * 5); g.closePath(); g.fill(); }
      } else {
        const leaf = kind === 'blossom' ? ['#e7a6b8', '#f2c4cf', '#d48ca0'] : ['#3f7a3c', '#4f8f47', '#356a34'];
        g.fillStyle = '#6b4a32'; g.fillRect(14, 26, 4, 11);
        circle(g, 16, 16, 13, leaf[2]); circle(g, 13, 13, 9, leaf[0]); circle(g, 20, 15, 9, leaf[0]); circle(g, 15, 19, 9, leaf[0]);
        circle(g, 12, 10, 4, leaf[1]); circle(g, 19, 11, 3, leaf[1]);
      }
    });
  }
  const lampImg = () => sprite('lamp', 10, 32, g => { g.fillStyle = '#00000028'; g.fillRect(3, 29, 6, 2); g.fillStyle = '#3d4246'; g.fillRect(4, 4, 2, 26); g.fillRect(2, 2, 6, 3); g.fillStyle = '#fff3c4'; g.fillRect(3, 5, 4, 1); });
  const benchImg = () => sprite('bench', 22, 12, g => { g.fillStyle = '#00000028'; g.fillRect(2, 9, 20, 3); g.fillStyle = '#7a5434'; g.fillRect(1, 1, 20, 3); g.fillRect(1, 5, 20, 3); g.fillStyle = '#3d4246'; g.fillRect(2, 8, 2, 3); g.fillRect(18, 8, 2, 3); });
  const bushImg = () => sprite('bush', 18, 14, g => { g.fillStyle = '#00000028'; g.fillRect(2, 11, 15, 3); circle(g, 6, 7, 5, '#3f7a3c'); circle(g, 12, 7, 5, '#3f7a3c'); circle(g, 9, 5, 5, '#4f8f47'); });
  const coneImg = () => sprite('cone', 8, 10, g => { g.fillStyle = '#e07b39'; g.beginPath(); g.moveTo(4, 0); g.lineTo(8, 9); g.lineTo(0, 9); g.fill(); g.fillStyle = '#f4f2e8'; g.fillRect(2, 4, 4, 1); });
  const umbrellaImg = color => sprite('umb-' + color, 26, 26, g => { g.fillStyle = '#00000025'; g.beginPath(); g.ellipse(15, 16, 11, 8, 0, 0, Math.PI * 2); g.fill(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? color : '#f4f2e8'; g.beginPath(); g.moveTo(12, 12); g.arc(12, 12, 11, i * Math.PI / 4, (i + 1) * Math.PI / 4); g.fill(); } });
  function landmarkImg(kind, city) {
    return sprite('lm-' + kind, 64, 96, g => {
      g.fillStyle = '#00000030'; g.beginPath(); g.ellipse(32, 90, 26, 6, 0, 0, Math.PI * 2); g.fill();
      if (kind === 'clock') {
        g.fillStyle = '#c9b48f'; g.fillRect(20, 24, 24, 68); g.fillStyle = '#b39d78'; g.fillRect(38, 24, 6, 68);
        g.fillStyle = '#5c4a44'; g.beginPath(); g.moveTo(18, 26); g.lineTo(32, 2); g.lineTo(46, 26); g.fill();
        circle(g, 32, 40, 8, '#f4f2e8'); g.fillStyle = INK(); g.fillRect(31, 34, 2, 7); g.fillRect(31, 39, 6, 2);
        g.fillStyle = '#6f8fa8'; for (let y = 56; y < 86; y += 10) g.fillRect(28, y, 8, 6);
      } else if (kind === 'wheel') {
        g.strokeStyle = '#d8d9cf'; g.lineWidth = 2; g.beginPath(); g.arc(32, 40, 26, 0, Math.PI * 2); g.stroke();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(32, 40); g.lineTo(32 + Math.cos(a) * 26, 40 + Math.sin(a) * 26); g.stroke(); circle(g, 32 + Math.cos(a) * 26, 40 + Math.sin(a) * 26, 4, ['#b8483a', '#2f5f8a', '#d9a441', '#3c7a4a'][i % 4]); }
        g.strokeStyle = '#8a8d84'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 90); g.lineTo(32, 40); g.lineTo(48, 90); g.stroke();
      } else if (kind === 'fountain') {
        circle(g, 32, 70, 26, '#bdb5a3'); circle(g, 32, 70, 22, '#5a9cc2'); circle(g, 32, 70, 8, '#bdb5a3'); circle(g, 32, 66, 5, '#cfe6f0');
        g.fillStyle = '#9fd0e8'; for (let i = 0; i < 6; i++) g.fillRect(24 + i * 3, 52 + (i % 3) * 3, 1, 10);
      } else if (kind === 'statue') {
        g.fillStyle = '#9c968a'; g.fillRect(16, 62, 32, 28); g.fillStyle = '#8a8478'; g.fillRect(16, 84, 32, 6);
        g.fillStyle = '#b08d57';
        g.fillRect(28, 22, 9, 9); g.fillRect(26, 31, 13, 16); g.fillRect(22, 32, 4, 12); g.fillRect(39, 26, 4, 10); g.fillRect(27, 47, 4, 15); g.fillRect(34, 47, 4, 10); g.fillRect(36, 55, 8, 4);
        circle(g, 47, 58, 4, '#c9a86a');
        g.fillStyle = '#5c4a44'; g.fillRect(22, 72, 20, 6);
      } else if (kind === 'arch') {
        g.fillStyle = '#e2d3b6'; g.fillRect(2, 22, 60, 70); g.fillStyle = '#cdb89a'; g.fillRect(2, 22, 60, 8); g.fillRect(2, 84, 60, 8);
        g.fillStyle = '#5a5e62'; g.beginPath(); g.moveTo(20, 92); g.lineTo(20, 52); g.arc(32, 52, 12, Math.PI, 0); g.lineTo(44, 92); g.fill();
        g.fillStyle = '#b39d78'; for (let x = 6; x < 60; x += 12) g.fillRect(x, 34, 3, 12);
      } else if (kind === 'pagoda') {
        g.fillStyle = '#c9b48f'; g.fillRect(20, 40, 24, 52);
        for (let i = 0; i < 3; i++) { g.fillStyle = '#b8483a'; g.beginPath(); g.moveTo(10 + i * 4, 44 + i * 18 - 18); g.lineTo(32, 26 + i * 18 - 18); g.lineTo(54 - i * 4, 44 + i * 18 - 18); g.fill(); g.fillStyle = '#8f2f24'; g.fillRect(14 + i * 4, 43 + i * 18 - 18, 36 - i * 8, 3); }
        g.fillStyle = '#5c4a44'; g.fillRect(28, 76, 8, 16);
      }
    });
  }
  const INK = () => C.ink;
  function buildingImg(tw, th, wall, roof, o = {}) {
    const w = tw * T, h = th * T, fh = (o.facade || 2) * T;
    const c = canvas(w + 4, h + 4), g = c.getContext('2d');
    g.fillStyle = '#00000030'; g.fillRect(4, 4, w, h);
    // Roof, seen from above.
    g.fillStyle = roof; g.fillRect(0, 0, w, h - fh);
    g.fillStyle = darker(roof, .88); for (let y = 3; y < h - fh; y += 5) g.fillRect(2, y, w - 4, 1);
    g.fillStyle = darker(roof, .7); g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h - fh); g.fillRect(w - 2, 0, 2, h - fh);
    if (o.modern) { g.fillStyle = '#9aa7b0'; for (let i = 0; i < Math.floor(tw / 3); i++) g.fillRect(6 + i * 3 * T, 6, 10, 8); }
    // Facade with windows and a door.
    const fy = h - fh;
    g.fillStyle = wall; g.fillRect(0, fy, w, fh);
    g.fillStyle = darker(wall, .82); g.fillRect(0, fy, w, 3); g.fillRect(0, h - 2, w, 2);
    const glass = o.modern ? '#7fa6bf' : '#6f8fa8';
    const rows = Math.max(1, Math.floor((fh - 10) / 14));
    for (let col = 0; col < tw; col++) {
      if (o.door !== undefined && col === o.door) continue;
      for (let row = 0; row < rows; row++) {
        const wx = col * T + 4, wy = fy + 7 + row * 14;
        g.fillStyle = darker(wall, .7); g.fillRect(wx - 1, wy - 1, 10, 10);
        g.fillStyle = glass; g.fillRect(wx, wy, 8, 8);
        g.fillStyle = '#cfe0ea'; g.fillRect(wx + 1, wy + 1, 2, 3);
      }
    }
    if (o.columns) { g.fillStyle = '#f4efe2'; for (let x = 6; x < w - 4; x += 20) g.fillRect(x, fy + 4, 5, fh - 6); }
    if (o.door !== undefined) {
      const dx = o.door * T + 2;
      g.fillStyle = o.doorColor || '#5c3d2a'; g.fillRect(dx, h - 16, 12, 14);
      g.fillStyle = '#e0c68a'; g.fillRect(dx + 9, h - 9, 2, 2);
      g.fillStyle = darker(wall, .6); g.fillRect(dx - 1, h - 17, 14, 1);
    }
    if (o.awning) {
      const ay = fy + 3;
      for (let x = 0; x < w; x += 6) { g.fillStyle = (x / 6) % 2 ? o.awning : '#f4f2e8'; g.fillRect(x, ay, 6, 5); }
    }
    if (o.sign) { g.fillStyle = INK(); g.fillRect(w / 2 - o.signW / 2, fy + (o.awning ? 9 : 4), o.signW, 10); }
    return c;
  }
  function stadiumImg(tw, th, colors) {
    const w = tw * T, h = th * T, c = canvas(w + 6, h + 6), g = c.getContext('2d');
    const rr = (x, y, ww, hh, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, ww, hh, r); g.fill(); };
    rr(5, 5, w, h, 40, '#00000030');
    rr(0, 0, w, h, 40, darker(colors[0], .7));
    // Stands
    for (let i = 0; i < 7; i++) rr(6 + i * 5, 6 + i * 5, w - 12 - i * 10, h - 12 - i * 10 - 26, 34 - i * 4, i % 2 ? colors[0] : darker(colors[0], .85));
    const rng = L.seeded(w * 31 + h);
    for (let i = 0; i < 900; i++) {
      const x = 8 + rng() * (w - 16), y = 8 + rng() * (h - 42);
      const inner = x > 42 && x < w - 42 && y > 42 && y < h - 70;
      if (!inner) { g.fillStyle = [colors[1], colors[0], '#f4f2e8', '#252921', darker(colors[1], .8)][Math.floor(rng() * 5)]; g.fillRect(Math.round(x), Math.round(y), 2, 2); }
    }
    // Pitch
    const px = 42, py = 42, pw = w - 84, ph = h - 112;
    g.fillStyle = '#5a8a4e'; g.fillRect(px, py, pw, ph);
    g.fillStyle = '#527f47'; for (let x = px; x < px + pw; x += 16) if (((x - px) / 16) % 2) g.fillRect(x, py, 8, ph);
    g.strokeStyle = '#f4f2e8'; g.lineWidth = 1.5; g.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
    g.beginPath(); g.moveTo(px + pw / 2, py + 4); g.lineTo(px + pw / 2, py + ph - 4); g.stroke();
    g.beginPath(); g.arc(px + pw / 2, py + ph / 2, 12, 0, Math.PI * 2); g.stroke();
    g.strokeRect(px + 4, py + ph / 2 - 18, 18, 36); g.strokeRect(px + pw - 22, py + ph / 2 - 18, 18, 36);
    // Roof edge and floodlights
    g.strokeStyle = '#00000030'; g.lineWidth = 6; g.beginPath(); g.roundRect(30, 30, w - 60, h - 86, 22); g.stroke();
    for (const [fx, fy] of [[10, 10], [w - 18, 10], [10, h - 56], [w - 18, h - 56]]) { g.fillStyle = '#3d4246'; g.fillRect(fx, fy, 8, 8); g.fillStyle = '#fff6c8'; g.fillRect(fx + 1, fy + 1, 6, 3); }
    // Front facade with the gate
    g.fillStyle = darker(colors[0], .6); g.fillRect(16, h - 34, w - 32, 34);
    g.fillStyle = darker(colors[0], .5); for (let x = 22; x < w - 26; x += 18) { g.beginPath(); g.moveTo(x, h - 4); g.lineTo(x, h - 20); g.arc(x + 6, h - 20, 6, Math.PI, 0); g.lineTo(x + 12, h - 4); g.fill(); }
    g.fillStyle = '#252921'; g.fillRect(w / 2 - 22, h - 26, 44, 26);
    g.fillStyle = '#252921'; g.fillRect(w / 2 - 60, h - 40, 120, 13);
    g.fillStyle = colors[1] === '#252921' ? colors[0] : colors[1]; g.fillRect(w / 2 - 60, h - 27, 120, 2);
    return c;
  }
  function planeImg() {
    return sprite('plane', 72, 64, g => {
      g.fillStyle = '#00000028'; g.beginPath(); g.ellipse(38, 36, 34, 8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e9ecee'; g.beginPath(); g.roundRect(2, 26, 66, 12, 6); g.fill();
      g.fillStyle = '#d4d9dc'; g.beginPath(); g.moveTo(30, 28); g.lineTo(22, 2); g.lineTo(32, 2); g.lineTo(44, 28); g.fill(); g.beginPath(); g.moveTo(30, 36); g.lineTo(22, 62); g.lineTo(32, 62); g.lineTo(44, 36); g.fill();
      g.beginPath(); g.moveTo(4, 30); g.lineTo(0, 18); g.lineTo(8, 18); g.lineTo(12, 30); g.fill(); g.beginPath(); g.moveTo(4, 34); g.lineTo(0, 46); g.lineTo(8, 46); g.lineTo(12, 34); g.fill();
      g.fillStyle = '#2f6b5e'; g.fillRect(6, 30, 56, 2);
      g.fillStyle = '#6f8fa8'; g.fillRect(60, 29, 5, 6);
    });
  }
  function boatImg() {
    return sprite('boat', 34, 22, g => {
      g.fillStyle = '#ffffff55'; g.fillRect(0, 15, 8, 2);
      g.fillStyle = '#f4f2e8'; g.beginPath(); g.moveTo(4, 12); g.lineTo(32, 12); g.lineTo(28, 19); g.lineTo(8, 19); g.fill();
      g.fillStyle = '#b8483a'; g.fillRect(8, 17, 20, 2);
      g.fillStyle = '#3d4246'; g.fillRect(17, 0, 2, 12);
      g.fillStyle = '#f8f7f2'; g.beginPath(); g.moveTo(19, 1); g.lineTo(29, 11); g.lineTo(19, 11); g.fill();
    });
  }
  function towerImg() {
    return sprite('tower', 26, 64, g => { g.fillStyle = '#00000028'; g.fillRect(6, 58, 20, 6); g.fillStyle = '#cfd6dc'; g.fillRect(9, 18, 8, 44); g.fillStyle = '#7fa6bf'; g.fillRect(3, 6, 20, 12); g.fillStyle = '#5a6670'; g.fillRect(2, 2, 22, 4); });
  }

  // ---------- Generation ----------
  function generate(city, opt = {}) {
    const rng = L.seeded(hash(city.id));
    const pick = list => list[Math.floor(rng() * list.length)];
    const ground = new Uint8Array(MW * MH), solid = new Uint8Array(MW * MH);
    const idx = (x, y) => y * MW + x;
    const inside = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
    const set = (x, y, g) => { if (inside(x, y)) ground[idx(x, y)] = g; };
    const fill = (x0, y0, x1, y1, g) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, g); };
    const block = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) solid[idx(x, y)] = 1; };
    const props = [], spots = [], lamps = [], decals = [], places = [];
    const sea = city.water === 'sea', river = city.water === 'river';
    const bottom = sea ? 51 : river ? 68 : 73;
    const wall = () => pick(city.style.walls), roof = () => pick(city.style.roofs), modern = city.style === L.CITIES.find(c => c.id === 'tokyo').style;
    // Corridors: sidewalk, three road tiles, sidewalk.
    for (const x0 of VX) for (let y = 0; y <= bottom; y++) { set(x0, y, WALK); set(x0 + 1, y, ROAD); set(x0 + 2, y, ROAD); set(x0 + 3, y, ROAD); set(x0 + 4, y, WALK); }
    for (const y0 of HY) {
      if (y0 > bottom) continue;
      for (let x = 0; x < MW; x++) { for (const dy of [0, 4]) if (ground[idx(x, y0 + dy)] !== ROAD) set(x, y0 + dy, WALK); for (const dy of [1, 2, 3]) set(x, y0 + dy, ROAD); }
    }
    if (sea) {
      fill(0, 52, MW - 1, 58, SAND); fill(0, 59, MW - 1, MH - 1, WATER);
      fill(44, 59, 46, 69, PIER);
    } else if (river) {
      fill(0, 69, MW - 1, 69, WALK); fill(0, 70, MW - 1, MH - 1, WATER);
    }
    // Hedge border keeps players inside.
    for (let x = 0; x < MW; x++) { if (ground[idx(x, 0)] !== WATER) set(x, 0, HEDGE); if (!sea && !river) set(x, MH - 1, HEDGE); }
    for (let y = 0; y < MH; y++) { if (ground[idx(0, y)] !== WATER) set(0, y, HEDGE); if (ground[idx(MW - 1, y)] !== WATER) set(MW - 1, y, HEDGE); }
    const prop = (img, x, y, baseY, extra = {}) => { const p = { img, x, y, baseY, ...extra }; props.push(p); return p; };
    const tree = (tx, ty) => { if (!inside(tx, ty) || solid[idx(tx, ty)] || ![GR, SAND, PLAZA].includes(ground[idx(tx, ty)])) return; prop(treeImg(city.trees), tx * T - 8, ty * T - 24, ty * T + 14); solid[idx(tx, ty)] = 1; };
    const lamp = (px, py) => { prop(lampImg(), px - 5, py - 30, py); lamps.push([px, py - 27]); };
    const bench = (tx, ty) => { prop(benchImg(), tx * T - 3, ty * T + 2, ty * T + 12); solid[idx(tx, ty)] = 1; };
    const building = (tx, ty, tw, th, o = {}) => {
      const img = buildingImg(tw, th, o.wall || wall(), o.roof || roof(), { modern, ...o, signW: o.sign ? Math.min(tw * T - 8, o.sign.length * 7 + 16) : 0 });
      const p = prop(img, tx * T, ty * T, (ty + th) * T, { sign: o.sign ? { text: o.sign, x: tx * T + tw * T / 2, y: (ty + th - (o.facade || 2)) * T + (o.awning ? 9 : 4) + 8 } : null });
      block(tx, ty, tx + tw - 1, ty + th - 1);
      if (o.door !== undefined) {
        const spot = { kind: o.kind, label: o.label || o.sign, x: (tx + o.door) * T + 8, y: (ty + th) * T + 8, r: 20 };
        spots.push(spot);
        if (o.place) places.push({ kind: o.kind, label: o.label || o.sign, x: spot.x, y: spot.y });
        return spot;
      }
      return p;
    };
    const blockArea = (cx, cy) => ({ x0: BX[cx][0], x1: BX[cx][1], y0: BY[cy][0], y1: BY[cy][1] });
    const homeHere = opt.home;

    // Home block
    {
      const b = blockArea(0, 0);
      fill(b.x0, b.y0 + 7, b.x1, b.y0 + 8, PLAZA);
      building(b.x0 + 1, b.y0 + 1, 8, 6, { facade: 3, door: 4 });
      building(b.x0 + 11, b.y0 + 1, 8, 6, { facade: 3, door: 3 });
      fill(b.x0 + 8, b.y0 + 15, b.x0 + 9, b.y1, PLAZA);
      building(b.x0 + 5, b.y0 + 9, 8, 6, homeHere ? { facade: 3, door: 3, kind: 'home', sign: 'Home', place: true, doorColor: '#2f6b5e' } : { facade: 3, door: 3 });
      for (const [x, y] of [[b.x0 + 1, b.y0 + 11], [b.x0 + 2, b.y0 + 15], [b.x0 + 16, b.y0 + 11], [b.x0 + 17, b.y0 + 15], [b.x0 + 14, b.y0 + 16]]) tree(x, y);
      bench(b.x0 + 11, b.y0 + 16);
      lamp((b.x0 + 7) * T + 8, (b.y0 + 17) * T + 8);
    }
    // Stadium
    {
      const b = blockArea(1, 0);
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      const club = opt.stadium || { name: city.name + ' FC', colors: ['#2f5f8a', '#f4f2e8'] };
      const sx = b.x0 + 2, sy = b.y0 + 1, sw = 17, sh = 13;
      prop(stadiumImg(sw, sh, club.colors), sx * T, sy * T, (sy + sh) * T, { sign: { text: club.name, x: (sx + sw / 2) * T, y: (sy + sh) * T - 30, light: true } });
      block(sx, sy, sx + sw - 1, sy + sh - 1);
      const gate = { kind: 'stadium', label: club.name + ' stadium', x: (sx + sw / 2) * T, y: (sy + sh) * T + 10, r: 22 };
      spots.push(gate); places.push({ kind: 'stadium', label: 'Stadium', x: gate.x, y: gate.y });
      lamp(b.x0 * T + 10, (b.y1) * T + 8); lamp((b.x1 + 1) * T - 10, b.y1 * T + 8);
      tree(b.x0, b.y0); tree(b.x1, b.y0);
    }
    // Shops and hotel
    {
      const b = blockArea(2, 0);
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      building(b.x0 + 1, b.y0 + 1, 9, 5, { door: 4, kind: 'cafe', sign: 'Café', awning: '#b8483a', place: true });
      building(b.x0 + 11, b.y0 + 1, 9, 5, { door: 4, kind: 'boots', sign: 'Boot Room', awning: '#d9a441', place: true });
      building(b.x0 + 1, b.y0 + 11, 8, 6, { door: 3, kind: 'barber', sign: 'Barber', awning: '#2f5f8a', place: true });
      building(b.x0 + 11, b.y0 + 11, 9, 6, { facade: 3, door: 4, kind: 'hotel', sign: 'Hotel', place: true, doorColor: '#7a1f2b' });
      for (const x of [b.x0 + 3, b.x0 + 9, b.x0 + 15]) tree(x, b.y0 + 8);
      lamp((b.x0 + 6) * T, (b.y0 + 9) * T); lamp((b.x0 + 13) * T, (b.y0 + 9) * T);
    }
    // Airport
    {
      const b = blockArea(3, 0);
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      fill(b.x0, b.y0 + 7, b.x1, b.y1, RUNWAY);
      decals.push({ type: 'runway', x: b.x0 * T, y: (b.y0 + 12) * T, w: (b.x1 - b.x0 + 1) * T, h: 5 * T });
      building(b.x0 + 2, b.y0 + 1, 14, 5, { door: 7, kind: 'airport', sign: 'Airport', modern: true, wall: '#cfd6dc', roof: '#5a6670', place: true, doorColor: '#7fa6bf' });
      prop(towerImg(), (b.x1 - 2) * T, (b.y0 + 1) * T - 20, (b.y0 + 4) * T); block(b.x1 - 2, b.y0 + 3, b.x1 - 1, b.y0 + 3);
    }
    // Training ground
    {
      const b = blockArea(0, 1);
      decals.push({ type: 'pitch', x: (b.x0 + 1) * T, y: (b.y0 + 1) * T, w: 16 * T, h: 10 * T });
      fill(b.x0 + 1, b.y0 + 1, b.x0 + 16, b.y0 + 10, PITCH);
      const club = building(b.x0 + 2, b.y0 + 12, 8, 4, { door: 4, kind: 'training', sign: 'Training Ground', place: true, label: 'Training ground' });
      fill(b.x0 + 6, b.y0 + 16, b.x0 + 6, b.y1, PLAZA);
      for (let i = 0; i < 5; i++) prop(coneImg(), (b.x0 + 18) * T, (b.y0 + 2 + i * 2) * T, (b.y0 + 2 + i * 2) * T + 10);
      tree(b.x1 - 1, b.y0 + 13); tree(b.x1 - 3, b.y1 - 1); bench(b.x0 + 13, b.y0 + 13);
      spots.push({ kind: 'trainpitch', x: (b.x0 + 16) * T, y: (b.y0 + 6) * T, r: 0 });
      void club;
    }
    // Downtown and museum
    {
      const b = blockArea(1, 1);
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      building(b.x0 + 3, b.y0 + 1, 15, 6, { facade: 3, door: 7, kind: 'museum', sign: 'Football Museum', columns: true, wall: '#efe4cf', roof: '#8f8a80', place: true });
      building(b.x0 + 1, b.y0 + 10, 7, 7, { facade: 3 });
      building(b.x0 + 13, b.y0 + 10, 7, 7, { facade: 3 });
      tree(b.x0 + 10, b.y0 + 11); tree(b.x0 + 10, b.y0 + 15);
      lamp((b.x0 + 9) * T, (b.y0 + 9) * T); lamp((b.x0 + 12) * T, (b.y0 + 9) * T);
    }
    // Park with the city's landmark and a small pitch
    let parkPitch;
    {
      const b = blockArea(2, 1);
      fill(b.x0, b.y0 + 8, b.x1, b.y0 + 9, DIRT); fill(b.x0 + 9, b.y0, b.x0 + 10, b.y1, DIRT);
      for (let y = b.y0 + 1; y <= b.y0 + 5; y++) for (let x = b.x0 + 1; x <= b.x0 + 7; x++) if (((x - b.x0 - 4) / 3.6) ** 2 + ((y - b.y0 - 3) / 2.4) ** 2 < 1) set(x, y, WATER);
      const lx = b.x0 + 9, ly = b.y0 + 9;
      prop(landmarkImg(city.landmark, city), lx * T - 16, ly * T - 80 + 16, ly * T + 16);
      block(lx, ly - 1, lx + 1, ly);
      places.push({ kind: 'landmark', label: 'Park', x: lx * T + 16, y: (ly + 2) * T });
      parkPitch = { x: (b.x0 + 12) * T, y: (b.y0 + 11) * T, w: 8 * T, h: 6 * T };
      decals.push({ type: 'pitch', small: true, ...parkPitch });
      fill(b.x0 + 12, b.y0 + 11, b.x0 + 19, b.y0 + 16, PITCH);
      for (const [x, y] of [[b.x0 + 13, b.y0 + 2], [b.x0 + 16, b.y0 + 4], [b.x0 + 19, b.y0 + 1], [b.x0 + 2, b.y0 + 12], [b.x0 + 5, b.y0 + 15], [b.x0 + 1, b.y1], [b.x0 + 7, b.y0 + 12], [b.x1, b.y0 + 6]]) tree(x, y);
      bench(b.x0 + 4, b.y0 + 10); bench(b.x0 + 14, b.y0 + 7);
      decals.push({ type: 'flowers', x: (b.x0 + 12) * T, y: (b.y0 + 5) * T, w: 5 * T, h: 2 * T });
      decals.push({ type: 'flowers', x: (b.x0 + 2) * T, y: (b.y0 + 10) * T + 18, w: 3 * T, h: T });
      spots.push({ kind: 'park', label: 'Street football', x: parkPitch.x + parkPitch.w / 2, y: parkPitch.y - 8, r: 0 });
      lamp((b.x0 + 8) * T, (b.y0 + 7) * T); lamp((b.x0 + 12) * T, (b.y0 + 11) * T);
    }
    // Sports centre: running track and gym
    let track;
    {
      const b = sea ? blockArea(3, 1) : blockArea(1, 2);
      track = { x: (b.x0 + 1) * T, y: (b.y0 + 1) * T, w: 18 * T, h: 10 * T };
      decals.push({ type: 'track', ...track });
      fill(b.x0 + 1, b.y0 + 1, b.x0 + 18, b.y0 + 10, TRACK);
      building(b.x0 + 2, b.y0 + 12, 7, 4, { door: 3, kind: 'gym', sign: 'Gym', place: true, awning: '#3c7a4a' });
      tree(b.x0 + 12, b.y0 + 13); tree(b.x0 + 16, b.y0 + 14); bench(b.x0 + 10, b.y0 + 15);
      spots.push({ kind: 'track', label: 'Running track', x: track.x + track.w / 2, y: track.y + track.h + 4, r: 0 });
      places.push({ kind: 'track', label: 'Track', x: track.x + track.w / 2, y: track.y + track.h + 4 });
    }
    // Residential blocks fill the rest.
    const used = new Set(['0,0', '1,0', '2,0', '3,0', '0,1', '1,1', '2,1', sea ? '3,1' : '1,2']);
    for (let cy = 0; cy < 3; cy++) for (let cx = 0; cx < 4; cx++) {
      if (used.has(cx + ',' + cy) || (sea && cy === 2)) continue;
      const b = blockArea(cx, cy);
      fill(b.x0, b.y0 + 7, b.x1, b.y0 + 8, PLAZA);
      let x = b.x0 + 1;
      while (x < b.x1 - 3) {
        const w = Math.min(b.x1 - x, 4 + Math.floor(rng() * 4));
        if (w < 4) break;
        building(x, b.y0 + 1, w, 6, { facade: rng() < .5 ? 3 : 2, door: Math.floor(w / 2) });
        x += w + 1;
        if (x < b.x1) tree(x - 1, b.y0 + 6);
      }
      x = b.x0 + 1;
      while (x < b.x1 - 3) {
        const w = Math.min(b.x1 - x, 4 + Math.floor(rng() * 4)), h = 5 + Math.floor(rng() * 2);
        if (w < 4) break;
        building(x, b.y1 - h, w, h, { facade: 2, door: Math.floor(w / 2) });
        fill(x + Math.floor(w / 2), b.y1, x + Math.floor(w / 2), b.y1, PLAZA);
        x += w + 1;
        if (x - 1 <= b.x1) tree(x - 1, b.y1 - 1);
      }
      tree(b.x0, b.y0 + 9); tree(b.x1, b.y0 + 9);
      lamp(((b.x0 + b.x1) / 2) * T, (b.y0 + 8) * T + 12);
    }
    // Beach
    if (sea) {
      for (let x = 3; x < MW - 3; x += 7) tree(x, 52);
      for (let i = 0; i < 9; i++) { const ux = 6 + i * 11 + Math.floor(rng() * 4); if (ux > 42 && ux < 49) continue; prop(umbrellaImg(pick(['#b8483a', '#2f5f8a', '#d9a441', '#3c7a4a'])), ux * T, 55 * T, 55 * T + 22); decals.push({ type: 'towel', x: ux * T + 18, y: 56 * T + 4, color: pick(SHIRTS) }); }
      spots.push({ kind: 'beach', label: 'Beach', x: 30 * T, y: 56 * T, r: 0 });
      places.push({ kind: 'beach', label: 'Beach', x: 30 * T, y: 56 * T });
    }
    // Street lamps along the main avenues
    for (const x0 of VX) for (let y = 3; y < bottom; y += 9) { if (inside(x0 + 4, y) && ground[idx(x0 + 4, y)] === WALK) lamp((x0 + 4) * T + 13, y * T + 14); }

    const world = { city, T, MW, MH, PW, PH, ground, solid, props, spots, lamps, decals, places, sea, river, bottom, parkPitch, track, t: 0 };
    world.spawn = {
      home: spots.find(s => s.kind === 'home') || spots.find(s => s.kind === 'hotel'),
      hotel: spots.find(s => s.kind === 'hotel'),
      airport: spots.find(s => s.kind === 'airport')
    };
    paint(world);
    populate(world, opt, rng);
    return world;
  }

  // ---------- Ground painting ----------
  const GROUND_COLOR = { [GR]: '#5f8f4e', [ROAD]: '#4b4f52', [WALK]: '#cfc8b8', [WATER]: '#3f7fa8', [SAND]: '#e5d4a2', [PLAZA]: '#d9cfbb', [PITCH]: '#5a8a4e', [TRACK]: '#c0644a', [RUNWAY]: '#5f6366', [PIER]: '#a07a52', [HEDGE]: '#3d6a3a', [DIRT]: '#c4a77a' };
  function paint(world) {
    const { ground, city } = world;
    const img = canvas(PW, PH), g = img.getContext('2d');
    const rng = L.seeded(hash(city.id + 'paint'));
    const grass = city.warm ? '#7d9a50' : '#5f8f4e';
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const t = ground[y * MW + x], px = x * T, py = y * T;
      const base = t === GR || t === PITCH || t === TRACK ? grass : GROUND_COLOR[t];
      g.fillStyle = base; g.fillRect(px, py, T, T);
      if (t === GR || t === PITCH || t === TRACK) for (let i = 0; i < 3; i++) { g.fillStyle = rng() < .5 ? darker(grass, .9) : darker(grass, 1.08 > 1 ? .96 : 1); g.fillRect(px + Math.floor(rng() * 15), py + Math.floor(rng() * 15), 2, 1); }
      else if (t === WALK) { g.fillStyle = '#bdb5a3'; g.fillRect(px, py + 15, T, 1); g.fillRect(px + 15, py, 1, T); }
      else if (t === PLAZA) { g.fillStyle = '#cbc0a9'; g.fillRect(px, py + 7, T, 1); g.fillRect(px + ((y % 2) ? 4 : 12), py, 1, 7); g.fillRect(px + ((y % 2) ? 12 : 4), py + 8, 1, 8); }
      else if (t === SAND) { for (let i = 0; i < 4; i++) { g.fillStyle = '#d6c08a'; g.fillRect(px + Math.floor(rng() * 15), py + Math.floor(rng() * 15), 1, 1); } }
      else if (t === ROAD) { if (rng() < .3) { g.fillStyle = '#45494b'; g.fillRect(px + Math.floor(rng() * 12), py + Math.floor(rng() * 12), 3, 2); } }
      else if (t === PIER) { g.fillStyle = '#86633f'; for (let i = 0; i < 4; i++) g.fillRect(px, py + i * 4 + 3, T, 1); }
      else if (t === HEDGE) { circle(g, px + 8, py + 8, 7, '#355f33'); circle(g, px + 6, py + 6, 4, '#447a40'); }
      else if (t === DIRT) { if (rng() < .5) { g.fillStyle = '#b39668'; g.fillRect(px + Math.floor(rng() * 14), py + Math.floor(rng() * 14), 2, 2); } }
      else if (t === WATER) {
        const edge = [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < MW && ny < MH && ground[ny * MW + nx] !== WATER; });
        if (edge) { g.fillStyle = '#8fc1d8'; g.fillRect(px, py, T, 2); }
      }
    }
    // Road markings: dashed centre lines and zebra crossings.
    g.fillStyle = '#e8dfa8';
    for (const x0 of VX) for (let y = 0; y <= world.bottom; y++) { const crossing = HY.some(y0 => y >= y0 && y <= y0 + 4); if (!crossing && y % 2 === 0) g.fillRect((x0 + 2) * T + 7, y * T + 3, 2, 9); }
    for (const y0 of HY) { if (y0 > world.bottom) continue; for (let x = 0; x < MW; x++) { const crossing = VX.some(x0 => x >= x0 && x <= x0 + 4); if (!crossing && x % 2 === 0) g.fillRect(x * T + 3, (y0 + 2) * T + 7, 9, 2); } }
    g.fillStyle = '#f2efe4';
    for (const x0 of VX) for (const y0 of HY) {
      if (y0 > world.bottom) continue;
      for (const yy of [y0, y0 + 4]) for (let i = 0; i < 6; i++) g.fillRect((x0 + 1) * T + 2 + i * 8, yy * T + 2, 4, 12);
      for (const xx of [x0, x0 + 4]) for (let i = 0; i < 6; i++) g.fillRect(xx * T + 2, (y0 + 1) * T + 2 + i * 8, 12, 4);
    }
    for (const d of world.decals) drawDecal(g, d, grass);
    world.img = img;
    // Minimap: one pixel per tile.
    const mini = canvas(MW, MH), m = mini.getContext('2d');
    const MINI = { [GR]: city.warm ? '#7d9a50' : '#5f8f4e', [ROAD]: '#5a5e62', [WALK]: '#cfc8b8', [WATER]: '#4f8fb8', [SAND]: '#e5d4a2', [PLAZA]: '#d9cfbb', [PITCH]: '#7fb36a', [TRACK]: '#c0644a', [RUNWAY]: '#7a7f86', [PIER]: '#a07a52', [HEDGE]: '#3d6a3a', [DIRT]: '#c4a77a' };
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = y * MW + x; m.fillStyle = world.solid[i] && ground[i] !== WATER ? '#8a7f72' : MINI[ground[i]]; m.fillRect(x, y, 1, 1); }
    world.mini = mini;
  }
  function drawDecal(g, d, grass) {
    if (d.type === 'pitch') {
      const { x, y, w, h } = d;
      g.fillStyle = '#5a8a4e'; g.fillRect(x, y, w, h);
      g.fillStyle = '#527f47'; for (let i = 0; i * 16 < w; i += 2) g.fillRect(x + i * 16, y, 16, h);
      g.strokeStyle = '#f4f2e8'; g.lineWidth = 2;
      g.strokeRect(x + 4, y + 4, w - 8, h - 8);
      g.beginPath(); g.moveTo(x + w / 2, y + 4); g.lineTo(x + w / 2, y + h - 4); g.stroke();
      g.beginPath(); g.arc(x + w / 2, y + h / 2, d.small ? 12 : 22, 0, Math.PI * 2); g.stroke();
      const bw = d.small ? 18 : 34, bh = d.small ? 34 : 70;
      g.strokeRect(x + 4, y + h / 2 - bh / 2, bw, bh); g.strokeRect(x + w - 4 - bw, y + h / 2 - bh / 2, bw, bh);
      g.fillStyle = '#ffffff'; g.fillRect(x, y + h / 2 - 14, 4, 28); g.fillRect(x + w - 4, y + h / 2 - 14, 4, 28);
      g.fillStyle = '#ffffff55'; g.fillRect(x - 8, y + h / 2 - 14, 8, 28); g.fillRect(x + w, y + h / 2 - 14, 8, 28);
    } else if (d.type === 'track') {
      const { x, y, w, h } = d, r = h / 2;
      g.fillStyle = '#c0644a'; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
      g.fillStyle = grass; g.beginPath(); g.roundRect(x + 30, y + 30, w - 60, h - 60, r - 30); g.fill();
      g.strokeStyle = '#f4f2e8aa'; g.lineWidth = 1;
      for (let i = 1; i < 5; i++) { g.beginPath(); g.roundRect(x + i * 6, y + i * 6, w - i * 12, h - i * 12, r - i * 6); g.stroke(); }
      g.fillStyle = '#f4f2e8'; g.fillRect(x + w / 2, y + h - 30, 2, 30);
    } else if (d.type === 'runway') {
      g.fillStyle = '#4b4f52'; g.fillRect(d.x, d.y, d.w, d.h);
      g.fillStyle = '#f2efe4'; for (let x = d.x + 20; x < d.x + d.w - 20; x += 28) g.fillRect(x, d.y + d.h / 2 - 1, 14, 3);
      for (let i = 0; i < 6; i++) g.fillRect(d.x + 6, d.y + 8 + i * 11, 12, 6);
    } else if (d.type === 'flowers') {
      g.fillStyle = '#4b7a3a'; g.fillRect(d.x, d.y, d.w, d.h);
      const rng = L.seeded(d.x * 7 + d.y);
      for (let i = 0; i < d.w * d.h / 40; i++) { g.fillStyle = ['#e7a6b8', '#f2c94c', '#f4f2e8', '#c96b8a', '#b8483a'][Math.floor(rng() * 5)]; g.fillRect(d.x + Math.floor(rng() * (d.w - 2)), d.y + Math.floor(rng() * (d.h - 2)), 2, 2); }
    } else if (d.type === 'towel') {
      g.fillStyle = d.color; g.fillRect(d.x, d.y, 10, 18); g.fillStyle = '#f4f2e8'; g.fillRect(d.x, d.y + 4, 10, 2);
    }
  }

  // ---------- People, traffic and animals of a city ----------
  const randomLook = rng => ({ skin: Math.floor(rng() * 6), hair: Math.floor(rng() * 7), hairColor: Math.floor(rng() * 6), boots: Math.floor(rng() * 5) });
  function populate(world, opt, rng) {
    const { ground, solid } = world;
    const walkable = (x, y) => x > 0 && y > 0 && x < MW - 1 && y < MH - 1 && !solid[y * MW + x] && (ground[y * MW + x] === WALK || ground[y * MW + x] === PLAZA);
    world.walkers = [];
    for (let i = 0, tries = 0; i < 30 && tries < 2000; tries++) {
      const x = 1 + Math.floor(rng() * (MW - 2)), y = 1 + Math.floor(rng() * (MH - 2));
      if (!walkable(x, y)) continue;
      world.walkers.push({ x: x * T + 8, y: y * T + 12, tx: x, ty: y, dir: 'down', look: randomLook(rng), kit: [SHIRTS[Math.floor(rng() * SHIRTS.length)], PANTS[0]], pants: PANTS[Math.floor(rng() * PANTS.length)], speed: 26 + rng() * 16, anim: rng() * 4, pause: 0 });
      i++;
    }
    world.walkable = walkable;
    // Cars drive along fixed lanes.
    world.cars = [];
    const lanes = [];
    for (const x0 of VX) { lanes.push({ axis: 'v', pos: (x0 + 1) * T + 8, dir: 1, from: 0, to: (world.bottom + 1) * T }); lanes.push({ axis: 'v', pos: (x0 + 3) * T + 8, dir: -1, from: 0, to: (world.bottom + 1) * T }); }
    for (const y0 of HY) { if (y0 > world.bottom) continue; lanes.push({ axis: 'h', pos: (y0 + 1) * T + 8, dir: -1, from: 0, to: PW }); lanes.push({ axis: 'h', pos: (y0 + 3) * T + 8, dir: 1, from: 0, to: PW }); }
    lanes.forEach((lane, i) => {
      lane.speed = 52 + (i % 4) * 9;
      const count = lane.axis === 'h' ? 2 : 1;
      for (let k = 0; k < count; k++) world.cars.push({ lane, s: lane.from + (lane.to - lane.from) * ((k + rng()) / count), color: CARS[Math.floor(rng() * CARS.length)], stopped: 0 });
    });
    // Kids playing in the park
    const p = world.parkPitch;
    world.kids = [0, 1, 2, 3].map(i => ({ x: p.x + 20 + (i % 2) * (p.w - 40), y: p.y + 22 + Math.floor(i / 2) * (p.h - 40), look: randomLook(rng), kit: [SHIRTS[(i * 3) % SHIRTS.length], '#252921'], pants: PANTS[i % PANTS.length], dir: 'down' }));
    world.kidBall = { from: 0, to: 1, t: 0 };
    // Fans outside the stadium
    const gate = world.spots.find(s => s.kind === 'stadium');
    const fanKit = (opt.stadium && opt.stadium.colors) || ['#2f5f8a', '#f4f2e8'];
    world.fans = [-60, -36, 36, 60].map((dx, i) => ({ x: gate.x + dx, y: gate.y + 18 + (i % 2) * 8, look: randomLook(rng), kit: [fanKit[0], fanKit[1]], pants: PANTS[(i + 2) % PANTS.length], dir: 'up', id: i }));
    // Joggers on the track
    world.joggers = [0, .5].map(phase => ({ phase, look: randomLook(rng), kit: [SHIRTS[Math.floor(rng() * SHIRTS.length)], '#252921'] }));
    world.boats = world.sea ? [0, 1, 2].map(i => ({ x: rng() * PW, y: (62 + i * 4) * T, v: (i % 2 ? -1 : 1) * (12 + rng() * 10) })) : world.river ? [0, 1].map(i => ({ x: rng() * PW, y: (70 + i * 2) * T + 4, v: (i % 2 ? -1 : 1) * (14 + rng() * 8) })) : [];
    const runway = world.decals.find(d => d.type === 'runway');
    world.plane = { x: runway.x + 20, y: runway.y + runway.h / 2, phase: 'parked', t: 6 + rng() * 10, runway };
  }

  // ---------- Simulation ----------
  const DIRS = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
  function update(world, dt, player) {
    world.t += dt;
    for (const w of world.walkers) {
      if (w.pause > 0) { w.pause -= dt; continue; }
      const tx = w.tx * T + 8, ty = w.ty * T + 12, dx = tx - w.x, dy = ty - w.y, len = Math.hypot(dx, dy);
      if (len < 1) {
        const back = { up: 'down', down: 'up', left: 'right', right: 'left' }[w.dir];
        const options = DIRS.filter(([ox, oy, name]) => name !== back && world.walkable(w.tx + ox, w.ty + oy));
        const straight = options.find(o => o[2] === w.dir);
        const choice = straight && Math.random() < .75 ? straight : options[Math.floor(Math.random() * options.length)] || DIRS.find(o => o[2] === back);
        if (Math.random() < .02) w.pause = 1 + Math.random() * 2;
        w.tx += choice[0]; w.ty += choice[1]; w.dir = choice[2];
        if (!world.walkable(w.tx, w.ty)) { w.tx -= choice[0]; w.ty -= choice[1]; }
      } else { const step = Math.min(len, w.speed * dt); w.x += dx / len * step; w.y += dy / len * step; w.anim += dt * w.speed / 7; }
    }
    for (const c of world.cars) {
      const lane = c.lane;
      const cx = lane.axis === 'h' ? c.s : lane.pos, cy = lane.axis === 'h' ? lane.pos : c.s;
      const ahead = lane.axis === 'h' ? (player.x - cx) * lane.dir : (player.y - cy) * lane.dir;
      const across = lane.axis === 'h' ? Math.abs(player.y - 4 - cy) : Math.abs(player.x - cx);
      const blocked = player && ahead > 8 && ahead < 40 && across < 12;
      if (blocked) { c.stopped += dt; } else { c.stopped = 0; c.s += lane.dir * lane.speed * dt; }
      if (c.s > lane.to + 30) c.s = lane.from - 30; if (c.s < lane.from - 30) c.s = lane.to + 30;
    }
    const kb = world.kidBall;
    kb.t += dt / .9;
    if (kb.t >= 1) { kb.from = kb.to; let next; do { next = Math.floor(Math.random() * 4); } while (next === kb.from); kb.to = next; kb.t = 0; }
    world.kids.forEach((k, i) => { const target = world.kids[kb.to]; if (i !== kb.to) { const dx = target.x - k.x; k.dir = Math.abs(dx) > 10 ? (dx > 0 ? 'right' : 'left') : (target.y > k.y ? 'down' : 'up'); } });
    for (const b of world.boats) { b.x += b.v * dt; if (b.x > PW + 40) b.x = -40; if (b.x < -40) b.x = PW + 40; }
    const pl = world.plane;
    pl.t -= dt;
    if (pl.phase === 'parked' && pl.t <= 0) { pl.phase = 'roll'; pl.v = 10; }
    else if (pl.phase === 'roll') { pl.v += 42 * dt; pl.x += pl.v * dt; if (pl.x > pl.runway.x + pl.runway.w + 60) { pl.phase = 'parked'; pl.x = pl.runway.x + 20; pl.t = 25 + Math.random() * 20; } }
  }
  // Solid check for a point in world units.
  function blocked(world, x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
    const i = ty * MW + tx, g = world.ground[i];
    return world.solid[i] === 1 || g === WATER || g === HEDGE;
  }
  function canStand(world, x, y) { return !blocked(world, x - 5, y - 4) && !blocked(world, x + 5, y - 4) && !blocked(world, x - 5, y) && !blocked(world, x + 5, y); }

  // ---------- Drawing ----------
  function draw(ctx, world, cam, extras, hour, text) {
    const W = 640, H = 360, t = world.t;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(world.img, cam.x, cam.y, W, H, 0, 0, W, H);
    // Water shimmer
    ctx.fillStyle = '#9fd0e855';
    const x0 = Math.floor(cam.x / T), y0 = Math.floor(cam.y / T);
    for (let ty = y0; ty <= y0 + 23; ty++) for (let tx = x0; tx <= x0 + 41; tx++) {
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH || world.ground[ty * MW + tx] !== WATER) continue;
      const k = (tx * 7 + ty * 13) % 5, ox = ((t * 6 + k * 3) % 16);
      ctx.fillRect(tx * T - cam.x + ox, ty * T - cam.y + 5 + k, 5, 1);
    }
    const items = [];
    const visible = (x, y, w, h) => x + w > cam.x - 8 && x < cam.x + W + 8 && y + h > cam.y - 8 && y < cam.y + H + 8;
    for (const p of world.props) if (visible(p.x, p.y, p.img.width, p.img.height)) items.push({ y: p.baseY, draw: () => { ctx.drawImage(p.img, Math.round(p.x - cam.x), Math.round(p.y - cam.y)); if (p.sign && text) text(p.sign.text, p.sign.x - cam.x, p.sign.y - cam.y, { size: 8.5, weight: 800, color: '#f8f7f2', align: 'center', max: 150 }); } });
    for (const w of world.walkers) if (visible(w.x - 8, w.y - 24, 16, 26)) items.push({ y: w.y, draw: () => A.walker(ctx, w.x - cam.x, w.y - cam.y, w.look, w.kit, {}, w.dir, w.pause > 0 ? 0 : Math.floor(w.anim) % 4, undefined, w.pants) });
    for (const c of world.cars) {
      const lane = c.lane, cx = lane.axis === 'h' ? c.s : lane.pos, cy = lane.axis === 'h' ? lane.pos : c.s;
      if (visible(cx - 16, cy - 16, 32, 32)) items.push({ y: cy + 6, draw: () => A.car(ctx, cx - cam.x, cy - cam.y, c.color, lane.axis === 'h' ? (lane.dir > 0 ? 'right' : 'left') : (lane.dir > 0 ? 'down' : 'up')) });
    }
    const kb = world.kidBall, from = world.kids[kb.from], to = world.kids[kb.to];
    world.kids.forEach(k => { if (visible(k.x - 8, k.y - 24, 16, 26)) items.push({ y: k.y, draw: () => A.walker(ctx, k.x - cam.x, k.y - cam.y, k.look, k.kit, {}, k.dir, 0, undefined, k.pants) }); });
    if (visible(from.x - 20, from.y - 40, 40, 40)) {
      const bx = from.x + (to.x - from.x) * kb.t, by = from.y - 4 + (to.y - from.y) * kb.t - Math.sin(kb.t * Math.PI) * 14;
      items.push({ y: by + 20, draw: () => A.ball(ctx, bx - cam.x, by - cam.y, 3) });
    }
    world.fans.forEach(f => { if (visible(f.x - 8, f.y - 24, 16, 26)) items.push({ y: f.y, draw: () => A.walker(ctx, f.x - cam.x, f.y - cam.y - Math.abs(Math.sin(t * 3 + f.id)) * 1.5, f.look, f.kit, {}, f.dir, 0, undefined, f.pants) }); });
    const tr = world.track;
    world.joggers.forEach(j => {
      const u = ((t / 34 + j.phase) % 1) * 2 * Math.PI;
      const x = tr.x + tr.w / 2 + Math.cos(u) * (tr.w / 2 - 14), y = tr.y + tr.h / 2 + Math.sin(u) * (tr.h / 2 - 14) + 10;
      const dir = Math.abs(Math.sin(u)) > .7 ? (Math.sin(u) > 0 ? 'left' : 'right') : (Math.cos(u) > 0 ? 'down' : 'up');
      if (visible(x - 8, y - 24, 16, 26)) items.push({ y, draw: () => A.walker(ctx, x - cam.x, y - cam.y, j.look, j.kit, {}, dir, Math.floor(t * 9) % 4) });
    });
    for (const b of world.boats) if (visible(b.x - 20, b.y - 20, 40, 30)) items.push({ y: b.y, draw: () => { ctx.save(); ctx.translate(Math.round(b.x - cam.x), Math.round(b.y - cam.y)); if (b.v < 0) ctx.scale(-1, 1); ctx.drawImage(boatImg(), -17, -16); ctx.restore(); } });
    const pl = world.plane;
    if (visible(pl.x - 40, pl.y - 40, 80, 80)) items.push({ y: pl.y + 30, draw: () => ctx.drawImage(planeImg(), Math.round(pl.x - 36 - cam.x), Math.round(pl.y - 32 - cam.y)) });
    for (const e of extras) if (visible(e.x - 20, e.y - 40, 40, 44)) items.push({ y: e.y, draw: () => e.draw(e.x - cam.x, e.y - cam.y) });
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();
    // Daylight
    const dark = hour < 6 ? .5 : hour < 7 ? .5 - (hour - 6) * .5 : hour < 18.5 ? 0 : hour < 21 ? (hour - 18.5) / 2.5 * .45 : .5;
    if (dark > 0) {
      ctx.fillStyle = `rgba(22, 30, 62, ${dark})`; ctx.fillRect(0, 0, W, H);
      if (hour >= 18.5 && hour < 20) { ctx.fillStyle = `rgba(224, 123, 57, ${(1 - Math.abs(hour - 19.2) / .8) * .12})`; ctx.fillRect(0, 0, W, H); }
      ctx.globalCompositeOperation = 'lighter';
      for (const [lx, ly] of world.lamps) {
        const sx = lx - cam.x, sy = ly - cam.y;
        if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) continue;
        const grad = ctx.createRadialGradient(sx, sy + 18, 2, sx, sy + 18, 34);
        grad.addColorStop(0, `rgba(255, 214, 140, ${dark * .55})`); grad.addColorStop(1, 'rgba(255, 214, 140, 0)');
        ctx.fillStyle = grad; ctx.fillRect(sx - 34, sy - 16, 68, 68);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  function randomGrassSpot(world, rng = Math.random) {
    for (let i = 0; i < 4000; i++) {
      const x = 2 + Math.floor(rng() * (MW - 4)), y = 2 + Math.floor(rng() * (MH - 4)), g = world.ground[y * MW + x];
      if ((g === GR || g === SAND || g === DIRT) && !world.solid[y * MW + x] && canStand(world, x * T + 8, y * T + 12)) return { x: x * T + 8, y: y * T + 12 };
    }
    return { ...world.spawn.home };
  }
  return { T, MW, MH, PW, PH, generate, update, draw, blocked, canStand, randomGrassSpot, randomLook, SHIRTS };
})();
