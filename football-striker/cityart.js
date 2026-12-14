/* Football Striker: what makes each country's cities look like that country.
   A theme per country sets the ground (grass or bare earth), pavements, road markings,
   architecture (roof, wall and window styles), how homes are laid out, trees, street
   furniture, an iconic landmark and one special district. World.js reads these while it
   builds and paints a city; the sprites below are drawn once and cached. */
const StrikerCityArt = (() => {
  const A = StrikerArt, darker = A.darker, mix = A.mix;
  const T = 16;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const cache = {};
  const sprite = (key, w, h, paint) => { if (!cache[key]) { const c = canvas(w, h); paint(c.getContext('2d'), w, h); cache[key] = c; } return cache[key]; };
  const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const circle = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const ellipse = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const shadow = (g, x, y, rx, ry) => ellipse(g, x, y, rx, ry, '#00000030');
  const rngOf = seed => { let s = (seed >>> 0) || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909); s ^= s >>> 16; return (s >>> 0) / 4294967296; }; };

  // ---------- Themes ----------
  // arch: roof family; face: wall finish; win: window style; res: how homes fill a block.
  const THEMES = {
    ENG: { grass: '#5a8c48', border: 'hedge', walk: 'flags', plaza: 'york', road: { base: '#4a4e51', line: 'dash' }, arch: 'gable', face: 'brick', win: 'sash', walls: ['#9c5444', '#a8604a', '#8a4a3e', '#b06a52', '#94584a'], roofs: ['#4a5058', '#555a62', '#3f454f'], trim: '#f4f2e8', doors: ['#2f4f6f', '#7a1f2b', '#2f6b5e', '#252921'], chimneys: true, res: 'terrace', trees: ['oak', 'round'], lamp: 'heritage', props: ['phonebox', 'postbox'], landmark: 'bigben', district: 'gardensquare', taxi: '#252921', bus: '#c8312a', lht: true },
    ESP: { grass: '#8a9a56', border: 'wall', borderColor: '#d8c8a8', walk: 'panot', plaza: 'terracotta', road: { base: '#4d4f50', line: 'dash' }, arch: 'barrel', face: 'stucco', win: 'shutter', shutter: '#7a5434', balcony: true, walls: ['#efe0c4', '#e8cfa8', '#f2e6d2', '#dcc29a', '#e8d6b8'], roofs: ['#c0683f', '#b55e3a', '#cc7a4c'], trim: '#f4efe2', doors: ['#5c3d2a', '#7a5434'], res: 'eixample', trees: ['orange', 'plane'], lamp: 'ornate', props: ['cafe', 'kiosk'], landmark: 'cathedral', district: 'plazamayor', taxi: '#f4f2e8', bus: '#c8312a' },
    FRA: { grass: '#6a9450', border: 'fence', walk: 'grey', plaza: 'gravel', road: { base: '#474b4e', line: 'dash' }, arch: 'mansard', face: 'stone', win: 'french', walls: ['#e8dcc0', '#efe5cf', '#dfd0b0', '#e6d8bc'], roofs: ['#6f7d8a', '#7a8794', '#66737f'], trim: '#f4efe2', doors: ['#2f4f6f', '#252921', '#3c5a4a'], res: 'perimeter', trees: ['plane', 'round'], lamp: 'ornate', props: ['morris', 'cafe'], landmark: 'eiffel', district: 'jardin', taxi: '#252921', bus: '#2f6b8a' },
    GER: { grass: '#557f45', border: 'hedge', walk: 'cobble', plaza: 'cobbledark', road: { base: '#45494c', line: 'dash', bike: '#a84a3c' }, arch: 'steep', face: 'timber', win: 'plain', walls: ['#f0e6d0', '#e6d6b8', '#efe0c8', '#e8d0b0', '#f2ead8'], roofs: ['#a8442f', '#9a3e2c', '#b5533a'], trim: '#f4f2e8', doors: ['#5c3d2a', '#3c5a4a'], res: 'perimeter', trees: ['linden', 'pine'], lamp: 'classic', props: ['litfass', 'bikes'], landmark: 'gate', district: 'beergarden', taxi: '#efe6c8', bus: '#f2c230' },
    ITA: { grass: '#7d9450', border: 'wall', borderColor: '#d8b88a', walk: 'sampietrini', plaza: 'cotto', road: { base: '#4c4e4f', line: 'dash' }, arch: 'barrel', face: 'stucco', win: 'shutter', shutter: '#3c6a44', balcony: true, walls: ['#e8b27a', '#d9946a', '#f0c890', '#e6a070', '#f2d6a8', '#d8805a'], roofs: ['#b5583a', '#a84f34', '#c06640'], trim: '#f2e6cc', doors: ['#5c3d2a'], res: 'perimeter', trees: ['cypress', 'stonepine'], lamp: 'ornate', props: ['vespa', 'cafe'], landmark: 'colosseum', district: 'piazza', taxi: '#f4f2e8', bus: '#e07b39' },
    POR: { grass: '#7f9a55', border: 'wall', borderColor: '#efe8d8', walk: 'calcada', plaza: 'calcada', road: { base: '#4d4f50', line: 'dash' }, arch: 'barrel', face: 'azulejo', win: 'plain', balcony: true, walls: ['#f4f2e8', '#f2d88a', '#e8a890', '#9fc8d8', '#f0e4c8'], roofs: ['#c0683f', '#b55e3a', '#c97a4e'], trim: '#f4f2e8', doors: ['#2f6b5e', '#7a1f2b'], res: 'perimeter', trees: ['jacaranda', 'round'], lamp: 'ornate', props: ['tramstop', 'cafe'], landmark: 'belem', district: 'miradouro', taxi: '#252921', bus: '#f2c230' },
    NED: { grass: '#5f9a4a', border: 'hedge', walk: 'klinker', plaza: 'klinker', road: { base: '#4a4e51', line: 'dash', bike: '#b04a3c' }, arch: 'canal', face: 'brick', win: 'sash', walls: ['#6a3a30', '#7a4436', '#5a3028', '#8a5040', '#4a2c26'], roofs: ['#3f3a3a', '#4a3f3a', '#3a3f46'], trim: '#f4f2e8', doors: ['#2f4f3a', '#252921', '#2f4f6f'], res: 'canalrow', trees: ['willow', 'round'], lamp: 'classic', props: ['bikes', 'bikes'], landmark: 'windmill', district: 'canal', taxi: '#252921', bus: '#e8e4d8' },
    BEL: { grass: '#5d8a4a', border: 'hedge', walk: 'bluecobble', plaza: 'bluecobble', road: { base: '#474a4e', line: 'dash' }, arch: 'stepped', face: 'brick', win: 'sash', walls: ['#c8a070', '#a8704a', '#d8c0a0', '#8a5a40', '#b88a60'], roofs: ['#4a4f58', '#5a4a44', '#44484f'], trim: '#efe6d0', doors: ['#3c2a22', '#2f4f6f'], res: 'terrace', trees: ['round', 'linden'], lamp: 'classic', props: ['frites', 'bikes'], landmark: 'atomium', district: 'grandplace', taxi: '#252921', bus: '#e8c44a' },
    CRO: { grass: '#668f4c', border: 'wall', borderColor: '#e8e2d4', walk: 'limestone', plaza: 'limestone', road: { base: '#4b4d4f', line: 'dash' }, arch: 'barrel', face: 'stucco', win: 'shutter', shutter: '#5a7a4a', walls: ['#f2ece0', '#e8dcc8', '#efe2c8', '#e0d4bc', '#f0d8b8'], roofs: ['#c0683f', '#b0583a', '#b86440'], trim: '#f4f2e8', doors: ['#5c3d2a'], res: 'perimeter', trees: ['cypress', 'pine'], lamp: 'classic', props: ['cafe', 'kiosk'], landmark: 'stmark', district: 'piazza', taxi: '#2f5f8a', bus: '#2f5f8a' },
    BRA: { grass: '#4f9a42', border: 'hedge', walk: 'wave', plaza: 'pedra', road: { base: '#4a4c4d', line: 'dash' }, arch: 'flat', face: 'stucco', win: 'small', tank: '#3f7fb8', walls: ['#f2c94c', '#4fb3a0', '#e07b39', '#e8a0b8', '#8fc1e3', '#b9d24a', '#f4f2e8'], roofs: ['#a8a49a', '#b8b4aa', '#9c9890'], trim: '#f4f2e8', doors: ['#2f5f8a', '#b8483a', '#3c7a4a'], res: 'dense', trees: ['tropical', 'palm'], lamp: 'modern', props: ['coconut', 'kiosk'], landmark: 'redeemer', district: 'favela', taxi: '#f2c94c', bus: '#2f6b5e' },
    ARG: { grass: '#7e9a52', border: 'fence', walk: 'vainilla', plaza: 'redbrick', road: { base: '#484b4d', line: 'dash' }, arch: 'colonial', face: 'stone', win: 'french', walls: ['#e8d8c0', '#d8c0a0', '#c9b090', '#efe4d2', '#d8b8a0'], roofs: ['#b9b0a0', '#a8a090', '#c4bba8'], trim: '#f4efe2', doors: ['#5c3d2a', '#252921'], res: 'perimeter', trees: ['jacaranda', 'plane'], lamp: 'ornate', props: ['kiosk', 'cafe'], landmark: 'obelisk', district: 'caminito', taxi: '#252921', taxiTop: '#f2c230', bus: '#e07b39' },
    USA: { grass: '#6a9a4f', border: 'fence', walk: 'concrete', plaza: 'concrete', road: { base: '#3f4245', line: 'yellow' }, arch: 'shingle', face: 'siding', win: 'sash', walls: ['#e8e4d8', '#b9c8d4', '#d8c8a8', '#a8b8a0', '#f2ece0', '#c9a88a'], roofs: ['#5a5550', '#4a4f58', '#6b5a4a'], trim: '#f4f2e8', doors: ['#7a1f2b', '#2f4f6f', '#252921'], res: 'suburb', trees: ['maple', 'oak'], lamp: 'cobra', props: ['hydrant', 'mailbox'], landmark: 'liberty', district: 'downtown', taxi: '#f2c230', bus: '#e8e4d8' },
    MEX: { grass: '#9a9a5a', border: 'wall', borderColor: '#d8a890', walk: 'pinkstone', plaza: 'cantera', road: { base: '#4a4b4c', line: 'yellowdash' }, arch: 'flat', face: 'stucco', win: 'small', tank: '#252921', walls: ['#e8a0b8', '#f2c94c', '#4fb3a0', '#e07b39', '#8fc1e3', '#c96b8a', '#f4f2e8', '#b8483a'], roofs: ['#b8aa98', '#a89a88', '#c4b4a0'], trim: '#f4f2e8', doors: ['#5c3d2a', '#2f5f8a'], res: 'dense', trees: ['jacaranda', 'palm'], lamp: 'ornate', props: ['tacos', 'cactus'], landmark: 'pyramid', district: 'zocalo', taxi: '#e8a0b8', bus: '#b9d24a' },
    NGA: { grass: '#6a9248', earth: '#b8754a', border: 'wall', borderColor: '#c8a078', walk: 'dust', plaza: 'packed', road: { base: '#55524f', line: 'faded', sand: '#c49a70' }, arch: 'zinc', face: 'plaster', win: 'louvre', walls: ['#e8d8b0', '#c9e0c8', '#f2e6c8', '#d8a878', '#a8c8e0', '#e8c8c0'], roofs: ['#8a8d90', '#9a7a5a', '#7a7d80', '#a06a48'], trim: '#f4f2e8', doors: ['#2f5f8a', '#5c3d2a', '#3c7a4a'], res: 'compound', trees: ['mango', 'palm'], lamp: 'modern', props: ['umbrella', 'okada'], landmark: 'zuma', district: 'market', taxi: '#f2c230', bus: '#f2c230', busStripe: true },
    SEN: { grass: '#8a9a50', earth: '#d4b47e', border: 'wall', borderColor: '#e8d0a0', walk: 'dust', plaza: 'sand', road: { base: '#57534e', line: 'faded', sand: '#dcc08a' }, arch: 'zinc', face: 'plaster', win: 'louvre', walls: ['#f2e6c8', '#e8c890', '#f4f2e8', '#d8a070', '#9fc8d8', '#c8d8a0'], roofs: ['#8a8d90', '#a08060', '#7a7d80'], trim: '#f4f2e8', doors: ['#3f7fb8', '#3c7a4a', '#b8483a'], res: 'compound', trees: ['baobab', 'palm'], lamp: 'modern', props: ['fabric', 'umbrella'], landmark: 'renaissance', district: 'market', taxi: '#f2c230', taxiTop: '#252921', bus: '#3f7fb8', busStripe: true },
    MAR: { grass: '#9aa25a', earth: '#d8b27c', border: 'wall', borderColor: '#d8a070', walk: 'terracotta', plaza: 'zellige', road: { base: '#4f4e4c', line: 'dash' }, arch: 'riad', face: 'white', win: 'arch', walls: ['#f4efe4', '#efe6d4', '#e8d8c0', '#f2ece0', '#e8c8a0'], roofs: ['#e8e0d0', '#efe6d6', '#ddd2bc'], trim: '#3c7a6a', doors: ['#3c7a6a', '#7a4a2a', '#2f5f8a'], res: 'medina', trees: ['datepalm', 'orange'], lamp: 'lantern', props: ['spices', 'rugs'], landmark: 'minaret', district: 'souk', taxi: '#c8312a', bus: '#e8e4d8' },
    JPN: { grass: '#6f9256', border: 'hedge', walk: 'tenji', plaza: 'granite', road: { base: '#474b4f', line: 'solid' }, arch: 'kawara', face: 'wood', win: 'shoji', walls: ['#e8e0d0', '#d8cfc0', '#efe8da', '#c9bfae', '#e0d6c4'], roofs: ['#3f4a5a', '#4a5560', '#36404c'], trim: '#5a4030', doors: ['#8a6a4a', '#5a4030'], res: 'dense', trees: ['blossom', 'jpine'], lamp: 'modern', props: ['vending', 'bikes'], landmark: 'pagoda', district: 'shrine', taxi: '#2f4f6f', bus: '#e8e4d8', lht: true },
    KOR: { grass: '#6f9258', border: 'hedge', walk: 'interlock', plaza: 'granite', road: { base: '#45484c', line: 'yellow' }, arch: 'hanok', face: 'white', win: 'shoji', walls: ['#efe8da', '#e8e0d0', '#f2ece0', '#dcd2c0'], roofs: ['#3f454f', '#4a505a', '#383d45'], trim: '#6a4a32', doors: ['#7a5434', '#5a4030'], res: 'apartments', trees: ['ginkgo', 'blossom'], lamp: 'modern', props: ['pojang', 'vending'], landmark: 'palacegate', district: 'hanok', taxi: '#e07b39', bus: '#3c7a4a' }
  };
  const theme = country => THEMES[country] || THEMES.ENG;

  // ---------- Ground patterns (aligned to the map so they run on across tiles) ----------
  // Each is a small repeating canvas; the painter fills tiles with it.
  function pattern(kind) {
    return sprite('pat-' + kind, 32, 32, (g, W, H) => {
      const r = rngOf(kind.length * 977 + kind.charCodeAt(0) * 31);
      const slabs = (size, base, joint, vary = .05, stagger = false) => {
        for (let y = 0; y < H; y += size) for (let x = 0; x < W; x += size) {
          const off = stagger && (y / size) % 2 ? size / 2 : 0;
          rect(g, x + off, y, size, size, darker(base, 1 - vary + r() * vary)); if (off) rect(g, x + off - W, y, size, size, darker(base, 1 - vary + r() * vary));
        }
        g.fillStyle = joint; for (let y = 0; y < H; y += size) { g.fillRect(0, y, W, 1); for (let x = 0; x < W; x += size) g.fillRect(x + (stagger && (y / size) % 2 ? size / 2 : 0), y, 1, size); }
      };
      const speck = (n, colors, s = 1) => { for (let i = 0; i < n; i++) rect(g, Math.floor(r() * W), Math.floor(r() * H), s, s, colors[Math.floor(r() * colors.length)]); };
      const cobbles = (base, gap, w = 4, h = 3) => {
        rect(g, 0, 0, W, H, gap);
        for (let y = 0; y < H; y += h) for (let x = -w; x < W; x += w) { const ox = (y / h) % 2 ? w / 2 : 0; rect(g, x + ox, y, w - 1, h - 1, darker(base, .9 + r() * .16)); rect(g, x + ox, y, w - 2, 1, mix(base, '#ffffff', .18)); }
      };
      switch (kind) {
        case 'flags': slabs(16, '#c4c1b8', '#a8a49a', .06); speck(30, ['#b4b0a6', '#d0cdc4']); break;
        case 'york': slabs(16, '#cfc4a8', '#b0a588', .08, true); speck(30, ['#bfb497', '#ddd3b8']); break;
        case 'panot':
          slabs(8, '#cdc3ad', '#aea48e', .03);
          for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) { rect(g, x + 3, y + 1, 2, 2, '#b3a990'); rect(g, x + 3, y + 5, 2, 2, '#b3a990'); rect(g, x + 1, y + 3, 2, 2, '#b3a990'); rect(g, x + 5, y + 3, 2, 2, '#b3a990'); rect(g, x + 4, y + 4, 1, 1, '#9c9278'); }
          break;
        case 'terracotta': slabs(8, '#c98a5a', '#a86e46', .08); break;
        case 'grey': rect(g, 0, 0, W, H, '#a9a8a3'); speck(140, ['#9c9b96', '#b6b5b0', '#a2a19c']); break;
        case 'gravel': rect(g, 0, 0, W, H, '#d6c9a8'); speck(180, ['#c4b694', '#e2d7ba', '#b8aa88']); break;
        case 'cobble': cobbles('#a8a59c', '#7d7a72'); break;
        case 'cobbledark': cobbles('#8f8b82', '#66625b'); break;
        case 'bluecobble': cobbles('#8f9aa3', '#666f77'); break;
        case 'sampietrini': cobbles('#6e6a64', '#4c4945', 4, 4); break;
        case 'cotto': {
          rect(g, 0, 0, W, H, '#9a5a3c');
          for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 8) { const ox = (y / 4) % 2 ? 4 : 0; const c = darker('#c47a52', .88 + r() * .18); if (((x + y) / 4) % 2) rect(g, (x + ox) % W, y, 7, 3, c); else { rect(g, (x + ox) % W, y, 3, 3, c); rect(g, (x + ox + 4) % W, y, 3, 3, c); } }
          break;
        }
        case 'calcada': {
          rect(g, 0, 0, W, H, '#ebe6da'); speck(120, ['#ddd7c9', '#f6f2e8']);
          for (let i = 0; i < 32; i++) { const d = Math.abs(((i + 8) % 16) - 8); rect(g, i, 8 + d, 1, 2, '#3a3a38'); rect(g, i, 24 - d, 1, 2, '#3a3a38'); }
          break;
        }
        case 'wave': {
          rect(g, 0, 0, W, H, '#ece8dc');
          for (let x = 0; x < W; x += 1) for (let y = 0; y < H; y += 1) { const v = (y + 5 * Math.sin(x / W * Math.PI * 2)) % 16; if ((v + 16) % 16 < 5) rect(g, x, y, 1, 1, '#4a4a44'); }
          speck(50, ['#ddd8cc', '#c8c4b8']);
          break;
        }
        case 'klinker': {
          rect(g, 0, 0, W, H, '#7a4034');
          for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const c = darker('#a85a48', .86 + r() * .2); if (((x + y) / 4) % 2) rect(g, x, y, 3, 3, c); else { rect(g, x, y, 3, 1, c); rect(g, x, y + 2, 3, 1, c); } }
          break;
        }
        case 'limestone': slabs(16, '#e8e2d4', '#cfc8b8', .04, true); speck(40, ['#f4f0e6', '#d8d2c2']); break;
        case 'vainilla': slabs(8, '#d8c890', '#b8a874', .04); for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rect(g, x + 2 + i * 2, y + 2 + j * 2, 1, 1, '#c4b47c'); break;
        case 'redbrick': rect(g, 0, 0, W, H, '#b86a50'); speck(200, ['#a85e46', '#c47a5e', '#9c5640']); break;
        case 'concrete': slabs(16, '#cbc8bf', '#aeaba2', .03); for (let y = 0; y < H; y += 16) rect(g, 0, y + 8, W, 1, '#bcb9b0'); speck(40, ['#d8d5cc', '#bab7ae']); break;
        case 'pinkstone': slabs(16, '#d8b8a8', '#b89888', .05, true); break;
        case 'cantera': slabs(8, '#d8c0a8', '#b8a088', .06, true); break;
        case 'dust': rect(g, 0, 0, W, H, '#c9b48e'); speck(160, ['#b8a07a', '#d6c4a0', '#a8906c']); for (let i = 0; i < 3; i++) rect(g, Math.floor(r() * 24), Math.floor(r() * 24), 6 + Math.floor(r() * 6), 1, '#a8906c'); break;
        case 'packed': rect(g, 0, 0, W, H, '#c08a62'); speck(180, ['#b07a54', '#cc9a72', '#a06a48']); break;
        case 'sand': rect(g, 0, 0, W, H, '#dcc490'); speck(160, ['#ccb07c', '#e8d4a4']); break;
        case 'zellige': {
          slabs(8, '#c98a5a', '#a86e46', .06);
          for (const [x, y] of [[4, 4], [20, 20]]) { poly(g, [[x + 4, y + 1], [x + 7, y + 4], [x + 4, y + 7], [x + 1, y + 4]], '#2f7a6a'); rect(g, x + 3, y + 3, 2, 2, '#f4f2e8'); }
          break;
        }
        case 'tenji': {
          rect(g, 0, 0, W, H, '#a9a7a1');
          for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 8) { const ox = (y / 4) % 2 ? 4 : 0; rect(g, (x + ox) % W, y, 7, 3, darker('#bebcb5', .92 + r() * .1)); }
          break;
        }
        case 'interlock': {
          rect(g, 0, 0, W, H, '#8f8a86');
          for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 8) { const ox = (y / 4) % 2 ? 4 : 0; rect(g, (x + ox) % W, y, 7, 3, (y / 4) % 4 < 2 ? darker('#b8a39a', .92 + r() * .1) : darker('#b4b2ac', .92 + r() * .1)); }
          break;
        }
        case 'pedra': rect(g, 0, 0, W, H, '#e4dfd2'); for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 * 2; x < W; x += 4) rect(g, x, y, 3, 3, darker('#ebe7dc', .94 + r() * .08)); speck(20, ['#c8c2b4']); break;
        case 'granite': slabs(16, '#b8b6b0', '#9c9a94', .04, true); speck(60, ['#c8c6c0', '#a8a6a0', '#d0cec8']); break;
        default: slabs(8, '#d9cfbb', '#cbc0a9', .02, true);
      }
    });
  }
  // Bare earth instead of lawn: specks, pebbles and the odd tuft of dry grass.
  function earthPattern(base) {
    return sprite('earth-' + base, 32, 32, (g, W, H) => {
      const r = rngOf(parseInt(base.slice(1), 16));
      rect(g, 0, 0, W, H, base);
      for (let i = 0; i < 70; i++) rect(g, Math.floor(r() * W), Math.floor(r() * H), 1 + Math.floor(r() * 2), 1, darker(base, .82 + r() * .3));
      for (let i = 0; i < 6; i++) rect(g, Math.floor(r() * W), Math.floor(r() * H), 2, 1, '#00000022');
    });
  }

  // ---------- Buildings ----------
  // A tw×th-tile building seen from above and the front: roof on top, a facade of o.facade
  // tiles below it. S is the country theme; o.arch / o.face / o.win override its styles.
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  const digits = (g, n, x, y, c) => String(n).split('').forEach((d, i) => DIG[+d].split('').forEach((b, k) => { if (b === '1') rect(g, x + i * 4 + (k % 3), y + Math.floor(k / 3), 1, 1, c); }));
  function building(tw, th, wall, roof, o, S) {
    const w = tw * T, h = th * T, fh = Math.min(h - 8, (o.facade || 2) * T), rh = h - fh, fy = rh;
    const c = canvas(w + 4, h + 4), g = c.getContext('2d');
    const arch = o.arch || S.arch, face = o.face || S.face, win = o.win || S.win, trim = o.trim || S.trim || '#f4f2e8';
    const r = rngOf((o.seed || 0) * 7919 + tw * 131 + th * 17 + parseInt(wall.slice(1), 16));
    rect(g, 4, 4, w, h, '#00000030');
    roofOf(g, arch, w, rh, roof, wall, o, S, r);
    // Facade
    rect(g, 0, fy, w, fh, wall);
    faceOf(g, face, w, fy, fh, wall, o, S, r);
    rect(g, 0, fy, w, 2, darker(wall, .72)); rect(g, 0, fy + 2, w, 1, darker(wall, .86));
    rect(g, 0, h - 2, w, 2, darker(wall, .7));
    if (arch === 'canal' || arch === 'stepped') gables(g, arch, w, fy, wall, trim, r);
    // Windows
    const rows = Math.max(1, Math.floor((fh - 10) / 14));
    const glassC = '#6f8fa8', lit = (col, row) => o.lit && ((col * 7 + row * 3 + (o.seed || 0)) % 5 < 3);
    if (win !== 'glass') for (let col = 0; col < tw; col++) {
      if (o.door !== undefined && col === o.door) continue;
      if (win === 'arch' && col % 2 && !o.shopWindow) continue;
      for (let row = 0; row < rows; row++) {
        const wx = col * T + 4, wy = fy + 6 + row * 14, on = lit(col, row);
        const glass = on ? '#f5d98a' : glassC, shine = on ? '#fff2c4' : '#cfe0ea';
        if (o.shopWindow && row === rows - 1) { rect(g, wx - 2, wy, 12, 10, darker(wall, .6)); rect(g, wx - 1, wy + 1, 10, 9, o.lit ? '#f5d98a' : '#a9c4d4'); rect(g, wx + 2, wy + 4, 2, 5, o.shopWindow); rect(g, wx + 5, wy + 6, 2, 3, o.shopWindow); continue; }
        windowOf(g, win, wx, wy, glass, shine, wall, trim, S, row, rows, on);
      }
    }
    if (win === 'french' && rows > 1) { rect(g, 0, fy + 6 + 14 + 9, w, 1, '#2a2e30'); for (let x = 1; x < w; x += 3) rect(g, x, fy + 6 + 14 + 9, 1, 3, '#2a2e30'); }
    if (arch === 'apt' && o.number) { rect(g, w - 20, fy + 3, 17, 7, darker(wall, .9)); digits(g, o.number, w - 18, fy + 4, '#3f4a54'); }
    // Extras from the old renderer: dish, helipad, roof garden, solar panels, clinic cross, columns.
    if (o.roofItem === 'dish') { circle(g, w - 18, 14, 9, '#d8d9cf'); rect(g, w - 19, 13, 2, 8, '#9aa092'); }
    if (o.roofItem === 'helipad') { circle(g, w / 2, rh / 2, 18, '#3f454f'); rect(g, w / 2 - 7, rh / 2 - 9, 3, 18, '#f4f2e8'); rect(g, w / 2 + 4, rh / 2 - 9, 3, 18, '#f4f2e8'); rect(g, w / 2 - 7, rh / 2 - 1, 14, 3, '#f4f2e8'); }
    if (o.roofItem === 'garden') { rect(g, 8, 8, w - 16, rh - 16, '#5f8f4e'); for (let x = 12; x < w - 12; x += 14) circle(g, x, 14, 4, '#3f7a3c'); }
    if (o.roofItem === 'solar') for (let x = 8; x < w - 16; x += 14) { rect(g, x, 6, 10, 12, '#2f4f6f'); rect(g, x, 11, 10, 1, '#4f6f8f'); }
    if (o.cross) { rect(g, w - 20, fy + 4, 12, 4, '#2f9a5a'); rect(g, w - 16, fy, 4, 12, '#2f9a5a'); }
    if (o.columns) for (let x = 6; x < w - 4; x += 20) { rect(g, x, fy + 4, 5, fh - 6, '#f4efe2'); rect(g, x + 4, fy + 4, 1, fh - 6, '#d8d0bc'); }
    // Door
    if (o.door !== undefined) {
      const dx = o.door * T + 2, dc = o.doorColor || (S.doors ? S.doors[(o.seed || 0) % S.doors.length] : '#5c3d2a');
      if (S.win === 'arch' || arch === 'riad') { rect(g, dx, h - 14, 12, 12, dc); circle(g, dx + 6, h - 14, 6, dc); rect(g, dx - 1, h - 21, 14, 1, darker(wall, .7)); rect(g, dx + 5, h - 12, 1, 10, darker(dc, .7)); }
      else if (win === 'shoji') { rect(g, dx - 1, h - 16, 14, 14, '#5a4030'); rect(g, dx, h - 15, 6, 13, o.lit ? '#f5d98a' : '#efe6cc'); rect(g, dx + 6, h - 15, 6, 13, o.lit ? '#f0cf80' : '#e4dac0'); for (let y = h - 12; y < h - 2; y += 4) rect(g, dx, y, 12, 1, '#8a6a4a'); }
      else {
        rect(g, dx, h - 16, 12, 14, dc); rect(g, dx + 1, h - 15, 4, 6, darker(dc, .85)); rect(g, dx + 7, h - 15, 4, 6, darker(dc, .85));
        rect(g, dx + 9, h - 9, 2, 2, '#e0c68a'); rect(g, dx - 1, h - 17, 14, 1, darker(wall, .6));
        if (win === 'sash') { rect(g, dx, h - 20, 12, 3, trim); rect(g, dx + 1, h - 19, 10, 1, o.lit ? '#f5d98a' : '#9fb4c4'); }
      }
    }
    if (o.awning) { const ay = fy + 3; for (let x = 0; x < w; x += 6) { rect(g, x, ay, 6, 5, (x / 6) % 2 ? o.awning : '#f4f2e8'); rect(g, x, ay + 5, 6, 1, (x / 6) % 2 ? darker(o.awning, .7) : '#cfcabe'); } }
    if (o.sign) rect(g, w / 2 - o.signW / 2, fy + (o.awning ? 9 : 4), o.signW, 10, o.signColor || A.C.ink);
    return c;
  }
  // Roofs
  function roofOf(g, arch, w, rh, roof, wall, o, S, r) {
    const lite = mix(roof, '#ffffff', .12), dark = darker(roof, .84);
    const courses = (y0, y1, color, step = 3) => { for (let y = y0 + 2; y < y1; y += step) rect(g, 1, y, w - 2, 1, color); };
    const gable = () => {
      const mid = Math.round(rh * .48);
      rect(g, 0, 0, w, mid, lite); rect(g, 0, mid, w, rh - mid, dark);
      courses(0, mid, darker(lite, .9)); courses(mid, rh, darker(dark, .88));
      rect(g, 0, mid - 1, w, 2, mix(roof, '#ffffff', .3)); rect(g, 0, mid + 1, w, 1, darker(roof, .7));
      rect(g, 0, 0, 2, rh, darker(roof, .72)); rect(g, w - 2, 0, 2, rh, darker(roof, .72)); rect(g, 0, rh - 2, w, 2, darker(roof, .62));
      return mid;
    };
    const hip = (inset, rows = true) => {
      const mid = Math.round(rh * .48), i = Math.min(inset, Math.floor(w / 2) - 2);
      rect(g, 0, 0, w, rh, roof);
      poly(g, [[0, 0], [w, 0], [w - i, mid], [i, mid]], lite);
      poly(g, [[0, rh], [w, rh], [w - i, mid], [i, mid]], dark);
      poly(g, [[0, 0], [i, mid], [0, rh]], darker(roof, .94)); poly(g, [[w, 0], [w - i, mid], [w, rh]], darker(roof, .76));
      if (rows) for (let x = 2; x < w - 1; x += 3) rect(g, x, 1, 1, rh - 2, '#00000018');
      for (let y = 3; y < rh - 1; y += 4) rect(g, 1, y, w - 2, 1, '#ffffff10');
      g.strokeStyle = mix(roof, '#ffffff', .28); g.lineWidth = 1; g.beginPath(); g.moveTo(.5, .5); g.lineTo(i, mid); g.lineTo(w - i, mid); g.lineTo(w - .5, .5); g.moveTo(.5, rh - .5); g.lineTo(i, mid); g.moveTo(w - i, mid); g.lineTo(w - .5, rh - .5); g.stroke();
      rect(g, 0, rh - 2, w, 2, darker(roof, .62));
      return { mid, i };
    };
    const parapet = (cap, inner = roof) => {
      rect(g, 0, 0, w, rh, inner);
      for (let i = 0; i < 6; i++) rect(g, 3 + Math.floor(r() * (w - 12)), 3 + Math.floor(r() * Math.max(1, rh - 10)), 4 + Math.floor(r() * 8), 2 + Math.floor(r() * 4), darker(inner, .92));
      rect(g, 0, 0, w, 2, cap); rect(g, 0, rh - 2, w, 2, darker(cap, .9)); rect(g, 0, 0, 2, rh, cap); rect(g, w - 2, 0, 2, rh, darker(cap, .85));
      rect(g, 2, 2, w - 4, 1, darker(inner, .78)); rect(g, 2, 2, 1, rh - 4, darker(inner, .78));
    };
    const tank = (x, y, color, rad = 4) => { circle(g, x + 1, y + 2, rad, '#00000030'); circle(g, x, y, rad, color); circle(g, x - 1, y - 1, rad - 2, mix(color, '#ffffff', .25)); circle(g, x, y, 1, darker(color, .6)); };
    const laundry = (x, y, len) => { rect(g, x, y, len, 1, '#3d4246'); for (let k = 2; k < len - 2; k += 3) rect(g, x + k, y + 1, 2, 2 + (k % 2), ['#e07b39', '#f4f2e8', '#2f5f8a', '#c96b8a', '#f2c94c'][Math.floor(r() * 5)]); };
    switch (arch) {
      case 'gable': {
        const mid = gable();
        if (S.chimneys) for (const x of [3, w - 9]) { rect(g, x + 2, mid - 5, 7, 10, '#00000030'); rect(g, x, mid - 7, 7, 10, '#8a4a3e'); rect(g, x, mid - 7, 7, 2, '#a8604a'); for (let k = 0; k < 2; k++) rect(g, x + 1 + k * 3, mid - 9, 2, 3, '#b8603f'); }
        break;
      }
      case 'steep': {
        const mid = gable();
        for (let y = 3; y < rh - 2; y += 3) for (let x = (y % 2) * 2; x < w; x += 4) rect(g, x, y, 1, 1, '#00000022');
        if (rh > 22) for (let x = 8; x < w - 12; x += 26) { rect(g, x, mid + 4, 9, 7, wall); poly(g, [[x - 1, mid + 4], [x + 4.5, mid], [x + 10, mid + 4]], darker(roof, .7)); rect(g, x + 2, mid + 6, 5, 4, o.lit ? '#f5d98a' : '#6f8fa8'); }
        break;
      }
      case 'canal': case 'stepped': {
        const uw = w >= 64 ? 32 : w;
        for (let x = 0; x < w; x += uw) { const u = Math.min(uw, w - x), half = Math.floor(u / 2); rect(g, x, 0, half, rh, mix(roof, '#ffffff', .1)); rect(g, x + half, 0, u - half, rh, darker(roof, .8)); for (let y = 3; y < rh; y += 3) rect(g, x + 1, y, u - 2, 1, '#00000020'); rect(g, x + half - 1, 0, 2, rh, mix(roof, '#ffffff', .25)); rect(g, x, 0, 1, rh, darker(roof, .6)); }
        rect(g, 0, rh - 2, w, 2, darker(roof, .6));
        break;
      }
      case 'mansard': {
        const band = Math.max(4, Math.min(9, Math.floor(rh / 3)));
        rect(g, 0, 0, w, rh, darker(roof, .9));
        rect(g, band, band - 2, w - band * 2, rh - band * 2 + 1, mix(roof, '#ffffff', .22));
        for (let x = band + 2; x < w - band - 2; x += 6) rect(g, x, band, 3, 2, darker(roof, .8));
        rect(g, 0, 0, w, 2, darker(roof, .7)); rect(g, 0, rh - band, w, band, darker(roof, .78));
        for (let x = 5; x < w - 6; x += 16) { rect(g, x, rh - band + 1, 6, band - 2, trim(S)); rect(g, x + 1, rh - band + 2, 4, band - 4, o.lit ? '#f5d98a' : '#6f8fa8'); poly(g, [[x - 1, rh - band + 1], [x + 3, rh - band - 2], [x + 7, rh - band + 1]], darker(roof, .65)); }
        for (const x of [2, w - 12]) { rect(g, x + 1, band - 3, 11, 6, '#00000025'); rect(g, x, band - 5, 10, 6, '#b8826a'); for (let k = 0; k < 4; k++) rect(g, x + 1 + k * 2, band - 7, 1, 2, '#c4704a'); }
        break;
      }
      case 'barrel': {
        hip(Math.min(rh * .55, 22));
        for (let y = 2; y < rh - 2; y += 3) for (let x = (y % 2) * 1; x < w; x += 3) rect(g, x, y, 1, 1, '#ffffff16');
        break;
      }
      case 'flat': {
        parapet(mix(wall, '#ffffff', .1), roof);
        const n = Math.max(1, Math.floor(w / 40));
        for (let k = 0; k < n; k++) tank(8 + k * 34 + Math.floor(r() * 8), 7 + Math.floor(r() * Math.max(1, rh - 16)), S.tank || '#3f7fb8');
        if (r() < .7) { const x = w - 14 - Math.floor(r() * 10); rect(g, x, rh - 12, 9, 7, wall); rect(g, x, rh - 12, 9, 2, darker(wall, .8)); rect(g, x + 9, rh - 11, 2, 7, '#00000025'); }
        if (r() < .6) laundry(6, 4 + Math.floor(r() * Math.max(1, rh - 10)), Math.min(26, w - 12));
        if (r() < .4) { rect(g, 4, rh - 9, 6, 4, '#c8ccd0'); rect(g, 5, rh - 8, 4, 1, '#8a8e92'); }
        if (o.unfinished) for (let x = 3; x < w - 2; x += 9) { rect(g, x, 3, 1, 2, '#5a4a3a'); rect(g, x, rh - 5, 1, 2, '#5a4a3a'); }
        break;
      }
      case 'colonial': {
        parapet(mix(wall, '#ffffff', .15), roof);
        for (let x = 3; x < w - 3; x += 3) { rect(g, x, 0, 1, 2, darker(wall, .8)); rect(g, x, rh - 2, 1, 2, darker(wall, .8)); }
        if (w > 40) { rect(g, w / 2 - 8, rh / 2 - 4, 16, 8, '#8fb0c4'); rect(g, w / 2 - 8, rh / 2, 16, 1, '#5f7f94'); }
        if (w >= 80 && (o.seed || 0) % 3 === 0) { circle(g, 10, 10, 8, '#5f6d78'); circle(g, 8, 8, 5, '#7f8d98'); rect(g, 9, 0, 2, 4, '#3d4246'); }
        break;
      }
      case 'zinc': {
        const mid = Math.round(rh * .48);
        rect(g, 0, 0, w, rh, roof);
        let x = 0;
        while (x < w) { const pw = 8 + Math.floor(r() * 14), shade = r() < .25 ? '#a06a48' : r() < .4 ? mix(roof, '#ffffff', .15) : roof; rect(g, x, 0, pw, rh, shade); x += pw; }
        for (let x2 = 0; x2 < w; x2 += 2) rect(g, x2, 0, 1, rh, '#ffffff18');
        rect(g, 0, 0, w, mid, '#ffffff10'); rect(g, 0, mid, w, rh - mid, '#00000018');
        rect(g, 0, mid - 1, w, 2, '#c8ccd0');
        for (let i = 0; i < 4; i++) circle(g, 4 + r() * (w - 8), 3 + r() * (rh - 6), 2 + r() * 3, '#8a4a2a66');
        for (let i = 0; i < 5; i++) rect(g, Math.floor(r() * (w - 3)), Math.floor(r() * (rh - 3)), 2, 2, '#9a9c98');
        rect(g, 0, rh - 2, w, 2, darker(roof, .6));
        break;
      }
      case 'riad': {
        parapet(mix(roof, '#ffffff', .4), roof);
        for (let x = 1; x < w; x += 5) rect(g, x, 0, 2, 1, darker(roof, .82));
        rect(g, 0, rh - 3, w, 2, S.trim || '#3c7a6a');
        if (w >= 48) { const x = 6 + Math.floor(r() * (w - 28)); rect(g, x, 4, 12, 9, mix(roof, '#ffffff', .3)); rect(g, x + 12, 5, 2, 9, '#00000020'); if (r() < .5) { circle(g, x + 6, 4, 4, mix(roof, '#ffffff', .5)); } }
        if (r() < .7) { const x = w - 12 - Math.floor(r() * 12), y = 6 + Math.floor(r() * Math.max(1, rh - 16)); circle(g, x, y, 4, '#eef0f2'); circle(g, x - 1, y - 1, 2, '#ffffff'); rect(g, x, y, 4, 1, '#8a8e92'); }
        if (r() < .5) laundry(5, rh - 9, Math.min(24, w - 10));
        break;
      }
      case 'kawara': case 'hanok': {
        const { mid, i } = hip(Math.min(rh * .5, 18), false);
        for (let x = 1; x < w - 1; x += 3) rect(g, x, 1, 1, rh - 3, '#00000026');
        rect(g, 0, rh - 3, w, 1, mix(roof, '#ffffff', .2));
        const ridge = arch === 'hanok' ? '#d8d4c8' : '#8a929c';
        rect(g, i - 2, mid - 2, w - 2 * i + 4, 4, ridge); rect(g, i - 2, mid + 1, w - 2 * i + 4, 1, darker(ridge, .7));
        if (arch === 'hanok') { for (const [x, dir] of [[i - 2, -1], [w - i + 1, 1]]) { rect(g, x + dir, mid - 3, 2, 2, ridge); rect(g, x + dir * 2, mid - 4, 2, 2, ridge); } for (const [x, y] of [[0, 0], [w - 3, 0], [0, rh - 3], [w - 3, rh - 3]]) rect(g, x, y, 3, 3, mix(roof, '#ffffff', .35)); }
        else { rect(g, i - 4, mid - 3, 3, 6, darker(roof, .6)); rect(g, w - i + 1, mid - 3, 3, 6, darker(roof, .6)); }
        break;
      }
      case 'shingle': {
        const mid = gable();
        for (let y = 2; y < rh - 2; y += 3) for (let x = (y % 2) * 3; x < w; x += 6) rect(g, x, y, 1, 2, '#00000022');
        if (w >= 64) { rect(g, w - 18, mid - 8, 6, 9, '#8a6a5a'); rect(g, w - 18, mid - 8, 6, 2, '#a07a68'); }
        break;
      }
      case 'tower': {
        parapet('#9aa4ac', '#6b737a');
        for (let k = 0; k < Math.floor(w / 30); k++) { const x = 6 + k * 28, y = 6 + Math.floor(r() * Math.max(1, rh - 18)); rect(g, x + 2, y + 2, 12, 8, '#00000025'); rect(g, x, y, 12, 8, '#b8bec4'); rect(g, x + 2, y + 2, 8, 1, '#8a9096'); }
        if (o.watertower || r() < .4) { const x = w - 14, y = 12; rect(g, x - 5, y + 3, 1, 6, '#3d3a36'); rect(g, x + 4, y + 3, 1, 6, '#3d3a36'); circle(g, x + 1, y + 2, 7, '#00000025'); circle(g, x, y, 7, '#8a6040'); circle(g, x, y, 4, '#a07450'); poly(g, [[x - 3, y], [x, y - 6], [x + 3, y]], '#6a4a30'); }
        break;
      }
      case 'apt': {
        parapet('#c8ccd0', '#9aa0a4');
        rect(g, w / 2 - 10, 5, 20, 10, '#d8dcdf'); rect(g, w / 2 - 10, 5, 20, 2, '#b8bcc0'); rect(g, w / 2 + 10, 6, 2, 10, '#00000020');
        tank(w - 12, 10, '#cfd6dc', 5);
        break;
      }
      default: {
        rect(g, 0, 0, w, rh, roof); courses(0, rh, darker(roof, .88), 5);
        rect(g, 0, 0, w, 2, darker(roof, .7)); rect(g, 0, 0, 2, rh, darker(roof, .7)); rect(g, w - 2, 0, 2, rh, darker(roof, .7));
        if (o.modern) for (let k = 0; k < Math.floor(w / 48); k++) rect(g, 6 + k * 48, 6, 10, 8, '#9aa7b0');
      }
    }
  }
  const trim = S => S.trim || '#f4f2e8';
  // Wall finishes
  function faceOf(g, face, w, fy, fh, wall, o, S, r) {
    const h = fy + fh;
    switch (face) {
      case 'brick': for (let y = fy + 3; y < h; y += 3) { rect(g, 0, y, w, 1, darker(wall, .86)); for (let x = (y % 2) * 3; x < w; x += 6) rect(g, x, y - 2, 1, 2, darker(wall, .92)); } break;
      case 'stone': for (let y = fy + 6; y < h; y += 6) { rect(g, 0, y, w, 1, darker(wall, .9)); for (let x = ((y / 6) % 2) * 6; x < w; x += 12) rect(g, x, y - 5, 1, 5, darker(wall, .94)); } rect(g, 0, h - 6, w, 4, darker(wall, .9)); break;
      case 'timber':
        if ((o.seed || 0) % 2 === 0 && !o.shopWindow && !o.modern) {
          const beam = '#5a3a26';
          rect(g, 0, fy + 3, w, 2, beam); rect(g, 0, h - 4, w, 2, beam);
          for (let y = fy + 17; y < h - 4; y += 14) rect(g, 0, y, w, 2, beam);
          for (let x = 0; x <= w; x += 16) rect(g, Math.min(w - 2, x), fy + 3, 2, fh - 5, beam);
          g.strokeStyle = beam; g.lineWidth = 1.5;
          for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x + 2, h - 4); g.lineTo(x + 14, fy + 5); g.moveTo(x + 14, h - 4); g.lineTo(x + 2, fy + 5); g.stroke(); }
        } else for (let i = 0; i < 20; i++) rect(g, Math.floor(r() * w), fy + Math.floor(r() * fh), 2, 1, darker(wall, .95));
        break;
      case 'azulejo':
        if ((o.seed || 0) % 2 === 0 && !o.shopWindow) for (let y = fy + 4; y < h - 2; y += 3) for (let x = ((y - fy) % 2) * 1; x < w; x += 3) { rect(g, x, y, 2, 2, (x + y) % 2 ? '#3f6fb0' : mix(wall, '#3f6fb0', .3)); }
        else for (let i = 0; i < 20; i++) rect(g, Math.floor(r() * w), fy + Math.floor(r() * fh), 2, 1, darker(wall, .95));
        break;
      case 'wood': {
        const split = fy + Math.floor(fh / 2);
        rect(g, 0, split, w, h - split, '#8a6a4a');
        for (let x = 1; x < w; x += 3) rect(g, x, split, 1, h - split, '#7a5c3e');
        rect(g, 0, split, w, 2, '#5a4030');
        break;
      }
      case 'plaster':
        for (let i = 0; i < Math.floor(w / 6); i++) { const x = Math.floor(r() * w); rect(g, x, fy + 3, 1 + Math.floor(r() * 2), 3 + Math.floor(r() * (fh / 2)), darker(wall, .9)); }
        rect(g, 0, h - 6, w, 4, mix(wall, S.earth || '#c49a70', .45));
        break;
      case 'white':
        if (S.arch === 'riad') { for (let x = 0; x < w; x += 2) rect(g, x, h - 6, 2, 4, (x / 2) % 2 ? S.trim || '#3c7a6a' : '#f4f2e8'); }
        else rect(g, 0, h - 5, w, 3, darker(wall, .86));
        break;
      case 'siding': for (let y = fy + 4; y < h - 2; y += 2) rect(g, 0, y, w, 1, darker(wall, .92)); rect(g, 0, fy, 2, fh, trim(S)); rect(g, w - 2, fy, 2, fh, trim(S)); break;
      case 'glass':
        rect(g, 0, fy, w, fh, '#6f97b2');
        for (let x = 0; x < w; x += 8) rect(g, x, fy, 1, fh, '#4f6f84');
        for (let y = fy + 4; y < h; y += 7) rect(g, 0, y, w, 1, '#4f6f84');
        for (let k = 0; k < w; k += 40) poly(g, [[k, h], [k + 14, fy], [k + 22, fy], [k + 8, h]], '#ffffff1c');
        if (o.lit) for (let i = 0; i < w * fh / 60; i++) rect(g, Math.floor(r() * (w / 8)) * 8 + 1, fy + Math.floor(r() * (fh / 7)) * 7 + 1, 7, 6, '#f5d98a99');
        break;
      case 'concrete': for (let y = fy + 13; y < h; y += 14) rect(g, 0, y, w, 2, darker(wall, .85)); break;
      default: for (let i = 0; i < 16; i++) rect(g, Math.floor(r() * w), fy + Math.floor(r() * fh), 2, 1, darker(wall, .95)); rect(g, 0, h - 5, w, 3, darker(wall, .9));
    }
  }
  // Windows (8×8 cell at wx, wy)
  function windowOf(g, win, wx, wy, glass, shine, wall, trimC, S, row, rows, on) {
    switch (win) {
      case 'sash': rect(g, wx - 1, wy - 1, 10, 11, trimC); rect(g, wx, wy, 8, 9, glass); rect(g, wx, wy + 4, 8, 1, trimC); rect(g, wx + 3, wy, 1, 9, trimC); rect(g, wx + 1, wy + 1, 2, 2, shine); rect(g, wx - 1, wy + 10, 10, 1, darker(wall, .7)); break;
      case 'shutter':
        rect(g, wx + 1, wy, 6, 9, glass); rect(g, wx + 2, wy + 1, 1, 3, shine);
        for (const sx of [wx - 2, wx + 7]) { rect(g, sx, wy, 3, 9, S.shutter || '#3c6a44'); for (let y = wy + 1; y < wy + 9; y += 2) rect(g, sx, y, 3, 1, darker(S.shutter || '#3c6a44', .8)); }
        if (S.balcony && row < rows - 1) { rect(g, wx - 3, wy + 9, 14, 1, '#2a2e30'); for (let x = wx - 3; x < wx + 11; x += 2) rect(g, x, wy + 7, 1, 2, '#2a2e30'); rect(g, wx - 3, wy + 7, 14, 1, '#2a2e30'); }
        break;
      case 'french': rect(g, wx, wy - 1, 8, 11, trimC); rect(g, wx + 1, wy, 6, 10, glass); rect(g, wx + 4, wy, 1, 10, trimC); rect(g, wx + 2, wy + 1, 1, 3, shine); rect(g, wx - 1, wy + 7, 10, 1, '#2a2e30'); for (let x = wx - 1; x < wx + 9; x += 2) rect(g, x, wy + 8, 1, 2, '#2a2e30'); break;
      case 'arch': rect(g, wx + 1, wy + 2, 6, 7, glass); circle(g, wx + 4, wy + 3, 3, glass); for (let x = wx + 1; x < wx + 7; x += 2) rect(g, x, wy + 1, 1, 8, '#7a4a2a'); rect(g, wx, wy + 9, 8, 1, darker(wall, .75)); break;
      case 'shoji': rect(g, wx - 1, wy - 1, 10, 10, '#5a4030'); rect(g, wx, wy, 8, 8, on ? '#f5d98a' : '#efe6cc'); rect(g, wx + 4, wy, 1, 8, '#8a6a4a'); rect(g, wx, wy + 3, 8, 1, '#8a6a4a'); rect(g, wx, wy + 6, 8, 1, '#8a6a4a'); break;
      case 'louvre': rect(g, wx - 1, wy - 1, 10, 10, darker(wall, .75)); rect(g, wx, wy, 8, 8, glass); for (let y = wy + 1; y < wy + 8; y += 2) rect(g, wx, y, 8, 1, darker(glass, .8)); for (let x = wx + 1; x < wx + 8; x += 3) rect(g, x, wy, 1, 8, '#3d4246'); break;
      case 'small': rect(g, wx, wy + 1, 7, 7, darker(wall, .7)); rect(g, wx + 1, wy + 2, 5, 5, glass); rect(g, wx + 3, wy + 2, 1, 5, '#3d4246'); rect(g, wx + 1, wy + 4, 5, 1, '#3d4246'); break;
      default: rect(g, wx - 1, wy - 1, 10, 10, darker(wall, .7)); rect(g, wx, wy, 8, 8, glass); rect(g, wx + 1, wy + 1, 2, 3, shine);
    }
  }
  // Dutch and Flemish gables rise above each narrow house front.
  function gables(g, arch, w, fy, wall, trimC, r) {
    const uw = w >= 64 ? 32 : w;
    for (let x0 = 0; x0 < w; x0 += uw) {
      const u = Math.min(uw, w - x0), cx = x0 + u / 2, kind = arch === 'stepped' ? (r() < .75 ? 'step' : 'bell') : ['step', 'bell', 'neck', 'spout'][Math.floor(r() * 4)];
      const H = Math.min(12, fy - 1), top = fy - H;
      if (kind === 'step') { for (let s = 0; s < 3; s++) { const ww = u - 4 - s * (u / 4); rect(g, cx - ww / 2, fy - (s + 1) * (H / 3), ww, H / 3 + 1, wall); rect(g, cx - ww / 2, fy - (s + 1) * (H / 3), ww, 1, trimC); } }
      else if (kind === 'bell') { poly(g, [[x0 + 2, fy], [x0 + 4, fy - H * .4], [cx - 4, top + 2], [cx, top], [cx + 4, top + 2], [x0 + u - 4, fy - H * .4], [x0 + u - 2, fy]], wall); g.strokeStyle = trimC; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 2, fy); g.lineTo(x0 + 4, fy - H * .4); g.lineTo(cx - 4, top + 2); g.lineTo(cx, top); g.lineTo(cx + 4, top + 2); g.lineTo(x0 + u - 4, fy - H * .4); g.lineTo(x0 + u - 2, fy); g.stroke(); }
      else if (kind === 'neck') { rect(g, cx - u / 4, top, u / 2, H, wall); rect(g, x0 + 3, fy - H / 3, u - 6, H / 3, wall); rect(g, cx - u / 4, top, u / 2, 1, trimC); rect(g, x0 + 3, fy - H / 3, u - 6, 1, trimC); }
      else poly(g, [[x0 + 3, fy], [cx, top], [x0 + u - 3, fy]], wall);
      rect(g, cx - 2, fy - H / 2 - 1, 4, 4, '#6f8fa8'); rect(g, cx - 2, fy - H / 2 - 1, 4, 1, trimC);
      rect(g, cx - .5, top - 2, 1, 3, arch === 'stepped' ? '#d9a441' : '#3d4246');
      rect(g, x0, fy - 2, 1, 2, darker(wall, .6));
    }
  }

  // ---------- Trees (32×40, trunk at x 16, standing on y 37) ----------
  const blob = (g, parts, cols) => { for (const [x, y, rr, k] of parts) circle(g, x, y, rr, cols[k || 0]); };
  function tree(kind) {
    return sprite('tree2-' + kind, 32, 40, g => {
      shadow(g, 17, 37, 11, 3.5);
      const trunk = (x, y, w, h, c = '#6b4a32') => { rect(g, x, y, w, h, c); rect(g, x, y, 1, h, darker(c, .75)); };
      switch (kind) {
        case 'palm': case 'datepalm': {
          for (let i = 0; i < 9; i++) { rect(g, 14 + Math.round(Math.sin(i / 3) * 2), 12 + i * 3, 4, 3, kind === 'datepalm' ? (i % 2 ? '#8a7a62' : '#9c8a70') : '#8a6a44'); }
          const leaf = kind === 'datepalm' ? '#5a8a3a' : '#4f8a3a';
          g.fillStyle = leaf; for (const [dx, dy] of [[-12, 2], [12, 2], [-9, -6], [9, -6], [0, -9], [-13, 8], [13, 8]]) { g.beginPath(); g.moveTo(16, 12); g.quadraticCurveTo(16 + dx * .6, 6 + dy * .3, 16 + dx, 12 + dy); g.lineTo(16 + dx * .9, 14 + dy); g.closePath(); g.fill(); }
          circle(g, 16, 12, 3, '#3f7030');
          if (kind === 'datepalm') for (const [x, y] of [[12, 15], [19, 15], [15, 17]]) { circle(g, x, y, 2, '#d8902a'); rect(g, x, y, 1, 1, '#b8701a'); }
          break;
        }
        case 'pine': trunk(14, 30, 4, 7); for (let i = 0; i < 4; i++) poly(g, [[16, 2 + i * 6], [5 + i, 16 + i * 5], [27 - i, 16 + i * 5]], i % 2 ? '#2f5f3a' : '#386b42'); break;
        case 'jpine': {
          g.strokeStyle = '#4a3a2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(15, 37); g.quadraticCurveTo(10, 26, 17, 20); g.quadraticCurveTo(22, 14, 15, 8); g.stroke();
          for (const [x, y, rx] of [[8, 24, 7], [23, 19, 8], [12, 12, 7], [20, 7, 6]]) { ellipse(g, x, y + 1, rx, 3, '#1f3f2a'); ellipse(g, x, y, rx, 3, '#2f5a3a'); ellipse(g, x - 1, y - 1, rx - 2, 1.5, '#4a7a50'); }
          break;
        }
        case 'cypress': trunk(15, 33, 2, 4); ellipse(g, 16, 18, 5.5, 16, '#233f26'); ellipse(g, 15, 17, 4, 14, '#2f5232'); for (let y = 6; y < 32; y += 5) rect(g, 13, y, 2, 2, '#4a7048'); break;
        case 'stonepine': g.strokeStyle = '#6b4a32'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 37); g.quadraticCurveTo(14, 22, 17, 12); g.stroke(); ellipse(g, 16, 11, 15, 6, '#2f5a2e'); ellipse(g, 15, 9, 13, 4.5, '#3f6e3a'); ellipse(g, 13, 8, 7, 2.5, '#557f48'); break;
        case 'baobab': {
          poly(g, [[10, 37], [11, 18], [13, 15], [19, 15], [21, 18], [22, 37]], '#8a7a68'); rect(g, 11, 18, 3, 19, '#7a6a58'); for (let y = 20; y < 36; y += 4) rect(g, 14, y, 6, 1, '#9c8c7a');
          g.strokeStyle = '#7a6a58'; g.lineWidth = 2; g.beginPath(); for (const [x, y] of [[4, 8], [9, 4], [16, 3], [23, 4], [28, 9]]) { g.moveTo(16, 16); g.lineTo(x, y); } g.stroke();
          for (const [x, y] of [[4, 7], [9, 3], [16, 2], [23, 3], [28, 8]]) { circle(g, x, y, 3, '#5f7f32'); circle(g, x - 1, y - 1, 1.5, '#7a9a42'); }
          break;
        }
        case 'tropical': {
          trunk(14, 22, 4, 15, '#7a6a3a');
          g.fillStyle = '#2f8a3a'; for (const a of [-2.6, -2, -1.2, -.4, .3, .9]) { g.save(); g.translate(16, 20); g.rotate(a); g.beginPath(); g.ellipse(9, 0, 10, 3.5, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#4faa4a'; g.fillRect(2, -.5, 15, 1); g.fillStyle = '#2f8a3a'; g.restore(); }
          break;
        }
        case 'willow': trunk(14, 22, 4, 15); circle(g, 16, 14, 12, '#5a8a3a'); circle(g, 14, 11, 8, '#7aa84a'); for (let x = 5; x < 28; x += 2) rect(g, x, 14 + Math.abs(16 - x) * .3, 1, 18 - Math.abs(16 - x) * .5, x % 4 ? '#6a9a42' : '#86b852'); break;
        default: {
          const C = {
            round: ['#356a34', '#3f7a3c', '#4f8f47'], oak: ['#244f26', '#2f5f2e', '#4a7a3e'], plane: ['#5a8a3a', '#6f9a44', '#8ab45a'], linden: ['#3a7a34', '#4a8a3c', '#62a24c'],
            orange: ['#22552a', '#2f6a32', '#3f7f3e'], jacaranda: ['#5f48a0', '#8a6ac8', '#a88ae0'], maple: ['#a83a22', '#c8502a', '#e07b39'], mango: ['#1f4a24', '#2a5a2a', '#3a6e36'],
            ginkgo: ['#c8a030', '#e8c440', '#f2d860'], blossom: ['#d48ca0', '#e7a6b8', '#f2c4cf']
          }[kind] || ['#356a34', '#3f7a3c', '#4f8f47'];
          trunk(14, 24, 4, 13, kind === 'plane' ? '#a89a7a' : '#6b4a32'); if (kind === 'plane') { rect(g, 15, 28, 2, 2, '#d8d0b4'); rect(g, 14, 32, 2, 1, '#d8d0b4'); }
          const big = kind === 'oak' || kind === 'mango' ? 1 : 0;
          blob(g, [[16, 16, 13 + big, 0], [12, 13, 9 + big, 1], [21, 14, 9 + big, 1], [15, 19, 9, 1], [11, 10, 4, 2], [19, 10, 4, 2], [23, 17, 3, 2]], C);
          if (kind === 'orange') for (const [x, y] of [[9, 16], [14, 10], [20, 18], [23, 12], [17, 22], [11, 21], [19, 8]]) { circle(g, x, y, 1.6, '#f0902a'); rect(g, x - 1, y - 1, 1, 1, '#ffc060'); }
          if (kind === 'plane' || kind === 'linden') for (let i = 0; i < 14; i++) rect(g, 6 + ((i * 7) % 20), 6 + ((i * 11) % 20), 2, 2, C[2]);
          if (kind === 'jacaranda') { for (let i = 0; i < 8; i++) rect(g, 6 + ((i * 5) % 22), 30 + (i % 3) * 2, 2, 1, '#a88ae0'); circle(g, 22, 22, 3, '#4f7a3c'); }
          if (kind === 'ginkgo' || kind === 'maple') for (let i = 0; i < 7; i++) rect(g, 4 + ((i * 9) % 24), 33 + (i % 3), 2, 1, C[1]);
        }
      }
    });
  }

  // ---------- Street lamps (10 wide, 32 tall; the light is 27 above the foot) ----------
  function lamp(style) {
    return sprite('lamp-' + style, 14, 34, g => {
      rect(g, 3, 31, 8, 2, '#00000028');
      switch (style) {
        case 'heritage': rect(g, 6, 8, 2, 24, '#252921'); rect(g, 5, 28, 4, 4, '#252921'); poly(g, [[3, 3], [11, 3], [10, 9], [4, 9]], '#252921'); rect(g, 5, 4, 4, 4, '#fff3c4'); rect(g, 6, 1, 2, 2, '#252921'); break;
        case 'ornate': rect(g, 6, 6, 2, 26, '#2f3a34'); rect(g, 5, 27, 4, 5, '#2f3a34'); g.strokeStyle = '#2f3a34'; g.lineWidth = 1.5; g.beginPath(); g.arc(4, 7, 3, -Math.PI / 2, 0); g.arc(10, 7, 3, Math.PI, Math.PI * 1.5); g.stroke(); circle(g, 1, 6, 2.5, '#fff3c4'); circle(g, 13, 6, 2.5, '#fff3c4'); circle(g, 7, 4, 2.5, '#fff3c4'); break;
        case 'modern': rect(g, 6, 4, 2, 28, '#7a8086'); rect(g, 6, 3, 7, 2, '#7a8086'); rect(g, 9, 5, 4, 1, '#f4f8ff'); break;
        case 'cobra': rect(g, 3, 4, 2, 28, '#8a9096'); rect(g, 3, 3, 9, 2, '#8a9096'); ellipse(g, 11, 5, 3, 1.5, '#9aa0a6'); rect(g, 10, 6, 3, 1, '#fff3c4'); break;
        case 'lantern': rect(g, 6, 9, 2, 23, '#3d3226'); poly(g, [[3, 9], [7, 1], [11, 9]], '#b8862a'); rect(g, 4, 9, 6, 6, '#f2c94c'); for (let x = 4; x < 10; x += 2) rect(g, x, 9, 1, 6, '#8a5a1a'); rect(g, 4, 15, 6, 1, '#b8862a'); break;
        default: rect(g, 6, 4, 2, 26, '#3d4246'); rect(g, 4, 2, 6, 3, '#3d4246'); rect(g, 5, 5, 4, 1, '#fff3c4');
      }
    });
  }

  // ---------- Street furniture ----------
  // Each: [width, height, paint]; placed standing on its tile's lower edge.
  const PROPS = {
    phonebox: [12, 26, g => { rect(g, 1, 3, 10, 22, '#c8312a'); rect(g, 0, 1, 12, 3, '#b0281f'); rect(g, 2, 0, 8, 2, '#c8312a'); rect(g, 2, 5, 8, 2, '#252921'); for (let y = 8; y < 22; y += 3) for (let x = 3; x < 9; x += 3) rect(g, x, y, 2, 2, '#9fc3d8'); rect(g, 10, 3, 1, 22, '#8a2018'); }],
    postbox: [8, 14, g => { rect(g, 1, 2, 6, 11, '#c8312a'); ellipse(g, 4, 2.5, 3, 2, '#c8312a'); rect(g, 2, 5, 4, 1, '#252921'); rect(g, 1, 11, 6, 2, '#252921'); rect(g, 6, 2, 1, 9, '#8a2018'); }],
    hydrant: [8, 10, g => { rect(g, 2, 2, 4, 7, '#c8312a'); rect(g, 1, 4, 6, 2, '#c8312a'); ellipse(g, 4, 2, 2, 1.5, '#e04a3a'); rect(g, 1, 8, 6, 2, '#8a2018'); rect(g, 5, 2, 1, 7, '#8a2018'); }],
    mailbox: [10, 14, g => { rect(g, 1, 4, 8, 7, '#2f4f8f'); ellipse(g, 5, 4, 4, 3, '#2f4f8f'); rect(g, 2, 11, 1, 3, '#252921'); rect(g, 7, 11, 1, 3, '#252921'); rect(g, 3, 5, 4, 1, '#f4f2e8'); }],
    morris: [12, 26, g => { rect(g, 2, 6, 8, 18, '#2f5a44'); ellipse(g, 6, 5, 5, 3, '#2f5a44'); rect(g, 5, 0, 2, 3, '#2f5a44'); rect(g, 3, 9, 6, 6, '#e8c44a'); rect(g, 3, 16, 6, 6, '#c96b8a'); rect(g, 4, 10, 4, 1, '#252921'); rect(g, 2, 23, 8, 2, '#1f3a2c'); }],
    litfass: [12, 24, g => { rect(g, 2, 5, 8, 17, '#7a8a7a'); ellipse(g, 6, 4, 5, 2.5, '#4f5f4f'); rect(g, 3, 7, 6, 5, '#e07b39'); rect(g, 3, 13, 6, 4, '#4fb3a0'); rect(g, 3, 18, 6, 3, '#f4f2e8'); rect(g, 2, 21, 8, 2, '#3f4a3f'); }],
    cafe: [24, 18, g => { for (const x of [3, 19]) { rect(g, x - 2, 8, 4, 2, '#5a4a3e'); rect(g, x - 2, 10, 1, 6, '#3d3226'); rect(g, x + 1, 10, 1, 6, '#3d3226'); rect(g, x - 2, 5, 1, 4, '#5a4a3e'); } ellipse(g, 11, 8, 6, 2.5, '#e8e4d8'); rect(g, 10, 9, 2, 7, '#3d4246'); rect(g, 8, 15, 6, 1, '#3d4246'); rect(g, 9, 6, 2, 2, '#f4f2e8'); rect(g, 12, 6, 2, 2, '#c96b8a'); }],
    kiosk: [20, 24, g => { rect(g, 2, 6, 16, 17, '#2f5a44'); poly(g, [[0, 7], [10, 1], [20, 7]], '#1f4a34'); rect(g, 4, 9, 12, 8, '#f4f2e8'); for (let i = 0; i < 4; i++) rect(g, 5 + i * 3, 10, 2, 6, ['#b8483a', '#2f5f8a', '#f2c94c', '#3c7a4a'][i]); rect(g, 2, 21, 16, 2, '#1f3a2c'); }],
    vespa: [16, 12, g => { ellipse(g, 8, 11, 7, 1.5, '#00000028'); circle(g, 3, 9, 2.5, '#252921'); circle(g, 13, 9, 2.5, '#252921'); ellipse(g, 9, 6, 5, 3, '#8fc1b0'); rect(g, 2, 3, 2, 6, '#8fc1b0'); rect(g, 1, 2, 4, 1, '#3d4246'); rect(g, 8, 3, 5, 2, '#5a4a3e'); }],
    tramstop: [10, 26, g => { rect(g, 4, 6, 2, 19, '#3d4246'); rect(g, 1, 1, 8, 8, '#f2c230'); rect(g, 2, 2, 6, 6, '#f4f2e8'); rect(g, 3, 3, 4, 1, '#252921'); rect(g, 3, 5, 4, 1, '#252921'); }],
    bikes: [34, 14, g => { rect(g, 1, 9, 32, 2, '#3d4246'); for (let i = 0; i < 4; i++) { g.strokeStyle = ['#b8483a', '#252921', '#3c7a4a', '#2f5f8a'][i]; g.lineWidth = 1.5; g.beginPath(); g.arc(4 + i * 8, 6, 3, 0, Math.PI * 2); g.stroke(); rect(g, 3 + i * 8, 2, 3, 1, '#3d4246'); } }],
    frites: [24, 24, g => { rect(g, 2, 8, 20, 14, '#f4f2e8'); rect(g, 2, 8, 20, 3, '#b8483a'); poly(g, [[8, 0], [16, 0], [13, 8], [11, 8]], '#e8c44a'); rect(g, 9, 0, 6, 2, '#f2d860'); rect(g, 5, 13, 14, 6, '#e8c44a'); rect(g, 2, 21, 20, 2, '#8a8478'); }],
    coconut: [22, 20, g => { rect(g, 2, 10, 18, 8, '#3c7a4a'); circle(g, 5, 18, 2, '#252921'); circle(g, 17, 18, 2, '#252921'); for (let i = 0; i < 6; i++) circle(g, 5 + (i % 3) * 5, 9 - Math.floor(i / 3) * 3, 2.5, '#6aa84a'); rect(g, 10, 0, 1, 10, '#3d4246'); poly(g, [[2, 3], [11, 0], [20, 3]], '#f2c94c'); }],
    tacos: [26, 24, g => { rect(g, 2, 10, 22, 11, '#d8d2c4'); for (let x = 2; x < 24; x += 4) rect(g, x, 2, 4, 6, (x / 4) % 2 ? '#e8a0b8' : '#4fb3a0'); rect(g, 2, 8, 22, 2, '#b8483a'); rect(g, 4, 12, 18, 4, '#f4f2e8'); circle(g, 6, 21, 2, '#252921'); circle(g, 20, 21, 2, '#252921'); rect(g, 2, 2, 1, 10, '#3d4246'); rect(g, 23, 2, 1, 10, '#3d4246'); }],
    cactus: [12, 20, g => { rect(g, 2, 15, 8, 5, '#b8603f'); rect(g, 2, 15, 8, 1, '#c87850'); rect(g, 5, 2, 3, 13, '#4f8a4a'); rect(g, 2, 6, 2, 6, '#4f8a4a'); rect(g, 2, 10, 3, 2, '#4f8a4a'); rect(g, 8, 4, 2, 6, '#4f8a4a'); rect(g, 7, 8, 2, 2, '#4f8a4a'); rect(g, 6, 2, 1, 12, '#6aa84a'); }],
    umbrella: [24, 22, g => { rect(g, 3, 14, 18, 6, '#8a6a44'); for (let i = 0; i < 5; i++) rect(g, 4 + i * 3, 12, 2, 3, ['#e07b39', '#f2c94c', '#b8483a', '#3c7a4a', '#d94f8a'][i]); rect(g, 11, 4, 1, 12, '#3d4246'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f5f8a' : '#f2c94c'; g.beginPath(); g.moveTo(12, 5); g.arc(12, 5, 11, Math.PI + i * Math.PI / 8, Math.PI + (i + 1) * Math.PI / 8); g.fill(); } }],
    okada: [16, 12, g => { ellipse(g, 8, 11, 7, 1.5, '#00000028'); circle(g, 3, 9, 2.5, '#252921'); circle(g, 13, 9, 2.5, '#252921'); rect(g, 4, 6, 8, 2, '#8a2018'); rect(g, 6, 4, 5, 2, '#252921'); rect(g, 12, 3, 1, 5, '#3d4246'); rect(g, 11, 2, 3, 1, '#3d4246'); }],
    fabric: [26, 22, g => { rect(g, 1, 2, 24, 1, '#5a4a3e'); rect(g, 1, 2, 1, 19, '#5a4a3e'); rect(g, 24, 2, 1, 19, '#5a4a3e'); const C = ['#e07b39', '#2f5f8a', '#f2c94c', '#3c7a4a', '#b8483a', '#5b3a6e']; for (let i = 0; i < 6; i++) { rect(g, 3 + i * 3.6, 3, 3, 14, C[i]); for (let y = 5; y < 16; y += 3) rect(g, 3 + i * 3.6, y, 3, 1, C[(i + 2) % 6]); } }],
    rugs: [26, 22, g => { rect(g, 1, 2, 24, 1, '#5a4a3e'); rect(g, 1, 2, 1, 19, '#5a4a3e'); rect(g, 24, 2, 1, 19, '#5a4a3e'); const C = [['#a83a2a', '#e8c890'], ['#2f4f8f', '#e8d8b0'], ['#7a2a3a', '#d8a440']]; C.forEach(([a, b], i) => { rect(g, 3 + i * 7, 3, 6, 15, a); rect(g, 4 + i * 7, 5, 4, 11, b); rect(g, 5 + i * 7, 7, 2, 7, a); }); }],
    vending: [12, 20, g => { rect(g, 1, 1, 10, 18, '#e8ecef'); rect(g, 1, 1, 10, 2, '#2f6fb0'); rect(g, 2, 4, 8, 8, '#cfe6f2'); for (let y = 5; y < 12; y += 3) for (let x = 3; x < 10; x += 2) rect(g, x, y, 1, 2, ['#b8483a', '#2f5f8a', '#f2c94c', '#3c7a4a'][(x + y) % 4]); rect(g, 3, 14, 6, 2, '#3d4246'); rect(g, 10, 1, 1, 18, '#b8bec4'); }],
    toro: [10, 18, g => { rect(g, 3, 14, 4, 3, '#8a8a84'); rect(g, 4, 9, 2, 5, '#9a9a94'); rect(g, 1, 7, 8, 2, '#8a8a84'); rect(g, 2, 3, 6, 4, '#a8a8a2'); rect(g, 4, 4, 2, 2, '#f2c94c'); poly(g, [[0, 3], [5, 0], [10, 3]], '#7a7a74'); }],
    pojang: [26, 22, g => { rect(g, 2, 6, 22, 14, '#e07b39'); rect(g, 2, 6, 22, 2, '#c8602a'); poly(g, [[1, 7], [13, 1], [25, 7]], '#f08a40'); rect(g, 6, 11, 14, 6, '#f5d98a'); rect(g, 8, 12, 4, 1, '#b8483a'); rect(g, 14, 12, 4, 1, '#b8483a'); }],
    torii: [52, 46, g => { rect(g, 10, 12, 4, 33, '#c8463a'); rect(g, 38, 12, 4, 33, '#c8463a'); rect(g, 12, 12, 1, 33, '#e06a50'); rect(g, 40, 12, 1, 33, '#e06a50'); rect(g, 4, 14, 44, 3, '#c8463a'); g.fillStyle = '#252921'; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(26, 10, 52, 6); g.lineTo(50, 2); g.quadraticCurveTo(26, 6, 2, 2); g.fill(); rect(g, 2, 7, 48, 3, '#c8463a'); rect(g, 24, 10, 4, 6, '#252921'); rect(g, 9, 43, 6, 3, '#3d3226'); rect(g, 37, 43, 6, 3, '#3d3226'); }],
    houseboat: [44, 18, g => { rect(g, 1, 10, 42, 7, '#2f4f3a'); rect(g, 1, 10, 42, 2, '#3f6a4a'); rect(g, 6, 2, 30, 9, '#e8e0d0'); rect(g, 6, 2, 30, 2, '#b8483a'); for (let x = 9; x < 34; x += 6) rect(g, x, 5, 4, 4, '#6f8fa8'); circle(g, 40, 8, 2, '#c96b8a'); circle(g, 4, 8, 2, '#f2c94c'); }],
    beertable: [36, 16, g => { rect(g, 2, 2, 32, 3, '#8a6a44'); rect(g, 2, 7, 32, 4, '#a07a50'); rect(g, 2, 13, 32, 2, '#8a6a44'); for (const x of [4, 30]) rect(g, x, 11, 2, 4, '#5a4030'); for (let x = 6; x < 32; x += 7) { rect(g, x, 7, 3, 4, '#f2c94c'); rect(g, x, 7, 3, 1, '#f4f2e8'); } }],
    maypole: [16, 96, g => { for (let y = 8; y < 94; y += 6) rect(g, 7, y, 3, 6, (y / 6) % 2 ? '#2f6fb0' : '#f4f2e8'); for (const y of [24, 44, 64]) { ellipse(g, 8.5, y, 7, 2, '#3c7a4a'); rect(g, 2, y, 2, 5, '#c8463a'); rect(g, 13, y, 2, 5, '#f2c94c'); } poly(g, [[8.5, 0], [5, 8], [12, 8]], '#3c7a4a'); rect(g, 4, 92, 9, 4, '#7a7470'); }],
    zfountain: [40, 30, g => { ellipse(g, 20, 22, 19, 7, '#2f8a7a'); ellipse(g, 20, 21, 17, 6, '#f4f2e8'); ellipse(g, 20, 21, 14, 4.5, '#5a9cc2'); for (let a = 0; a < 12; a++) rect(g, 20 + Math.cos(a / 12 * Math.PI * 2) * 17, 21 + Math.sin(a / 12 * Math.PI * 2) * 6, 2, 2, a % 2 ? '#2f8a7a' : '#d9a441'); rect(g, 18, 8, 4, 13, '#2f8a7a'); ellipse(g, 20, 8, 6, 2, '#f4f2e8'); for (let i = 0; i < 5; i++) rect(g, 16 + i * 2, 2 + (i % 2) * 2, 1, 6, '#9fd0e8'); }],
    hoop: [14, 30, g => { rect(g, 3, 6, 2, 23, '#3d4246'); rect(g, 1, 2, 12, 9, '#f4f2e8'); rect(g, 4, 5, 6, 4, '#b8483a'); rect(g, 5, 6, 4, 2, '#f4f2e8'); ellipse(g, 7, 12, 3, 1, '#e07b39'); }],
    shed: [18, 18, g => { rect(g, 2, 8, 14, 9, '#7a5a3a'); for (let x = 3; x < 16; x += 3) rect(g, x, 8, 1, 9, '#6a4a2e'); poly(g, [[0, 9], [9, 2], [18, 9]], '#3f4a3f'); rect(g, 7, 11, 4, 6, '#5a4030'); }],
    spices: [26, 18, g => { rect(g, 1, 12, 24, 5, '#8a6a44'); const C = ['#c8463a', '#e8a83a', '#8a5a2a', '#d8c040', '#6a8a3a']; for (let i = 0; i < 5; i++) { const x = 3 + i * 4.6; rect(g, x - 1, 9, 5, 4, '#a07a50'); poly(g, [[x - 1, 10], [x + 1.5, 3 + (i % 2) * 2], [x + 4, 10]], C[i]); } rect(g, 1, 16, 24, 1, '#5a4030'); }],
    bigflag: [40, 96, g => { rect(g, 18, 4, 2, 90, '#b9bcc2'); rect(g, 12, 92, 14, 4, '#9c968a'); rect(g, 20, 6, 6, 18, '#2f7a4a'); rect(g, 26, 6, 6, 18, '#f6f4ec'); rect(g, 32, 6, 6, 18, '#c8463a'); circle(g, 29, 15, 2, '#8a5a2b'); }]
  };
  function prop(kind) { const p = PROPS[kind]; return p ? sprite('prop-' + kind, p[0], p[1], p[2]) : null; }

  // ---------- Landmarks ----------
  // Drawn standing on the bottom-centre of the canvas; foot = how many tiles wide the base is.
  const LANDMARKS = {
    bigben: [40, 118, 2, g => {
      rect(g, 12, 40, 16, 74, '#c9b48f'); rect(g, 24, 40, 4, 74, '#b39d78');
      for (let y = 46; y < 112; y += 8) { rect(g, 14, y, 3, 5, '#8a7a5a'); rect(g, 19, y, 3, 5, '#8a7a5a'); }
      rect(g, 10, 22, 20, 18, '#d4c098'); rect(g, 26, 22, 4, 18, '#b9a47c'); circle(g, 20, 31, 7, '#f4f2e8'); circle(g, 20, 31, 7.5, '#d9a441'); circle(g, 20, 31, 6, '#f4f2e8'); rect(g, 19, 26, 2, 6, '#252921'); rect(g, 20, 30, 4, 2, '#252921');
      rect(g, 12, 16, 16, 6, '#c9b48f'); for (let x = 13; x < 27; x += 3) rect(g, x, 17, 2, 4, '#5a6058');
      poly(g, [[11, 16], [20, 0], [29, 16]], '#4f5f5a'); rect(g, 19, 0, 2, 4, '#d9a441'); for (const x of [11, 27]) poly(g, [[x, 16], [x + 1, 8], [x + 2, 16]], '#4f5f5a');
      rect(g, 8, 112, 24, 4, '#9c8a68');
    }],
    cathedral: [66, 104, 3, g => {
      rect(g, 6, 50, 54, 52, '#c9a878'); rect(g, 48, 50, 12, 52, '#b39468');
      for (const [x, top] of [[8, 14], [20, 4], [36, 4], [48, 14]]) { poly(g, [[x, 52], [x + 5, top], [x + 10, 52]], '#c4a070'); for (let y = top + 8; y < 50; y += 5) rect(g, x + 4, y, 2, 2, '#6a5236'); circle(g, x + 5, top + 1, 2, '#e8c44a'); }
      circle(g, 33, 62, 8, '#8a6a46'); circle(g, 33, 62, 6, '#6f8fa8'); for (let a = 0; a < 8; a++) rect(g, 33 + Math.cos(a) * 4, 62 + Math.sin(a) * 4, 1, 1, '#d9a441');
      poly(g, [[25, 102], [25, 84], [33, 74], [41, 84], [41, 102]], '#4a3a2a'); for (let x = 10; x < 58; x += 8) if (x < 24 || x > 42) rect(g, x, 76, 4, 14, '#6a5236');
    }],
    eiffel: [64, 124, 3, g => {
      const c = '#7a6248'; g.strokeStyle = c; g.lineWidth = 1;
      g.fillStyle = c;
      poly(g, [[4, 122], [14, 122], [30, 6], [28, 6]], c); poly(g, [[60, 122], [50, 122], [34, 6], [36, 6]], c);
      for (let y = 14; y < 118; y += 4) { const t = (y - 6) / 116, xl = 29 - t * 24, xr = 35 + t * 24; g.beginPath(); g.moveTo(xl, y); g.lineTo(xr, y + 4); g.moveTo(xr, y); g.lineTo(xl, y + 4); g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; }
      g.beginPath(); g.moveTo(14, 122); g.quadraticCurveTo(32, 86, 50, 122); g.lineTo(46, 122); g.quadraticCurveTo(32, 94, 18, 122); g.fill();
      rect(g, 13, 82, 38, 4, '#6a5238'); rect(g, 21, 46, 22, 3, '#6a5238'); rect(g, 27, 16, 10, 3, '#6a5238'); rect(g, 31, 0, 2, 8, '#6a5238');
    }],
    gate: [96, 70, 6, g => {
      rect(g, 4, 18, 88, 8, '#d8c8a0'); rect(g, 4, 24, 88, 2, '#b8a880'); for (let x = 6; x < 90; x += 6) rect(g, x, 20, 3, 3, '#b8a880');
      for (let i = 0; i < 6; i++) { const x = 8 + i * 16; rect(g, x, 26, 6, 40, '#e2d4b0'); rect(g, x + 4, 26, 2, 40, '#c4b490'); rect(g, x - 1, 26, 8, 2, '#c4b490'); }
      rect(g, 2, 64, 92, 5, '#c4b490'); poly(g, [[30, 18], [48, 10], [66, 18]], '#d8c8a0');
      rect(g, 40, 2, 16, 8, '#4f7a6a'); for (let i = 0; i < 4; i++) rect(g, 40 + i * 4, 6, 3, 5, '#3f6a5a'); rect(g, 47, 0, 2, 4, '#4f7a6a');
    }],
    colosseum: [100, 76, 6, g => {
      poly(g, [[2, 74], [2, 18], [70, 10], [98, 30], [98, 74]], '#d8c8a8');
      poly(g, [[70, 10], [98, 30], [98, 44], [72, 26]], '#c4b494');
      for (let t = 0; t < 3; t++) { const y = 26 + t * 16; for (let x = 6; x < 94; x += 9) { if (t === 0 && x > 70) continue; rect(g, x, y, 6, 12, '#7a6a52'); circle(g, x + 3, y, 3, '#7a6a52'); rect(g, x + 7, y - 4, 2, 16, '#c4b494'); } rect(g, 2, y + 13, 96, 2, '#c4b494'); }
      for (let x = 4; x < 66; x += 5) rect(g, x, 14 + (x / 5) % 2, 3, 3, '#b8a888');
      rect(g, 0, 72, 100, 4, '#a89878');
    }],
    belem: [52, 92, 3, g => {
      rect(g, 2, 60, 48, 30, '#e8e2d0'); for (let x = 3; x < 49; x += 5) rect(g, x, 57, 3, 4, '#e8e2d0'); for (let x = 6; x < 48; x += 10) { rect(g, x, 66, 4, 8, '#5a5a52'); circle(g, x + 2, 66, 2, '#5a5a52'); }
      rect(g, 12, 14, 28, 46, '#efe8d8'); rect(g, 34, 14, 6, 46, '#d8d0bc'); for (let x = 12; x < 40; x += 5) rect(g, x, 10, 3, 5, '#efe8d8');
      rect(g, 22, 22, 8, 10, '#5a5a52'); circle(g, 26, 22, 4, '#5a5a52'); rect(g, 18, 38, 16, 2, '#c8c0a8'); rect(g, 20, 44, 4, 8, '#5a5a52'); rect(g, 28, 44, 4, 8, '#5a5a52');
      for (const x of [10, 38]) { rect(g, x, 6, 6, 10, '#efe8d8'); circle(g, x + 3, 6, 3, '#d8d0bc'); rect(g, x + 2, 1, 2, 3, '#c8c0a8'); }
      rect(g, 22, 64, 8, 2, '#3c7a4a'); rect(g, 25, 61, 2, 8, '#b8483a');
    }],
    windmill: [60, 96, 2, g => {
      poly(g, [[18, 94], [22, 30], [38, 30], [42, 94]], '#5a3a2e'); poly(g, [[30, 30], [38, 30], [42, 94], [34, 94]], '#4a2e24');
      rect(g, 26, 76, 8, 18, '#3c2a22'); rect(g, 24, 50, 5, 5, '#f4f2e8'); rect(g, 12, 70, 36, 3, '#6b4a32');
      poly(g, [[20, 32], [30, 18], [40, 32]], '#3f3a3a');
      g.save(); g.translate(30, 26); g.rotate(.35);
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); rect(g, -1, 2, 2, 26, '#6b4a32'); for (let y = 6; y < 28; y += 3) rect(g, 1, y, 6, 1, '#d8cfb8'); rect(g, 1, 6, 6, 22, '#f4f2e855'); }
      g.restore(); circle(g, 30, 26, 2.5, '#252921');
    }],
    atomium: [70, 104, 3, g => {
      const P = [[35, 10], [14, 30], [56, 30], [35, 50], [14, 70], [56, 70], [35, 90], [24, 50], [46, 50]];
      g.strokeStyle = '#9aa4ac'; g.lineWidth = 3; g.beginPath(); for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [0, 3], [3, 6], [1, 7], [7, 4], [2, 8], [8, 5]]) { g.moveTo(...P[a]); g.lineTo(...P[b]); } g.stroke();
      for (const [x, y] of P) { circle(g, x + 1, y + 1, 8, '#00000025'); circle(g, x, y, 8, '#b8c4cc'); circle(g, x - 2, y - 2, 4, '#e8eef2'); circle(g, x - 3, y - 3, 1.5, '#ffffff'); }
      rect(g, 33, 92, 4, 10, '#9aa4ac'); rect(g, 14, 76, 3, 26, '#9aa4ac'); rect(g, 53, 76, 3, 26, '#9aa4ac');
    }],
    stmark: [64, 84, 3, g => {
      rect(g, 6, 50, 52, 32, '#efe8d8'); rect(g, 6, 50, 52, 3, '#d8d0bc');
      poly(g, [[4, 52], [32, 22], [60, 52]], '#c8463a');
      for (let row = 0; row < 7; row++) for (let col = 0; col < 14; col++) { const y = 26 + row * 4, x0 = 32 - (y - 22) * 28 / 30, x1 = 32 + (y - 22) * 28 / 30, x = 4 + col * 4; if (x >= x0 && x + 4 <= x1 + 1) rect(g, x, y, 4, 4, (row + col) % 2 ? '#f4f2e8' : '#c8463a'); }
      rect(g, 22, 34, 20, 12, '#2f4f8f'); rect(g, 24, 36, 6, 8, '#c8463a'); rect(g, 34, 36, 6, 8, '#f4f2e8');
      rect(g, 48, 12, 10, 40, '#efe8d8'); poly(g, [[46, 14], [53, 2], [60, 14]], '#3f6a5a'); rect(g, 51, 20, 4, 6, '#5a5a52');
      rect(g, 26, 66, 12, 16, '#5c3d2a'); circle(g, 32, 66, 6, '#5c3d2a'); for (const x of [12, 46]) rect(g, x, 60, 6, 10, '#6f8fa8');
    }],
    redeemer: [80, 116, 4, g => {
      ellipse(g, 40, 112, 40, 30, '#3f7a3a'); ellipse(g, 40, 108, 32, 26, '#4f8a42'); ellipse(g, 36, 100, 16, 12, '#5f9a4a'); for (let i = 0; i < 10; i++) circle(g, 12 + i * 6, 96 + (i % 3) * 6, 3, '#2f6a2e');
      rect(g, 34, 66, 12, 18, '#9a9a94'); rect(g, 36, 30, 8, 38, '#f4f2ec'); rect(g, 42, 30, 2, 38, '#d8d8d0');
      rect(g, 14, 36, 52, 5, '#f4f2ec'); rect(g, 14, 39, 52, 2, '#d8d8d0'); poly(g, [[34, 66], [36, 40], [44, 40], [46, 66]], '#ecebe4');
      circle(g, 40, 27, 4, '#f4f2ec'); rect(g, 41, 24, 2, 6, '#d8d8d0');
    }],
    obelisk: [28, 120, 2, g => { poly(g, [[7, 116], [11, 16], [17, 16], [21, 116]], '#f2efe6'); poly(g, [[14, 16], [17, 16], [21, 116], [14, 116]], '#d8d4c8'); poly(g, [[11, 16], [14, 4], [17, 16]], '#e8e4d8'); rect(g, 13, 30, 2, 4, '#5a5a52'); rect(g, 3, 114, 22, 4, '#b8b4a8'); }],
    liberty: [44, 120, 2, g => {
      poly(g, [[8, 118], [10, 72], [34, 72], [36, 118]], '#b9ac90'); rect(g, 28, 72, 6, 46, '#a89c80'); for (let y = 80; y < 116; y += 8) rect(g, 14, y, 16, 2, '#a89c80'); rect(g, 6, 116, 32, 3, '#9c8e72');
      poly(g, [[14, 72], [17, 28], [27, 28], [30, 72]], '#5fa88f'); poly(g, [[22, 28], [27, 28], [30, 72], [24, 72]], '#4f9480');
      circle(g, 22, 24, 5, '#6ab89c'); for (let i = 0; i < 7; i++) { const a = -Math.PI + i * Math.PI / 6; rect(g, 22 + Math.cos(a) * 7, 24 + Math.sin(a) * 7 - 1, 2, 2, '#6ab89c'); }
      rect(g, 29, 6, 3, 22, '#5fa88f'); poly(g, [[27, 6], [30.5, -2], [34, 6]], '#f2c94c'); rect(g, 29, 3, 3, 3, '#e07b39'); rect(g, 12, 38, 5, 8, '#6ab89c');
    }],
    pyramid: [100, 72, 6, g => {
      for (let s = 0; s < 6; s++) { const w = 96 - s * 14, y = 66 - s * 10; rect(g, 50 - w / 2, y, w, 10, s % 2 ? '#a89070' : '#b89c7a'); rect(g, 50 - w / 2, y, w, 2, '#c8ac88'); rect(g, 50 + w / 2 - 4, y, 4, 10, '#8a7458'); }
      rect(g, 42, 16, 16, 56, '#9c8466'); for (let y = 18; y < 72; y += 3) rect(g, 42, y, 16, 1, '#c8ac88');
      rect(g, 40, 2, 20, 14, '#b8483a'); rect(g, 40, 2, 20, 3, '#8a3428'); rect(g, 46, 8, 8, 8, '#3d3226');
    }],
    zuma: [96, 80, 6, g => {
      ellipse(g, 48, 80, 50, 12, '#5f8a3a');
      g.fillStyle = '#8a8478'; g.beginPath(); g.moveTo(6, 78); g.quadraticCurveTo(10, 8, 48, 4); g.quadraticCurveTo(88, 8, 92, 78); g.fill();
      g.fillStyle = '#9c968a'; g.beginPath(); g.moveTo(14, 78); g.quadraticCurveTo(18, 16, 44, 10); g.quadraticCurveTo(30, 40, 34, 78); g.fill();
      for (let i = 0; i < 9; i++) rect(g, 20 + i * 7, 14 + (i % 3) * 4, 2, 50 - (i % 4) * 8, '#6f6a60');
      for (let i = 0; i < 8; i++) circle(g, 8 + i * 12, 76, 5, '#4f7a32');
    }],
    renaissance: [60, 112, 3, g => {
      ellipse(g, 30, 112, 32, 26, '#8a7a5a'); ellipse(g, 30, 108, 24, 20, '#a08c68'); rect(g, 22, 76, 16, 14, '#7a7470');
      poly(g, [[22, 78], [26, 22], [36, 18], [38, 78]], '#6a5a3a'); poly(g, [[31, 20], [36, 18], [38, 78], [32, 78]], '#5a4a2e');
      circle(g, 33, 14, 5, '#6a5a3a'); rect(g, 34, 2, 4, 14, '#6a5a3a'); circle(g, 37, 2, 3, '#6a5a3a');
      poly(g, [[16, 78], [20, 40], [28, 38], [26, 78]], '#7a6a48'); circle(g, 23, 34, 4, '#7a6a48'); poly(g, [[18, 44], [6, 30], [8, 28], [22, 40]], '#7a6a48');
    }],
    minaret: [40, 124, 2, g => {
      rect(g, 10, 30, 20, 92, '#efe6d4'); rect(g, 24, 30, 6, 92, '#d8ccb4');
      for (const y of [38, 64, 90]) { rect(g, 10, y, 20, 8, '#2f8a7a'); for (let x = 11; x < 30; x += 3) rect(g, x, y + 2, 2, 4, '#f4f2e8'); }
      for (const y of [50, 76, 102]) { rect(g, 16, y, 8, 10, '#5a6a6a'); circle(g, 20, y, 4, '#5a6a6a'); }
      rect(g, 8, 26, 24, 4, '#2f8a7a'); rect(g, 14, 12, 12, 14, '#efe6d4'); rect(g, 14, 16, 12, 4, '#2f8a7a'); circle(g, 20, 12, 4, '#2f8a7a'); for (let i = 0; i < 3; i++) circle(g, 20, 4 + i * 3, 1.5, '#d9a441');
      rect(g, 6, 120, 28, 4, '#c8bca4');
    }],
    pagoda: [60, 112, 3, g => {
      for (let i = 0; i < 5; i++) {
        const y = 100 - i * 18, w = 50 - i * 7;
        rect(g, 30 - w / 2 + 6, y - 10, w - 12, 12, i % 2 ? '#f4f2e8' : '#c8463a'); rect(g, 30 - w / 2 + 6, y - 10, 3, 12, '#8f2f24');
        poly(g, [[30 - w / 2 - 4, y - 8], [30, y - 16], [30 + w / 2 + 4, y - 8], [30 + w / 2, y - 6], [30 - w / 2, y - 6]], '#3f4a5a'); rect(g, 30 - w / 2 - 3, y - 7, w + 6, 1, '#6a7480');
      }
      rect(g, 29, 4, 2, 16, '#b8862a'); for (let y = 8; y < 18; y += 3) rect(g, 27, y, 6, 1, '#d9a441'); rect(g, 8, 104, 44, 6, '#9c968a');
    }],
    duomo: [100, 110, 6, g => {
      rect(g, 6, 50, 70, 58, '#efe8d8'); for (let y = 52; y < 108; y += 6) rect(g, 6, y, 70, 2, '#5a7a6a'); rect(g, 6, 50, 70, 4, '#d8d0bc');
      poly(g, [[4, 52], [41, 30], [78, 52]], '#efe8d8'); poly(g, [[12, 50], [41, 34], [70, 50]], '#e8b8a8'); circle(g, 41, 66, 9, '#d8d0bc'); circle(g, 41, 66, 7, '#6f8fa8'); rect(g, 35, 86, 12, 22, '#5c3d2a'); circle(g, 41, 86, 6, '#5c3d2a');
      ellipse(g, 41, 26, 16, 14, '#c0683f'); ellipse(g, 37, 22, 8, 7, '#d47c50'); for (let x = 27; x < 56; x += 4) rect(g, x, 26, 1, 10, '#a8523a'); rect(g, 39, 8, 4, 6, '#efe8d8'); circle(g, 41, 7, 2, '#d9a441');
      rect(g, 82, 14, 14, 94, '#efe8d8'); for (let y = 20; y < 104; y += 8) rect(g, 82, y, 14, 3, '#5a7a6a'); rect(g, 85, 20, 8, 10, '#5a5a52'); poly(g, [[80, 16], [89, 4], [98, 16]], '#c0683f');
    }],
    zagreb: [64, 116, 3, g => {
      rect(g, 8, 56, 48, 58, '#e8e0cc'); rect(g, 44, 56, 12, 58, '#d4cab4'); poly(g, [[6, 58], [32, 40], [58, 58]], '#d8cfb8');
      for (const x of [10, 40]) { rect(g, x, 26, 14, 34, '#e8e0cc'); poly(g, [[x - 1, 28], [x + 7, 0], [x + 15, 28]], '#9aa4a0'); for (let y = 8; y < 26; y += 4) rect(g, x + 6, y, 2, 2, '#6a7470'); rect(g, x + 4, 34, 6, 12, '#5a5a52'); circle(g, x + 7, 34, 3, '#5a5a52'); }
      circle(g, 32, 72, 7, '#6f8fa8'); poly(g, [[26, 114], [26, 94], [32, 88], [38, 94], [38, 114]], '#5c3d2a');
    }],
    church: [80, 100, 5, g => {
      rect(g, 14, 40, 52, 58, '#f2e6c8'); rect(g, 14, 40, 52, 4, '#d8c8a0'); poly(g, [[12, 42], [40, 24], [68, 42]], '#f2e6c8'); circle(g, 40, 34, 4, '#d9a441');
      for (const x of [2, 64]) { rect(g, x, 16, 14, 82, '#f2e6c8'); rect(g, x + 10, 16, 4, 82, '#d8c8a0'); rect(g, x + 4, 24, 6, 10, '#5a5a52'); circle(g, x + 7, 24, 3, '#5a5a52'); ellipse(g, x + 7, 15, 8, 6, '#c0683f'); rect(g, x + 6, 3, 2, 8, '#d9a441'); rect(g, x + 4, 5, 6, 2, '#d9a441'); }
      circle(g, 40, 56, 6, '#6f8fa8'); poly(g, [[32, 98], [32, 76], [40, 68], [48, 76], [48, 98]], '#5c3d2a'); for (const x of [20, 54]) rect(g, x, 64, 6, 14, '#6f8fa8');
    }],
    tilechurch: [72, 100, 4, g => {
      rect(g, 8, 36, 56, 62, '#f4f2ec'); for (let y = 44; y < 92; y += 3) for (let x = 10 + (y % 2); x < 62; x += 3) rect(g, x, y, 2, 2, (x + y) % 2 ? '#3f6fb0' : '#9fb8e0');
      rect(g, 8, 36, 56, 8, '#f4f2ec'); poly(g, [[6, 38], [36, 18], [66, 38]], '#f4f2ec'); poly(g, [[12, 36], [36, 22], [60, 36]], '#e8e4d8'); rect(g, 34, 8, 4, 12, '#f4f2ec'); rect(g, 31, 10, 10, 2, '#f4f2ec');
      rect(g, 26, 72, 20, 26, '#f4f2ec'); poly(g, [[29, 98], [29, 80], [36, 74], [43, 80], [43, 98]], '#2f6b5e'); for (const x of [14, 52]) { rect(g, x, 50, 6, 14, '#f4f2ec'); rect(g, x + 1, 51, 4, 12, '#6f8fa8'); }
    }],
    townhall: [56, 124, 3, g => {
      rect(g, 4, 70, 48, 52, '#c8b490'); for (let y = 74; y < 120; y += 10) for (let x = 8; x < 50; x += 7) { rect(g, x, y, 4, 7, '#5a5a52'); circle(g, x + 2, y, 2, '#5a5a52'); }
      rect(g, 4, 66, 48, 5, '#b39c78'); for (let x = 5; x < 52; x += 4) rect(g, x, 62, 2, 4, '#b39c78');
      rect(g, 20, 20, 16, 48, '#c8b490'); rect(g, 32, 20, 4, 48, '#b39c78'); for (let y = 26; y < 64; y += 9) rect(g, 25, y, 6, 6, '#5a5a52'); poly(g, [[19, 22], [28, 0], [37, 22]], '#8a8478'); circle(g, 28, 2, 2, '#d9a441');
      rect(g, 2, 120, 52, 4, '#9c8a68');
    }],
    theatre: [96, 60, 6, g => {
      ellipse(g, 48, 52, 44, 7, '#b8b0a0'); rect(g, 8, 30, 80, 22, '#d8d2c4'); ellipse(g, 48, 52, 40, 6, '#d8d2c4');
      for (let x = 12; x < 86; x += 6) rect(g, x, 32, 3, 18, '#b8b2a4'); rect(g, 8, 30, 80, 3, '#9c968a');
      for (let i = 0; i < 12; i++) poly(g, [[6 + i * 7, 30], [9.5 + i * 7, 16], [13 + i * 7, 30]], i % 2 ? '#8a8478' : '#a8a296');
      rect(g, 6, 14, 84, 3, '#7a7468'); ellipse(g, 48, 12, 30, 5, '#c8c2b4'); rect(g, 40, 42, 16, 10, '#3d3226');
    }],
    palacegate: [100, 72, 6, g => {
      rect(g, 6, 40, 88, 30, '#b8b0a0'); for (let y = 44; y < 70; y += 5) for (let x = 6 + (y % 2) * 4; x < 94; x += 8) rect(g, x, y, 7, 4, '#a8a090');
      for (const x of [18, 44, 70]) { rect(g, x, 50, 12, 20, '#3d3226'); circle(g, x + 6, 50, 6, '#3d3226'); }
      rect(g, 14, 28, 72, 12, '#c8463a'); for (let x = 16; x < 84; x += 6) rect(g, x, 30, 3, 9, '#3c7a6a');
      g.fillStyle = '#3f454f'; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(50, 36, 100, 26); g.lineTo(90, 14); g.quadraticCurveTo(50, 20, 10, 14); g.fill();
      rect(g, 22, 4, 56, 10, '#c8463a'); g.beginPath(); g.moveTo(14, 8); g.quadraticCurveTo(50, 14, 86, 8); g.lineTo(78, 0); g.quadraticCurveTo(50, 4, 22, 0); g.fill();
      rect(g, 22, 0, 56, 2, '#d8d4c8');
    }]
  };
  // The park's landmark: a city's own icon where it has one, else what the country's towns
  // usually have, else nothing (the park keeps a plain statue or fountain).
  const ICONS = { london: ['bigben', 'Big Ben'], paris: ['eiffel', 'Eiffel Tower'], rome: ['colosseum', 'Colosseum'], milan: ['duomo', 'Duomo'], florence: ['duomo', 'Duomo'], lisbon: ['belem', 'Belém Tower'], brussels: ['atomium', 'Atomium'], zagreb: ['stmark', "St Mark's Church"], barcelona: ['cathedral', 'Sagrada Família'], rio: ['redeemer', 'Christ the Redeemer'], buenosaires: ['obelisk', 'Obelisco'], rosario: ['obelisk', 'Flag Memorial'], newyork: ['liberty', 'Statue of Liberty'], mexicocity: ['pyramid', 'Templo Mayor'], lagos: ['theatre', 'National Theatre'], dakar: ['renaissance', 'Renaissance Monument'], casablanca: ['minaret', 'Hassan II Mosque'], seoul: ['palacegate', 'Palace gate'] };
  const NATIONAL = { ENG: ['bigben', 'Clock tower'], FRA: ['zagreb', 'Cathedral'], ESP: ['church', 'Church'], GER: ['gate', 'City gate'], ITA: ['townhall', 'Old tower'], NED: ['windmill', 'Windmill'], BRA: ['church', 'Church'], JPN: ['pagoda', 'Pagoda'] };
  const landmarkFor = city => { const e = ICONS[city.id] || NATIONAL[city.country]; return e ? { kind: e[0], label: e[1] } : null; };
  function landmark(kind) { const L = LANDMARKS[kind]; return L ? { img: sprite('lm2-' + kind, L[0], L[1], L[3]), foot: L[2] } : null; }

  return { THEMES, theme, pattern, earthPattern, building, tree, lamp, prop, PROPS, landmark, landmarkFor, sprite, rect, circle, ellipse, poly, shadow, rngOf, canvas, T, digits, mix, darker };
})();
if (typeof module !== 'undefined') module.exports = StrikerCityArt;
