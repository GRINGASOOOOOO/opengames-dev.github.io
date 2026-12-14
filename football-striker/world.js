/* Football Striker open world: procedurally laid-out cities drawn top-down,
   with people, traffic, boats, planes and the places your career happens.
   Tiles are 16 game units. Towns are 4×3 blocks, cities 5×4 and big metros 6×4. */
const StrikerWorld = (() => {
  const A = StrikerArt, C = A.C, L = StrikerLogic;
  const T = 16;
  const GR = 0, ROAD = 1, WALK = 2, WATER = 3, SAND = 4, PLAZA = 5, PITCH = 6, TRACK = 7, RUNWAY = 8, PIER = 9, HEDGE = 10, DIRT = 11, BRIDGE = 12, PARKING = 13;
  const SIZES = { metro: [6, 4], city: [5, 4], town: [4, 3] };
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
        const lit = o.lit && ((col * 7 + row * 3 + (o.seed || 0)) % 5 < 3);
        g.fillStyle = darker(wall, .7); g.fillRect(wx - 1, wy - 1, 10, 10);
        if (o.shopWindow && row === rows - 1) { g.fillStyle = o.lit ? '#f5d98a' : '#a9c4d4'; g.fillRect(wx - 1, wy, 10, 9); g.fillStyle = o.shopWindow; g.fillRect(wx + 2, wy + 3, 2, 5); g.fillRect(wx + 5, wy + 5, 2, 3); continue; }
        g.fillStyle = lit ? '#f5d98a' : glass; g.fillRect(wx, wy, 8, 8);
        g.fillStyle = lit ? '#fff2c4' : '#cfe0ea'; g.fillRect(wx + 1, wy + 1, 2, 3);
      }
    }
    if (o.roofItem === 'dish') { g.fillStyle = '#d8d9cf'; g.beginPath(); g.arc(w - 18, 14, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = '#9aa092'; g.fillRect(w - 19, 13, 2, 8); }
    if (o.roofItem === 'helipad') { g.fillStyle = '#3f454f'; g.beginPath(); g.arc(w / 2, (h - fh) / 2, 18, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f4f2e8'; g.fillRect(w / 2 - 7, (h - fh) / 2 - 9, 3, 18); g.fillRect(w / 2 + 4, (h - fh) / 2 - 9, 3, 18); g.fillRect(w / 2 - 7, (h - fh) / 2 - 1, 14, 3); }
    if (o.roofItem === 'garden') { g.fillStyle = '#5f8f4e'; g.fillRect(8, 8, w - 16, h - fh - 16); g.fillStyle = '#3f7a3c'; for (let x = 12; x < w - 12; x += 14) { g.beginPath(); g.arc(x, 14, 4, 0, Math.PI * 2); g.fill(); } }
    if (o.roofItem === 'solar') { g.fillStyle = '#2f4f6f'; for (let x = 8; x < w - 16; x += 14) g.fillRect(x, 8, 10, 14); }
    if (o.cross) { g.fillStyle = '#2f9a5a'; g.fillRect(w - 20, fy + 4, 12, 4); g.fillRect(w - 16, fy, 4, 12); }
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
    if (o.sign) { g.fillStyle = o.signColor || INK(); g.fillRect(w / 2 - o.signW / 2, fy + (o.awning ? 9 : 4), o.signW, 10); }
    return c;
  }
  function building2(tw, th, wall, roof, o) {
    return { day: buildingImg(tw, th, wall, roof, o), night: buildingImg(tw, th, wall, roof, { ...o, lit: true }) };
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
  function showroomImg(tw, th) {
    return sprite(`showroom-${tw}-${th}`, tw * T + 4, th * T + 4, g => {
      const w = tw * T, h = th * T;
      g.fillStyle = '#00000030'; g.fillRect(4, 4, w, h);
      g.fillStyle = '#5a6670'; g.fillRect(0, 0, w, h - 40);
      g.fillStyle = '#4a545c'; for (let y = 4; y < h - 40; y += 6) g.fillRect(2, y, w - 4, 1);
      g.fillStyle = '#cfd6dc'; g.fillRect(0, h - 40, w, 40);
      g.fillStyle = '#9fc3d8'; for (let x = 6; x < w - 8; x += 26) g.fillRect(x, h - 32, 22, 28);
      g.fillStyle = '#cfe0ea'; for (let x = 6; x < w - 8; x += 26) g.fillRect(x + 2, h - 30, 4, 10);
      g.fillStyle = '#b8483a'; g.fillRect(w / 2 - 50, h - 40, 100, 10);
    });
  }
  function stallImg(color) {
    return sprite('stall-' + color, 30, 30, g => {
      g.fillStyle = '#00000030'; g.fillRect(3, 24, 26, 5);
      g.fillStyle = '#8a6a44'; g.fillRect(3, 12, 24, 14);
      g.fillStyle = '#e07b39'; g.fillRect(5, 14, 4, 3); g.fillStyle = '#b9d24a'; g.fillRect(11, 14, 4, 3); g.fillStyle = '#d94f8a'; g.fillRect(17, 14, 4, 3); g.fillStyle = '#f2c94c'; g.fillRect(22, 14, 3, 3);
      for (let x = 0; x < 30; x += 5) { g.fillStyle = (x / 5) % 2 ? color : '#f4f2e8'; g.fillRect(x, 2, 5, 9); }
      g.fillStyle = '#3d4246'; g.fillRect(2, 10, 2, 16); g.fillRect(26, 10, 2, 16);
    });
  }
  const binImg = () => sprite('bin', 10, 14, g => { g.fillStyle = '#00000028'; g.fillRect(2, 11, 8, 3); g.fillStyle = '#3c5a4a'; g.fillRect(1, 2, 8, 10); g.fillStyle = '#2f4a3c'; g.fillRect(0, 1, 10, 2); });
  const busStopImg = () => sprite('busstop', 34, 30, g => { g.fillStyle = '#00000028'; g.fillRect(3, 26, 30, 4); g.fillStyle = '#9fc3d855'; g.fillRect(2, 6, 28, 18); g.fillStyle = '#3d4246'; g.fillRect(1, 4, 30, 3); g.fillRect(1, 4, 2, 22); g.fillRect(29, 4, 2, 22); g.fillStyle = '#7a5434'; g.fillRect(6, 18, 20, 3); g.fillStyle = '#2f5f8a'; g.fillRect(24, 0, 8, 6); g.fillStyle = '#f4f2e8'; g.fillRect(26, 2, 4, 2); });
  const bikeImg = () => sprite('bikes', 34, 14, g => { g.fillStyle = '#3d4246'; g.fillRect(1, 9, 32, 2); for (let i = 0; i < 4; i++) { g.strokeStyle = ['#b8483a', '#2f5f8a', '#3c7a4a', '#d9a441'][i]; g.lineWidth = 1.5; g.beginPath(); g.arc(4 + i * 8, 6, 3, 0, Math.PI * 2); g.stroke(); } });
  const planterImg = () => sprite('planter', 18, 14, g => { g.fillStyle = '#00000028'; g.fillRect(2, 11, 15, 3); g.fillStyle = '#9c968a'; g.fillRect(1, 6, 16, 6); circle(g, 5, 5, 3, '#c96b8a'); circle(g, 9, 4, 3, '#f2c94c'); circle(g, 13, 5, 3, '#e7a6b8'); });
  const truckImg = color => sprite('truck-' + color, 44, 30, g => { g.fillStyle = '#00000030'; g.fillRect(3, 24, 40, 5); g.fillStyle = color; g.fillRect(2, 4, 38, 20); g.fillStyle = '#f4f2e8'; g.fillRect(6, 10, 18, 9); g.fillStyle = '#3d4246'; g.fillRect(8, 12, 14, 2); g.fillStyle = '#9fc3d8'; g.fillRect(31, 7, 7, 8); g.fillStyle = '#252921'; g.fillRect(6, 23, 7, 4); g.fillRect(29, 23, 7, 4); });
  const billboardImg = () => sprite('billboard', 66, 50, g => { g.fillStyle = '#00000028'; g.fillRect(8, 46, 52, 4); g.fillStyle = '#3d4246'; g.fillRect(14, 30, 3, 18); g.fillRect(48, 30, 3, 18); g.fillStyle = '#252921'; g.fillRect(0, 0, 66, 34); });
  const parasolImg = color => sprite('parasol-' + color, 26, 30, g => { g.fillStyle = '#00000025'; g.fillRect(5, 24, 18, 4); g.fillStyle = '#7a5434'; g.fillRect(4, 18, 18, 3); g.fillRect(12, 6, 2, 18); for (let x = 0; x < 26; x += 4) { g.fillStyle = (x / 4) % 2 ? color : '#f4f2e8'; g.fillRect(x, 2, 4, 6); } });
  const flagpoleImg = colors => sprite('pole-' + colors.join(), 14, 40, g => { g.fillStyle = '#00000028'; g.fillRect(2, 37, 8, 3); g.fillStyle = '#b9bcc2'; g.fillRect(2, 2, 2, 36); g.fillStyle = colors[0]; g.fillRect(4, 3, 10, 4); g.fillStyle = colors[1]; g.fillRect(4, 7, 10, 3); });

  // ---------- Generation ----------
  const RESTAURANT = { ENG: 'The Red Lion', ESP: 'Tapas Bar', FRA: 'Bistro', GER: 'Biergarten', ITA: 'Trattoria', POR: 'Tasca', NED: 'Eetcafé', BEL: 'Brasserie', CRO: 'Konoba', BRA: 'Churrascaria', ARG: 'Parrilla', USA: 'Diner', MEX: 'Taquería', NGA: 'Buka', SEN: 'Dibiterie', MAR: 'Riad Café', JPN: 'Izakaya', KOR: 'Pocha' };
  // opt: { home, stadiums: [{ name, short, colors, mine }] }
  function generate(city, opt = {}) {
    const rng = L.seeded(hash(city.id));
    const pick = list => list[Math.floor(rng() * list.length)];
    const [cols, rows] = SIZES[city.size] || SIZES.city;
    const VX = [...Array(cols + 1).keys()].map(i => 1 + 26 * i), HY = [...Array(rows + 1).keys()].map(j => 1 + 23 * j);
    const BX = [...Array(cols).keys()].map(i => [VX[i] + 5, VX[i] + 24]), BY = [...Array(rows).keys()].map(j => [HY[j] + 5, HY[j] + 22]);
    const sea = city.water === 'sea', river = city.water === 'river';
    const gridBottom = HY[rows] + 4;
    const MW = VX[cols] + 6, MH = sea ? gridBottom + 24 : gridBottom + 2;
    const PW = MW * T, PH = MH * T;
    const riverRow = river ? HY[Math.max(1, Math.floor(rows / 2))] : -1;
    const ground = new Uint8Array(MW * MH), solid = new Uint8Array(MW * MH);
    const idx = (x, y) => y * MW + x;
    const inside = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
    const set = (x, y, g) => { if (inside(x, y)) ground[idx(x, y)] = g; };
    const fill = (x0, y0, x1, y1, g) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, g); };
    const block = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) solid[idx(x, y)] = 1; };
    const props = [], spots = [], lamps = [], decals = [], places = [], lights = [], billboards = [];
    const wall = () => pick(city.style.walls), roof = () => pick(city.style.roofs), modern = city.styleName === 'modern';
    // Corridors: sidewalk, three road tiles, sidewalk.
    for (const x0 of VX) for (let y = 0; y <= gridBottom; y++) { set(x0, y, WALK); set(x0 + 1, y, ROAD); set(x0 + 2, y, ROAD); set(x0 + 3, y, ROAD); set(x0 + 4, y, WALK); }
    for (const y0 of HY) {
      if (y0 === riverRow) continue;
      for (let x = 0; x < MW; x++) { for (const dy of [0, 4]) if (ground[idx(x, y0 + dy)] !== ROAD) set(x, y0 + dy, WALK); for (const dy of [1, 2, 3]) set(x, y0 + dy, ROAD); }
    }
    // A river through the middle, crossed by bridges on every avenue.
    if (river) {
      fill(0, riverRow, MW - 1, riverRow, WALK); fill(0, riverRow + 1, MW - 1, riverRow + 3, WATER); fill(0, riverRow + 4, MW - 1, riverRow + 4, WALK);
      for (const x0 of VX) { fill(x0, riverRow + 1, x0 + 4, riverRow + 3, BRIDGE); for (let x = x0 + 1; x <= x0 + 3; x++) for (let y = riverRow + 1; y <= riverRow + 3; y++) set(x, y, ROAD); decals.push({ type: 'bridge', x: x0 * T, y: (riverRow + 1) * T, w: 5 * T, h: 3 * T }); }
    }
    if (sea) {
      fill(0, gridBottom + 1, MW - 1, gridBottom + 8, SAND); fill(0, gridBottom + 9, MW - 1, MH - 1, WATER);
      const px = VX[Math.floor(cols / 2)] + 12; fill(px, gridBottom + 9, px + 2, gridBottom + 19, PIER);
    }
    // Hedge border keeps players inside.
    for (let x = 0; x < MW; x++) { if (ground[idx(x, 0)] !== WATER) set(x, 0, HEDGE); if (!sea) set(x, MH - 1, HEDGE); }
    for (let y = 0; y < MH; y++) { if (ground[idx(0, y)] !== WATER) set(0, y, HEDGE); if (ground[idx(MW - 1, y)] !== WATER) set(MW - 1, y, HEDGE); }
    const prop = (img, x, y, baseY, extra = {}) => { const p = { img, x, y, baseY, ...extra }; props.push(p); return p; };
    const free = (tx, ty) => inside(tx, ty) && !solid[idx(tx, ty)] && [GR, SAND, PLAZA, DIRT].includes(ground[idx(tx, ty)]);
    const tree = (tx, ty) => { if (!free(tx, ty)) return; prop(treeImg(city.trees), tx * T - 8, ty * T - 24, ty * T + 14); solid[idx(tx, ty)] = 1; };
    const lamp = (px, py) => { prop(lampImg(), px - 5, py - 30, py); lamps.push([px, py - 27]); };
    const bench = (tx, ty) => { if (!free(tx, ty)) return; prop(benchImg(), tx * T - 3, ty * T + 2, ty * T + 12); solid[idx(tx, ty)] = 1; };
    const small = (img, tx, ty, ox = 0, oy = 0, solidTile = true) => { if (!free(tx, ty)) return; prop(img, tx * T + ox, ty * T + oy, ty * T + 14); if (solidTile) solid[idx(tx, ty)] = 1; };
    let seed = 0;
    const building = (tx, ty, tw, th, o = {}) => {
      const imgs = building2(tw, th, o.wall || wall(), o.roof || roof(), { modern, seed: seed++, ...o, signW: o.sign ? Math.min(tw * T - 8, o.sign.length * 6 + 12) : 0 });
      const p = prop(imgs.day, tx * T, ty * T, (ty + th) * T, { night: imgs.night, sign: o.sign ? { text: o.sign, x: tx * T + tw * T / 2, y: (ty + th - (o.facade || 2)) * T + (o.awning ? 9 : 4) + 8 } : null });
      block(tx, ty, tx + tw - 1, ty + th - 1);
      if (o.door !== undefined) {
        const spot = { kind: o.kind, label: o.label || o.sign, x: (tx + o.door) * T + 8, y: (ty + th) * T + 8, r: 20, ...(o.spot || {}) };
        if (o.kind) spots.push(spot);
        if (o.place) places.push({ kind: o.kind, label: o.label || o.sign, x: spot.x, y: spot.y });
        return spot;
      }
      return p;
    };
    const blockArea = (cx, cy) => ({ x0: BX[cx][0], x1: BX[cx][1], y0: BY[cy][0], y1: BY[cy][1], cx, cy });

    // ---------- Facilities ----------
    const B = {};
    B.home = b => {
      fill(b.x0, b.y0 + 7, b.x1, b.y0 + 8, PLAZA);
      building(b.x0 + 1, b.y0 + 1, 8, 6, { facade: 3, door: 4 });
      building(b.x0 + 11, b.y0 + 1, 8, 6, { facade: 3, door: 3, roofItem: 'solar' });
      fill(b.x0 + 8, b.y0 + 15, b.x0 + 9, b.y1, PLAZA);
      building(b.x0 + 5, b.y0 + 9, 8, 6, opt.home ? { facade: 3, door: 3, kind: 'home', sign: 'Home', place: true, doorColor: '#2f6b5e' } : { facade: 3, door: 3 });
      // Driveway from the parking spot down to the street.
      fill(b.x0 + 14, b.y0 + 10, b.x0 + 18, b.y0 + 14, PARKING); fill(b.x0 + 15, b.y0 + 15, b.x0 + 17, b.y1, PARKING);
      world.parking = { x: (b.x0 + 16) * T + 8, y: (b.y0 + 12) * T + 8 };
      for (const [x, y] of [[b.x0 + 1, b.y0 + 11], [b.x0 + 2, b.y0 + 15], [b.x0 + 19, b.y0 + 16], [b.x0 + 13, b.y0 + 16]]) tree(x, y);
      bench(b.x0 + 11, b.y0 + 16);
      lamp((b.x0 + 7) * T + 8, (b.y0 + 17) * T + 8);
    };
    B.stadium = (b, club) => {
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      const sx = b.x0 + 2, sy = b.y0 + 1, sw = 17, sh = 13;
      prop(stadiumImg(sw, sh, club.colors), sx * T, sy * T, (sy + sh) * T, { sign: { text: club.name, x: (sx + sw / 2) * T, y: (sy + sh) * T - 30, light: true } });
      block(sx, sy, sx + sw - 1, sy + sh - 1);
      const gate = { kind: 'stadium', label: club.name, club, x: (sx + sw / 2) * T, y: (sy + sh) * T + 10, r: 22 };
      spots.push(gate); places.push({ kind: 'stadium', label: club.short ? `${club.name}` : 'Stadium', x: gate.x, y: gate.y });
      small(flagpoleImg(club.colors), b.x0 + 3, b.y1 - 1, 0, -26); small(flagpoleImg(club.colors), b.x1 - 3, b.y1 - 1, 0, -26);
      small(truckImg('#e07b39'), b.x0 + 1, b.y1 - 2, -6, -12);
      lamp(b.x0 * T + 10, b.y1 * T + 8); lamp((b.x1 + 1) * T - 10, b.y1 * T + 8);
      tree(b.x0, b.y0); tree(b.x1, b.y0);
      world.stadiums.push(gate);
    };
    const shopRow = (b, list) => {
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      const [a, c, d, e] = list;
      if (a) building(b.x0 + 1, b.y0 + 1, 9, 5, { door: 4, place: true, ...a });
      if (c) building(b.x0 + 11, b.y0 + 1, 9, 5, { door: 4, place: true, ...c });
      if (d) building(b.x0 + 1, b.y0 + 11, 9, 6, { door: 4, place: true, ...d });
      if (e) building(b.x0 + 11, b.y0 + 11, 9, 6, { door: 4, place: true, facade: 3, ...e });
      for (const x of [b.x0 + 3, b.x0 + 16]) tree(x, b.y0 + 8);
      small(planterImg(), b.x0 + 7, b.y0 + 8); small(binImg(), b.x0 + 12, b.y0 + 7, 3, 2);
      lamp((b.x0 + 6) * T, (b.y0 + 9) * T); lamp((b.x0 + 14) * T, (b.y0 + 9) * T);
    };
    B.shopsA = b => shopRow(b, [
      { kind: 'cafe', sign: 'Café', awning: '#b8483a', shopWindow: '#7a5236' },
      { kind: 'sport', sign: 'Pro Sport', awning: '#2f5f8a', shopWindow: '#e07b39', label: 'Pro Sport' },
      { kind: 'fashion', sign: 'Atelier', awning: '#252921', shopWindow: '#e8a0b8', label: 'Atelier fashion' },
      { kind: 'barber', sign: 'Barber', awning: '#b8483a', shopWindow: '#f4f2e8' }
    ]);
    B.shopsB = b => {
      shopRow(b, [
        { kind: 'market', sign: 'FreshMart', awning: '#3c7a4a', shopWindow: '#b9d24a' },
        { kind: 'restaurant', sign: RESTAURANT[city.country] || 'Restaurant', awning: '#8a2f3c', shopWindow: '#f2c94c', label: 'Restaurant' },
        { kind: 'tech', sign: 'TechZone', awning: '#4a8bc2', modern: true, shopWindow: '#3f454f' },
        { kind: 'jeweller', sign: 'Lumière', awning: '#d9a441', shopWindow: '#f2c94c', label: 'Lumière jewellers', signColor: '#7a6a4a' }
      ]);
      small(stallImg('#3c7a4a'), b.x0 + 9, b.y0 + 7, -6, -10);
    };
    B.business = b => shopRow(b, [
      { kind: 'bank', sign: 'Bank', columns: true, wall: '#efe4cf', roof: '#8f8a80', label: 'Bank' },
      { kind: 'estate', sign: 'Prime Estates', awning: '#2f6b5e', shopWindow: '#f4f2e8', label: 'Prime Estates' },
      { kind: 'agency', sign: 'Sports Agency', modern: true, wall: '#cfd6dc', roof: '#3f4a54', label: 'Sports agency', roofItem: 'helipad' },
      { kind: 'hotel', sign: 'Hotel', doorColor: '#7a1f2b', roofItem: 'garden' }
    ]);
    B.media = b => {
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      building(b.x0 + 3, b.y0 + 1, 15, 6, { facade: 3, door: 7, kind: 'museum', sign: 'Football Museum', columns: true, wall: '#efe4cf', roof: '#8f8a80', place: true });
      building(b.x0 + 1, b.y0 + 10, 9, 7, { facade: 3, door: 4, kind: 'tv', sign: 'TV Studio', modern: true, wall: '#3f454f', roof: '#252921', roofItem: 'dish', place: true, label: 'TV studio' });
      building(b.x0 + 12, b.y0 + 11, 8, 6, { door: 4, kind: 'physio', sign: 'Physio', wall: '#e6f2f2', roof: '#8a9aa0', cross: true, place: true, label: 'Physio clinic' });
      tree(b.x0 + 11, b.y0 + 9); lamp((b.x0 + 9) * T, (b.y0 + 9) * T); lamp((b.x0 + 13) * T, (b.y0 + 9) * T);
      billboards.push({ x: (b.x0 + 1) * T, y: (b.y0 + 7) * T - 30 });
      prop(billboardImg(), (b.x0 + 1) * T, (b.y0 + 7) * T - 34, (b.y0 + 8) * T, { billboard: billboards.length - 1 }); block(b.x0 + 1, b.y0 + 7, b.x0 + 4, b.y0 + 7);
    };
    B.cars = b => {
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      prop(showroomImg(18, 6), (b.x0 + 1) * T, (b.y0 + 1) * T, (b.y0 + 7) * T, { sign: { text: 'AutoCity Motors', x: (b.x0 + 10) * T, y: (b.y0 + 7) * T - 31 } });
      block(b.x0 + 1, b.y0 + 1, b.x0 + 18, b.y0 + 6);
      const door = { kind: 'cars', label: 'AutoCity Motors', x: (b.x0 + 10) * T, y: (b.y0 + 7) * T + 8, r: 22 };
      spots.push(door); places.push({ kind: 'cars', label: 'Car showroom', x: door.x, y: door.y });
      fill(b.x0 + 1, b.y0 + 10, b.x1 - 1, b.y1 - 1, PARKING);
      const bodies = ['coupe', 'suv', 'super', 'hatch', 'saloon', 'coupe'], colors = ['#b8483a', '#f4f2e8', '#f2c94c', '#4a8bc2', '#3f454f', '#26365e'];
      for (let i = 0; i < 6; i++) { const cx = (b.x0 + 3 + (i % 3) * 6) * T, cy = (b.y0 + 12 + Math.floor(i / 3) * 4) * T; decals.push({ type: 'bay', x: cx - 18, y: cy - 12, w: 36, h: 24 }); world.parked.push({ x: cx, y: cy, color: colors[i], body: bodies[i], dir: 'down' }); block(Math.floor(cx / T) - 1, Math.floor(cy / T) - 1, Math.floor(cx / T), Math.floor(cy / T)); }
      small(flagpoleImg(['#b8483a', '#f4f2e8']), b.x0, b.y0 + 8, 0, -26); small(flagpoleImg(['#2f5f8a', '#f4f2e8']), b.x1, b.y0 + 8, 0, -26);
    };
    B.training = b => {
      decals.push({ type: 'pitch', x: (b.x0 + 1) * T, y: (b.y0 + 1) * T, w: 16 * T, h: 10 * T });
      fill(b.x0 + 1, b.y0 + 1, b.x0 + 16, b.y0 + 10, PITCH);
      building(b.x0 + 2, b.y0 + 12, 8, 4, { door: 4, kind: 'training', sign: 'Training Ground', place: true, label: 'Training ground' });
      fill(b.x0 + 6, b.y0 + 16, b.x0 + 6, b.y1, PLAZA);
      for (let i = 0; i < 5; i++) prop(coneImg(), (b.x0 + 18) * T, (b.y0 + 2 + i * 2) * T, (b.y0 + 2 + i * 2) * T + 10);
      tree(b.x1 - 1, b.y0 + 13); tree(b.x1 - 3, b.y1 - 1); bench(b.x0 + 13, b.y0 + 13);
      spots.push({ kind: 'trainpitch', x: (b.x0 + 16) * T, y: (b.y0 + 6) * T, r: 0 });
    };
    B.park = b => {
      fill(b.x0, b.y0 + 8, b.x1, b.y0 + 9, DIRT); fill(b.x0 + 9, b.y0, b.x0 + 10, b.y1, DIRT);
      for (let y = b.y0 + 1; y <= b.y0 + 5; y++) for (let x = b.x0 + 1; x <= b.x0 + 7; x++) if (((x - b.x0 - 4) / 3.6) ** 2 + ((y - b.y0 - 3) / 2.4) ** 2 < 1) set(x, y, WATER);
      const lx = b.x0 + 9, ly = b.y0 + 9;
      prop(landmarkImg(city.landmark, city), lx * T - 16, ly * T - 80 + 16, ly * T + 16);
      block(lx, ly - 1, lx + 1, ly);
      places.push({ kind: 'landmark', label: 'Park', x: lx * T + 16, y: (ly + 2) * T });
      const pp = { x: (b.x0 + 12) * T, y: (b.y0 + 11) * T, w: 8 * T, h: 6 * T };
      world.parkPitch ||= pp;
      decals.push({ type: 'pitch', small: true, ...pp });
      fill(b.x0 + 12, b.y0 + 11, b.x0 + 19, b.y0 + 16, PITCH);
      for (const [x, y] of [[b.x0 + 13, b.y0 + 2], [b.x0 + 16, b.y0 + 4], [b.x0 + 19, b.y0 + 1], [b.x0 + 2, b.y0 + 12], [b.x0 + 5, b.y0 + 15], [b.x0 + 1, b.y1], [b.x0 + 7, b.y0 + 12], [b.x1, b.y0 + 6]]) tree(x, y);
      bench(b.x0 + 4, b.y0 + 10); bench(b.x0 + 14, b.y0 + 7);
      decals.push({ type: 'flowers', x: (b.x0 + 12) * T, y: (b.y0 + 5) * T, w: 5 * T, h: 2 * T });
      decals.push({ type: 'flowers', x: (b.x0 + 2) * T, y: (b.y0 + 10) * T + 18, w: 3 * T, h: T });
      small(truckImg('#d94f8a'), b.x0 + 6, b.y0 + 7, -8, -14);
      spots.push({ kind: 'park', label: 'Street football', x: pp.x + pp.w / 2, y: pp.y - 8, r: 0 });
      lamp((b.x0 + 8) * T, (b.y0 + 7) * T); lamp((b.x0 + 12) * T, (b.y0 + 11) * T);
    };
    B.sports = b => {
      const track = { x: (b.x0 + 1) * T, y: (b.y0 + 1) * T, w: 18 * T, h: 10 * T };
      world.track = track;
      decals.push({ type: 'track', ...track });
      fill(b.x0 + 1, b.y0 + 1, b.x0 + 18, b.y0 + 10, TRACK);
      building(b.x0 + 2, b.y0 + 12, 7, 4, { door: 3, kind: 'gym', sign: 'Gym', place: true, awning: '#3c7a4a' });
      fill(b.x0 + 11, b.y0 + 12, b.x0 + 18, b.y0 + 16, PITCH);
      decals.push({ type: 'court', x: (b.x0 + 11) * T, y: (b.y0 + 12) * T, w: 8 * T, h: 5 * T });
      tree(b.x0 + 10, b.y0 + 16); bench(b.x0 + 10, b.y0 + 12); small(bikeImg(), b.x0 + 3, b.y1, -6, 0);
      spots.push({ kind: 'track', label: 'Running track', x: track.x + track.w / 2, y: track.y + track.h + 4, r: 0 });
      places.push({ kind: 'track', label: 'Track', x: track.x + track.w / 2, y: track.y + track.h + 4 });
    };
    B.airport = b => {
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      fill(b.x0, b.y0 + 7, b.x1, b.y1, RUNWAY);
      decals.push({ type: 'runway', x: b.x0 * T, y: (b.y0 + 12) * T, w: (b.x1 - b.x0 + 1) * T, h: 5 * T });
      building(b.x0 + 2, b.y0 + 1, 14, 5, { door: 7, kind: 'airport', sign: 'Airport', modern: true, wall: '#cfd6dc', roof: '#5a6670', place: true, doorColor: '#7fa6bf' });
      prop(towerImg(), (b.x1 - 2) * T, (b.y0 + 1) * T - 20, (b.y0 + 4) * T); block(b.x1 - 2, b.y0 + 3, b.x1 - 1, b.y0 + 3);
      small(busStopImg(), b.x0 + 17, b.y0 + 5, -8, -12, false);
    };
    B.plaza = b => {
      fill(b.x0, b.y0, b.x1, b.y1, PLAZA);
      decals.push({ type: 'mosaic', x: (b.x0 + 5) * T, y: (b.y0 + 4) * T, w: 10 * T, h: 10 * T });
      prop(landmarkImg('fountain', city), (b.x0 + 9) * T - 16, (b.y0 + 8) * T - 52, (b.y0 + 10) * T + 8); block(b.x0 + 8, b.y0 + 8, b.x0 + 11, b.y0 + 10);
      for (let i = 0; i < 4; i++) small(stallImg(['#b8483a', '#2f5f8a', '#d9a441', '#3c7a4a'][i]), b.x0 + 2 + i * 5, b.y0 + 1, -6, -10);
      for (const [x, y] of [[b.x0 + 1, b.y0 + 15], [b.x0 + 18, b.y0 + 15], [b.x0 + 1, b.y0 + 6], [b.x0 + 18, b.y0 + 6]]) tree(x, y);
      for (let i = 0; i < 3; i++) small(parasolImg(['#b8483a', '#2f6b5e', '#d9a441'][i]), b.x0 + 4 + i * 6, b.y0 + 15, -4, -14);
      bench(b.x0 + 4, b.y0 + 11); bench(b.x0 + 15, b.y0 + 11); small(planterImg(), b.x0 + 7, b.y0 + 13); small(planterImg(), b.x0 + 12, b.y0 + 13);
      lamp((b.x0 + 4) * T, (b.y0 + 8) * T); lamp((b.x0 + 16) * T, (b.y0 + 8) * T);
      places.push({ kind: 'plaza', label: 'Market square', x: (b.x0 + 10) * T, y: (b.y0 + 13) * T });
      billboards.push({ x: (b.x0 + 14) * T, y: (b.y0 + 3) * T - 30 });
      prop(billboardImg(), (b.x0 + 14) * T, (b.y0 + 3) * T - 34, (b.y0 + 4) * T, { billboard: billboards.length - 1 }); block(b.x0 + 14, b.y0 + 3, b.x0 + 17, b.y0 + 3);
    };
    B.residential = b => {
      fill(b.x0, b.y0 + 7, b.x1, b.y0 + 8, PLAZA);
      const tall = city.size === 'metro' && rng() < .5;
      let x = b.x0 + 1;
      while (x < b.x1 - 3) {
        const w = Math.min(b.x1 - x, 4 + Math.floor(rng() * 4));
        if (w < 4) break;
        building(x, b.y0 + 1, w, 6, { facade: tall ? 4 : rng() < .5 ? 3 : 2, door: Math.floor(w / 2), roofItem: rng() < .2 ? 'solar' : rng() < .15 ? 'garden' : null });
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
      if (rng() < .5) world.parked.push({ x: (b.x0 + 6) * T, y: (b.y0 + 8) * T, color: pick(CARS), body: pick(['hatch', 'saloon', 'suv']), dir: 'right' });
      small(binImg(), b.x0 + 12, b.y0 + 7, 3, 2);
      lamp(((b.x0 + b.x1) / 2) * T, (b.y0 + 8) * T + 12);
    };

    const world = { city, T, MW, MH, PW, PH, VX, HY, cols, rows, ground, solid, props, spots, lamps, decals, places, lights, billboards, sea, river, riverRow, gridBottom, parked: [], stadiums: [], t: 0 };
    // Block plan: fixed anchors first, then everything else in reading order.
    const used = new Map();
    const take = (cx, cy, kind, data) => { if (cx < 0 || cy < 0 || cx >= cols || cy >= rows || used.has(cx + ',' + cy)) return false; used.set(cx + ',' + cy, [kind, data]); return true; };
    const next = (kind, data, prefer = []) => { for (const [cx, cy] of prefer) if (take(cx, cy, kind, data)) return; for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) if (take(cx, cy, kind, data)) return; };
    take(0, 0, 'home'); take(cols - 1, 0, 'airport');
    const clubs = (opt.stadiums || []).slice(0, Math.max(1, Math.min(4, cols * rows - 11)));
    next('stadium', clubs[0], [[1, 0]]);
    next('shopsA', null, [[1, 1]]); next('training', null, [[0, 1]]); next('park', null, [[2, 1]]);
    next('shopsB', null, [[2, 0]]); next('business', null, [[1, 2]]); next('media', null, [[2, 2]]);
    next('sports', null, [[0, 2]]); next('cars', null, [[3, 1]]);
    clubs.slice(1).forEach((club, i) => next('stadium', club, [[cols - 1, rows - 1 - i], [cols - 2, rows - 1]]));
    if (city.size !== 'town') next('plaza', null, [[3, 2], [4, 1]]);
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) take(cx, cy, 'residential');
    for (const [key, [kind, data]] of used) { const [cx, cy] = key.split(',').map(Number); B[kind](blockArea(cx, cy), data); }
    // Beach
    if (sea) {
      const top = gridBottom + 1;
      for (let x = 3; x < MW - 3; x += 7) tree(x, top);
      const pier = VX[Math.floor(cols / 2)] + 12;
      for (let i = 0; i < Math.floor(MW / 11); i++) { const ux = 6 + i * 11 + Math.floor(rng() * 4); if (ux > pier - 3 && ux < pier + 4) continue; prop(umbrellaImg(pick(['#b8483a', '#2f5f8a', '#d9a441', '#3c7a4a'])), ux * T, (top + 3) * T, (top + 3) * T + 22); decals.push({ type: 'towel', x: ux * T + 18, y: (top + 4) * T + 4, color: pick(SHIRTS) }); }
      decals.push({ type: 'volley', x: (pier - 14) * T, y: (top + 2) * T, w: 8 * T, h: 4 * T });
      spots.push({ kind: 'beach', label: 'Beach', x: 30 * T, y: (top + 4) * T, r: 0 });
      places.push({ kind: 'beach', label: 'Beach', x: 30 * T, y: (top + 4) * T });
    }
    if (river) places.push({ kind: 'river', label: 'Riverside', x: Math.floor(MW / 2) * T, y: riverRow * T + 8 });
    // Street lamps, traffic lights and bus stops along the avenues.
    for (const x0 of VX) for (let y = 3; y < gridBottom; y += 9) { if (inside(x0 + 4, y) && ground[idx(x0 + 4, y)] === WALK) lamp((x0 + 4) * T + 13, y * T + 14); }
    for (const x0 of VX) for (const y0 of HY) { if (y0 === riverRow) continue; lights.push({ x: (x0 + 4) * T + 12, y: (y0 + 5) * T + 6, axis: 'v' }, { x: x0 * T + 4, y: y0 * T - 2, axis: 'h' }); }
    for (let i = 1; i < VX.length - 1; i += 2) { const x0 = VX[i]; const ty = HY[0] + 12; if (free(x0 + 5, ty) || ground[idx(x0 + 4, ty)] === WALK) { prop(busStopImg(), (x0 + 4) * T - 10, ty * T - 14, ty * T + 14); world.busStops = (world.busStops || []).concat([{ x: (x0 + 4) * T + 6, y: ty * T + 8 }]); } }
    world.spawn = {
      home: spots.find(s => s.kind === 'home') || spots.find(s => s.kind === 'hotel'),
      hotel: spots.find(s => s.kind === 'hotel'),
      airport: spots.find(s => s.kind === 'airport')
    };
    world.parkPitch ||= { x: 40 * T, y: 30 * T, w: 8 * T, h: 6 * T };
    world.track ||= { x: 40 * T, y: 30 * T, w: 18 * T, h: 10 * T };
    paint(world);
    populate(world, opt, rng);
    return world;
  }

  // ---------- Ground painting ----------
  const GROUND_COLOR = { [GR]: '#5f8f4e', [ROAD]: '#4b4f52', [WALK]: '#cfc8b8', [WATER]: '#3f7fa8', [SAND]: '#e5d4a2', [PLAZA]: '#d9cfbb', [PITCH]: '#5a8a4e', [TRACK]: '#c0644a', [RUNWAY]: '#5f6366', [PIER]: '#a07a52', [HEDGE]: '#3d6a3a', [DIRT]: '#c4a77a', [BRIDGE]: '#8a8478', [PARKING]: '#5a5e62' };
  function paint(world) {
    const { ground, city, MW, MH, PW, PH, VX, HY, riverRow } = world;
    const img = canvas(PW, PH), g = img.getContext('2d');
    const rng = L.seeded(hash(city.id + 'paint'));
    const grass = city.warm ? '#7d9a50' : '#5f8f4e';
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const t = ground[y * MW + x], px = x * T, py = y * T;
      const base = t === GR || t === PITCH || t === TRACK ? grass : GROUND_COLOR[t];
      g.fillStyle = base; g.fillRect(px, py, T, T);
      if (t === GR || t === PITCH || t === TRACK) {
        // Tufts, light blades and the odd daisy.
        for (let i = 0; i < 5; i++) { g.fillStyle = rng() < .5 ? darker(grass, .88) : darker(grass, .95); g.fillRect(px + Math.floor(rng() * 15), py + Math.floor(rng() * 15), 2, 1); }
        for (let i = 0; i < 2; i++) { g.fillStyle = '#ffffff16'; g.fillRect(px + Math.floor(rng() * 15), py + Math.floor(rng() * 14), 1, 2); }
        if (t === GR && rng() < .03) { const fx = px + 2 + Math.floor(rng() * 11), fy = py + 2 + Math.floor(rng() * 11); g.fillStyle = rng() < .5 ? '#f4f2e8' : '#f2c94c'; g.fillRect(fx, fy, 1, 1); g.fillRect(fx + 2, fy + 1, 1, 1); g.fillRect(fx + 1, fy + 3, 1, 1); }
      } else if (t === WALK) {
        // Paving slabs, each a touch different, with joints.
        for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) { g.fillStyle = darker('#d6cfbf', .93 + rng() * .07); g.fillRect(px + sx * 8, py + sy * 8, 8, 8); }
        g.fillStyle = '#b9b19f'; g.fillRect(px, py + 15, T, 1); g.fillRect(px + 15, py, 1, T); g.fillRect(px, py + 7, T, 1); g.fillRect(px + (y % 2 ? 3 : 11), py, 1, 7); g.fillRect(px + (y % 2 ? 11 : 3), py + 8, 1, 7);
        // Kerb where the pavement meets the road.
        const roadAt = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < MW && ny < MH && ground[ny * MW + nx] === ROAD; };
        if (roadAt(0, 1)) { g.fillStyle = '#ece6d8'; g.fillRect(px, py + 13, T, 1); g.fillStyle = '#8f897c'; g.fillRect(px, py + 14, T, 2); }
        if (roadAt(0, -1)) { g.fillStyle = '#8f897c'; g.fillRect(px, py, T, 1); g.fillStyle = '#ece6d8'; g.fillRect(px, py + 1, T, 1); }
        if (roadAt(1, 0)) { g.fillStyle = '#ece6d8'; g.fillRect(px + 13, py, 1, T); g.fillStyle = '#8f897c'; g.fillRect(px + 14, py, 2, T); }
        if (roadAt(-1, 0)) { g.fillStyle = '#8f897c'; g.fillRect(px, py, 1, T); g.fillStyle = '#ece6d8'; g.fillRect(px + 1, py, 1, T); }
      }
      else if (t === PLAZA) { g.fillStyle = '#cbc0a9'; g.fillRect(px, py + 7, T, 1); g.fillRect(px + ((y % 2) ? 4 : 12), py, 1, 7); g.fillRect(px + ((y % 2) ? 12 : 4), py + 8, 1, 8); }
      else if (t === SAND) { for (let i = 0; i < 4; i++) { g.fillStyle = '#d6c08a'; g.fillRect(px + Math.floor(rng() * 15), py + Math.floor(rng() * 15), 1, 1); } }
      else if (t === ROAD || t === PARKING) {
        // Asphalt grain, patches and the odd crack.
        for (let i = 0; i < 7; i++) { g.fillStyle = rng() < .5 ? '#56595c' : '#404447'; g.fillRect(px + Math.floor(rng() * 16), py + Math.floor(rng() * 16), 1, 1); }
        if (rng() < .25) { g.fillStyle = '#45494b'; g.fillRect(px + Math.floor(rng() * 12), py + Math.floor(rng() * 12), 3 + Math.floor(rng() * 3), 2); }
        if (rng() < .05) { g.fillStyle = '#3a3d40'; let cx = px + 3 + Math.floor(rng() * 9), cy = py + 2; for (let k = 0; k < 6; k++) { g.fillRect(cx, cy + k * 2, 1, 2); cx += rng() < .5 ? 1 : -1; } }
        if (t === PARKING) { g.fillStyle = '#62666a'; if (x % 3 === 0) g.fillRect(px, py, 1, T); }
      }
      else if (t === PIER) { g.fillStyle = '#86633f'; for (let i = 0; i < 4; i++) g.fillRect(px, py + i * 4 + 3, T, 1); }
      else if (t === HEDGE) { circle(g, px + 8, py + 8, 7, '#355f33'); circle(g, px + 6, py + 6, 4, '#447a40'); }
      else if (t === DIRT) { if (rng() < .5) { g.fillStyle = '#b39668'; g.fillRect(px + Math.floor(rng() * 14), py + Math.floor(rng() * 14), 2, 2); } }
      else if (t === BRIDGE) { g.fillStyle = '#9c968a'; g.fillRect(px, py, T, T); g.fillStyle = '#6b665c'; g.fillRect(px, py + 7, T, 2); }
      else if (t === WATER) {
        const edge = [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < MW && ny < MH && ground[ny * MW + nx] !== WATER && ground[ny * MW + nx] !== BRIDGE; });
        if (edge) { g.fillStyle = '#8fc1d8'; g.fillRect(px, py, T, 2); g.fillStyle = '#4f8fb855'; g.fillRect(px, py + 2, T, 3); }
        else { g.fillStyle = '#36729a'; if (rng() < .6) g.fillRect(px + Math.floor(rng() * 10), py + Math.floor(rng() * 14), 6, 1); }
      }
    }
    // Road markings: dashed centre lines and zebra crossings.
    const bottom = world.gridBottom;
    g.fillStyle = '#e8dfa8';
    for (const x0 of VX) for (let y = 0; y <= bottom; y++) { const crossing = HY.some(y0 => y0 !== riverRow && y >= y0 && y <= y0 + 4); if (!crossing && y % 2 === 0) g.fillRect((x0 + 2) * T + 7, y * T + 3, 2, 9); }
    for (const y0 of HY) { if (y0 === riverRow) continue; for (let x = 0; x < MW; x++) { const crossing = VX.some(x0 => x >= x0 && x <= x0 + 4); if (!crossing && x % 2 === 0) g.fillRect(x * T + 3, (y0 + 2) * T + 7, 9, 2); } }
    g.fillStyle = '#f2efe4';
    for (const x0 of VX) for (const y0 of HY) {
      if (y0 === riverRow) continue;
      for (const yy of [y0, y0 + 4]) for (let i = 0; i < 6; i++) g.fillRect((x0 + 1) * T + 2 + i * 8, yy * T + 2, 4, 12);
      for (const xx of [x0, x0 + 4]) for (let i = 0; i < 6; i++) g.fillRect(xx * T + 2, (y0 + 1) * T + 2 + i * 8, 12, 4);
      // Stop lines
      g.fillStyle = '#f2efe4cc'; g.fillRect((x0 + 1) * T, (y0 - 1) * T + 13, 3 * T, 2); g.fillRect((x0 + 1) * T, (y0 + 5) * T + 1, 3 * T, 2);
      g.fillStyle = '#f2efe4';
    }
    for (const d of world.decals) drawDecal(g, d, grass);
    // Everything standing casts a soft shadow down and to the right (the sun is up and to the left).
    const shapes = new Map();
    const silhouette = src => {
      if (!shapes.has(src)) { const c = canvas(src.width, src.height), cg = c.getContext('2d'); cg.drawImage(src, 0, 0); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = '#14231a'; cg.fillRect(0, 0, c.width, c.height); shapes.set(src, c); }
      return shapes.get(src);
    };
    for (const p of world.props) {
      const sh = silhouette(p.img), tall = p.img.height > 40;
      g.globalAlpha = .16; g.drawImage(sh, Math.round(p.x + (tall ? 9 : 5)), Math.round(p.y + (tall ? 6 : 3)));
      g.globalAlpha = .1; g.drawImage(sh, Math.round(p.x + (tall ? 14 : 7)), Math.round(p.y + (tall ? 9 : 4)));
    }
    g.globalAlpha = 1;
    world.img = img;
    // Minimap: one pixel per tile.
    const mini = canvas(MW, MH), m = mini.getContext('2d');
    const MINI = { ...GROUND_COLOR, [GR]: grass, [ROAD]: '#5a5e62', [WATER]: '#4f8fb8', [PITCH]: '#7fb36a', [RUNWAY]: '#7a7f86', [BRIDGE]: '#5a5e62', [PARKING]: '#6b6f72' };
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
    } else if (d.type === 'bridge') {
      g.fillStyle = '#6b665c'; g.fillRect(d.x, d.y - 2, d.w, 3); g.fillRect(d.x, d.y + d.h - 1, d.w, 3);
      g.fillStyle = '#b9b3a6'; for (let x = d.x; x < d.x + d.w; x += 8) { g.fillRect(x, d.y - 3, 2, 3); g.fillRect(x, d.y + d.h, 2, 3); }
    } else if (d.type === 'bay') {
      g.strokeStyle = '#f2efe4aa'; g.lineWidth = 1; g.strokeRect(d.x + .5, d.y + .5, d.w, d.h);
    } else if (d.type === 'court') {
      g.fillStyle = '#3f7fa8'; g.fillRect(d.x, d.y, d.w, d.h);
      g.strokeStyle = '#f4f2e8'; g.lineWidth = 1; g.strokeRect(d.x + 3, d.y + 3, d.w - 6, d.h - 6); g.beginPath(); g.moveTo(d.x + d.w / 2, d.y + 3); g.lineTo(d.x + d.w / 2, d.y + d.h - 3); g.stroke();
      g.beginPath(); g.arc(d.x + d.w / 2, d.y + d.h / 2, 8, 0, Math.PI * 2); g.stroke();
    } else if (d.type === 'mosaic') {
      g.fillStyle = '#c9bfa8'; g.fillRect(d.x, d.y, d.w, d.h);
      for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? '#b39d78' : '#d9cfbb'; g.lineWidth = 3; g.beginPath(); g.arc(d.x + d.w / 2, d.y + d.h / 2, 12 + i * 12, 0, Math.PI * 2); g.stroke(); }
    } else if (d.type === 'volley') {
      g.strokeStyle = '#f4f2e8'; g.lineWidth = 1; g.strokeRect(d.x, d.y, d.w, d.h); g.fillStyle = '#3d4246'; g.fillRect(d.x + d.w / 2 - 1, d.y - 4, 2, d.h + 8);
    }
  }

  // ---------- People, traffic and animals of a city ----------
  const randomLook = rng => ({ skin: Math.floor(rng() * 6), hair: Math.floor(rng() * 10), hairColor: Math.floor(rng() * 6), boots: Math.floor(rng() * 5), beard: rng() < .25 ? 1 + Math.floor(rng() * 4) : 0 });
  const TOPS = ['tee', 'tee', 'hoodie', 'shirt', 'polo', 'jacket', 'track'], BOTTOMS = ['jeans', 'jeans', 'joggers', 'shorts', 'chinos'];
  const randomOutfit = rng => ({ top: { look: TOPS[Math.floor(rng() * TOPS.length)], color: SHIRTS[Math.floor(rng() * SHIRTS.length)] }, bottom: { look: BOTTOMS[Math.floor(rng() * BOTTOMS.length)], color: PANTS[Math.floor(rng() * PANTS.length)] }, shoes: { color: ['#f4f2e8', '#252921', '#7a5236'][Math.floor(rng() * 3)] }, hat: rng() < .15 ? { look: ['cap', 'beanie', 'bucket'][Math.floor(rng() * 3)], color: SHIRTS[Math.floor(rng() * SHIRTS.length)] } : null, glasses: rng() < .12 ? { look: 'shades', color: '#252921' } : null });
  function populate(world, opt, rng) {
    const { ground, solid, MW, MH, PW, VX, HY, riverRow } = world;
    const walkable = (x, y) => x > 0 && y > 0 && x < MW - 1 && y < MH - 1 && !solid[y * MW + x] && (ground[y * MW + x] === WALK || ground[y * MW + x] === PLAZA);
    world.walkers = [];
    const crowd = Math.round(MW * MH / 260);
    for (let i = 0, tries = 0; i < crowd && tries < 4000; tries++) {
      const x = 1 + Math.floor(rng() * (MW - 2)), y = 1 + Math.floor(rng() * (MH - 2));
      if (!walkable(x, y)) continue;
      world.walkers.push({ x: x * T + 8, y: y * T + 12, tx: x, ty: y, dir: 'down', look: randomLook(rng), kit: [SHIRTS[0], PANTS[0]], outfit: randomOutfit(rng), speed: 26 + rng() * 16, anim: rng() * 4, pause: 0, umbrella: rng() < .6 ? SHIRTS[Math.floor(rng() * SHIRTS.length)] : null });
      i++;
    }
    world.walkable = walkable;
    // Cars, taxis and buses drive along lanes and stop at red lights.
    world.cars = [];
    const lanes = [], bottom = (world.gridBottom + 1) * T;
    for (const x0 of VX) { lanes.push({ axis: 'v', pos: (x0 + 1) * T + 8, dir: 1, from: 0, to: bottom }); lanes.push({ axis: 'v', pos: (x0 + 3) * T + 8, dir: -1, from: 0, to: bottom }); }
    for (const y0 of HY) { if (y0 === riverRow) continue; lanes.push({ axis: 'h', pos: (y0 + 1) * T + 8, dir: -1, from: 0, to: PW }); lanes.push({ axis: 'h', pos: (y0 + 3) * T + 8, dir: 1, from: 0, to: PW }); }
    lanes.forEach((lane, i) => {
      lane.speed = 52 + (i % 4) * 9;
      lane.stops = (lane.axis === 'v' ? HY.filter(y0 => y0 !== riverRow).map(y0 => lane.dir > 0 ? y0 * T - 2 : (y0 + 5) * T + 2) : VX.map(x0 => lane.dir > 0 ? x0 * T - 2 : (x0 + 5) * T + 2));
      const count = lane.axis === 'h' ? 3 : 2;
      for (let k = 0; k < count; k++) {
        const roll = rng(), body = roll < .08 ? 'bus' : roll < .2 ? 'taxi' : roll < .35 ? 'hatch' : roll < .45 ? 'suv' : 'saloon';
        world.cars.push({ lane, s: lane.from + (lane.to - lane.from) * ((k + rng() * .6) / count), color: body === 'taxi' ? '#f2c94c' : body === 'bus' ? '#b8483a' : CARS[Math.floor(rng() * CARS.length)], body, len: body === 'bus' ? 30 : 16, stopped: 0 });
      }
    });
    // Kids playing in the park
    const p = world.parkPitch;
    world.kids = [0, 1, 2, 3].map(i => ({ x: p.x + 20 + (i % 2) * (p.w - 40), y: p.y + 22 + Math.floor(i / 2) * (p.h - 40), look: { ...randomLook(rng), beard: 0, kid: true }, kit: [SHIRTS[(i * 3) % SHIRTS.length], '#252921'], pants: PANTS[i % PANTS.length], dir: 'down' }));
    world.kidBall = { from: 0, to: 1, t: 0 };
    // Fans outside each stadium
    world.fans = [];
    world.stadiums.forEach((gate, s) => [-60, -36, 36, 60].forEach((dx, i) => world.fans.push({ x: gate.x + dx, y: gate.y + 18 + (i % 2) * 8, look: randomLook(rng), kit: [gate.club.colors[0], gate.club.colors[1]], pants: PANTS[(i + 2) % PANTS.length], dir: 'up', id: s * 4 + i })));
    world.joggers = [0, .5].map(phase => ({ phase, look: randomLook(rng), kit: [SHIRTS[Math.floor(rng() * SHIRTS.length)], '#252921'] }));
    const bottomWater = world.gridBottom + 12;
    world.boats = world.sea ? [0, 1, 2, 3].map(i => ({ x: rng() * PW, y: (bottomWater + i * 3) * T, v: (i % 2 ? -1 : 1) * (12 + rng() * 10) })) : world.river ? [0, 1].map(i => ({ x: rng() * PW, y: (riverRow + 2) * T + 4 + i * 6, v: (i % 2 ? -1 : 1) * (14 + rng() * 8) })) : [];
    const runway = world.decals.find(d => d.type === 'runway');
    world.plane = { x: runway.x + 20, y: runway.y + runway.h / 2, phase: 'parked', t: 6 + rng() * 10, runway };
    world.birds = [0, 1, 2, 3, 4].map(i => ({ x: rng() * PW, y: rng() * world.PH, v: 30 + rng() * 20, phase: rng() * 6, k: i }));
  }

  // ---------- Simulation ----------
  const DIRS = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
  const lightPhase = world => (world.t % 14) < 7 ? 'v' : 'h';
  const amber = world => { const m = world.t % 7; return m > 5.8; };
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
    const green = lightPhase(world), yellow = amber(world);
    const byLane = new Map();
    for (const c of world.cars) { if (!byLane.has(c.lane)) byLane.set(c.lane, []); byLane.get(c.lane).push(c); }
    for (const c of world.cars) {
      const lane = c.lane, front = c.s + lane.dir * c.len;
      const cx = lane.axis === 'h' ? c.s : lane.pos, cy = lane.axis === 'h' ? lane.pos : c.s;
      let stop = false;
      if (player) {
        const ahead = lane.axis === 'h' ? (player.x - cx) * lane.dir : (player.y - cy) * lane.dir;
        const across = lane.axis === 'h' ? Math.abs(player.y - 4 - cy) : Math.abs(player.x - cx);
        if (ahead > 8 && ahead < 40 + (player.car ? 20 : 0) && across < (player.car ? 18 : 12)) stop = true;
      }
      if (!stop && (lane.axis !== green || yellow)) for (const line of lane.stops) { const gap = (line - front) * lane.dir; if (gap > 0 && gap < 10) { stop = true; break; } }
      if (!stop) for (const o of byLane.get(lane)) { if (o === c) continue; const gap = (o.s - c.s) * lane.dir; if (gap > 0 && gap < c.len + o.len + 6) { stop = true; break; } }
      if (stop) c.stopped += dt; else { c.stopped = 0; c.s += lane.dir * lane.speed * dt; }
      if (c.s > lane.to + 40) c.s = lane.from - 40; if (c.s < lane.from - 40) c.s = lane.to + 40;
    }
    const kb = world.kidBall;
    kb.t += dt / .9;
    if (kb.t >= 1) { kb.from = kb.to; let next; do { next = Math.floor(Math.random() * 4); } while (next === kb.from); kb.to = next; kb.t = 0; }
    world.kids.forEach((k, i) => { const target = world.kids[kb.to]; if (i !== kb.to) { const dx = target.x - k.x; k.dir = Math.abs(dx) > 10 ? (dx > 0 ? 'right' : 'left') : (target.y > k.y ? 'down' : 'up'); } });
    for (const b of world.boats) { b.x += b.v * dt; if (b.x > world.PW + 40) b.x = -40; if (b.x < -40) b.x = world.PW + 40; }
    for (const b of world.birds) { b.x += b.v * dt; b.y += Math.sin(world.t + b.phase) * 6 * dt; if (b.x > world.PW + 30) { b.x = -30; b.y = Math.random() * world.PH; } }
    const pl = world.plane;
    pl.t -= dt;
    if (pl.phase === 'parked' && pl.t <= 0) { pl.phase = 'roll'; pl.v = 10; }
    else if (pl.phase === 'roll') { pl.v += 42 * dt; pl.x += pl.v * dt; if (pl.x > pl.runway.x + pl.runway.w + 60) { pl.phase = 'parked'; pl.x = pl.runway.x + 20; pl.t = 25 + Math.random() * 20; } }
  }
  // Solid check for a point in world units.
  function blocked(world, x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 0 || ty < 0 || tx >= world.MW || ty >= world.MH) return true;
    const i = ty * world.MW + tx, g = world.ground[i];
    return world.solid[i] === 1 || g === WATER || g === HEDGE;
  }
  function canStand(world, x, y) { return !blocked(world, x - 5, y - 4) && !blocked(world, x + 5, y - 4) && !blocked(world, x - 5, y) && !blocked(world, x + 5, y); }
  // A car needs a bigger footprint and stays off grass, sand and pitches.
  function canDrive(world, x, y, dir) {
    const horiz = dir === 'left' || dir === 'right', hw = horiz ? 13 : 7, hh = horiz ? 7 : 13;
    for (const [px, py] of [[x - hw, y - hh], [x + hw, y - hh], [x - hw, y + hh], [x + hw, y + hh], [x, y]]) {
      if (blocked(world, px, py)) return false;
      const g = world.ground[Math.floor(py / T) * world.MW + Math.floor(px / T)];
      if (![ROAD, WALK, PLAZA, PARKING, BRIDGE, RUNWAY].includes(g)) return false;
    }
    return true;
  }
  const onRoad = (world, x, y) => world.ground[Math.floor(y / T) * world.MW + Math.floor(x / T)] === ROAD;

  // ---------- Drawing ----------
  // o: { hour, text, weather, billboard(ctx, x, y) }
  function draw(ctx, world, cam, extras, o = {}) {
    const W = 640, H = 360, t = world.t, hour = o.hour ?? 12, text = o.text;
    const dark = hour < 6 ? .5 : hour < 7 ? .5 - (hour - 6) * .5 : hour < 18.5 ? 0 : hour < 21 ? (hour - 18.5) / 2.5 * .45 : .5;
    const night = dark > .2;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(world.img, cam.x, cam.y, W, H, 0, 0, W, H);
    // Water shimmer
    ctx.fillStyle = '#9fd0e855';
    const x0 = Math.floor(cam.x / T), y0 = Math.floor(cam.y / T);
    for (let ty = y0; ty <= y0 + 23; ty++) for (let tx = x0; tx <= x0 + 41; tx++) {
      if (tx < 0 || ty < 0 || tx >= world.MW || ty >= world.MH || world.ground[ty * world.MW + tx] !== WATER) continue;
      const k = (tx * 7 + ty * 13) % 5, ox = ((t * 6 + k * 3) % 16);
      ctx.fillRect(tx * T - cam.x + ox, ty * T - cam.y + 5 + k, 5, 1);
    }
    const items = [];
    const visible = (x, y, w, h) => x + w > cam.x - 8 && x < cam.x + W + 8 && y + h > cam.y - 8 && y < cam.y + H + 8;
    for (const p of world.props) if (visible(p.x, p.y, p.img.width, p.img.height)) items.push({ y: p.baseY, draw: () => {
      ctx.drawImage(night && p.night ? p.night : p.img, Math.round(p.x - cam.x), Math.round(p.y - cam.y));
      if (p.billboard !== undefined && o.billboard) o.billboard(ctx, Math.round(p.x - cam.x) + 3, Math.round(p.y - cam.y) + 3, 60, 28);
      if (p.sign && text) text(p.sign.text, p.sign.x - cam.x, p.sign.y - cam.y, { size: 8.5, color: '#f8f7f2', align: 'center', max: 150 });
    } });
    for (const c of world.parked) if (visible(c.x - 20, c.y - 20, 40, 40)) items.push({ y: c.y + 6, draw: () => A.car(ctx, c.x - cam.x, c.y - cam.y, c.color, c.dir, c.body) });
    for (const w of world.walkers) if (visible(w.x - 8, w.y - 30, 16, 32)) items.push({ y: w.y, draw: () => {
      A.walker(ctx, w.x - cam.x, w.y - cam.y, w.look, w.kit, {}, w.dir, w.pause > 0 ? 0 : Math.floor(w.anim) % 4, undefined, undefined, w.outfit);
      if (o.weather === 'rain' && w.umbrella) { const ux = Math.round(w.x - cam.x), uy = Math.round(w.y - cam.y) - 29; ctx.fillStyle = w.umbrella; ctx.fillRect(ux - 8, uy, 16, 3); ctx.fillRect(ux - 6, uy - 2, 12, 2); ctx.fillStyle = '#3d4246'; ctx.fillRect(ux, uy + 3, 1, 6); }
    } });
    for (const c of world.cars) {
      const lane = c.lane, cx = lane.axis === 'h' ? c.s : lane.pos, cy = lane.axis === 'h' ? lane.pos : c.s;
      if (visible(cx - 30, cy - 30, 60, 60)) items.push({ y: cy + 6, draw: () => {
        A.car(ctx, cx - cam.x, cy - cam.y, c.color, lane.axis === 'h' ? (lane.dir > 0 ? 'right' : 'left') : (lane.dir > 0 ? 'down' : 'up'), c.body);
        if (night) { ctx.fillStyle = '#fff3c440'; const fx = lane.axis === 'h' ? cx + lane.dir * 22 : cx, fy = lane.axis === 'h' ? cy : cy + lane.dir * 22; ctx.beginPath(); ctx.arc(fx - cam.x, fy - cam.y, 9, 0, Math.PI * 2); ctx.fill(); }
      } });
    }
    const green = lightPhase(world), yellow = amber(world);
    for (const l of world.lights) if (visible(l.x - 6, l.y - 30, 12, 34)) items.push({ y: l.y, draw: () => {
      const sx = Math.round(l.x - cam.x), sy = Math.round(l.y - cam.y);
      ctx.fillStyle = '#00000028'; ctx.fillRect(sx - 2, sy - 1, 6, 2);
      ctx.fillStyle = '#3d4246'; ctx.fillRect(sx, sy - 22, 2, 22); ctx.fillStyle = '#252921'; ctx.fillRect(sx - 2, sy - 30, 6, 10);
      const go = l.axis === green;
      ctx.fillStyle = !go && !yellow ? '#e0483a' : '#4a2a26'; ctx.fillRect(sx - 1, sy - 29, 4, 2);
      ctx.fillStyle = yellow ? '#f2c94c' : '#4a4226'; ctx.fillRect(sx - 1, sy - 26, 4, 2);
      ctx.fillStyle = go && !yellow ? '#5fd07a' : '#263a2a'; ctx.fillRect(sx - 1, sy - 23, 4, 2);
    } });
    const kb = world.kidBall, from = world.kids[kb.from], to = world.kids[kb.to];
    world.kids.forEach(k => { if (visible(k.x - 8, k.y - 30, 16, 32)) items.push({ y: k.y, draw: () => A.walker(ctx, k.x - cam.x, k.y - cam.y, k.look, k.kit, {}, k.dir, 0, undefined, k.pants) }); });
    if (visible(from.x - 20, from.y - 40, 40, 40)) {
      const bx = from.x + (to.x - from.x) * kb.t, by = from.y - 4 + (to.y - from.y) * kb.t - Math.sin(kb.t * Math.PI) * 14;
      items.push({ y: by + 20, draw: () => A.ball(ctx, bx - cam.x, by - cam.y, 3) });
    }
    world.fans.forEach(f => { if (visible(f.x - 8, f.y - 30, 16, 32)) items.push({ y: f.y, draw: () => A.walker(ctx, f.x - cam.x, f.y - cam.y - Math.abs(Math.sin(t * 3 + f.id)) * 1.5, f.look, f.kit, {}, f.dir, 0, undefined, f.pants) }); });
    const tr = world.track;
    world.joggers.forEach(j => {
      const u = ((t / 34 + j.phase) % 1) * 2 * Math.PI;
      const x = tr.x + tr.w / 2 + Math.cos(u) * (tr.w / 2 - 14), y = tr.y + tr.h / 2 + Math.sin(u) * (tr.h / 2 - 14) + 10;
      const dir = Math.abs(Math.sin(u)) > .7 ? (Math.sin(u) > 0 ? 'left' : 'right') : (Math.cos(u) > 0 ? 'down' : 'up');
      if (visible(x - 8, y - 30, 16, 32)) items.push({ y, draw: () => A.walker(ctx, x - cam.x, y - cam.y, j.look, j.kit, {}, dir, Math.floor(t * 9) % 4) });
    });
    for (const b of world.boats) if (visible(b.x - 20, b.y - 20, 40, 30)) items.push({ y: b.y, draw: () => { ctx.save(); ctx.translate(Math.round(b.x - cam.x), Math.round(b.y - cam.y)); if (b.v < 0) ctx.scale(-1, 1); ctx.drawImage(boatImg(), -17, -16); ctx.restore(); } });
    const pl = world.plane;
    if (visible(pl.x - 40, pl.y - 40, 80, 80)) items.push({ y: pl.y + 30, draw: () => ctx.drawImage(planeImg(), Math.round(pl.x - 36 - cam.x), Math.round(pl.y - 32 - cam.y)) });
    for (const e of extras) if (visible(e.x - 30, e.y - 40, 60, 50)) items.push({ y: e.y, draw: () => e.draw(e.x - cam.x, e.y - cam.y) });
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();
    // Birds fly over everything in daylight.
    if (!night && o.weather !== 'rain') { ctx.fillStyle = '#3d4246'; for (const b of world.birds) { const sx = Math.round(b.x - cam.x), sy = Math.round(b.y - cam.y); if (sx < -4 || sy < -4 || sx > W + 4 || sy > H + 4) continue; const flap = Math.floor((t * 6 + b.k) % 2); ctx.fillRect(sx - 3, sy - flap, 3, 1); ctx.fillRect(sx + 1, sy - flap, 3, 1); ctx.fillRect(sx, sy, 1, 1); } }
    // Weather
    if (o.weather === 'cloud' || o.weather === 'rain') { ctx.fillStyle = o.weather === 'rain' ? '#2a344a38' : '#ffffff14'; ctx.fillRect(0, 0, W, H); }
    if (o.weather === 'rain') {
      ctx.fillStyle = '#cfe0ea88';
      const still = o.still;
      for (let i = 0; i < 140; i++) { const rx = (i * 97 + (still ? 0 : t * 260)) % (W + 40) - 20, ry = (i * 53 + (still ? 0 : t * 520)) % (H + 20) - 10; ctx.fillRect(Math.round(rx), Math.round(ry), 1, 5); }
    }
    // Cloud shadows drift over the city on bright days.
    if (!night && o.weather !== 'rain') {
      const blob = cloudImg();
      for (let i = 0; i < 4; i++) {
        const span = world.PW + 500, bx = ((i * 977 + (o.still ? 0 : t) * 9) % span) - 250, by = (i * 613) % Math.max(1, world.PH - 100);
        const sx = Math.round(bx - cam.x), sy = Math.round(by - cam.y);
        if (sx > -260 && sx < W + 20 && sy > -170 && sy < H + 20) ctx.drawImage(blob, sx, sy);
      }
    }
    // Morning and evening light
    const warm = hour >= 6 && hour < 9 ? .1 * (1 - (hour - 6) / 3) : hour >= 16.5 && hour < 18.5 ? .12 * (hour - 16.5) / 2 : 0;
    if (warm > 0) { ctx.fillStyle = `rgba(255, 178, 102, ${warm})`; ctx.fillRect(0, 0, W, H); }
    // Daylight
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
    ctx.drawImage(vignetteImg(), 0, 0);
  }
  const cloudImg = () => sprite('cloud', 260, 170, g => {
    for (const [cx, cy, r] of [[90, 90, 70], [160, 80, 60], [130, 110, 55], [60, 100, 45]]) {
      const grad = g.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, 'rgba(18, 30, 24, 0.07)'); grad.addColorStop(1, 'rgba(18, 30, 24, 0)');
      g.fillStyle = grad; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  });
  // A soft darkening towards the screen corners.
  const vignetteImg = () => sprite('vignette', 640, 360, g => {
    const grad = g.createRadialGradient(320, 180, 150, 320, 180, 400);
    grad.addColorStop(0, 'rgba(12, 22, 16, 0)'); grad.addColorStop(1, 'rgba(12, 22, 16, 0.28)');
    g.fillStyle = grad; g.fillRect(0, 0, 640, 360);
  });
  function randomGrassSpot(world, rng = Math.random) {
    for (let i = 0; i < 4000; i++) {
      const x = 2 + Math.floor(rng() * (world.MW - 4)), y = 2 + Math.floor(rng() * (world.MH - 4)), g = world.ground[y * world.MW + x];
      if ((g === GR || g === SAND || g === DIRT) && !world.solid[y * world.MW + x] && canStand(world, x * T + 8, y * T + 12)) return { x: x * T + 8, y: y * T + 12 };
    }
    return { ...world.spawn.home };
  }
  return { T, SIZES, generate, update, draw, blocked, canStand, canDrive, onRoad, randomGrassSpot, randomLook, randomOutfit, SHIRTS };
})();
if (typeof module !== 'undefined') module.exports = StrikerWorld;
