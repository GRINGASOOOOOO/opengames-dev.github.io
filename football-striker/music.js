/* Football Striker music (D53): your music list and a small player for the phone's Music app.
   The game ships no recordings. Each song plays from your own copy, an audio file you add from your device; it is
   kept on this device (IndexedDB) where the browser allows, otherwise until the page is closed. "Find it" opens a
   search for the song on YouTube in a new tab. Nothing here is needed to play the game. */
const StrikerMusic = (() => {
  // Your list, in your order. `q` is the search for "Find it".
  const SONGS = [
    { id: 'pain', title: 'Pain', artist: 'PinkPantheress', album: 'to hell with it', year: 2021, q: 'PinkPantheress Pain' },
    { id: 'largest', title: 'The Largest', artist: 'BigXthaPlug', album: 'Take Care', year: 2024, q: 'BigXthaPlug The Largest' },
    { id: 'paris', title: 'Ni**as in Paris', artist: 'JAY-Z & Kanye West', album: 'Watch the Throne', year: 2011, q: 'JAY-Z Kanye West in Paris Watch the Throne' },
    { id: 'sugar', title: 'Sugar on My Tongue', artist: 'Tyler, the Creator', album: 'CHROMAKOPIA', year: 2024, q: 'Tyler the Creator Sugar on My Tongue' },
    { id: '90210', title: '90210', artist: 'Travis Scott ft. Kacy Hill', album: 'Rodeo', year: 2015, q: 'Travis Scott 90210' },
    { id: 'pinkwhite', title: 'Pink + White', artist: 'Frank Ocean', album: 'Blonde', year: 2016, q: 'Frank Ocean Pink + White' },
    { id: 'father', title: 'Father Stretch My Hands, Pt. 1', artist: 'Kanye West', album: 'The Life of Pablo', year: 2016, q: 'Kanye West Father Stretch My Hands Pt. 1' }
  ];
  const DB = 'opengames-football-striker-music', STORE = 'songs', MAX_OWN = 30;
  // A song's name from its file: no extension, separators as spaces, at most 60 characters.
  const tidy = name => String(name || '').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Your song';
  const searchUrl = song => `https://www.youtube.com/results?search_query=${encodeURIComponent(song.q || `${song.artist} ${song.title}`)}`;
  const clock = s => !isFinite(s) || s < 0 ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // ---------- Storage: one record per song with a file, plus settings ----------
  function idbStore() {
    let dbp = null;
    const open = () => dbp ||= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const run = (mode, fn) => open().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode), req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req && req.result); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
    }));
    return { all: () => run('readonly', s => s.getAll()), put: rec => run('readwrite', s => s.put(rec)), del: id => run('readwrite', s => s.delete(id)) };
  }

  function create(deps = {}) {
    const hasIdb = typeof indexedDB !== 'undefined';
    const store = deps.store !== undefined ? deps.store : hasIdb ? idbStore() : null;
    const makeAudio = deps.makeAudio || (() => typeof Audio !== 'undefined' ? new Audio() : null);
    const openTab = deps.open || (url => typeof window !== 'undefined' && window.open ? window.open(url, '_blank', 'noopener') : null);
    const urlOf = deps.url || (blob => typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(blob) : null);
    const freeUrl = deps.free || (u => { try { URL.revokeObjectURL(u); } catch { /* Fine. */ } });
    const st = { files: {}, own: [], current: null, playing: false, volume: .7, persist: !!store, loaded: !store, note: '' };
    let audio = null, url = null, listeners = [];
    const emit = (kind, data) => listeners.forEach(f => { try { f(kind, data); } catch { /* A listener's problem. */ } });

    // ---------- The list ----------
    const songs = () => [...SONGS, ...st.own];
    const song = id => songs().find(s => s.id === id) || null;
    const ready = id => !!st.files[id];
    const list = () => songs().map(s => ({ ...s, ready: ready(s.id), file: st.files[s.id]?.name || '', own: !!s.own }));
    const playable = () => songs().filter(s => ready(s.id));

    // ---------- Loading what was kept ----------
    const loading = !store ? Promise.resolve() : Promise.resolve().then(() => store.all()).then(rows => {
      for (const r of rows || []) {
        if (r.id === '_settings') { if (typeof r.volume === 'number') st.volume = Math.min(1, Math.max(0, r.volume)); continue; }
        if (!r.blob) continue;
        if (r.own) { if (st.own.length < MAX_OWN && !st.own.some(o => o.id === r.id)) st.own.push({ id: r.id, title: tidy(r.title), artist: 'Your file', own: true, added: r.added || 0 }); }
        else if (!SONGS.some(s => s.id === r.id)) continue;
        st.files[r.id] = { blob: r.blob, name: String(r.name || '').slice(0, 80) };
      }
      st.own.sort((a, b) => a.added - b.added);
      st.loaded = true; emit('change');
    }).catch(() => { st.persist = false; st.loaded = true; st.note = 'This browser cannot keep songs: they last until you close the page.'; emit('change'); });
    const keep = rec => { if (!store || !st.persist) return Promise.resolve(); return store.put(rec).catch(() => { st.persist = false; st.note = 'Could not keep that file on this device: it plays until you close the page.'; emit('change'); }); };
    const forget = id => store && st.persist ? store.del(id).catch(() => {}) : Promise.resolve();

    // ---------- Files ----------
    function setFile(id, file, ownTitle) {
      if (!file) return false;
      if (file.type && !/^audio\//.test(file.type) && !/^video\/(mp4|webm|ogg)/.test(file.type)) { st.note = 'That is not an audio file.'; emit('change'); return false; }
      let target = id;
      if (!target) {
        if (st.own.length >= MAX_OWN) { st.note = `Your list holds ${MAX_OWN} added songs at most.`; emit('change'); return false; }
        target = `own:${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
        st.own.push({ id: target, title: tidy(ownTitle || file.name), artist: 'Your file', own: true, added: Date.now() });
      }
      const s = song(target);
      if (!s) return false;
      st.files[target] = { blob: file, name: String(file.name || 'audio').slice(0, 80) };
      st.note = '';
      // A new file for the song now loaded: load it afresh.
      if (st.current === target && audio && audio.dataset) audio.dataset.song = '';
      keep({ id: target, own: !!s.own, title: s.title, name: st.files[target].name, blob: file, added: s.added || 0 });
      emit('change');
      if (st.current === target && st.playing) play(target);
      return target;
    }
    function remove(id) {
      const s = song(id);
      if (!s) return false;
      if (st.current === id) stop();
      delete st.files[id];
      if (s.own) st.own = st.own.filter(o => o.id !== id);
      forget(id);
      emit('change');
      return true;
    }

    // ---------- Playing ----------
    function ensureAudio() {
      if (audio) return audio;
      audio = makeAudio();
      if (!audio) return null;
      audio.preload = 'auto';
      audio.volume = st.volume;
      audio.addEventListener('ended', () => next(true));
      audio.addEventListener('error', () => { if (st.current) { st.playing = false; st.note = 'That file would not play here: try an MP3.'; emit('change'); } });
      return audio;
    }
    function play(id = st.current || playable()[0]?.id) {
      if (!id || !ready(id)) return false;
      const a = ensureAudio();
      if (!a) { st.note = 'This browser cannot play audio.'; emit('change'); return false; }
      if (st.current !== id || !a.src || a.dataset?.song !== id) {
        if (url) freeUrl(url);
        url = urlOf(st.files[id].blob);
        a.src = url;
        if (a.dataset) a.dataset.song = id;
      }
      st.current = id; st.playing = true;
      try { const p = a.play(); if (p && p.catch) p.catch(() => { st.playing = false; emit('change'); }); } catch { st.playing = false; }
      emit('play', song(id));
      return true;
    }
    function pause() { if (audio) audio.pause(); st.playing = false; emit('change'); }
    function stop() { pause(); if (audio) { audio.removeAttribute('src'); try { audio.load(); } catch { /* Fine. */ } } if (url) { freeUrl(url); url = null; } st.current = null; }
    function toggle() { if (st.playing) { pause(); return false; } return play(); }
    // The next (or previous) song that has a file, round the list.
    function step(dir, auto) {
      const all = songs(), n = all.length;
      if (!playable().length) { if (auto) { st.playing = false; emit('change'); } return false; }
      let i = Math.max(0, all.findIndex(s => s.id === st.current));
      if (st.current == null) i = dir > 0 ? -1 : 0;
      for (let k = 1; k <= n; k++) { const s = all[((i + dir * k) % n + n) % n]; if (ready(s.id)) return play(s.id); }
      return false;
    }
    const next = auto => step(1, auto), prev = () => {
      // Back to the start of this song first, as players do, unless it has only just begun.
      if (audio && st.current && audio.currentTime > 3) { audio.currentTime = 0; return true; }
      return step(-1);
    };
    function setVolume(v) {
      st.volume = Math.round(Math.min(1, Math.max(0, v)) * 10) / 10;
      if (audio) audio.volume = st.volume;
      keep({ id: '_settings', volume: st.volume });
      emit('change');
      return st.volume;
    }
    const progress = () => ({ t: audio && st.current ? audio.currentTime || 0 : 0, d: audio && st.current && isFinite(audio.duration) ? audio.duration : 0 });
    function seek(frac) { if (!audio || !st.current || !isFinite(audio.duration)) return false; audio.currentTime = Math.min(1, Math.max(0, frac)) * audio.duration; return true; }
    function find(id) { const s = song(id); if (!s) return false; const w = openTab(searchUrl(s)); return w !== null && w !== false; }

    // ---------- Gestures ----------
    // A file picker, a new tab or the first sound may only start from a tap or a key. A touch counts on the finger's
    // lift, so an action begun on a touch's pointerdown waits for its click.
    let downTouch = false;
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('pointerdown', e => { downTouch = e.pointerType && e.pointerType !== 'mouse'; }, true);
      document.addEventListener('pointercancel', () => { downTouch = false; }, true);
    }
    function gesture(fn) {
      if (!downTouch || typeof window === 'undefined') { fn(); return; }
      downTouch = false;
      let done = false;
      const go = () => { if (done) return; done = true; window.removeEventListener('click', go, true); fn(); };
      window.addEventListener('click', go, true);
      setTimeout(() => { if (!done) { done = true; window.removeEventListener('click', go, true); } }, 1500);
    }
    function pick(id) {
      if (typeof document === 'undefined') return;
      gesture(() => {
        const input = document.createElement('input');
        input.type = 'file'; input.accept = 'audio/*'; input.style.display = 'none';
        input.addEventListener('change', () => { const f = input.files && input.files[0]; const target = f ? setFile(id, f) : null; input.remove(); if (target && !st.playing) play(target); }, { once: true });
        document.body.appendChild(input);
        input.click();
        // Some browsers never fire change when the picker is cancelled: tidy up later.
        setTimeout(() => { if (input.isConnected && !input.files?.length) input.remove(); }, 120000);
      });
    }

    return {
      SONGS, list, song, ready, playable, setFile, remove, play, pause, stop, toggle, next: () => next(false), prev, setVolume, progress, seek, find, pick, gesture,
      searchUrl, clock, tidy, loading,
      get current() { return st.current; }, get playing() { return st.playing; }, get volume() { return st.volume; },
      get persist() { return st.persist; }, get loaded() { return st.loaded; }, get note() { return st.note; }, set note(v) { st.note = v; },
      on(f) { listeners.push(f); return () => { listeners = listeners.filter(x => x !== f); }; }
    };
  }
  const api = typeof window !== 'undefined' ? create() : {};
  return Object.assign(api, { create, SONGS, tidy, searchUrl, clock });
})();
if (typeof module !== 'undefined') module.exports = StrikerMusic;
