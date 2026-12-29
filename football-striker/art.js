/* Original pixel art for Football Striker, drawn with canvas rectangles. */
const StrikerArt = (() => {
  const SKIN = ['#f2d3b8', '#e2b48c', '#c99368', '#a86f47', '#7d4f31', '#55331f'];
  const SKIN_DARK = ['#dcb595', '#c99a72', '#ad7a52', '#8c5836', '#653d24', '#3f2516'];
  const HAIR = ['#2a1e17', '#5a3a22', '#9c6b3a', '#d8b360', '#b35a32', '#d9d5c8', '#3f6fb8', '#d97aa8'];
  // 0–9 are sold at Pro Sport; 10–14 are the legends' signature boots (D43).
  const BOOTS = ['#252921', '#f4f2e8', '#e07b39', '#4a8bc2', '#b9d24a', '#d94f8a', '#b9bcc2', '#7a4ad9', '#2fb38a', '#f2c94c', '#f0a830', '#cf3f36', '#2fc4b4', '#3a5ba0', '#9a7bd0'];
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
  // Blends two #rrggbb colours: t = 0 gives a, t = 1 gives b.
  const mix = (a, b, t) => {
    const n = parseInt(a.slice(1, 7), 16), m = parseInt(b.slice(1, 7), 16);
    const f = sh => Math.round(((n >> sh) & 255) * (1 - t) + ((m >> sh) & 255) * t).toString(16).padStart(2, '0');
    return '#' + f(16) + f(8) + f(0);
  };
  function grid(ctx, x, y, p) {
    return (cx, cy, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x + cx * p), Math.round(y + cy * p), Math.ceil(w * p), Math.ceil(h * p)); };
  }
  // Head and shoulders: a 32×36 painting with light from the upper left, cached per look and drawn at 16p × 18p.
  const portraitCache = new Map();
  function portrait(ctx, x, y, p, look, kit, acc = {}, nation = ['#f4f2e8', '#b8483a'], outfit = null) {
    if (typeof document === 'undefined') return;
    const key = JSON.stringify([look, kit, acc, nation, outfit]);
    let img = portraitCache.get(key);
    if (!img) {
      if (portraitCache.size > 300) portraitCache.clear();
      img = paintPortrait(look, kit, acc, nation, outfit);
      portraitCache.set(key, img);
    }
    const k = p / 2;
    ctx.save(); ctx.imageSmoothingEnabled = k < 1;
    ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(32 * k), Math.round(36 * k));
    ctx.restore();
  }
  const rgbOf = hex => { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const ramp = c => [darker(c, .6), darker(c, .8), c, mix(c, '#ffffff', .2)];
  const inPoly = (pts, x, y) => { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; };
  const inEll = (cx, cy, rx, ry, x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const noise = (x, y) => (((x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995) >>> 0) % 97 / 97;
  // Light from the upper left and the front: returns -1..1 for a surface normal (nx, ny).
  const lightAt = (nx, ny) => { const q = Math.min(1, nx * nx + ny * ny); const nz = Math.sqrt(1 - q); return -.4 * nx - .35 * ny + .85 * nz; };
  const pickTone = (t, v) => v > .965 ? t[3] : v > .5 ? t[2] : v > .14 ? t[1] : t[0];
  function paintPortrait(look, kit, acc, nation, outfit) {
    const W = 32, HT = 36, cv = document.createElement('canvas'); cv.width = W; cv.height = HT;
    const g = cv.getContext('2d'), im = g.createImageData(W, HT), d = im.data;
    const set = (x, y, hex, a = 1) => {
      if (!hex || x < 0 || y < 0 || x >= W || y >= HT) return;
      const [R, G, B] = rgbOf(hex), i = (y * W + x) * 4;
      if (a >= 1 || !d[i + 3]) { d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = Math.round(255 * Math.min(1, a)); return; }
      d[i] = d[i] + (R - d[i]) * a; d[i + 1] = d[i + 1] + (G - d[i + 1]) * a; d[i + 2] = d[i + 2] + (B - d[i + 2]) * a;
    };
    const has = (x, y) => x >= 0 && y >= 0 && x < W && y < HT && d[(y * W + x) * 4 + 3] > 0;
    const each = (x0, y0, x1, y1, fn) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(HT - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) { const c = fn(x, y, x + .5, y + .5); if (c) set(x, y, c); } };
    const hc = (HAIR[look.hairColor] || HAIR[0]).slice(0, 7), skin = SKIN[look.skin] || SKIN[1], skinD = SKIN_DARK[look.skin] || SKIN_DARK[1];
    const ST = [darker(skinD, .8), skinD, skin, mix(skin, '#ffffff', .15)], HTn = [darker(hc, .55), darker(hc, .75), hc, mix(hc, '#ffffff', .28)];
    const top = outfit && outfit.top, shirt = top ? top.color : kit[0], SH = ramp(shirt), trim = top ? (top.trim || darker(shirt, .7)) : kit[1];
    const hat = outfit && outfit.hat, style = look.hair | 0, kid = !!look.kid;
    const headN = (fx, fy) => lightAt((fx - 16) / 7.8, (fy - 14.5) / 11.2);
    const isFace = (fx, fy) => inEll(16, 13.6, 7.4, 8.6, fx, fy) || inPoly(JAW, fx, fy);
    const JAW = kid ? [[9, 14], [23, 14], [22.6, 19.5], [20, 23], [17.5, 24.4], [14.5, 24.4], [12, 23], [9.4, 19.5]]
      : [[9.1, 14], [22.9, 14], [22.4, 19.6], [19.8, 23.4], [17.6, 25.1], [14.4, 25.1], [12.2, 23.4], [9.6, 19.6]];
    const hairTone = (x, y, fx, fy, cx = 16, cy = 11, rx = 9, ry = 9.5) => {
      let v = lightAt((fx - cx) / rx, (fy - cy) / ry);
      if (noise(x, y) < .22) v -= .35; else if (noise(x + 7, y) < .08) v += .3;
      return pickTone(HTn, v);
    };
    // 1. Hair that falls behind the head (long hair, twists)
    if (!hat || style === 3 || style === 8) {
      if (style === 3) each(6, 13, 26, 33, (x, y, fx, fy) => (fx > 6.5 && fx < 25.5 && fy < 32 - Math.abs(fx - 16) * .25) ? pickTone(HTn, .3 - (fx - 16) * .04 + (x % 3 === 0 ? -.3 : 0)) : null);
      if (style === 8) each(7, 13, 25, 28, (x, y, fx, fy) => (fx > 7.5 && fx < 24.5 && fy < 27.5 - Math.abs(fx - 16) * .3) ? ((x + (y >> 1)) % 2 ? HTn[1] : HTn[0]) : null);
    }
    if (style === 2 && !hat) each(5, 6, 27, 21, (x, y, fx, fy) => inEll(16, 12.5, 10.6, 8.8, fx, fy) ? hairTone(x, y, fx, fy, 16, 11, 11, 9) : null);
    // 2. Shoulders and torso
    const shoulders = (fx, fy) => fy > 27 && (inPoly([[10.5, 27.2], [21.5, 27.2], [29, 30.5], [32, 32], [32, 36], [0, 36], [0, 32], [3, 30.5]], fx, fy) || inEll(5, 33, 5.8, 3.6, fx, fy) || inEll(27, 33, 5.8, 3.6, fx, fy));
    each(0, 27, 31, 35, (x, y, fx, fy) => {
      if (!shoulders(fx, fy)) return null;
      let v = .7 + (fy < 31.5 ? .1 : 0) - Math.max(0, fx - 21) * .055 - Math.max(0, fx - 28) * .08;
      if (inEll(5.5, 31.4, 4.6, 1.9, fx, fy)) v += .4;
      if (fy > 33.5 && fx > 18) v -= .1;
      return pickTone(SH, v);
    });
    // 3. Neck, with the jaw's shadow on it
    const neckW = kid ? 3.4 : 4.3;
    each(11, 20, 21, 31, (x, y, fx, fy) => {
      if (Math.abs(fx - 16) > neckW + (fy > 27 ? (fy - 27) * .9 : 0) || fy > 31) return null;
      const t = fx < 13.5 ? 2 : fx > 18.5 ? 0 : 1;
      return ST[Math.max(0, t - (fy < 25.5 ? 1 : 0))];
    });
    // Collar or neckline over the neck base
    const neckline = (fx, fy) => fy > 26.5 && fy < 31.5 && Math.abs(fx - 16) < (31.5 - fy) * .9 + .5;
    // A kit, or a street-wear jersey (D43): a collar in the trim, a badge, and the jersey's pattern.
    if (!top || top.look === 'jersey') {
      each(9, 26, 23, 32, (x, y, fx, fy) => {
        const inV = Math.abs(fx - 16) < (31 - fy) * .85, band = Math.abs(fx - 16) < (31 - fy) * .85 + 1.4;
        if (fy < 27 || fy > 31.5) return null;
        if (inV) return null;
        return band && shoulders(fx, fy) ? (fx > 16 ? darker(trim, .85) : trim) : null;
      });
      // Badge on the chest and the kit maker's mark
      each(21, 31, 24, 34, (x, y) => (x >= 21 && x <= 23 && y >= 31 && y <= 33 && !(y === 33 && x !== 22)) ? (x === 21 && y === 31 ? mix(trim, '#ffffff', .3) : trim) : null);
      set(9, 31, mix(trim, shirt, .3)); set(10, 31, mix(trim, shirt, .3));
      const tr = (fx) => fx > 18 ? darker(trim, .85) : trim;
      if (top && top.pattern === 'stripes') each(2, 31, 30, 35, (x, y, fx, fy) => shoulders(fx, fy) && x % 4 === 1 ? tr(fx) : null);
      if (top && top.pattern === 'sash') each(0, 28, 31, 35, (x, y, fx, fy) => shoulders(fx, fy) && Math.abs((fy - 28.5) - (fx - 5) * .45) < 1.1 ? tr(fx) : null);
    } else paintTop(set, each, top, SH, shirt, neckline);
    if (outfit && outfit.chain) for (let x = 11; x <= 21; x++) { const yy = Math.round(28.6 + ((x - 16) / 5.5) ** 2 * 1.6); set(x, yy, x % 2 ? outfit.chain.color : darker(outfit.chain.color, .75)); }
    if (acc.snood) each(10, 22, 22, 30, (x, y, fx, fy) => Math.abs(fx - 16) < 5.4 && fy > 23 && fy < 30 ? (fx > 18 ? '#161a15' : fy < 25 ? '#3a4036' : INK) : null);
    if (acc.captainArmband) each(0, 31, 4, 35, (x, y) => (y >= 31 && y <= 33 && x <= 3) ? (y === 31 ? '#f09a5a' : '#e07b39') : null);
    // 4. Ears and head
    for (const [ex, lit] of [[8.9, true], [23.1, false]]) each(ex - 2, 12, ex + 2, 19, (x, y, fx, fy) => inEll(ex, 15.6, 1.8, 2.9, fx, fy) ? (Math.abs(fx - ex) < .9 && fy > 14.5 && fy < 17 ? ST[lit ? 1 : 0] : ST[lit ? 2 : 1]) : null);
    each(8, 4, 24, 26, (x, y, fx, fy) => isFace(fx, fy) ? pickTone(ST, headN(fx, fy)) : null);
    // 5. Face: brows, eyes, nose, mouth
    const blue = look.skin <= 1 && [3, 4, 5].includes(look.hairColor) && !kid;
    const iris = blue ? '#4f7396' : look.skin <= 2 ? '#5a3d28' : '#3b2618';
    const lash = mix('#20180f', skin, .15), white = mix('#efece2', skin, .12);
    const brow = mix(darker(hc, .72), skin, look.hairColor >= 3 ? .35 : .15);
    const browY = 12;
    for (const [x0, dir] of [[10, 1], [18, -1]]) {
      // brow: a slight arch, heavier at the inner end
      for (let i = 0; i < 4; i++) set(x0 + i, browY + (i === (dir > 0 ? 0 : 3) ? 1 : 0), brow);
      // eye: lid line, white, iris, pupil and a catch light (both eyes look the same way)
      const outer = dir > 0 ? x0 : x0 + 3;
      for (let i = 0; i < 4; i++) set(x0 + i, 14, x0 + i === outer ? ST[1] : lash);
      set(x0, 15, white); set(x0 + 3, 15, white); set(outer, 15, mix(white, ST[1], .45));
      set(x0 + 1, 15, mix(iris, '#ffffff', .22)); set(x0 + 2, 15, '#141210');
      for (let i = 0; i < 4; i++) set(x0 + i, 16, ST[1], .3);
    }
    // nose: lit left side, shadowed right side, nostrils
    set(17, 16, ST[1]); set(17, 17, ST[1]); set(17, 18, ST[1]); set(16, 17, ST[3]);
    set(15, 19, ST[1]); set(16, 19, ST[2]); set(17, 19, ST[0]); set(18, 19, ST[1]);
    set(15, 20, ST[1], .5); set(16, 20, ST[1]); set(17, 20, ST[1], .6);
    // mouth
    const lipD = mix(darker(skin, .55), '#7a2f28', .3), lipM = mix(darker(skin, .85), '#b4645a', .3);
    for (let x = 14; x <= 18; x++) set(x, 21, x === 14 || x === 18 ? ST[1] : lipM);
    for (let x = 14; x <= 18; x++) set(x, 22, x === 14 || x === 18 ? ST[1] : lipD);
    for (let x = 15; x <= 17; x++) set(x, 23, x === 15 ? mix(lipM, '#ffffff', .15) : lipM);
    set(16, 24, ST[1], .45);
    // cheekbone and jaw definition
    if (!kid) { set(21, 18, ST[1], .6); set(21, 19, ST[1], .6); set(10, 18, ST[1], .3); }
    // 6. Beard
    const beard = kid ? 0 : look.beard | 0;
    if (beard === 1) each(9, 18, 23, 26, (x, y, fx, fy) => isFace(fx, fy) && (fy > 19.5 || (fy > 18 && (fx < 11 || fx > 21))) && !(y >= 21 && y <= 23 && x >= 14 && x <= 18) && (x + y) % 2 === 0 ? mix(pickTone(ST, headN(fx, fy)), darker(hc, .6), .45) : null);
    if (beard === 2) {
      each(8, 15, 24, 27, (x, y, fx, fy) => {
        const inB = (isFace(fx, fy) || inPoly([[11, 22], [21, 22], [19, 26.8], [13, 26.8]], fx, fy)) && (fy > 19.2 || ((fx < 10.6 || fx > 21.4) && fy > 15));
        if (!inB || (y >= 21 && y <= 22 && x >= 15 && x <= 17)) return null;
        return hairTone(x, y, fx, fy, 16, 20, 8, 7);
      });
      set(15, 22, lipD); set(16, 22, lipD); set(17, 22, lipD); set(16, 23, lipM);
    }
    if (beard === 3) {
      each(12, 19, 20, 27, (x, y, fx, fy) => {
        const inB = (y === 20 && x >= 13 && x <= 19) || ((x === 13 || x === 19) && y >= 21 && y <= 23) || (inEll(16, 25, 3.2, 2.4, fx, fy) && y >= 24);
        return inB ? hairTone(x, y, fx, fy, 16, 22, 5, 5) : null;
      });
    }
    if (beard === 4) for (let x = 13; x <= 19; x++) { set(x, 20, x === 13 || x === 19 ? HTn[1] : (x % 2 ? HTn[2] : HTn[1])); if (x === 13 || x === 19) set(x, 21, HTn[1]); }
    // 7. Hair on top of the head
    const under = hat ? 10.5 : 0;
    const hairPx = (test, cx, cy, rx, ry) => each(4, 0, 28, 31, (x, y, fx, fy) => fy > under && test(fx, fy, x, y) ? hairTone(x, y, fx, fy, cx, cy, rx, ry) : null);
    const cap = (fx, fy, hl, side = 15) => inEll(16, 13.2, 8.2, 9.3, fx, fy) && (fy < hl(fx) || (Math.abs(fx - 16) > 6.3 && fy < side));
    if (style === 0) each(7, 3, 25, 16, (x, y, fx, fy) => fy > under && inEll(16, 13.4, 7.8, 9, fx, fy) && (fy < 9.8 || (Math.abs(fx - 16) > 6 && fy < 13)) ? mix(pickTone(ST, headN(fx, fy)), darker(hc, .7), (x + y) % 2 ? .62 : .45) : null);
    if (style === 1) hairPx((fx, fy) => cap(fx, fy, fx => 9.6 + Math.max(0, Math.abs(fx - 16) - 4) * .35 + (fx > 10.5 && fx < 15 ? 1.1 : 0), 14.6));
    if (style === 2) hairPx((fx, fy) => (inEll(16, 12, 10.4, 8.4, fx, fy) && fy < 11.4 + (fx > 10 && fx < 22 ? (noise(Math.floor(fx), 3) > .5 ? 1 : 0) : 6)), 16, 10, 11, 9);
    if (style === 3) {
      hairPx((fx, fy) => cap(fx, fy, () => 9.5, 9.5), 16, 11, 9, 9.5);
      hairPx((fx, fy) => (fx > 7 && fx < 10.6 && fy > 9 && fy < 29 - (10.6 - fx)) || (fx > 21.4 && fx < 25 && fy > 9 && fy < 29 - (fx - 21.4)), 16, 16, 10, 14);
      each(15, 4, 16, 10, (x, y) => y >= 5 && y <= 8 && x === 16 ? HTn[0] : null);
    }
    if (style === 4) {
      each(7, 3, 25, 16, (x, y, fx, fy) => fy > under && inEll(16, 13.4, 7.8, 9, fx, fy) && fy < 12 && Math.abs(fx - 16) > 2.4 ? mix(pickTone(ST, headN(fx, fy)), darker(hc, .7), (x + y) % 2 ? .5 : .32) : null);
      hairPx((fx, fy) => Math.abs(fx - 16) < 2.6 && fy > 1 + Math.abs(Math.sin(fx * 2.2)) * 1.5 && fy < 11.5, 15, 6, 3, 6);
    }
    if (style === 5 && !hat) { set(12, 7, mix(ST[3], '#ffffff', .35)); set(13, 7, ST[3]); set(12, 8, ST[3]); }
    if (style === 6) { hairPx((fx, fy) => cap(fx, fy, fx => 9.4 + Math.max(0, Math.abs(fx - 16) - 5) * .3, 13), 16, 11, 9, 9.5); if (!hat) hairPx((fx, fy) => inEll(16, 3.6, 3.4, 2.9, fx, fy), 15, 2.5, 3.5, 3.5); if (!hat) for (let x = 14; x <= 18; x++) set(x, 6, darker(hc, .5)); }
    if (style === 7) {
      hairPx((fx, fy) => cap(fx, fy, () => 8.8, 8.8), 16, 10, 9, 9);
      each(7, 7, 25, 15, (x, y, fx, fy) => fy > Math.max(8.8, under) && fy < 14 && inEll(16, 13.2, 8, 9.2, fx, fy) && Math.abs(fx - 16) > 5.2 ? mix(pickTone(ST, headN(fx, fy)), darker(hc, .7), Math.max(.15, .75 - (fy - 8.8) * .12) * ((x + y) % 2 ? 1 : .75)) : null);
    }
    if (style === 8) {
      hairPx((fx, fy) => cap(fx, fy, () => 10, 10), 16, 10, 9, 9);
      each(7, 9, 25, 25, (x, y, fx, fy) => {
        if (fy <= under) return null;
        const col = Math.floor((fx - 7) / 2), len = (fx < 10.5 || fx > 21.5) ? 23 : 12 + (col % 2);
        if (fy < 9.5 || fy > len || (x % 2 === 0 && fx > 10.5 && fx < 21.5)) return null;
        return (y + col) % 3 === 0 ? HTn[3] : (y + col) % 3 === 1 ? HTn[2] : HTn[1];
      });
    }
    if (style === 9) {
      hairPx((fx, fy) => cap(fx, fy, () => 9.6, 12), 16, 10, 9, 9);
      if (!hat) hairPx((fx, fy) => inEll(17.5, 6.2, 6.6, 3.6, fx, fy) || inEll(14, 7, 5, 2.8, fx, fy), 16, 6, 7, 4);
    }
    // 8. Hats and glasses
    if (hat) paintHat(set, each, hat, ST, isFace, headN);
    if (acc.headband && !hat) each(8, 8, 24, 11, (x, y, fx, fy) => (y === 9 || y === 10) && (isFace(fx, fy) || has(x, y)) && fx > 8 && fx < 24 ? (y === 9 ? '#fbfaf4' : '#d8d6cc') : null);
    if (acc.hairband && !hat) each(8, 6, 24, 8, (x, y, fx, fy) => y === 7 && fx > 8.4 && fx < 23.6 ? (x < 16 ? '#f09a5a' : '#e07b39') : null);
    const gl = outfit && outfit.glasses;
    if (gl) {
      const frame = gl.look === 'shades' ? (gl.color === '#d9a441' ? gl.color : '#1c1f22') : gl.color;
      for (const x0 of [9, 18]) for (let y = 13; y <= 16; y++) for (let x = x0; x <= x0 + 4; x++) {
        const edge = y === 13 || y === 16 || x === x0 || x === x0 + 4;
        if (gl.look === 'shades') set(x, y, edge ? frame : (x === x0 + 1 && y === 14 ? '#6a7480' : '#22272c'));
        else if (edge) set(x, y, frame); else set(x, y, '#ffffff', .15);
      }
      set(14, 14, frame); set(15, 14, frame); set(16, 14, frame); set(17, 14, frame); set(8, 14, frame); set(23, 14, frame);
    }
    g.putImageData(im, 0, 0);
    return cv;
  }
  function paintTop(set, each, top, SH, shirt, neckline) {
    const lk = top.look, white = '#f1efe6', d = SH[1], dd = SH[0];
    if (lk === 'tee') each(10, 26, 22, 31, (x, y, fx, fy) => Math.abs(fx - 16) < 5.4 && Math.abs(fx - 16) > 3.6 - (fy - 27) * .6 && fy > 26.6 && fy < 29.5 ? d : null);
    if (lk === 'polo') {
      each(9, 25, 23, 30, (x, y, fx, fy) => (inPoly([[11, 26], [15.6, 27.5], [13.5, 30], [10.2, 28.5]], fx, fy) || inPoly([[21, 26], [16.4, 27.5], [18.5, 30], [21.8, 28.5]], fx, fy)) ? (fx < 16 ? SH[3] : SH[2]) : null);
      each(15, 28, 17, 33, (x, y) => x === 16 && y >= 28 && y <= 32 ? (y === 29 || y === 31 ? white : d) : null);
    }
    if (lk === 'hoodie') {
      each(8, 23, 24, 30, (x, y, fx, fy) => fy > 24 && fy < 30 && Math.abs(fx - 16) < 7.5 && Math.abs(fx - 16) > 4.6 + (fy - 24) * .1 ? (fx < 16 ? SH[2] : d) : null);
      each(8, 27, 24, 31, (x, y, fx, fy) => fy > 27.5 && fy < 30.5 && Math.abs(fx - 16) < 7 && Math.abs(fx - 16) > 3 ? dd : null);
      for (let y = 30; y <= 34; y++) { set(14, y, white); set(18, y, y < 34 ? white : null); }
    }
    if (lk === 'shirt') {
      each(9, 25, 23, 30, (x, y, fx, fy) => (inPoly([[11.4, 26.2], [15.8, 28.4], [13.2, 30.4]], fx, fy) || inPoly([[20.6, 26.2], [16.2, 28.4], [18.8, 30.4]], fx, fy)) ? (fx < 16 ? SH[3] : SH[2]) : null);
      for (let y = 29; y <= 35; y++) set(16, y, y % 2 ? d : mix(shirt, '#ffffff', .5));
    }
    if (lk === 'track') {
      each(10, 24, 22, 29, (x, y, fx, fy) => fy > 24.5 && fy < 28.6 && Math.abs(fx - 16) < 5.6 && Math.abs(fx - 16) > 3.8 - (fy > 27 ? 2 : 0) ? (fx < 16 ? SH[2] : d) : null);
      for (let y = 27; y <= 35; y++) set(16, y, white);
      each(0, 29, 31, 35, (x, y, fx, fy) => (Math.abs(fy - (30 + fx * .55)) < .6 && fx < 9) || (Math.abs(fy - (30 + (32 - fx) * .55)) < .6 && fx > 23) ? white : null);
    }
    if (lk === 'jacket') {
      each(11, 26, 21, 35, (x, y, fx, fy) => Math.abs(fx - 16) < 1.5 + (fy - 27) * .45 && fy > 27 ? white : null);
      each(9, 26, 23, 35, (x, y, fx, fy) => { const w = 1.5 + (fy - 27) * .45; return fy > 27 && Math.abs(fx - 16) >= w && Math.abs(fx - 16) < w + 1.4 ? (fx < 16 ? SH[3] : dd) : null; });
    }
    if (lk === 'suit') {
      each(11, 26, 21, 35, (x, y, fx, fy) => Math.abs(fx - 16) < 1.2 + (fy - 27) * .5 && fy > 26.8 ? white : null);
      each(14, 27, 18, 35, (x, y, fx, fy) => (fy > 27.5 && fy < 29.5 && Math.abs(fx - 16) < 1.6) || (fy >= 29.5 && Math.abs(fx - 16) < .8 + (fy - 29.5) * .12) ? (fx < 16 ? '#8e2a36' : '#6a1a24') : null);
      each(8, 26, 24, 35, (x, y, fx, fy) => { const w = 1.2 + (fy - 27) * .5; return fy > 27 && Math.abs(fx - 16) >= w && Math.abs(fx - 16) < w + 1.6 ? (fx < 16 ? SH[3] : dd) : null; });
    }
    void neckline;
  }
  function paintHat(set, each, hat, ST, isFace, headN) {
    const T = ramp(hat.color), lk = hat.look;
    const shade = (fx, fy, cx, cy, rx, ry) => pickTone(T, lightAt((fx - cx) / rx, (fy - cy) / ry));
    if (lk === 'cap') {
      each(6, 2, 26, 12, (x, y, fx, fy) => inEll(16, 10.6, 8.8, 7.6, fx, fy) && fy < 10.8 ? shade(fx, fy, 15, 7, 9, 7) : null);
      each(5, 9, 27, 13, (x, y, fx, fy) => inPoly([[7.4, 10], [24.6, 10], [26.2, 12.6], [5.8, 12.6]], fx, fy) ? (fy < 11.2 ? T[1] : T[2]) : null);
      each(8, 12, 24, 14, (x, y, fx, fy) => y === 13 && isFace(fx, fy) ? ST[1] : null);
      set(16, 3, T[0]);
    }
    if (lk === 'beanie') {
      each(6, 1, 26, 12, (x, y, fx, fy) => inEll(16, 11, 9, 8.4, fx, fy) && fy < 11.6 ? (fy > 8.5 ? (x % 2 ? T[1] : T[2]) : shade(fx, fy, 15, 7, 9, 7)) : null);
      each(14, 0, 18, 3, (x, y, fx, fy) => inEll(16, 2, 2, 1.6, fx, fy) ? T[3] : null);
    }
    if (lk === 'bucket') {
      each(8, 2, 24, 11, (x, y, fx, fy) => inEll(16, 9, 7.8, 6.6, fx, fy) && fy < 10 ? shade(fx, fy, 15, 6, 8, 6) : null);
      each(4, 9, 28, 14, (x, y, fx, fy) => inPoly([[8.2, 9.4], [23.8, 9.4], [27.4, 13.2], [4.6, 13.2]], fx, fy) ? (fy < 11 ? T[1] : T[2]) : null);
    }
    if (lk === 'fedora') {
      each(9, 1, 23, 10, (x, y, fx, fy) => inPoly([[9.6, 9.6], [22.4, 9.6], [21.4, 2.6], [16, 4.2], [10.6, 2.6]], fx, fy) ? (fy > 7.4 ? '#1d201b' : shade(fx, fy, 14, 4, 8, 6)) : null);
      each(3, 8, 29, 12, (x, y, fx, fy) => inEll(16, 10.2, 13.2, 1.9, fx, fy) ? (fy < 10 ? T[2] : T[1]) : null);
    }
    void headN;
  }
  // Side-on player about 22p pixels tall, feet at (x, y), facing dir (1 right, -1 left).
  // A jointed figure painted at screen resolution: frame 0–3 runs through the stride (fractions give
  // in-between poses), frame -1 stands still. Each pose is painted once and cached.
  const runnerCache = new Map();
  function runner(ctx, x, y, p, look, kit, acc = {}, frame = 0, dir = 1, nation = ['#f4f2e8', '#b8483a'], alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = '#00000028'; ctx.beginPath(); ctx.ellipse(0, 0, 6 * p, 1.5 * p, 0, 0, Math.PI * 2); ctx.fill();
    if (typeof document !== 'undefined') {
      const phase = frame < 0 ? -1 : Math.floor((((frame % 4) + 4) % 4) * 2) / 8;
      const key = JSON.stringify([look, kit, acc, nation, phase, p]);
      let img = runnerCache.get(key);
      if (!img) {
        if (runnerCache.size > 400) runnerCache.clear();
        img = paintRunner(p, look, kit, acc, nation, phase);
        runnerCache.set(key, img);
      }
      ctx.scale(dir < 0 ? -1 : 1, 1);
      ctx.drawImage(img, -img.ox, -img.oy);
    }
    ctx.restore();
  }
  const rad = deg => deg * Math.PI / 180;
  // Joint angles for one leg at stride phase s (0 = foot strike in front) and the arm on the same side.
  function legPose(s) {
    const thigh = 14 + 34 * Math.cos(2 * Math.PI * (s + .08));
    let knee;
    if (s < .4) knee = 18 + 20 * Math.sin(Math.PI * s / .4);
    else { const u = Math.min(1, (s - .4) / .6 * 1.25); knee = 18 + 92 * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 1.2); }
    // Heel lifts late in stance, the toes point back after push-off, then the foot flexes up for the next strike.
    const toe = s < .22 ? 0 : s < .45 ? 55 * (s - .22) / .23 : s < .8 ? 55 * (1 - (s - .45) / .35) : 0;
    return { thigh, knee, toe };
  }
  function armPose(s) {
    const a = 6 + 42 * Math.cos(2 * Math.PI * s);
    return { a, elbow: 62 + 38 * Math.max(0, Math.cos(2 * Math.PI * s)) };
  }
  function paintRunner(p, look, kit, acc, nation, phase) {
    const t = tones(look, kit, acc, nation, undefined, null);
    const W = Math.ceil(17 * p), HT = Math.ceil(26 * p), ox = Math.round(W / 2), oy = HT - Math.ceil(p);
    const pt = painter(W, HT, ox, oy, p), { put, P } = pt;
    const still = phase < 0;
    // ---- pose, in body units (22 = standing height), +x forward, ground at 0 ----
    const near = still ? { thigh: 3, knee: 6, toe: 0 } : legPose(phase), far = still ? { thigh: -3, knee: 4, toe: 0 } : legPose((phase + .5) % 1);
    const armN = still ? { a: -4, elbow: 14 } : armPose((phase + .5) % 1), armF = still ? { a: 5, elbow: 18 } : armPose(phase);
    const lean = still ? 1 : 9;
    const dirv = deg => [Math.sin(rad(deg)), Math.cos(rad(deg))];
    const add = (a, v, k) => [a[0] + v[0] * k, a[1] + v[1] * k];
    const leg = (L, hip) => { const knee = add(hip, dirv(L.thigh), 5.2), ankle = add(knee, dirv(L.thigh - L.knee), 5.0); const fa = L.thigh - L.knee + 90 - L.toe; return { hip, knee, ankle, heel: add(ankle, dirv(fa), -.55), toe: add(ankle, dirv(fa), 2.1) }; };
    let hip = [0, -11];
    let A = leg(near, [hip[0] + .15, hip[1]]), B = leg(far, [hip[0] - .15, hip[1]]);
    // Plant the lowest foot on the ground; in the flight phase the runner floats a little.
    const low = Math.max(...[A, B].flatMap(l => [l.ankle[1] + .55, l.heel[1] + .45, l.toe[1] + .45]));
    const flight = still ? 0 : .55 * Math.max(0, Math.sin(4 * Math.PI * (phase - .32)));
    const dy = -low - flight;
    hip = [hip[0], hip[1] + dy];
    A = leg(near, [hip[0] + .15, hip[1]]); B = leg(far, [hip[0] - .15, hip[1]]);
    const up = dirv(180 + lean);
    const shoulder = add(hip, up, 6.9), neck = add(hip, up, 7.6), headC = add(add(hip, up, 9.4), [1, 0], .25);
    const arm = (Q, sh) => { const elbow = add(sh, dirv(Q.a), 3.8), wrist = add(elbow, dirv(Q.a + Q.elbow), 3.3), hand = add(wrist, dirv(Q.a + Q.elbow), .7); return { sh, elbow, wrist, hand }; };
    const aN = arm(armN, add(shoulder, [1, 0], .2)), aF = arm(armF, add(shoulder, [1, 0], -.2));
    const { cap, ell } = pt;
    const shade = (ramp, back) => (nx, ny) => pickTone(ramp, lightAt(nx, ny) - (back ? .42 : 0));
    const SK = [t.skinDD, t.skinD, t.skin, t.skinL], SHR = ramp(t.shirt), SHO = ramp(t.shorts), SO = ramp(t.sock), BO = [darker(t.boot, .5), t.bootD, t.boot, mix(t.boot, '#ffffff', .3)];
    const HR = [darker(t.hair, .55), t.hairD, t.hair, t.hairL];
    const paintLeg = (L, back) => {
      const sockTop = .2;
      cap(L.hip, L.knee, 1, .7, (nx, ny, k) => k < .42 ? shade(SHO, back)(nx, ny) : shade(SK, back)(nx, ny));
      cap(L.knee, L.ankle, .72, .43, (nx, ny, k) => {
        if (k < sockTop) return shade(SK, back)(nx, ny);
        if (k < sockTop + .13) return pickTone(ramp(t.sockBand), lightAt(nx, ny) - (back ? .42 : 0));
        return shade(SO, back)(nx, ny);
      });
      cap(L.heel, L.toe, .5, .4, (nx, ny) => ny > .45 ? (back ? darker(t.sole, .8) : t.sole) : shade(BO, back)(nx, ny));
      // the shorts' hem
      cap(L.hip, add(L.hip, [(L.knee[0] - L.hip[0]) / 5.2, (L.knee[1] - L.hip[1]) / 5.2], 2.3), 1.12, 1.02, shade(SHO, back));
    };
    const paintArm = (Q, back) => {
      const fore = t.sleeves ? SHR : acc.armSleeve ? ramp('#2a2e28') : SK;
      cap(Q.sh, Q.elbow, .66, .52, (nx, ny, k) => k < .5 ? shade(SHR, back)(nx, ny) : k < .58 && !t.sleeves ? pickTone(ramp(t.trim), lightAt(nx, ny) - (back ? .42 : 0)) : shade(t.sleeves ? SHR : SK, back)(nx, ny));
      cap(Q.elbow, Q.wrist, .52, .42, (nx, ny, k) => acc.nationalWristband && !back && k > .82 ? (ny < 0 ? nation[0] : nation[1]) : shade(fore, back)(nx, ny));
      cap(Q.wrist, Q.hand, .48, .5, shade(acc.gloves ? ramp('#2a2e28') : SK, back));
      if (acc.captainArmband && !back) cap(add(Q.sh, [Q.elbow[0] - Q.sh[0], Q.elbow[1] - Q.sh[1]], .28), add(Q.sh, [Q.elbow[0] - Q.sh[0], Q.elbow[1] - Q.sh[1]], .42), .64, .6, (nx, ny) => pickTone(ramp('#e07b39'), lightAt(nx, ny)));
    };
    paintArm(aF, true);
    paintLeg(B, true);
    // Torso: hips to shoulders, chest forward
    cap(add(hip, up, .6), add(hip, up, 6.2), 1.25, 1.45, (nx, ny, k) => shade(SHR, false)(nx, ny * .6));
    ell(add(add(hip, up, 4.9), [1, 0], .45), 1.15, 1.6, (nx, ny) => shade(SHR, false)(nx * .7 + .25, ny));
    ell(add(hip, up, .3), 1.35, 1.15, shade(SHO, false));
    if (!(acc.longSleeves)) { /* sleeves come from the arm painter */ }
    paintLeg(A, false);
    // Neck and head
    cap(shoulder, neck, .55, .5, (nx, ny) => acc.snood ? pickTone(ramp('#2a2e28'), lightAt(nx, ny)) : shade(SK, false)(nx, ny));
    const [hx, hy] = headC, HRX = 1.32, HRY = 1.6;
    const kid = !!look.kid, beard = kid ? 0 : look.beard | 0, style = look.hair | 0;
    ell(headC, HRX, HRY, (nx, ny) => shade(SK, false)(nx, ny));
    ell(add(headC, [.55, .95], 1), .75, .7, (nx, ny) => shade(SK, false)(nx * .8 + .2, ny * .8 + .3)); // jaw and chin
    const px = (u, v, hex) => { const [X, Y] = P([hx + u, hy + v]); put(Math.floor(X), Math.floor(Y), hex); };
    const unit = 1 / p;
    // nose, eye, brow, mouth, ear
    for (let i = 0; i < Math.max(1, Math.round(p / 2.2)); i++) px(1.32 + i * unit, .05 + i * unit, i ? t.skinD : t.skin);
    px(.82, -.22, t.eye); if (p >= 3.5) px(.82 - unit, -.22, mix(t.eye, '#ffffff', .6));
    px(.82, -.22 - unit * 1.2, t.brow); px(.82 + unit, -.22 - unit * 1.2, t.brow);
    px(1.02, .72, t.lip); if (p >= 3.5) px(1.02 - unit, .72, t.lip);
    ell(add(headC, [-1, 0], .18), .26, .38, () => t.skinD);
    // beard
    if (beard) ell(add(headC, [.35, .95], 1), .95, .68, (nx, ny, X, Y) => {
      if (beard === 4) return ny < -.2 && nx > .2 ? t.hair : null;
      if (beard === 3) return nx > .1 && ny > -.1 ? t.hair : null;
      if (beard === 1) return (X + Y) % 2 ? t.stubble : null;
      return ny > -.5 && !(nx > .55 && ny < .1) ? pickTone(HR, lightAt(nx, ny)) : null;
    });
    // hair: crown and back of the head, plus each style's extra shape
    const hairShade = (nx, ny, X, Y) => { let v = lightAt(nx, ny); if (noise(X, Y) < .2) v -= .3; return pickTone(HR, v); };
    const scalp = (lineY, backTo) => ell(headC, HRX + .12, HRY + .12, (nx, ny, X, Y) => (ny < lineY || nx < backTo) && ny < .35 ? hairShade(nx, ny, X, Y) : null);
    const stubble = (lineY) => ell(headC, HRX + .02, HRY + .02, (nx, ny, X, Y) => (ny < lineY || nx < -.35) && ny < .25 && (X + Y) % 2 ? t.stubble : null);
    if (style === 0) stubble(-.45);
    if (style === 1) scalp(-.42, -.4);
    if (style === 2) { ell(add(headC, [-.2, -.35], 1), HRX + .55, HRY + .35, (nx, ny, X, Y) => ny < .25 && (ny < -.15 || nx < -.05) ? hairShade(nx, ny, X, Y) : null); }
    if (style === 3) { scalp(-.42, -.3); cap(add(headC, [-.75, -.6], 1), add(headC, [-.95, 2.6], 1), .62, .5, (nx, ny, k, X, Y) => hairShade(nx, ny, X, Y)); }
    if (style === 4) { stubble(-.3); ell(add(headC, [-.1, -.9], 1), .95, 1.25, (nx, ny, X, Y) => ny < -.1 ? hairShade(nx, ny, X, Y) : null); }
    if (style === 5) ell(add(headC, [-.35, -.95], 1), .3, .18, () => t.skinL);
    if (style === 6) { scalp(-.4, -.45); ell(add(headC, [-1.15, -1.05], 1), .55, .5, hairShade); }
    if (style === 7) { stubble(-.2); scalp(-.55, -.85); }
    if (style === 8) { scalp(-.4, -.35); for (let i = 0; i < 4; i++) cap(add(headC, [-.5 - i * .25, -.3], 1), add(headC, [-.7 - i * .25, 1.7 + (i % 2) * .4], 1), .2, .17, (nx, ny, k, X, Y) => (Math.floor(k * 6) + i) % 2 ? HR[2] : HR[1]); }
    if (style === 9) { scalp(-.4, -.45); ell(add(headC, [.4, -1.25], 1), .95, .55, hairShade); }
    if (acc.headband) cap(add(headC, [-1.3, -.75], 1), add(headC, [1.2, -.55], 1), .16, .16, () => '#f4f2e8');
    if (acc.hairband) cap(add(headC, [-1.2, -1.05], 1), add(headC, [1, -1.2], 1), .12, .12, () => '#e07b39');
    paintArm(aN, false);
    // collar
    { const [X, Y] = P(add(shoulder, [1, 0], .55)); put(Math.floor(X), Math.floor(Y), t.trim); put(Math.floor(X) - 1, Math.floor(Y), t.trim); }
    return pt.finish();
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
  // A pixel canvas for jointed figures: positions are in body units (u pixels each) around an origin.
  function painter(W, HT, ox, oy, u) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = HT;
    const g = cv.getContext('2d'), im = g.createImageData(W, HT), d = im.data;
    const put = (X, Y, hex) => { if (X < 0 || Y < 0 || X >= W || Y >= HT || !hex) return; const [R, G, B] = rgbOf(hex), i = (Y * W + X) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255; };
    const P = ([ux, uy]) => [ox + ux * u, oy + uy * u];
    const cap = (a, b, ra, rb, fn) => {
      const [x0, y0] = P(a), [x1, y1] = P(b), r0 = ra * u, r1 = rb * u, m = Math.max(r0, r1) + 1;
      const vx = x1 - x0, vy = y1 - y0, len2 = vx * vx + vy * vy || 1;
      for (let Y = Math.floor(Math.min(y0, y1) - m); Y <= Math.ceil(Math.max(y0, y1) + m); Y++) for (let X = Math.floor(Math.min(x0, x1) - m); X <= Math.ceil(Math.max(x0, x1) + m); X++) {
        const px = X + .5, py = Y + .5, k = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / len2));
        const cx = x0 + vx * k, cy = y0 + vy * k, r = r0 + (r1 - r0) * k, dx = px - cx, dy = py - cy;
        if (Math.hypot(dx, dy) <= r) put(X, Y, fn(dx / r, dy / r, k, X, Y));
      }
    };
    const ell = (c, rx, ry, fn) => {
      const [cx, cy] = P(c), RX = rx * u, RY = ry * u;
      for (let Y = Math.floor(cy - RY - 1); Y <= Math.ceil(cy + RY + 1); Y++) for (let X = Math.floor(cx - RX - 1); X <= Math.ceil(cx + RX + 1); X++) {
        const nx = (X + .5 - cx) / RX, ny = (Y + .5 - cy) / RY;
        if (nx * nx + ny * ny <= 1) put(X, Y, fn(nx, ny, X, Y));
      }
    };
    const poly = (pts, fn) => {
      const pp = pts.map(P), xs = pp.map(q => q[0]), ys = pp.map(q => q[1]);
      for (let Y = Math.floor(Math.min(...ys)); Y <= Math.ceil(Math.max(...ys)); Y++) for (let X = Math.floor(Math.min(...xs)); X <= Math.ceil(Math.max(...xs)); X++) if (inPoly(pp, X + .5, Y + .5)) put(X, Y, fn(X, Y));
    };
    const dot = (c, hex) => { const [X, Y] = P(c); put(Math.floor(X), Math.floor(Y), hex); };
    const finish = () => {
      const solid = new Uint8Array(W * HT); for (let i = 0; i < W * HT; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;
      for (let Y = 0; Y < HT; Y++) for (let X = 0; X < W; X++) {
        if (solid[Y * W + X]) continue;
        if ((X > 0 && solid[Y * W + X - 1]) || (X < W - 1 && solid[Y * W + X + 1]) || (Y > 0 && solid[(Y - 1) * W + X]) || (Y < HT - 1 && solid[(Y + 1) * W + X])) { const i = (Y * W + X) * 4; d[i] = 24; d[i + 1] = 32; d[i + 2] = 26; d[i + 3] = 170; }
      }
      g.putImageData(im, 0, 0); cv.ox = ox; cv.oy = oy; return cv;
    };
    return { put, P, cap, ell, poly, dot, finish };
  }
  // Front-on figure, 30s pixels tall with feet at (x, y). pose: 'keeper' (ready, or diving when dive ≠ 0),
  // 'wall' (hands in front, braced) or 'press' (charging at you). dive -1..1 tips the keeper over to that side.
  const frontCache = new Map();
  const KEEPER_LOOK = { skin: 2, hair: 1, hairColor: 0, boots: 0 };
  function keeper(ctx, x, y, s, dive = 0, kit = ['#b9d24a', '#252921'], look = null, pose = 'keeper') {
    x = Math.round(x); y = Math.round(y);
    if (Math.abs(dive) < .1) { ctx.fillStyle = '#00000026'; ctx.beginPath(); ctx.ellipse(x, y, 6 * s, 1.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
    if (typeof document === 'undefined') return;
    const q = Math.round(dive * 10) / 10, L = look || KEEPER_LOOK;
    const key = JSON.stringify([s, q, kit, L, pose]);
    let img = frontCache.get(key);
    if (!img) {
      if (frontCache.size > 300) frontCache.clear();
      img = paintFront(s * 30 / 22, L, kit, q, pose);
      frontCache.set(key, img);
    }
    ctx.drawImage(img, x - img.ox, y - img.oy);
  }
  function paintFront(u, look, kit, dive, pose) {
    const W = Math.ceil(52 * u), HT = Math.ceil(52 * u), ox = Math.round(W / 2), oy = Math.round(HT / 2 + 4 * u);
    const pt = painter(W, HT, ox, oy, u), { cap, ell, poly, dot } = pt;
    const gk = pose === 'keeper';
    const t = tones(look, kit, gk ? { longSleeves: true } : {}, ['#f4f2e8', '#b8483a'], undefined, null);
    const diving = gk && Math.abs(dive) >= .1, side = dive < 0 ? -1 : 1;
    // Joints in body units: x right, y down, ground at 0.
    const c = gk && !diving ? 1.6 : pose === 'press' ? .8 : 0;
    const shY = -17.4 + c + (gk ? .3 : 0);
    let J;
    if (diving) J = {
      hipL: [-1, -11], hipR: [1, -11], kneeL: [-1.5 - (side < 0 ? .4 : 0), -5.6 - (side < 0 ? 1.2 : 0)], kneeR: [1.5 + (side > 0 ? .4 : 0), -5.6 - (side > 0 ? 1.2 : 0)], ankL: [-1.9, -.6 - (side < 0 ? 1.4 : 0)], ankR: [1.9, -.6 - (side > 0 ? 1.4 : 0)],
      shL: [-2.15, shY], shR: [2.15, shY], elL: [-2.3 + side * .5, shY - 2.9], elR: [2.3 + side * .5, shY - 2.9], haL: [-1.9 + side * 1.1, shY - 5.6], haR: [2.3 + side * 1.1, shY - 5.4]
    };
    else if (gk) J = {
      hipL: [-1.05, -11 + c], hipR: [1.05, -11 + c], kneeL: [-2.15, -5.4 + c * .35], kneeR: [2.15, -5.4 + c * .35], ankL: [-2.45, -.6], ankR: [2.45, -.6],
      shL: [-2.15, shY], shR: [2.15, shY], elL: [-3.75, shY + 2.7], elR: [3.75, shY + 2.7], haL: [-3.4, shY + 5.2], haR: [3.4, shY + 5.2]
    };
    else if (pose === 'wall') J = {
      hipL: [-.95, -11], hipR: [.95, -11], kneeL: [-1.05, -5.6], kneeR: [1.05, -5.6], ankL: [-1.1, -.6], ankR: [1.1, -.6],
      shL: [-2.15, shY], shR: [2.15, shY], elL: [-2.55, shY + 3.3], elR: [2.55, shY + 3.3], haL: [-.55, -11.1], haR: [.55, -11.4]
    };
    else J = {
      hipL: [-1, -11 + c], hipR: [1, -11 + c], kneeL: [-1.25, -7.2], kneeR: [1.45, -5.4], ankL: [-1.05, -3.4], ankR: [1.6, -.6],
      shL: [-2.15, shY], shR: [2.15, shY], elL: [-3.3, shY + 2.4], elR: [3.4, shY + 2.2], haL: [-2.4, shY + 4.6], haR: [2.7, shY + 4.3]
    };
    J.neck = [0, shY - .7]; J.head = [0, shY - 2.55]; J.waist = [0, -11.4 + c];
    // Tip the whole body over when diving (around the feet).
    const ang = dive * 1.15, ca = Math.cos(ang), sa = Math.sin(ang);
    const rot = ([a, b]) => [a * ca - b * sa, a * sa + b * ca];
    for (const k in J) J[k] = rot(J[k]);
    const sh = (R, back = 0) => (nx, ny) => pickTone(R, lightAt(nx, ny) - back);
    const SK = [t.skinDD, t.skinD, t.skin, t.skinL], SHR = ramp(t.shirt), SHO = ramp(t.shorts), SO = ramp(t.sock), BO = [darker(t.boot, .5), t.bootD, t.boot, mix(t.boot, '#ffffff', .3)];
    const GL = ['#a9a79c', '#cfcdc2', '#f1efe6', '#ffffff'];
    const toward = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    // Legs
    for (const [hp, kn, an, back] of [[J.hipL, J.kneeL, J.ankL, 0], [J.hipR, J.kneeR, J.ankR, .12]]) {
      cap(hp, kn, 1.02, .72, (nx, ny, k) => k < .4 ? sh(SHO, back)(nx, ny) : sh(SK, back)(nx, ny));
      cap(kn, an, .74, .44, (nx, ny, k) => k < .18 ? sh(SK, back)(nx, ny) : k < .31 ? pickTone(ramp(t.sockBand), lightAt(nx, ny) - back) : sh(SO, back)(nx, ny));
      const off = rot([(hp === J.hipL ? -1 : 1) * .15, .3]);
      ell([an[0] + off[0], an[1] + off[1]], .78, .5, (nx, ny) => ny > .35 ? t.sole : sh(BO, back)(nx, ny));
      cap(hp, toward(hp, kn, .42), 1.14, 1.04, sh(SHO, back));
    }
    // Long hair and twists hang behind the shoulders
    const hc = J.head, style = look.hair | 0, beard = look.beard | 0;
    const loc = (a, b) => { const r2 = rot([a, b]); return [hc[0] + r2[0], hc[1] + r2[1]]; };
    const HR = [darker(t.hair, .55), t.hairD, t.hair, t.hairL];
    if (style === 3 || style === 8) cap(loc(0, -.4), loc(0, 2.4), 1.5, 1.55, (nx, ny, k, X, Y) => pickTone(HR, .3 - (noise(X, Y) < .3 ? .3 : 0) - (style === 8 && X % 2 ? .3 : 0)));
    // Shorts and torso, lit from the left
    const axis = [J.neck[0] - J.waist[0], J.neck[1] - J.waist[1]], alen = Math.hypot(...axis), ax = [axis[0] / alen, axis[1] / alen], perp = [-ax[1], ax[0]];
    const torsoShade = R => (X, Y) => {
      const [wx, wy] = pt.P(J.waist), lx = ((X + .5 - wx) * perp[0] + (Y + .5 - wy) * perp[1]) / (2.2 * u);
      return pickTone(R, .82 + lx * .42 - Math.max(0, lx - .55) * .6);
    };
    ell(J.waist, 1.75, 1.15, (nx, ny) => sh(SHO)(nx, ny * .6));
    const w = (k, half) => { const base = toward(J.waist, J.neck, k); return [base[0] + perp[0] * half, base[1] + perp[1] * half]; };
    poly([w(.08, -1.6), w(.08, 1.6), w(.72, 2.05), w(.93, 1.6), w(.93, -1.6), w(.72, -2.05)], torsoShade(SHR));
    if (!gk) poly([w(.9, -.45), w(.9, .45), w(.8, 0)], () => t.skinD);
    // collar and badge
    cap(w(.92, -.75), w(.86, 0), .16, .16, () => t.trim); cap(w(.86, 0), w(.92, .75), .16, .16, () => darker(t.trim, .85));
    ell(w(.72, -1.05), .28, .3, () => t.trim);
    // Arms
    const arm = (s0, el, ha, back) => {
      cap(s0, el, .7, .55, (nx, ny, k) => gk || k < .5 ? sh(SHR, back)(nx, ny) : k < .58 ? pickTone(ramp(t.trim), lightAt(nx, ny) - back) : sh(SK, back)(nx, ny));
      cap(el, ha, .55, .45, gk ? sh(SHR, back) : sh(SK, back));
      if (gk) ell(toward(el, ha, 1.1), .78, .82, (nx, ny) => Math.hypot(nx + .2, ny + .2) < .45 ? GL[1] : pickTone(GL, lightAt(nx, ny) - back));
      else ell(toward(el, ha, 1.08), .5, .5, sh(SK, back));
    };
    arm(J.shL, J.elL, J.haL, 0); arm(J.shR, J.elR, J.haR, .1);
    // Neck and head
    cap(w(.9, 0), J.neck, .62, .6, sh(SK));
    const unrot = ([a, b]) => [a * ca + b * sa, -a * sa + b * ca];
    ell(loc(-1.22, .1), .3, .42, () => t.skin); ell(loc(1.22, .1), .3, .42, () => t.skinD);
    ell(hc, 1.22, 1.58, (nx, ny) => { const [a, b] = unrot([nx, ny]); return pickTone(SK, lightAt(a, b)); });
    ell(loc(0, .62), .95, .95, (nx, ny) => { const [a, b] = unrot([nx, ny]); return pickTone(SK, lightAt(a * .9, b * .5 + .25)); });
    const unit = 1 / u;
    for (const s0 of [-1, 1]) { dot(loc(s0 * .48, -.05), t.eye); dot(loc(s0 * .48, -.05 - unit * 1.3), t.brow); dot(loc(s0 * .48 + s0 * unit, -.05 - unit * 1.3), t.brow); if (u > 3.2) dot(loc(s0 * .48 - s0 * unit, -.05), mix('#efece2', t.skin, .2)); }
    dot(loc(unit * .6, .45), t.skinD); dot(loc(0, .9), t.lip); dot(loc(unit, .9), t.lip); dot(loc(-unit, .9), t.lip);
    if (beard === 2) ell(loc(0, .95), 1.05, .75, (nx, ny, X, Y) => ny > -.35 && !(Math.abs(nx) < .35 && ny < .1) ? pickTone(HR, lightAt(nx, ny) - (noise(X, Y) < .25 ? .3 : 0)) : null);
    if (beard === 1) ell(loc(0, .95), 1.05, .75, (nx, ny, X, Y) => ny > -.2 && (X + Y) % 2 ? t.stubble : null);
    if (beard === 3) ell(loc(0, 1.25), .5, .45, () => t.hair);
    if (beard === 4) cap(loc(-.45, .7), loc(.45, .7), .14, .14, () => t.hair);
    // Hair on top
    const hairPix = (nx, ny, X, Y) => { let v = lightAt(nx, ny); if (noise(X, Y) < .2) v -= .3; return pickTone(HR, v); };
    const capHair = (line, grow = .12) => ell(hc, 1.22 + grow, 1.58 + grow, (nx, ny, X, Y) => { const [a, b] = unrot([nx, ny]); return b < line || (Math.abs(a) > .82 && b < .05) ? hairPix(a, b, X, Y) : null; });
    if (style === 0) ell(hc, 1.24, 1.6, (nx, ny, X, Y) => { const [, b] = unrot([nx, ny]); return b < -.5 && (X + Y) % 2 ? t.stubble : null; });
    if (style === 1 || style === 6 || style === 7 || style === 9) capHair(style === 7 ? -.62 : -.5);
    if (style === 2) ell(loc(0, -.45), 1.9, 1.6, (nx, ny, X, Y) => { const [a, b] = unrot([nx, ny]); return b < .05 || Math.abs(a) > .78 ? hairPix(a, b, X, Y) : null; });
    if (style === 3 || style === 8) capHair(-.45, .2);
    if (style === 4) cap(loc(0, -1.1), loc(0, -2.2), .42, .32, hairPix);
    if (style === 6) ell(loc(0, -2), .55, .5, hairPix);
    if (style === 9) ell(loc(.2, -1.65), 1, .55, hairPix);
    return pt.finish();
  }

  // Match goalkeeper: a jointed body posed in 3D and seen from the match camera, so he can crouch, shuffle,
  // dive, land, get up, catch, throw and punt. J holds joints as [forward, across, height] from the point on
  // the ground under his hips (forward is the way he faces, f = ±1 along x); the screen point is
  // (x + f·forward, y + across − height). key names the pose for the cache.
  const goalieCache = new Map();
  const GLOVE = ['#9d9b90', '#cfcdc2', '#f1efe6', '#ffffff'];
  function goalie(ctx, x, y, key, J, look, kit, f = 1) {
    x = Math.round(x); y = Math.round(y);
    if (typeof document === 'undefined') return;
    const k = key + '|' + JSON.stringify([look, kit, f]);
    let img = goalieCache.get(k);
    if (!img) {
      if (goalieCache.size > 900) goalieCache.clear();
      img = paintGoalie(J, look || KEEPER_LOOK, kit, f);
      goalieCache.set(k, img);
    }
    ctx.drawImage(img, x - img.ox, y - img.oy);
  }
  function paintGoalie(J, look, kit, f) {
    const W = 76, HT = 76, ox = 38, oy = 50;
    const pt = painter(W, HT, ox, oy, 1), { cap, ell } = pt;
    const t = tones(look, kit, { longSleeves: true }, ['#f4f2e8', '#b8483a'], undefined, null);
    const P = j => [f * j[0], j[1] - Math.max(.3, j[2])];
    const sh = (R, back = 0) => (nx, ny) => pickTone(R, lightAt(nx, ny) - back);
    const SK = [t.skinDD, t.skinD, t.skin, t.skinL], SHR = ramp(t.shirt), SHO = ramp(t.shorts), SO = ramp(t.sock), BO = [darker(t.boot, .5), t.bootD, t.boot, mix(t.boot, '#ffffff', .3)];
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const hip = lerp(J.hipA, J.hipB, .5), sho = lerp(J.shA, J.shB, .5);
    // Parts are painted from the far side (smaller y) to the near side.
    const parts = [];
    const leg = (s) => {
      const hp = J['hip' + s], kn = J['knee' + s], an = J['ank' + s], back = s === 'A' ? .14 : 0;
      parts.push({ d: (hp[1] + an[1]) / 2 - .01, paint: () => {
        cap(P(hp), P(kn), 1.3, 1, (nx, ny, k) => k < .45 ? sh(SHO, back)(nx, ny) : sh(SK, back)(nx, ny));
        cap(P(kn), P(an), 1.05, .8, (nx, ny, k) => k < .2 ? sh(SK, back)(nx, ny) : sh(SO, back)(nx, ny));
        const toe = [an[0] + 1.1, an[1], an[2] - .4];
        cap(P(an), P(toe), 1.05, .9, (nx, ny) => ny > .45 ? t.sole : sh(BO, back)(nx, ny));
      } });
    };
    const arm = (s) => {
      const s0 = J['sh' + s], el = J['el' + s], ha = J['ha' + s], back = s === 'A' ? .14 : 0;
      parts.push({ d: (s0[1] + ha[1]) / 2 + .01, paint: () => {
        cap(P(s0), P(el), 1.1, .95, sh(SHR, back));
        cap(P(el), P(ha), .95, .85, sh(SHR, back));
        ell(P(ha), 1.55, 1.55, (nx, ny) => Math.hypot(nx + .25, ny + .25) < .4 ? GLOVE[1] : pickTone(GLOVE, lightAt(nx, ny) - back));
      } });
    };
    leg('A'); leg('B'); arm('A'); arm('B');
    // Torso with the shorts at the bottom, then the head with hair on top and behind.
    parts.push({ d: hip[1], paint: () => {
      cap(P(hip), P(lerp(hip, sho, .3)), 2.3, 2.3, sh(SHO));
      cap(P(lerp(hip, sho, .25)), P(sho), 2.35, 2.6, sh(SHR));
      cap(P(sho), P(J.neck), 1, .9, sh(SK));
      // up runs from the neck to the crown on screen; fw is the way the face looks, square to it.
      const hc = P(J.head), nk = P(J.neck), ux = hc[0] - nk[0], uy = hc[1] - nk[1], ul = Math.hypot(ux, uy) || 1, up = [ux / ul, uy / ul];
      const fw = [-up[1] * f, up[0] * f];
      const HR = [darker(t.hair, .55), t.hairD, t.hair, t.hairL], style = look.hair | 0;
      ell(hc, 2.45, 2.75, (nx, ny, X, Y) => {
        const along = nx * up[0] + ny * up[1], back = -(nx * fw[0] + ny * fw[1]);
        const hair = style === 5 ? false : style === 0 ? along > .5 && (X + Y) % 2 : along > .3 || (back > (style === 3 || style === 8 ? .25 : .55) && along > -.45);
        return hair ? pickTone(HR, lightAt(nx, ny) - (noise(X, Y) < .2 ? .3 : 0)) : pickTone(SK, lightAt(nx, ny));
      });
      // Eye and nose on the side he faces.
      pt.dot([hc[0] + fw[0] * 1.3 - up[0] * .2, hc[1] + fw[1] * 1.3 - up[1] * .2], t.eye);
      pt.dot([hc[0] + fw[0] * 2.4 - up[0] * .9, hc[1] + fw[1] * 2.4 - up[1] * .9], t.skinD);
    } });
    parts.sort((a, b) => a.d - b.d).forEach(p => p.paint());
    return pt.finish();
  }

  // Top-down walker, about 13×25 pixels with feet at (x, y): a five-heads-tall person, lit from the upper left.
  // dir is down, up, left or right; frame 0 stands, 1–3 walk (1 and 3 are the long strides).
  // look.kid draws a child. Each look is drawn once with a soft outline (so people read against any ground) and reused.
  const walkerCache = new Map();
  const WALK_W = 22, WALK_H = 36, WALK_X = 11, WALK_Y = 31;
  function walker(ctx, x, y, look, kit, acc = {}, dir = 'down', frame = 0, nation = ['#f4f2e8', '#b8483a'], pants, outfit = null) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = '#0000002e'; ctx.beginPath(); ctx.ellipse(x, y, look && look.kid ? 5 : 6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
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
      o.globalCompositeOperation = 'source-in'; o.fillStyle = '#18201ab8'; o.fillRect(0, 0, WALK_W, WALK_H);
      o.globalCompositeOperation = 'source-over'; o.drawImage(body, 0, 0);
      walkerCache.set(key, img);
    }
    ctx.drawImage(img, x - WALK_X, y - WALK_Y);
  }
  // Colours for one person: base, shadow and light tones for skin, hair, shirt and the rest.
  // A street-wear jersey from the front (D43): collar in the trim, plus stripes or a sash.
  function jerseyFront(r, top, t, T, Lo) {
    r(6, T, 3, 1, t.trim); r(7, T, 1, 1, t.skinD);
    if (top.pattern === 'stripes') { r(6, T + 1, 1, Lo.th - 1, t.trim); r(8, T + 1, 1, Lo.th - 1, t.trim); }
    else if (top.pattern === 'sash') for (let i = 0; i < Lo.th - 1; i++) r(5 + Math.round(i * 4 / Math.max(1, Lo.th - 2)), T + 1 + i, 1, 1, t.trim);
    else r(8, T + 1, 1, 1, t.trim);
  }
  // ---------- A player in kit, posed joint by joint (D45: goal celebrations) ----------
  // J holds points [x, depth, height] around the feet: x across the screen, depth towards the camera
  // (the view looks down a little, so nearer is lower on the screen), height above the grass. J.face
  // is where the head looks, J.fwd where the chest faces. Painted at u pixels a unit, far parts first,
  // and kept once made; drawn with its feet at (x, y), s times bigger.
  const playerCache = new Map();
  function player(ctx, x, y, key, J, look, kit, u = 2, s = 1, acc = {}) {
    if (typeof document === 'undefined') return null;
    const k = key + '|' + u + '|' + JSON.stringify([look, kit, acc]);
    let img = playerCache.get(k);
    if (!img) { if (playerCache.size > 700) playerCache.clear(); img = paintPlayer(J, look || KEEPER_LOOK, kit, u, acc); playerCache.set(k, img); }
    if (ctx) ctx.drawImage(img, Math.round(x - img.ox * s), Math.round(y - img.oy * s), img.width * s, img.height * s);
    return img;
  }
  function paintPlayer(J, look, kit, u, acc) {
    const W = 64 * u, HT = 52 * u, ox = 32 * u, oy = 42 * u;
    const pt = painter(W, HT, ox, oy, u), { cap, ell, poly } = pt;
    const t = tones(look, kit, acc, ['#f4f2e8', '#b8483a'], undefined, null);
    const P = j => [j[0], j[1] * .5 - Math.max(0, j[2])];
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const sh = (R, back = 0) => (nx, ny) => pickTone(R, lightAt(nx, ny) - back);
    const SK = [t.skinDD, t.skinD, t.skin, t.skinL], SHR = ramp(t.shirt), SHO = ramp(t.shorts), SO = ramp(t.sock), BO = [darker(t.boot, .5), t.bootD, t.boot, mix(t.boot, '#ffffff', .3)];
    const mid = (J.hipA[1] + J.hipB[1]) / 2, backOf = d => Math.max(0, Math.min(.24, (mid - d) * .07));
    const hip = lerp(J.hipA, J.hipB, .5), sho = lerp(J.shA, J.shB, .5);
    const parts = [];
    const leg = side => {
      const hp = J['hip' + side], kn = J['knee' + side], an = J['ank' + side], toe = J['toe' + side], d = (hp[1] + kn[1] + an[1]) / 3, back = backOf(d);
      parts.push({ d: d - .02, paint: () => {
        cap(P(hp), P(kn), 1.5, 1.12, (nx, ny, k) => k < .45 ? sh(SHO, back)(nx, ny) : sh(SK, back)(nx, ny));
        cap(P(kn), P(an), 1.12, .85, (nx, ny, k) => k < .18 ? sh(SK, back)(nx, ny) : k < .28 ? t.sockBand : sh(SO, back)(nx, ny));
        cap(P(an), P(toe), 1, .85, (nx, ny) => ny > .45 ? t.sole : sh(BO, back)(nx, ny));
      } });
    };
    const arm = side => {
      const s0 = J['sh' + side], el = J['el' + side], ha = J['ha' + side], d = (s0[1] + el[1] + ha[1]) / 3, back = backOf(d);
      parts.push({ d: d + .02, paint: () => {
        // A darker rim keeps a sleeve apart from the shirt behind it.
        const sleeve = (nx, ny) => nx * nx + ny * ny > .62 ? SHR[0] : sh(SHR, back)(nx, ny);
        cap(P(s0), P(el), 1.22, 1, (nx, ny, k) => t.sleeves || k < .62 ? sleeve(nx, ny) : sh(SK, back)(nx, ny));
        cap(P(el), P(ha), .9, .75, t.sleeves ? (nx, ny, k) => k < .8 ? sleeve(nx, ny) : sh(SK, back)(nx, ny) : (nx, ny) => nx * nx + ny * ny > .7 ? t.skinDD : sh(SK, back)(nx, ny));
        ell(P(ha), 1.05, 1.05, sh(SK, back));
      } });
    };
    leg('A'); leg('B'); arm('A'); arm('B');
    // The body: a rounded trunk (it keeps its thickness side on) under a front that widens when square to us.
    parts.push({ d: mid, paint: () => {
      const lat = [J.shB[0] - J.shA[0], J.shB[1] - J.shA[1], J.shB[2] - J.shA[2]], ll = Math.hypot(...lat) || 1, L = lat.map(v => v / ll);
      const out = (q, k) => [q[0] + L[0] * k, q[1] + L[1] * k, q[2] + L[2] * k];
      const waistA = lerp(J.hipA, J.shA, .27), waistB = lerp(J.hipB, J.shB, .27);
      cap(P(hip), P(lerp(hip, sho, .3)), 2.3, 2.3, sh(SHO));
      cap(P(lerp(hip, sho, .5)), P(sho), 2.35, 2.6, sh(SHR));
      const span = Math.abs(P(J.shB)[0] - P(J.shA)[0]);
      if (span > 1.2) {
        const sx = [P(out(J.shA, -.9)), P(out(J.shB, .9))], cx = (sx[0][0] + sx[1][0]) / 2, half = Math.max(1, Math.abs(sx[1][0] - sx[0][0]) / 2);
        const shade = R => (X) => pickTone(R, lightAt(Math.max(-.95, Math.min(.95, ((X + .5 - ox) / u - cx) / half)), -.1));
        poly([out(J.hipA, -.7), out(J.hipB, .7), out(waistB, .8), out(waistA, -.8)].map(P), shade(SHO));
        poly([out(waistA, -.8), out(waistB, .8), out(J.shB, .9), out(J.shA, -.9)].map(P), shade(SHR));
        ell(P(J.shA), 1.2, 1.2, sh(SHR)); ell(P(J.shB), 1.2, 1.2, sh(SHR));
      }
      cap(P(sho), P(J.neck), 1, .9, sh(SK));
      // A collar in the trim colour where the shirt meets the neck.
      ell(P(lerp(sho, J.neck, .62)), 1.1, .45, () => t.trim);
    } });
    // The head: front on, side on or from behind, from where it looks.
    parts.push({ d: J.head[1] + .5, paint: () => {
      const hc = P(J.head), nk = P(J.neck), ux = hc[0] - nk[0], uy = hc[1] - nk[1], ul = Math.hypot(ux, uy) || 1, up = [ux / ul, uy / ul];
      const lt = [-up[1], up[0]], fx = J.face[0], fy = J.face[1];
      const front = fy > .5, away = fy < -.45, side = fx >= 0 ? 1 : -1, fw = [lt[0] * side, lt[1] * side];
      const HR = [darker(t.hair, .55), t.hairD, t.hair, t.hairL], style = look.hair | 0, long = style === 3 || style === 8;
      ell(hc, 2.45, 2.75, (nx, ny, X, Y) => {
        const along = nx * up[0] + ny * up[1], across = nx * lt[0] + ny * lt[1], toward = nx * fw[0] + ny * fw[1];
        let hair;
        if (style === 5) hair = false;
        else if (away) hair = along > (long ? -.9 : -.45);
        else if (front) hair = style === 0 ? along > .55 && (X + Y) % 2 : along > .42 || (long && Math.abs(across) > .72 && along > -.6);
        else hair = style === 0 ? along > .5 && (X + Y) % 2 : along > .3 || (-toward > (long ? .25 : .55) && along > -.45);
        if (acc.headband && !away && along > .22 && along < .44) return '#f4f2e8';
        if (!hair && look.beard && !away && along < -.38 && (front || toward > -.2)) return noise(X, Y) < .5 ? t.stubble : t.hairD;
        return hair ? pickTone(HR, lightAt(nx, ny) - (noise(X, Y) < .2 ? .3 : 0)) : pickTone(SK, lightAt(nx, ny));
      });
      const at = (a, b) => [hc[0] + lt[0] * a + up[0] * b, hc[1] + lt[1] * a + up[1] * b];
      if (front) {
        const sx = Math.max(-.6, Math.min(.6, fx)) * .6;
        ell(at(-.95 + sx, .15), .42, .42, () => t.eye); ell(at(.95 + sx, .15), .42, .42, () => t.eye);
        if (J.mouth) ell(at(sx, -1.25), .7, .5, () => '#5a2a22'); else ell(at(sx, -1.2), .55, .22, () => t.lip);
      } else if (!away) {
        pt.dot([hc[0] + fw[0] * 1.3 + up[0] * .15, hc[1] + fw[1] * 1.3 + up[1] * .15], t.eye);
        pt.dot([hc[0] + fw[0] * 2.4 - up[0] * .7, hc[1] + fw[1] * 2.4 - up[1] * .7], t.skinD);
        if (J.mouth) ell([hc[0] + fw[0] * 1.7 - up[0] * 1.3, hc[1] + fw[1] * 1.7 - up[1] * 1.3], .5, .4, () => '#5a2a22');
      }
    } });
    parts.sort((a, b) => a.d - b.d).forEach(q => q.paint());
    return pt.finish();
  }
  function tones(look, kit, acc, nation, pants, outfit) {
    const skin = SKIN[look.skin] || SKIN[1], hc = (HAIR[look.hairColor] || HAIR[0]).slice(0, 7);
    const bottom = outfit && outfit.bottom, long = !!bottom && bottom.look !== 'shorts';
    const top = outfit && outfit.top;
    const shirt = top ? top.color : kit[0];
    const shorts = bottom ? bottom.color : pants || (kit[1] === kit[0] ? darker(kit[0], .7) : kit[1]);
    const boot = outfit ? (outfit.shoes ? outfit.shoes.color : '#f4f2e8') : acc.goldBoots ? '#d9a441' : acc.nationalBoots ? nation[1] : BOOTS[look.boots] || BOOTS[0];
    return {
      skin, skinD: SKIN_DARK[look.skin] || SKIN_DARK[1], skinDD: darker(SKIN_DARK[look.skin] || SKIN_DARK[1], .84), skinL: mix(skin, '#ffffff', .14),
      lip: mix(darker(skin, .72), '#a0463a', .35), eye: '#22201c',
      hair: hc, hairD: darker(hc, .7), hairL: mix(hc, '#ffffff', .25), brow: mix(darker(hc, .8), skin, .45), stubble: mix(skin, darker(hc, .7), .38),
      shirt, shirtD: darker(shirt, .78), shirtL: mix(shirt, '#ffffff', .16), trim: top ? (top.trim || darker(shirt, .72)) : kit[1],
      shorts, shortsD: darker(shorts, .78), shortsL: mix(shorts, '#ffffff', .12), long, bare: !!outfit && !long,
      sock: outfit ? '#f4f2e8' : pants ? darker(pants, .8) : kit[0], sockBand: outfit ? '#f4f2e8' : acc.sockTape ? '#f4f2e8' : kit[1],
      boot, bootD: darker(boot, .68), sole: boot === '#252921' ? '#3d4246' : darker(boot, .5),
      sleeves: top ? !['tee', 'polo', 'jersey'].includes(top.look) : !!acc.longSleeves, top
    };
  }
  // Draws a limb from joint to joint with a w×w brush (side views).
  function limb(r, pts, w, color) {
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= n; s++) r(Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n), w, w, color);
    }
  }
  const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001011001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  function walkerBody(ctx, look, kit, acc = {}, dir = 'down', frame = 0, nation = ['#f4f2e8', '#b8483a'], pants, outfit = null) {
    if (outfit) acc = {};
    const t = tones(look, kit, acc, nation, pants, outfit);
    const f = frame % 4, side = dir === 'left' || dir === 'right', kid = !!look.kid;
    ctx.save();
    if (dir === 'left') { ctx.translate(1, 0); ctx.scale(-1, 1); }
    const r = grid(ctx, -7, -25, 1);
    const bob = f % 2;
    // Rows: head top H, shoulders T, shorts S, knees K; boots always end on row 24.
    const Lo = kid ? { h: 6, th: 4, sh: 2, sw: 3, aw: 1, sl: 2 } : { h: 0, th: 6, sh: 3, sw: 4, aw: 2, sl: 3 };
    const H = Lo.h + bob, T = H + 7, S = T + Lo.th, K = S + Lo.sh;
    const legTop = t.long ? S : K;
    if (!side) {
      const front = dir === 'down';
      // Legs: frame 1 lifts the right foot, frame 3 the left.
      const leg = (x, lift, inner) => {
        const bootTop = 23 - lift, band = Math.min(bootTop - 2, K + (kid ? 1 : 2) + (lift ? 0 : 0));
        for (let y = legTop; y < bootTop; y++) {
          const covered = t.long, sock = !covered && y >= band;
          const c = covered ? t.shorts : sock ? (y === band ? t.sockBand : t.bare ? t.skin : t.sock) : t.skin;
          const cd = covered ? t.shortsD : sock ? (y === band ? darker(t.sockBand, .85) : t.bare ? t.skinD : darker(t.sock, .8)) : t.skinD;
          r(x, y, 2, 1, c); r(inner ? x + 1 : x, y, 1, 1, cd);
        }
        if (!t.long && !kid && !lift) r(x + (inner ? 0 : 1), K + 1, 1, 1, inner ? t.skinL : t.skinD); // knee
        if (t.bare) r(x, bootTop - 1, 2, 1, '#f4f2e8');
        const toe = x < 7 ? x - 1 : x;
        r(toe, bootTop, 3, 2, t.boot);
        r(toe, bootTop + 1, 3, 1, lift ? t.sole : t.bootD);
        if (front && !lift) r(x < 7 ? toe : toe + 2, bootTop, 1, 1, mix(t.boot, '#ffffff', .3));
      };
      leg(5, f === 3 ? 2 : 0, false); leg(8, f === 1 ? 2 : 0, true);
      // Shorts, or the top of trousers
      const sx = 7 - Lo.sw + 1, sw = Lo.sw * 2 - 1;
      r(sx, S, sw, Lo.sh, t.shorts); r(sx + sw - 2, S, 2, Lo.sh, t.shortsD); r(sx, S, 1, Lo.sh, t.shortsL);
      r(7, S + Lo.sh - 1, 1, 1, t.shortsD);
      if (t.long) r(7, S + Lo.sh, 1, 23 - S - Lo.sh, t.shortsD);
      else if (!outfit && t.trim !== t.shorts) { r(sx, S + 1, 1, Lo.sh - 1, t.trim); r(sx + sw - 1, S + 1, 1, Lo.sh - 1, darker(t.trim, .85)); }
      // Arms swing opposite to the legs: the forward hand drops a row, the back hand rises.
      const arm = (x, reach, right) => {
        const handY = S + 1 + reach, w = Lo.aw, inner = right ? x : x + w - 1, outer = right ? x + w - 1 : x;
        // Sloping shoulders: the inner column starts a row below the collar line, the outer one two rows below.
        r(inner, T + 1, 1, Lo.sl - 1, right ? t.shirtD : t.shirt);
        if (w > 1) r(outer, T + 2, 1, Lo.sl - 2, right ? t.shirtD : t.shirt);
        if (!t.sleeves && !t.top) r(x, T + Lo.sl - 1, w, 1, right ? darker(t.trim, .85) : t.trim);
        const fore = t.sleeves ? (right ? t.shirtD : t.shirt) : acc.armSleeve && !right ? INK : right ? t.skinD : t.skin;
        r(x, T + Lo.sl, w, handY - T - Lo.sl, fore);
        if (w > 1 && !t.sleeves) r(right ? x : x + 1, T + Lo.sl, 1, handY - T - Lo.sl, right ? t.skinDD : t.skinD);
        if (acc.nationalWristband) r(x, handY - 1, w, 1, right ? nation[1] : nation[0]);
        r(x, handY, w, 1, acc.gloves ? INK : right ? t.skinD : t.skin);
        if (acc.captainArmband && !right) r(x, T + 2, w, 1, '#e07b39');
      };
      const lx = 7 - Lo.sw - (Lo.aw - 1), rx = 7 + Lo.sw;
      // Torso: broad shoulders narrowing to the waist, lit from the left.
      r(7 - Lo.sw + 1, T, Lo.sw * 2 - 1, 1, t.shirt); r(7 - Lo.sw, T + 1, Lo.sw * 2 + 1, 2, t.shirt); r(7 - Lo.sw + 1, T + 3, Lo.sw * 2 - 1, Lo.th - 3, t.shirt);
      r(7 - Lo.sw + 1, T, 2, 1, t.shirtL); r(7 - Lo.sw, T + 1, 1, 1, t.shirtL);
      r(7 + Lo.sw - 1, T + 1, 2, 2, t.shirtD); r(7 + Lo.sw - 2, T + 3, 2, Lo.th - 3, t.shirtD);
      r(7 - Lo.sw + 1, S - 1, Lo.sw * 2 - 1, 1, darker(t.shirt, .88));
      arm(lx, f === 3 ? 1 : f === 1 ? -1 : 0, false); arm(rx, f === 1 ? 1 : f === 3 ? -1 : 0, true);
      // Neck, collar and chest details
      r(6, T - 1, 3, 1, t.skinD);
      const top = t.top;
      if (front) {
        if (!top) { r(6, T, 3, 1, t.trim); r(7, T, 1, 1, t.skinD); if (!kid) { r(9, T + 1, 1, 1, mix(t.trim, t.shirt, .45)); r(5, T + 1, 1, 1, darker(t.shirt, .9)); } }
        else if (top.look === 'tee') r(6, T, 3, 1, t.shirtD);
        else if (top.look === 'polo') { r(6, T, 3, 1, t.shirtL); r(7, T + 1, 1, 1, '#f4f2e8'); }
        else if (top.look === 'hoodie') { r(5, T, 5, 1, t.shirtD); r(6, T + 1, 1, 2, '#f4f2e8'); r(8, T + 1, 1, 2, '#f4f2e8'); r(6, S - 2, 3, 1, t.shirtD); }
        else if (top.look === 'shirt') { r(6, T, 1, 1, '#f4f2e8'); r(8, T, 1, 1, '#f4f2e8'); r(7, T + 1, 1, Lo.th - 1, t.shirtD); }
        else if (top.look === 'track') { r(6, T, 3, 1, t.shirtD); r(7, T + 1, 1, Lo.th - 1, '#f4f2e8'); r(lx, T, 1, Lo.sl + 2, '#f4f2e8'); }
        else if (top.look === 'jacket') { r(6, T, 3, Lo.th, '#e9e6da'); r(6, T, 1, Lo.th, t.shirtD); r(8, T, 1, Lo.th, t.shirtD); }
        else if (top.look === 'suit') { r(6, T, 3, Lo.th - 1, '#f4f2e8'); r(7, T + 1, 1, Lo.th - 2, '#7a1f2b'); r(5, T, 1, 3, t.shirtD); r(9, T, 1, 3, t.shirtD); }
        else if (top.look === 'jersey') jerseyFront(r, top, t, T, Lo);
        if (outfit && outfit.chain) { r(6, T, 1, 1, outfit.chain.color); r(8, T, 1, 1, outfit.chain.color); r(7, T + 1, 1, 1, outfit.chain.color); }
        if (acc.snood) r(6, T - 1, 3, 2, INK);
      } else {
        if (top && top.look === 'hoodie') { r(5, T, 5, 2, t.shirtD); r(6, T, 3, 1, darker(t.shirt, .65)); }
        else r(6, T, 3, 1, top && top.look !== 'jersey' ? t.shirtD : t.trim);
        if (acc.snood) r(6, T - 1, 3, 1, INK);
        if (top && top.look === 'jersey' && top.pattern === 'stripes') { r(5, T + 1, 1, Lo.th - 1, t.trim); r(9, T + 1, 1, Lo.th - 1, t.trim); }
        // Squad number on the back of a kit or a jersey
        const num = (!top || top.look === 'jersey') && look.number != null && !kid ? String(look.number).slice(0, 2) : '';
        if (num) {
          const w = num.length * 4 - 1, nx = 7 - Math.floor(w / 2), nc = t.trim === t.shirt ? '#f4f2e8' : t.trim;
          [...num].forEach((d, i) => DIGITS[+d].split('').forEach((on, k) => { if (on === '1' && k < 12) r(nx + i * 4 + k % 3, T + 2 + Math.floor(k / 3), 1, 1, nc); }));
        }
      }
      // Head: a 5-wide face with ears, shaded on the right.
      r(6, H, 3, 1, t.skin); r(5, H + 1, 5, 4, t.skin); r(6, H + 5, 3, 1, t.skin);
      r(9, H + 2, 1, 3, t.skinD); r(8, H + 5, 1, 1, t.skinD);
      r(4, H + 3, 1, 1, t.skin); r(10, H + 3, 1, 1, t.skinD);
      if (front) {
        r(6, H + 2, 1, 1, t.brow); r(8, H + 2, 1, 1, t.brow);
        r(6, H + 3, 1, 1, t.eye); r(8, H + 3, 1, 1, t.eye);
        r(7, H + 4, 1, 1, t.skinD); r(5, H + 2, 1, 1, t.skinL);
        r(7, H + 5, 1, 1, t.lip);
        if (look.beard && !kid) {
          const bc = t.hair, b = look.beard;
          if (b === 1) { r(5, H + 4, 1, 1, t.stubble); r(9, H + 4, 1, 1, darker(t.stubble, .9)); r(6, H + 5, 1, 1, t.stubble); r(8, H + 5, 1, 1, t.stubble); }
          if (b === 2) { r(5, H + 4, 1, 1, bc); r(9, H + 4, 1, 1, t.hairD); r(6, H + 5, 3, 1, bc); r(7, H + 5, 1, 1, t.lip); r(6, H + 6, 3, 1, t.hairD); r(6, H + 4, 1, 1, t.stubble); r(8, H + 4, 1, 1, t.stubble); }
          if (b === 3) { r(6, H + 5, 1, 1, bc); r(8, H + 5, 1, 1, bc); r(7, H + 6, 1, 1, bc); }
          if (b === 4) r(6, H + 4, 3, 1, bc);
        }
        if (outfit && outfit.glasses) { const g = outfit.glasses, c = g.look === 'shades' ? '#1c1f22' : g.color; r(6, H + 3, 1, 1, c); r(8, H + 3, 1, 1, c); r(7, H + 3, 1, 1, g.color); r(5, H + 3, 1, 1, g.color); r(9, H + 3, 1, 1, g.color); }
      } else r(6, H + 5, 3, 1, t.skinD);
      if (!(outfit && outfit.hat)) frontHair(r, look.hair, H, t, front);
      else walkerHat(r, outfit.hat, H, 'front');
      if (acc.headband) r(5, H + 1, 5, 1, '#f4f2e8');
      if (acc.hairband) r(5, H, 5, 1, '#e07b39');
    } else {
      // Side view (facing right). Legs and arms are jointed lines, so the stride bends at the knee and elbow.
      const hip = [7, S + Lo.sh - 1], sh = [7, T + 1], k = kid ? 2 : 3;
      const st = kid ? 1 : 0;
      const legs = {
        0: [[[7, K + k - 1], [7, 22]], [[7, K + k - 1], [7, 22]]],
        1: [[[9 - st, K + k - 1], [10 - st, 22]], [[5 + st, K + k - 1], [4 + st, 22]]],
        2: [[[7, K + k - 1], [7, 22]], [[8, K + k - 2], [6, 21]]],
        3: [[[5 + st, K + k - 1], [4 + st, 22]], [[9 - st, K + k - 1], [10 - st, 22]]]
      }[f];
      const arms = {
        0: [[[7, T + 4], [7, S]], [[7, T + 4], [7, S]]],
        1: [[[6, T + 4], [4, S - 1]], [[8, T + 4], [10, S - 2]]],
        2: [[[7, T + 4], [7, S]], [[7, T + 4], [7, S]]],
        3: [[[8, T + 4], [10, S - 2]], [[6, T + 4], [4, S - 1]]]
      }[f];
      const drawLeg = ([knee, ankle], back) => {
        const lc = t.long ? (back ? t.shortsD : t.shorts) : back ? t.skinD : t.skin;
        limb(r, [[hip[0] - 1, hip[1]], [knee[0] - 1, knee[1]]], 2, lc);
        const band = knee[1] + 1;
        const sc = t.long ? lc : t.bare ? lc : back ? darker(t.sock, .78) : t.sock;
        limb(r, [[knee[0] - 1, knee[1]], [ankle[0] - 1, ankle[1] - 1]], 2, sc);
        if (!t.long && !t.bare) r(knee[0] - 1, band, 2, 1, back ? darker(t.sockBand, .8) : t.sockBand);
        if (t.bare) r(ankle[0] - 1, ankle[1] - 1, 2, 1, '#f4f2e8');
        const raised = ankle[1] < 22;
        r(ankle[0] - 1, ankle[1], 3, 2, back ? t.bootD : t.boot);
        r(ankle[0] - 1, ankle[1] + 1, 3, 1, raised ? t.sole : back ? darker(t.bootD, .8) : t.bootD);
        if (!back && !raised) r(ankle[0] + 1, ankle[1], 1, 1, mix(t.boot, '#ffffff', .3));
      };
      const drawArm = ([elbow, wrist], back) => {
        const up = back ? t.shirtD : t.shirt;
        const fore = t.sleeves ? up : acc.armSleeve ? INK : back ? t.skinD : t.skin;
        limb(r, [[sh[0] - 1, sh[1]], [elbow[0] - 1, elbow[1] - 1]], 2, up);
        if (!t.sleeves && !t.top && !back) r(elbow[0] - 1, elbow[1] - 2, 2, 1, t.trim);
        limb(r, [[elbow[0] - 1, elbow[1]], [wrist[0] - 1, wrist[1]]], 2, fore);
        if (acc.nationalWristband && !back) r(wrist[0] - 1, wrist[1], 2, 1, nation[0]);
        r(wrist[0] - 1, wrist[1] + 1, 2, 1, acc.gloves ? INK : back ? t.skinD : t.skin);
        if (acc.captainArmband && !back) r(sh[0] - 1, sh[1] + 1, 2, 1, '#e07b39');
      };
      drawArm(arms[1], true);
      drawLeg(legs[1], true);
      drawLeg(legs[0], false);
      // Shorts and torso, chest to the right
      r(5, S, 5, Lo.sh, t.shorts); r(5, S, 1, Lo.sh, t.shortsL); r(9, S, 1, Lo.sh, t.shortsD);
      if (!t.long && !outfit && t.trim !== t.shorts) r(7, S, 1, Lo.sh, t.trim);
      r(5, T, 5, Lo.th, t.shirt); r(5, T, 2, 1, t.shirtL); r(9, T + 1, 1, Lo.th - 1, t.shirtD); r(5, S - 1, 5, 1, darker(t.shirt, .88));
      if (!kid) r(10, T + 1, 1, 2, t.shirt);
      const top = t.top;
      if (top && top.look === 'hoodie') { r(5, T - 1, 2, 2, t.shirtD); }
      if (top && (top.look === 'suit' || top.look === 'jacket')) { r(9, T, 1, Lo.th - 1, '#e9e6da'); if (top.look === 'suit') r(9, T + 1, 1, 3, '#7a1f2b'); }
      if (top && top.look === 'track') r(9, T, 1, Lo.th, '#f4f2e8');
      if (top && top.look === 'jersey') { r(6, T, 2, 1, t.trim); if (top.pattern === 'stripes') r(7, T + 1, 1, Lo.th - 1, t.trim); if (top.pattern === 'sash') r(7, T + 1, 2, 1, t.trim); }
      drawArm(arms[0], false);
      // Head in profile: nose, ear and jaw
      r(6, T - 1, 2, 1, acc.snood ? INK : t.skinD);
      r(6, H, 3, 1, t.skin); r(5, H + 1, 5, 4, t.skin); r(7, H + 5, 3, 1, t.skin);
      r(10, H + 3, 1, 1, t.skin); r(5, H + 2, 1, 3, t.skinD); r(7, H + 5, 1, 1, t.skinD);
      r(6, H + 3, 1, 1, t.skinDD);
      r(8, H + 2, 1, 1, t.brow); r(8, H + 3, 1, 1, t.eye); r(9, H + 5, 1, 1, t.lip);
      if (look.beard && !kid) {
        const b = look.beard;
        if (b === 1) { r(7, H + 4, 2, 1, t.stubble); r(8, H + 5, 1, 1, t.stubble); }
        if (b === 2) { r(7, H + 4, 1, 2, t.hair); r(8, H + 5, 2, 1, t.hair); r(9, H + 5, 1, 1, t.lip); r(8, H + 4, 1, 1, t.stubble); r(7, H + 6, 3, 1, t.hairD); }
        if (b === 3) { r(9, H + 6, 1, 1, t.hair); r(8, H + 5, 1, 1, t.hair); }
        if (b === 4) r(9, H + 4, 1, 1, t.hair);
      }
      if (outfit && outfit.glasses) { const g = outfit.glasses; r(8, H + 3, 2, 1, g.look === 'shades' ? '#1c1f22' : g.color); r(6, H + 3, 2, 1, g.color); }
      if (!(outfit && outfit.hat)) sideHair(r, look.hair, H, t);
      else walkerHat(r, outfit.hat, H, 'side');
      if (acc.headband) r(5, H + 1, 5, 1, '#f4f2e8');
      if (acc.hairband) r(5, H, 4, 1, '#e07b39');
    }
    ctx.restore();
  }
  // Hair from the front (front = true) or from behind. Rows are relative to the head top H.
  function frontHair(r, style, H, t, front) {
    const c = t.hair, d = t.hairD, l = t.hairL, s = style | 0;
    if (!front) {
      // From behind most styles cover the head down to the nape.
      if (s === 0) { r(5, H, 5, 4, t.stubble); r(6, H, 3, 1, mix(t.stubble, c, .4)); }
      if (s === 1) { r(6, H - 1, 3, 1, c); r(5, H, 5, 4, c); r(6, H + 4, 3, 1, d); r(6, H, 1, 1, l); }
      if (s === 2) { r(5, H - 2, 5, 1, c); r(4, H - 1, 7, 5, c); r(5, H + 4, 5, 1, d); for (let i = 0; i < 6; i++) r(4 + (i * 3) % 7, H - 1 + i % 5, 1, 1, d); r(5, H - 1, 1, 1, l); }
      if (s === 3) { r(6, H - 1, 3, 1, c); r(5, H, 5, 3, c); r(4, H + 2, 7, 6, c); r(7, H + 2, 1, 6, d); r(5, H + 8, 1, 1, d); r(9, H + 8, 1, 1, d); r(5, H, 1, 2, l); }
      if (s === 4) { r(5, H, 5, 5, t.stubble); r(7, H - 3, 1, 8, c); r(7, H - 3, 1, 1, l); }
      if (s === 5) { r(6, H + 1, 1, 1, t.skinL); }
      if (s === 6) { r(5, H, 5, 4, c); r(6, H - 3, 3, 3, c); r(6, H - 3, 1, 1, l); r(8, H - 1, 1, 1, d); r(6, H + 3, 3, 1, d); }
      if (s === 7) { r(5, H - 1, 5, 1, c); r(5, H, 5, 3, c); r(5, H + 3, 5, 1, mix(c, t.skin, .5)); r(6, H - 1, 1, 1, l); }
      if (s === 8) { r(5, H - 1, 5, 1, c); r(4, H, 7, 1, c); r(5, H + 1, 5, 4, c); r(4, H + 1, 1, 4, c); r(10, H + 1, 1, 4, c); for (let x = 4; x <= 10; x += 2) r(x, H + 1, 1, 4, d); r(6, H + 5, 1, 1, c); r(8, H + 5, 1, 1, c); r(5, H - 1, 1, 1, l); }
      if (s === 9) { r(6, H - 2, 3, 1, c); r(5, H - 1, 5, 5, c); r(6, H + 4, 3, 1, d); r(6, H - 2, 1, 1, l); }
      return;
    }
    if (s === 0) { r(5, H, 5, 1, t.stubble); r(6, H, 3, 1, mix(t.stubble, c, .45)); r(5, H + 1, 1, 1, t.stubble); r(9, H + 1, 1, 1, t.stubble); }
    if (s === 1) { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 3, 1, c); r(9, H + 1, 1, 1, c); r(8, H + 1, 1, 1, mix(c, t.skin, .5)); r(6, H, 1, 1, l); }
    if (s === 2) { r(5, H - 2, 5, 1, c); r(4, H - 1, 7, 2, c); r(4, H + 1, 2, 2, c); r(9, H + 1, 2, 2, c); r(6, H + 1, 3, 1, c); r(6, H + 1, 1, 1, d); r(8, H, 1, 1, d); r(5, H - 1, 1, 1, l); r(10, H, 1, 1, d); }
    if (s === 3) { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(4, H + 1, 2, 1, c); r(8, H + 1, 3, 1, c); r(4, H + 2, 1, 6, c); r(10, H + 2, 1, 6, d); r(5, H + 2, 1, 1, d); r(6, H, 1, 1, l); }
    if (s === 4) { r(5, H, 5, 1, t.stubble); r(7, H - 3, 1, 4, c); r(7, H - 3, 1, 1, l); r(5, H + 1, 1, 1, t.stubble); r(9, H + 1, 1, 1, t.stubble); }
    if (s === 5) { r(6, H, 1, 1, t.skinL); }
    if (s === 6) { r(6, H - 3, 3, 2, c); r(6, H - 1, 3, 1, d); r(5, H, 5, 1, c); r(5, H + 1, 1, 1, c); r(9, H + 1, 1, 1, c); r(6, H - 3, 1, 1, l); }
    if (s === 7) { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 1, 2, mix(c, t.skin, .5)); r(9, H + 1, 1, 2, mix(c, t.skin, .55)); r(6, H - 1, 1, 1, l); }
    if (s === 8) { r(5, H - 1, 5, 1, c); r(4, H, 7, 1, c); r(5, H + 1, 1, 1, c); r(7, H + 1, 1, 1, c); r(9, H + 1, 1, 1, c); r(4, H + 1, 1, 4, c); r(10, H + 1, 1, 4, d); r(4, H + 3, 1, 1, d); r(10, H + 3, 1, 1, c); r(6, H - 1, 1, 1, l); }
    if (s === 9) { r(7, H - 2, 3, 1, c); r(5, H - 1, 5, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 1, 1, d); r(9, H + 1, 1, 1, d); r(7, H - 2, 1, 1, l); r(6, H - 1, 1, 1, l); }
  }
  // Hair in profile, facing right: it covers the crown and the back of the head (left).
  function sideHair(r, style, H, t) {
    const c = t.hair, d = t.hairD, l = t.hairL, s = style | 0;
    if (s === 0) { r(5, H, 4, 1, t.stubble); r(5, H + 1, 2, 2, t.stubble); r(6, H, 2, 1, mix(t.stubble, c, .45)); }
    if (s === 1) { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 4, 1, c); r(5, H + 2, 1, 2, d); r(6, H + 2, 1, 1, c); r(7, H - 1, 1, 1, l); }
    if (s === 2) { r(5, H - 2, 4, 1, c); r(4, H - 1, 6, 2, c); r(4, H + 1, 4, 1, c); r(4, H + 2, 2, 3, c); r(5, H + 2, 1, 1, d); r(7, H, 1, 1, d); r(5, H - 1, 1, 1, l); }
    if (s === 3) { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(4, H + 1, 5, 1, c); r(4, H + 2, 3, 6, c); r(6, H + 2, 1, 6, d); r(7, H - 1, 1, 1, l); }
    if (s === 4) { r(5, H + 1, 2, 2, t.stubble); r(7, H - 3, 2, 1, c); r(6, H - 2, 3, 1, c); r(5, H - 1, 4, 2, c); r(7, H - 3, 1, 1, l); }
    if (s === 5) { r(7, H, 1, 1, t.skinL); }
    if (s === 6) { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 3, 1, c); r(3, H - 1, 3, 2, c); r(3, H - 1, 1, 1, l); r(5, H - 1, 1, 1, d); }
    if (s === 7) { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 2, 2, mix(c, t.skin, .5)); r(7, H - 1, 1, 1, l); }
    if (s === 8) { r(5, H - 1, 4, 1, c); r(4, H, 6, 1, c); r(4, H + 1, 4, 1, c); for (let x = 4; x <= 6; x++) r(x, H + 2, 1, 3 + (x % 2), x % 2 ? d : c); r(6, H - 1, 1, 1, l); }
    if (s === 9) { r(8, H - 2, 3, 1, c); r(6, H - 1, 4, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 2, 2, d); r(9, H - 2, 1, 1, l); }
  }
  function walkerHat(r, hat, H, view) {
    const c = hat.color, d = darker(c, .74), l = mix(c, '#ffffff', .2);
    if (view === 'side') {
      if (hat.look === 'cap') { r(5, H - 1, 4, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 2, 1, c); r(9, H + 1, 3, 1, d); r(6, H - 1, 1, 1, l); }
      if (hat.look === 'beanie') { r(6, H - 2, 3, 1, c); r(5, H - 1, 5, 2, c); r(5, H + 1, 5, 1, d); r(6, H - 2, 1, 1, l); }
      if (hat.look === 'bucket') { r(6, H - 1, 4, 1, c); r(5, H, 5, 1, c); r(4, H + 1, 8, 1, d); }
      if (hat.look === 'fedora') { r(6, H - 2, 4, 1, c); r(5, H - 1, 5, 1, c); r(5, H, 5, 1, INK); r(3, H + 1, 9, 1, d); }
      return;
    }
    if (hat.look === 'cap') { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(5, H + 1, 5, 1, view === 'front' ? d : c); r(6, H - 1, 1, 1, l); }
    if (hat.look === 'beanie') { r(6, H - 2, 3, 1, c); r(5, H - 1, 5, 2, c); r(5, H + 1, 5, 1, d); r(6, H - 2, 1, 1, l); }
    if (hat.look === 'bucket') { r(6, H - 1, 3, 1, c); r(5, H, 5, 1, c); r(4, H + 1, 7, 1, d); }
    if (hat.look === 'fedora') { r(6, H - 2, 3, 1, c); r(5, H - 1, 5, 1, c); r(5, H, 5, 1, INK); r(3, H + 1, 9, 1, d); }
  }
  // Top-down car. dir: left, right, up, down.
  // A small dog for the city, seen from the side (up and down reuse its last facing).
  function dog(ctx, x, y, face = 1, frame = 0, coat = '#b98a56') {
    const dark = darker(coat, .7), f = Math.floor(frame) % 4;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(face < 0 ? -1 : 1, 1);
    ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 2, 0, 0, Math.PI * 2); ctx.fill();
    const legs = [[-5, f === 1 ? -1 : 0], [-3, f === 3 ? -1 : 0], [2, f === 3 ? -1 : 0], [4, f === 1 ? -1 : 0]];
    for (const [lx, up] of legs) { ctx.fillStyle = lx === -3 || lx === 2 ? dark : coat; ctx.fillRect(lx, -4 + up, 2, 4 + up * 0); }
    ctx.fillStyle = coat; ctx.fillRect(-6, -9, 12, 5);
    ctx.fillStyle = dark; ctx.fillRect(-6, -5, 12, 1);
    ctx.fillStyle = coat; ctx.fillRect(4, -13, 5, 5); ctx.fillRect(8, -11, 3, 3);
    ctx.fillStyle = '#252921'; ctx.fillRect(10, -11, 1, 1); ctx.fillRect(6, -12, 1, 1);
    ctx.fillStyle = dark; ctx.fillRect(4, -14, 2, 3);
    ctx.fillStyle = '#b8483a'; ctx.fillRect(4, -9, 3, 1);
    ctx.fillStyle = coat; const wag = f % 2 ? -1 : 0; ctx.fillRect(-8, -11 + wag, 2, 2); ctx.fillRect(-7, -10, 2, 2);
    ctx.restore();
  }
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
    const tri = (pts, color) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([a, b]) => ctx.lineTo(x + a * w, y + b * h)); ctx.fill(); };
    const line = (a, b, c, d, color, t) => { ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, t * h); ctx.beginPath(); ctx.moveTo(x + a * w, y + b * h); ctx.lineTo(x + c * w, y + d * h); ctx.stroke(); };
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
      // The other World Cup nations (D49): simple, recognisable versions at small sizes.
      case 'SUI': rect(0, 0, 1, 1, R); rect(.42, .2, .16, .6, W); rect(.27, .4, .46, .2, W); break;
      case 'DEN': rect(0, 0, 1, 1, R); rect(.3, 0, .12, 1, W); rect(0, .42, 1, .16, W); break;
      case 'SWE': rect(0, 0, 1, 1, '#2f6aa8'); rect(.3, 0, .14, 1, Y); rect(0, .41, 1, .18, Y); break;
      case 'AUT': horiz([R, W, R]); break;
      case 'TUR': rect(0, 0, 1, 1, R); circle(.38, .5, .27, W); circle(.44, .5, .22, R); star(.62, .5, .14, W); break;
      case 'UKR': horiz(['#2f6aa8', Y], [1, 1]); break;
      case 'SRB': horiz([R, B, W]); break;
      case 'POL': horiz([W, R], [1, 1]); break;
      case 'SCO': rect(0, 0, 1, 1, '#2f6aa8'); line(0, 0, 1, 1, W, .14); line(0, 1, 1, 0, W, .14); break;
      case 'CZE': horiz([W, R], [1, 1]); tri([[0, 0], [.5, .5], [0, 1]], B); break;
      case 'HUN': horiz([R, W, G]); break;
      case 'WAL': horiz([W, G], [1, 1]); rect(.3, .3, .4, .3, R); rect(.62, .22, .1, .12, R); rect(.24, .58, .08, .14, R); rect(.6, .58, .08, .14, R); break;
      case 'GRE': for (let i = 0; i < 9; i++) rect(0, i / 9, 1, 1 / 9, i % 2 ? W : '#4a78c0'); rect(0, 0, .38, 5 / 9, '#4a78c0'); rect(.15, 0, .08, 5 / 9, W); rect(0, 2 / 9, .38, 1 / 9, W); break;
      case 'IRL': vert([G, W, '#e07b39']); break;
      case 'URU': for (let i = 0; i < 9; i++) rect(0, i / 9, 1, 1 / 9, i % 2 ? '#4a78c0' : W); rect(0, 0, .4, 5 / 9, W); circle(.2, .28, .16, Y); break;
      case 'COL': horiz([Y, B, R], [2, 1, 1]); break;
      case 'ECU': horiz([Y, B, R], [2, 1, 1]); circle(.5, .45, .12, '#8a5a2b'); break;
      case 'PAR': horiz([R, W, B]); circle(.5, .5, .1, Y); break;
      case 'CHI': horiz([W, R], [1, 1]); rect(0, 0, .34, .5, B); star(.17, .25, .14, W); break;
      case 'PER': vert([R, W, R]); break;
      case 'VEN': horiz([Y, B, R]); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * .8 / 6); rect(.5 + Math.cos(a) * .2 - .02, .62 + Math.sin(a) * .3 - .03, .04, .06, W); } break;
      case 'BOL': horiz([R, Y, G]); break;
      case 'CAN': rect(0, 0, 1, 1, W); rect(0, 0, .26, 1, R); rect(.74, 0, .26, 1, R); star(.5, .48, .3, R); rect(.48, .6, .04, .22, R); break;
      case 'PAN': rect(0, 0, 1, 1, W); rect(.5, 0, .5, .5, R); rect(0, .5, .5, .5, B); star(.25, .25, .16, B); star(.75, .75, .16, R); break;
      case 'CRC': horiz([B, W, R, W, B], [1, 1, 2, 1, 1]); break;
      case 'JAM': rect(0, 0, 1, 1, Y); tri([[.08, 0], [.92, 0], [.5, .4]], G); tri([[.08, 1], [.92, 1], [.5, .6]], G); tri([[0, .1], [0, .9], [.42, .5]], K); tri([[1, .1], [1, .9], [.58, .5]], K); break;
      case 'HON': horiz(['#4a9ad8', W, '#4a9ad8']); for (const [a, b] of [[.5, .5], [.38, .42], [.62, .42], [.38, .58], [.62, .58]]) rect(a - .02, b - .03, .04, .06, '#4a9ad8'); break;
      case 'ALG': rect(0, 0, .5, 1, G); rect(.5, 0, .5, 1, W); circle(.5, .5, .26, R);
        for (const [cx, col] of [[.5, W], [0, G]]) { ctx.save(); ctx.beginPath(); ctx.rect(x + w * cx, y, w * .5, h); ctx.clip(); circle(.57, .5, .21, col); ctx.restore(); }
        star(.62, .5, .1, R); break;
      case 'CMR': vert([G, R, Y]); star(.5, .5, .16, Y); break;
      case 'GHA': horiz([R, Y, G]); star(.5, .5, .16, K); break;
      case 'MLI': vert([G, Y, R]); break;
      case 'TUN': rect(0, 0, 1, 1, R); circle(.5, .5, .3, W); circle(.5, .5, .2, R); circle(.55, .5, .17, W); star(.56, .5, .1, R); break;
      case 'RSA': horiz([R, W, B], [2, 1, 2]); rect(0, .4, 1, .2, G); tri([[0, .08], [.42, .5], [0, .92]], Y); tri([[0, .2], [.3, .5], [0, .8]], K); break;
      case 'BFA': horiz([R, G], [1, 1]); star(.5, .5, .16, Y); break;
      case 'IRN': horiz([G, W, R]); circle(.5, .5, .1, R); break;
      case 'AUS': case 'NZL': rect(0, 0, 1, 1, '#1f3a78'); rect(0, 0, .5, .5, '#1f3a78'); line(0, 0, .5, .5, W, .1); line(0, .5, .5, 0, W, .1); rect(.21, 0, .08, .5, W); rect(0, .21, .5, .08, W); rect(.23, 0, .04, .5, R); rect(0, .23, .5, .04, R);
        if (id === 'AUS') { star(.25, .76, .14, W); star(.78, .25, .08, W); star(.7, .55, .08, W); star(.86, .65, .08, W); star(.78, .85, .08, W); }
        else { star(.78, .25, .09, R); star(.68, .52, .09, R); star(.88, .48, .09, R); star(.78, .8, .09, R); }
        break;
      case 'KSA': rect(0, 0, 1, 1, '#1f6b3a'); rect(.22, .3, .56, .14, W); rect(.25, .62, .5, .05, W); break;
      case 'UZB': horiz(['#2fa0c8', W, G]); rect(0, .32, 1, .04, R); rect(0, .64, 1, .04, R); circle(.14, .17, .1, W); break;
      case 'QAT': rect(0, 0, 1, 1, '#7a1f3a'); rect(0, 0, .3, 1, W); for (let i = 0; i < 9; i++) tri([[.3, i / 9], [.4, (i + .5) / 9], [.3, (i + 1) / 9]], W); break;
      case 'IRQ': horiz([R, W, K]); rect(.32, .42, .36, .14, G); break;
      case 'JOR': horiz([K, W, G]); tri([[0, 0], [.45, .5], [0, 1]], R); star(.15, .5, .09, W); break;
      case 'UAE': horiz([G, W, K]); rect(0, 0, .26, 1, R); break;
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
      const longSleeve = !['tee', 'polo', 'jersey'].includes(item.look);
      if (longSleeve) { r(1, 9, 3, 4, c); r(12, 9, 3, 4, c); }
      if (item.look === 'hoodie') { r(5, 1, 6, 3, d); r(7, 5, 1, 3, '#f4f2e8'); r(5, 10, 6, 3, d); }
      if (item.look === 'shirt' || item.look === 'polo') { r(6, 3, 1, 2, '#f4f2e8'); r(9, 3, 1, 2, '#f4f2e8'); r(8, 4, 1, 9, d); }
      if (item.look === 'track') { r(8, 3, 1, 11, '#f4f2e8'); r(1, 5, 1, 8, '#f4f2e8'); r(14, 5, 1, 8, '#f4f2e8'); }
      if (item.look === 'jacket') { r(7, 3, 2, 11, '#f4f2e8'); r(6, 3, 1, 11, d); r(9, 3, 1, 11, d); }
      if (item.look === 'suit') { r(7, 3, 2, 8, '#f8f7f2'); r(7, 4, 2, 5, '#7a1f2b'); r(6, 3, 1, 11, d); r(9, 3, 1, 11, d); }
      if (item.look === 'jersey') {
        const tr = item.trim || d;
        r(6, 3, 4, 1, tr); r(7, 4, 2, 1, tr); r(1, 8, 3, 1, tr); r(12, 8, 3, 1, tr);
        if (item.pattern === 'stripes') { r(5, 5, 1, 9, tr); r(8, 5, 1, 9, tr); r(11, 5, 1, 9, tr); }
        else if (item.pattern === 'sash') for (let i = 0; i < 9; i++) r(4 + Math.floor(i * 7 / 8), 5 + i, 2, 1, tr);
        else { r(10, 6, 2, 2, tr); r(5, 6, 1, 1, tr); }
      }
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
    // Legends' memorabilia (D43): frames, a signed ball on a stand, a golden boot on a plinth.
    if (kind === 'gear' && item.legend) {
      const gold = '#d9a441', gd = darker(gold, .7);
      if (item.id === 'lg-king-ball') { r(5, 2, 6, 6, '#f4f2e8'); r(4, 3, 8, 4, '#f4f2e8'); r(7, 4, 2, 2, '#252921'); r(5, 3, 1, 1, '#252921'); r(10, 5, 1, 1, '#252921'); r(6, 5, 1, 1, '#3a5ba0'); r(6, 9, 4, 2, gd); r(4, 11, 8, 3, gold); return; }
      if (item.id === 'lg-cr7-boot') { r(3, 4, 7, 5, gold); r(3, 2, 3, 2, gold); r(9, 7, 4, 2, gold); r(4, 5, 4, 1, '#f2dc8a'); r(3, 9, 10, 1, gd); r(4, 11, 8, 3, '#3f454f'); r(5, 12, 6, 1, gold); return; }
      r(1, 1, 14, 14, gd); r(2, 2, 12, 12, gold); r(3, 3, 10, 10, '#2a2f37');
      if (item.id === 'lg-mag-frame') { r(5, 5, 6, 7, '#f2c94c'); r(3, 5, 2, 3, '#f2c94c'); r(11, 5, 2, 3, '#f2c94c'); r(7, 5, 2, 1, '#2f8f5b'); r(7, 7, 2, 3, '#2f8f5b'); }
      else if (item.id === 'lg-ram-band') { r(4, 7, 8, 3, '#f2c94c'); r(6, 8, 4, 1, '#252921'); }
      else { r(3, 10, 10, 3, '#3c7a4a'); r(9, 4, 2, 2, '#f4f2e8'); r(8, 6, 2, 3, '#2a4a9a'); r(5, 5, 2, 2, '#f4f2e8'); }
      return;
    }
    // Gear: a generic product box tinted by name.
    const tint = ['#2f5f8a', '#b8483a', '#3c7a4a', '#5b3a6e', '#d9a441', '#3f454f'][(item.name || '').length % 6];
    r(2, 3, 12, 11, tint); r(2, 3, 12, 2, darker(tint, .7)); r(4, 7, 8, 4, '#f4f2e8'); r(5, 8, 6, 2, darker(tint, .9));
    if (item.style >= 4) { r(12, 1, 2, 2, '#f2c94c'); r(13, 0, 1, 1, '#f2c94c'); }
  }
  return { walker, car, dog, grid, C, SKIN, HAIR, BOOTS, HAIR_NAMES, BEARD_NAMES, darker, mix, portrait, runner, dot, ball, keeper, goalie, flag, badge, turf, hturf, icon, player };
})();
