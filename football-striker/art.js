/* Original pixel art for Football Striker, drawn with canvas rectangles. */
const StrikerArt = (() => {
  const SKIN = ['#f2d3b8', '#e2b48c', '#c99368', '#a86f47', '#7d4f31', '#55331f'];
  const SKIN_DARK = ['#dcb595', '#c99a72', '#ad7a52', '#8c5836', '#653d24', '#3f2516'];
  const HAIR = ['#2a1e17', '#5a3a22', '#9c6b3a', '#d8b360', '#b8483a', '#d9d5c8', '#3f6fb8', '#d97aa8'];
  const BOOTS = ['#252921', '#f4f2e8', '#e07b39', '#4a8bc2', '#b9d24a', '#d94f8a', '#b9bcc2', '#7a4ad9', '#2fb38a', '#f2c94c'];
  const INK = '#252921';
  const C = {
    ink: INK, paper: '#f8f7f2', card: '#fffdf7', line: '#dedfd4', muted: '#65685e', orange: '#bd411c',
    accent: '#2f6b5e', accentDark: '#1f4a41', tint: '#dfece8', turf: '#5a8a4e', turfDark: '#527f47', chalk: '#f4f2e8',
    gold: '#d9a441', silver: '#a9aeb1', bronze: '#b07a4a', good: '#2f7a4a', bad: '#b8483a', night: '#23352d', sky: '#cfe0e4'
  };
  const HAIR_NAMES = ['Buzz', 'Short', 'Curls', 'Long', 'Mohawk', 'Shaved', 'Bun', 'Fade', 'Twists', 'Quiff'];
  const BEARD_NAMES = ['Clean', 'Stubble', 'Full beard', 'Goatee', 'Moustache'];
  const darker = (hex, k = .78) => {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.round(c * k).toString(16).padStart(2, '0');
    return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
  };
  function grid(ctx, x, y, p) {
    return (cx, cy, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x + cx * p), Math.round(y + cy * p), Math.ceil(w * p), Math.ceil(h * p)); };
  }
  function hair(r, style, color, skin) {
    if (style === 0) { r(5, 2, 6, 1, color); r(4, 3, 8, 1, color); r(4, 4, 1, 1, color); r(11, 4, 1, 1, color); }
    if (style === 1) { r(5, 1, 6, 1, color); r(4, 2, 8, 2, color); r(4, 4, 4, 1, color); r(4, 4, 1, 2, color); r(11, 4, 1, 2, color); }
    if (style === 2) { r(4, 0, 8, 1, color); r(3, 1, 10, 3, color); r(2, 2, 12, 3, color); r(3, 5, 1, 2, color); r(12, 5, 1, 2, color); r(4, 4, 8, 1, color); }
    if (style === 3) { r(5, 1, 6, 1, color); r(4, 2, 8, 2, color); r(3, 3, 1, 9, color); r(4, 4, 1, 6, color); r(12, 3, 1, 9, color); r(11, 4, 1, 5, color); r(5, 4, 3, 1, color); }
    if (style === 4) { r(7, 0, 2, 2, color); r(6, 1, 4, 3, color); r(4, 3, 2, 1, darker(skin, .9)); r(10, 3, 2, 1, darker(skin, .9)); }
    if (style === 5) { r(6, 3, 2, 1, '#ffffff40'); }
    if (style === 6) { r(6, 0, 4, 2, color); r(5, 2, 6, 1, color); r(4, 3, 8, 1, color); r(4, 4, 1, 1, color); r(11, 4, 1, 1, color); }
    if (style === 7) { r(5, 1, 6, 1, color); r(4, 2, 8, 1, color); r(4, 3, 1, 2, darker(skin, .82)); r(11, 3, 1, 2, darker(skin, .82)); }
    if (style === 8) { for (let i = 0; i < 5; i++) { r(4 + i * 2, 0, 1, 2, color); r(3 + i * 2, 1, 1, 3, color); } r(4, 2, 8, 2, color); r(3, 4, 1, 3, color); r(12, 4, 1, 3, color); }
    if (style === 9) { r(7, -1, 4, 1, color); r(6, 0, 6, 1, color); r(5, 1, 7, 1, color); r(4, 2, 8, 2, color); r(4, 4, 1, 1, color); r(11, 4, 1, 1, color); }
  }
  function beard(r, kind, color) {
    if (kind === 1) { r(4, 9, 1, 2, color + '70'); r(11, 9, 1, 2, color + '70'); r(5, 10, 6, 2, color + '55'); }
    if (kind === 2) { r(4, 8, 1, 3, color); r(11, 8, 1, 3, color); r(5, 10, 6, 2, color); r(6, 9, 4, 1, color); r(7, 10, 2, 1, '#8a4b3a'); }
    if (kind === 3) { r(6, 9, 4, 1, color); r(7, 11, 2, 1, color); r(6, 10, 1, 1, color); r(9, 10, 1, 1, color); }
    if (kind === 4) r(6, 9, 4, 1, color);
  }
  // Clothes for the portrait (head and shoulders). o = { top, hat, glasses, chain } items with look and color.
  function wearTop(r, top, kit) {
    const c = top.color, d = darker(c, .8);
    r(1, 14, 14, 4, c); r(0, 15, 16, 3, c); r(1, 14, 1, 1, d); r(14, 14, 1, 1, d);
    if (top.look === 'tee' || top.look === 'polo') { r(6, 13, 4, 1, d); if (top.look === 'polo') { r(5, 13, 2, 2, darker(c, .9)); r(9, 13, 2, 2, darker(c, .9)); r(8, 14, 1, 2, '#f4f2e8'); } }
    else if (top.look === 'hoodie') { r(3, 12, 10, 2, d); r(7, 14, 1, 3, '#f4f2e8'); r(9, 14, 1, 2, '#f4f2e8'); }
    else if (top.look === 'shirt') { r(5, 13, 2, 2, '#f4f2e8'); r(9, 13, 2, 2, '#f4f2e8'); r(8, 15, 1, 3, d); }
    else if (top.look === 'track') { r(5, 13, 6, 1, d); r(8, 14, 1, 4, '#f4f2e8'); r(0, 15, 1, 3, '#f4f2e8'); r(15, 15, 1, 3, '#f4f2e8'); }
    else if (top.look === 'jacket') { r(6, 14, 4, 4, '#f4f2e8'); r(5, 13, 2, 5, d); r(9, 13, 2, 5, d); }
    else if (top.look === 'suit') { r(6, 13, 4, 5, '#f8f7f2'); r(7, 14, 2, 4, '#7a1f2b'); r(5, 13, 2, 5, d); r(9, 13, 2, 5, d); }
    void kit;
  }
  function wearHead(r, o, hc) {
    const hat = o.hat, gl = o.glasses;
    if (hat) {
      const c = hat.color, d = darker(c, .78);
      if (hat.look === 'cap') { r(4, 1, 8, 3, c); r(3, 3, 10, 1, d); r(3, 4, 7, 1, d); }
      if (hat.look === 'beanie') { r(4, 0, 8, 1, c); r(3, 1, 10, 3, c); r(3, 3, 10, 1, d); r(7, -1, 2, 1, c); }
      if (hat.look === 'bucket') { r(5, 0, 6, 1, c); r(4, 1, 8, 2, c); r(2, 3, 12, 1, d); }
      if (hat.look === 'fedora') { r(5, -1, 6, 1, c); r(4, 0, 8, 3, c); r(4, 2, 8, 1, '#252921'); r(1, 3, 14, 1, d); }
    }
    if (gl) {
      if (gl.look === 'shades') { r(4, 7, 3, 2, gl.color === '#d9a441' ? '#3f4a54' : '#252921'); r(9, 7, 3, 2, gl.color === '#d9a441' ? '#3f4a54' : '#252921'); r(7, 7, 2, 1, gl.color); r(3, 7, 1, 1, gl.color); r(12, 7, 1, 1, gl.color); }
      if (gl.look === 'specs') { r(4, 7, 3, 1, gl.color); r(4, 9, 3, 1, gl.color); r(4, 8, 1, 1, gl.color); r(6, 8, 1, 1, gl.color); r(9, 7, 3, 1, gl.color); r(9, 9, 3, 1, gl.color); r(9, 8, 1, 1, gl.color); r(11, 8, 1, 1, gl.color); r(7, 8, 2, 1, gl.color); }
    }
    void hc;
  }
  // Head and shoulders, 16×18 pixels.
  function portrait(ctx, x, y, p, look, kit, acc = {}, nation = ['#f4f2e8', '#b8483a'], outfit = null) {
    const r = grid(ctx, x, y, p);
    const skin = SKIN[look.skin] || SKIN[1], shade = SKIN_DARK[look.skin] || SKIN_DARK[1], hc = HAIR[look.hairColor] || HAIR[0];
    r(1, 14, 14, 4, kit[0]); r(0, 15, 16, 3, kit[0]);
    r(1, 14, 1, 1, darker(kit[0])); r(14, 14, 1, 1, darker(kit[0]));
    r(5, 13, 6, 1, kit[1]); r(6, 14, 4, 1, kit[1]);
    r(6, 12, 4, 2, shade);
    r(5, 3, 6, 1, skin); r(4, 4, 8, 7, skin); r(5, 11, 6, 1, skin);
    r(3, 7, 1, 2, skin); r(12, 7, 1, 2, skin); r(11, 5, 1, 6, shade); r(10, 11, 1, 1, shade);
    r(5, 7, 2, 1, hc); r(9, 7, 2, 1, hc);
    r(6, 8, 1, 1, INK); r(9, 8, 1, 1, INK);
    r(8, 9, 1, 1, shade); r(7, 10, 2, 1, '#8a4b3a');
    beard(r, look.beard || 0, hc.slice(0, 7));
    if (!(outfit && outfit.hat)) hair(r, look.hair, hc, skin);
    if (outfit) {
      if (outfit.top) wearTop(r, outfit.top, kit);
      if (outfit.chain) { r(5, 14, 1, 1, outfit.chain.color); r(6, 15, 4, 1, outfit.chain.color); r(10, 14, 1, 1, outfit.chain.color); r(7, 16, 2, 1, outfit.chain.color); }
      wearHead(r, outfit, hc);
      return;
    }
    if (acc.headband) { r(4, 4, 8, 1, '#f4f2e8'); r(3, 5, 1, 1, '#f4f2e8'); }
    if (acc.hairband) r(4, 3, 8, 1, '#e07b39');
    if (acc.snood) { r(5, 12, 6, 2, INK); r(5, 13, 1, 1, '#454b3e'); }
    if (acc.captainArmband) r(1, 15, 2, 2, '#e07b39');
    if (acc.longSleeves) r(14, 15, 2, 3, darker(kit[0], .9));
    if (acc.nationalWristband) { r(0, 17, 1, 1, nation[0]); r(15, 17, 1, 1, nation[1]); }
    r(11, 15, 2, 2, kit[1]);
  }
  // Side-on player, 12×22 pixels, feet at (x, y). frame 0–3 animates the stride.
  function runner(ctx, x, y, p, look, kit, acc = {}, frame = 0, dir = 1, nation = ['#f4f2e8', '#b8483a'], alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = '#00000028'; ctx.beginPath(); ctx.ellipse(0, 0, 6 * p, 1.5 * p, 0, 0, Math.PI * 2); ctx.fill();
    ctx.scale(dir, 1);
    const r = grid(ctx, -6 * p, -22 * p, p);
    const skin = SKIN[look.skin] || SKIN[1], shade = SKIN_DARK[look.skin] || SKIN_DARK[1], hc = HAIR[look.hairColor] || HAIR[0];
    const boot = acc.goldBoots ? '#d9a441' : acc.nationalBoots ? nation[1] : BOOTS[look.boots] || BOOTS[0];
    const sock = kit[1] === '#252921' ? kit[0] : kit[1];
    const f = frame % 4;
    const legs = f === 0 ? [[7, 0], [2, 1]] : f === 2 ? [[2, 1], [7, 0]] : [[5, 0], [4, 1]];
    const leg = (lx, back) => {
      const tone = back ? shade : skin;
      r(lx, 15, 2, 2, tone);
      r(lx, 17, 2, 3, back ? darker(sock, .85) : sock);
      if (acc.sockTape) r(lx, 17, 2, 1, '#f4f2e8');
      r(lx, 20, 3, 2, back ? darker(boot, .8) : boot);
    };
    legs.slice().sort((a, b) => b[1] - a[1]).forEach(([lx, back]) => leg(lx, back));
    r(3, 12, 6, 3, kit[1] === '#f4f2e8' && kit[0] === '#f4f2e8' ? '#26365e' : kit[1]);
    const backArm = f === 0 ? 6 : f === 2 ? 2 : 4, frontArm = f === 0 ? 2 : f === 2 ? 7 : 5;
    const arm = (ax, back) => {
      const tone = back ? shade : skin;
      r(ax, 7, 2, 2, back ? darker(kit[0], .85) : kit[0]);
      r(ax, 9, 2, 2, acc.longSleeves ? (back ? darker(kit[0], .85) : kit[0]) : acc.armSleeve ? INK : tone);
      if (acc.nationalWristband && !back) { r(ax, 10, 1, 1, nation[0]); r(ax + 1, 10, 1, 1, nation[1]); }
      r(ax, 11, 2, 1, acc.gloves ? INK : tone);
      if (acc.captainArmband && !back) r(ax, 8, 2, 1, '#e07b39');
    };
    arm(backArm, true);
    r(3, 6, 6, 6, kit[0]);
    r(4, 7, 1, 4, darker(kit[0], .9));
    arm(frontArm, false);
    r(5, 5, 3, 1, acc.snood ? INK : shade);
    r(4, 1, 5, 4, skin); r(8, 2, 1, 2, skin); r(4, 4, 1, 1, shade);
    r(7, 2, 1, 1, INK);
    if (look.hair === 2) { r(3, 0, 6, 2, hc); r(3, 2, 2, 2, hc); }
    else if (look.hair === 3) { r(4, 0, 5, 1, hc); r(3, 1, 2, 5, hc); }
    else if (look.hair === 4) { r(5, -1, 3, 2, hc); }
    else if (look.hair === 6) { r(4, 0, 5, 1, hc); r(2, 0, 2, 2, hc); }
    else if (look.hair !== 5) { r(4, 0, 5, 1, hc); r(4, 1, 1, 2, hc); }
    if (acc.headband) r(4, 1, 5, 1, '#f4f2e8');
    if (acc.hairband) r(4, 0, 5, 1, '#e07b39');
    ctx.restore();
  }
  // Small top-down player for pitch views.
  function dot(ctx, x, y, kit, look, size = 1, highlight = '') {
    const s = size;
    x = Math.round(x); y = Math.round(y);
    if (highlight) { ctx.fillStyle = highlight; ctx.beginPath(); ctx.arc(x, y, 11 * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#00000030'; ctx.fillRect(x - 6 * s, y + 3 * s, 12 * s, 3 * s);
    ctx.fillStyle = '#f4f2e8'; ctx.fillRect(x - 7 * s, y - 4 * s, 14 * s, 8 * s);
    ctx.fillStyle = kit[0]; ctx.fillRect(x - 6 * s, y - 3 * s, 12 * s, 6 * s);
    ctx.fillStyle = kit[1]; ctx.fillRect(x - 1 * s, y - 3 * s, 2 * s, 6 * s);
    ctx.fillStyle = look ? (look.hair === 5 ? SKIN[look.skin] : HAIR[look.hairColor]) : INK;
    ctx.fillRect(x - 3 * s, y - 3 * s, 6 * s, 5 * s);
  }
  function ball(ctx, x, y, r = 5) {
    ctx.fillStyle = '#00000035'; ctx.beginPath(); ctx.ellipse(x + 1, y + r * .8, r, r * .4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbfaf4'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(Math.round(x - r * .3), Math.round(y - r * .3), Math.max(2, Math.round(r * .6)), Math.max(2, Math.round(r * .6)));
    ctx.fillRect(Math.round(x + r * .45), Math.round(y + r * .1), Math.max(1, Math.round(r * .3)), Math.max(1, Math.round(r * .3)));
    ctx.fillRect(Math.round(x - r * .8), Math.round(y + r * .2), Math.max(1, Math.round(r * .3)), Math.max(1, Math.round(r * .3)));
  }
  function keeper(ctx, x, y, s, dive = 0, kit = ['#b9d24a', '#252921']) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dive * 1.15);
    const r = grid(ctx, -8 * s, -30 * s, s);
    r(5, 0, 6, 6, '#c99368'); r(5, 0, 6, 2, '#2a1e17'); r(7, 3, 1, 1, INK); r(9, 3, 1, 1, INK);
    r(4, 6, 8, 11, kit[0]); r(7, 6, 2, 11, darker(kit[0], .85));
    const reach = Math.abs(dive) > .1 ? 1 : 0;
    r(0, 6 - reach * 4, 4, 3, kit[0]); r(12, 6 - reach * 4, 4, 3, kit[0]);
    r(-1, 5 - reach * 4, 2, 3, '#f4f2e8'); r(15, 5 - reach * 4, 2, 3, '#f4f2e8');
    r(4, 17, 8, 4, kit[1]);
    r(4, 21, 3, 7, '#c99368'); r(9, 21, 3, 7, '#c99368');
    r(4, 24, 3, 4, kit[0]); r(9, 24, 3, 4, kit[0]);
    r(3, 28, 4, 2, INK); r(9, 28, 4, 2, INK);
    ctx.restore();
  }

  // Top-down walker, 14×22 pixels with feet at (x, y). dir is down, up, left or right; frame 0–3 walks.
  // Each look is drawn once with a dark outline (so people read against any ground) and then reused.
  const walkerCache = new Map();
  const WALK_W = 20, WALK_H = 28, WALK_X = 10, WALK_Y = 25;
  function walker(ctx, x, y, look, kit, acc = {}, dir = 'down', frame = 0, nation = ['#f4f2e8', '#b8483a'], pants, outfit = null) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = '#0000002e'; ctx.beginPath(); ctx.ellipse(x, y, 6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    if (typeof document === 'undefined') return;
    const key = JSON.stringify([look, kit, acc, dir, frame % 4, nation, pants, outfit]);
    let img = walkerCache.get(key);
    if (!img) {
      if (walkerCache.size > 3000) walkerCache.clear();
      const body = document.createElement('canvas'); body.width = WALK_W; body.height = WALK_H;
      const b = body.getContext('2d');
      b.translate(WALK_X, WALK_Y);
      walkerBody(b, look, kit, acc, dir, frame, nation, pants, outfit);
      img = document.createElement('canvas'); img.width = WALK_W; img.height = WALK_H;
      const o = img.getContext('2d');
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) o.drawImage(body, dx, dy);
      o.globalCompositeOperation = 'source-in'; o.fillStyle = '#1b2219d0'; o.fillRect(0, 0, WALK_W, WALK_H);
      o.globalCompositeOperation = 'source-over'; o.drawImage(body, 0, 0);
      walkerCache.set(key, img);
    }
    ctx.drawImage(img, x - WALK_X, y - WALK_Y);
  }
  function walkerBody(ctx, look, kit, acc = {}, dir = 'down', frame = 0, nation = ['#f4f2e8', '#b8483a'], pants, outfit = null) {
    if (outfit) { acc = {}; kit = [outfit.top ? outfit.top.color : kit[0], outfit.top ? darker(outfit.top.color, .8) : kit[1]]; }
    ctx.save();
    if (dir === 'left') ctx.scale(-1, 1);
    const r = grid(ctx, -7, -22, 1);
    const skin = SKIN[look.skin] || SKIN[1], shade = SKIN_DARK[look.skin] || SKIN_DARK[1], hc = HAIR[look.hairColor] || HAIR[0];
    const bottom = outfit && outfit.bottom, long = bottom && bottom.look !== 'shorts';
    const boot = outfit ? (outfit.shoes ? outfit.shoes.color : '#f4f2e8') : acc.goldBoots ? '#d9a441' : acc.nationalBoots ? nation[1] : BOOTS[look.boots] || BOOTS[0];
    const shorts = bottom ? bottom.color : pants || (kit[1] === kit[0] ? darker(kit[0], .7) : kit[1]);
    const sock = long ? shorts : outfit ? skin : pants ? darker(pants, .8) : kit[0];
    const legSkin = long ? shorts : skin, legShade = long ? darker(shorts, .85) : shade;
    const f = frame % 4, side = dir === 'left' || dir === 'right';
    const sleeves = outfit && outfit.top && !['tee', 'polo'].includes(outfit.top.look);
    const hand = acc.gloves ? INK : skin, forearm = sleeves || acc.longSleeves ? kit[0] : acc.armSleeve ? INK : skin;
    if (!side) {
      const leg = (lx, up) => {
        r(lx, 16 - up, 2, 1, legSkin);
        r(lx, 17 - up, 2, 3, sock);
        if (acc.sockTape) r(lx, 17 - up, 2, 1, '#f4f2e8');
        r(lx - (lx < 7 ? 1 : 0), 20 - up, 3, 2, boot);
      };
      leg(4, f === 1 ? 1 : 0); leg(8, f === 3 ? 1 : 0);
      r(3, 14, 8, 2, shorts);
      const arm = (ax, len) => {
        r(ax, 9, 2, 2, kit[0]);
        r(ax, 11, 2, len, forearm);
        if (acc.nationalWristband) r(ax, 10 + len, 2, 1, ax < 7 ? nation[0] : nation[1]);
        r(ax, 11 + len, 2, 1, hand);
        if (acc.captainArmband && ax < 7) r(ax, 10, 2, 1, '#e07b39');
      };
      arm(1, f === 1 ? 1 : f === 3 ? 3 : 2); arm(11, f === 3 ? 1 : f === 1 ? 3 : 2);
      r(3, 9, 8, 5, kit[0]);
      if (dir === 'down') { r(5, 9, 4, 1, kit[1]); r(4, 10, 1, 3, darker(kit[0], .9)); }
      else r(6, 10, 2, 3, kit[1]);
      r(6, 8, 2, 1, acc.snood ? INK : shade);
      if (acc.snood) r(5, 8, 4, 1, INK);
      r(3, 2, 8, 5, skin); r(4, 7, 6, 1, skin);
      if (dir === 'down') {
        r(2, 4, 1, 2, skin); r(11, 4, 1, 2, skin);
        r(5, 4, 1, 1, INK); r(8, 4, 1, 1, INK); r(6, 6, 2, 1, '#8a4b3a'); r(10, 3, 1, 4, shade);
        const h = look.hair;
        if (h === 0) { r(4, 0, 6, 1, hc); r(3, 1, 8, 2, hc); }
        if (h === 1) { r(4, 0, 6, 1, hc); r(3, 1, 8, 2, hc); r(3, 3, 1, 2, hc); r(10, 3, 1, 2, hc); r(4, 3, 3, 1, hc); }
        if (h === 2) { r(3, -1, 8, 1, hc); r(2, 0, 10, 3, hc); r(2, 3, 1, 3, hc); r(11, 3, 1, 3, hc); }
        if (h === 3) { r(4, 0, 6, 1, hc); r(3, 1, 8, 2, hc); r(2, 2, 1, 7, hc); r(11, 2, 1, 7, hc); r(3, 3, 1, 5, hc); r(10, 3, 1, 5, hc); }
        if (h === 4) { r(6, -1, 2, 3, hc); r(5, 1, 4, 1, hc); }
        if (h === 5) r(4, 1, 6, 1, skin);
        if (h === 6) { r(5, -2, 4, 2, hc); r(4, 0, 6, 1, hc); r(3, 1, 8, 2, hc); }
      } else {
        const h = look.hair;
        if (h !== 5) r(3, 1, 8, h === 3 ? 8 : 6, hc); else r(3, 2, 8, 5, shade);
        if (h === 2) { r(2, 0, 10, 7, hc); r(3, -1, 8, 1, hc); }
        if (h === 4) { r(6, -1, 2, 2, hc); r(3, 2, 8, 4, shade); r(6, 1, 2, 5, hc); }
        if (h === 6) r(5, -2, 4, 2, hc);
        if (h !== 5) r(4, 0, 6, 1, hc);
      }
      if (dir === 'down' && look.beard) { const bc = hc.slice(0, 7); if (look.beard === 2) { r(3, 5, 1, 2, bc); r(10, 5, 1, 2, bc); r(4, 6, 6, 2, bc); r(6, 6, 2, 1, '#8a4b3a'); } else if (look.beard === 1) r(4, 6, 6, 2, bc + '50'); else if (look.beard === 3) { r(6, 7, 2, 1, bc); r(5, 6, 1, 1, bc); r(8, 6, 1, 1, bc); } else r(5, 5, 4, 1, bc); }
      if (dir === 'down' && outfit && outfit.glasses) { r(4, 4, 2, 1, outfit.glasses.look === 'shades' ? INK : outfit.glasses.color); r(8, 4, 2, 1, outfit.glasses.look === 'shades' ? INK : outfit.glasses.color); r(6, 4, 2, 1, outfit.glasses.color); }
      if (outfit && outfit.chain && dir === 'down') { r(5, 9, 1, 1, outfit.chain.color); r(6, 10, 2, 1, outfit.chain.color); r(8, 9, 1, 1, outfit.chain.color); }
      if (outfit && outfit.hat) walkerHat(r, outfit.hat, false);
      if (acc.headband) r(3, 2, 8, 1, '#f4f2e8');
      if (acc.hairband) r(3, 1, 8, 1, '#e07b39');
    } else {
      const legs = f === 1 ? [[8, 0], [3, 1]] : f === 3 ? [[3, 0], [8, 1]] : [[6, 0], [5, 1]];
      legs.slice().sort((a, b) => b[1] - a[1]).forEach(([lx, back]) => {
        r(lx, 16, 2, 1, back ? legShade : legSkin);
        r(lx, 17, 2, 3, back ? darker(sock, .85) : sock);
        if (acc.sockTape) r(lx, 17, 2, 1, '#f4f2e8');
        r(lx, 20, 3, 2, back ? darker(boot, .8) : boot);
      });
      r(4, 14, 6, 2, shorts);
      const swing = f === 1 ? 1 : f === 3 ? -1 : 0;
      r(6 - swing, 9, 2, 2, darker(kit[0], .85)); r(6 - swing, 11, 2, 2, acc.longSleeves ? darker(kit[0], .85) : shade);
      r(4, 9, 6, 5, kit[0]);
      r(6 + swing, 9, 2, 2, kit[0]); r(6 + swing, 11, 2, 2, forearm); r(6 + swing, 13, 2, 1, hand);
      if (acc.captainArmband) r(6 + swing, 10, 2, 1, '#e07b39');
      r(6, 8, 2, 1, acc.snood ? INK : shade);
      r(4, 2, 6, 5, skin); r(5, 7, 4, 1, skin); r(10, 5, 1, 1, skin);
      r(8, 4, 1, 1, INK); r(4, 4, 1, 2, shade);
      const h = look.hair;
      if (h === 0) { r(4, 0, 5, 1, hc); r(3, 1, 6, 2, hc); r(3, 3, 1, 2, hc); }
      if (h === 1) { r(4, 0, 5, 1, hc); r(3, 1, 7, 2, hc); r(3, 3, 2, 3, hc); }
      if (h === 2) { r(2, -1, 8, 1, hc); r(2, 0, 8, 3, hc); r(2, 3, 3, 4, hc); }
      if (h === 3) { r(4, 0, 5, 1, hc); r(3, 1, 7, 2, hc); r(2, 3, 3, 7, hc); }
      if (h === 4) { r(5, -1, 3, 3, hc); }
      if (h === 6) { r(4, 0, 5, 1, hc); r(3, 1, 7, 2, hc); r(1, 0, 3, 3, hc); }
      if (look.beard === 2) { r(5, 6, 4, 2, hc.slice(0, 7)); r(8, 6, 1, 1, '#8a4b3a'); }
      if (outfit && outfit.glasses) r(7, 4, 3, 1, outfit.glasses.look === 'shades' ? INK : outfit.glasses.color);
      if (outfit && outfit.hat) walkerHat(r, outfit.hat, true);
      if (acc.headband) r(4, 2, 6, 1, '#f4f2e8');
      if (acc.hairband) r(4, 1, 6, 1, '#e07b39');
    }
    ctx.restore();
  }
  function walkerHat(r, hat, side) {
    const c = hat.color, d = darker(c, .78);
    if (hat.look === 'cap') { if (side) { r(3, 0, 7, 3, c); r(8, 2, 4, 1, d); } else { r(3, 0, 8, 3, c); r(3, 2, 8, 1, d); } }
    if (hat.look === 'beanie') { r(3, -1, 8, 4, c); r(3, 2, 8, 1, d); r(6, -2, 2, 1, c); }
    if (hat.look === 'bucket') { r(4, -1, 6, 2, c); r(2, 1, 10, 2, d); }
    if (hat.look === 'fedora') { r(4, -2, 6, 3, c); r(4, 0, 6, 1, INK); r(1, 1, 12, 1, d); }
  }
  // Top-down car. dir: left, right, up, down.
  function car(ctx, x, y, color, dir, body = 'saloon') {
    if (body !== 'saloon') { carBody(ctx, x, y, color, dir, body); return; }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (dir === 'up') ctx.rotate(-Math.PI / 2); else if (dir === 'down') ctx.rotate(Math.PI / 2); else if (dir === 'left') ctx.rotate(Math.PI);
    ctx.fillStyle = '#00000038'; ctx.fillRect(-13, -6, 28, 14);
    ctx.fillStyle = INK; ctx.fillRect(-10, -8, 5, 2); ctx.fillRect(5, -8, 5, 2); ctx.fillRect(-10, 6, 5, 2); ctx.fillRect(5, 6, 5, 2);
    ctx.fillStyle = color; ctx.fillRect(-14, -7, 28, 14);
    ctx.fillStyle = darker(color, .82); ctx.fillRect(-14, 4, 28, 3);
    ctx.fillStyle = '#9fc3d8'; ctx.fillRect(2, -5, 5, 10); ctx.fillRect(-10, -5, 3, 10);
    ctx.fillStyle = darker(color, 1.12 > 1 ? .95 : 1); ctx.fillRect(-7, -5, 9, 10);
    ctx.fillStyle = '#fff6c8'; ctx.fillRect(13, -6, 1, 3); ctx.fillRect(13, 3, 1, 3);
    ctx.fillStyle = '#b8483a'; ctx.fillRect(-14, -6, 1, 3); ctx.fillRect(-14, 3, 1, 3);
    ctx.restore();
  }
  // Other car models: hatch, suv, coupe, super, bus, taxi.
  function carBody(ctx, x, y, color, dir, body) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (dir === 'up') ctx.rotate(-Math.PI / 2); else if (dir === 'down') ctx.rotate(Math.PI / 2); else if (dir === 'left') ctx.rotate(Math.PI);
    const box = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(a, b, w, h); };
    const glass = '#9fc3d8';
    const L = { hatch: 22, suv: 30, coupe: 30, super: 32, bus: 52, taxi: 28 }[body] || 28, Wd = { hatch: 13, suv: 16, coupe: 13, super: 15, bus: 18, taxi: 14 }[body] || 14;
    const hx = -L / 2, hy = -Wd / 2;
    box(hx + 1, hy + 1, L, Wd, '#00000038');
    box(hx + 3, hy - 1, 5, 2, INK); box(L / 2 - 8, hy - 1, 5, 2, INK); box(hx + 3, -hy - 1, 5, 2, INK); box(L / 2 - 8, -hy - 1, 5, 2, INK);
    box(hx, hy, L, Wd, color);
    box(hx, -hy - 3, L, 3, darker(color, .82));
    if (body === 'hatch') { box(2, hy + 2, 4, Wd - 4, glass); box(hx + 2, hy + 2, 2, Wd - 4, glass); box(hx + 4, hy + 2, 6 + 2, Wd - 4, darker(color, .95)); }
    else if (body === 'suv') { box(4, hy + 2, 5, Wd - 4, glass); box(hx + 2, hy + 2, 3, Wd - 4, glass); box(hx + 5, hy + 2, 14, Wd - 4, darker(color, .9)); box(hx + 6, hy + 4, 12, 1, '#3d4246'); box(hx + 6, -hy - 5, 12, 1, '#3d4246'); }
    else if (body === 'coupe') { box(1, hy + 3, 5, Wd - 6, glass); box(hx + 8, hy + 3, 3, Wd - 6, glass); box(hx + 11, hy + 3, 4, Wd - 6, darker(color, .9)); box(L / 2 - 8, hy + 2, 6, 1, darker(color, .7)); }
    else if (body === 'super') { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(L / 2 + 2, 0); ctx.lineTo(L / 2 - 4, hy); ctx.lineTo(L / 2 - 4, -hy); ctx.fill(); box(-2, hy + 3, 6, Wd - 6, glass); box(hx + 6, hy + 4, 6, Wd - 8, darker(color, .7)); box(hx, hy + 2, 2, Wd - 4, INK); box(hx + 2, hy, 3, 1, darker(color, .6)); box(hx + 2, -hy - 1, 3, 1, darker(color, .6)); }
    else if (body === 'bus') { for (let i = 0; i < 6; i++) box(hx + 6 + i * 7, hy + 2, 5, 2, glass), box(hx + 6 + i * 7, -hy - 4, 5, 2, glass); box(L / 2 - 4, hy + 2, 3, Wd - 4, glass); box(hx + 4, -2, L - 10, 4, darker(color, .9)); }
    else if (body === 'taxi') { box(2, hy + 2, 5, Wd - 4, glass); box(hx + 2, hy + 2, 3, Wd - 4, glass); box(-4, -2, 5, 4, '#f4f2e8'); box(hx + 6, hy + 2, 6, Wd - 4, darker(color, .95)); }
    box(L / 2 - 1, hy + 1, 1, 3, '#fff6c8'); box(L / 2 - 1, -hy - 4, 1, 3, '#fff6c8');
    box(hx, hy + 1, 1, 3, '#b8483a'); box(hx, -hy - 4, 1, 3, '#b8483a');
    ctx.restore();
  }
  function flag(ctx, id, x, y, w, h) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const R = '#c8463a', W = '#f6f4ec', B = '#2f4f8f', G = '#2f7a4a', Y = '#e8c44a', K = '#252921';
    const rect = (a, b, c, d, color) => { ctx.fillStyle = color; ctx.fillRect(x + Math.round(a * w), y + Math.round(b * h), Math.ceil(c * w), Math.ceil(d * h)); };
    const vert = colors => colors.forEach((c, i) => rect(i / 3, 0, 1 / 3, 1, c));
    const horiz = (colors, sizes = [1, 1, 1]) => { const total = sizes.reduce((a, b) => a + b); let at = 0; colors.forEach((c, i) => { rect(0, at / total, 1, sizes[i] / total, c); at += sizes[i]; }); };
    const circle = (cx, cy, rr, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + cx * w, y + cy * h, rr * h, 0, Math.PI * 2); ctx.fill(); };
    const star = (cx, cy, rr, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? rr * .45 : rr; ctx.lineTo(x + cx * w + Math.cos(a) * rad * h, y + cy * h + Math.sin(a) * rad * h); }
      ctx.fill();
    };
    switch (id) {
      case 'ENG': rect(0, 0, 1, 1, W); rect(.42, 0, .16, 1, R); rect(0, .38, 1, .24, R); break;
      case 'ESP': horiz([R, Y, R], [1, 2, 1]); break;
      case 'FRA': vert([B, W, R]); break;
      case 'GER': horiz([K, R, Y]); break;
      case 'ITA': vert([G, W, R]); break;
      case 'POR': rect(0, 0, .4, 1, G); rect(.4, 0, .6, 1, R); circle(.4, .5, .2, Y); circle(.4, .5, .11, R); break;
      case 'NED': horiz([R, W, B]); break;
      case 'BEL': vert([K, Y, R]); break;
      case 'CRO': horiz([R, W, B]); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rect(.42 + i * .055, .3 + j * .12, .055, .12, (i + j) % 2 ? W : R); break;
      case 'BRA': rect(0, 0, 1, 1, G); ctx.fillStyle = Y; ctx.beginPath(); ctx.moveTo(x + w * .5, y + h * .1); ctx.lineTo(x + w * .9, y + h * .5); ctx.lineTo(x + w * .5, y + h * .9); ctx.lineTo(x + w * .1, y + h * .5); ctx.fill(); circle(.5, .5, .2, B); break;
      case 'ARG': horiz(['#8fc1e3', W, '#8fc1e3']); circle(.5, .5, .1, Y); break;
      case 'USA': for (let i = 0; i < 7; i++) rect(0, i / 7, 1, 1 / 7, i % 2 ? W : R); rect(0, 0, .42, 4 / 7, B); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) rect(.07 + i * .12, .12 + j * .25, .05, .08, W); break;
      case 'MEX': vert([G, W, R]); circle(.5, .5, .1, '#8a5a2b'); break;
      case 'NGA': vert([G, W, G]); break;
      case 'SEN': vert([G, Y, R]); star(.5, .5, .16, G); break;
      case 'MAR': rect(0, 0, 1, 1, R); ctx.strokeStyle = G; ctx.lineWidth = Math.max(1, h * .06); ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; ctx.lineTo(x + w * .5 + Math.cos(a) * h * .25, y + h * .52 + Math.sin(a) * h * .25); } ctx.stroke(); break;
      case 'JPN': rect(0, 0, 1, 1, W); circle(.5, .5, .28, R); break;
      case 'CIV': vert(['#e07b39', W, G]); break;
      case 'NOR': rect(0, 0, 1, 1, R); rect(.26, 0, .2, 1, W); rect(0, .38, 1, .24, W); rect(.3, 0, .12, 1, B); rect(0, .44, 1, .12, B); break;
      case 'EGY': horiz([R, W, K]); circle(.5, .5, .1, '#c9a84c'); break;
      case 'KOR': rect(0, 0, 1, 1, W); ctx.fillStyle = R; ctx.beginPath(); ctx.arc(x + w * .5, y + h * .5, h * .24, Math.PI, 0); ctx.fill(); ctx.fillStyle = B; ctx.beginPath(); ctx.arc(x + w * .5, y + h * .5, h * .24, 0, Math.PI); ctx.fill(); [[.15, .2], [.79, .2], [.15, .66], [.79, .66]].forEach(([a, b]) => rect(a, b, .07, .14, K)); break;
      default: rect(0, 0, 1, 1, '#9aa092');
    }
    ctx.strokeStyle = '#25292140'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  }
  function badge(ctx, x, y, w, colors, short = '') {
    const h = w * 1.18;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const path = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * .55); ctx.quadraticCurveTo(w, h * .85, w / 2, h); ctx.quadraticCurveTo(0, h * .85, 0, h * .55); ctx.closePath(); };
    path(); ctx.fillStyle = colors[0]; ctx.fill();
    ctx.save(); path(); ctx.clip(); ctx.fillStyle = colors[1]; ctx.fillRect(w * .38, 0, w * .24, h); ctx.restore();
    path(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, w / 14); ctx.stroke();
    if (short && w >= 18 && typeof StrikerFont !== 'undefined') {
      const tw = StrikerFont.measure(short, 10);
      ctx.fillStyle = INK; ctx.fillRect(Math.round(w / 2 - tw / 2 - 2), Math.round(h * .5 - 5), tw + 4, 9);
      StrikerFont.draw(ctx, short, Math.round(w / 2 - tw / 2), Math.round(h * .5 + 3), { size: 10, color: '#f8f7f2' });
    }
    ctx.restore();
  }
  // A small tile of grass blades, laid over turf so it is not a flat colour.
  let grassTile = null;
  const grassPatterns = new WeakMap();
  function grassPattern(ctx) {
    if (typeof document === 'undefined' || !ctx.createPattern) return null;
    if (!grassTile) {
      grassTile = document.createElement('canvas'); grassTile.width = grassTile.height = 64;
      const g = grassTile.getContext('2d');
      let seed = 9; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      for (let i = 0; i < 150; i++) { g.fillStyle = r() < .55 ? '#00000016' : '#ffffff12'; g.fillRect(Math.floor(r() * 64), Math.floor(r() * 64), r() < .7 ? 2 : 1, 1); }
      for (let i = 0; i < 10; i++) { g.fillStyle = '#ffffff1a'; g.fillRect(Math.floor(r() * 64), Math.floor(r() * 63), 1, 2); }
    }
    if (!grassPatterns.has(ctx)) grassPatterns.set(ctx, ctx.createPattern(grassTile, 'repeat'));
    return grassPatterns.get(ctx);
  }
  function grain(ctx, x, y, w, h, shift = 0) {
    const p = grassPattern(ctx);
    if (!p) return;
    const off = ((shift % 64) + 64) % 64;
    ctx.save(); ctx.translate(0, off); ctx.fillStyle = p; ctx.fillRect(x, y - off, w, h); ctx.restore();
  }
  function turf(ctx, x, y, w, h, stripe = 32, a = '#5a8a4e', b = '#527f47') {
    ctx.fillStyle = a; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = b;
    for (let i = 0; i * stripe < w; i += 2) ctx.fillRect(x + i * stripe, y, stripe, h);
    grain(ctx, x, y, w, h);
  }
  function hturf(ctx, x, y, w, h, stripe = 28, offset = 0, a = '#5a8a4e', b = '#527f47') {
    ctx.fillStyle = a; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = b;
    const start = ((offset % (stripe * 2)) + stripe * 2) % (stripe * 2) - stripe * 2;
    for (let yy = start; yy < h; yy += stripe * 2) {
      const height = Math.min(stripe, h - Math.max(0, yy), yy + stripe);
      if (height > 0) ctx.fillRect(x, y + Math.max(0, yy), w, height);
    }
    grain(ctx, x, y, w, h, offset);
  }
  // Shop item icons, drawn into a box of size s×s at (x, y).
  function icon(ctx, item, x, y, s = 32) {
    const k = s / 16, r = grid(ctx, x, y, k);
    const c = item.color || '#7a7f86', d = darker(c, .75);
    const kind = item.kind, slot = item.slot;
    if (kind === 'boots') { const b = BOOTS[item.boots]; r(2, 8, 11, 3, b); r(2, 6, 5, 2, b); r(11, 10, 3, 1, b); r(2, 11, 12, 1, darker(b, .6)); for (let i = 0; i < 4; i++) r(3 + i * 3, 12, 1, 1, '#9aa092'); r(4, 8, 6, 1, b === '#f4f2e8' ? '#252921' : '#f4f2e8'); return; }
    if (kind === 'wear' && slot === 'top') {
      r(4, 3, 8, 11, c); r(1, 4, 3, 5, c); r(12, 4, 3, 5, c); r(6, 3, 4, 1, d);
      const longSleeve = !['tee', 'polo'].includes(item.look);
      if (longSleeve) { r(1, 9, 3, 4, c); r(12, 9, 3, 4, c); }
      if (item.look === 'hoodie') { r(5, 1, 6, 3, d); r(7, 5, 1, 3, '#f4f2e8'); r(5, 10, 6, 3, d); }
      if (item.look === 'shirt' || item.look === 'polo') { r(6, 3, 1, 2, '#f4f2e8'); r(9, 3, 1, 2, '#f4f2e8'); r(8, 4, 1, 9, d); }
      if (item.look === 'track') { r(8, 3, 1, 11, '#f4f2e8'); r(1, 5, 1, 8, '#f4f2e8'); r(14, 5, 1, 8, '#f4f2e8'); }
      if (item.look === 'jacket') { r(7, 3, 2, 11, '#f4f2e8'); r(6, 3, 1, 11, d); r(9, 3, 1, 11, d); }
      if (item.look === 'suit') { r(7, 3, 2, 8, '#f8f7f2'); r(7, 4, 2, 5, '#7a1f2b'); r(6, 3, 1, 11, d); r(9, 3, 1, 11, d); }
      return;
    }
    if (kind === 'wear' && slot === 'bottom') {
      if (item.look === 'shorts') { r(4, 4, 8, 6, c); r(4, 4, 8, 1, d); r(8, 6, 1, 4, d); }
      else { r(4, 2, 8, 2, c); r(4, 4, 3, 11, c); r(9, 4, 3, 11, c); r(4, 2, 8, 1, d); r(7, 4, 2, 3, c); if (item.look === 'jeans') r(5, 4, 1, 1, '#d9a441'); if (item.look === 'chinos') { r(4, 8, 3, 1, d); r(9, 8, 3, 1, d); } }
      return;
    }
    if (kind === 'wear' && slot === 'shoes') { r(1, 9, 13, 3, c); r(2, 7, 6, 2, c); r(1, 12, 14, 2, item.look === 'shoe' && c === '#252921' ? '#454b3e' : '#f4f2e8'); r(3, 8, 4, 1, d); return; }
    if (kind === 'wear' && slot === 'hat') {
      if (item.look === 'cap') { r(3, 5, 9, 5, c); r(3, 10, 12, 2, d); r(7, 4, 2, 1, d); }
      else if (item.look === 'beanie') { r(3, 5, 10, 6, c); r(3, 10, 10, 2, d); r(7, 3, 2, 2, c); }
      else if (item.look === 'bucket') { r(4, 4, 8, 5, c); r(2, 9, 12, 2, d); }
      else { r(4, 3, 8, 6, c); r(4, 7, 8, 1, '#252921'); r(1, 9, 14, 2, d); }
      return;
    }
    if (kind === 'wear' && slot === 'glasses') { const lens = item.look === 'shades' ? '#252921' : '#cfe0ea'; r(1, 6, 6, 4, c); r(9, 6, 6, 4, c); r(2, 7, 4, 2, lens); r(10, 7, 4, 2, lens); r(7, 7, 2, 1, c); return; }
    if (kind === 'wear' && slot === 'watch') { r(6, 1, 4, 4, d); r(6, 11, 4, 4, d); r(4, 4, 8, 8, c); r(5, 5, 6, 6, '#f4f2e8'); r(8, 6, 1, 3, '#252921'); r(8, 8, 2, 1, '#252921'); return; }
    if (kind === 'wear' && slot === 'chain') { for (let i = 0; i < 10; i++) { const a = Math.PI * (i / 9); r(Math.round(8 + Math.cos(a) * 6) - 1, Math.round(4 + Math.sin(a) * 7), 2, 2, c); } if (item.id === 'pendant-ball') { r(6, 11, 4, 4, '#f4f2e8'); r(7, 12, 2, 2, '#252921'); } return; }
    if (kind === 'phone') { const f = item.phone === 'ultra' ? '#7a6a4a' : item.phone === 'pro' ? '#5a6670' : '#252921'; r(4, 1, 8, 14, f); r(5, 2, 6, 11, '#8fc1e3'); r(5, 2, 6, 3, '#cfe0ea'); r(7, 14, 2, 1, '#9aa092'); return; }
    if (kind === 'car') { ctx.save(); ctx.translate(x + s / 2, y + s / 2); ctx.scale(s / 34, s / 34); car(ctx, 0, 0, item.color, 'right', item.body); ctx.restore(); return; }
    if (kind === 'home') { const wall = ['#efe4cf', '#d9c3a0', '#cfd6dc', '#f0d9a8', '#f3efe4'][item.tier] || '#efe4cf'; r(2, 7, 12, 8, wall); r(1, 6, 14, 1, '#8f4f44'); r(3, 4, 10, 2, '#8f4f44'); r(5, 2, 6, 2, '#8f4f44'); r(7, 11, 2, 4, '#5c3d2a'); r(3, 9, 2, 2, '#6f8fa8'); r(11, 9, 2, 2, '#6f8fa8'); if (item.tier >= 3) { r(1, 3, 2, 4, '#9aa7b0'); } if (item.tier >= 4) r(0, 14, 16, 2, '#5a9cc2'); return; }
    if (kind === 'look') { r(3, 2, 2, 7, '#b9bcc2'); r(11, 2, 2, 7, '#b9bcc2'); r(4, 8, 8, 1, '#b9bcc2'); r(2, 10, 4, 4, '#252921'); r(10, 10, 4, 4, '#252921'); r(3, 11, 2, 2, '#f4f2e8'); r(11, 11, 2, 2, '#f4f2e8'); if (item.field === 'hairColor') r(6, 1, 4, 5, HAIR[item.value]); return; }
    if (kind === 'use') {
      const id = item.id || '';
      if (/espresso|flat|water|juice|cola|coconut|isotonic|protein|smoothie/.test(id)) { r(4, 4, 8, 10, id === 'cola' ? '#7a2f24' : id === 'juice' ? '#e07b39' : /smooth|coconut/.test(id) ? '#7a9a6a' : id === 'protein' ? '#d9c3a0' : '#cfe0ea'); r(4, 3, 8, 1, '#f4f2e8'); r(5, 14, 6, 1, darker('#cfe0ea', .7)); if (/espresso|flat/.test(id)) { r(4, 4, 8, 10, '#f4f2e8'); r(5, 5, 6, 2, '#7a5236'); r(12, 7, 2, 3, '#f4f2e8'); } return; }
      if (/massage|ice|physio|psych|hyperbaric|recovery|gel/.test(id)) { r(6, 2, 4, 12, '#b8483a'); r(2, 6, 12, 4, '#b8483a'); r(7, 3, 2, 10, '#f4f2e8'); r(3, 7, 10, 2, '#f4f2e8'); return; }
      r(1, 9, 14, 4, '#f4f2e8'); r(2, 13, 12, 1, '#cfc8b8'); const food = ['#c9764e', '#d9a441', '#7a9a6a', '#b8483a', '#e8c44a'][(id.length + (item.price || 0)) % 5]; r(4, 6, 8, 4, food); r(5, 5, 6, 1, darker(food, .85)); r(6, 7, 2, 1, '#f4f2e8'); return;
    }
    // Gear: a generic product box tinted by name.
    const tint = ['#2f5f8a', '#b8483a', '#3c7a4a', '#5b3a6e', '#d9a441', '#3f454f'][(item.name || '').length % 6];
    r(2, 3, 12, 11, tint); r(2, 3, 12, 2, darker(tint, .7)); r(4, 7, 8, 4, '#f4f2e8'); r(5, 8, 6, 2, darker(tint, .9));
    if (item.style >= 4) { r(12, 1, 2, 2, '#f2c94c'); r(13, 0, 1, 1, '#f2c94c'); }
  }
  return { walker, car, grid, C, SKIN, HAIR, BOOTS, HAIR_NAMES, BEARD_NAMES, darker, portrait, runner, dot, ball, keeper, flag, badge, turf, hturf, icon };
})();
