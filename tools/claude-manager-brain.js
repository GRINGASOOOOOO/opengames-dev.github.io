/* Football Striker on claude.ai: Claude can speak for the manager in the office (D47). Typed questions
   go to Claude through the page's `sample` capability: the first one asks the viewer to allow it, and
   each answer uses the viewer's own Claude usage. StrikerManager builds everything Claude reads (the
   manager's character, the facts of the career, the talk so far) and the one tool it may call, which
   makes the club's decisions with the game's own rules. Only the single-file build includes this file.
   Without a claude.ai host, when Claude is not allowed or fails, or when the player switches it off,
   the built-in manager answers as before. */
(() => {
  const host = window.claude && typeof window.claude.use === 'function' ? window.claude : null;
  if (!host || typeof StrikerManager === 'undefined') return;
  const M = StrikerManager, KEY = 'football-striker:brain';
  // Codes that mean Claude cannot be used in this view at all.
  const OFF = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
  let sample = null;
  const brain = { state: 'checking', on: true, tools: false };
  try { if (localStorage.getItem(KEY) === 'built-in') brain.on = false; } catch { /* keep the default */ }
  brain.usable = () => brain.state === 'ready' && brain.on;
  brain.toggle = () => {
    brain.on = !brain.on;
    try { localStorage.setItem(KEY, brain.on ? 'claude' : 'built-in'); } catch { /* this view only */ }
    return brain.on;
  };
  // ask(career, history, { onText, onDecision, signal }) resolves { text, decided } or rejects
  // { code, decided, reason }. decided is the club decision the tool made, if any: its effects stand.
  brain.ask = (c, history, { onText, onDecision, signal } = {}) => {
    if (!sample) return Promise.reject({ code: 'not_ready', decided: null });
    let raw = '', cut = -1, decided = null;
    // Words written before a decision are thinking aloud; the answer is what comes after it.
    const after = s => {
      if (cut <= 0) return s;
      const i = s.indexOf('\n\n', Math.max(0, cut - 2));
      return i >= 0 ? s.slice(i) : '';
    };
    const opts = { signal, onText: ({ text }) => { raw = text; const shown = M.tidy(after(raw)); if (shown) onText?.(shown); } };
    if (brain.tools) {
      opts.tools = [{
        ...M.DECIDE,
        execute(input, context) {
          if (context?.signal?.aborted || signal?.aborted) throw new Error('The player left.');
          const r = M.decide(c, input);
          cut = raw.length; decided = r;
          onDecision?.(r);
          return r.forClaude;
        }
      }];
    } else opts.cache = false;
    return sample(M.brainTurns(c, history, { tools: brain.tools }), opts).then(res => {
      const text = M.tidy(after(res.text)) || M.tidy(res.text);
      if (!text) throw { code: 'empty_completion', decided };
      return { text, decided };
    }, error => {
      const code = (error && error.code) || 'upstream_error';
      if (OFF.includes(code)) brain.state = 'off';
      if (code === 'tools_unavailable') brain.tools = false;
      throw { code, decided, reason: error && error.reason };
    });
  };
  window.StrikerOfficeBrain = brain;
  host.use('sample').then(async found => {
    if (typeof found !== 'function') { brain.state = 'off'; return; }
    sample = found;
    const limits = await found.limits().catch(() => null);
    brain.tools = !!(limits && limits.tools);
    brain.state = 'ready';
  }, () => { brain.state = 'off'; });
})();
