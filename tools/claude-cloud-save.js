/* Football Striker on claude.ai: also keeps your career in your Claude account, so every new
   version of the page, on any device, picks up where you left off. It uses the page's `db`
   capability (one private document per person) and the game's football-striker:saved / :load /
   :cloud events. Only the single-file build includes it; with no claude.ai host it does nothing. */
(() => {
  const host = window.claude && typeof window.claude.use === 'function' ? window.claude : null;
  if (!host) return;
  // The claude.ai viewer blocks downloads a page starts, so offer Copy code there instead of a file.
  const fileButton = document.querySelector('.save-panel [data-act=file]');
  if (fileButton) fileButton.hidden = true;
  const tell = state => window.dispatchEvent(new CustomEvent('football-striker:cloud', { detail: { state } }));
  const GAP = 15000; // at most one write every 15 s while playing; leaving the page writes at once
  let latest = null, stored = null, ref = null, timer = 0, writing = false, dead = false, lastWrite = 0;
  window.addEventListener('football-striker:saved', event => { latest = event.detail; schedule(); });
  tell('checking');

  // Saves are stored compressed where the browser can (a long career stays far below the 256 KiB limit).
  const toB64 = bytes => { let out = ''; for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(out); };
  const fromB64 = str => Uint8Array.from(atob(str), ch => ch.charCodeAt(0));
  const pipe = (bytes, Stream) => new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b));
  async function pack(json) {
    if (typeof CompressionStream === 'function') { try { return { z: toB64(await pipe(new TextEncoder().encode(json), CompressionStream)) }; } catch { /* store it plain */ } }
    return { json };
  }
  async function unpack(body) {
    if (!body) return null;
    if (typeof body.json === 'string') return body.json;
    if (typeof body.z === 'string' && typeof DecompressionStream === 'function') return new TextDecoder().decode(await pipe(fromB64(body.z), DecompressionStream));
    return null;
  }
  const timeLimit = (promise, ms) => Promise.race([promise, new Promise(resolve => setTimeout(() => resolve(undefined), ms))]);

  function schedule(now) {
    if (!ref || dead) return;
    clearTimeout(timer);
    timer = setTimeout(flush, now ? 0 : Math.max(1500, lastWrite + GAP - Date.now()));
  }
  async function flush() {
    if (!ref || dead || writing || !latest || latest === stored) return;
    writing = true;
    const json = latest;
    tell('saving');
    try {
      let savedAt = Date.now();
      try { savedAt = JSON.parse(json).savedAt || savedAt; } catch { /* keep now */ }
      await ref.set({ ...(await pack(json)), savedAt, v: 1 });
      stored = json; lastWrite = Date.now();
      tell('saved');
    } catch (error) {
      // A viewer who may not write here, or a full store: keep playing on this device's save.
      if (error && ['invalid_argument', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'quota_exceeded'].includes(error.code)) { dead = true; tell('off'); }
      else { lastWrite = Date.now(); tell('on'); }
    } finally {
      writing = false;
      if (!dead && latest !== stored) schedule();
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', () => { flush(); });

  (async () => {
    try {
      const both = await timeLimit(Promise.all([host.use('db'), host.use('user')]), 10000);
      const [db, user] = both || [];
      const id = db && user ? await user.id() : null;
      if (!id) { tell('off'); return; }
      const doc = db.doc('data/users/' + id + '/football-striker');
      const snap = await timeLimit(doc.get(), 10000);
      if (!snap) { tell('off'); return; }
      ref = doc;
      const json = snap.exists ? await unpack(snap.data()) : null;
      stored = json;
      // The game takes the account's copy if it is newer, otherwise it reports its own, which is then stored.
      window.dispatchEvent(new CustomEvent('football-striker:load', { detail: { json } }));
      tell('on');
      schedule(true);
    } catch {
      tell('off');
    }
  })();
})();
